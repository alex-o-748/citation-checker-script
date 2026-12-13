import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import * as savedReports from '../core/saved-reports.js';
import { openReportStore } from '../core/report-store.js';

const MAIN_JS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'main.js');
const SRC = fs.readFileSync(MAIN_JS, 'utf8');

// main.js is a userscript IIFE, so the saved-report methods are lifted out
// of it (as report_text.test.js does for the exports) and run against jsdom,
// fake-indexeddb and a fake Web Locks API.
function savedReportMethods() {
    const start = SRC.indexOf('\n        browserIndexedDB() {');
    const end = SRC.indexOf('\n        // Ask before the tab is closed, reloaded or navigated away');
    assert.ok(start !== -1 && end > start, 'the saved-report methods were not found in main.js');
    return SRC.slice(start + 1, end);
}

function fakeLocks() {
    const held = new Map();
    return {
        held,
        request(name, fn) {
            const p = Promise.resolve(fn()).finally(() => held.delete(name));
            held.set(name, true);
            return p;
        },
        async query() {
            return { held: [...held.keys()].map(name => ({ name })) };
        },
    };
}

function harness({ store = openReportStore({ indexedDB: new IDBFactory() }), locks = fakeLocks(), revisionOnScreen = 500, pageId = 100 } = {}) {
    const dom = new JSDOM('<!DOCTYPE html><body><div id="verifier-saved-reports"></div></body>');
    const { window } = dom;
    const notices = [];
    const copied = [];
    const config = { wgUserId: 7, wgDBname: 'enwiki', wgArticleId: pageId, wgPageName: 'Bridge' };
    const mw = { config: { get: key => config[key] }, notify: (msg) => notices.push(msg) };
    const navigator = { locks };
    let ids = 0;
    const Cls = new Function(
        'window', 'document', 'navigator', 'mw', 'newCheckId', 'S',
        `const { SAVED_REPORT_STATUSES, buildSavedReport, savedRunLockName, deriveSavedStatus,
                 savedReportsForPage, savedReportsToReplace, selectSavedReportsForEviction } = S;
        return class {
            constructor(store) {
                this.reportStore = store;
                this.savedRun = null;
                this.savedReportList = [];
                this.reportResults = [];
                this.reportStopped = null;
                this.reportRevisionId = 500;
                this.reportRunning = false;
                this.reportMode = false;
                this.settingsOpen = false;
                this.lang = 'en';
                this.units = [];
            }
            t(en, params) {
                let s = en;
                if (params) for (const k of Object.keys(params)) s = s.split('{' + k + '}').join(String(params[k]));
                return s;
            }
            escapeHtml(str) {
                const div = document.createElement('div');
                div.textContent = str;
                return div.innerHTML;
            }
            getCountedReportUnits() { return this.units; }
            getArticleRevisionId() { return ${Number(revisionOnScreen)}; }
            // The exports, reduced to what the saved copy depends on: the
            // rows and where the run stopped.
            generateWikitextReport() { return 'wikitext: ' + this.reportResults.length + ' rows' + (this.reportStopped ? ' / ' + JSON.stringify(this.reportStopped) : ''); }
            generatePlainTextReport() { return 'plain: ' + this.reportResults.length + ' rows' + (this.reportStopped ? ' / ' + JSON.stringify(this.reportStopped) : ''); }
            async copyTextToClipboard(text) { this.copied.push(text); }
${savedReportMethods()}
        };`,
    )(window, window.document, navigator, mw, () => `run${++ids}`, savedReports);
    const verifier = new Cls(store);
    verifier.copied = copied;
    return { verifier, window, document: window.document, store, locks, notices };
}

const row = (verdict = 'SUPPORTED') => ({ verdict });

