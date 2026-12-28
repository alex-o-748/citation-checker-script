// Collects every citation in an article, with adjacent-group metadata attached.
//
// Extracted from main.js's collectAllCitations()/attachGroupMetadata() so the
// userscript, the CLI, and the Toolforge batch runner share one implementation
// rather than each re-deriving "what are the citations on this page".
//
// The caller supplies the root to search, because the two HTML sources differ:
// the userscript scopes to `#mw-content-text` (the MediaWiki skin's content
// container), while Parsoid REST HTML has no such wrapper and the document
// itself is the root.

import { extractClaimText, getCitationGroup, isClaimTooShort, MIN_CLAIM_LENGTH, CLAIM_TOO_SHORT } from './claim.js';
import { extractReferenceUrl, extractPageNumber, extractReferenceText, subreferenceParent } from './urls.js';

// Defined in core/claim.js; re-exported here because this is where callers
// have always imported it from.
export { MIN_CLAIM_LENGTH };

// Returns the fragment id a footnote anchor points at, or null if the href
// isn't a footnote link.
//
// The two HTML sources render the same anchor differently:
//   browser DOM   href="#cite_note-1"
//   Parsoid REST  href="./Article_title#cite_note-1"
// main.js's original guard was `href.startsWith('#')`, which is correct for the
// browser and rejects *every* citation in Parsoid output. Keying on the
// fragment covers both.
export function refIdFromHref(href) {
    if (!href) return null;
    const hashIndex = href.indexOf('#');
    if (hashIndex === -1) return null;
    const refId = href.slice(hashIndex + 1);
    return refId || null;
}

// Recovers a named <ref name="..."> from its rendered footnote id, when the
// citation came from one. MediaWiki's Cite extension renders a *named* ref's
// footnote id as `cite_note-<name>-<n>` — <name> being the ref's `name`
// attribute, sanitized for HTML-id use (Sanitizer::escapeIdForAttribute:
// spaces become underscores, and so on), and <n> a global reference counter
// unrelated to the name, shared across every occurrence of that same named
// ref. An *unnamed* ref renders as plain `cite_note-<n>`, with no name
// segment to recover — refId already gives us that whole footnote id
// (refIdFromHref reads it off the same href this function's caller does), so
// no extra DOM access is needed to try to recover one.
//
// The recovered value is the *sanitized* id-safe form, not necessarily
// byte-identical to the wikitext attribute (an underscore may have been a
// space) — acceptable per CLAUDE.md: "ref_name... display only; NOT an
// identifier". Works identically on browser-skin and Parsoid REST HTML: Cite
// renders this id the same way on both, unlike the URL/page-number
// extraction in core/urls.js, which does differ between the two sources.
export function refNameFromNoteId(refId) {
    const match = /^cite_note-(.+)-\d+$/.exec(refId || '');
    return match ? match[1] : null;
}

// A sub-reference (<ref name="X" details="p. 5" />, see core/urls.js's
// subreferenceParent) renders its own footnote with a plain `cite_note-<n>`
// id, so the name lives only on the main reference's <li> — which Parsoid
// gives a `cite_note-X-<n>` id and the legacy parser, when nothing cites the
// main ref directly, no id at all. Null in that last case.
function refNameForFootnote(refId, doc) {
    const own = refNameFromNoteId(refId);
    if (own) return own;
    const mainRef = subreferenceParent(doc && doc.getElementById(refId));
    return mainRef ? refNameFromNoteId(mainRef.id) : null;
}

const DOCUMENT_FRAGMENT_NODE = 11;

// getElementById over an index built once. A Document keeps such an index
// itself; under JSDOM a DocumentFragment doesn't, and walks the whole article
// on every call. Extraction makes about four calls per citation, so a list
// article took a minute at 742 citations and, at 6,019, ran the 2 GiB nightly
// pick out of memory (2026-12-26). The first element with an id wins, as in
// getElementById.
function indexById(fragment) {
    const byId = new Map();
    for (const el of fragment.querySelectorAll('[id]')) {
        if (!byId.has(el.id)) byId.set(el.id, el);
    }
    return { getElementById: id => byId.get(id) ?? null };
}

