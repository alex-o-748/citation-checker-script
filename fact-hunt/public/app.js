// Fact Hunt: the page. One screen at a time, built with DOM calls (never
// innerHTML with data), talking to the server's small JSON API.

// ---------- Strings: every user-facing string, in one table ----------

const STRINGS = {
    tagline: 'Wikipedia articles sometimes say things their own sources don’t.',
    taglineSub: 'Pick a topic. Catch one. Fix it.',
    chooseTopic: 'Choose a topic',
    surprise: 'Surprise me',
    about: 'About',
    fixedSoFar: '{n} fixed so far',
    latest: 'latest {when}',
    kinApp: 'Not affiliated with {link}, but try it too: it finds Wikipedia sentences that need a source.',
    whereDisagree: 'Where do they disagree?',
    tapInstruction: 'Tap the words in Wikipedia’s sentence that the source contradicts.',
    wikipediaSays: 'Wikipedia says',
    sourceSays: 'Its source says',
    readSource: 'Read it in the source',
    same: 'They don’t contradict each other',
    noDifference: 'Can’t find one?',
    skip: 'Skip',
    left: '{n} left',
    warmUp: 'Warm-up: someone already fixed this one. Find what was wrong.',
    warmUpDone: 'That’s the idea. Now a real one.',
    caught: 'You caught it.',
    caughtDetail: 'Wikipedia says {from}. Its source says {to}.',
    readers: 'About {n} people read this article each month.',
    saved: 'saved {date}',
    whichWrong: 'Which one is wrong?',
    wikiWrong: 'Wikipedia is wrong',
    wikiWrongFix: 'Fix it',
    wikiWrongAsk: 'Ask for a fix',
    sourceWrong: 'The source is wrong or outdated',
    sourceWrongTag: 'Tag it',
    notSure: 'Not sure?',
    askEditors: 'Ask the article’s editors',
    sharePuzzle: 'Share this puzzle',
    next: 'Next one',
    missTitle: 'Not quite.',
    missDetail: 'We flagged “{from}”. Its source says “{to}”. Does the source contradict that?',
    missYes: 'Yes, that’s wrong',
    missNo: 'No, they match',
    sameTitle: 'Thanks. We’ll take another look.',
    sameDetail: 'We had flagged “{from}” against the source’s “{to}”. Two people saying they don’t contradict each other takes a card out.',
    fixTitle: 'Fix it in three steps',
    fixLede: 'We’ll open the right section of the article in Wikipedia’s editor, in a new tab.',
    stepFind: 'Find the sentence',
    stepFindIn: 'It’s under “{section}”. Look for:',
    stepFindLead: 'It’s in the introduction. Look for:',
    stepFindAny: 'Look for:',
    copyFind: 'Copy the text to look for',
    stepChange: 'Correct the marked words',
    stepChangeDetail: 'Make the sentence say what its source says, in your own words.',
    stepPublish: 'Publish',
    stepPublishDetail: 'The edit summary is filled in for you. If it’s empty, paste this:',
    copySummary: 'Copy the edit summary',
    tagTitle: 'Tag it in three steps',
    tagLede: 'The sentence stays as it is. A small note after it asks editors for a better source.',
    tagPreview: 'What readers will see',
    stepTag: 'Paste the tag after the footnote',
    stepTagWhich: 'Open a footnote to see its source. You want the {source} one.',
    stepTagWhichAny: 'Open a footnote to see its source. You want the one you just read from.',
    tagSpot: 'The end of the sentence in the editor. Paste right after its footnote.',
    footnote: 'footnote',
    pasteHere: 'paste here',
    copyTag: 'Copy the tag',
    stepTagCode: 'It looks like code, but it turns into the small note when you paste it.',
    tipSwap: 'Know a better source?',
    tipSwapDetail: 'Swapping it in beats tagging.',
    tipLiving: 'Could it harm a living person?',
    tipLivingDetail: 'Don’t tag it. Wikipedia’s rule is to remove badly sourced claims like that.',
    loginTip: 'Have a Wikipedia account?',
    loginTipDetail: 'Log in first. No account? You can still edit, or {link}.',
    createOne: 'create one',
    openEditor: 'Open Wikipedia’s editor',
    comeBack: 'Come back here when you’ve published. We’ll check that it worked.',
    back: 'Back',
    checking: 'Checking the article…',
    notYet: 'We don’t see your edit yet.',
    notYetDetail: 'It can take a minute to show up.',
    tagNotYet: 'We don’t see your tag yet.',
    tagNotYetDetail: 'It can take a minute to show up. If it’s been longer, check that the tag is right after the footnote, not inside it.',
    tagPlain: 'Your tag went in as plain text.',
    tagPlainDetail: 'Readers can see its code in the article. Open the editor again, delete the code, and paste the tag once more. If that doesn’t help, leave it out and ask the article’s editors instead.',
    tagInside: 'Your tag is inside a footnote.',
    tagInsideDetail: 'Readers won’t see it by the sentence there. Open the editor again and move it to right after the footnote.',
    tagAlready: 'This sentence already had the tag.',
    tagAlreadyDetail: 'It was there before you opened the editor, so it doesn’t need another.',
    published: 'I published it',
    didNot: 'I didn’t',
    fixedTitle: 'Fixed.',
    fixedReaders: 'About {n} people read this article each month. Now it matches its source.',
    fixedNoReaders: 'Now it matches its source.',
    shareIt: 'Share it',
    share: 'Share…',
    copyLink: 'Copy link',
    copied: 'Copied',
    copy: 'Copy',
    tally: 'You: {caught} caught · {fixed} fixed',
    tallyTagged: 'You: {caught} caught · {fixed} fixed · {tagged} tagged',
    taggedTitle: 'Tagged.',
    taggedReaders: 'The sentence stays. The {n} people who read this article each month can now see that it needs a better source.',
    taggedNoReaders: 'The sentence stays. Readers can now see that it needs a better source.',
    swappedTitle: 'Source changed.',
    swappedDetail: 'The source that disagreed isn’t in the article any more. Thanks.',
    changedTitle: 'The sentence has changed.',
    changedDetail: 'The words we flagged aren’t in it any more, so this one is done. Thanks.',
    seeInArticle: 'See it in the article',
    askTitle: 'Ask the article’s editors',
    askLede: 'A note on the article’s talk page reaches the people who watch it. They can check which is right.',
    askStep1: 'Copy this note',
    askStep2: 'Open the talk page, paste it, and publish',
    openTalk: 'Open the talk page',
    posted: 'I posted it',
    askedTitle: 'Thanks. The article’s editors can take it from here.',
    emptyTitle: 'That’s all for now.',
    emptyDetail: 'You’ve seen every card in this topic. Try another one.',
    otherTopics: 'Other topics',
    fixDisabled: 'Fixing is paused while we look into some undone edits.',
    held: 'Someone is fixing this one right now.',
    wikiDown: 'We couldn’t reach Wikipedia to check. Try again in a moment.',
    error: 'Something went wrong. Try again.',
    fixPageTitle: 'Someone fixed this.',
    fixPageDetail: 'Wikipedia’s article said {from}. Its own source said {to}.',
    findOne: 'Find one yourself',
    puzzleBanner: 'Someone shared this sentence. It disagrees with its own source.',
    alreadyFixed: 'This one was fixed already.',
    closedTitle: 'This one’s been dealt with.',
    closedDetail: 'Someone has already tagged its source or sent it to the article’s editors, or it turned out not to be a mistake. There are more where it came from.',
    goneTitle: 'This card isn’t here any more.',
    goneDetail: 'The article has probably changed since it was made. There are more where it came from.',
    seeArticle: 'See the article',
    readArticle: 'Read the article',
    aboutTitle: 'About Fact Hunt',
    aboutBody: 'Each card is a sentence from a Wikipedia article and a passage from the source it cites, where a checker found that the two disagree. You decide whether they do. If they do, you fix the article or tag its source in Wikipedia’s own editor, or ask the article’s editors. Nothing is changed on Wikipedia except by you.',
    aboutPrivacy: 'This site records what you answer, against a random id your browser makes. No account, no tracking, no third-party scripts.',
    mastodonServer: 'Your Mastodon server (for example mastodon.social)',
    never: 'just now',
    betaTag: 'Beta',
    betaNotice: 'An experiment. The disagreements are found by AI, which gets some wrong: read the source before you change anything.',
    start: 'Start',
    visitorSub: 'These are sentences we’ve checked by hand. Catch one. Fix it.',
    sharedCount: '{n} to play',
    visitorEmptyDetail: 'You’ve seen every card we’ve shared so far. More are on the way.',
    privateTitle: 'This card isn’t open to everyone yet.',
    privateDetail: 'Fact Hunt is invite-only for now. The cards we’ve checked by hand are open to everyone.',
    inviteOnlyLink: 'Only invited players can open this link.',
    aboutBetaVisitor: 'Fact Hunt is an experimental beta. The cards are found by language models, and the ones here were each read by a person before being shared. Even so, treat each card as a lead, not a verdict, and only edit Wikipedia when the source clearly says otherwise.',
    sharedDeck: 'Shared deck',
    deckAdd: 'Add to the shared deck',
    deckIn: 'In the shared deck',
    deckRemove: 'Remove',
    deckTitle: 'The shared deck',
    deckLede: 'The cards anyone can play without an invite. Add one from the card itself, or paste its link here.',
    deckPaste: 'A card’s link or id',
    deckAddButton: 'Add',
    deckNotFound: 'There’s no card with that id.',
    deckEmpty: 'No cards yet. Play some, and add the ones you’ve checked.',
    deckCount: '{n} cards · {playable} playable now',
    deckCountOne: '1 card · {playable} playable now',
    deckStatus_open: 'playable',
    deckStatus_asked: 'sent to the editors',
    deckStatus_dismissed: 'dismissed by players',
    deckStatus_fixed: 'fixed',
    deckStatus_tagged: 'source tagged',
    deckStatus_disputed: 'fix undone',
    deckStatus_gone: 'no longer in the cards file',
    aboutBeta: 'Fact Hunt is an experimental beta. The cards are found by language models and are not reviewed by a person first, so some show a disagreement that isn’t really there. Treat each card as a lead, not a verdict, and only edit Wikipedia when the source clearly says otherwise.',
};

