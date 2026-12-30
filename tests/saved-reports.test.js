import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    SAVED_REPORT_SCHEMA_VERSION,
    SAVED_REPORT_STATUSES as S,
    SAVED_REPORT_LIMITS,
    STALE_RUN_MS,
    buildSavedReport,
    isReadableSavedReport,
    isRunAlive,
    deriveSavedStatus,
    savedReportsForPage,
    savedReportsToReplace,
    selectSavedReportsForEviction,
    savedRunLockName,
} from '../core/saved-reports.js';

const NOW = Date.UTC(2026, 11, 11, 12);
const DAY = 24 * 60 * 60 * 1000;

function rec(overrides = {}) {
    return buildSavedReport({
        runId: 'r1', userId: 7, wiki: 'enwiki', pageId: 100, title: 'Bridge', revisionId: 500,
        startedAt: NOW - 60_000, updatedAt: NOW - 30_000, status: S.COMPLETE,
        counts: { done: 3, total: 3, flagged: 1 }, uiLang: 'en',
        wikitext: '== Citation verification report ==', plainText: 'Citation Verification Report: Bridge',
        ...overrides,
    });
}

test('a record holds the exported texts and what the list line needs, and nothing else', () => {
    const r = rec();
    assert.deepEqual(Object.keys(r).sort(), [
        'bytes', 'counts', 'pageId', 'plainText', 'revisionId', 'runId', 'schemaVersion', 'startedAt',
        'status', 'title', 'uiLang', 'updatedAt', 'userId', 'wiki', 'wikitext',
    ]);
    assert.equal(r.schemaVersion, SAVED_REPORT_SCHEMA_VERSION);
    assert.deepEqual(r.counts, { done: 3, total: 3, flagged: 1 });
    assert.ok(r.bytes > r.wikitext.length, 'bytes estimates the whole record');
    // It survives a structured-clone-like round trip unchanged.
    assert.deepEqual(JSON.parse(JSON.stringify(r)), r);
});

test('a record from a newer schema, or of the wrong shape, is not readable', () => {
    assert.equal(isReadableSavedReport(rec()), true);
    assert.equal(isReadableSavedReport({ ...rec(), schemaVersion: SAVED_REPORT_SCHEMA_VERSION + 1 }), false);
    assert.equal(isReadableSavedReport({ ...rec(), schemaVersion: 0 }), false);
    assert.equal(isReadableSavedReport({ ...rec(), wikitext: undefined }), false);
    assert.equal(isReadableSavedReport(null), false);
});

test('a running record whose lock is free was interrupted', () => {
    const r = rec({ status: S.RUNNING });
    assert.equal(deriveSavedStatus(r, { aliveRunIds: new Set(['r1']), now: NOW }), S.RUNNING);
    assert.equal(deriveSavedStatus(r, { aliveRunIds: new Set(), now: NOW }), S.INTERRUPTED);
    // A finished record keeps its status whatever the locks say.
    assert.equal(deriveSavedStatus(rec({ status: S.STOPPED }), { aliveRunIds: new Set(['r1']) }), S.STOPPED);
});

test('without the Locks API, a running record is alive only while it was written to recently', () => {
    const fresh = rec({ status: S.RUNNING, updatedAt: NOW - STALE_RUN_MS + 1000 });
    const stale = rec({ status: S.RUNNING, updatedAt: NOW - STALE_RUN_MS - 1000 });
    assert.equal(isRunAlive(fresh, { aliveRunIds: null, now: NOW }), true);
    assert.equal(isRunAlive(stale, { aliveRunIds: null, now: NOW }), false);
    assert.equal(deriveSavedStatus(stale, { now: NOW }), S.INTERRUPTED);
});

test("the list shows this article's reports for this account, newest first", () => {
    const records = [
        rec({ runId: 'old', updatedAt: NOW - 3 * DAY }),
        rec({ runId: 'new', updatedAt: NOW - DAY }),
        rec({ runId: 'other-page', pageId: 101 }),
        rec({ runId: 'other-user', userId: 8 }),
        { ...rec({ runId: 'future' }), schemaVersion: 99 },
    ];
    assert.deepEqual(savedReportsForPage(records, { pageId: 100, userId: 7 }).map(r => r.runId), ['new', 'old']);
    assert.deepEqual(savedReportsForPage([rec({ userId: null })], { pageId: 100, userId: null }).map(r => r.runId), ['r1']);
});

