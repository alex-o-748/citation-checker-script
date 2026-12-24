// The app's links into Wikipedia, the text it pre-fills there, and the
// checks it makes afterwards: did the sentence change, was its source tagged,
// and was the fix reverted.

export const USER_AGENT = 'fact-hunt (https://github.com/alex-o-748/citation-checker-script)';
export const HASHTAG = '#facthunt';
export const SUMMARY_LIMIT = 500; // MediaWiki's edit summary limit, in characters.

// The tag for a sentence whose source is the problem. The one place it is
// named: to use another, change all three fields. `redirects` are the
// template's other names on en.wikipedia.org (read 2026-12-24), which the
// check below has to know, since an editor may type any of them.
export const SOURCE_TAG = Object.freeze({
    name: 'Better source needed',
    shownAs: 'better source needed', // What readers see, in brackets.
    redirects: Object.freeze([
        'Bsn', 'Bcn', 'Brn', 'Better', 'Better source', 'Bettersource', 'Bettersourceneeded', 'Better citation',
        'Better citation needed', 'Need better citation', 'Better cite', 'Better cite needed', 'Better reference',
        'Better reference needed', 'Better ref needed', 'Betterfact', 'Dubious source', 'Refimprove inline', 'Refimprove-inline',
    ]),
});

const pageUrl = (host, title) => `https://${host}/wiki/${encodeURIComponent(title.replace(/ /g, '_')).replace(/%2F/g, '/').replace(/%3A/g, ':')}`;

export function articleUrl(card) {
    return pageUrl(card.host, card.pageTitle);
}

// A text fragment covering the whole of `text`: its first four words to its
// last four (or all of it, when short). Null when there is nothing to match.
function wholeTextFragment(text) {
    const words = text.trim().split(/\s+/);
    if (words.length < 2) return null;
    const enc = s => encodeURIComponent(s).replace(/-/g, '%2D').replace(/,/g, '%2C').replace(/&/g, '%26');
    return words.length <= 8
        ? enc(words.join(' '))
        : `${enc(words.slice(0, 4).join(' '))},${enc(words.slice(-4).join(' '))}`;
}

/**
 * A text-fragment link that opens the source with the whole quote
 * highlighted — the whole quote, never just the flagged words, so the link
 * shown before an answer doesn't give the answer away. Browsers without text
 * fragments just open the page.
 */