function t(key, vars = {}) {
    const s = STRINGS[key] ?? key;
    return s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

// ---------- Small helpers ----------

function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === 'html') throw new Error('no innerHTML');
        else el.setAttribute(k, v === true ? '' : v);
    }
    for (const child of children.flat(Infinity)) {
        if (child == null || child === false) continue;
        el.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return el;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function icon(paths, size = 18) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    for (const [k, v] of Object.entries({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
    for (const d of paths) {
        const p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('d', d);
        svg.append(p);
    }
    return svg;
}
const ICONS = {
    back: ['M15 18l-6-6 6-6'],
    next: ['M5 12h14', 'M13 6l6 6-6 6'],
    out: ['M7 17L17 7', 'M8 7h9v9'],
    share: ['M12 15V3', 'M7 8l5-5 5 5', 'M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6'],
    copy: ['M9 9h11v11H9z', 'M5 15V6a2 2 0 0 1 2-2h9'],
};

const storage = {
    get(key, fallback) {
        try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
    },
    set(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: keep going */ }
    },
};

function sessionId() {
    let id = storage.get('facthunt.session', null);
    if (!id) {
        id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`).replace(/[^A-Za-z0-9-]/g, '');
        storage.set('facthunt.session', id);
    }
    return id;
}

const SESSION = sessionId();
// What this browser may see, as the server says in the page it sent (the API
// enforces it): 'open' (no keys configured), 'owner', 'invited', or 'visitor',
// who sees only the shared deck, the cards the owner vetted.
const ACCESS = document.querySelector('meta[name="fact-hunt-access"]')?.content || 'open';
const VISITOR = ACCESS === 'visitor';
const OWNER = ACCESS === 'owner';
const memory = { warmedUp: storage.get('facthunt.warmedUp', false), tally: storage.get('facthunt.tally', { caught: 0, fixed: 0, tagged: 0, asked: 0 }) };

function bump(key) {
    memory.tally[key] = (memory.tally[key] || 0) + 1;
    storage.set('facthunt.tally', memory.tally);
}

async function api(path, { method = 'GET', body } = {}) {
    const response = await fetch(path, {
        method,
        headers: { 'X-Session': SESSION, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    });
    let data = {};
    try { data = await response.json(); } catch { /* empty */ }
    if (!response.ok) throw Object.assign(new Error(data.error || `HTTP ${response.status}`), { status: response.status, data });
    return data;
}

const fmt = n => new Intl.NumberFormat('en').format(n);
const day = iso => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
const ago = iso => {
    const minutes = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
    if (minutes < 1) return t('never');
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 48) return `${hours} h ago`;
    return `${Math.round(hours / 24)} days ago`;
};

function toast(message) {
    const el = h('div', { class: 'toast', role: 'status' }, message);
    document.body.append(el);
    setTimeout(() => el.remove(), 2200);
}

async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
        toast(t('copied'));
    } catch {
        window.prompt(t('copy'), text);
    }
}

const app = document.getElementById('app');
// On every screen, since people arrive from shared links as well as the home page.
function betaNotice() {
    return h('p', { class: 'beta-notice', role: 'note' }, h('span', { class: 'beta-tag' }, t('betaTag')), ' ', t('betaNotice'));
}

function show(...children) {
    app.replaceChildren(betaNotice(), ...children.flat().filter(Boolean));
    window.scrollTo(0, 0);
    const heading = app.querySelector('h1');
    if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); }
}

function go(path, { replace = false } = {}) {
    if (location.pathname === path) return;
    if (replace) history.replaceState({}, '', path);
    else history.pushState({}, '', path);
}

// ---------- State ----------

const state = { topics: null, topic: 'any', topicLabel: null, card: null, reveal: null, left: null, tapped: null, action: null };
// Cards recently dealt to this browser. A card's own address (/c/<id>) is in
// the address bar while it is on screen, so Back or a reload can return to
// one: it shouldn't then be introduced as one someone shared.
const DEALT_KEEP = 50;
const dealt = {
    ids: storage.get('facthunt.dealt', []),
    has(id) { return Array.isArray(this.ids) && this.ids.includes(id); },
    add(id) {
        this.ids = [...(Array.isArray(this.ids) ? this.ids : []).filter(x => x !== id), id].slice(-DEALT_KEEP);
        storage.set('facthunt.dealt', this.ids);
    },
};

function topicLabel(id) {
    if (id === 'any') return t('surprise');
    return state.topics?.topics.find(x => x.id === id)?.label || id;
}

// ---------- Pieces ----------

function bar({ backTo = 'home', right = null } = {}) {
    const back = backTo === 'home'
        ? h('a', { class: 'back', href: '/', onclick: e => { e.preventDefault(); home(); } }, icon(ICONS.back, 20), state.topic === 'any' ? t('back') : topicLabel(state.topic))
        : h('button', { type: 'button', class: 'back', onclick: backTo }, icon(ICONS.back, 20), t('back'));
    return h('header', { class: 'bar' }, back, right);
}

function wikiPanel(card, { tappable = false, flagSpan = null, tappedIndex = null, onTap = null } = {}) {
    const text = card.claim.text;
    const tokens = card.claim.tokens;
    const sentence = h('p', { class: 'sentence' });
    // Render word by word, keeping each run of non-space characters in one
    // unbreakable chunk, so "Zandig." never leaves its full stop on a line
    // of its own and "(CZW)" keeps its brackets.
    const chunkRe = /\S+|\s+/g;
    let m;
    while ((m = chunkRe.exec(text))) {
        const start = m.index;
        const end = start + m[0].length;
        if (/^\s/.test(m[0])) { sentence.append(m[0]); continue; }
        const chunk = h('span', { class: 'chunk' });
        let cursor = start;
        tokens.forEach((tok, i) => {
            if (tok.start < start || tok.end > end) return;
            if (tok.start > cursor) chunk.append(text.slice(cursor, tok.start));
            const word = text.slice(tok.start, tok.end);
            const flagged = flagSpan && tok.start < flagSpan.end && tok.end > flagSpan.start;
            if (tappable) chunk.append(h('button', { type: 'button', class: `word${tappedIndex === i ? ' tapped' : ''}`, onclick: () => onTap(i) }, word));
            else if (flagged) chunk.append(h('span', { class: 'flag' }, word));
            else chunk.append(word);
            cursor = tok.end;
        });
        if (cursor < end) chunk.append(text.slice(cursor, end));
        sentence.append(chunk);
    }
    return h('section', { class: 'panel wiki', 'aria-label': t('wikipediaSays') },
        // The article's title is the way to its context: quiet, since the
        // sentence is the task, but there for whoever wants more.
        h('div', { class: 'panel-head' }, h('span', { class: 'label' }, t('wikipediaSays')),
            h('a', {
                class: 'quiet article-link', href: card.articleLink || card.articleUrl, target: '_blank', rel: 'noopener noreferrer',
                title: t('readArticle'), onclick: () => recordOpen(card.id, 'article'),
            }, card.pageTitle, icon(ICONS.out, 13))),
        sentence);
}

function sourcePanel(card, { evidenceSpan = null, withLink = true, withSaved = false } = {}) {
    const text = card.quote.text;
    const quote = h('p', { class: 'quote' }, '“');
    if (evidenceSpan) {
        quote.append(text.slice(0, evidenceSpan.start), h('mark', { class: 'evidence' }, text.slice(evidenceSpan.start, evidenceSpan.end)), text.slice(evidenceSpan.end));
    } else {
        quote.append(text);
    }
    quote.append('”');
    return h('section', { class: 'panel source', 'aria-label': t('sourceSays') },
        h('div', { class: 'panel-head' }, h('span', { class: 'label' }, t('sourceSays')), h('span', { class: 'quiet' },
            [card.sourceLabel, withSaved && card.sourceSaved && t('saved', { date: day(card.sourceSaved) })].filter(Boolean).join(' · '))),
        quote,
        withLink && h('a', { class: 'inline-button', href: card.sourceLink, target: '_blank', rel: 'noopener noreferrer', onclick: () => recordOpen(card.id, 'source') }, t('readSource'), icon(ICONS.out, 16)));
}

function shareBlock({ text, url, kind, cardId }) {
    const area = h('textarea', { class: 'share-text', rows: 5, 'aria-label': t('shareIt') });
    area.value = `${text} ${url}`;
    const record = platform => api('/api/shared', { method: 'POST', body: { card: cardId, kind, platform } }).catch(() => {});
    const open = (href, platform) => { record(platform); window.open(href, '_blank', 'noopener,noreferrer'); };
    const current = () => area.value;
    const buttons = h('div', { class: 'grid-4' },
        h('button', { type: 'button', class: 'small-button', onclick: () => open(`https://bsky.app/intent/compose?text=${encodeURIComponent(current())}`, 'bluesky') }, 'Bluesky'),
        h('button', { type: 'button', class: 'small-button', onclick: () => open(`https://x.com/intent/post?text=${encodeURIComponent(current())}`, 'x') }, 'X'),
        h('button', {
            type: 'button', class: 'small-button', onclick: () => {
                let server = storage.get('facthunt.mastodon', '');
                if (!server) server = (window.prompt(t('mastodonServer')) || '').trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
                if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(server)) return;
                storage.set('facthunt.mastodon', server);
                open(`https://${server}/share?text=${encodeURIComponent(current())}`, 'mastodon');
            },
        }, 'Mastodon'),
        h('button', { type: 'button', class: 'small-button', onclick: () => { record('copy'); copyText(url); } }, t('copyLink')));
    const native = navigator.share
        ? h('button', { type: 'button', class: 'button', onclick: () => { record('native'); navigator.share({ text: current() }).catch(() => {}); } }, icon(ICONS.share), t('share'))
        : null;
    return h('div', { class: 'divider' }, h('h2', { class: 'label' }, t('shareIt')), area, native, buttons);
}

const origin = () => location.origin;

// A link out of the app, recorded on the way: which cards make people want
// more than the one sentence, and whether before or after answering.
function recordOpen(cardId, target) {
    api('/api/opened', { method: 'POST', body: { card: cardId, target } }).catch(() => {});
}

// ---------- Screens ----------

async function home() {
    go('/');
    state.topic = 'any';
    let data;
    try { data = await api('/api/topics'); } catch { return showError(home); }
    state.topics = data;
    const header = h('header', { class: 'bar' }, h('span', { class: 'wordmark' }, 'fact hunt'),
        h('div', { class: 'row' },
            OWNER && h('a', { class: 'link-quiet', href: '/deck', onclick: e => { e.preventDefault(); deckPage(); } }, t('sharedDeck')),
            h('a', { class: 'link-quiet', href: '/about', onclick: e => { e.preventDefault(); about(); } }, t('about'))));
    const chips = h('div', { class: 'chips' },
        h('button', { type: 'button', class: 'chip primary', onclick: () => startTopic('any') }, t('surprise')),
        data.topics.map(topic => h('button', {
            type: 'button', class: 'chip', disabled: topic.open === 0, onclick: () => startTopic(topic.id),
        }, topic.label, h('span', { class: 'count' }, fmt(topic.open)))));
    const footer = h('footer', { class: 'footer' },
        h('span', { class: 'quiet' }, [t('fixedSoFar', { n: fmt(data.fixed) }), data.latest ? ` · ${t('latest', { when: ago(data.latest.at) })}` : ''].join('')),
        data.latest && h('a', { href: `/f/${data.latest.id}`, onclick: e => { e.preventDefault(); fixPage(data.latest.id); } },
            `${data.latest.pageTitle}: `, h('span', { class: 'flag' }, data.latest.from)),
        kinApp());
    // A visitor plays the shared deck: too few cards to split by topic.
    if (VISITOR) {
        return show(
            header,
            h('h1', { class: 'hero' }, t('tagline')),
            h('p', { class: 'lede' }, t('visitorSub')),
            h('section', { class: 'actions', style: 'margin-top: 36px' },
                h('button', { type: 'button', class: 'button', disabled: data.any === 0, onclick: () => startTopic('any') }, t('start'), icon(ICONS.next)),
                h('p', { class: 'quiet', style: 'margin: 0; text-align: center' }, t('sharedCount', { n: fmt(data.any) }))),
            h('div', { class: 'spacer' }),
            footer,
        );
    }
    show(
        header,
        h('h1', { class: 'hero' }, t('tagline')),
        h('p', { class: 'lede' }, t('taglineSub')),
        h('section', { style: 'margin-top: 36px' }, h('h2', { class: 'label' }, t('chooseTopic')), chips),
        h('div', { class: 'spacer' }),
        footer,
    );
}

// A pointer to Citation Hunt, whose name ours follows: says we're not part
// of it, and sends people there.
function kinApp() {
    const [before, after] = t('kinApp').split('{link}');
    return h('span', { class: 'quiet' }, before,
        h('a', { href: 'https://citationhunt.toolforge.org', target: '_blank', rel: 'noopener' }, 'Citation Hunt'), after);
}

function about() {
    go('/about');
    show(bar(),
        h('h1', {}, t('aboutTitle')),
        h('p', { class: 'note', style: 'margin-top: 16px' }, t('aboutBody')),
        h('p', { class: 'note', style: 'margin-top: 12px' }, t(VISITOR ? 'aboutBetaVisitor' : 'aboutBeta')),
        h('p', { class: 'note muted', style: 'margin-top: 12px' }, t('aboutPrivacy')),
        h('div', { class: 'spacer' }),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'button', onclick: () => home() }, t('chooseTopic'))));
}

