import { test } from 'node:test';
import assert from 'node:assert/strict';

import { tokenize, tapMatches } from '../fact-hunt/lib/tokens.js';
import { createStore, fixGate, applyEvent, createState, DISMISS_AFTER } from '../fact-hunt/lib/store.js';
import { TOPICS, publicCard, reveal, judgeTap, nextCard, topicCounts } from '../fact-hunt/lib/cards.js';
import {
    fixSummary, tagSummary, tagText, editUrl, talkUrl, talkNote, sourceLink, sourceSaved, checkSentence, checkTag, readTags,
    revertedRevisions, SOURCE_TAG, SUMMARY_LIMIT,
} from '../fact-hunt/lib/wiki.js';
import { fixShareText, metaTags, pageMeta, shareTargets } from '../fact-hunt/lib/share.js';
import { wrapRuns, contextRuns, fixSvg, puzzleSvg } from '../fact-hunt/lib/og.js';
import { TOPIC_GROUPS } from '../service/cards/wiki.js';

const claim = 'Combat Zone Wrestling (CZW) is an American independent professional wrestling promotion founded in 1999 by John Zandig.';
const quote = 'CZW was born in a simpler time, way back in 1998, by John Zandig in Philadelphia';
const CARD = {
    id: '27c9765dd902', wiki: 'enwiki', host: 'en.wikipedia.org', pageTitle: 'Combat Zone Wrestling',
    section: { index: 0, title: null },
    claim: { text: claim, span: { start: claim.indexOf('1999'), end: claim.indexOf('1999') + 4 } },
    quote: { text: quote, span: { start: quote.indexOf('1998'), end: quote.indexOf('1998') + 4 } },
    findText: 'founded in 1999', sourceUrl: 'https://lastwordonsports.com/prowrestling/2022/06/28/combat-zone-wrestling/',
    sourceLabel: 'lastwordonsports.com', topics: ['film-tv'], monthlyViews: 5000,
};
const json = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

// ---- tokens ----

test('words are tap targets; numbers, dates and abbreviations stay whole', () => {
    const words = s => tokenize(s).map(t => s.slice(t.start, t.end));
    assert.deepEqual(words('Founded in 1999 by John Zandig.'), ['Founded', 'in', '1999', 'by', 'John', 'Zandig']);
    assert.deepEqual(words('186,842 residents; record 6–5; the U.S. team; 500M+ downloads; don’t'), ['186,842', 'residents', 'record', '6–5', 'the', 'U.S.', 'team', '500M', 'downloads', 'don’t']);
    assert.deepEqual(words('(CZW) “quoted”'), ['CZW', 'quoted']);
});

test('a tap counts on the flagged words or one word either side, not further', () => {
    const tokens = tokenize(claim);
    const index = word => tokens.findIndex(t => claim.slice(t.start, t.end) === word);
    assert.equal(tapMatches(tokens, index('1999'), CARD.claim.span), true);
    assert.equal(tapMatches(tokens, index('in'), CARD.claim.span), true);
    assert.equal(tapMatches(tokens, index('by'), CARD.claim.span), true);
    assert.equal(tapMatches(tokens, index('founded'), CARD.claim.span), false);
    assert.equal(tapMatches(tokens, index('Zandig'), CARD.claim.span), false);
    assert.equal(tapMatches(tokens, -1, CARD.claim.span), false);
    assert.equal(tapMatches(tokens, 999, CARD.claim.span), false);
    assert.equal(judgeTap(CARD, index('1999')), true);
});

test('a multi-word span matches anywhere inside it', () => {
    const c = 'In April 1984, the LTTE formally joined a common militant front.';
    const span = { start: 3, end: 13 };
    const tokens = tokenize(c);
    const at = w => tokens.findIndex(t => c.slice(t.start, t.end) === w);
    assert.equal(tapMatches(tokens, at('April'), span), true);
    assert.equal(tapMatches(tokens, at('1984'), span), true);
    assert.equal(tapMatches(tokens, at('LTTE'), span), false);
});

// ---- store and the stop rule ----

