import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

import { collectCitations, attachGroupMetadata, refIdFromHref, refNameFromNoteId } from '../core/citations.js';
import { CLAIM_TOO_SHORT } from '../core/claim.js';

// Builds a document shaped like rendered Wikipedia article HTML: inline
// <sup class="reference"> anchors in the prose, and a footnote list whose <li>
// ids match the anchors' fragments.
//
// `hrefStyle` switches between the two real-world renderings:
//   'browser' -> href="#cite_note-N"            (MediaWiki skin)
//   'parsoid' -> href="./Article#cite_note-N"   (REST API output)
function buildDoc(prose, footnotes, { hrefStyle = 'browser' } = {}) {
    const prefix = hrefStyle === 'parsoid' ? './Test_article' : '';
    const body = prose.replace(/@@(\S+?)@@/g, (_, id) =>
        `<sup id="cite_ref-${id}" class="reference"><a href="${prefix}#cite_note-${id}">[${id}]</a></sup>`
    );
    const list = Object.entries(footnotes)
        .map(([id, html]) => `<li id="cite_note-${id}">${html}</li>`)
        .join('');
    return new JSDOM(
        `<!DOCTYPE html><body><div id="mw-content-text">${body}<ol class="references">${list}</ol></div></body>`
    ).window.document;
}

const link = url => `<a rel="nofollow" class="external text" href="${url}">source</a>`;

test('refIdFromHref handles both browser and Parsoid anchor forms', () => {
    assert.equal(refIdFromHref('#cite_note-1'), 'cite_note-1');
    assert.equal(refIdFromHref('./Great_Migration#cite_note-1'), 'cite_note-1');
    assert.equal(refIdFromHref('/wiki/Foo#cite_note-x'), 'cite_note-x');
    assert.equal(refIdFromHref('#'), null, 'empty fragment is not a footnote');
    assert.equal(refIdFromHref('https://example.com/page'), null, 'no fragment');
    assert.equal(refIdFromHref(''), null);
    assert.equal(refIdFromHref(null), null);
});

test('collects a solo citation with its claim, url and page number', () => {
    const doc = buildDoc(
        '<p>The bridge opened to traffic in 1998.@@1@@</p>',
        { 1: `Smith, J. ${link('https://example.com/bridge')} p. 42` }
    );

    const citations = collectCitations(doc.getElementById('mw-content-text'));

    assert.equal(citations.length, 1);
    const [c] = citations;
    assert.equal(c.citationNumber, '1');
    assert.equal(c.claimText, 'The bridge opened to traffic in 1998.');
    assert.equal(c.url, 'https://example.com/bridge');
    assert.equal(c.pageNum, 42);
    assert.equal(c.refId, 'cite_note-1');
    assert.equal(c.refName, null, 'an unnamed ref has no name to recover');
    // A lone citation is still a group, of size one.
    assert.equal(c.groupSize, 1);
    assert.equal(c.groupIndex, 0);
});

test('refNameFromNoteId recovers a named ref\'s sanitized name from its footnote id', () => {
    assert.equal(refNameFromNoteId('cite_note-smith2001-1'), 'smith2001');
    assert.equal(refNameFromNoteId('cite_note-John_Smith_2001-3'), 'John_Smith_2001');
});

test('refNameFromNoteId returns null for an unnamed ref\'s plain numbered id', () => {
    assert.equal(refNameFromNoteId('cite_note-1'), null);
    assert.equal(refNameFromNoteId('cite_note-42'), null);
});

test('refNameFromNoteId handles a purely numeric name via the trailing counter split', () => {
    // <ref name="2"> renders as cite_note-2-5 (name "2", counter 5) — still
    // recoverable, distinct from the unnamed cite_note-5 case above.
    assert.equal(refNameFromNoteId('cite_note-2-5'), '2');
});

test('refNameFromNoteId handles empty and missing input without throwing', () => {
    assert.equal(refNameFromNoteId(''), null);
    assert.equal(refNameFromNoteId(null), null);
    assert.equal(refNameFromNoteId(undefined), null);
});

test('a named ref cited once collects its ref name from the footnote id', () => {
    const doc = buildDoc(
        '<p>The bridge opened in 1998.@@smith2001-1@@</p>',
        { 'smith2001-1': `Smith, J. ${link('https://example.com/bridge')}` }
    );
    const [c] = collectCitations(doc.getElementById('mw-content-text'));
    assert.equal(c.refName, 'smith2001');
});

