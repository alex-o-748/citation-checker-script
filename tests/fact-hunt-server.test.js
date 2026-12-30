import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

import { createApp } from '../fact-hunt/server.js';
import { createDeck } from '../fact-hunt/lib/cards.js';
import { createStore } from '../fact-hunt/lib/store.js';
import { tokenize } from '../fact-hunt/lib/tokens.js';
import { createAccess, parseKeys, readCookie } from '../fact-hunt/lib/access.js';

const claim = 'Combat Zone Wrestling (CZW) is an American independent professional wrestling promotion founded in 1999 by John Zandig.';
const quote = 'CZW was born in a simpler time, way back in 1998, by John Zandig in Philadelphia';
const CARD = {
    id: '27c9765dd902', wiki: 'enwiki', host: 'en.wikipedia.org', pageId: 1, pageTitle: 'Combat Zone Wrestling',
    section: { index: 0, title: null },
    claim: { text: claim, span: { start: claim.indexOf('1999'), end: claim.indexOf('1999') + 4 } },
    quote: { text: quote, span: { start: quote.indexOf('1998'), end: quote.indexOf('1998') + 4 } },
    findText: 'founded in 1999', sourceUrl: 'https://lastwordonsports.com/czw/', sourceLabel: 'lastwordonsports.com',
    topics: ['film-tv'], monthlyViews: 5000,
};
const OTHER = { ...CARD, id: '74de5a9f24f8', pageTitle: 'Other article', topics: ['places'], monthlyViews: 10 };
const tokenOf = word => tokenize(claim).findIndex(t => claim.slice(t.start, t.end) === word);