export function sourceLink(card) {
    const fragment = wholeTextFragment(card.quote.text);
    if (!fragment || !/^https?:\/\//i.test(card.sourceUrl)) return card.sourceUrl;
    return `${card.sourceUrl.split('#')[0]}#:~:text=${fragment}`;
}

/**
 * The article, scrolled to the card's sentence with all of it highlighted,
 * for a reader who wants the context around one sentence. The same rule as
 * sourceLink(): the whole sentence, so it gives nothing away before an
 * answer. Where the fragment doesn't match (a citation marker mid-sentence,
 * a sentence since fixed), the article just opens at the top.
 */
export function articleLink(card) {
    const fragment = wholeTextFragment(card.claim.text);
    return fragment ? `${articleUrl(card)}#:~:text=${fragment}` : articleUrl(card);
}

// A few words either side of the flagged words in the quote, so a patroller
// reading the summary sees the source's words in context.
function quoteSnippet(quote, span, wordsEachSide = 4) {
    const before = quote.text.slice(0, span.start).trim().split(/\s+/).filter(Boolean);
    const after = quote.text.slice(span.end).trim().split(/\s+/).filter(Boolean);
    const left = before.slice(-wordsEachSide);
    const right = after.slice(0, wordsEachSide);
    const core = quote.text.slice(span.start, span.end);
    const lead = left.length < before.length ? '…' : '';
    const tail = right.length < after.length ? '…' : '';
    const glueLeft = left.length && !/\s$/.test(quote.text.slice(0, span.start)) ? '' : ' ';
    const glueRight = right.length && !/^\s/.test(quote.text.slice(span.end)) ? '' : ' ';
    return `${lead}${left.join(' ')}${left.length ? glueLeft : ''}${core}${right.length ? glueRight : ''}${right.join(' ')}${tail}`.trim();
}

// A summary that quotes the source and carries the hashtag. `lead` gets the
// source's label and the quoted words; they are cut down if it runs too long.
function quotingSummary(card, lead, { projectPage = null } = {}) {
    const label = card.sourceLabel ? ` (${card.sourceLabel})` : '';
    const tail = ` ${HASHTAG}${projectPage ? ` ([[${projectPage}|what is this?]])` : ''}`;
    const summary = `${lead(label, quoteSnippet(card.quote, card.quote.span))}${tail}`;
    if (summary.length <= SUMMARY_LIMIT) return summary;
    const words = card.quote.text.slice(card.quote.span.start, card.quote.span.end).slice(0, 200);
    return `${lead(label, words)}${tail}`.slice(0, SUMMARY_LIMIT);
}

/**
 * The edit summary for a fix. It quotes the source, because an unexplained
 * change to a number or a date from a new or logged-out account looks like
 * sneaky vandalism; with the source's words in the summary, a patroller can
 * check it without clicking. Carries the hashtag the Hashtags tool indexes.
 */
export function fixSummary(card, options = {}) {
    return quotingSummary(card, (label, words) => `Corrected to match the cited source${label}: "${words}"`, options);
}

/**
 * The edit summary for a tag. It says what the source says and that this may
 * be the source's fault: the player thinks so, but nobody has shown it.
 */
export function tagSummary(card, options = {}) {
    return quotingSummary(card, (label, words) => `Tagged: the cited source${label} says "${words}", unlike the article, and may be wrong or out of date`, options);
}

/**
 * The tag to paste after the footnote. The reason holds for any card and
 * doesn't claim the source is wrong; editors see it when they hover the tag.
 * The template wants the month it was added, which Wikipedia counts in UTC.
 */
export function tagText({ now = new Date() } = {}) {
    const date = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(now);
    return `{{${SOURCE_TAG.name}|reason=The cited source says something different from this sentence, and may be wrong or out of date.|date=${date}}}`;
}

/**
 * Wikipedia's visual editor, opened at the card's section with the summary
 * filled in. Visual, not wikitext: the people playing haven't edited before,
 * and it turns a pasted `{{…}}` into the template itself. Desktop reads
 * `summary` from the address; the mobile one doesn't seem to, so the app
 * always shows the summary to copy as well.
 */
export function editUrl(card, summary) {
    const params = new URLSearchParams({ title: card.pageTitle, veaction: 'edit' });
    if (Number.isInteger(card.section?.index)) params.set('section', String(card.section.index));
    params.set('summary', summary);
    return `https://${card.host}/w/index.php?${params}`;
}

/** When an archived source was saved ("2022-02-22"), from its Wayback address. Null for a live one. */
export function sourceSaved(card) {
    const m = String(card.sourceUrl ?? '').match(/^https?:\/\/web\.archive\.org\/web\/(\d{4})(\d{2})(\d{2})/i);
    return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

export function talkTitle(card) {
    const words = card.claim.text.slice(card.claim.span.start, card.claim.span.end);
    return `Possible inaccuracy: "${words}"`;
}

/**
 * The note for the article's talk page: both texts, the source, a question,
 * and a signature. The person posts it themselves.
 */
export function talkNote(card) {
    const source = card.sourceLabel ? `${card.sourceLabel}, ${card.sourceUrl}` : card.sourceUrl;
    return `The article says: "${card.claim.text}" The source cited for it (${source}) says: "${card.quote.text}" Could someone who knows the subject check which is right? ~~~~`;
}

/**
 * A new section on the article's talk page with its heading filled in
 * (`preloadtitle`, which MediaWiki documents for section=new). The body is
 * copied from the app: preloading it needs a template page on the wiki.
 */
export function talkUrl(card) {
    const params = new URLSearchParams({ title: `Talk:${card.pageTitle}`, action: 'edit', section: 'new', preloadtitle: talkTitle(card) });
    return `https://${card.host}/w/index.php?${params}`;
}

// The article's wikitext, now or as it stood at `at` (an ISO time). Null when
// there is no such page or revision.
async function readArticle(card, { at = null, fetchImpl }) {
    const params = new URLSearchParams({
        action: 'query', format: 'json', formatversion: '2', redirects: '1',
        prop: 'revisions', rvprop: 'ids|timestamp|content', rvslots: 'main', titles: card.pageTitle,
        ...(at ? { rvlimit: '1', rvdir: 'older', rvstart: at.replace(/\.\d+Z$/, 'Z') } : {}),
    });
    const response = await fetchImpl(`https://${card.host}/w/api.php?${params}`, { headers: { 'User-Agent': USER_AGENT } });
    if (!response.ok) throw new Error(`Wikipedia API returned HTTP ${response.status}`);
    const data = await response.json();
    // An error comes back as HTTP 200 without a `query`. It says nothing about
    // the article, so it mustn't read as a page that is gone.
    if (!data?.query) throw new Error(`Wikipedia API returned ${data?.error?.code || 'no answer'}`);
    const page = data.query.pages?.[0];
    const revision = page?.revisions?.[0];
    if (!page || page.missing || !revision) return null;
    return { text: revision.slots?.main?.content ?? '', revisionId: revision.revid, timestamp: revision.timestamp };
}

/**
 * Has the sentence changed? Reads the current wikitext: if the search text
 * (which contains the flagged words) is gone, the sentence was edited.
 * Whoever edited it, the card is fixed.
 *
 * Returns { changed, revisionId, timestamp }.
 */
export async function checkSentence(card, { fetchImpl = fetch } = {}) {
    const article = await readArticle(card, { fetchImpl });
    if (!article) return { changed: true, revisionId: null, timestamp: null };
    return { changed: !article.text.includes(card.findText), revisionId: article.revisionId, timestamp: article.timestamp };
}

// The tag under any of its names, up to where its parameters or its end begin.
const TAG_START = new RegExp(`\\{\\{\\s*(?:template\\s*:\\s*)?(?:${
    [SOURCE_TAG.name, ...SOURCE_TAG.redirects].map(n => n.replace(/ /g, '[ _]+')).join('|')
})\\s*(?=\\||\\}\\})`, 'gi');

// Where the template starting at `start` ends, counting nested ones.
function templateEnd(text, start) {
    let depth = 0;
    for (let i = start; i < text.length - 1; i++) {
        const pair = text.slice(i, i + 2);
        if (pair === '{{') { depth += 1; i += 1; }
        else if (pair === '}}') { depth -= 1; i += 1; if (depth === 0) return i + 1; }
    }
    return text.length;
}

function tagsIn(text) {
    const tags = [];
    for (const m of text.matchAll(TAG_START)) tags.push({ start: m.index, end: templateEnd(text, m.index) });
    return tags;
}

const COMMENT = /<!--[\s\S]*?(?:-->|$)/g;
const NOWIKI = /<nowiki\s*>[\s\S]*?<\/nowiki\s*>/gi;
// Self-closing first, so `<ref name="a" />` never swallows the text up to the next `</ref>`.
const REF = /<ref\b[^>]*\/>|<ref\b[^>]*>[\s\S]*?<\/ref\s*>/gi;
const blank = m => ' '.repeat(m.length);
const countTags = (text, inside) => [...text.matchAll(inside)].reduce((n, m) => n + tagsIn(m[0]).length, 0);

/**
 * What an article's wikitext says about the card's sentence:
 *   found   the search text is still there
 *   tags    source tags between it and the end of its paragraph
 *   inside  source tags inside a footnote, anywhere in the article: readers
 *           see those in the reference list, not after the sentence
 *   plain   the tag's code as visible text, anywhere: what the visual editor
 *           saves when it couldn't turn a pasted tag into the template
 */
export function readTags(wikitext, card) {
    const text = wikitext.replace(COMMENT, blank);
    const plain = countTags(text, NOWIKI);
    const live = text.replace(NOWIKI, blank);
    const inside = countTags(live, REF);
    const prose = live.replace(REF, blank);
    // Search with the tags taken out, so one put in the middle of the words
    // we look for doesn't read as a changed sentence.
    let bare = '';
    let cursor = 0;
    const at = [];
    for (const { start, end } of tagsIn(prose)) {
        if (start < cursor) continue;
        bare += prose.slice(cursor, start);
        at.push(bare.length);
        cursor = end;
    }
    bare += prose.slice(cursor);
    const from = bare.indexOf(card.findText);
    if (from < 0) return { found: false, tags: 0, inside, plain };
    const rest = bare.slice(from).search(/\n(?=\s*\n|[*#:;=|!{])/);
    const to = rest < 0 ? bare.length : from + rest;
    return { found: true, tags: at.filter(p => p > from && p <= to).length, inside, plain };
}

// The source's own address without its archive or scheme, as it would stand in
// a citation template's |url= whether or not the card links to a saved copy.
function plainSourceUrl(card) {
    return String(card.sourceUrl ?? '')
        .replace(/^https?:\/\/web\.archive\.org\/web\/[^/]+\//i, '')
        .replace(/^https?:\/\//i, '').replace(/#.*$/, '').replace(/\/$/, '');
}

/**
 * For someone who set out to tag the source at `since` (an ISO time): what
 * happened to the sentence? A tag leaves the sentence as it was, so this looks
 * for a new one near it, and compares with the article as it stood at `since`
 * because an older tag may have been there already.
 *
 * Returns { changed, how, problem, revisionId, timestamp }:
 *   changed  the flagged words are gone, as in checkSentence()
 *   how      'tag', a new tag after the sentence; 'source', the cited source
 *            is gone from the article (the app says swapping it beats
 *            tagging, so it has to notice); null, neither
 *   problem  why there is no new tag, when it can tell: 'plain' or 'inside'
 *            (see readTags()), or 'already', the sentence had one before
 */
export async function checkTag(card, { since, fetchImpl = fetch } = {}) {
    const article = await readArticle(card, { fetchImpl });
    if (!article) return { changed: true, how: null, problem: null, revisionId: null, timestamp: null };
    const result = { changed: false, how: null, problem: null, revisionId: article.revisionId, timestamp: article.timestamp };
    const now = readTags(article.text, card);
    if (!now.found) return { ...result, changed: true };
    const url = plainSourceUrl(card);
    const cites = text => Boolean(url) && text.includes(url);
    if (!now.tags && !now.inside && !now.plain && (!url || cites(article.text))) return result;
    // Something to compare. Nobody has edited since: the article is its own "before".
    const before = Date.parse(article.timestamp) <= Date.parse(since) ? article : await readArticle(card, { at: since, fetchImpl });
    const then = before ? readTags(before.text, card) : { tags: 0, inside: 0, plain: 0 };
    if (now.tags > then.tags) return { ...result, how: 'tag' };
    if (before && cites(before.text) && !cites(article.text)) return { ...result, how: 'source' };
    if (now.plain > then.plain) return { ...result, problem: 'plain' };
    if (now.inside > then.inside) return { ...result, problem: 'inside' };
    return { ...result, problem: now.tags ? 'already' : null };
}

/**
 * Which of these revisions were reverted. MediaWiki tags a reverted edit
 * `mw-reverted` (undo, rollback, or a manual revert to an earlier text).
 */
export async function revertedRevisions(host, revisionIds, { fetchImpl = fetch } = {}) {
    const reverted = new Set();
    for (let i = 0; i < revisionIds.length; i += 50) {
        const batch = revisionIds.slice(i, i + 50);
        const params = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', prop: 'revisions', rvprop: 'ids|tags', revids: batch.join('|') });
        const response = await fetchImpl(`https://${host}/w/api.php?${params}`, { headers: { 'User-Agent': USER_AGENT } });
        if (!response.ok) throw new Error(`Wikipedia API returned HTTP ${response.status}`);
        const data = await response.json();
        for (const page of data?.query?.pages || []) {
            for (const rev of page.revisions || []) {
                if ((rev.tags || []).includes('mw-reverted')) reverted.add(rev.revid);
            }
        }
    }
    return reverted;
}