test('a finished run replaces earlier reports of the same revision, and nothing else', () => {
    const finished = rec({ runId: 'f', startedAt: NOW - 1000, status: S.COMPLETE });
    const records = [
        finished,
        rec({ runId: 'same-rev', startedAt: NOW - DAY }),
        rec({ runId: 'interrupted', startedAt: NOW - DAY, status: S.RUNNING, updatedAt: NOW - DAY }),
        rec({ runId: 'other-rev', revisionId: 499, startedAt: NOW - DAY }),
        rec({ runId: 'other-user', userId: 8, startedAt: NOW - DAY }),
        rec({ runId: 'alive', startedAt: NOW - 5000, status: S.RUNNING }),
        rec({ runId: 'started-later', startedAt: NOW }),
        { ...rec({ runId: 'future', startedAt: NOW - DAY }), schemaVersion: 99 },
    ];
    const ids = savedReportsToReplace(records, finished, { aliveRunIds: new Set(['f', 'alive']), now: NOW });
    assert.deepEqual(ids.sort(), ['interrupted', 'same-rev']);
});

test('an interrupted or running record replaces nothing', () => {
    const records = [rec({ runId: 'a' }), rec({ runId: 'b', startedAt: NOW })];
    assert.deepEqual(savedReportsToReplace(records, { ...records[1], status: S.INTERRUPTED }), []);
    assert.deepEqual(savedReportsToReplace(records, { ...records[1], status: S.RUNNING }), []);
});

test('retention: age, revisions per article, count and size', () => {
    const limits = { ...SAVED_REPORT_LIMITS, revisionsPerArticle: 2, reportsPerWiki: 3 };
    const records = [
        rec({ runId: 'ancient', updatedAt: NOW - 91 * DAY }),
        rec({ runId: 'rev1', revisionId: 1, updatedAt: NOW - 4 * DAY }),
        rec({ runId: 'rev2', revisionId: 2, updatedAt: NOW - 3 * DAY }),
        rec({ runId: 'rev3', revisionId: 3, updatedAt: NOW - 2 * DAY }),
        rec({ runId: 'p2', pageId: 200, updatedAt: NOW - 5 * DAY }),
        rec({ runId: 'p3', pageId: 300, updatedAt: NOW - 6 * DAY }),
    ];
    const evicted = selectSavedReportsForEviction(records, { now: NOW, limits, aliveRunIds: new Set() }).sort();
    // ancient: age. rev1: the article's third-newest revision. p3: the fourth
    // report store-wide once those two are gone (rev3, rev2, p2 are kept).
    assert.deepEqual(evicted, ['ancient', 'p3', 'rev1']);
});

test('retention by size keeps the newest that fit', () => {
    const big = (id, ageDays) => ({ ...rec({ runId: id, pageId: ageDays, updatedAt: NOW - ageDays * DAY }), bytes: 8 });
    const evicted = selectSavedReportsForEviction([big('a', 1), big('b', 2), big('c', 3)], {
        now: NOW, limits: { ...SAVED_REPORT_LIMITS, maxBytes: 20 }, aliveRunIds: new Set(),
    });
    assert.deepEqual(evicted, ['c']);
});

test('retention never takes a running report or one from a newer schema', () => {
    const limits = { ...SAVED_REPORT_LIMITS, reportsPerWiki: 1 };
    const records = [
        // Past the age limit and the count, yet kept.
        rec({ runId: 'alive', status: S.RUNNING, updatedAt: NOW - 100 * DAY }),
        { ...rec({ runId: 'future', pageId: 2, updatedAt: NOW - 100 * DAY }), schemaVersion: 99 },
        rec({ runId: 'plain', pageId: 3, updatedAt: NOW - 50 * DAY }),
    ];
    const evicted = selectSavedReportsForEviction(records, { now: NOW, limits, aliveRunIds: new Set(['alive']) });
    assert.deepEqual(evicted, ['plain']);
});

test('the run lock name is per run', () => {
    assert.notEqual(savedRunLockName('a'), savedRunLockName('b'));
    assert.match(savedRunLockName('a'), /a$/);
});
