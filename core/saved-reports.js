// Saved Verify All reports: the pure part. A finished (or interrupted) report
// is kept in the browser as the two texts Copy report produces, so leaving the
// page doesn't lose it (docs/design-plans/2026-12-11-saved-reports.md, phase 1).
// Here: the record's shape, its status, which records a finished run replaces,
// and which ones retention clears out. No storage calls: core/report-store.js
// is the IndexedDB side, and main.js wires the two together.
//
// Rules to keep:
// - A record is the run's exported texts plus what the list line needs. Never
//   source text, never the rows as data (that is phase 2, with its own schema).
// - A record whose run is still going (its Web Lock is held, or, without the
//   Locks API, it was written to recently) is never replaced or evicted.
// - A record from a newer schema is never shown, replaced or evicted: a newer
//   tab wrote it, and an older tab must not destroy it.

export const SAVED_REPORT_SCHEMA_VERSION = 1;

export const SAVED_REPORT_STATUSES = Object.freeze({
    RUNNING: 'running',
    COMPLETE: 'complete',
    STOPPED: 'stopped',
    INTERRUPTED: 'interrupted',
});

const SAVED_REPORT_DAY_MS = 24 * 60 * 60 * 1000;

export const SAVED_REPORT_LIMITS = Object.freeze({
    revisionsPerArticle: 5,
    reportsPerWiki: 50,
    maxAgeMs: 90 * SAVED_REPORT_DAY_MS,
    maxBytes: 20 * 1024 * 1024,
});

// Without the Web Locks API, a running record not written to for this long
// belongs to a run that is gone. Longer than the longest retry back-off.
export const STALE_RUN_MS = 10 * 60 * 1000;

// The name of the Web Lock a run holds while it goes.
export function savedRunLockName(runId) {
    return `sv-report-run-${runId}`;
}

// The record for one run. `counts` is { done, total, flagged }: citations
// checked, citations the run set out to check, and claims flagged (partially
// or not supported). `bytes` is an estimate (UTF-16 code units), enough to
// keep the store under its size cap.
export function buildSavedReport({
    runId, userId = null, wiki = '', pageId, title = '', revisionId = null,
    startedAt, updatedAt, status = SAVED_REPORT_STATUSES.RUNNING,
    counts = { done: 0, total: 0, flagged: 0 }, uiLang = 'en',
    wikitext = '', plainText = '',
}) {
    const record = {
        runId: String(runId),
        schemaVersion: SAVED_REPORT_SCHEMA_VERSION,
        userId: userId == null ? null : Number(userId),
        wiki: String(wiki || ''),
        pageId: Number(pageId),
        title: String(title || ''),
        revisionId: revisionId == null ? null : Number(revisionId),
        startedAt: Number(startedAt),
        updatedAt: Number(updatedAt ?? startedAt),
        status,
        counts: {
            done: Number(counts.done) || 0,
            total: Number(counts.total) || 0,
            flagged: Number(counts.flagged) || 0,
        },
        uiLang: String(uiLang || 'en'),
        wikitext: String(wikitext || ''),
        plainText: String(plainText || ''),
        bytes: 0,
    };
    record.bytes = JSON.stringify(record).length * 2;
    return record;
}

// A record this code can show: the right shape and not from a newer schema.
export function isReadableSavedReport(record) {
    return Boolean(record)
        && Number.isInteger(record.schemaVersion)
        && record.schemaVersion >= 1
        && record.schemaVersion <= SAVED_REPORT_SCHEMA_VERSION
        && typeof record.runId === 'string'
        && typeof record.wikitext === 'string'
        && typeof record.plainText === 'string';
}

function isNewerSavedReportSchema(record) {
    return Boolean(record) && Number.isInteger(record.schemaVersion) && record.schemaVersion > SAVED_REPORT_SCHEMA_VERSION;
}

// Whether the record's run is still going. `aliveRunIds` is the set of run
// ids whose lock is held, or null when that can't be known (no Locks API):
// then a recent write is taken as a sign of life.
export function isRunAlive(record, { aliveRunIds = null, now = Date.now() } = {}) {
    if (!record || record.status !== SAVED_REPORT_STATUSES.RUNNING) return false;
    if (aliveRunIds) return aliveRunIds.has(record.runId);
    return now - Number(record.updatedAt || 0) <= STALE_RUN_MS;
}