async function startTopic(topic) {
    state.topic = VISITOR ? 'any' : topic;
    if (state.topic !== 'any') go(`/t/${state.topic}`);
    await nextCard();
}

async function nextCard() {
    let data;
    try {
        const params = new URLSearchParams({ topic: state.topic });
        if (memory.warmedUp) params.set('warmup', 'no');
        data = await api(`/api/next?${params}`);
    } catch { return showError(nextCard); }
    if (!data.card) return empty();
    state.card = data.card;
    state.left = data.left;
    state.reveal = null;
    // The warm-up is an already-fixed card, the same for everyone: its link
    // would only show the fix, so the address stays where it was.
    if (!data.card.warmUp) {
        dealt.add(data.card.id);
        // A topic page deals a fresh card whenever it is opened, so Back onto
        // it would replace the card just left: the card takes its place.
        go(`/c/${data.card.id}`, { replace: location.pathname.startsWith('/t/') });
    }
    cardScreen();
}

function cardScreen({ banner = null } = {}) {
    const card = state.card;
    const right = h('div', { class: 'row' },
        state.left != null && h('span', { class: 'quiet' }, t('left', { n: fmt(state.left) })),
        !card.warmUp && h('button', { type: 'button', class: 'link-quiet', onclick: () => answer({ kind: 'skip' }) }, t('skip')));
    show(
        bar({ right }),
        card.warmUp ? h('p', { class: 'banner' }, t('warmUp')) : banner && h('p', { class: 'banner' }, banner),
        h('h1', { style: 'margin-top: 12px' }, t('whereDisagree')),
        h('p', { class: 'lede' }, t('tapInstruction')),
        wikiPanel(card, { tappable: true, onTap: i => { state.tapped = i; answer({ kind: 'tap', token: i }); } }),
        sourcePanel(card),
        vetRow(card),
        h('div', { class: 'spacer' }),
        // The way out, not the main action: tapping a word is. A quiet link,
        // so it never reads as the button to press.
        h('p', { class: 'way-out' }, t('noDifference'), ' ',
            h('button', { type: 'button', class: 'inline-button', onclick: () => answer({ kind: 'same' }) }, t('same'))),
    );
}