test('a run is saved as it goes, as if interrupted, and its last save says how it ended', async () => {
    const { verifier, store, locks } = harness();
    verifier.beginSavedReport({ total: 3, noCitations: false });
    const runId = verifier.savedRun.runId;
    assert.ok(locks.held.has(savedReports.savedRunLockName(runId)), 'the run holds its lock');

    verifier.reportResults.push(row(), row('NOT SUPPORTED'));
    verifier.units = verifier.reportResults;
    await verifier.flushReportSave();
    let saved = await store.get(runId);
    assert.equal(saved.status, 'running');
    assert.deepEqual(saved.counts, { done: 2, total: 3, flagged: 1 });
    assert.match(saved.plainText, /"interrupted":true/, 'mid-run, the text says the run was interrupted here');
    assert.equal(verifier.reportStopped, null, 'the live report state is left as it was');

    verifier.reportResults.push(row());
    await verifier.finishSavedReport('complete');
    saved = await store.get(runId);
    assert.equal(saved.status, 'complete');
    assert.equal(saved.plainText, 'plain: 3 rows', 'the finished text is the export as Copy report gives it');
    assert.equal(saved.wikitext, 'wikitext: 3 rows');
    assert.equal(locks.held.size, 0, 'the lock is released when the run ends');
});

test('a stopped run keeps its own "cancelled" state, not the interrupted one', async () => {
    const { verifier, store } = harness();
    verifier.beginSavedReport({ total: 3, noCitations: false });
    verifier.reportResults.push(row());
    verifier.reportStopped = { done: 1, total: 3 };
    await verifier.finishSavedReport('stopped');
    const saved = await store.get(verifier.savedRun.runId);
    assert.equal(saved.status, 'stopped');
    assert.equal(saved.plainText, 'plain: 1 rows / {"done":1,"total":3}');
});

test('a check run alone, or a page with no id, is not saved', async () => {
    const { verifier, store } = harness();
    verifier.beginSavedReport({ total: 0, noCitations: true });
    assert.equal(verifier.savedRun, null);
    const other = harness({ pageId: 0 });
    other.verifier.beginSavedReport({ total: 2, noCitations: false });
    assert.equal(other.verifier.savedRun, null);
    assert.deepEqual(await store.list(), []);
});

test('a finished run replaces the earlier report of the same revision', async () => {
    const { verifier, store } = harness();
    verifier.beginSavedReport({ total: 1, noCitations: false });
    verifier.reportResults.push(row());
    await verifier.finishSavedReport('complete');
    const first = verifier.savedRun.runId;

    verifier.reportResults = [];
    verifier.beginSavedReport({ total: 1, noCitations: false });
    verifier.reportResults.push(row('NOT SUPPORTED'));
    await verifier.finishSavedReport('complete');
    const ids = (await store.list()).map(r => r.runId);
    assert.deepEqual(ids, [verifier.savedRun.runId]);
    assert.ok(!ids.includes(first));
});

test('Previous reports lists this article\'s reports with their state, and Copy report copies the saved text', async () => {
    const { verifier, store, locks, document } = harness();
    const base = { userId: 7, wiki: 'enwiki', pageId: 100, title: 'Bridge', wikitext: 'W', plainText: 'P' };
    const now = Date.now();
    await store.put(savedReports.buildSavedReport({ ...base, runId: 'done', revisionId: 500, startedAt: now - 5000, updatedAt: now - 4000, status: 'complete', counts: { done: 3, total: 3, flagged: 1 }, wikitext: 'W-done', plainText: 'P-done' }));
    await store.put(savedReports.buildSavedReport({ ...base, runId: 'gone', revisionId: 499, startedAt: now - 9000, updatedAt: now - 8000, status: 'running', counts: { done: 2, total: 5, flagged: 0 } }));
    await store.put(savedReports.buildSavedReport({ ...base, runId: 'busy', revisionId: 500, startedAt: now - 1000, updatedAt: now - 500, status: 'running', counts: { done: 1, total: 5, flagged: 0 } }));
    await store.put(savedReports.buildSavedReport({ ...base, runId: 'elsewhere', pageId: 101, revisionId: 1, startedAt: now, updatedAt: now, status: 'complete' }));
    locks.held.set(savedReports.savedRunLockName('busy'), true);

    await verifier.renderSavedReports();
    const el = document.getElementById('verifier-saved-reports');
    assert.match(el.textContent, /Previous reports/);
    assert.match(el.textContent, /Saved in this browser only/);
    const items = [...el.querySelectorAll('.sv-saved-report')].map(x => x.dataset.runId);
    assert.deepEqual(items, ['busy', 'done', 'gone']);
    const text = id => el.querySelector(`[data-run-id="${id}"]`).textContent;
    assert.match(text('done'), /· this revision/);
    assert.match(text('done'), /3 citations checked, 1 flagged/);
    assert.match(text('gone'), /· revision 499/);
    assert.match(text('gone'), /2 of 5 citations checked, 0 flagged · Interrupted/);
    assert.match(text('busy'), /In progress in another tab/);

    verifier.attachSavedReportHandlers();
    el.querySelector('[data-run-id="done"] [data-format="wikitext"]').click();
    el.querySelector('[data-run-id="done"] [data-format="plaintext"]').click();
    assert.deepEqual(verifier.copied, ['W-done', 'P-done']);
});