async function start({ wikitext = 'promotion founded in 1999 by [[John Zandig]]', tags = [], access = undefined, wikiChecks = true } = {}) {
    // `before`: the article as it stood when a player set out to tag it.
    const wiki = { wikitext, before: wikitext, tags, calls: 0 };
    const fetchImpl = async url => {
        wiki.calls++;
        const params = new URL(url).searchParams;
        if (params.get('revids')) {
            return { ok: true, status: 200, json: async () => ({ query: { pages: [{ revisions: params.get('revids').split('|').map(r => ({ revid: Number(r), tags: wiki.tags })) }] } }) };
        }
        const old = params.has('rvstart');
        return { ok: true, status: 200, json: async () => ({ query: { pages: [{ pageid: 1, revisions: [{ revid: old ? 499 : 500, timestamp: old ? '2026-11-23T09:00:00Z' : '2026-11-23T10:00:01Z', slots: { main: { content: old ? wiki.before : wiki.wikitext } } }] }] } }) };
    };
    let clock = Date.parse('2026-11-23T10:00:00Z');
    const now = () => new Date(clock);
    const store = createStore({ now });
    const app = createApp({
        deck: createDeck({ cards: [CARD, OTHER] }), store, fetchImpl, now, random: () => 0,
        baseUrl: 'https://fact-hunt.example', projectPage: 'User:Example/Fact Hunt', access, wikiChecks,
        readPublic: async name => {
            if (name === 'index.html') return Buffer.from('<head><!--META--></head><body></body>');
            throw new Error('no file');
        },
    });
    const server = createServer(app.handle);
    await new Promise(resolve => server.listen(0, resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    const call = async (path, { method = 'GET', body, session = 'session-one', key = null } = {}) => {
        const res = await fetch(base + path, {
            method,
            redirect: 'manual',
            headers: {
                ...(session ? { 'X-Session': session } : {}),
                ...(body ? { 'Content-Type': 'application/json' } : {}),
                ...(key ? { Cookie: `fh_key=${encodeURIComponent(key)}` } : {}),
            },
            body: body ? JSON.stringify(body) : undefined,
        });
        const type = res.headers.get('content-type') || '';
        return { status: res.status, body: type.includes('json') ? await res.json() : await res.text(), type, headers: res.headers };
    };
    return { call, app, store, wiki, advance: ms => { clock += ms; }, close: () => new Promise(r => server.close(r)) };
}

test('the whole flow: topics, a card, a tap, a hold, a fix detected, a fix page', async t => {
    const s = await start();
    t.after(s.close);

    const topics = await s.call('/api/topics');
    assert.equal(topics.body.topics.find(x => x.id === 'film-tv').open, 1);
    assert.equal(topics.body.any, 2);
    assert.equal(topics.body.fixed, 0);

    const next = await s.call('/api/next?topic=film-tv');
    assert.equal(next.body.card.id, CARD.id);
    assert.equal(next.body.left, 1);
    assert.equal(next.body.card.claim.span, undefined, 'no answer before an answer');

    const miss = await s.call('/api/answer', { method: 'POST', body: { card: CARD.id, kind: 'tap', token: tokenOf('Zandig') } });
    assert.equal(miss.body.result, 'miss');
    assert.equal(miss.body.from, '1999');

    const caught = await s.call('/api/answer', { method: 'POST', body: { card: CARD.id, kind: 'confirm', value: true } });
    assert.equal(caught.body.result, 'caught');
    assert.equal(caught.body.fixEnabled, true);
    assert.match(caught.body.fix.summary, /#facthunt/);

    // Someone else can't take the card while it's held.
    assert.equal((await s.call('/api/hold', { method: 'POST', body: { card: CARD.id, action: 'fix' } })).status, 200);
    assert.equal((await s.call('/api/hold', { method: 'POST', body: { card: CARD.id, action: 'fix' }, session: 'session-two' })).status, 409);
    const theirs = await s.call('/api/next?topic=film-tv', { session: 'session-two' });
    assert.equal(theirs.body.card, null, 'a held card isn\'t dealt to anyone else');

    // Not fixed yet; then the sentence changes.
    assert.deepEqual((await s.call('/api/check', { method: 'POST', body: { card: CARD.id } })).body, { fixed: false });
    assert.equal((await s.call('/api/check', { method: 'POST', body: { card: CARD.id } })).status, 429, 'checks are rate-limited per card');
    s.wiki.wikitext = 'promotion founded in 1998 by [[John Zandig]]';
    s.advance(5000);
    assert.deepEqual((await s.call('/api/check', { method: 'POST', body: { card: CARD.id } })).body, { fixed: true, revisionId: 500 });

    const after = await s.call('/api/topics');
    assert.equal(after.body.fixed, 1);
    assert.equal(after.body.latest.pageTitle, 'Combat Zone Wrestling');
    assert.equal(after.body.topics.find(x => x.id === 'film-tv').open, 0);

    const fixPage = await s.call(`/f/${CARD.id}`);
    assert.match(fixPage.body, /<title>Fixed: Combat Zone Wrestling<\/title>/);
    assert.match(fixPage.body, /og:image" content="https:\/\/fact-hunt\.example\/og\/f\/27c9765dd902\.png"/);
    const fixData = await s.call(`/api/card/${CARD.id}`);
    assert.equal(fixData.body.status, 'fixed');
    assert.equal(fixData.body.fixed.to, '1998');
});

const FOOTNOTE = '<ref>{{cite web |url=https://lastwordonsports.com/czw/}}</ref>';
const SENTENCE = `promotion founded in 1999 by [[John Zandig]].${FOOTNOTE}`;
const post = (s, path, body, opts) => s.call(path, { method: 'POST', body, ...opts });

test('the source is wrong: a tag is offered after an answer, found on the wiki, and counted apart from fixes', async t => {
    const s = await start({ wikitext: SENTENCE });
    t.after(s.close);
    const before = await s.call(`/api/card/${CARD.id}`);
    assert.doesNotMatch(JSON.stringify(before.body), /Better source needed/i, 'nothing about tagging before an answer');
    const caught = await post(s, '/api/answer', { card: CARD.id, kind: 'tap', token: tokenOf('1999') });
    assert.match(caught.body.tag.text, /^\{\{Better source needed\|reason=.*\|date=November 2026\}\}$/);
    assert.match(caught.body.tag.editUrl, /veaction=edit/);

    assert.equal((await post(s, '/api/hold', { card: CARD.id, action: 'tag' })).status, 200);
    assert.equal((await post(s, '/api/hold', { card: CARD.id, action: 'tag' }, { session: 'session-two' })).status, 409);
    assert.deepEqual((await post(s, '/api/check', { card: CARD.id })).body, { fixed: false, tagged: false, problem: null });

    s.wiki.wikitext = SENTENCE + caught.body.tag.text;
    s.advance(5000);
    const found = { fixed: false, tagged: true, how: 'tag', revisionId: 500 };
    assert.deepEqual((await post(s, '/api/check', { card: CARD.id })).body, found);
    assert.deepEqual((await post(s, '/api/check', { card: CARD.id })).body, found, 'asking again says the same, with no new request');

    assert.equal(s.store.card(CARD.id).status, 'tagged');
    assert.equal(s.store.state.counts.tagged, 1);
    assert.equal(s.store.state.counts.fixed, 0);
    const topics = await s.call('/api/topics');
    assert.equal(topics.body.fixed, 0);
    assert.equal(topics.body.topics.find(x => x.id === 'film-tv').open, 0, 'it has left play');
    assert.equal((await s.call('/api/next?topic=film-tv', { session: 'session-two' })).body.card, null);
    assert.equal((await s.call(`/api/card/${CARD.id}`)).body.status, 'tagged');
    assert.equal((await post(s, '/api/hold', { card: CARD.id, action: 'fix' })).status, 404);
    s.store.record({ t: 'hold', card: OTHER.id, session: 'x', action: 'fix' });
    assert.equal(await s.app.checkReverts(), 0, 'tags aren\'t followed for reverts');
});

test('setting out to tag: an older tag is not theirs, and a changed sentence is still a fix', async t => {
    const s = await start({ wikitext: `${SENTENCE}{{bsn}}` });
    t.after(s.close);
    await post(s, '/api/hold', { card: CARD.id, action: 'tag' });
    assert.deepEqual((await post(s, '/api/check', { card: CARD.id })).body, { fixed: false, tagged: false, problem: 'already' });
    assert.equal(s.store.card(CARD.id).status, 'open');
    s.wiki.wikitext = SENTENCE.replace('1999', '1998');
    s.advance(5000);
    assert.deepEqual((await post(s, '/api/check', { card: CARD.id })).body, { fixed: true, revisionId: 500 });
    assert.equal(s.store.state.counts.tagged, 0);
});

test('someone fixing isn\'t credited with a tag, and a swapped source ends the tag path', async t => {
    const s = await start({ wikitext: SENTENCE });
    t.after(s.close);
    await post(s, '/api/hold', { card: CARD.id, action: 'fix' });
    s.wiki.wikitext = `${SENTENCE}{{bsn}}`;
    assert.deepEqual((await post(s, '/api/check', { card: CARD.id })).body, { fixed: false });
    await post(s, '/api/hold', { card: OTHER.id, action: 'tag' });
    s.wiki.wikitext = 'promotion founded in 1999 by [[John Zandig]].<ref>A better source</ref>';
    assert.deepEqual((await post(s, '/api/check', { card: OTHER.id })).body, { fixed: false, tagged: true, how: 'source', revisionId: 500 });
});

test('without wiki checks (local development) each path ends as the player chose', async t => {
    const s = await start({ wikiChecks: false });
    t.after(s.close);
    await post(s, '/api/hold', { card: CARD.id, action: 'tag' });
    assert.equal((await post(s, '/api/check', { card: CARD.id })).body.tagged, true);
    await post(s, '/api/hold', { card: OTHER.id, action: 'fix' });
    assert.equal((await post(s, '/api/check', { card: OTHER.id })).body.fixed, true);
    assert.equal(s.wiki.calls, 0);
});

test('a new visitor gets a fixed card as a warm-up, and warm-up answers count for nothing', async t => {
    const s = await start();
    t.after(s.close);
    s.store.record({ t: 'fixed', card: OTHER.id, session: 'x', revisionId: 1, snapshot: OTHER });
    const warm = await s.call('/api/next?topic=any', { session: 'new-visitor' });
    assert.equal(warm.body.card.warmUp, true);
    assert.equal(warm.body.card.id, OTHER.id);
    const answer = await s.call('/api/answer', { method: 'POST', body: { card: OTHER.id, kind: 'tap', token: tokenOf('1999') }, session: 'new-visitor' });
    assert.equal(answer.body.warmUp, true);
    assert.equal(answer.body.fixEnabled, false);
    assert.equal(s.store.state.counts.caught, 0);
    const real = await s.call('/api/next?topic=any&warmup=no', { session: 'new-visitor' });
    assert.equal(real.body.card.id, CARD.id);
    assert.equal(real.body.card.warmUp, false);
});

test('reverted fixes are found, and the stop rule then refuses new fix holds', async t => {
    const s = await start({ tags: ['mw-reverted'] });
    t.after(s.close);
    for (let i = 0; i < 11; i++) {
        s.store.record({ t: 'fixed', card: `fake${i}`, session: 'x', revisionId: 100 + i, snapshot: { host: 'en.wikipedia.org' } });
    }
    assert.equal(await s.app.checkReverts(), 11);
    assert.equal(s.app.gate().enabled, false);
    const caught = await s.call('/api/answer', { method: 'POST', body: { card: CARD.id, kind: 'tap', token: tokenOf('1999') } });
    assert.equal(caught.body.fixEnabled, false);
    assert.equal((await s.call('/api/hold', { method: 'POST', body: { card: CARD.id, action: 'fix' } })).status, 403);
    assert.equal((await s.call('/api/hold', { method: 'POST', body: { card: CARD.id, action: 'ask' } })).status, 200, 'asking the editors stays on');
    assert.equal((await s.call('/api/hold', { method: 'POST', body: { card: CARD.id, action: 'tag' } })).status, 200, 'so does tagging');
    assert.equal((await s.call('/api/hold', { method: 'POST', body: { card: CARD.id, action: 'delete' } })).status, 400);
});

test('requests without a valid session, unknown cards and bad input are refused', async t => {
    const s = await start();
    t.after(s.close);
    assert.equal((await s.call('/api/next', { session: null })).status, 400);
    assert.equal((await s.call('/api/next', { session: 'bad session!' })).status, 400);
    assert.equal((await s.call('/api/next?topic=nope')).status, 400);
    assert.equal((await s.call('/api/answer', { method: 'POST', body: { card: '000000000000', kind: 'tap', token: 1 } })).status, 404);
    assert.equal((await s.call('/api/answer', { method: 'POST', body: { card: CARD.id, kind: 'guess' } })).status, 400);
    assert.equal((await s.call('/api/shared', { method: 'POST', body: { card: 'x', kind: 'fix' } })).status, 400);
    assert.equal((await s.call('/../server.js')).status, 404);
    assert.equal((await s.call('/f/000000000000')).status, 200, 'an unknown fix link falls back to the home page');
});

test('a puzzle link is a page with its own title and preview; the answer is not in it', async t => {
    const s = await start();
    t.after(s.close);
    const page = await s.call(`/c/${CARD.id}`);
    assert.match(page.body, /<title>This Wikipedia sentence disagrees with its own source\. Can you spot where\?<\/title>/);
    assert.match(page.body, /og:image" content="https:\/\/fact-hunt\.example\/og\/c\/27c9765dd902\.png"/);
    assert.doesNotMatch(page.body, /1998/);
    const png = await s.call(`/og/c/${CARD.id}.png`);
    assert.ok(png.status === 200 || png.status === 404, 'a PNG when resvg is installed, else a 404');
    if (png.status === 200) assert.equal(png.type, 'image/png');
});

test('following a link to the article, the source or the editor is recorded, with whether the card was answered yet', async t => {
    const s = await start();
    t.after(s.close);
    const events = [];
    const record = s.store.record;
    s.store.record = e => { if (e.t === 'opened') events.push(e); return record(e); };
    const opened = body => s.call('/api/opened', { method: 'POST', body });
    assert.equal((await opened({ card: CARD.id, target: 'article' })).status, 200);
    await s.call('/api/answer', { method: 'POST', body: { card: CARD.id, kind: 'tap', token: tokenOf('1999') } });
    assert.equal((await opened({ card: CARD.id, target: 'source' })).status, 200);
    assert.equal((await opened({ card: CARD.id, target: 'editor' })).status, 200);
    assert.deepEqual(events.slice(0, 3).map(e => [e.target, e.answered, e.session]), [['article', false, 'session-one'], ['source', true, 'session-one'], ['editor', true, 'session-one']]);
    assert.equal((await opened({ card: CARD.id, target: 'tag-editor' })).status, 200);
    assert.deepEqual(s.store.card(CARD.id).opened, { article: 1, source: 1, editor: 1, 'tag-editor': 1 });
    assert.equal(s.store.state.counts.openedTagEditor, 1);
    assert.equal(s.store.state.counts.openedArticle, 1);
    assert.equal(s.store.state.counts.openedSource, 1);
    assert.equal(s.store.state.counts.openedEditor, 1);
    assert.equal((await opened({ card: CARD.id, target: 'talk' })).status, 400);
    assert.equal((await opened({ card: 'x', target: 'article' })).status, 400);
    assert.equal((await opened({ card: '000000000000', target: 'article' })).status, 404);
    assert.equal(events.length, 4, 'refused requests record nothing');
});

// ---------- Invite-only: the shared deck ----------

const KEYS = { ownerKey: 'owner-secret', inviteKeys: ['friend-one', 'friend-two'] };

test('access: keys give levels, the cookie is read back, and no keys means open', () => {
    const access = createAccess(KEYS);
    assert.equal(access.gated, true);
    assert.equal(access.levelOf('owner-secret'), 'owner');
    assert.equal(access.levelOf('friend-two'), 'invited');
    assert.equal(access.levelOf('guess'), null);
    assert.equal(access.levelOf(''), null);
    assert.equal(access.of({ headers: {} }), 'visitor');
    assert.equal(access.of({ headers: { cookie: 'a=1; fh_key=friend-one' } }), 'invited');
    assert.equal(createAccess().of({ headers: {} }), 'open');
    assert.equal(createAccess({ inviteKeys: ['k'] }).gated, true, 'invite keys alone make it invite-only');
    assert.deepEqual(parseKeys(' a, b,,c '), ['a', 'b', 'c']);
    assert.equal(readCookie('x=1; fh_key=a%20b'), 'a b');
    assert.match(access.cookie('friend-one', { secure: true }), /^fh_key=friend-one; Max-Age=\d+; Path=\/; HttpOnly; SameSite=Lax; Secure$/);
    assert.match(access.cookie(null), /^fh_key=; Max-Age=0;/);
});

test('an invite link keeps the key in a cookie and drops it from the address; a wrong key sets nothing', async t => {
    const s = await start({ access: createAccess(KEYS) });
    t.after(s.close);
    const good = await s.call(`/c/${CARD.id}?key=friend-one`);
    assert.equal(good.status, 302);
    assert.equal(good.headers.get('location'), `/c/${CARD.id}`);
    assert.match(good.headers.get('set-cookie'), /^fh_key=friend-one;.*HttpOnly/);
    const bad = await s.call('/?key=guess&x=1');
    assert.equal(bad.status, 302);
    assert.equal(bad.headers.get('location'), '/?x=1');
    assert.equal(bad.headers.get('set-cookie'), null);
    const leave = await s.call('/?key=');
    assert.match(leave.headers.get('set-cookie'), /^fh_key=; Max-Age=0/);
});

test('a visitor without a key sees only the shared deck; invited players see everything', async t => {
    const s = await start({ access: createAccess(KEYS) });
    t.after(s.close);
    s.store.record({ t: 'vet', card: OTHER.id, session: 'owner', on: true });

    const topics = await s.call('/api/topics');
    assert.equal(topics.body.access, 'visitor');
    assert.equal(topics.body.any, 1);
    assert.equal(topics.body.open, 1);
    const next = await s.call('/api/next?topic=any&warmup=no');
    assert.equal(next.body.card.id, OTHER.id);
    assert.equal(next.body.card.vetted, true);
    assert.equal(next.body.left, 1);

    // The unvetted card: refused everywhere, including its preview.
    assert.equal((await s.call(`/api/card/${CARD.id}`)).status, 403);
    assert.equal((await s.call(`/api/card/${CARD.id}`)).body.error, 'not_shared');
    assert.equal((await s.call('/api/answer', { method: 'POST', body: { card: CARD.id, kind: 'tap', token: tokenOf('1999') } })).status, 403);
    assert.equal((await s.call('/api/hold', { method: 'POST', body: { card: CARD.id, action: 'ask' } })).status, 403);
    assert.equal((await s.call('/api/check', { method: 'POST', body: { card: CARD.id } })).status, 403);
    assert.equal((await s.call('/api/asked', { method: 'POST', body: { card: CARD.id } })).status, 403);
    assert.equal((await s.call('/api/opened', { method: 'POST', body: { card: CARD.id, target: 'article' } })).status, 403);
    assert.equal((await s.call(`/og/c/${CARD.id}.png`)).status, 404);
    const page = await s.call(`/c/${CARD.id}`);
    assert.doesNotMatch(page.body, /Combat Zone Wrestling|og\/c\//, 'the page gives nothing of the card away');
    assert.match(page.body, /<meta name="fact-hunt-access" content="visitor">/);

    // The vetted card plays as usual, Fix included.
    assert.equal((await s.call(`/api/card/${OTHER.id}`)).status, 200);
    const caught = await s.call('/api/answer', { method: 'POST', body: { card: OTHER.id, kind: 'tap', token: tokenOf('1999') } });
    assert.equal(caught.body.result, 'caught');
    assert.equal(caught.body.fixEnabled, true);

    // An invited player sees both.
    const invited = await s.call('/api/topics', { key: 'friend-two' });
    assert.equal(invited.body.access, 'invited');
    assert.equal(invited.body.any, 2);
    assert.equal((await s.call(`/api/card/${CARD.id}`, { key: 'friend-two' })).status, 200);
    assert.match((await s.call(`/c/${CARD.id}`, { key: 'friend-two' })).body, /og\/c\/27c9765dd902/);
});

test('a visitor\'s warm-up comes from the shared deck, and a fix page stays public', async t => {
    const s = await start({ access: createAccess(KEYS) });
    t.after(s.close);
    s.store.record({ t: 'fixed', card: OTHER.id, session: 'x', revisionId: 1, snapshot: OTHER });
    const unvetted = await s.call('/api/next?topic=any', { session: 'new-visitor' });
    assert.equal(unvetted.body.card, null, 'no warm-up outside the deck, and nothing else to deal');
    s.store.record({ t: 'vet', card: OTHER.id, session: 'owner', on: true });
    const warm = await s.call('/api/next?topic=any', { session: 'new-visitor' });
    assert.equal(warm.body.card.warmUp, true);
    assert.equal(warm.body.card.id, OTHER.id);

    s.store.record({ t: 'fixed', card: CARD.id, session: 'x', revisionId: 2, snapshot: CARD });
    const fixData = await s.call(`/api/card/${CARD.id}`);
    assert.equal(fixData.status, 200, 'the fix is already public on Wikipedia');
    assert.equal(fixData.body.fixed.to, '1998');
    assert.match((await s.call(`/f/${CARD.id}`)).body, /<title>Fixed: Combat Zone Wrestling<\/title>/);
});

test('only the owner adds cards to the shared deck, and the deck lists them', async t => {
    const s = await start({ access: createAccess(KEYS) });
    t.after(s.close);
    const vet = (body, key) => s.call('/api/vet', { method: 'POST', body, key });
    assert.equal((await vet({ card: CARD.id, on: true })).status, 403);
    assert.equal((await vet({ card: CARD.id, on: true }, 'friend-one')).status, 403);
    assert.equal((await s.call('/api/vetted', { key: 'friend-one' })).status, 403);
    assert.equal((await vet({ card: CARD.id, on: 'yes' }, 'owner-secret')).status, 400);
    assert.equal((await vet({ card: '000000000000', on: true }, 'owner-secret')).status, 404);

    const added = await vet({ card: CARD.id, on: true }, 'owner-secret');
    assert.deepEqual(added.body, { card: CARD.id, vetted: true });
    await vet({ card: CARD.id, on: true }, 'owner-secret');
    assert.equal(s.store.state.vetted.size, 1, 'adding twice is one card');
    assert.equal((await s.call(`/api/card/${CARD.id}`)).status, 200, 'now open to visitors');

    const list = await s.call('/api/vetted', { key: 'owner-secret' });
    assert.deepEqual(list.body.cards.map(c => [c.id, c.status, c.pageTitle]), [[CARD.id, 'open', 'Combat Zone Wrestling']]);
    assert.equal(list.body.playable, 1);
    assert.equal((await s.call('/api/topics', { key: 'owner-secret' })).body.access, 'owner');

    await vet({ card: CARD.id, on: false }, 'owner-secret');
    assert.equal((await s.call(`/api/card/${CARD.id}`)).status, 403, 'taken out again');
    assert.deepEqual((await s.call('/api/vetted', { key: 'owner-secret' })).body.cards, []);
});

test('with no keys configured, the app stays open and nobody can vet', async t => {
    const s = await start();
    t.after(s.close);
    assert.equal((await s.call('/api/topics')).body.access, 'open');
    assert.equal((await s.call(`/api/card/${CARD.id}`)).status, 200);
    assert.equal((await s.call('/api/vet', { method: 'POST', body: { card: CARD.id, on: true } })).status, 403);
});
