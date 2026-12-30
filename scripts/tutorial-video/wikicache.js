// Serve Wikipedia/Wikimedia requests from a disk cache, filling it with
// honest, identified requests (Wikimedia UA policy), so repeated takes of the
// recording send nothing more to Wikipedia.
const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
const UA = 'SourceVerifierTutorialRecorder/1.0 (screencast of the AI Source Verification user script)';
const DIR = path.join(__dirname, 'cache'); fs.mkdirSync(DIR, { recursive: true });
let last = 0;
async function polite() { const wait = last + 250 - Date.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait)); last = Date.now(); }
async function attach(ctx) {
  await ctx.route(/^https:\/\/[^/]*(wikipedia|wikimedia|mediawiki|wikidata)\.org\//, async route => {
    const req = route.request();
    const body = req.postData() || '';
    const key = crypto.createHash('sha1').update(req.method() + ' ' + req.url() + ' ' + body).digest('hex');
    const f = path.join(DIR, key);
    if (fs.existsSync(f + '.json')) {
      const meta = JSON.parse(fs.readFileSync(f + '.json'));
      return route.fulfill({ status: meta.status, headers: meta.headers, body: fs.readFileSync(f + '.bin') });
    }
    await polite();
    const headers = { 'user-agent': UA };
    const h = req.headers(); for (const k of ['content-type', 'referer']) if (h[k]) headers[k] = h[k];
    let res;
    try { res = await fetch(req.url(), { method: req.method(), headers, body: req.method() === 'GET' ? undefined : body, redirect: 'follow' }); }
    catch (e) { return route.abort(); }
    const buf = Buffer.from(await res.arrayBuffer());
    const keep = {}; for (const k of ['content-type', 'cache-control', 'location']) { const v = res.headers.get(k); if (v) keep[k] = v; }
    keep['access-control-allow-origin'] = '*';
    if (res.status === 200) { fs.writeFileSync(f + '.bin', buf); fs.writeFileSync(f + '.json', JSON.stringify({ status: res.status, headers: keep, url: req.url() })); }
    else console.log('wiki', res.status, req.url().slice(0, 140));
    return route.fulfill({ status: res.status, headers: keep, body: buf });
  });
}
module.exports = { attach };