async function answer(body) {
    let data;
    try {
        data = await api('/api/answer', { method: 'POST', body: { card: state.card.id, ...body } });
    } catch { return showError(() => cardScreen()); }
    if (data.result === 'skip') return nextCard();
    state.reveal = data;
    if (data.result === 'caught') {
        if (state.card.warmUp) {
            memory.warmedUp = true;
            storage.set('facthunt.warmedUp', true);
        } else {
            bump('caught');
        }
        return caughtScreen();
    }
    if (data.result === 'miss') return missScreen();
    return sameScreen();
}

function missScreen() {
    const { from, to } = state.reveal;
    show(
        bar(),
        h('h1', { style: 'margin-top: 12px' }, t('missTitle')),
        h('p', { class: 'lede' }, t('missDetail', { from, to })),
        wikiPanel(state.card, { flagSpan: state.reveal.claimSpan }),
        sourcePanel(state.card, { evidenceSpan: state.reveal.quoteSpan }),
        vetRow(state.card),
        h('div', { class: 'spacer' }),
        h('div', { class: 'actions' },
            h('button', { type: 'button', class: 'button', onclick: () => answer({ kind: 'confirm', value: true }) }, t('missYes')),
            h('button', { type: 'button', class: 'button secondary', onclick: () => answer({ kind: 'confirm', value: false }) }, t('missNo'))),
    );
}