// The status to show: a running record whose run is gone was interrupted.
export function deriveSavedStatus(record, options = {}) {
    if (record.status !== SAVED_REPORT_STATUSES.RUNNING) return record.status;
    return isRunAlive(record, options) ? SAVED_REPORT_STATUSES.RUNNING : SAVED_REPORT_STATUSES.INTERRUPTED;
}

// This article's reports for this account, newest first.
export function savedReportsForPage(records, { pageId, userId = null }) {
    const user = userId == null ? null : Number(userId);
    return (records || [])
        .filter(r => isReadableSavedReport(r) && r.pageId === Number(pageId) && (r.userId ?? null) === user)
        .sort((a, b) => b.updatedAt - a.updatedAt || b.startedAt - a.startedAt);
}

// The run ids a finished run replaces: earlier reports of the same revision
// of the same article, for the same account, whose run is not going. Only a
// complete or stopped run replaces anything; an interrupted one never does.
export function savedReportsToReplace(records, finished, options = {}) {
    if (!finished) return [];
    if (finished.status !== SAVED_REPORT_STATUSES.COMPLETE && finished.status !== SAVED_REPORT_STATUSES.STOPPED) return [];
    return (records || [])
        .filter(r => isReadableSavedReport(r)
            && r.runId !== finished.runId
            && r.pageId === finished.pageId
            && r.revisionId === finished.revisionId
            && (r.userId ?? null) === (finished.userId ?? null)
            && r.startedAt <= finished.startedAt
            && !isRunAlive(r, options))
        .map(r => r.runId);
}

// The run ids retention clears out, oldest first: anything past the age
// limit; per article and account, reports of all but the newest few
// revisions; then, store-wide, anything past the count and the size caps.
// A running record and a newer-schema record are never chosen, though both
// count toward the caps.
export function selectSavedReportsForEviction(records, { now = Date.now(), limits = SAVED_REPORT_LIMITS, aliveRunIds = null } = {}) {
    const evict = new Set();
    const protectedIds = new Set();
    for (const r of records || []) {
        if (!r) continue;
        if (isNewerSavedReportSchema(r) || isRunAlive(r, { aliveRunIds, now })) protectedIds.add(r.runId);
    }
    const candidates = (records || []).filter(r => r && !protectedIds.has(r.runId));

    for (const r of candidates) {
        if (!isReadableSavedReport(r) || now - Number(r.updatedAt || 0) > limits.maxAgeMs) evict.add(r.runId);
    }

    // Per article and account: keep the newest `revisionsPerArticle` revisions.
    const byArticle = new Map();
    for (const r of candidates) {
        if (evict.has(r.runId)) continue;
        const key = `${r.userId ?? ''}|${r.pageId}`;
        if (!byArticle.has(key)) byArticle.set(key, []);
        byArticle.get(key).push(r);
    }
    for (const list of byArticle.values()) {
        const newestByRevision = new Map();
        for (const r of list) {
            const rev = String(r.revisionId);
            newestByRevision.set(rev, Math.max(newestByRevision.get(rev) ?? 0, r.updatedAt));
        }
        const keep = new Set([...newestByRevision.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, limits.revisionsPerArticle)
            .map(([rev]) => rev));
        for (const r of list) if (!keep.has(String(r.revisionId))) evict.add(r.runId);
    }

    // Store-wide: count and size. What can't be evicted takes its room
    // first; the rest is kept newest first while it fits.
    let count = 0;
    let bytes = 0;
    for (const r of records || []) {
        if (!r || !protectedIds.has(r.runId)) continue;
        count += 1;
        bytes += Number(r.bytes) || 0;
    }
    const remaining = candidates
        .filter(r => !evict.has(r.runId))
        .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
    for (const r of remaining) {
        const size = Number(r.bytes) || 0;
        if (count + 1 > limits.reportsPerWiki || bytes + size > limits.maxBytes) {
            evict.add(r.runId);
            continue;
        }
        count += 1;
        bytes += size;
    }
    return [...evict];
}