test('a named ref cited twice carries the same ref name on both occurrences', () => {
    const doc = buildDoc(
        `<p>First claim about the bridge.@@smith2001-1@@ Second, separate claim.@@smith2001-1@@</p>`,
        { 'smith2001-1': `Smith, J. ${link('https://example.com/bridge')}` }
    );
    const citations = collectCitations(doc.getElementById('mw-content-text'));
    assert.equal(citations.length, 2);
    assert.equal(citations[0].refName, 'smith2001');
    assert.equal(citations[1].refName, 'smith2001');
});

test('adjacent citations share one group; a text break starts a new one', () => {
    const doc = buildDoc(
        '<p>The treaty was signed in Paris in 1990.@@1@@@@2@@ It was later revised.@@3@@</p>',
        {
            1: link('https://example.com/a'),
            2: link('https://example.com/b'),
            3: link('https://example.com/c'),
        }
    );

    const citations = collectCitations(doc.getElementById('mw-content-text'));
    assert.equal(citations.length, 3);

    const [one, two, three] = citations;
    assert.equal(one.groupSize, 2);
    assert.equal(two.groupSize, 2);
    assert.equal(one.groupId, two.groupId, '[1][2] are adjacent, so one group');
    assert.deepEqual(one.groupCitationNumbers, ['1', '2']);
    assert.equal(one.groupIndex, 0);
    assert.equal(two.groupIndex, 1);

    assert.equal(three.groupSize, 1, 'prose between [2] and [3] breaks the group');
    assert.notEqual(three.groupId, one.groupId);
});

test('punctuation between adjacent refs breaks the group', () => {
    const doc = buildDoc(
        '<p>Several sources agree.@@1@@, @@2@@</p>',
        { 1: link('https://example.com/a'), 2: link('https://example.com/b') }
    );

    const citations = collectCitations(doc.getElementById('mw-content-text'));
    assert.equal(citations.length, 2);
    assert.equal(citations[0].groupSize, 1);
    assert.equal(citations[1].groupSize, 1);
});

test('works against Parsoid-style hrefs, which do not start with #', () => {
    const doc = buildDoc(
        '<p>The bridge opened to traffic in 1998.@@1@@</p>',
        { 1: link('https://example.com/bridge') },
        { hrefStyle: 'parsoid' }
    );

    // Parsoid output has no #mw-content-text wrapper, so the document is the root.
    const citations = collectCitations(doc);

    assert.equal(citations.length, 1, 'Parsoid anchors must not be skipped');
    assert.equal(citations[0].refId, 'cite_note-1');
    assert.equal(citations[0].url, 'https://example.com/bridge');
});

test('a short leading claim is kept and flagged as skipped, never widened to the container', () => {
    // extractClaimText() used to replace a slice under 10 characters with the
    // whole container, which pulled in text *after* the citation. Now the
    // slice stays what it is and collectCitations() flags it instead.
    const doc = buildDoc(
        '<p>Yes.@@1@@ The bridge opened to traffic in 1998.@@2@@</p>',
        { 1: link('https://example.com/a'), 2: link('https://example.com/b') }
    );

    const citations = collectCitations(doc.getElementById('mw-content-text'));

    assert.deepEqual(citations.map(c => c.citationNumber), ['1', '2']);
    assert.equal(citations[0].claimText, 'Yes.');
    assert.equal(citations[0].skipReason, CLAIM_TOO_SHORT);
    assert.equal(citations[1].claimText, 'The bridge opened to traffic in 1998.');
    assert.equal(citations[1].skipReason, null);
});

test('a list item that opens with a short name before its citation is skipped, not given the text after it', () => {
    // The List of Ezhavas case: "R. Sankar[9] - former Chief Minister of
    // Kerala. First Congress leader ...". The old container fallback plus
    // sentence scope produced "First Congress leader to become Chief
    // Minister, and first Ezhava to hold the post." — text that follows [9].
    const doc = buildDoc(
        '<ul><li><a href="/wiki/R._Sankar">R. Sankar</a>@@9@@ - former Chief Minister of Kerala. '
        + 'First <a href="/wiki/Congress">Congress</a> leader to become Chief Minister, and first Ezhava to hold the post.</li></ul>',
        { 9: link('https://example.com/sankar') }
    );
    const root = doc.getElementById('mw-content-text');

    const [paragraph] = collectCitations(root);
    assert.equal(paragraph.claimText, 'R. Sankar');
    assert.equal(paragraph.skipReason, CLAIM_TOO_SHORT);

    // lastSentence() splits the initial off ("Sankar") — it is naive about
    // abbreviations by design — but either way nothing after [9] gets in.
    const [sentence] = collectCitations(root, { claimScope: 'sentence' });
    assert.ok(!sentence.claimText.includes('Congress'), sentence.claimText);
    assert.equal(sentence.skipReason, CLAIM_TOO_SHORT);
});

