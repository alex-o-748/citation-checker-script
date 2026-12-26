import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { LEAD_OUTCOMES } from '../core/lead-check.js';

const MAIN_JS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'main.js');

// main.js is a browser userscript IIFE that expects `mw`, so it can't be
// imported directly. Lift generateWikitextReport()/generatePlainTextReport()
// (plus the small helpers they call) out of the source, same approach as
// report_filters.test.js and feedback_controls.test.js.
function classMethod(name) {
  const src = fs.readFileSync(MAIN_JS, 'utf8');
  const open = `\n        ${name}(`;
  const start = src.indexOf(open);
  assert.ok(start !== -1, `${name}() not found in main.js — did the method get renamed?`);
  const end = src.indexOf('\n        }\n', start);
  assert.ok(end !== -1, `${name}() has no closing brace at class indentation`);
  return src.slice(start + 1, end + '\n        }'.length);
}

function methods() {
  const start = classMethod('generateWikitextReport');
  // generatePlainTextReport ends right before copyReportToClipboard(); its
  // own closing brace isn't followed by the usual blank-line pattern used by
  // classMethod(), so it's captured alongside generateWikitextReport by
  // slicing between the two known markers instead.
  const src = fs.readFileSync(MAIN_JS, 'utf8');
  const wikitextStart = src.indexOf('\n        generateWikitextReport() {');
  const plaintextEnd = src.indexOf('\n        async copyReportToClipboard(format) {');
  assert.ok(wikitextStart !== -1 && plaintextEnd !== -1, 'report generators not found in main.js');
  const reportMethods = src.slice(wikitextStart + 1, plaintextEnd);
  // The lead section's export (leadReportLines) and the set-aside filter
  // (getCountedReportUnits) are lifted too, so the exports are tested as
  // shipped: with no lead check in the run, both are no-ops.
  return [
    classMethod('reasonTypeLabel'), classMethod('escapeWikitableCell'), classMethod('citationAnchor'),
    classMethod('getCountedReportUnits'), classMethod('leadReportLines'), reportMethods,
  ].join('\n');
}

function makeHarness(reportUnits, { revId = null, state = {} } = {}) {
  const mw = { config: { get: key => (key === 'wgTitle' ? 'Test Article' : null) } };
  const Harness = new Function('mw', 'LEAD_OUTCOMES', `
    const SKIPPED_VERDICT = 'SKIPPED';
    const SCRIPT_VERSION = '9.9';
    class Harness {
      constructor(reportUnits) {
        this.reportUnits = reportUnits;
        this.reportRevisionId = ${JSON.stringify(revId)};
        this.reportTokenUsage = { input: 0, output: 0 };
        this.providers = { claude: { name: 'Claude', model: 'claude-sonnet-4-6' }, openai: { name: 'OpenAI', model: 'gpt-x' } };
        this.currentProvider = 'claude';
        this.reportLead = null;
        this.reportStopped = null;
      }
      t(en, params) {
        let s = en;
        if (params) for (const k of Object.keys(params)) s = s.split('{' + k + '}').join(String(params[k]));
        return s;
      }
      getReportUnits() { return this.reportUnits; }
      getRevisionPermalinkUrl() { return null; }
${methods()}
    }
    return Harness;
  `)(mw, LEAD_OUTCOMES);

  return Object.assign(new Harness(reportUnits), state);
}

const baseUnit = (overrides) => ({
  citationNumber: 1,
  claimText: 'The bridge opened in 1998.',
  url: 'https://example.com/bridge',
  refElement: null,
  verdict: 'NOT SUPPORTED',
  comments: 'Source says 2002, not 1998.',
  quoteDisplay: '',
  truncated: false,
  ...overrides,
});

test('wikitext report tags a contradiction NOT SUPPORTED row', () => {
  const harness = makeHarness([baseUnit({ reason_type: 'contradiction' })]);
  const wikitext = harness.generateWikitextReport();
  assert.match(wikitext, /Not supported \(Contradiction\)/);
});

