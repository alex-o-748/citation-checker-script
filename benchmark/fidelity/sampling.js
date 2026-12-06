// Footnote Fidelity: drawing a random sample of citations from a wiki.
//
// The estimand is "the share of citations whose source supports the claim"
// (meta:WikiCred/Labs/Projects/FootnoteFidelity), so every eligible citation
// on the wiki should be equally likely to be drawn. Citations are very unevenly
// spread over articles (on a 1,000-article enwiki probe, 2026-12-05: median 6
// per article, mean 16, the top 10% of articles holding 59% of them), so
// "random article, then a citation in it" would massively over-weight stubs.
//
// The draw is two-stage, and at most one citation per article:
//
//   1. A uniformly random article is accepted with probability
//      min(W, cap) / cap, where W is a cheap marker count from its wikitext.
//   2. In the accepted article's rendered HTML (pinned to the revision whose
//      wikitext was counted), one eligible marker is picked uniformly from
//      the E eligible ones.
//
// A marker's inclusion probability is then min(W, cap) / cap / E, which is
// not exactly uniform: W is only an estimate of E (templates can emit refs
// the wikitext doesn't show, and W counts ineligible markers too). The weight
// E / min(W, cap) corrects for that, so the estimate is a weighted share.
// For most articles the weight is close to the article-wide average E/W; it
// is large only when the wikitext badly undercounts.
//
// Pure functions only: the network runner is draw_sample.js.

// Seeded PRNG (mulberry32) so the accept/reject coins and the marker picks
// are reproducible from the published seed, given the same list of drawn
// articles (list=random itself can't be seeded, so draws.json records it).
export function seededRandom(seed) {
    let h = 1779033703 ^ String(seed).length;
    for (const ch of String(seed)) {
        h = Math.imul(h ^ ch.charCodeAt(0), 3432918353);
        h = (h << 13) | (h >>> 19);
    }
    let a = h >>> 0;
    return function next() {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const DISAMBIG_RE = /\{\{\s*(?:[\w ]*disambig[\w ]*|dab|hndis|geodis|numberdis|schooldis|mathdab)\s*[|}]/i;

export function isDisambiguation(wikitext) {
    return DISAMBIG_RE.test(wikitext || '');
}

// Footnote markers as the wikitext shows them: every <ref> tag (a named
// reuse `<ref name="x" />` is a marker of its own), {{sfn}}-family short
// cites, and each name in {{r|a|b}}. Refs with a group= are explanatory notes,
// not citations. Comments are stripped first, since commented-out refs don't
// render. This is an estimate of the rendered count, used only to decide
// acceptance; the weight corrects for its error.
export function countWikitextMarkers(wikitext) {
    const text = (wikitext || '').replace(/<!--[\s\S]*?-->/g, '');
    let markers = 0;
    for (const m of text.matchAll(/<ref(\s[^>]*)?\/?>/gi)) {
        if (/\bgroup\s*=/i.test(m[1] || '')) continue;
        markers++;
    }
    markers += [...text.matchAll(/\{\{\s*sfn[mp]?\s*\|/gi)].length;
    for (const m of text.matchAll(/\{\{\s*r\s*\|([^}]*)\}\}/gi)) {
        markers += m[1].split('|').filter(a => a.trim() && !a.includes('=')).length;
    }
    return markers;
}

export function acceptProbability(wikitextMarkers, cap) {
    return Math.min(wikitextMarkers, cap) / cap;
}

// Relative sampling weight of a drawn citation (inverse of its inclusion
// probability, up to the constant cap). An article whose wikitext shows no
// marker but renders some is only reachable through the W floor of 1, and
// carries a correspondingly large weight.
export function samplingWeight(eligibleMarkers, wikitextMarkers, cap) {
    return eligibleMarkers / Math.min(Math.max(wikitextMarkers, 1), cap);
}

// Where a marker sits, and so whether it is in scope. In scope: a marker on
// its own (not in an adjacent group like [3][4]) in running prose or a list
// item. Out of scope, by decision for the first sample (2026-12-05):
// explanatory notes, infoboxes, tables, captions, navigation, markers with
// no claim text before them (added 2026-12-06, after FF-163), and adjacent
// groups, whose claim is supported collectively and would need a different
// labelling question. Every marker gets exactly one reason, checked in this
// order, so the out-of-scope shares can be reported.
export const ELIGIBLE_LOCATIONS = new Set(['prose', 'list']);

export function markerLocation(citation) {
    const el = citation.refElement;
    if (!/^\d+$/.test(citation.citationNumber || '')) return 'note';
    if (el.closest('.mw-references-wrap, ol.references, .reflist, .refbegin')) return 'reference_list';
    if (el.closest('.infobox')) return 'infobox';
    if (el.closest('.navbox, .sidebar, .metadata, .ambox, .hatnote, .side-box')) return 'navigation';
    if (el.closest('table')) return 'table';
    if (el.closest('figure, figcaption, .thumb, .gallery, .gallerytext')) return 'caption';
    if ((citation.groupSize || 1) > 1) return 'group';
    // No claim text before it in its paragraph (e.g. a footnote alone above
    // the table it sources): nothing to label. Same rule as the rest of the
    // codebase's claim_too_short.
    if (citation.skipReason) return 'no_claim';
    if (el.closest('p')) return 'prose';
    if (el.closest('li, dd')) return 'list';
    return 'other';
}

export function isEligible(location) {
    return ELIGIBLE_LOCATIONS.has(location);
}

// The heading of the section a marker is in, from Parsoid's <section>
// wrappers; '(lead)' before the first heading.
export function sectionHeading(el) {
    let section = el.closest('section');
    while (section) {
        const h = section.querySelector(':scope > h2, :scope > h3, :scope > h4, :scope > h5, :scope > h6, :scope > .mw-heading > h2, :scope > .mw-heading > h3, :scope > .mw-heading > h4');
        if (h) return h.textContent.trim();
        section = section.parentElement && section.parentElement.closest('section');
    }
    return '(lead)';
}

// Population-weighted share, with the effective sample size (Kish), so a
// report can say how much the weights cost in precision.
export function weightedShare(rows, isPositive) {
    let num = 0, den = 0, sq = 0;
    for (const r of rows) {
        const w = r.weight;
        den += w;
        sq += w * w;
        if (isPositive(r)) num += w;
    }
    return { share: den ? num / den : NaN, n: rows.length, effectiveN: sq ? (den * den) / sq : 0 };
}
