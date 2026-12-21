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
  const SCRIPT_PAGE = 'https://en.wikipedia.org/wiki/User:Alaexis/AI_Source_Verification';
  const unpinAppearance = () => page.evaluate(() => {
    document.querySelector('#vector-appearance .vector-pinnable-header-unpin-button')?.click();
    try { mw.user.clientPrefs.set('vector-feature-appearance-pinned', '0'); } catch (e) {}
    window.scrollTo(0, 0);
  });
  await page.goto(SCRIPT_PAGE);
  await page.waitForFunction(() => window.mw && mw.user && mw.user.clientPrefs);
  await unpinAppearance();
  await page.evaluate(() => window.__demo.cursor(false));
  await card(`{logo}<h1>Source Verifier</h1>
    <h2>Check whether a Wikipedia citation supports the claim it is attached to</h2>
    <div class="demo-list"><span>Installing</span><span>Checking a citation</span><span>Settings</span><span>Verify All Citations</span><span>Reading the report</span><span>Saved reports</span></div>
    <div class="demo-foot">Tutorial · version 4.0 · December 2026</div>`);
  await page.waitForTimeout(800);

  // --- 1. Title ---
  await startRec(); mark('start');
  await sleep(5500);
  await card(null); await sleep(900);
  await page.evaluate(() => window.__demo.cursor(true));

  // --- 2. Installing ---
  await caption('Source Verifier is a Wikipedia user script. Its page is <b>User:Alaexis/AI_Source_Verification</b>.', 800);
  await moveTo('#firstHeading', { steps: 24 });
  await sleep(3800);
  await page.evaluate(() => document.getElementById('Installation')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  await sleep(1200);
  await caption('To install it, use the page\'s Install button (with User:Enterprisey/script-installer), or add this line to your global.js to have it on every language edition.', 800);
  await moveTo('#mw-content-text code', { steps: 30 });
  await sleep(6500);

  // --- 3. Open the sidebar ---
  await caption(null);
  await page.goto('https://en.wikipedia.org/wiki/' + TITLE);
  await inject(page);
  await page.mouse.move(pos.x, pos.y);
  await caption('Open any article and click the <b>Verify</b> tab.', 800);
  await sleep(1400);
  await click('#t-verifier a');
  await sleep(1600);
  await caption('The sidebar opens. The default model, Qwen on Wikimedia\'s Lift Wing, is free and needs no API key.', 800);
  await moveTo('#verifier-status-text', { steps: 24 });
  await sleep(4200);

  // --- 4. A supported citation ---
  const ref = n => page.locator(`#mw-content-text sup.reference:has-text("[${n}]")`).first().locator('a');
  const verifyEnabled = () => page.waitForFunction(() => [...document.querySelectorAll('.oo-ui-buttonElement')].some(b => /Verify Claim/.test(b.textContent) && b.offsetParent && !b.classList.contains('oo-ui-widget-disabled')), null, { timeout: 120000 });
  const verdictShown = () => page.waitForFunction(() => (document.getElementById('verifier-verdict')?.textContent || '').trim().length > 0, null, { timeout: 600000 });
  await caption('Click a citation number. The claim it is attached to is highlighted, and its source is fetched.', 800);
  await ref(14).evaluate(el => el.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  await sleep(1500);
  await click(ref(14), { dx: -2 });
  await verifyEnabled();
  await sleep(2400);
  await caption('Then click <b>Verify Claim</b>.', 800);
  await sleep(500);
  api.delays.fetch = 700; api.delays.llm = 2400;
  await click(page.getByRole('button', { name: 'Verify Claim' }));
  await verdictShown();
  await sleep(900);
  await caption('<b>Supported</b>: the source says the same thing. The passage the verdict rests on is shown, and it is checked word for word against the source.', 800);
  await sleep(2500);
  await scrollSidebarTo('#verifier-quote', 'center');
  await sleep(5000);

  // --- 5. A citation that doesn't hold up ---
  await caption('Now a citation that doesn\'t hold up.', 800);
  await ref(5).evaluate(el => el.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  await sleep(1500);
  await click(ref(5), { dx: -2 });
  await verifyEnabled();
  await sleep(1500);
  await click(page.getByRole('button', { name: 'Verify Claim' }));
  await verdictShown();
  await sleep(900);
  await caption('<b>Not Supported</b>: the cited page tells the story of the Helix park, but never says who named the Kelpies, or that it was in 2005.', 800);
  await sleep(6000);
  await scrollSidebarTo('#verifier-action-container', 'center');
  await sleep(800);
  await caption('Models also flag good citations, so a verdict is a reason to read the source, not a conclusion. <b>Was this right?</b> lets you rate it.', 800);
  await moveTo(page.locator('#verifier-results').getByText('Was this right?'), { steps: 24 });
  await sleep(5500);

  // --- 6. Settings ---
  await caption('In <b>Settings</b> you choose the model. Lift Wing is free; Claude, Gemini and ChatGPT use your own API key.', 800);
  await click('.verifier-settings-button a');
  await sleep(1600);
  await click(page.locator('#verifier-settings-view .oo-ui-dropdownWidget').first());
  await sleep(3500);
  await page.keyboard.press('Escape');
  await sleep(600);
  await caption('<b>Claim scope</b> sets what counts as the claim: all the text back to the previous citation, or only the last sentence.', 800);
  await moveTo(page.locator('#verifier-settings-view .oo-ui-dropdownWidget').nth(1), { steps: 24 });
  await sleep(4500);
  await caption('Extra checks for Verify All: the lead against the article body is on by default. Ranking problems by severity and checking uncited text are opt-in.', 800);
  await page.locator('.oo-ui-fieldLayout:has-text("Rank problems by severity")').evaluate(el => el.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  await sleep(1400);
  await click(page.locator('.oo-ui-fieldLayout:has-text("Rank problems by severity") input[type=checkbox]'));
  await sleep(900);
  await click(page.locator('.oo-ui-fieldLayout:has-text("Check uncited text against general knowledge") input[type=checkbox]'));
  await sleep(1600);
  await scrollSidebarTo('#verifier-version-note', 'center');
  await sleep(700);
  await moveTo('#verifier-version-note');
  await caption('Your <b>version</b> is at the bottom. The first number changes only when verdicts can change; the changelog explains how to stay on a version.', 800);
  await sleep(5200);
  await click(page.getByRole('button', { name: 'Done' }));
  await sleep(1200);

  // --- 7. Verify All ---
  await caption('<b>Verify All Citations</b> checks every citation, then the lead, the uncited text and, for each problem found, how serious it is.', 800);
  await sleep(1500);
  await click(page.getByRole('button', { name: 'Verify All Citations' }));
  await page.waitForSelector('.oo-ui-messageDialog-actions', { state: 'visible' });
  await sleep(2200);
  api.delays.fetch = 120; api.delays.llm = 260;
  await click(page.locator('.oo-ui-messageDialog-actions .oo-ui-actionWidget').last());
  mark('run-start');
  await sleep(1200);
  await caption('While it runs, the browser asks before you leave the page. <small>Sped up: checking the 22 citations of this article took about a quarter of an hour.</small>', 800);
  await moveTo('#verifier-report-phase', { steps: 20 });
  await page.waitForFunction(() => {
    const s = document.getElementById('verifier-report-stop');
    return !s || s.offsetParent === null;
  }, null, { timeout: 3600000, polling: 1000 });
  mark('run-end');
  await sleep(800);

  // --- 8. The report ---
  await caption('The report has one section per check. Each finding is one line: verdict, reason and severity, with the claim and the model\'s comment underneath.', 800);
  await moveTo('#verifier-report-citations .sv-section-status', { steps: 20 });
  await sleep(6000);
  await caption('The chips filter by verdict. <b>Most serious first</b> puts contradicted key facts at the top.', 800);
  await click(page.locator('#verifier-report-summary button:has-text("Most serious first")'));
  await sleep(3500);
  const row5 = page.locator('#verifier-report-results .sv-finding:has(> .sv-finding-head:has-text("[5]")) > .sv-finding-head').first();
  await caption('Open a row for the details: the parts of the claim that failed, and links to edit the section or open the source. The article scrolls to the claim.', 800);
  await click(row5);
  await sleep(6000);
  await click(row5);
  await sleep(1200);

  // --- 9. Lead vs body ---
  await caption('<b>Lead vs body</b>: under WP:LEADCITE a lead sentence needs no citation if the body covers it, so each one is checked against the body.', 800);
  await page.evaluate(() => document.getElementById('verifier-sidebar-content').scrollTo({ top: 0, behavior: 'smooth' }));
  await sleep(600);
  await click('#verifier-report-lead summary');
  await sleep(2500);
  const leadRow = page.locator('#verifier-report-lead .sv-finding:has-text("Grangemouth side") .sv-finding-head').first();
  await caption('Here the body never says the Kelpies stand on the Grangemouth side, so the lead sentence is flagged.', 800);
  await click(leadRow);
  await sleep(5500);
  await click(leadRow);
  await sleep(600);
  await click('#verifier-report-lead summary');
  await sleep(1200);

  // --- 10. Uncited text ---
  await caption('<b>Uncited text</b> (experimental): sentences without a citation are checked against the model\'s general knowledge. It reports only what it doubts; here it found nothing.', 800);
  await click('#verifier-report-uncited summary');
  await sleep(6000);
  await click('#verifier-report-uncited summary');
  await sleep(1000);

  // --- 11. Copy report ---
  await caption('<b>Copy report</b> as wikitext for a talk page, or as plain text.', 800);
  await click('#verifier-report-copy > summary');
  await sleep(2200);
  await click('#verifier-report-copy [data-format="wikitext"]');
  await sleep(2600);

  // --- 12. Saved reports ---
  await caption('Reports are <b>saved in your browser</b>, so closing the tab doesn\'t lose one.', 800);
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

  // --- 13. End card ---
  await page.evaluate(() => window.__demo.cursor(false));
  await card(`{logo}<h1>Source Verifier</h1>
    <h2>Install it from <b>User:Alaexis/AI_Source_Verification</b> on English Wikipedia</h2>
    <div class="demo-foot">Questions and feedback: the script's talk page</div>`);
  await sleep(5500);
  mark('end');
  recording = false;
  if (cdp) await cdp.send('Page.stopScreencast').catch(() => {});
  fs.writeFileSync(path.join(__dirname, 'frames.json'), JSON.stringify({ frames, marks }, null, 1));
  console.log('frames', frames.length, 'api', api.stats, 'marks', marks.map(m => m.label + '@' + (m.t - marks[0].t).toFixed(1)).join(' '));
    await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