function sameScreen() {
    const { from, to } = state.reveal;
    if (state.card.warmUp) { memory.warmedUp = true; storage.set('facthunt.warmedUp', true); }
    show(
        bar(),
        h('h1', { style: 'margin-top: 12px' }, t('sameTitle')),
        h('p', { class: 'lede' }, t('sameDetail', { from, to })),
        wikiPanel(state.card, { flagSpan: state.reveal.claimSpan }),
        sourcePanel(state.card, { evidenceSpan: state.reveal.quoteSpan, withLink: false }),
        vetRow(state.card),
        h('div', { class: 'spacer' }),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'button', onclick: () => nextCard() }, t('next'), icon(ICONS.next))),
    );
}

function caughtScreen() {
    const card = state.card;
    const r = state.reveal;
    if (card.warmUp) {
        return show(
            bar(),
            h('h1', { style: 'margin-top: 12px' }, t('caught')),
            h('p', { class: 'lede' }, t('caughtDetail', { from: r.from, to: r.to })),
            wikiPanel(card, { flagSpan: r.claimSpan }),
            sourcePanel(card, { evidenceSpan: r.quoteSpan, withLink: false }),
            h('p', { class: 'banner' }, t('warmUpDone')),
            h('div', { class: 'spacer' }),
            h('div', { class: 'actions' }, h('button', { type: 'button', class: 'button', onclick: () => nextCard() }, t('next'), icon(ICONS.next))),
        );
    }
    const shareUrl = `${origin()}/c/${card.id}`;
    show(
        bar({ right: state.left != null && h('span', { class: 'quiet' }, t('left', { n: fmt(Math.max(0, state.left - 1)) })) }),
        h('h1', { style: 'margin-top: 8px' }, t('caught')),
        h('p', { class: 'lede' }, t('caughtDetail', { from: r.from, to: r.to })),
        wikiPanel(card, { flagSpan: r.claimSpan }),
        // Which of the two is wrong is the next question, so the way to the
        // source is here, and how old a saved copy is.
        sourcePanel(card, { evidenceSpan: r.quoteSpan, withSaved: true }),
        vetRow(card),
        h('div', { style: 'margin-top: 14px; display: flex; flex-direction: column; gap: 4px' },
            card.monthlyViews != null && h('p', { class: 'note' }, t('readers', { n: fmt(card.monthlyViews) })),
            !r.fixEnabled && h('p', { class: 'note muted' }, t('fixDisabled')),
            // A puzzle link to a card outside the shared deck opens only for
            // people with a key: say so before it's sent.
            ACCESS !== 'open' && !card.vetted && h('p', { class: 'note muted' }, t('inviteOnlyLink'))),
        h('div', { class: 'spacer' }),
        h('div', { class: 'actions' },
            h('h2', { class: 'question' }, t('whichWrong')),
            // Two equal answers: the app doesn't know which text is wrong, so
            // neither may look like the one to press.
            h('div', { class: 'choices' },
                r.fixEnabled
                    ? choice(t('wikiWrong'), t('wikiWrongFix'), () => hold('fix'))
                    : choice(t('wikiWrong'), t('wikiWrongAsk'), () => hold('ask')),
                choice(t('sourceWrong'), t('sourceWrongTag'), () => hold('tag'))),
            h('p', { class: 'way-out' }, t('notSure'), ' ',
                h('button', { type: 'button', class: 'inline-button', onclick: () => hold('ask') }, t('askEditors'))),
            h('div', { class: 'row after' },
                h('button', {
                    type: 'button', class: 'inline-button', onclick: () => {
                        const text = 'This Wikipedia sentence disagrees with its own source. Can you spot where?';
                        api('/api/shared', { method: 'POST', body: { card: card.id, kind: 'puzzle', platform: navigator.share ? 'native' : 'copy' } }).catch(() => {});
                        if (navigator.share) navigator.share({ text, url: shareUrl }).catch(() => {});
                        else copyText(`${text} ${shareUrl}`);
                    },
                }, icon(ICONS.share), t('sharePuzzle')),
                h('button', { type: 'button', class: 'inline-button muted', onclick: () => nextCard() }, t('next'), icon(ICONS.next)))),
    );
}

function choice(title, action, onclick) {
    return h('button', { type: 'button', class: 'choice', onclick },
        h('span', { class: 'choice-title' }, title),
        h('span', { class: 'choice-action' }, action, icon(ICONS.next, 16)));
}

async function hold(action) {
    try {
        await api('/api/hold', { method: 'POST', body: { card: state.card.id, action } });
    } catch (error) {
        if (error.status === 409) { toast(t('held')); return nextCard(); }
        if (error.status === 403) { state.reveal.fixEnabled = false; return caughtScreen(); }
        return showError(() => caughtScreen());
    }
    state.action = action;
    if (action === 'ask') askScreen(); else editScreen();
}

// The screen that sent the player to Wikipedia's editor.
const editScreen = () => (state.action === 'tag' ? tagScreen() : fixScreen());

function copyBox(text, { serif = false, label }) {
    return h('div', { class: 'copy-box' },
        h('span', { class: `text${serif ? ' serif' : ' small'}` }, text),
        h('button', { type: 'button', class: 'icon-button', 'aria-label': label, onclick: () => copyText(text) }, icon(ICONS.copy, 20)));
}

function step(n, title, ...body) {
    return h('li', { class: 'step' }, h('span', { class: 'step-number', 'aria-hidden': 'true' }, String(n)),
        h('div', { class: 'step-body' }, h('span', { class: 'step-title' }, title), ...body));
}

// The steps and links the fix and tag screens share.
function findStep(findText) {
    const { index, title } = state.reveal.section;
    const where = title ? t('stepFindIn', { section: title }) : t(index === 0 ? 'stepFindLead' : 'stepFindAny');
    return step(1, t('stepFind'), h('span', { class: 'note muted' }, where), copyBox(findText, { serif: true, label: t('copyFind') }));
}