test('wikitext report tags an omission NOT SUPPORTED row', () => {
  const harness = makeHarness([baseUnit({ reason_type: 'omission', comments: 'Source never mentions this.' })]);
  const wikitext = harness.generateWikitextReport();
  assert.match(wikitext, /Not supported \(Omission\)/);
});

test('wikitext report leaves other verdicts and reason-type-less rows untagged', () => {
  const harness = makeHarness([
    baseUnit({ verdict: 'SUPPORTED', reason_type: null, comments: 'Matches.' }),
    baseUnit({ citationNumber: 2, reason_type: null }),
  ]);
  const wikitext = harness.generateWikitextReport();
  assert.doesNotMatch(wikitext, /Supported \(/);
  assert.match(wikitext, /\|\s*\{\{cross\}\} Not supported\s*\|\|/);
});

test('plain text report tags a contradiction NOT SUPPORTED row', () => {
  const harness = makeHarness([baseUnit({ reason_type: 'contradiction' })]);
  const text = harness.generatePlainTextReport();
  assert.match(text, /^\[1\] NOT SUPPORTED \(Contradiction\)$/m);
});

test('wikitext report has no Submit column and puts the quote in its own column', () => {
  const harness = makeHarness([baseUnit({
    reason_type: 'contradiction',
    quoteDisplay: 'The bridge opened in August 2002.',
    comments: 'Source says 2002, not 1998.',
  })]);
  const wikitext = harness.generateWikitextReport();
  assert.doesNotMatch(wikitext, /Submit/);
  assert.match(wikitext, /! # !! Claim !! Verdict !! Source !! Quote !! Comments/);
  // Header has 6 columns, and the data row has 6 cells (five `||` separators).
  const dataRow = wikitext.split('\n').find(line => line.startsWith('| ['));
  assert.ok(dataRow, 'expected a data row starting with the citation cell');
  assert.equal((dataRow.match(/\|\|/g) || []).length, 5);
  assert.match(dataRow, /\|\| ''"The bridge opened in August 2002\."'' \|\|/);
  // The quote text is not duplicated into the comments cell.
  const commentsCell = dataRow.split('||').pop();
  assert.doesNotMatch(commentsCell, /bridge opened in August 2002/);
});

test('wikitext report puts an em dash in the Quote column when there is nothing to quote', () => {
  const harness = makeHarness([baseUnit({ reason_type: 'omission', quoteDisplay: '' })]);
  const wikitext = harness.generateWikitextReport();
  const dataRow = wikitext.split('\n').find(line => line.startsWith('| ['));
  const cells = dataRow.split('||').map(c => c.trim());
  assert.equal(cells[4], '—');
});

// One source cited twice: both markers share the footnote's href, and only
// the marker's own id says which claim a row is about.
const markers = (...sups) => [...new JSDOM(sups.join(' ')).window.document.querySelectorAll('a')];

test('wikitext report links each use of a source to its own marker, not the shared footnote', () => {
  const refs = markers(
    '<sup id="cite_ref-roche_1-0" class="reference"><a href="#cite_note-roche-1">[1]</a></sup>',
    '<sup id="cite_ref-roche_1-1" class="reference"><a href="#cite_note-roche-1">[1]</a></sup>');
  const wiki = makeHarness(refs.map(refElement => baseUnit({ refElement })), { revId: 42 }).generateWikitextReport();
  assert.ok(wiki.includes('[[Special:PermanentLink/42#cite_ref-roche_1-0|&#91;1&#93;]]'));
  assert.ok(wiki.includes('[[Special:PermanentLink/42#cite_ref-roche_1-1|&#91;1&#93;]]'));
  assert.doesNotMatch(wiki, /cite_note/);
});

test('members of a combined group link to their own markers', () => {
  const [a, b] = markers(
    '<sup id="cite_ref-a_1-2" class="reference"><a href="#cite_note-a-1">[1]</a></sup>',
    '<sup id="cite_ref-2" class="reference"><a href="#cite_note-2">[2]</a></sup>');
  const unit = baseUnit({ isGroup: true, members: [{ citationNumber: 1, refElement: a }, { citationNumber: 2, refElement: b }] });
  const wiki = makeHarness([unit], { revId: 42 }).generateWikitextReport();
  assert.match(wiki, /#cite_ref-a_1-2\|.*#cite_ref-2\|/);
});

test('a marker without a cite_ref id falls back to the footnote, and an odd ref name cannot end the link', () => {
  const [noId, odd] = markers(
    '<sup class="reference"><a href="#cite_note-3">[3]</a></sup>',
    '<sup id="cite_ref-a|b]]_4-0" class="reference"><a href="#cite_note-4">[4]</a></sup>');
  const wiki = makeHarness([baseUnit({ refElement: noId }), baseUnit({ refElement: odd })], { revId: 42 }).generateWikitextReport();
  assert.ok(wiki.includes('#cite_note-3|'));
  assert.ok(wiki.includes('#cite_ref-a%7Cb%5D%5D_4-0|'));
});

test('wikitext report shows the claim beside the citation number, with its markup neutralized', () => {
  const claimText = "If a < b | {c}, see [[d]] ''e'' ~~~~";
  const wiki = makeHarness([baseUnit({ claimText })]).generateWikitextReport();
  const cells = wiki.split('\n').find(line => line.startsWith('| [')).split('||').map(c => c.trim());
  assert.equal(cells[1], 'If a &lt; b &#124; &#123;c&#125;, see &#91;&#91;d]] &#39;&#39;e&#39;&#39; &#126;&#126;&#126;~');
});

test('plain text report tags an omission NOT SUPPORTED row for a combined group', () => {
  const harness = makeHarness([{
    isGroup: true,
    groupCitationNumbers: [1, 2],
    claimText: 'The bridge opened in 1998 and cost $2M.',
    members: [{ citationNumber: 1, url: 'https://a.example' }, { citationNumber: 2, url: 'https://b.example' }],
    verdict: 'NOT SUPPORTED',
    reason_type: 'omission',
    comments: 'Neither source mentions the cost.',
    quoteDisplay: '',
    truncated: false,
  }]);
  const text = harness.generatePlainTextReport();
  assert.match(text, /^\[1\]\[2\] \(combined\) NOT SUPPORTED \(Omission\)$/m);
});

test('a set-aside lead citation is left out of both exports, and no lead section appears without a lead check', () => {
  const units = [baseUnit({ citationNumber: 1 }), baseUnit({ citationNumber: 2, verdict: 'PARTIALLY SUPPORTED', leadDemoted: true })];
  const h = makeHarness(units);
  const wiki = h.generateWikitextReport();
  assert.match(wiki, /\[1\]/);
  assert.doesNotMatch(wiki, /\[2\]/);
  assert.match(wiki, /0 partially supported, 1 not supported/);
  assert.doesNotMatch(wiki, /Lead vs body/);
  assert.doesNotMatch(h.generatePlainTextReport(), /\[2\]/);
});

test('skipped and failed rows are counted as not checked, never as an unavailable source', () => {
  const h = makeHarness([
    baseUnit({ citationNumber: 1, verdict: 'SOURCE UNAVAILABLE' }),
    baseUnit({ citationNumber: 2, verdict: 'SKIPPED' }),
    baseUnit({ citationNumber: 3, verdict: 'ERROR', comments: 'HTTP 500' }),
  ]);
  const wiki = h.generateWikitextReport();
  assert.match(wiki, /1 source unavailable out of 3 citations/);
  assert.match(wiki, /^Not checked: 2 \(claim too short, or the check failed\)\.$/m);
  const text = h.generatePlainTextReport();
  assert.match(text, /^Summary: 0 supported, .*1 source unavailable out of 3 citations\.$/m);
  assert.match(text, /^Not checked: 2/m);
  // Labels, not raw verdict codes.
  assert.match(text, /^\[2\] Skipped \(claim too short to check\)$/m);
  assert.doesNotMatch(text, /SKIPPED/);
});

test('no "Not checked" line when every claim got a verdict', () => {
  const h = makeHarness([baseUnit({})]);
  assert.doesNotMatch(h.generateWikitextReport(), /Not checked/);
  assert.doesNotMatch(h.generatePlainTextReport(), /Not checked/);
});

test('the exports name the model the run used, not the one selected now', () => {
  const h = makeHarness([baseUnit({})], { state: { reportProvider: 'openai', currentProvider: 'claude' } });
  assert.match(h.generateWikitextReport(), /using gpt-x/);
  assert.match(h.generatePlainTextReport(), /^Provider: OpenAI$/m);
});

test('both exports name the script version', () => {
  const h = makeHarness([baseUnit({})]);
  assert.match(h.generateWikitextReport(), /\|Source Verifier\]\] 9\.9 using /);
  assert.match(h.generatePlainTextReport(), /^Source Verifier 9\.9$/m);
});

test('a stopped run says where it stopped, in both exports', () => {
  const h = makeHarness([baseUnit({})], { state: { reportStopped: { done: 1, total: 40 } } });
  assert.match(h.generateWikitextReport(), /^Cancelled after 1 of 40 citations\.$/m);
  assert.match(h.generatePlainTextReport(), /^Cancelled after 1 of 40 citations\.$/m);
  assert.doesNotMatch(makeHarness([baseUnit({})]).generatePlainTextReport(), /Cancelled/);
});

// The saved copy of a run still going is written as if the page were left
// at that moment (savedReportTexts()): it says interrupted, not cancelled.
test('an interrupted run says so, in both exports', () => {
  const h = makeHarness([baseUnit({})], { state: { reportStopped: { done: 1, total: 40, interrupted: true } } });
  assert.match(h.generateWikitextReport(), /^Interrupted after 1 of 40 citations\.$/m);
  assert.match(h.generatePlainTextReport(), /^Interrupted after 1 of 40 citations\.$/m);
  assert.doesNotMatch(h.generatePlainTextReport(), /Cancelled/);
  const one = makeHarness([baseUnit({})], { state: { reportStopped: { done: 0, total: 1, interrupted: true } } });
  assert.match(one.generatePlainTextReport(), /^Interrupted after 0 of 1 citation\.$/m);
});

test('the plain text report carries the whole claim', () => {
  const claimText = 'The bridge, '.repeat(20) + 'opened in 1998.';
  const text = makeHarness([baseUnit({ claimText })]).generatePlainTextReport();
  assert.ok(text.includes(`Claim: ${claimText}`));
});

test('a lead check that was stopped is reported as not checked, not left out', () => {
  const reportLead = { sentences: [{ text: 'A.' }, { text: 'B.' }], results: [], state: 'stopped' };
  const h = makeHarness([baseUnit({})], { state: { reportLead } });
  assert.match(h.generateWikitextReport(), /=== Lead vs body ===\nnot checked \(stopped\)/);
  assert.match(h.generatePlainTextReport(), /^Lead vs body: not checked \(stopped\)$/m);
});

test('a lead check stopped part-way says how far it got', () => {
  const reportLead = {
    sentences: [{ text: 'A.' }, { text: 'B.' }, { text: 'C.' }],
    results: [{ text: 'A.', outcome: LEAD_OUTCOMES.COVERED }],
    state: 'done',
  };
  const h = makeHarness([baseUnit({})], { state: { reportLead } });
  assert.match(h.generateWikitextReport(), /1 of 3 lead sentences are covered in the body\. Stopped after 1 of 3 sentences\./);
  const done = { ...reportLead, sentences: reportLead.sentences.slice(0, 1) };
  assert.doesNotMatch(makeHarness([baseUnit({})], { state: { reportLead: done } }).generateWikitextReport(), /Stopped after/);
});
