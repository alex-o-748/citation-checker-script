// Share cards for fixes already made, in Fact Hunt's own look: the app's
// tokens, panels, flag and evidence marks (fact-hunt/public/app.css), drawn by
// Chromium so text wraps on real font metrics.
//
// node render.cjs <cards.json> <outDir> [slug ...]

const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const [, , cardsFile, outDir, ...only] = process.argv;
const cards = JSON.parse(fs.readFileSync(cardsFile, 'utf8')).filter(c => !only.length || only.includes(c.slug));
const here = __dirname;

const font = w => fs.readFileSync(path.join(here, `source-serif-4-latin-${w}-normal.woff2`)).toString('base64');
const FONTS = [400, 600, 700].map(w =>
    `@font-face { font-family: 'Source Serif 4'; font-style: normal; font-weight: ${w}; src: url(data:font/woff2;base64,${font(w)}) format('woff2'); }`).join('\n');

const FORMATS = {
    landscape: { w: 1200, h: 675, pad: '46px 64px 40px', min: 0.6, max: 1.12 },
    portrait: { w: 1080, h: 1350, pad: '76px 72px 64px', min: 0.8, max: 1.55 },
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const list = v => (v == null ? [] : Array.isArray(v) ? v : [v]);
// A marked phrase longer than this may wrap; shorter ones stay on one line.
const LONG = 26;
const marks = (subs, cls, tag = 'span') => list(subs).map(sub => ({
    sub,
    open: `<${tag} class="${cls}${sub.length > LONG ? ' long' : ''}">`,
    close: `</${tag}>`,
}));

/** Text with italic titles and any number of marked spans, escaped. */
function markup(text, { italic = [], marks = [] } = {}) {
    const ranges = [];
    for (const mark of marks) {
        const at = text.indexOf(mark.sub);
        if (at < 0) throw new Error(`"${mark.sub}" not found in "${text}"`);
        if (ranges.some(r => at < r.end && at + mark.sub.length > r.start)) throw new Error(`"${mark.sub}" overlaps another mark`);
        ranges.push({ start: at, end: at + mark.sub.length, open: mark.open, close: mark.close });
    }
    for (const sub of italic) {
        let from = 0;
        for (;;) {
            const at = text.indexOf(sub, from);
            if (at < 0) break;
            const end = at + sub.length;
            if (!ranges.some(r => at < r.end && end > r.start)) ranges.push({ start: at, end, open: '<i>', close: '</i>' });
            from = end;
        }
    }
    ranges.sort((a, b) => a.start - b.start);
    let out = '';
    let cursor = 0;
    for (const r of ranges) {
        out += esc(text.slice(cursor, r.start)) + r.open + esc(text.slice(r.start, r.end)) + r.close;
        cursor = r.end;
    }
    return out + esc(text.slice(cursor));
}

const roundReaders = n => {
    if (n < 1000) return String(n);
    const digits = Math.floor(Math.log10(n)) + 1;
    const unit = 10 ** Math.max(0, digits - 2);
    return new Intl.NumberFormat('en').format(Math.round(n / unit) * unit);
};

const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l4.8 4.8L19.5 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function cardHtml(c, kind, fmt) {
    const f = FORMATS[fmt];
    const answer = kind === 'answer';
    const said = markup(c.said, { italic: c.saidItalic, marks: answer ? marks(c.flag, 'flag') : [] });
    const quote = markup(c.quote, { italic: c.quoteItalic, marks: answer ? marks(c.evidence, 'evidence', 'mark') : [] });
    const now = markup(c.now, { italic: c.nowItalic, marks: marks(c.nowBold, 'bold', 'strong') });
    const bar = answer
        ? `<header class="bar"><span class="wordmark">fact hunt</span><span class="pill">${CHECK}Fixed</span></header>`
        : `<header class="bar"><span class="wordmark">fact hunt</span></header>`;
    const question = answer ? '' : `<p class="kicker">${esc(c.kicker || 'This Wikipedia sentence disagreed with its own source.')}</p>
           <h1>${esc(c.ask || 'Can you spot where?')}</h1>`;
    const now_ = answer ? `<section class="now"><p class="label">${CHECK}Now it says</p><p class="now-text">${now}</p></section>` : '';
    const footer = answer
        ? `<footer class="footer"><span class="note">About ${roundReaders(c.readers)} people read this article each month. Now it matches its source.</span></footer>`
        : `<footer class="footer"><span class="note">Already fixed on Wikipedia.</span>${fmt === 'portrait' ? '<span class="go">Answer →</span>' : ''}</footer>`;
    return `<div class="card ${kind} ${fmt}" style="--s: 1">
  ${bar}
  <div class="spacer"></div>
  <div class="block">
  ${question}
  <section class="panel wiki">
    <div class="panel-head"><span class="label">Wikipedia said</span><span class="quiet">${esc(c.article)}</span></div>
    <p class="sentence">${said}</p>
  </section>
  <section class="panel source">
    <div class="panel-head"><span class="label">Its source says</span><span class="quiet">${esc(c.source)}</span></div>
    <p class="quote">“${quote}”</p>
  </section>
  ${now_}
  </div>
  <div class="spacer"></div>
  ${footer}
</div>`;
}

function pageHtml(cardsMarkup, fmt) {
    const f = FORMATS[fmt];
    return `<!doctype html><html><head><meta charset="utf-8"><style>
${FONTS}
@page { size: ${f.w}px ${f.h}px; margin: 0; }
.card + .card { break-before: page; }
:root {
    --bg: #FFFFFF; --ink: #15171C; --muted: #5C6370; --line: #E3E5E9; --surface: #F4F5F7;
    --error: #C2321F; --highlight: #FFE680; --highlight-ink: #15171C;
    --serif: 'Source Serif 4', Charter, Georgia, serif;
    --sans: Inter, 'DejaVu Sans', sans-serif;
}
* { box-sizing: border-box; }
html, body { margin: 0; background: var(--bg); }
.card {
    width: ${f.w}px; height: ${f.h}px; padding: ${f.pad}; overflow: hidden;
    display: flex; flex-direction: column; background: var(--bg); color: var(--ink);
    font-family: var(--sans); -webkit-font-smoothing: antialiased;
}
.bar { display: flex; align-items: center; justify-content: space-between; min-height: calc(var(--s) * 56px); }
.wordmark {
    font-size: calc(var(--s) * 30px); font-weight: 600; letter-spacing: -0.01em;
    text-decoration-line: underline; text-decoration-style: wavy; text-decoration-color: var(--error);
    text-decoration-thickness: calc(var(--s) * 2.4px); text-underline-offset: 0.32em; text-decoration-skip-ink: none;
}
.pill {
    display: inline-flex; align-items: center; gap: calc(var(--s) * 8px);
    padding: calc(var(--s) * 7px) calc(var(--s) * 22px) calc(var(--s) * 7px) calc(var(--s) * 14px);
    border: calc(var(--s) * 2.5px) solid var(--ink); border-radius: 999px;
    font-size: calc(var(--s) * 24px); font-weight: 600;
}
.pill svg { width: calc(var(--s) * 28px); height: calc(var(--s) * 28px); }
.kicker { margin: calc(var(--s) * 22px) 0 0; font-size: calc(var(--s) * 24px); font-weight: 500; color: var(--muted); line-height: 1.3; text-wrap: balance; }
h1 { margin: calc(var(--s) * 4px) 0 0; font-size: calc(var(--s) * 52px); font-weight: 700; letter-spacing: -0.02em; line-height: 1.1; }
.panel { margin-top: calc(var(--s) * 22px); padding: calc(var(--s) * 20px) calc(var(--s) * 28px) calc(var(--s) * 24px); border-radius: calc(var(--s) * 22px); }
.panel.wiki { background: var(--surface); }
.panel.source { border: calc(var(--s) * 2px) solid var(--line); margin-top: calc(var(--s) * 16px); }
.panel-head { display: flex; align-items: baseline; justify-content: space-between; gap: 24px; margin-bottom: calc(var(--s) * 8px); }
.label { margin: 0; font-size: calc(var(--s) * 20px); font-weight: 600; color: var(--muted); white-space: nowrap; }
.quiet { font-size: calc(var(--s) * 20px); color: var(--muted); text-align: end; }
.sentence { margin: 0; font-family: var(--serif); font-size: calc(var(--s) * 36px); line-height: 1.42; text-wrap: pretty; }
.quote { margin: 0; font-family: var(--serif); font-size: calc(var(--s) * 30px); line-height: 1.45; text-wrap: pretty; }
.flag {
    color: var(--error); font-weight: 600;
    text-decoration-line: underline; text-decoration-style: wavy; text-decoration-color: var(--error);
    text-decoration-thickness: calc(var(--s) * 2.6px); text-underline-offset: 0.2em; text-decoration-skip-ink: none;
    white-space: nowrap;
}
.evidence {
    background: var(--highlight); color: var(--highlight-ink); font-weight: 600;
    border-radius: 0.14em; padding: 0 0.12em; white-space: nowrap;
    -webkit-box-decoration-break: clone; box-decoration-break: clone;
}
.flag.long, .evidence.long, .now-text strong.long { white-space: normal; }
.now { margin-top: calc(var(--s) * 20px); padding: 0 calc(var(--s) * 4px); }
.now .label { display: flex; align-items: center; gap: calc(var(--s) * 6px); color: var(--ink); }
.now .label svg { width: calc(var(--s) * 24px); height: calc(var(--s) * 24px); }
.now-text { margin: calc(var(--s) * 6px) 0 0; font-family: var(--serif); font-size: calc(var(--s) * 30px); line-height: 1.42; text-wrap: pretty; }
.now-text strong { font-weight: 700; white-space: nowrap; }
.spacer { flex: 1 1 auto; min-height: calc(var(--s) * 18px); }
.spacer:first-of-type { min-height: calc(var(--s) * 10px); }
.footer { display: flex; align-items: baseline; justify-content: space-between; gap: 24px; font-size: calc(var(--s) * 20px); color: var(--muted); line-height: 1.4; }
.footer .note { text-wrap: balance; }
.footer .go { color: var(--ink); font-weight: 600; white-space: nowrap; }
.block { display: flex; flex-direction: column; }
.block > :first-child { margin-top: 0; }
</style></head><body>
${cardsMarkup}
</body></html>`;
}

// The largest text size at which everything fits, per card.
async function fitAll(page, { min, max }) {
    return page.evaluate(({ min, max }) => [...document.querySelectorAll('.card')].map(card => {
        const set = v => card.style.setProperty('--s', String(v));
        let lo = min, hi = max, best = min;
        for (let i = 0; i < 16; i++) {
            const mid = (lo + hi) / 2;
            set(mid);
            if (card.scrollHeight <= card.clientHeight + 0.5 && card.scrollWidth <= card.clientWidth + 0.5) { best = mid; lo = mid; } else { hi = mid; }
        }
        set(best);
        return { s: best, overflowY: card.scrollHeight - card.clientHeight, overflowX: card.scrollWidth - card.clientWidth };
    }), { min, max });
}

(async () => {
    fs.mkdirSync(outDir, { recursive: true });
    const browser = await chromium.launch();
    const report = [];
    const name = (c, kind, fmt) => `${String(c.n).padStart(2, '0')}-${c.slug}-${kind}-${fmt}`;
    // PNGs: one card per page.
    for (const [fmt, f] of Object.entries(FORMATS)) {
        const page = await browser.newPage({ viewport: { width: f.w, height: f.h }, deviceScaleFactor: 2 });
        for (const c of cards) {
            for (const kind of ['puzzle', 'answer']) {
                await page.setContent(pageHtml(cardHtml(c, kind, fmt), fmt), { waitUntil: 'load' });
                await page.evaluate(() => document.fonts.ready);
                const [fit] = await fitAll(page, f);
                const file = path.join(outDir, `${name(c, kind, fmt)}.png`);
                await page.locator('.card').screenshot({ path: file });
                report.push(`${path.basename(file)}  scale ${fit.s.toFixed(2)}  overflow ${fit.overflowY}/${fit.overflowX}`);
            }
        }
        await page.close();
    }
    // PDFs: the portrait puzzle, then its answer, for a two-page carousel.
    {
        const f = FORMATS.portrait;
        const page = await browser.newPage({ viewport: { width: f.w, height: f.h } });
        for (const c of cards) {
            await page.setContent(pageHtml(cardHtml(c, 'puzzle', 'portrait') + cardHtml(c, 'answer', 'portrait'), 'portrait'), { waitUntil: 'load' });
            await page.evaluate(() => document.fonts.ready);
            await fitAll(page, f);
            const file = path.join(outDir, `${String(c.n).padStart(2, '0')}-${c.slug}-carousel.pdf`);
            await page.pdf({ path: file, width: `${f.w}px`, height: `${f.h}px`, printBackground: true, pageRanges: '1-2' });
            report.push(path.basename(file));
        }
        await page.close();
    }
    // Contact sheet: every landscape pair, small.
    {
        const rows = cards.map(c => {
            const img = kind => `data:image/png;base64,${fs.readFileSync(path.join(outDir, `${name(c, kind, 'landscape')}.png`)).toString('base64')}`;
            return `<div class="row"><p>${c.n}. ${esc(c.article)}${c.type ? ` <span class="type">· ${esc(c.type)}</span>` : ''}</p><div class="pair"><img src="${img('puzzle')}"><img src="${img('answer')}"></div></div>`;
        }).join('\n');
        const page = await browser.newPage({ viewport: { width: 1260, height: 800 }, deviceScaleFactor: 1 });
        await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
body { margin: 0; padding: 28px 30px 10px; background: #E9EBEE; font: 600 18px Inter, sans-serif; color: #15171C; }
.row { margin-bottom: 22px; } .row p { margin: 0 0 8px; } .row .type { font-weight: 400; color: #5C6370; }
.pair { display: flex; gap: 20px; } .pair img { width: 590px; height: auto; border-radius: 10px; box-shadow: 0 1px 3px rgba(0,0,0,.18); }
</style></head><body>${rows}</body></html>`, { waitUntil: 'load' });
        await page.screenshot({ path: path.join(outDir, '00-contact-sheet.png'), fullPage: true });
        report.push('00-contact-sheet.png');
        await page.close();
    }
    await browser.close();
    console.log(report.join('\n'));
})().catch(e => { console.error(e); process.exit(1); });
