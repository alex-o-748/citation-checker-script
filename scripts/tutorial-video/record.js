const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const api = require('./apicache');
const CAPTURE = process.env.CAPTURE === '1';      // live take: fill the caches, no frames
const TITLE = 'The_Kelpies';
const FRAMES = path.join(__dirname, 'frames');
const OVERLAY = fs.readFileSync(path.join(__dirname, 'overlay.js'), 'utf8');
const MAIN = fs.readFileSync(path.join(__dirname, '..', '..', 'main.js'), 'utf8');
async function inject(page) {
  await page.waitForFunction(() => window.mw && mw.loader && mw.loader.getState('mediawiki.util'));
  await page.addScriptTag({ content: MAIN });
  await page.waitForSelector('#t-verifier');
}
const sleep = ms => new Promise(r => setTimeout(r, CAPTURE ? Math.min(ms, 300) : ms));

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'https://en.wikipedia.org' });
  await require('./wikicache').attach(ctx);
  await api.attach(ctx);
  await ctx.route(/\/(beacon|ins-[^/]+\/v2)\/|intake-|event(gate)?\.wikimedia/, r => r.fulfill({ status: 204, body: '' }));
  await ctx.addInitScript(() => {
    if (location.hostname !== 'en.wikipedia.org') return;
    if (!sessionStorage.getItem('demo-init')) {
      sessionStorage.setItem('demo-init', '1');
      localStorage.clear();
      localStorage.setItem('verifier_first_run_done', 'true');
    }
  });
  await ctx.addInitScript(OVERLAY);
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
  page.on('dialog', d => d.accept());

  // --- frame capture ---
  fs.rmSync(FRAMES, { recursive: true, force: true }); fs.mkdirSync(FRAMES);
  const frames = []; let recording = false; let cdp;
  async function startRec() {
    if (CAPTURE) return;
    cdp = await ctx.newCDPSession(page);
    cdp.on('Page.screencastFrame', async f => {
      if (recording) {
        const name = String(frames.length).padStart(5, '0') + '.jpg';
        fs.writeFileSync(path.join(FRAMES, name), Buffer.from(f.data, 'base64'));
        frames.push({ name, t: f.metadata.timestamp });
      }
      try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch {}
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
    recording = true;
  }
  const marks = [];
  const mark = label => marks.push({ label, t: Date.now() / 1000 });

  // --- helpers ---
  let pos = { x: 640, y: 360 };
  async function moveTo(target, { dx = 0, dy = 0, steps = 28 } = {}) {
    const loc = typeof target === 'string' ? page.locator(target).first() : target;
    await loc.scrollIntoViewIfNeeded().catch(() => {});
    const box = await loc.boundingBox();
    if (!box) throw new Error('no box for ' + target);
    const x = box.x + Math.min(box.width / 2, 60) + dx, y = box.y + box.height / 2 + dy;
    await page.mouse.move(x, y, { steps: CAPTURE ? 2 : steps });
    pos = { x, y };
    await page.evaluate(p => { window.__demoPos = p; }, pos);
  }
  async function click(target, opts = {}) {
    await moveTo(target, opts);
    await sleep(opts.pause ?? 350);
    await page.mouse.down(); await page.mouse.up();
  }
  const caption = (html, width) => page.evaluate(([h, w]) => window.__demo.caption(h, w), [html, width]);
  const card = html => page.evaluate(h => window.__demo.card(h), html);
  const scrollSidebar = (y) => page.evaluate(y => {
    const el = document.getElementById('verifier-sidebar-content');
    el.scrollTo({ top: y, behavior: 'smooth' });
  }, y);
  const scrollSidebarTo = (sel, block = 'start') => page.evaluate(([s, b]) => document.querySelector(s)?.scrollIntoView({ behavior: 'smooth', block: b }), [sel, block]);

  // --- pre-roll (trimmed) ---
  await page.goto('https://en.wikipedia.org/wiki/' + TITLE);
  await inject(page);
  await page.evaluate(() => {
    document.querySelector('#vector-appearance .vector-pinnable-header-unpin-button')?.click();
    try { mw.user.clientPrefs.set('vector-feature-appearance-pinned', '0'); } catch (e) {}
    window.scrollTo(0, 0);
  });
  await page.evaluate(() => window.__demo.cursor(false));
  await card(`{logo}<h1>Source Verifier: what's new</h1>
    <h2>A short tour of what was added since the first tutorial (October 2026)</h2>
    <div class="demo-list"><span>New report view</span><span>Lead checked against the body</span><span>Severity ranking</span><span>Uncited text check</span><span>Saved reports</span><span>Version numbers</span></div>
    <div class="demo-foot">December 2026 · version 4.0</div>`);
  await page.waitForTimeout(800);

  // --- 1. Title ---
  await startRec(); mark('start');
  await sleep(5500);
  await card(null); await sleep(900);
  await page.evaluate(() => window.__demo.cursor(true));

  // --- 2. Open the sidebar, check one citation ---
  await caption('Open any article and click the <b>Verify</b> tab.');
  await sleep(1200);
  await click('#t-verifier a');
  await sleep(2200);
  await caption('Click a citation number. The words it supports are highlighted in the article.');
  await sleep(1400);
  await click('#mw-content-text sup.reference >> nth=0', { dx: -2 });
  await sleep(2600);
  await page.waitForFunction(() => [...document.querySelectorAll('.oo-ui-buttonElement')].some(b => /Verify Claim/.test(b.textContent) && b.offsetParent && !b.classList.contains('oo-ui-widget-disabled')), null, { timeout: 120000 });
  await caption('Then <b>Verify Claim</b>.');
  await sleep(600);
  await click(page.getByRole('button', { name: 'Verify Claim' }));
  api.delays.fetch = 700; api.delays.llm = 2200;
  await page.waitForFunction(() => (document.getElementById('verifier-verdict')?.textContent || '').trim().length > 0, null, { timeout: 600000 });
  await sleep(900);
  await caption('The verdict comes with the passage from the source it rests on, so you can judge it yourself.');
  await sleep(3500);
  await scrollSidebarTo('#verifier-comments', 'center');
  await sleep(2500);
  await caption('Here the model is wrong: 300 tonnes a head and over 600 for the pair agree. The quote makes a false alarm like this quick to spot. Always read the source before editing.', 800);
  await sleep(6500);

  // --- 3. Settings ---
  await caption('In <b>Settings</b>, the lead check is on by default. Severity ranking and the uncited-text check are opt-in. Let\'s turn them on.', 800);
  await click('.verifier-settings-button a');
  await sleep(1800);
  await page.locator('.oo-ui-fieldLayout:has-text("Rank problems by severity")').evaluate(el => el.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  await sleep(1200);
  await click(page.locator('.oo-ui-fieldLayout:has-text("Rank problems by severity") input[type=checkbox]'));
  await sleep(900);
  await click(page.locator('.oo-ui-fieldLayout:has-text("Check uncited text against general knowledge") input[type=checkbox]'));
  await sleep(1400);
  await scrollSidebarTo('#verifier-version-note', 'center');
  await sleep(700);
  await moveTo('#verifier-version-note');
  await caption('Settings now shows the script\'s <b>version</b>. The first number changes only when verdicts can change. The changelog says how to stay on a version.', 800);
  await sleep(5200);
  await click(page.getByRole('button', { name: 'Done' }));
  await sleep(1200);

  // --- 4. Verify All ---
  await caption('<b>Verify All Citations</b> checks every citation, then the lead, the uncited text and, for each problem found, how serious it is.', 800);
  await sleep(1500);
  await click(page.getByRole('button', { name: 'Verify All Citations' }));
  await page.waitForSelector('.oo-ui-messageDialog-actions', { state: 'visible' });
  await sleep(2200);
  api.delays.fetch = 120; api.delays.llm = 260;
  await click(page.locator('.oo-ui-messageDialog-actions .oo-ui-actionWidget').last());
  mark('run-start');
  await sleep(1200);
  await caption('While a run is going, the browser asks before you leave the page. <small>Sped up: checking the 22 citations of this article took about a quarter of an hour.</small>', 800);
  await moveTo('#verifier-report-phase', { steps: 20 });
  await page.waitForFunction(() => {
    const s = document.getElementById('verifier-report-stop');
    return !s || s.offsetParent === null;
  }, null, { timeout: 3600000, polling: 1000 });
  mark('run-end');
  await sleep(800);

  // --- 5. Report ---
  await caption('The new report has one section per check. Each finding is one line: verdict, reason and severity, with the claim and the model\'s comment underneath.', 800);
  await moveTo('#verifier-report-citations .sv-section-status', { steps: 20 });
  await sleep(6000);
  await caption('The chips filter by verdict. <b>Most serious first</b> puts contradicted key facts at the top.', 800);
  await click(page.locator('#verifier-report-summary button:has-text("Most serious first")'));
  await sleep(3500);
  const firstRow = page.locator('#verifier-report-results .sv-finding .sv-finding-head').first();
  await caption('Open a row for the details: the source quote, the parts that failed, and links to the section and the source. The article scrolls to the claim.', 800);
  await click(firstRow);
  await sleep(5500);
  await scrollSidebar(260); await sleep(3000);
  await scrollSidebar(0); await sleep(900);
  await click(firstRow);
  await sleep(1200);

  // --- 6. Lead vs body ---
  await caption('<b>Lead vs body</b>: following WP:LEADCITE, each lead sentence is checked against the article body, not only against its citations.', 800);
  await click('#verifier-report-lead summary');
  await sleep(2500);
  await click(page.locator('#verifier-report-lead .sv-finding .sv-finding-head').first());
  await sleep(5500);
  await click(page.locator('#verifier-report-lead .sv-finding .sv-finding-head').first());
  await sleep(600);
  await click('#verifier-report-lead summary');
  await sleep(1200);

  // --- 7. Uncited text ---
  await caption('<b>Uncited text</b> (experimental): sentences without a citation are checked against the model\'s general knowledge. It reports only what it doubts; here it found nothing.', 800);
  await click('#verifier-report-uncited summary');
  await sleep(6000);
  await click('#verifier-report-uncited summary');
  await sleep(1000);

  // --- 8. Copy report ---
  await caption('<b>Copy report</b> as wikitext for a talk page, or as plain text.', 800);
  await click('#verifier-report-copy > summary');
  await sleep(2200);
  await click('#verifier-report-copy [data-format="wikitext"]');
  await sleep(2600);

  // --- 9. Saved reports ---
  await caption('Every report is now <b>saved in your browser</b>. Close the tab by accident, and it is still there.', 800);
  await click('#verifier-report-back');
  await sleep(2500);
  await page.reload();
  await inject(page);
  console.log('after reload pinned:', await page.evaluate(() => document.documentElement.className.match(/vector-feature-appearance-pinned-clientpref-\d/)?.[0]));
  await caption('Open the article again: <b>Previous reports</b> lists it, ready to copy.', 800);
  await page.mouse.move(pos.x, pos.y);
  await sleep(1500);
  const sidebarOpen = await page.evaluate(() => { const r = document.getElementById('source-verifier-sidebar')?.getBoundingClientRect(); return !!r && r.width > 50 && r.left < innerWidth - 50; });
  if (!sidebarOpen) { await sleep(800); await click('#t-verifier a'); }
  await page.waitForSelector('#verifier-saved-reports .sv-saved-report', { timeout: 20000 });
  await sleep(1200);
  await scrollSidebarTo('#verifier-saved-reports', 'center');
  await sleep(800);
  await click('#verifier-saved-reports .sv-saved-copy > summary');
  await sleep(4000);
  await page.mouse.down(); await page.mouse.up();
  await page.evaluate(() => document.querySelectorAll('#verifier-saved-reports details[open]').forEach(d => d.open = false));
  await caption(null);
  await sleep(800);

  // --- 10. End card ---
  await page.evaluate(() => window.__demo.cursor(false));
  await card(`{logo}<h1>Try it</h1>
    <h2>Install from <b>User:Alaexis/AI_Source_Verification</b> on English Wikipedia</h2>
    <div class="demo-foot">Questions and feedback: the script's talk page</div>`);
  await sleep(5500);
  mark('end');
  recording = false;
  if (cdp) await cdp.send('Page.stopScreencast').catch(() => {});
  fs.writeFileSync(path.join(__dirname, 'frames.json'), JSON.stringify({ frames, marks }, null, 1));
  console.log('frames', frames.length, 'api', api.stats, 'marks', marks.map(m => m.label + '@' + (m.t - marks[0].t).toFixed(1)).join(' '));
    await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