test('sentence scope skips a citation whose final sentence is too short, even when the span before it is long', () => {
    const doc = buildDoc(
        '<p>The bridge opened to traffic in 1998. Yes.@@1@@</p>',
        { 1: link('https://example.com/a') }
    );
    const root = doc.getElementById('mw-content-text');

    assert.equal(collectCitations(root)[0].skipReason, null);
    const [narrowed] = collectCitations(root, { claimScope: 'sentence' });
    assert.equal(narrowed.claimText, 'Yes.');
    assert.equal(narrowed.skipReason, CLAIM_TOO_SHORT);
});

test('minClaimLength is configurable', () => {
    const doc = buildDoc(
        '<p>Yes.@@1@@</p>',
        { 1: link('https://example.com/a') }
    );

    const root = doc.getElementById('mw-content-text');
    assert.equal(collectCitations(root)[0].skipReason, CLAIM_TOO_SHORT);
    assert.equal(collectCitations(root, { minClaimLength: 1 })[0].skipReason, null);
});

test('claimScope "sentence" narrows a two-sentence claim to the last sentence', () => {
    const doc = buildDoc(
        '<p>Paris is the capital of France. It is on the Seine.@@1@@</p>',
        { 1: link('https://example.com/paris') }
    );

    const root = doc.getElementById('mw-content-text');
    const [fullScope] = collectCitations(root);
    const [sentenceScope] = collectCitations(root, { claimScope: 'sentence' });
    assert.ok(fullScope.claimText.includes('Paris is the capital of France'));
    assert.equal(sentenceScope.claimText, 'It is on the Seine.');
});

test('a citation with no fetchable URL is kept, with url null', () => {
    const doc = buildDoc(
        '<p>The bridge opened to traffic in 1998.@@1@@</p>',
        { 1: 'Smith, J. <i>A History of Bridges</i>, 2001. ISBN 978-0000000000' }
    );

    const citations = collectCitations(doc.getElementById('mw-content-text'));
    assert.equal(citations.length, 1, 'offline sources still surface as citations');
    assert.equal(citations[0].url, null);
});

test('the same named ref cited twice yields two distinct citations', () => {
    // Both occurrences point at the same footnote, as {{r|Foo}} does.
    const doc = new JSDOM(`<!DOCTYPE html><body><div id="mw-content-text">
        <p>The first claim about the bridge is here.<sup id="cite_ref-a-0" class="reference"><a href="#cite_note-a">[1]</a></sup></p>
        <p>A separate later claim about the bridge.<sup id="cite_ref-a-1" class="reference"><a href="#cite_note-a">[1]</a></sup></p>
        <ol class="references"><li id="cite_note-a">${link('https://example.com/a')}</li></ol>
    </div></body>`).window.document;

    const citations = collectCitations(doc.getElementById('mw-content-text'));

    assert.equal(citations.length, 2, 'each occurrence is its own citation');
    assert.notEqual(
        citations[0].groupId, citations[1].groupId,
        'occurrences in different paragraphs must not collapse into one group'
    );
    assert.equal(citations[0].groupSize, 1);
    assert.equal(citations[1].groupSize, 1);
});

