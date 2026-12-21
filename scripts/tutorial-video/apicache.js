// Record-and-replay for the script's own services (source proxy, LLM router):
// the first take calls them live and stores the answers; later takes replay
// the same real answers after a short, adjustable delay.
const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
const DIR = path.join(__dirname, 'apicache'); fs.mkdirSync(DIR, { recursive: true });
const delays = { fetch: 400, llm: 900 };
const stats = { hit: 0, miss: 0 };
async function attach(ctx) {
  await ctx.route(/^https:\/\/(publicai-proxy\.alaexis\.workers\.dev|llm-router\.toolforge\.org|source-fetcher\.toolforge\.org)\//, async route => {
    const req = route.request();
    if (/workers\.dev\/(log|feedback)/.test(req.url())) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    const body = req.postData() || '';
    // The verdict prompt carries today's date (core/prompts.js); keyed without
    // it, a take recorded on a later day still replays the same answers.
    const hash = b => crypto.createHash('sha1').update(req.method() + ' ' + req.url() + ' ' + b).digest('hex');
    const f = path.join(DIR, hash(body.replace(/Today's date: \d{4}-\d{2}-\d{2}/g, "Today's date: (any)")));
    const legacy = path.join(DIR, hash(body));
    if (!fs.existsSync(f + '.json') && fs.existsSync(legacy + '.json')) {
      fs.copyFileSync(legacy + '.json', f + '.json'); fs.copyFileSync(legacy + '.bin', f + '.bin');
    }
    const isLlm = /llm-router|chat|completions|\/hf|\/v1\//.test(req.url()) && req.method() === 'POST';
    if (fs.existsSync(f + '.json')) {
      stats.hit++;
      const meta = JSON.parse(fs.readFileSync(f + '.json'));
      await new Promise(r => setTimeout(r, isLlm ? delays.llm : delays.fetch));
      return route.fulfill({ status: meta.status, headers: meta.headers, body: fs.readFileSync(f + '.bin') });
    }
    stats.miss++;
    let res;
    try { res = await route.fetch({ timeout: 300000 }); } catch (e) { console.log('api fail', req.url().slice(0, 120), e.message); return route.abort(); }
    const buf = await res.body();
    const headers = res.headers();
    if (res.status() < 500 && res.status() !== 429) {
      fs.writeFileSync(f + '.bin', buf);
      fs.writeFileSync(f + '.json', JSON.stringify({ status: res.status(), headers, url: req.url() }));
    }
    return route.fulfill({ status: res.status(), headers, body: buf });
  });
}
module.exports = { attach, delays, stats };
