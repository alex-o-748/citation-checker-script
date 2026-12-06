import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { collectCitations } from '../core/citations.js';
import {
    seededRandom, countWikitextMarkers, isDisambiguation, acceptProbability,
    samplingWeight, markerLocation, isEligible, sectionHeading, weightedShare,
} from '../benchmark/fidelity/sampling.js';

test('seededRandom is reproducible and seed-dependent', () => {
    const a = seededRandom('ff'), b = seededRandom('ff'), c = seededRandom('other');
    const xs = Array.from({ length: 5 }, () => a());
    assert.deepEqual(xs, Array.from({ length: 5 }, () => b()));
    assert.notDeepEqual(xs, Array.from({ length: 5 }, () => c()));
    assert.ok(xs.every(x => x >= 0 && x < 1));
});

test('countWikitextMarkers counts refs, reuses, sfn and {{r}}, not notes or comments', () => {
    const wt = [
        'A.<ref>Source one</ref> B.<ref name="x">Two</ref> C.<ref name="x" />',
        'D.{{sfn|Smith|2001|p=4}} E.{{r|x|y}} F.{{r|z|p=5}}',
        'G.<ref group="note">explanation</ref> H.{{efn|a note}}',
        '<!-- I.<ref>commented out</ref> -->',
        '== References ==\n<references />\n{{reflist}}',
    ].join('\n');
    // 3 ref tags + 1 sfn + 2 + 1 names in {{r}}
    assert.equal(countWikitextMarkers(wt), 7);
});

test('isDisambiguation recognises the usual templates only', () => {
    assert.ok(isDisambiguation('Foo may refer to:\n{{disambiguation}}'));
    assert.ok(isDisambiguation('{{hndis|Smith, John}}'));
    assert.ok(!isDisambiguation('An article citing {{cite web|title=disambiguation pages}}'));
});

test('acceptance is proportional to the count, capped, and the weight inverts it', () => {
    assert.equal(acceptProbability(50, 500), 0.1);
    assert.equal(acceptProbability(1500, 500), 1);
    assert.equal(acceptProbability(0, 500), 0);
    // Rendered count equal to the wikitext count: every marker weighs 1.
    assert.equal(samplingWeight(40, 40, 500), 1);
    // Above the cap, an article's markers weigh more: it was under-sampled.
    assert.equal(samplingWeight(1500, 1500, 500), 3);
    // Wikitext showing no marker: floor of 1.
    assert.equal(samplingWeight(3, 0, 500), 3);
});

function parsoid(body) {
    return JSDOM.fragment(`<section data-mw-section-id="0">${body}</section>
<ol class="mw-references references">
<li id="cite_note-1"><span class="mw-reference-text">One.</span></li>
<li id="cite_note-2"><span class="mw-reference-text">Two.</span></li>
<li id="cite_note-3"><span class="mw-reference-text">Three.</span></li>
<li id="cite_note-4"><span class="mw-reference-text">Four.</span></li>
<li id="cite_note-5"><span class="mw-reference-text">Five.</span></li>
<li id="cite_note-6"><span class="mw-reference-text">Six.</span></li>
</ol>`);
}
const ref = n => `<sup class="mw-ref reference"><a href="./A#cite_note-${n}">[${n}]</a></sup>`;

test('markerLocation: only single markers in prose or lists are eligible', () => {
    const frag = parsoid(`
<table class="infobox"><tr><td>Born 1900${ref(1)}</td></tr></table>
<p>A sentence in prose.${ref(2)} Another sentence, cited twice.${ref(3)}${ref(4)}</p>
<ul><li>An item in a list${ref(5)}</li></ul>
<table class="wikitable"><tr><td>A cell${ref(6)}</td></tr></table>
<p>An explanatory note.<sup class="mw-ref reference"><a href="./A#cite_note-a">[a]</a></sup></p>
<p>${ref(1)}</p>`);
    const locs = collectCitations(frag).map(c => [c.citationNumber, markerLocation(c)]);
    assert.deepEqual(locs, [
        ['1', 'infobox'], ['2', 'prose'], ['3', 'group'], ['4', 'group'],
        ['5', 'list'], ['6', 'table'], ['a', 'note'], ['1', 'no_claim'],
    ]);
    assert.deepEqual(locs.filter(([, l]) => isEligible(l)).map(([n]) => n), ['2', '5']);
});

test('sectionHeading reads Parsoid section wrappers', () => {
    const frag = JSDOM.fragment(`<section data-mw-section-id="0"><p id="lead">Lead.</p></section>
<section data-mw-section-id="1"><h2>Career</h2><p id="body">Body.</p>
<section data-mw-section-id="2"><h3>Later life</h3><p id="sub">Sub.</p></section></section>`);
    assert.equal(sectionHeading(frag.getElementById('lead')), '(lead)');
    assert.equal(sectionHeading(frag.getElementById('body')), 'Career');
    assert.equal(sectionHeading(frag.getElementById('sub')), 'Later life');
});

test('weightedShare weights rows and reports the effective sample size', () => {
    const rows = [{ weight: 1, ok: true }, { weight: 1, ok: false }, { weight: 2, ok: true }];
    const r = weightedShare(rows, x => x.ok);
    assert.equal(r.share, 0.75);
    assert.equal(r.n, 3);
    assert.ok(Math.abs(r.effectiveN - 16 / 6) < 1e-9);
});
