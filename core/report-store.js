// Saved Verify All reports: the IndexedDB side (see core/saved-reports.js for
// the records themselves, and docs/design-plans/2026-12-11-saved-reports.md).
//
// Every method resolves and none throws. Storage can be missing or refused
// (a private window, blocked site data, a full disk, another tab upgrading
// the database), and a failure here must cost the saved copy, never the live
// report. `indexedDB` is injected so the tests can pass fake-indexeddb, and
// so a page without it gets a store that saves nothing.
//
// Two object stores: `reports` (keyed by runId, indexed by pageId) and `meta`,
// which holds, per account, when the reports were last cleared. A running tab
// reads that in the same transaction as each write, so a clear in one tab
// stops another tab's run from putting its report back a second later.

export const REPORT_DB_NAME = 'sourceVerifierReports';
const REPORT_DB_VERSION = 1;
const REPORT_STORE_REPORTS = 'reports';
const REPORT_STORE_META = 'meta';

function reportClearedKey(userId) {
    return `cleared:${userId == null ? '' : userId}`;
}

function idbRequestResult(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function idbTransactionDone(tx) {
    return new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
    });
}

// Returns the store. With no usable `indexedDB` it is a store that keeps
// nothing: put() reports { ok: false }, the reads come back empty.
export function openReportStore({ indexedDB: idb = null, dbName = REPORT_DB_NAME } = {}) {
    let dbPromise = null;

    function open() {
        if (dbPromise) return dbPromise;
        dbPromise = new Promise((resolve) => {
            if (!idb || typeof idb.open !== 'function') return resolve(null);
            let request;
            try {
                request = idb.open(dbName, REPORT_DB_VERSION);
            } catch (e) {
                return resolve(null);
            }
            request.onupgradeneeded = () => {
                const db = request.result;
                if (!db.objectStoreNames.contains(REPORT_STORE_REPORTS)) {
                    const reports = db.createObjectStore(REPORT_STORE_REPORTS, { keyPath: 'runId' });
                    reports.createIndex('pageId', 'pageId', { unique: false });
                }
                if (!db.objectStoreNames.contains(REPORT_STORE_META)) db.createObjectStore(REPORT_STORE_META, { keyPath: 'key' });
            };
            request.onsuccess = () => {
                const db = request.result;
                // Another tab is upgrading the database: let it, and stop
                // saving here rather than block it.
                db.onversionchange = () => {
                    try { db.close(); } catch (e) {}
                    dbPromise = Promise.resolve(null);
                };
                resolve(db);
            };
            request.onerror = () => resolve(null);
            request.onblocked = () => resolve(null);
        });
        return dbPromise;
    }

    // Runs `fn(tx)` in one transaction; resolves to its value, or to
    // `fallback` when storage is missing or anything fails.
    async function run(storeNames, mode, fn, fallback) {
        try {
            const db = await open();
            if (!db) return typeof fallback === 'function' ? fallback(null) : fallback;
            const tx = db.transaction(storeNames, mode);
            const done = idbTransactionDone(tx);
            const value = await fn(tx);
            await done;
            return value;
        } catch (e) {
            return typeof fallback === 'function' ? fallback(e) : fallback;
        }
    }

    return {
        async available() {
            return Boolean(await open());
        },

        // Writes the record unless this account's reports were cleared after
        // its run started; then the record is deleted instead. Resolves to
        // { ok: true }, { ok: false, cleared: true } or { ok: false, error }
        // (error.name 'QuotaExceededError' when the disk or quota is full).
        put(record) {
            return run([REPORT_STORE_REPORTS, REPORT_STORE_META], 'readwrite', async (tx) => {
                const meta = await idbRequestResult(tx.objectStore(REPORT_STORE_META).get(reportClearedKey(record.userId)));
                if (meta && Number(meta.at) >= Number(record.startedAt)) {
                    tx.objectStore(REPORT_STORE_REPORTS).delete(record.runId);
                    return { ok: false, cleared: true };
                }
                tx.objectStore(REPORT_STORE_REPORTS).put(record);
                return { ok: true };
            }, (error) => ({ ok: false, error: error || null }));
        },

        get(runId) {
            return run([REPORT_STORE_REPORTS], 'readonly', (tx) => idbRequestResult(tx.objectStore(REPORT_STORE_REPORTS).get(runId)), null);
        },

        list() {
            return run([REPORT_STORE_REPORTS], 'readonly', (tx) => idbRequestResult(tx.objectStore(REPORT_STORE_REPORTS).getAll()), [])
                .then(rows => rows || []);
        },

        listForPage(pageId) {
            return run([REPORT_STORE_REPORTS], 'readonly', (tx) => idbRequestResult(tx.objectStore(REPORT_STORE_REPORTS).index('pageId').getAll(Number(pageId))), [])
                .then(rows => rows || []);
        },

        // Resolves to true when every id was deleted.
        delete(runIds) {
            const ids = (runIds || []).filter(id => id != null);
            if (!ids.length) return Promise.resolve(true);
            return run([REPORT_STORE_REPORTS], 'readwrite', (tx) => {
                const store = tx.objectStore(REPORT_STORE_REPORTS);
                for (const id of ids) store.delete(id);
                return true;
            }, false);
        },

        // Deletes every report of this account, and records when, so a run
        // still going in another tab doesn't write its report back.
        // Resolves to the number deleted, or -1 on failure.
        clear(userId, now = Date.now()) {
            const user = userId == null ? null : Number(userId);
            return run([REPORT_STORE_REPORTS, REPORT_STORE_META], 'readwrite', async (tx) => {
                const store = tx.objectStore(REPORT_STORE_REPORTS);
                const rows = (await idbRequestResult(store.getAll())) || [];
                let deleted = 0;
                for (const r of rows) {
                    if ((r.userId ?? null) !== user) continue;
                    store.delete(r.runId);
                    deleted += 1;
                }
                tx.objectStore(REPORT_STORE_META).put({ key: reportClearedKey(user), at: now });
                return deleted;
            }, -1);
        },

        // When this account's reports were last cleared (0 if never).
        clearedAt(userId) {
            const user = userId == null ? null : Number(userId);
            return run([REPORT_STORE_META], 'readonly', (tx) => idbRequestResult(tx.objectStore(REPORT_STORE_META).get(reportClearedKey(user))), null)
                .then(meta => Number(meta?.at) || 0);
        },
    };
}
