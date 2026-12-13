import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { openReportStore } from '../core/report-store.js';
import { buildSavedReport, SAVED_REPORT_STATUSES as S } from '../core/saved-reports.js';

function rec(overrides = {}) {
    return buildSavedReport({
        runId: 'r1', userId: 7, wiki: 'enwiki', pageId: 100, title: 'Bridge', revisionId: 500,
        startedAt: 1000, updatedAt: 2000, status: S.COMPLETE,
        counts: { done: 3, total: 3, flagged: 1 }, wikitext: 'w', plainText: 'p',
        ...overrides,
    });
}

const fresh = () => openReportStore({ indexedDB: new IDBFactory() });

test('put, get, list and listForPage round-trip a record', async () => {
    const store = fresh();
    assert.equal(await store.available(), true);
    assert.deepEqual(await store.put(rec()), { ok: true });
    await store.put(rec({ runId: 'r2', pageId: 101 }));
    assert.deepEqual(await store.get('r1'), rec());
    assert.equal((await store.list()).length, 2);
    assert.deepEqual((await store.listForPage(100)).map(r => r.runId), ['r1']);
    // A put of the same run replaces its record.
    await store.put(rec({ status: S.STOPPED }));
    assert.equal((await store.get('r1')).status, S.STOPPED);
});

test('delete removes the given runs', async () => {
    const store = fresh();
    await store.put(rec());
    await store.put(rec({ runId: 'r2' }));
    assert.equal(await store.delete(['r1']), true);
    assert.deepEqual((await store.list()).map(r => r.runId), ['r2']);
    assert.equal(await store.delete([]), true);
});

test("clear removes this account's reports only, and stops a run that started before it from saving", async () => {
    const store = fresh();
    await store.put(rec({ runId: 'mine', startedAt: 1000 }));
    await store.put(rec({ runId: 'theirs', userId: 8 }));
    assert.equal(await store.clear(7, 5000), 1);
    assert.deepEqual((await store.list()).map(r => r.runId), ['theirs']);
    assert.equal(await store.clearedAt(7), 5000);
    assert.equal(await store.clearedAt(8), 0);

    // A run in another tab, started before the clear, tries to write again.
    assert.deepEqual(await store.put(rec({ runId: 'mine', startedAt: 1000 })), { ok: false, cleared: true });
    assert.equal(await store.get('mine'), undefined);
    // A run started after the clear saves as usual.
    assert.deepEqual(await store.put(rec({ runId: 'later', startedAt: 6000 })), { ok: true });
});

test('with no indexedDB the store saves nothing and never throws', async () => {
    const store = openReportStore({ indexedDB: null });
    assert.equal(await store.available(), false);
    assert.equal((await store.put(rec())).ok, false);
    assert.deepEqual(await store.list(), []);
    assert.deepEqual(await store.listForPage(100), []);
    assert.equal(await store.get('r1'), null);
    assert.equal(await store.clear(7), -1);
    assert.equal(await store.clearedAt(7), 0);
});

test('an indexedDB whose open() throws (a private window) gives the same empty store', async () => {
    const store = openReportStore({ indexedDB: { open() { throw new Error('SecurityError'); } } });
    assert.equal(await store.available(), false);
    assert.equal((await store.put(rec())).ok, false);
    assert.deepEqual(await store.list(), []);
});

test('a failing write resolves with its error rather than throwing', async () => {
    const store = fresh();
    // A record without its key path makes the put fail.
    const result = await store.put({ ...rec(), runId: undefined });
    assert.equal(result.ok, false);
    assert.ok(result.error);
    assert.deepEqual(await store.list(), []);
});

test('another tab upgrading the database closes this connection instead of blocking it', async () => {
    const idb = new IDBFactory();
    const store = openReportStore({ indexedDB: idb });
    await store.put(rec());
    const upgraded = await new Promise((resolve, reject) => {
        const req = idb.open('sourceVerifierReports', 2);
        req.onsuccess = () => { req.result.close(); resolve(true); };
        req.onblocked = () => resolve(false);
        req.onerror = () => reject(req.error);
    });
    assert.equal(upgraded, true);
    // The old connection is gone: this store now saves nothing.
    assert.equal((await store.put(rec({ runId: 'r2' }))).ok, false);
});
