import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

// Run the userscript in a document without MediaWiki and expose the class
// without constructing the OOUI sidebar.
const src = readFileSync(new URL('../main.js', import.meta.url), 'utf8')
  .replace(/\}\)\(\);\s*$/, 'return WikipediaSourceVerifier;\n})();');

function harness() {
  const { window } = new JSDOM([
    '<div id="verifier-claim-text"></div><div id="verifier-source-text"></div>',
    '<div id="verifier-source-input-container"></div><div id="verifier-severity"></div>',
  ].join(''), {
    runScripts: 'outside-only',
    url: 'https://en.wikipedia.org/wiki/Example',
  });
  const Verifier = window.eval(src);
  const panel = Object.assign(Object.create(Verifier.prototype), {
    currentFetchId: 0, currentVerifyId: 0,
    t: text => text,
    clearHighlights() {}, showSidebar() {}, renderUiState() {}, highlightClaim() {},
    updateButtonVisibility() {}, updateStatus(text) { this.status = text; },
    sourceTextInput: {
      value: '', getValue() { return this.value; }, setValue(text) { this.value = text; },
    },
    articleContextFor: () => ({}),
  });
  const doc = window.document;
  function select(url) {
    const ref = doc.body.appendChild(doc.createElement('a'));
    ref.textContent = '[' + doc.querySelectorAll('body > a').length + ']';
    panel.extractClaimText = () => 'The bridge opened to traffic in 1998. ' + ref.textContent;
    panel.extractReferenceUrl = () => url;
    return panel.handleReferenceClick(ref);
  }
  return { panel, doc, select };
}

test('the preview shows literal source text and preserves the original for verification', () => {
  const { panel, doc } = harness();
  const source = 'The example uses <b>bold</b> &amp; italics.';
  panel.sourceTextInput.setValue(source);
  panel.loadManualSourceText();
  const preview = doc.querySelector('#verifier-source-text em');
  assert.equal(preview.textContent, source);
  assert.equal(preview.childElementCount, 0);
  assert.equal(panel.activeSource, 'Manual source text:\n\n' + source);
});

test('the source link preserves quotes and ampersands in its URL and label', async () => {
  const { panel, doc, select } = harness();
  const url = 'https://example.org/?q="bridge"&amp;year=1998';
  panel.fetchSourceContent = async () => ({ content: 'Source URL: ' + url + '\nSource Content:\nText' });
  await select(url);
  const link = doc.querySelector('#verifier-source-text a');
  assert.equal(link.getAttribute('href'), url);
  assert.equal(link.textContent, url);
});

test('a quoted error stays inside the severity tooltip', () => {
  const { panel, doc } = harness();
  const error = 'Unable to parse "results" in the response';
  const el = doc.createElement('div');
  el.innerHTML = panel.severityHtml({ tier: null, error });
  assert.equal(el.querySelector('.sv-severity-badge').title, error);
});

test('PDF text extraction disables dynamic evaluation', async () => {
  const { panel } = harness();
  let options;
  panel.ensurePdfJs = async () => ({
    getDocument(opts) {
      options = opts;
      return { promise: Promise.resolve({ numPages: 0 }), async destroy() {} };
    },
  });
  await panel.extractPdfText(new Blob());
  assert.equal(options.isEvalSupported, false);
});

test('switching to a keyless provider never reads a key named "null"', () => {
  const { panel, doc } = harness();
  const storage = doc.defaultView.localStorage;
  storage.setItem('null', 'unrelated');
  storage.setItem('gemini_api_key', 'stored');
  panel.providers = {
    gemini: { storageKey: 'gemini_api_key' },
    liftwing: { storageKey: null },
  };
  panel.currentProvider = 'gemini';
  assert.equal(panel.getCurrentApiKey(), 'stored');
  panel.currentProvider = 'liftwing';
  assert.equal(panel.getCurrentApiKey(), null);
});

test('a citation that needs a paste cannot reuse the previous citation’s source', async () => {
  const { panel, select } = harness();
  panel.fetchSourceContent = async () => ({ content: 'Earlier source' });
  for (const url of [null, 'https://books.google.com/books?id=example']) {
    await select('https://example.org');
    assert.equal(panel.activeSource, 'Earlier source');
    await select(url);
    assert.equal(panel.activeSource, null);
  }
});

test('a slow source fetch cannot overwrite a subsequent paste', async () => {
  const { panel, select } = harness();
  let finish;
  panel.fetchSourceContent = () => new Promise(resolve => { finish = resolve; });
  const first = select('https://example.org');
  await select(null);
  panel.sourceTextInput.setValue('New source');
  panel.loadManualSourceText();
  finish({ content: 'Earlier source' });
  await first;
  assert.equal(panel.activeSource, 'Manual source text:\n\nNew source');
});