function publishStep(summary) {
    return step(3, t('stepPublish'), h('span', { class: 'note muted' }, t('stepPublishDetail')), copyBox(summary, { label: t('copySummary') }));
}

function tip(title, ...detail) {
    return h('p', { class: 'note muted' }, h('strong', {}, title), ' ', ...detail);
}

function loginTip(card) {
    const [before, after] = t('loginTipDetail').split('{link}');
    return tip(t('loginTip'), before,
        h('a', { href: `https://${new URL(card.articleUrl).host}/wiki/Special:CreateAccount?returnto=${encodeURIComponent(card.pageTitle)}`, target: '_blank', rel: 'noopener noreferrer' }, t('createOne')), after);
}

function openEditor(card, url, target) {
    return h('div', { class: 'actions' },
        h('a', { class: 'button', href: url, target: '_blank', rel: 'noopener noreferrer', onclick: () => { recordOpen(card.id, target); setTimeout(waitScreen, 300); } }, t('openEditor'), icon(ICONS.out)),
        h('p', { class: 'quiet', style: 'margin: 0; text-align: center; line-height: 1.45' }, t('comeBack')));
}

function fixScreen() {
    const fix = state.reveal.fix;
    const card = state.card;
    show(
        bar({ backTo: () => caughtScreen() }),
        h('h1', { style: 'margin-top: 8px' }, t('fixTitle')),
        h('p', { class: 'lede' }, t('fixLede')),
        h('ol', { class: 'steps' },
            findStep(fix.findText),
            step(2, t('stepChange'), flaggedSentence(card.claim.text, state.reveal.claimSpan), h('span', { class: 'note muted' }, t('stepChangeDetail'))),
            publishStep(fix.summary)),
        h('div', { style: 'margin-top: 22px' }, loginTip(card)),
        h('div', { class: 'spacer' }),
        openEditor(card, fix.editUrl, 'editor'),
    );
}

// For a source that is wrong or out of date: the sentence stays, and a tag
// after its footnote asks editors for a better source.
function tagScreen() {
    const tag = state.reveal.tag;
    const card = state.card;
    show(
        bar({ backTo: () => caughtScreen() }),
        h('h1', { style: 'margin-top: 8px' }, t('tagTitle')),
        h('p', { class: 'lede' }, t('tagLede')),
        h('section', { class: 'panel wiki tag-preview', 'aria-label': t('tagPreview') },
            h('span', { class: 'label' }, t('tagPreview')),
            sentenceEnd(card.claim.text, tagMark(tag.shownAs))),
        h('ol', { class: 'steps' },
            findStep(tag.findText),
            step(2, t('stepTag'),
                h('span', { class: 'note muted' }, card.sourceLabel ? t('stepTagWhich', { source: card.sourceLabel }) : t('stepTagWhichAny')),
                // No footnote number: the card doesn't carry one, and an edit
                // earlier in the article would change it.
                h('div', { class: 'tag-spot', role: 'img', 'aria-label': t('tagSpot') },
                    sentenceEnd(card.claim.text, h('span', { class: 'footnote-mark' }, `[${t('footnote')}]`), h('span', { class: 'paste-here' }, t('pasteHere')))),
                h('div', { class: 'tag-code' },
                    h('p', {}, tag.text),
                    h('button', { type: 'button', onclick: () => copyText(tag.text) }, icon(ICONS.copy), t('copyTag'))),
                h('span', { class: 'note muted' }, t('stepTagCode'))),
            publishStep(tag.summary)),
        h('div', { class: 'divider tips' },
            tip(t('tipSwap'), t('tipSwapDetail')),
            tip(t('tipLiving'), t('tipLivingDetail')),
            loginTip(card)),
        h('div', { class: 'spacer' }),
        openEditor(card, tag.editUrl, 'tag-editor'),
    );
}

// The tag as readers see it on Wikipedia: small, raised, in brackets.
function tagMark(shownAs) {
    return h('span', { class: 'tag-mark' }, '[', h('i', {}, shownAs), ']');
}

// The last few words of the sentence, with marks after them. The marks leave
// the last word only when they don't all fit on one line.
function sentenceEnd(text, ...marks) {
    const words = text.trim().split(/\s+/);
    const last = words.pop();
    const lead = words.slice(-5).join(' ');
    return h('p', { class: 'sentence-end' }, words.length > 5 ? '…' : '', lead, lead && ' ', h('span', { class: 'together' }, last, marks.map(mark => [h('wbr'), mark])));
}

let checkTimer = null;
function stopChecking() {
    if (checkTimer) { clearTimeout(checkTimer); checkTimer = null; }
    document.removeEventListener('visibilitychange', onVisible);
}
function onVisible() { if (document.visibilityState === 'visible') checkOnce(); }

async function checkOnce({ keepTrying = 0 } = {}) {
    let data;
    try {
        data = await api('/api/check', { method: 'POST', body: { card: state.card.id } });
    } catch (error) {
        if (error.status === 429) data = { fixed: false };
        else if (error.status === 502) { toast(t('wikiDown')); data = { fixed: false }; }
        else return showError(() => waitScreen());
    }
    if (data.tagged) { stopChecking(); bump('tagged'); return taggedScreen(data.how); }
    if (data.fixed) { stopChecking(); bump('fixed'); return state.action === 'tag' ? changedScreen() : fixedScreen(); }
    // Something is wrong with the tag itself: waiting won't put it right.
    if (state.action === 'tag' && data.problem) return waitScreen({ notYet: true, problem: data.problem });
    if (keepTrying > 0) checkTimer = setTimeout(() => checkOnce({ keepTrying: keepTrying - 1 }), 5000);
    else waitScreen({ notYet: true });
}

const TAG_PROBLEMS = { plain: 'tagPlain', inside: 'tagInside', already: 'tagAlready' };

function waitScreen({ notYet = false, problem = null } = {}) {
    document.addEventListener('visibilitychange', onVisible);
    const what = state.action === 'tag' ? TAG_PROBLEMS[problem] || 'tagNotYet' : 'notYet';
    show(
        bar({ backTo: () => { stopChecking(); editScreen(); } }),
        h('h1', { style: 'margin-top: 8px' }, notYet ? t(what) : t('checking')),
        h('p', { class: 'lede' }, notYet ? t(`${what}Detail`) : t('comeBack')),
        h('div', { class: 'spacer' }),
        h('div', { class: 'actions' },
            h('button', { type: 'button', class: 'button', onclick: () => { waitScreen(); checkOnce({ keepTrying: 12 }); } }, t('published')),
            h('button', { type: 'button', class: 'button secondary', onclick: () => { stopChecking(); caughtScreen(); } }, t('didNot'))),
    );
}