test('resolves URL and page number when the root is a DocumentFragment, not a Document', () => {
    // The batch pipeline (service/run-extract.js, ia-load-test.js,
    // run-sweep.js) parses article HTML with JSDOM.fragment() rather than
    // new JSDOM(html).window.document, specifically to avoid a severe
    // memory leak: constructing a full Window/browsing context per article
    // (CSSOM, timers, navigator, ...) retains several MB per article that
    // global.gc() never reclaims, which OOMs a run of more than a couple
    // hundred candidates. JSDOM.fragment() sidesteps that because it never
    // builds a Window at all.
    //
    // That swap is only safe because collectCitations() calls
    // getElementById directly on whatever root it is given, never through
    // root.ownerDocument. A DocumentFragment's .ownerDocument is a separate,
    // empty shell document — the fragment's own content was never attached
    // to it — so .ownerDocument.getElementById() silently returns null for
    // ids that are right there in the fragment, which is exactly what broke
    // URL and page-number resolution the first time this was tried (both
    // depend on looking up the footnote by id from the inline citation
    // marker). This test pins that a fragment root resolves correctly.
    const root = JSDOM.fragment(
        `<div id="mw-content-text"><p>The bridge opened to traffic in 1998.` +
        `<sup id="cite_ref-1" class="reference"><a href="#cite_note-1">[1]</a></sup></p>` +
        `<ol class="references"><li id="cite_note-1">${link('https://example.com/bridge')} p. 42.</li></ol></div>`
    );

    const citations = collectCitations(root);
    assert.equal(citations.length, 1);
    assert.equal(citations[0].url, 'https://example.com/bridge');
    assert.equal(citations[0].pageNum, 42);
});

test('returns an empty array for a root with no citations, and for no root', () => {
    const doc = buildDoc('<p>Nothing cited here at all.</p>', {});
    assert.deepEqual(collectCitations(doc.getElementById('mw-content-text')), []);
    assert.deepEqual(collectCitations(null), []);
    assert.deepEqual(collectCitations(undefined), []);
});

test('separate claims get distinct group ids even when their markers share one HTML id', () => {
    // Old-style {{ref}} footnotes (ruwiki's «Балтиец (вагон метро)» tables)
    // render every marker for one note with the same id="ref_1".
    const marker = '<sup id="ref_1" class="reference"><a href="#endnote_1">a</a></sup>';
    const doc = new JSDOM(
        `<!DOCTYPE html><body><div id="mw-content-text">` +
        `<p>The first car series was built in Leningrad.${marker}</p>` +
        `<p>The second car series was built in Mytishchi.${marker}</p>` +
        `<ol class="references"><li id="endnote_1">Factory records.</li></ol></div></body>`
    ).window.document;

    const citations = collectCitations(doc.getElementById('mw-content-text'));
    assert.equal(citations.length, 2);
    assert.equal(citations[0].groupId, 'ref_1');
    assert.equal(citations[1].groupId, 'ref_1~2');
});

test('attachGroupMetadata is idempotent', () => {
    const doc = buildDoc(
        '<p>The treaty was signed in Paris in 1990.@@1@@@@2@@</p>',
        { 1: link('https://example.com/a'), 2: link('https://example.com/b') }
    );

    const citations = collectCitations(doc.getElementById('mw-content-text'));
    const before = citations.map(c => ({ ...c, refElement: undefined }));
    attachGroupMetadata(citations);
    const after = citations.map(c => ({ ...c, refElement: undefined }));

    assert.deepEqual(after, before, 're-running must not change group assignment');
});

test('a fragment root is never searched with its own getElementById, which walks the whole article under JSDOM', () => {
    const root = JSDOM.fragment(
        '<p>The bridge was opened to traffic in 1932.<sup id="cite_ref-1" class="reference"><a href="./T#cite_note-1">[1]</a></sup></p>'
        + '<ol><li id="cite_note-1"><a class="external text" href="https://a.example/first">first</a></li>'
        + '<li id="cite_note-1"><a class="external text" href="https://a.example/second">second</a></li></ol>'
    );
    root.getElementById = () => { throw new Error('O(document) lookup'); };
    const [citation] = collectCitations(root);
    assert.equal(citation.url, 'https://a.example/first', 'the first element with a repeated id wins');
    assert.match(citation.referenceText, /first/);
});

test('a footnote cited many times is read once', () => {
    const marks = [1, 2, 3].map(n =>
        `<p>Statement number ${n} about the bridge.<sup id="cite_ref-a_${n}" class="reference"><a href="./T#cite_note-a-1">[1]</a></sup></p>`).join('');
    const root = JSDOM.fragment(`${marks}<ol><li id="cite_note-a-1"><a class="external text" href="https://a.example/x">A source</a></li></ol>`);
    const footnote = root.querySelector('li');
    let clones = 0;
    const clone = footnote.cloneNode.bind(footnote);
    footnote.cloneNode = deep => { clones++; return clone(deep); };
    const citations = collectCitations(root);
    assert.equal(clones, 1);
    assert.deepEqual(citations.map(c => [c.url, c.referenceText, c.refName]),
        Array(3).fill(['https://a.example/x', 'A source', 'a']));
});