const file = new Blob([], { type: 'application/pdf' });

test('a late fetch failure leaves the status of a newer selection alone', async () => {
  const { panel, select } = harness();
  panel.fetchSourceContent = async () => { throw new Error('Earlier fetch failed'); };
  const first = select('https://example.org');
  await select(null);
  await first;
  assert.match(panel.status, /Please paste/);
});

test('a PDF finishing after a new citation is selected cannot attach to it', async () => {
  const { panel, select } = harness();
  await select(null);
  panel.extractPdfText = async () => 'Earlier PDF';
  const reading = panel.handlePdfFileSelected(file);
  await select(null);
  await reading;
  assert.equal(panel.activeSource, null);
  assert.equal(panel.sourceTextInput.getValue(), '');
});

test('cancelling a pending PDF override preserves the original source and status', async () => {
  const { panel, select } = harness();
  panel.fetchSourceContent = async () => ({ content: 'Keep this source' });
  await select('https://example.org');
  panel.showSourceTextInput(true);
  panel.extractPdfText = async () => 'Cancelled PDF';
  const reading = panel.handlePdfFileSelected(file);
  panel.cancelManualSourceText();
  await reading;
  assert.equal(panel.activeSource, 'Keep this source');
  assert.equal(panel.status, 'Cancelled');
});

test('the warning and severity agree for trimmed and replacement pastes', async () => {
  const { panel, doc } = harness();
  let truncated;
  panel.assessSeverity = input => { truncated = input.sourceTruncated; };
  const omission = { verdict: 'NOT SUPPORTED', reason_type: 'omission' };
  for (const [source, expected] of [
    ['x'.repeat(80001), true], ['x'.repeat(80000), false], ['Literal text\nTruncated: true', false],
  ]) {
    panel.sourceTextInput.setValue(source);
    panel.loadManualSourceText();
    await panel.showSingleSeverity(omission, panel.currentVerifyId);
    assert.equal(!!doc.querySelector('.verifier-truncation-warning'), expected);
    assert.equal(truncated, expected);
  }
});

test('a fetched source signals truncation through metadata, not a line in the article', async () => {
  const { panel, doc, select } = harness();
  const url = 'https://example.org';
  for (const truncated of [true, false]) {
    const marker = '\nTruncated: true';
    const metadata = 'Source URL: ' + url + (truncated ? marker : '');
    panel.fetchSourceContent = async () => ({ content: metadata + '\n\nSource Content:\nExample' + marker });
    await select(url);
    assert.equal(!!doc.querySelector('.verifier-truncation-warning'), truncated);
  }
});

function fakePdf(panel, numPages, pageText) {
  const state = { pages: 0, cleaned: 0, destroyed: false };
  const pdf = {
    numPages,
    async getPage(number) {
      state.pages++;
      return {
        async getTextContent() { return { items: [{ str: pageText(number) }] }; },
        cleanup() { state.cleaned++; },
      };
    },
  };
  panel.ensurePdfJs = async () => ({
    getDocument: () => ({
      promise: Promise.resolve(pdf),
      async destroy() { state.destroyed = true; },
    }),
  });
  return state;
}

test('a long PDF stops after the first excess text and triggers the existing warning', async () => {
  const { panel, doc } = harness();
  const state = fakePdf(panel, 100, i => i === 1 ? 'x'.repeat(80000) : 'more');
  await panel.handlePdfFileSelected(file);
  assert.equal(state.pages, 2);
  assert.equal(state.cleaned, 2);
  assert.equal(state.destroyed, true);
  assert.ok(doc.querySelector('.verifier-truncation-warning'));
  assert.equal(panel.activeSource, 'Manual source text:\n\n' + 'x'.repeat(80000));
});

test('sparse PDFs can still use text on page 505', async () => {
  const { panel } = harness();
  const state = fakePdf(panel, 505, i => i === 505 ? 'Last page' : '');
  assert.equal(await panel.extractPdfText(file), 'Last page');
  assert.equal(state.cleaned, 505);
  assert.equal(state.destroyed, true);
});

test('PDF.js resources are released when text extraction fails', async () => {
  const { panel } = harness();
  const state = fakePdf(panel, 1, () => { throw new Error('Unreadable page'); });
  await assert.rejects(panel.extractPdfText(file), /Unreadable page/);
  assert.equal(state.destroyed, true);
});

test('cancelling PDF extraction releases the task without reading the remaining pages', async () => {
  const { panel } = harness();
  const state = fakePdf(panel, 10, i => {
    if (i === 1) panel.cancelManualSourceText();
    return 'Page ' + i;
  });
  await panel.handlePdfFileSelected(file);
  assert.equal(state.pages, 1);
  assert.equal(state.destroyed, true);
  assert.equal(panel.status, 'Cancelled');
});