function fixedScreen() {
    const card = state.card;
    const r = state.reveal;
    show(
        bar(),
        h('div', { style: 'margin-top: 12px; display: flex; flex-direction: column; gap: 12px' },
            checkMark(),
            h('h1', {}, t('fixedTitle')),
            flaggedSentence(card.claim.text, r.claimSpan),
            h('p', { class: 'lede' }, card.monthlyViews != null ? t('fixedReaders', { n: fmt(card.monthlyViews) }) : t('fixedNoReaders'))),
        shareBlock({
            text: `Wikipedia’s article on ${card.pageTitle} said ${r.from}. Its own source said ${r.to}. I fixed it. Find one yourself:`,
            url: `${origin()}/f/${card.id}`, kind: 'fix', cardId: card.id,
        }),
        h('div', { class: 'spacer' }),
        h('footer', { class: 'row' },
            h('span', { class: 'quiet' }, tallyLine()),
            h('button', { type: 'button', class: 'inline-button', onclick: () => nextCard() }, t('next'), icon(ICONS.next))),
    );
}

function tallyLine() {
    const { caught = 0, fixed = 0, tagged = 0 } = memory.tally;
    return t(tagged ? 'tallyTagged' : 'tally', { caught, fixed, tagged });
}

// After the tag path. Never the "now it matches its source" of a fix: the
// sentence is as it was, or was dealt with some other way. No share block,
// since a share page tells the story of a fix.
function doneScreen({ title, detail, sentence = null }) {
    const card = state.card;
    show(
        bar(),
        h('div', { style: 'margin-top: 12px; display: flex; flex-direction: column; gap: 12px' },
            checkMark(),
            h('h1', {}, title),
            sentence,
            h('p', { class: 'lede' }, detail),
            h('div', {}, h('a', { class: 'inline-button', href: card.articleLink, target: '_blank', rel: 'noopener noreferrer', onclick: () => recordOpen(card.id, 'article') }, t('seeInArticle'), icon(ICONS.out, 16)))),
        h('div', { class: 'spacer' }),
        h('div', { class: 'actions' },
            h('button', { type: 'button', class: 'button', onclick: () => nextCard() }, t('next'), icon(ICONS.next)),
            h('p', { class: 'quiet', style: 'margin: 0; text-align: center' }, tallyLine())),
    );
}

function taggedScreen(how) {
    if (how === 'source') return doneScreen({ title: t('swappedTitle'), detail: t('swappedDetail') });
    const { claim, monthlyViews } = state.card;
    const end = sentenceEnd(claim.text, tagMark(state.reveal.tag.shownAs));
    end.classList.add('large');
    doneScreen({
        title: t('taggedTitle'), sentence: end,
        detail: monthlyViews != null ? t('taggedReaders', { n: fmt(monthlyViews) }) : t('taggedNoReaders'),
    });
}

// They set out to tag the source, and the flagged words are gone instead:
// rewritten, or taken out.
const changedScreen = () => doneScreen({ title: t('changedTitle'), detail: t('changedDetail') });

// The sentence with its flagged words marked, and up to eight words before
// them. Only the article's own words: the app never offers replacement text,
// since the source's words dropped into the sentence rarely read as a
// sentence, and text an editor didn't write could fall foul of WP:NOLLM. The
// editor writes the correction.
function flaggedSentence(text, span) {
    const lead = text.slice(0, span.start);
    const words = lead.split(/(?=\s)/);
    const kept = words.slice(-8).join('').replace(/^\s+/, '');
    return h('p', { class: 'sentence', style: 'font-size: 21px; margin: 0' },
        words.length > 8 ? `…${kept}` : kept,
        h('span', { class: 'flag' }, text.slice(span.start, span.end)),
        text.slice(span.end));
}

function checkMark() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    for (const [k, v] of Object.entries({ class: 'check-mark', viewBox: '0 0 52 52', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
    const c = document.createElementNS(SVG_NS, 'circle');
    c.setAttribute('cx', 26); c.setAttribute('cy', 26); c.setAttribute('r', 24);
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', 'M15 27l7.5 7.5L37.5 19');
    svg.append(c, p);
    return svg;
}

function askScreen() {
    const ask = state.reveal.ask;
    show(
        bar({ backTo: () => caughtScreen() }),
        h('h1', { style: 'margin-top: 8px' }, t('askTitle')),
        h('p', { class: 'lede' }, t('askLede')),
        h('ol', { class: 'steps' },
            step(1, t('askStep1'), copyBox(ask.note, { label: `${t('copy')}: ${t('askStep1')}` })),
            step(2, t('askStep2'))),
        h('div', { class: 'spacer' }),
        h('div', { class: 'actions' },
            h('a', { class: 'button', href: ask.talkUrl, target: '_blank', rel: 'noopener noreferrer', onclick: () => copyText(ask.note) }, t('openTalk'), icon(ICONS.out)),
            h('button', {
                type: 'button', class: 'button secondary', onclick: async () => {
                    try { await api('/api/asked', { method: 'POST', body: { card: state.card.id } }); } catch { /* the note is on the wiki either way */ }
                    bump('asked');
                    askedScreen();
                },
            }, t('posted'))),
    );
}

function askedScreen() {
    show(
        bar(),
        h('div', { style: 'margin-top: 12px; display: flex; flex-direction: column; gap: 12px' }, checkMark(), h('h1', {}, t('askedTitle'))),
        h('div', { class: 'spacer' }),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'button', onclick: () => nextCard() }, t('next'), icon(ICONS.next))),
    );
}

function empty() {
    const others = VISITOR ? [] : (state.topics?.topics || []).filter(x => x.open > 0 && x.id !== state.topic);
    show(
        bar(),
        h('h1', { style: 'margin-top: 12px' }, t('emptyTitle')),
        h('p', { class: 'lede' }, t(VISITOR ? 'visitorEmptyDetail' : 'emptyDetail')),
        others.length > 0 && h('section', { style: 'margin-top: 24px' }, h('h2', { class: 'label' }, t('otherTopics')),
            h('div', { class: 'chips' }, others.map(x => h('button', { type: 'button', class: 'chip', onclick: () => startTopic(x.id) }, x.label, h('span', { class: 'count' }, fmt(x.open)))))),
    );
}

function showError(retry) {
    show(bar(), h('h1', { style: 'margin-top: 12px' }, t('error')), h('div', { class: 'spacer' }),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'button', onclick: () => retry() }, t('next'))));
}

async function puzzlePage(id) {
    let data;
    try { data = await api(`/api/card/${id}`); } catch (err) {
        if (err.status === 404) return closedPage('gone');
        if (err.status === 403) return closedPage('private');
        return showError(() => puzzlePage(id));
    }
    if (data.status === 'fixed' && data.fixed) return fixPage(id, data);
    if (data.status !== 'open') return closedPage('closed');
    state.card = data.card;
    state.left = null;
    state.reveal = null;
    cardScreen({ banner: dealt.has(id) ? null : t('puzzleBanner') });
}