test('answers, holds, fixes and reverts update the card state', () => {
    let clock = Date.parse('2026-11-23T10:00:00Z');
    const store = createStore({ now: () => new Date(clock) });
    store.record({ t: 'answer', card: 'a', session: 's1', kind: 'caught' });
    assert.equal(store.card('a').caught, 1);
    assert.ok(store.answered('s1').has('a'));

    store.record({ t: 'hold', card: 'a', session: 's1', action: 'fix' });
    assert.equal(store.heldByOther('a', 's2'), true);
    assert.equal(store.heldByOther('a', 's1'), false);
    clock += 21 * 60 * 1000;
    assert.equal(store.heldByOther('a', 's2'), false, 'a hold lasts 20 minutes');

    store.record({ t: 'fixed', card: 'a', session: 's1', revisionId: 5, snapshot: { id: 'a' } });
    assert.equal(store.card('a').status, 'fixed');
    store.record({ t: 'fixed', card: 'a', session: 's2', revisionId: 6 });
    assert.equal(store.state.counts.fixed, 1, 'a card is fixed once');
    store.record({ t: 'reverted', card: 'a', revisionId: 5 });
    assert.equal(store.card('a').status, 'disputed');
    assert.equal(store.state.fixes[0].reverted, true);
});

test('a tagged source takes the card out of play without counting as a fix', () => {
    const at = '2026-12-24T10:00:00.000Z';
    const store = createStore({ now: () => new Date(at) });
    store.record({ t: 'hold', card: 'a', session: 's1', action: 'fix' });
    assert.equal(store.tagSince('a', 's1'), null, 'only setting out to tag counts');
    store.record({ t: 'hold', card: 'a', session: 's1', action: 'tag', at: '2026-12-24T10:05:00.000Z' });
    store.record({ t: 'hold', card: 'a', session: 's1', action: 'tag', at: '2026-12-24T10:09:00.000Z' });
    assert.equal(store.tagSince('a', 's1'), '2026-12-24T10:05:00.000Z', 'the first time: by the second they may have tagged it');
    assert.equal(store.tagSince('a', 's2'), null);
    assert.equal(store.heldByOther('a', 's2'), true);

    store.record({ t: 'tagged', card: 'a', session: 's1', revisionId: 8, how: 'tag' });
    store.record({ t: 'tagged', card: 'a', session: 's2', revisionId: 9, how: 'source' });
    assert.equal(store.card('a').status, 'tagged');
    assert.deepEqual(store.card('a').tag, { at, revisionId: 8, how: 'tag' });
    assert.equal(store.state.counts.tagged, 1, 'a card is tagged once');
    assert.equal(store.state.counts.fixed, 0);
    assert.deepEqual(store.state.fixes, [], 'the stop rule never sees it');

    store.record({ t: 'fixed', card: 'b', session: 's1', revisionId: 5 });
    store.record({ t: 'tagged', card: 'b', session: 's2', revisionId: 6, how: 'tag' });
    assert.equal(store.card('b').status, 'fixed', 'a fixed card stays fixed');
});

test('two sessions saying "they match" retire a card; one doesn\'t', () => {
    const state = createState();
    applyEvent(state, { t: 'answer', card: 'b', session: 's1', kind: 'same' });
    applyEvent(state, { t: 'answer', card: 'b', session: 's1', kind: 'same' });
    assert.equal(state.cards.get('b').status, 'open', 'the same person twice is one answer');
    applyEvent(state, { t: 'answer', card: 'b', session: 's2', kind: 'confirm_no' });
    assert.equal(DISMISS_AFTER, 2);
    assert.equal(state.cards.get('b').status, 'dismissed');
});

test('the stop rule: more than 10 reverted in a block of 50 switches Fix off, and only the owner turns it back on', () => {
    const fixes = n => Array.from({ length: n }, (_, i) => ({ card: `c${i}`, reverted: false }));
    const ten = fixes(50).map((f, i) => ({ ...f, reverted: i < 10 }));
    assert.equal(fixGate(ten).enabled, true, 'exactly 1 in 5 is allowed');
    const eleven = fixes(30).map((f, i) => ({ ...f, reverted: i < 11 }));
    const gate = fixGate(eleven);
    assert.equal(gate.enabled, false, 'an incomplete block that is already over the limit stops it');
    assert.match(gate.reason, /11 of fixes 1–30/);
    const later = [...fixes(50), ...fixes(20).map((f, i) => ({ ...f, reverted: i < 11 }))];
    assert.equal(fixGate(later).enabled, false, 'every block is judged on its own');
    assert.equal(fixGate(eleven, { override: 'on' }).enabled, true);
    assert.equal(fixGate([], { override: 'off' }).enabled, false);
});