test('this tab\'s own run is not listed while it goes', async () => {
    const { verifier } = harness();
    verifier.beginSavedReport({ total: 2, noCitations: false });
    verifier.reportRunning = true;
    await verifier.flushReportSave();
    await verifier.renderSavedReports();
    assert.equal(verifier.savedReportList.length, 0);
});

test('with no storage, a run goes on as usual and nothing is announced', async () => {
    const { verifier, notices, document } = harness({ store: openReportStore({ indexedDB: null }) });
    verifier.beginSavedReport({ total: 1, noCitations: false });
    verifier.reportResults.push(row());
    await verifier.finishSavedReport('complete');
    await verifier.renderSavedReports();
    assert.deepEqual(notices, []);
    assert.equal(document.getElementById('verifier-saved-reports').innerHTML, '');
});

test('a store that refuses the write says so once, and the run stops trying', async () => {
    let puts = 0;
    const store = {
        available: async () => true,
        put: async () => { puts += 1; return { ok: false, error: { name: 'UnknownError' } }; },
        list: async () => [], listForPage: async () => [], delete: async () => true,
    };
    const { verifier, notices } = harness({ store });
    verifier.beginSavedReport({ total: 2, noCitations: false });
    await verifier.flushReportSave();
    await verifier.flushReportSave();
    await verifier.finishSavedReport('complete');
    assert.equal(puts, 1);
    assert.deepEqual(notices, ['This report could not be saved in the browser.']);
});

test('a full quota clears out old reports and tries once more', async () => {
    let puts = 0;
    let listed = 0;
    const store = {
        available: async () => true,
        put: async () => (++puts === 1 ? { ok: false, error: { name: 'QuotaExceededError' } } : { ok: true }),
        list: async () => { listed += 1; return []; }, listForPage: async () => [], delete: async () => true,
    };
    const { verifier, notices } = harness({ store });
    verifier.beginSavedReport({ total: 2, noCitations: false });
    await new Promise(r => setTimeout(r, 0));
    assert.equal(puts, 2);
    assert.ok(listed >= 1, 'retention ran before the retry');
    assert.deepEqual(notices, []);
});

test('Verify All saves from setup to finalize, and after every row', () => {
    const start = SRC.indexOf('        async verifyAllCitations(');
    const body = SRC.slice(start, SRC.indexOf('\n        }\n', start));
    const begin = body.indexOf('this.beginSavedReport(');
    assert.ok(begin > body.indexOf('this.reportRevisionId = this.getArticleRevisionId()'), 'begins once the run\'s revision is known');
    assert.match(body, /this\.reportResults\.push\(result\);[\s\S]{0,300}this\.scheduleReportSave\(\);/);
    assert.ok(body.indexOf('this.finishSavedReport(') > body.indexOf('// Finalize'), 'finishes when the run ends');
});