// A linked card that can't be played: asked about, dismissed, disputed
// ('closed'), no longer in the cards file ('gone'), or, for a visitor without
// a key, outside the shared deck ('private'). Said plainly rather than
// dropping the visitor on the home page as if the link were broken.
function closedPage(why) {
    show(
        bar(),
        h('h1', { style: 'margin-top: 12px' }, t(`${why}Title`)),
        h('p', { class: 'lede' }, t(`${why}Detail`)),
        h('div', { class: 'spacer' }),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'button', onclick: () => startTopic(state.topic) }, t('findOne'), icon(ICONS.next))),
    );
}

async function fixPage(id, preloaded = null) {
    go(`/f/${id}`);
    let data = preloaded;
    if (!data) {
        try { data = await api(`/api/card/${id}`); } catch { return home(); }
    }
    if (!data.fixed) return home();
    const card = data.card;
    const r = data.fixed;
    show(
        h('header', { class: 'bar' }, h('a', { class: 'wordmark', href: '/', onclick: e => { e.preventDefault(); home(); } }, 'fact hunt')),
        h('div', { style: 'margin-top: 12px; display: flex; flex-direction: column; gap: 12px' },
            checkMark(),
            h('h1', {}, t('fixPageTitle')),
            h('p', { class: 'lede' }, t('fixPageDetail', { from: r.from, to: r.to }))),
        wikiPanel(card, { flagSpan: r.claimSpan }),
        sourcePanel(card, { evidenceSpan: r.quoteSpan }),
        h('p', { style: 'margin-top: 12px' }, h('a', { class: 'inline-button', href: card.articleUrl, target: '_blank', rel: 'noopener noreferrer', onclick: () => recordOpen(card.id, 'article') }, t('seeArticle'), icon(ICONS.out, 16))),
        h('div', { class: 'spacer' }),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'button', onclick: () => home() }, t('findOne'), icon(ICONS.next))),
    );
}

// ---------- The shared deck (the owner's) ----------

// Under a card, for the owner: whether it is in the shared deck, the cards
// visitors without a key can play, and the switch to put it in or take it out.
function vetRow(card) {
    if (!OWNER || card.warmUp) return null;
    const row = h('p', { class: 'vet-row' });
    const set = async on => {
        try {
            const r = await api('/api/vet', { method: 'POST', body: { card: card.id, on } });
            card.vetted = r.vetted;
        } catch { return toast(t('error')); }
        render();
    };
    const render = () => row.replaceChildren(...(card.vetted
        ? [h('span', { class: 'quiet' }, `✓ ${t('deckIn')}`),
            h('button', { type: 'button', class: 'inline-button', onclick: () => copyText(`${origin()}/c/${card.id}`) }, icon(ICONS.copy, 16), t('copyLink')),
            h('button', { type: 'button', class: 'inline-button muted', onclick: () => set(false) }, t('deckRemove'))]
        : [h('button', { type: 'button', class: 'inline-button', onclick: () => set(true) }, t('deckAdd'))]));
    render();
    return row;
}

// A card id on its own or in a link (/c/<id>, /f/<id>).
const cardIdIn = text => (String(text).trim().match(/(?:^|\/)([0-9a-f]{12})(?:$|[/?#])/) || [])[1] || null;

async function deckPage() {
    go('/deck');
    if (!OWNER) return home();
    let data;
    try { data = await api('/api/vetted'); } catch { return showError(deckPage); }
    const input = h('input', { class: 'deck-input', type: 'text', placeholder: t('deckPaste'), 'aria-label': t('deckPaste'), autocomplete: 'off' });
    const add = async e => {
        e.preventDefault();
        const id = cardIdIn(input.value);
        if (!id) return toast(t('deckNotFound'));
        try { await api('/api/vet', { method: 'POST', body: { card: id, on: true } }); } catch (err) {
            return toast(err.status === 404 ? t('deckNotFound') : t('error'));
        }
        deckPage();
    };
    const remove = async id => {
        try { await api('/api/vet', { method: 'POST', body: { card: id, on: false } }); } catch { return toast(t('error')); }
        deckPage();
    };
    const open = (e, id) => { e.preventDefault(); go(`/c/${id}`); puzzlePage(id); };
    const list = data.cards.length
        ? h('ul', { class: 'deck-list' }, data.cards.map(c => h('li', { class: 'deck-item' },
            h('div', { class: 'row' },
                h('a', { href: `/c/${c.id}`, onclick: e => open(e, c.id) }, c.pageTitle || c.id),
                h('span', { class: 'quiet' }, t(`deckStatus_${c.status}`))),
            c.claim && h('p', { class: 'note muted deck-claim' }, c.claim),
            h('div', { class: 'deck-actions' },
                h('button', { type: 'button', class: 'inline-button', onclick: () => copyText(`${origin()}/c/${c.id}`) }, icon(ICONS.copy, 16), t('copyLink')),
                h('button', { type: 'button', class: 'inline-button muted', onclick: () => remove(c.id) }, t('deckRemove'))))))
        : h('p', { class: 'note muted', style: 'margin-top: 20px' }, t('deckEmpty'));
    show(
        bar(),
        h('h1', { style: 'margin-top: 12px' }, t('deckTitle')),
        h('p', { class: 'lede' }, t('deckLede')),
        h('form', { class: 'deck-form', onsubmit: add }, input, h('button', { type: 'submit', class: 'small-button' }, t('deckAddButton'))),
        data.cards.length > 0 && h('p', { class: 'quiet', style: 'margin-top: 16px' }, t(data.cards.length === 1 ? 'deckCountOne' : 'deckCount', { n: fmt(data.cards.length), playable: fmt(data.playable) })),
        list,
    );
}

// ---------- Routing ----------

async function route() {
    stopChecking();
    const path = location.pathname;
    let m;
    if ((m = path.match(/^\/t\/([a-z-]+)$/))) {
        if (VISITOR) return home();
        if (!state.topics) { try { state.topics = await api('/api/topics'); } catch { /* chips can wait */ } }
        return startTopic(m[1]);
    }
    if ((m = path.match(/^\/c\/([0-9a-f]{12})$/))) return puzzlePage(m[1]);
    if ((m = path.match(/^\/f\/([0-9a-f]{12})$/))) return fixPage(m[1]);
    if (path === '/about') return about();
    if (path === '/deck' && OWNER) return deckPage();
    return home();
}

window.addEventListener('popstate', route);
route();