test('a log written before tagging existed replays the same, and tags replay from a file', async () => {
    const { mkdtempSync, writeFileSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const file = join(mkdtempSync(join(tmpdir(), 'inacc-')), 'events.jsonl');
    const at = '2026-12-01T10:00:00.000Z';
    writeFileSync(file, [
        { at, t: 'answer', card: 'a', session: 's1', kind: 'caught' },
        { at, t: 'hold', card: 'a', session: 's1', action: 'fix' },
        { at, t: 'opened', card: 'a', session: 's1', target: 'editor', answered: true },
        { at, t: 'fixed', card: 'a', session: 's1', revisionId: 9, snapshot: { id: 'a' } },
        { at, t: 'reverted', card: 'a', revisionId: 9 },
        { at, t: 'hold', card: 'b', session: 's1', action: 'ask' },
        { at, t: 'asked', card: 'b', session: 's1' },
    ].map(e => JSON.stringify(e)).join('\n') + '\n');
    const old = createStore({ file });
    assert.deepEqual(['a', 'b'].map(id => old.card(id).status), ['disputed', 'asked']);
    assert.deepEqual(old.state.counts, { fixed: 1, tagged: 0, caught: 1, asked: 1, shared: 0, reverted: 1, openedArticle: 0, openedSource: 0, openedEditor: 1, openedTagEditor: 0 });

    old.record({ t: 'hold', card: 'c', session: 's1', action: 'tag', at });
    old.record({ t: 'hold', card: 'd', session: 's1', action: 'tag', at });
    old.record({ t: 'tagged', card: 'd', session: 's1', revisionId: 10, how: 'source' });
    const again = createStore({ file });
    assert.equal(again.tagSince('c', 's1'), at, 'a restart between tagging and coming back loses nothing');
    assert.equal(again.card('d').status, 'tagged');
    assert.equal(again.card('d').tag.how, 'source');
    assert.equal(again.state.counts.tagged, 1);
    assert.equal(again.state.counts.fixed, 1);
});

test('the event log replays from a file, skipping a torn last line', async () => {
    const { mkdtempSync, writeFileSync, readFileSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const dir = mkdtempSync(join(tmpdir(), 'inacc-'));
    const file = join(dir, 'events.jsonl');
    const first = createStore({ file });
    first.record({ t: 'answer', card: 'a', session: 's1', kind: 'caught' });
    first.record({ t: 'fixed', card: 'a', session: 's1', revisionId: 9 });
    writeFileSync(file, readFileSync(file, 'utf8') + '{"t":"answer","ca');
    const second = createStore({ file });
    assert.equal(second.card('a').status, 'fixed');
    assert.equal(second.state.counts.caught, 1);
    const line = JSON.parse(readFileSync(file, 'utf8').split('\n')[0]);
    assert.deepEqual(Object.keys(line).sort(), ['at', 'card', 'kind', 'session', 't'], 'nothing but the event is stored');
});

// ---- cards ----

test('the app topics match the builder topics', () => {
    assert.deepEqual(TOPICS.map(t => [t.id, t.label]), TOPIC_GROUPS.map(g => [g.id, g.label]));
});

test('the card sent before an answer carries no span, and its source link does not point at the answer', () => {
    const pub = publicCard(CARD);
    const text = JSON.stringify(pub);
    assert.doesNotMatch(text, /"span"/);
    assert.doesNotMatch(text, /claimSpan|quoteSpan|findText/);
    assert.ok(pub.claim.tokens.length > 5);
    // The whole quote, from its first four words to its last four.
    assert.equal(pub.sourceLink, `${CARD.sourceUrl}#:~:text=CZW%20was%20born%20in,John%20Zandig%20in%20Philadelphia`);
    // The article link highlights the whole sentence too, never the flagged words alone.
    assert.equal(pub.articleLink, 'https://en.wikipedia.org/wiki/Combat_Zone_Wrestling#:~:text=Combat%20Zone%20Wrestling%20(CZW),1999%20by%20John%20Zandig.');
});

test('reveal gives the spans and the three ways to act', () => {
    const r = reveal(CARD, { projectPage: 'User:Example/Fact Hunt', now: new Date('2026-12-24T12:00:00Z') });
    assert.equal(r.from, '1999');
    assert.equal(r.to, '1998');
    assert.equal(r.fix.findText, 'founded in 1999');
    assert.match(r.fix.editUrl, /^https:\/\/en\.wikipedia\.org\/w\/index\.php\?title=Combat\+Zone\+Wrestling&veaction=edit&section=0&summary=Corrected/);
    assert.match(r.ask.talkUrl, /title=Talk%3ACombat\+Zone\+Wrestling&action=edit&section=new&preloadtitle=/);
    // The fix offers no replacement text: the person writes the correction.
    assert.deepEqual(Object.keys(r.fix).sort(), ['editUrl', 'findText', 'summary']);
    assert.match(r.tag.editUrl, /&veaction=edit&section=0&summary=Tagged/);
    assert.equal(r.tag.findText, 'founded in 1999');
    assert.match(r.tag.text, /^\{\{Better source needed\|.*\|date=December 2026\}\}$/);
    assert.equal(r.tag.shownAs, 'better source needed');
    assert.deepEqual(r.section, { index: 0, title: null });
    assert.deepEqual(reveal({ ...CARD, section: undefined }).section, { index: null, title: null });
});

test('nextCard picks among the most-read available cards in the topic', () => {
    const cards = [
        { id: 'a', topics: ['sports'], monthlyViews: 10 },
        { id: 'b', topics: ['sports'], monthlyViews: 1000 },
        { id: 'c', topics: ['music'], monthlyViews: 5000 },
        { id: 'd', topics: ['sports'], monthlyViews: null },
    ];
    const all = () => true;
    assert.equal(nextCard(cards, { topic: 'sports', isAvailable: all, random: () => 0 }).id, 'b');
    assert.equal(nextCard(cards, { topic: 'sports', isAvailable: c => c.id !== 'b', random: () => 0 }).id, 'a');
    assert.equal(nextCard(cards, { topic: 'any', isAvailable: all, random: () => 0, pool: 1 }).id, 'c');
    assert.equal(nextCard(cards, { topic: 'food', isAvailable: all }), null);
    assert.deepEqual(topicCounts(cards, c => c.id !== 'a').sports, 2);
});

// ---- links into Wikipedia ----

test('the edit summary quotes the source in context, carries the hashtag, and fits in 500 characters', () => {
    const summary = fixSummary(CARD, { projectPage: 'User:Example/Fact Hunt' });
    assert.equal(summary, 'Corrected to match the cited source (lastwordonsports.com): "…time, way back in 1998, by John Zandig…" #facthunt ([[User:Example/Fact Hunt|what is this?]])');
    const long = { ...CARD, quote: { text: `${'word '.repeat(150)}1998 ${'more '.repeat(150)}`, span: { start: 750, end: 754 } } };
    assert.ok(fixSummary(long).length <= SUMMARY_LIMIT);
    assert.match(fixSummary(long), /1998/);
});

test('the tag names the month in UTC, and neither it nor its summary says the source is wrong', () => {
    assert.equal(tagText({ now: new Date('2026-12-31T23:59:00Z') }),
        '{{Better source needed|reason=The cited source says something different from this sentence, and may be wrong or out of date.|date=December 2026}}');
    assert.match(tagText({ now: new Date('2027-01-01T00:01:00Z') }), /\|date=January 2027\}\}$/);
    assert.equal(tagSummary(CARD, { projectPage: 'User:Example/Fact Hunt' }),
        'Tagged: the cited source (lastwordonsports.com) says "…time, way back in 1998, by John Zandig…", unlike the article, and may be wrong or out of date #facthunt ([[User:Example/Fact Hunt|what is this?]])');
    const long = { ...CARD, quote: { text: `${'w'.repeat(600)} 1998 more`, span: { start: 601, end: 605 } } };
    assert.ok(tagSummary(long).length <= SUMMARY_LIMIT);
    assert.match(tagSummary(long), /says "1998", unlike the article, and may be wrong or out of date #facthunt$/);
});

test('an archived source says when it was saved; a live one doesn\'t', () => {
    assert.equal(sourceSaved({ sourceUrl: 'https://web.archive.org/web/20220222144526/https://www.kftv.com/news/' }), '2022-02-22');
    assert.equal(sourceSaved(CARD), null);
    assert.equal(publicCard({ ...CARD, sourceUrl: 'https://web.archive.org/web/20110919182250id_/http://countrystudies.us/' }).sourceSaved, '2011-09-19');
});

test('the talk note carries both texts and a signature', () => {
    const note = talkNote(CARD);
    assert.match(note, /The article says: "Combat Zone Wrestling/);
    assert.match(note, /says: "CZW was born/);
    assert.match(note, /~~~~$/);
    assert.match(decodeURIComponent(talkUrl(CARD).replace(/\+/g, ' ')), /preloadtitle=Possible inaccuracy: "1999"/);
});

test('a card with no known section opens the whole page', () => {
    assert.doesNotMatch(editUrl({ ...CARD, section: { index: null } }, 'Summary'), /section=/);
});

test('checkSentence: the search text gone means the sentence changed', async () => {
    const page = content => json({ query: { pages: [{ pageid: 1, revisions: [{ revid: 77, timestamp: '2026-11-23T10:00:00Z', slots: { main: { content } } }] }] } });
    assert.deepEqual(await checkSentence(CARD, { fetchImpl: async () => page('promotion founded in 1999 by [[John Zandig]]') }),
        { changed: false, revisionId: 77, timestamp: '2026-11-23T10:00:00Z' });
    assert.equal((await checkSentence(CARD, { fetchImpl: async () => page('promotion founded in 1998 by [[John Zandig]]') })).changed, true);
    await assert.rejects(checkSentence(CARD, { fetchImpl: async () => json({}, 503) }), /503/);
    await assert.rejects(checkSentence(CARD, { fetchImpl: async () => json({ error: { code: 'ratelimited' } }) }), /ratelimited/, 'an error is not a missing page');
    assert.equal((await checkSentence(CARD, { fetchImpl: async () => json({ query: { pages: [{ missing: true }] } }) })).changed, true);
});

// ---- is the source tagged? ----

const TAG = tagText({ now: new Date('2026-12-24T12:00:00Z') });
const URL_IN_ARTICLE = 'https://lastwordonsports.com/prowrestling/2022/06/28/combat-zone-wrestling/';
const REF = `<ref name="lwos">{{cite web |url=${URL_IN_ARTICLE} |title=CZW\n\n|date=2022}}</ref>`;
const article = (after = REF) => `{{Infobox}}\n'''CZW''' is a promotion founded in 1999 by [[John Zandig]].${after} It runs shows.<ref name="other" />\n\n== History ==\nSomething else.<ref>x</ref>\n`;

test('a tag counts after the sentence, under any of its names, and nowhere else', () => {
    const tags = text => readTags(text, CARD).tags;
    assert.equal(tags(article()), 0);
    assert.equal(tags(article(`${REF}${TAG}`)), 1);
    assert.equal(tags(article(`${REF}${TAG}<ref>another</ref>`)), 1, 'between two footnotes');
    for (const name of [SOURCE_TAG.name, ...SOURCE_TAG.redirects]) assert.equal(tags(article(`${REF}{{${name}}}`)), 1, name);
    assert.equal(tags(article(`${REF}{{ template:better_source needed | reason = {{lang|fr|a}} }}`)), 1);
    assert.equal(tags(article(`${REF}{{Citation needed|date=May 2020}}{{Better source needed span|x}}`)), 0, 'other templates');
    assert.equal(tags(article().replace('Something else.', `Something else.${TAG}`)), 0, 'another paragraph');
    assert.equal(tags(article().replace("'''CZW'''", `CZW${TAG}`)), 0, 'before the words we look for');
    assert.equal(tags(article(`${REF}<!-- ${TAG} -->`)), 0, 'commented out');
    assert.equal(tags('* founded in 1999 by X.<ref>a</ref>\n* Another item.{{bsn}}'), 0, 'the next list item');
    // Put in the middle of the words we look for, it is still a tag and not a changed sentence.
    assert.deepEqual(readTags(article().replace('founded in 1999', `founded in${TAG} 1999`), CARD), { found: true, tags: 1, inside: 0, plain: 0 });
    assert.equal(tags(article(`${REF}${TAG}`).replace('founded in 1999', 'founded{{bsn}} in 1999')), 2);
});

test('a tag inside a footnote, or saved as plain text, is told apart', () => {
    assert.deepEqual(readTags(article(REF.replace('</ref>', `${TAG}</ref>`)), CARD), { found: true, tags: 0, inside: 1, plain: 0 });
    assert.deepEqual(readTags(article(`${REF}<nowiki>${TAG}</nowiki>`), CARD), { found: true, tags: 0, inside: 0, plain: 1 });
    assert.deepEqual(readTags('Nothing here.', CARD), { found: false, tags: 0, inside: 0, plain: 0 });
});

test('checkTag looks for a new tag, comparing with the article before the player set out', async () => {
    const since = '2026-12-24T12:00:00Z';
    const run = async (now, then = article(), { editedAt = '2026-12-24T12:05:00Z' } = {}) => {
        const calls = [];
        const result = await checkTag(CARD, {
            since: '2026-12-24T12:00:00.123Z',
            fetchImpl: async url => {
                const params = new URL(url).searchParams;
                calls.push(params.get('rvstart'));
                const old = params.has('rvstart');
                return json({ query: { pages: [{ pageid: 1, revisions: [{ revid: old ? 76 : 77, timestamp: old ? '2026-12-01T00:00:00Z' : editedAt, slots: { main: { content: old ? then : now } } }] }] } });
            },
        });
        assert.equal(result.revisionId, 77, 'always the current revision');
        return { changed: result.changed, how: result.how, problem: result.problem, calls };
    };
    const tagged = article(`${REF}${TAG}`);
    assert.deepEqual(await run(article()), { changed: false, how: null, problem: null, calls: [null] }, 'nothing to compare, one request');
    assert.deepEqual(await run(tagged), { changed: false, how: 'tag', problem: null, calls: [null, since] });
    assert.deepEqual(await run(tagged, tagged), { changed: false, how: null, problem: 'already', calls: [null, since] });
    assert.deepEqual(await run(tagged, tagged, { editedAt: '2026-12-20T00:00:00Z' }), { changed: false, how: null, problem: 'already', calls: [null] }, 'nobody has edited since');
    assert.equal((await run(article(`${REF}{{bsn}}${TAG}`), article(`${REF}{{bsn}}`))).how, 'tag', 'a new one beside an old one');
    assert.equal((await run(article(REF.replace('</ref>', `${TAG}</ref>`)))).problem, 'inside');
    assert.equal((await run(article(`${REF}<nowiki>${TAG}</nowiki>`))).problem, 'plain');
    assert.equal((await run(article('<ref>{{cite book|title=Better}}</ref>'))).how, 'source', 'the cited source was swapped');
    assert.equal((await run(article('<ref>doi</ref>'), article('<ref>doi</ref>'))).how, null, 'an address the article never held proves nothing');
    assert.equal((await run(article().replace('1999', '1998'))).changed, true);
    await assert.rejects(checkTag(CARD, { since, fetchImpl: async () => json({}, 503) }), /503/);
});

test('checkTag knows a source by its own address when the card links to a saved copy', async () => {
    const card = { ...CARD, sourceUrl: `https://web.archive.org/web/20220701000000/${URL_IN_ARTICLE}` };
    const page = content => json({ query: { pages: [{ pageid: 1, revisions: [{ revid: 1, timestamp: '2026-12-24T12:05:00Z', slots: { main: { content } } }] }] } });
    let calls = 0;
    const result = await checkTag(card, { since: '2026-12-24T12:00:00Z', fetchImpl: async () => { calls += 1; return page(article()); } });
    assert.deepEqual([result.how, result.problem, calls], [null, null, 1]);
});

test('revertedRevisions reads the mw-reverted tag', async () => {
    let asked;
    const reverted = await revertedRevisions('en.wikipedia.org', [1, 2], {
        fetchImpl: async url => {
            asked = new URL(url).searchParams;
            return json({ query: { pages: [{ revisions: [{ revid: 1, tags: ['mw-reverted', 'visualeditor'] }, { revid: 2, tags: [] }] }] } });
        },
    });
    assert.equal(asked.get('revids'), '1|2');
    assert.equal(asked.get('rvprop'), 'ids|tags');
    assert.deepEqual([...reverted], [1]);
});

// ---- share and previews ----

test('share text names the article and both values, and leaves room for a link on Bluesky', () => {
    assert.equal(fixShareText(CARD), "Wikipedia's article on Combat Zone Wrestling said 1999. Its own source said 1998. I fixed it. Find one yourself:");
    const long = { ...CARD, pageTitle: 'A'.repeat(300) };
    assert.ok(fixShareText(long).length <= 220);
    const targets = shareTargets('Hello', 'https://example.org/f/1');
    assert.equal(targets.bluesky, 'https://bsky.app/intent/compose?text=Hello%20https%3A%2F%2Fexample.org%2Ff%2F1');
});

test('meta tags escape card text', () => {
    const tags = metaTags({ ...pageMeta('puzzle', { card: { ...CARD, claim: { ...CARD.claim, text: 'A "quoted" <b>tag</b> & more' } } }), image: 'https://x/og.png' });
    assert.match(tags, /content="A &quot;quoted&quot; &lt;b&gt;tag&lt;\/b&gt; &amp; more"/);
    assert.match(tags, /summary_large_image/);
    assert.doesNotMatch(metaTags({ title: 't', description: 'd' }), /og:image/);
});

test('preview text wraps without losing the marked words, and escapes the card text', () => {
    const runs = contextRuns(claim, CARD.claim.span);
    assert.equal(runs.find(r => r.mark === 'flag').text, '1999');
    const lines = wrapRuns(runs, { maxChars: 42, maxLines: 2 });
    const flat = lines.map(l => l.map(r => r.text).join('')).join(' ');
    assert.match(flat, /founded in 1999 by John Zandig\./);
    assert.ok(lines.every(l => l.map(r => r.text).join('').length <= 43));
    const svg = puzzleSvg({ ...CARD, claim: { ...CARD.claim, text: 'Tom & Jerry <script>' } });
    assert.match(svg, /Tom &amp; Jerry &lt;script&gt;/);
    assert.match(fixSvg(CARD), /Wikipedia said/);
    assert.doesNotMatch(puzzleSvg(CARD), /1998/, 'a puzzle preview never shows the answer');
});

test('every string the page asks for is in its table', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync(new URL('../fact-hunt/public/app.js', import.meta.url), 'utf8');
    const table = source.slice(source.indexOf('const STRINGS = {'), source.indexOf('\n};'));
    const has = new Set([...table.matchAll(/^ {4}(\w+):/gm)].map(m => m[1]));
    const asked = new Set([...source.matchAll(/\bt\('(\w+)'/g)].map(m => m[1]));
    for (const [, list] of source.matchAll(/\bt\([^()']*\? '(\w+' : '\w+)'/g)) for (const key of list.split("' : '")) asked.add(key);
    for (const what of ['notYet', 'tagNotYet', 'tagPlain', 'tagInside', 'tagAlready']) asked.add(what).add(`${what}Detail`);
    for (const status of ['open', 'asked', 'dismissed', 'fixed', 'tagged', 'disputed', 'gone']) asked.add(`deckStatus_${status}`);
    assert.ok(asked.size > 80);
    assert.deepEqual([...asked].filter(key => !has.has(key)), []);
});

test('vet events add a card to the shared deck and take it out, and replay', () => {
    const state = createState();
    applyEvent(state, { t: 'vet', card: 'a', on: true, at: '2026-12-08T10:00:00Z' });
    applyEvent(state, { t: 'vet', card: 'b', on: true, at: '2026-12-08T10:01:00Z' });
    applyEvent(state, { t: 'vet', card: 'a', on: false, at: '2026-12-08T10:02:00Z' });
    applyEvent(state, { t: 'vet', card: 'c', on: 'maybe' });
    assert.deepEqual([...state.vetted.keys()], ['b']);
    assert.equal(state.cards.size, 0, 'vetting leaves the card\'s play state alone');
    const store = createStore();
    store.record({ t: 'vet', card: 'b', on: true });
    assert.equal(store.isVetted('b'), true);
    assert.equal(store.isVetted('a'), false);
});