export function collectCitations(root, { minClaimLength = MIN_CLAIM_LENGTH, claimScope = 'paragraph', splitLastSentence } = {}) {
    if (!root) return [];
    // Document and DocumentFragment both answer getElementById directly and
    // must be used as-is: a DocumentFragment's .ownerDocument is a separate,
    // empty shell document that does not contain the fragment's own content,
    // so getElementById on it never finds anything even though the id exists
    // right there in the fragment. A plain Element has no getElementById of
    // its own, so that case still needs its owning document.
    const doc = root.nodeType === DOCUMENT_FRAGMENT_NODE ? indexById(root)
        : typeof root.getElementById === 'function' ? root : root.ownerDocument;

    // What a footnote says doesn't depend on which marker points at it, and
    // reading it means cloning it, backlinks included. So once per footnote:
    // one cited 2,000 times carries 2,000 backlinks.
    const footnotes = new Map();
    const readFootnote = (refElement, refId) => {
        let read = footnotes.get(refId);
        if (!read) {
            read = {
                refName: refNameForFootnote(refId, doc),
                url: extractReferenceUrl(refElement, doc),
                pageNum: extractPageNumber(refElement, doc),
                // The footnote as the editor reads it (title, publication,
                // author, date), for the verification prompt: without it the
                // model can't tell a claim "in the Handelszeitung" is sourced
                // to handelszeitung.ch, or that "on Thursday" is the article's
                // own dateline. Null when the footnote can't be found.
                referenceText: extractReferenceText(refElement, doc),
            };
            footnotes.set(refId, read);
        }
        return read;
    };

    const citations = [];
    for (const refElement of root.querySelectorAll('.reference a')) {
        const refId = refIdFromHref(refElement.getAttribute('href'));
        if (!refId) continue;

        const claimText = extractClaimText(refElement, { scope: claimScope, splitLastSentence });

        const { refName, url, pageNum, referenceText } = readFootnote(refElement, refId);

        citations.push({
            refElement,
            refId,
            refName,
            citationNumber: refElement.textContent.replace(/[\[\]]/g, '').trim(),
            claimText,
            url,
            pageNum,
            referenceText,
            // A citation whose preceding text is too short to be a claim is
            // kept and flagged, not dropped: it used to be silently skipped
            // here, which made it invisible in both the userscript report and
            // the batch CSV. Every consumer checks this before fetching or
            // calling a model, and records a SKIPPED result instead.
            skipReason: isClaimTooShort(claimText, minClaimLength) ? CLAIM_TOO_SHORT : null,
        });
    }

    attachGroupMetadata(citations);
    return citations;
}

// Every citation in a contiguous run of refs attached to the same claim shares
// a groupId, groupSize and groupCitationNumbers list; groupIndex is the
// citation's 0-based position within its group. Mutates the passed array's
// entries in place, matching main.js's original contract.
export function attachGroupMetadata(citations) {
    // Key by the <sup class="reference"> wrapper element, not refId: named refs
    // (e.g. {{r|Foo}} cited twice) share the same cite_note href, so a
    // refId-keyed map collides and the second occurrence overwrites the first.
    // Wrapper elements are unique per occurrence.
    const byWrapper = new Map();
    for (const c of citations) {
        const wrapper = c.refElement.closest('.reference');
        if (wrapper) byWrapper.set(wrapper, c);
    }

    const visited = new Set();
    // Group ids handed out so far. A wrapper's id is normally unique per
    // occurrence (cite_ref-X-Y), but old-style footnote templates ({{ref}} /
    // {{note}} on ruwiki) render every marker for one note with the same
    // id="ref_1", so separate claims would share a group id. Seen on
    // «Балтиец (вагон метро)» in the 2026-10 ruwiki batch: eight table-cell
    // claims under one id.
    const usedGroupIds = new Set();
    for (const citation of citations) {
        if (visited.has(citation)) continue;

        const groupCitations = [];
        for (const wrapper of getCitationGroup(citation.refElement)) {
            const c = byWrapper.get(wrapper);
            if (c) groupCitations.push(c);
        }
        if (groupCitations.length === 0) continue;

        // Use the first wrapper's id (cite_ref-X-Y, unique per occurrence) as
        // the group id so two groups whose first member is the same named
        // source — e.g. "[3][4]" and a separate "[3][5]" later in the article —
        // don't collide on the data-group-id used by the report renderer.
        const firstWrapper = groupCitations[0].refElement.closest('.reference');
        const baseGroupId = (firstWrapper && firstWrapper.id) || groupCitations[0].refId;
        let groupId = baseGroupId;
        for (let n = 2; usedGroupIds.has(groupId); n++) groupId = `${baseGroupId}~${n}`;
        usedGroupIds.add(groupId);
        const groupCitationNumbers = groupCitations.map(c => c.citationNumber);

        groupCitations.forEach((c, idx) => {
            c.groupId = groupId;
            c.groupSize = groupCitations.length;
            c.groupIndex = idx;
            c.groupCitationNumbers = groupCitationNumbers;
            visited.add(c);
        });
    }
}
