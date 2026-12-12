import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    parseCliArgs,
    parseTitlesFile,
    splitCitations,
    firstPerFootnote,
    runSweep,
    stubFetchSource,
    HELP_TEXT,
    main,
    RETRIES_EXHAUSTED,
    OUTPUT_BUDGET_EXHAUSTED,
    EMPTY_RESPONSE,
    DEFAULT_MAX_CONSECUTIVE_FAILURES,
} from '../service/run-sweep.js';
import { ProviderAuthError } from '../service/verifier.js';
import { parseCsv, rowsToCsv } from '../service/csv-report.js';
import { DEFAULT_FETCH_CONCURRENCY } from '../service/host-pool.js';

test('parseCliArgs defaults match run-replay.js\'s conventions (liftwing, no key needed)', () => {
    const opts = parseCliArgs(['node', 'sweep.js']);
    assert.equal(opts.criterion, 'failed-verification');
    assert.equal(opts.wiki, 'enwiki');
    assert.equal(opts.max, undefined, 'unset — runSweep resolves this to 5 in the Wiki-Replicas branch');
    assert.equal(opts.titlesFile, undefined);
    assert.equal(opts.provider, 'liftwing');
    assert.equal(opts.model, 'llm-qwen38-27b');
    assert.equal(opts.delayMs, 1000);
    assert.equal(opts.concurrency, 1);
    assert.equal(opts.liveSourceFetch, false);
    assert.equal(opts.store, true, 'every finding goes to ToolsDB unless --no-store');
    assert.equal(opts.out, 'findings.csv');
});

test('parseCliArgs: --no-store turns the store off; a leftover --store is harmless', () => {
    assert.equal(parseCliArgs(['node', 'sweep.js', '--no-store']).store, false);
    assert.equal(parseCliArgs(['node', 'sweep.js', '--store']).store, true);
});

test('parseCliArgs applies overrides', () => {
    const opts = parseCliArgs([
        'node', 'sweep.js', '--criterion', 'citation-needed', '--max', '10',
        '--provider', 'claude', '--model', 'claude-opus-5', '--live-source-fetch',
        '--concurrency', '8', '--store', '--out', 'out.csv',
    ]);
    assert.equal(opts.criterion, 'citation-needed');
    assert.equal(opts.max, 10);
    assert.equal(opts.provider, 'claude');
    assert.equal(opts.model, 'claude-opus-5');
    assert.equal(opts.liveSourceFetch, true);
    assert.equal(opts.concurrency, 8);
    assert.equal(opts.store, true);
    assert.equal(opts.out, 'out.csv');
});

test('parseCliArgs applies --titles-file', () => {
    const opts = parseCliArgs(['node', 'sweep.js', '--titles-file', 'articles.txt']);
    assert.equal(opts.titlesFile, 'articles.txt');
    assert.equal(opts.max, undefined);
});

test('parseTitlesFile skips blank lines and comments, trims whitespace', () => {
    const titles = parseTitlesFile('Adam A. Zango\n\n# a comment\n  Chiwetel Ejiofor  \n#skip\nJohn Boyega\n');
    assert.deepEqual(titles, ['Adam A. Zango', 'Chiwetel Ejiofor', 'John Boyega']);
});

test('stubFetchSource never resolves content and names why', async () => {
    const result = await stubFetchSource('https://example.com', null);
    assert.equal(result.content, null);
    assert.match(result.error, /--live-source-fetch/);
});

test('splitCitations separates solo citations from adjacent groups, sorted by groupIndex', () => {
    const citations = [
        { citationNumber: '1', groupSize: 1 },
        { citationNumber: '3', groupId: 'g1', groupSize: 2, groupIndex: 1 },
        { citationNumber: '2', groupId: 'g1', groupSize: 2, groupIndex: 0 },
        { citationNumber: '4', groupSize: undefined },
    ];
    const { solos, groups } = splitCitations(citations);
    assert.deepEqual(solos.map(c => c.citationNumber), ['1', '4']);
    assert.equal(groups.length, 1);
    assert.deepEqual(groups[0].map(c => c.citationNumber), ['2', '3'], 'sorted by groupIndex, not input order');
});

test('firstPerFootnote keeps one member per footnote ("[231][231]" is one source)', () => {
    const members = [
        { citationNumber: '231', refId: 'cite_note-a-231', groupIndex: 0 },
        { citationNumber: '50', refId: 'cite_note-b-50', groupIndex: 1 },
        { citationNumber: '231', refId: 'cite_note-a-231', groupIndex: 2 },
        { citationNumber: '7', refId: null, groupIndex: 3 },
    ];
    assert.deepEqual(firstPerFootnote(members).map(m => m.groupIndex), [0, 1, 3]);
});

test('splitCitations handles an article with no groups at all', () => {
    const { solos, groups } = splitCitations([{ citationNumber: '1' }, { citationNumber: '2' }]);
    assert.equal(solos.length, 2);
    assert.equal(groups.length, 0);
});

// --- runSweep integration, with fakes for every external boundary ---

const link = url => `<a rel="nofollow" class="external text" href="${url}">source</a>`;

function article(prose, footnotes) {
    const body = prose.replace(/@@(\S+?)@@/g, (_, id) =>
        `<sup id="cite_ref-${id}" class="reference"><a href="./Test#cite_note-${id}">[${id}]</a></sup>`
    );
    const list = Object.entries(footnotes)
        .map(([id, html]) => `<li id="cite_note-${id}">${html}</li>`)
        .join('');
    return `<!DOCTYPE html><body>${body}<ol class="references">${list}</ol></body>`;
}

// An article with `n` independent solo citations [1]..[n], each pointing at
// its own https://x.example/<i> — for exercising the verify-stage pool with
// more parallel tasks than a single small article naturally has.
function articleWithSoloCitations(n) {
    const ids = Array.from({ length: n }, (_, i) => i + 1);
    const prose = `<p>${ids.map(id => `Sentence ${id}.@@${id}@@`).join(' ')}</p>`;
    const footnotes = Object.fromEntries(ids.map(id => [id, link(`https://x.example/${id}`)]));
    return article(prose, footnotes);
}

// One solo citation [1] and one adjacent 2-member group [2][3].
const okArticleHtml = article(
    '<p>The bridge opened in 1998.@@1@@ It was built for $200 million.@@2@@@@3@@</p>',
    { 1: link('https://a.example/x'), 2: link('https://b.example/x'), 3: link('https://c.example/x') }
);

function fakeReplicaConnection(rows) {
    let calls = 0;
    return {
        execute: async () => { calls++; return calls === 1 ? [rows] : [[]]; },
        end: async () => {},
    };
}

function fakeToolsDbConnection() {
    const calls = [];
    let ended = false;
    return {
        calls,
        get ended() { return ended; },
        execute: async (sql, params) => { calls.push({ sql, params }); return [{ affectedRows: 1 }]; },
        end: async () => { ended = true; },
    };
}

const okCandidateRow = { pageId: 7, pageTitle: 'Test Article', revisionId: 123 };

const baseIo = (overrides = {}) => ({
    env: {},
    connectReplicas: async () => fakeReplicaConnection([okCandidateRow]),
    fetchArticle: async () => ({ html: okArticleHtml, status: 200, error: null }),
    fetchSourceFn: async url => ({ content: `text of ${url}`, status: 200, error: null }),
    makeModelCallerFn: () => async () => ({
        text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }),
        usage: { input: 10, output: 5 },
    }),
    appendFindingFn: async () => {},
    startCsvFn: async () => {},
    readCsvFn: async () => { throw new Error('ENOENT'); },
    writeCleanCsvFn: async () => {},
    // The post-run checks read --out back from disk; faked so no test does.
    runChecksFn: async () => ({ result: { status: 'pass', checks: [] }, paths: { md: 'x-checks.md', review: 'x-review.csv' } }),
    // --titles-file resolves each title to a page id + current revision
    // before fetching; faked here so no test reaches the Action API.
    resolveTitleInfoFn: async titles => new Map(
        titles.map((title, i) => [title, { pageId: 1000 + i, revisionId: 2000 + i }])
    ),
    stdout: { write() {} },
    stderr: { write() {} },
    ...overrides,
});

const baseOpts = (overrides = {}) => ({
    criterion: 'failed-verification', wiki: 'enwiki', max: 1,
    provider: 'liftwing', model: 'llm-qwen36-27b', delayMs: 0, concurrency: 1,
    liveSourceFetch: false, store: false, out: 'findings.csv',
    ...overrides,
});

test('a full sweep writes one finding per solo citation plus one per completed group', async () => {
    let written;
    const code = await runSweep(baseOpts(), baseIo({
        appendFindingFn: async (path, finding) => {
            written ??= { findings: [], path };
            written.findings.push(finding);
        },
    }));

    assert.equal(code, 0);
    assert.equal(written.path, 'findings.csv');
    // 3 per-source findings (citations 1, 2, 3) + 1 collective for the group.
    assert.equal(written.findings.length, 4);
    assert.equal(written.findings.filter(f => f.isCollective).length, 1);
    assert.equal(written.findings.filter(f => !f.isCollective).length, 3);
    const collective = written.findings.find(f => f.isCollective);
    assert.equal(collective.citationNumber, '2, 3');
    assert.equal(collective.sourceUrl, 'https://b.example/x\nhttps://c.example/x');
});

test('the same named ref cited twice in a row is checked once, not written as two identical rows', async () => {
    // Kadyrov #231 in the 2026-10 ruwiki batch: "…выступил[231][231]".
    const marker = n => `<sup id="cite_ref-a_231-${n}" class="reference"><a href="./Test#cite_note-a-231">[231]</a></sup>`;
    const html = `<!DOCTYPE html><body><p>The judge's family was threatened in public statements.${marker(0)}${marker(1)}</p>` +
        `<ol class="references"><li id="cite_note-a-231">${link('https://a.example/x')}</li></ol></body>`;
    let written;
    let modelCalls = 0;
    const code = await runSweep(baseOpts(), baseIo({
        fetchArticle: async () => ({ html, status: 200, error: null }),
        makeModelCallerFn: () => async () => {
            modelCalls++;
            return {
                text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }),
                usage: { input: 10, output: 5 },
            };
        },
        appendFindingFn: async (_path, finding) => { (written ??= []).push(finding); },
    }));

    assert.equal(code, 0);
    assert.equal(written.length, 1, 'one per-source row; the collective is skipped, both markers being one source');
    assert.equal(modelCalls, 1);
});

test('the funnel counts citations, not verification calls, so it stays monotonic', async () => {
    const stderrChunks = [];
    await runSweep(baseOpts(), baseIo({ stderr: { write: s => stderrChunks.push(s) } }));
    const out = stderrChunks.join('');
    assert.match(out, /3 citation\(s\) seen -> 3 had a URL -> 3 fetched -> 3 verified -> 0 flagged -> 0 published/);
    assert.match(out, /adjacent-citation groups: 1 checked, 0 skipped .*, 0 flagged/);
});

test('a group with only one usable source is skipped and contributes no collective finding', async () => {
    let written;
    const code = await runSweep(baseOpts(), baseIo({
        fetchSourceFn: async url => (url === 'https://c.example/x'
            ? { content: null, status: 403, error: 'forbidden' }
            : { content: `text of ${url}`, status: 200, error: null }),
        appendFindingFn: async (_path, finding) => { (written ??= []).push(finding); },
    }));

    assert.equal(code, 0);
    assert.equal(written.filter(f => f.isCollective).length, 0);
    assert.equal(written.length, 3, 'still one per-source finding each for citations 1, 2, 3');
});

// A model that calls https://c.example/x's page a paywall when it sees it on
// its own, and would happily rate it as evidence inside a group.
function paywallAwareModel(calls) {
    return () => async (_system, user) => {
        calls.push(user);
        const solo = !/all cited for this claim/.test(user);
        const verdict = solo && user.includes('text of https://c.example/x') ? 'SOURCE UNAVAILABLE' : 'SUPPORTED';
        return {
            text: JSON.stringify({ support_score: verdict === 'SUPPORTED' ? 90 : 0, verdict, source_quote: '', comments: 'ok' }),
            usage: { input: 10, output: 5 },
        };
    };
}

for (const concurrency of [1, 4]) {
    test(`a member its own check judged unavailable leaves too few sources: the group is skipped (--concurrency ${concurrency})`, async () => {
        const calls = [];
        const written = [];
        const code = await runSweep(baseOpts({ concurrency }), baseIo({
            // Slow model calls, so at --concurrency 4 the group task is taken
            // while its members' own checks are still in flight.
            makeModelCallerFn: () => {
                const inner = paywallAwareModel(calls)();
                return async (...args) => { await sleep(10); return inner(...args); };
            },
            appendFindingFn: async (_path, finding) => { written.push(finding); },
        }));

        assert.equal(code, 0);
        assert.equal(calls.length, 3, 'three solo calls, no group call');
        assert.equal(written.filter(f => f.isCollective).length, 0);
        assert.equal(written.length, 3);
    });
}

test('a halt while a group waits on its members releases it instead of hanging', async () => {
    let calls = 0;
    const code = await runSweep(baseOpts({ concurrency: 4 }), baseIo({
        makeModelCallerFn: () => async () => {
            calls++;
            await sleep(5);
            throw new ProviderAuthError('liftwing: bad key', { status: 401 });
        },
    }));
    // Reaching this line at all is the test: a group left waiting would
    // keep its worker, and runSweep(), from ever returning.
    assert.equal(code, 3);
    assert.ok(calls >= 1);
});

test('a failed ToolsDB write is counted, not fatal: the CSV still gets every row', async () => {
    let csvRows = 0;
    const stderrChunks = [];
    const code = await runSweep(baseOpts({ store: true }), baseIo({
        connectToolsDb: async () => ({
            execute: async () => { throw new Error("Data too long for column 'reason_type'"); },
            end: async () => {},
        }),
        appendFindingFn: async () => { csvRows++; },
        stderr: { write: s => stderrChunks.push(s) },
    }));
    const out = stderrChunks.join('');

    assert.equal(code, 0);
    assert.equal(csvRows, 4);
    assert.match(out, /ToolsDB write failed \(continuing; the CSV has the row\): Data too long/);
    assert.equal(out.match(/ToolsDB write failed/g).length, 1, 'the first failure is shown once, not per row');
    assert.match(out, /4 ToolsDB write\(s\) failed; backfill them with node service\/run-import-findings\.js findings\.csv --wiki enwiki/);
});

test('--store upserts every finding into ToolsDB and closes the connection', async () => {
    const conn = fakeToolsDbConnection();
    const code = await runSweep(baseOpts({ store: true }), baseIo({
        connectToolsDb: async () => conn,
    }));

    assert.equal(code, 0);
    assert.equal(conn.calls.length, 4, 'one upsert per finding, same count as the CSV');
    assert.equal(conn.ended, true);
});

test('without --store, ToolsDB is never touched', async () => {
    let connectCalled = false;
    await runSweep(baseOpts(), baseIo({
        connectToolsDb: async () => { connectCalled = true; return fakeToolsDbConnection(); },
    }));
    assert.equal(connectCalled, false);
});

test('--titles-file bypasses Wiki Replicas entirely and checks the listed titles', async () => {
    let replicasCalled = false;
    let written;
    let seenTitle;
    const code = await runSweep(baseOpts({ titlesFile: 'articles.txt' }), baseIo({
        connectReplicas: async () => { replicasCalled = true; return fakeReplicaConnection([]); },
        readTitlesFile: async path => {
            assert.equal(path, 'articles.txt');
            return 'Test Article\n';
        },
        fetchArticle: async ({ title, revisionId }) => {
            seenTitle = { title, revisionId };
            return { html: okArticleHtml, status: 200, error: null };
        },
        appendFindingFn: async (_path, finding) => { (written ??= []).push(finding); },
    }));

    assert.equal(code, 0);
    assert.equal(replicasCalled, false, 'no Wiki Replicas connection should be opened');
    assert.deepEqual(
        seenTitle,
        { title: 'Test Article', revisionId: 2000 },
        'the resolved current revision is pinned, so the run reads one fixed revision per article'
    );
    assert.equal(written.length, 4);
});

// The regression this fixes: a --titles-file sweep wrote every row with an
// empty page_id, revision_id and permalink, which is most of what makes the
// CSV shareable — a reviewer could not get from a row back to the claim.
test('--titles-file rows carry the page id, revision and permalink', async () => {
    let written;
    const code = await runSweep(baseOpts({ titlesFile: 'articles.txt' }), baseIo({
        readTitlesFile: async () => 'Test Article\n',
        appendFindingFn: async (_path, finding) => { (written ??= []).push(finding); },
    }));

    assert.equal(code, 0);
    for (const finding of written) {
        assert.equal(finding.pageId, 1000);
        assert.equal(finding.revisionId, 2000);
    }
    assert.match(
        rowsToCsv(written).split('\n')[1],
        /https:\/\/en\.wikipedia\.org\/w\/index\.php\?curid=1000&oldid=2000/
    );
});

test('--titles-file resolves titles against the --wiki host, not always en', async () => {
    let seenOptions;
    await runSweep(baseOpts({ titlesFile: 'articles.txt', wiki: 'ruwiki' }), baseIo({
        readTitlesFile: async () => 'Тест\n',
        resolveTitleInfoFn: async (titles, options) => {
            seenOptions = options;
            return new Map([[titles[0], { pageId: 5, revisionId: 6 }]]);
        },
    }));
    assert.equal(seenOptions.host, 'ru.wikipedia.org');
});

// Degrade, don't abort: a host that can reach the REST API and the model but
// not the Action API should still produce findings — just without permalinks.
test('a failing title resolution warns loudly and still checks every article', async () => {
    const stderrChunks = [];
    let written;
    const code = await runSweep(baseOpts({ titlesFile: 'articles.txt' }), baseIo({
        readTitlesFile: async () => 'Test Article\n',
        resolveTitleInfoFn: async () => { throw new Error('ECONNREFUSED'); },
        appendFindingFn: async (_path, finding) => { (written ??= []).push(finding); },
        stderr: { write: chunk => stderrChunks.push(chunk) },
    }));

    assert.equal(code, 0);
    assert.equal(written.length, 4, 'the sweep still ran');
    assert.equal(written[0].pageId, null);
    assert.match(stderrChunks.join(''), /WARNING.*ECONNREFUSED/s);
});

test('a title that does not resolve is named in a warning rather than silently skipped', async () => {
    const stderrChunks = [];
    let fetchCount = 0;
    const code = await runSweep(baseOpts({ titlesFile: 'articles.txt', max: undefined }), baseIo({
        readTitlesFile: async () => 'Real Article\nMispelled Artcle\n',
        resolveTitleInfoFn: async () => new Map([['Real Article', { pageId: 9, revisionId: 10 }]]),
        fetchArticle: async () => { fetchCount++; return { html: articleWithSoloCitations(1), status: 200, error: null }; },
        stderr: { write: chunk => stderrChunks.push(chunk) },
    }));

    assert.equal(code, 0);
    assert.equal(fetchCount, 2, 'an unresolved title is still checked, just without a permalink');
    assert.match(stderrChunks.join(''), /WARNING — 1 of 2 title\(s\) did not resolve.*Mispelled Artcle/s);
});

// The November 2026 ruwiki rerun: a title renamed since it was stored
// resolved to its #REDIRECT stub, which has no citations, and the article was
// logged "no_citations" and never checked.
test('a --titles-file title that redirects is checked under the target title', async () => {
    const stderrChunks = [];
    const fetched = [];
    let written;
    let checkedTitles;
    const code = await runSweep(baseOpts({ titlesFile: 'articles.txt', max: undefined }), baseIo({
        readTitlesFile: async () => 'Владимир (город, Россия)\nTest Article\n',
        resolveTitleInfoFn: async () => new Map([
            ['Владимир (город, Россия)', { pageId: 31, revisionId: 555, title: 'Владимир', redirectedFrom: 'Владимир (город, Россия)' }],
            ['Test Article', { pageId: 7, revisionId: 70, title: 'Test Article', redirectedFrom: null }],
        ]),
        fetchArticle: async ({ title, revisionId }) => {
            fetched.push({ title, revisionId });
            return { html: okArticleHtml, status: 200, error: null };
        },
        appendFindingFn: async (_path, finding) => { (written ??= []).push(finding); },
        runChecksFn: async (_out, { titles }) => {
            checkedTitles = titles;
            return { result: { status: 'pass', checks: [] }, paths: { md: 'x-checks.md', review: 'x-review.csv' } };
        },
        stderr: { write: chunk => stderrChunks.push(chunk) },
    }));

    assert.equal(code, 0);
    assert.deepEqual(fetched, [
        { title: 'Владимир', revisionId: 555 },
        { title: 'Test Article', revisionId: 70 },
    ], 'the REST fetch asks for the article, not the redirect stub');
    const redirected = written.filter(f => f.pageId === 31);
    assert.equal(redirected.length, 4);
    for (const f of redirected) {
        assert.equal(f.pageTitle, 'Владимир');
        assert.equal(f.redirectedFrom, 'Владимир (город, Россия)');
    }
    for (const f of written.filter(f => f.pageId === 7)) assert.equal(f.redirectedFrom, null);
    assert.match(stderrChunks.join(''), /sweep: Владимир \(город, Россия\) redirects to Владимир\n/);
    const [header, firstRow] = parseCsv(rowsToCsv(redirected));
    assert.equal(firstRow[header.indexOf('redirected_from')], 'Владимир (город, Россия)',
        'the listed title is recorded in the CSV');
    assert.equal(firstRow[header.indexOf('page_title')], 'Владимир');
    assert.deepEqual(checkedTitles, ['Владимир', 'Test Article']);
});

test('two listed titles that land on one article check it once', async () => {
    const stderrChunks = [];
    let fetchCount = 0;
    const code = await runSweep(baseOpts({ titlesFile: 'articles.txt', max: undefined }), baseIo({
        readTitlesFile: async () => 'New name\nOld name\n',
        resolveTitleInfoFn: async () => new Map([
            ['New name', { pageId: 5, revisionId: 50, title: 'New name', redirectedFrom: null }],
            ['Old name', { pageId: 5, revisionId: 50, title: 'New name', redirectedFrom: 'Old name' }],
        ]),
        fetchArticle: async () => { fetchCount++; return { html: okArticleHtml, status: 200, error: null }; },
        stderr: { write: chunk => stderrChunks.push(chunk) },
    }));
    assert.equal(code, 0);
    assert.equal(fetchCount, 1);
    assert.match(stderrChunks.join(''), /Old name is the same article as New name \(New name\) — checking it once/);
});

test('--titles-file with no explicit --max processes every listed title, not the default 5', async () => {
    let fetchCount = 0;
    const code = await runSweep(baseOpts({ titlesFile: 'articles.txt', max: undefined }), baseIo({
        readTitlesFile: async () => 'A\nB\nC\nD\nE\nF\nG\n',
        fetchArticle: async () => { fetchCount++; return { html: articleWithSoloCitations(1), status: 200, error: null }; },
    }));
    assert.equal(code, 0);
    assert.equal(fetchCount, 7, 'all 7 titles should be processed despite the criterion-path default of 5');
});

test('--titles-file with --max caps how many listed titles are processed', async () => {
    let fetchCount = 0;
    const code = await runSweep(baseOpts({ titlesFile: 'articles.txt', max: 2 }), baseIo({
        readTitlesFile: async () => 'A\nB\nC\n',
        fetchArticle: async () => { fetchCount++; return { html: articleWithSoloCitations(1), status: 200, error: null }; },
    }));
    assert.equal(code, 0);
    assert.equal(fetchCount, 2);
});

test('an empty --titles-file is a usage error, not a silent no-op sweep', async () => {
    const code = await runSweep(baseOpts({ titlesFile: 'articles.txt' }), baseIo({
        readTitlesFile: async () => '\n\n# nothing but comments\n',
    }));
    assert.equal(code, 2);
});

test('a --titles-file that cannot be read is a fatal error', async () => {
    const code = await runSweep(baseOpts({ titlesFile: 'missing.txt' }), baseIo({
        readTitlesFile: async () => { throw new Error('ENOENT'); },
    }));
    assert.equal(code, 1);
});

test('a missing required API key is reported and nothing runs', async () => {
    let replicasCalled = false;
    const code = await runSweep(
        baseOpts({ provider: 'claude', model: 'claude-opus-5' }),
        baseIo({ connectReplicas: async () => { replicasCalled = true; return fakeReplicaConnection([]); } })
    );
    assert.equal(code, 2);
    assert.equal(replicasCalled, false);
});

test('a non-positive-integer --max is rejected before any connection is made', async () => {
    let connected = false;
    const code = await runSweep(
        baseOpts({ max: 0 }),
        baseIo({ connectReplicas: async () => { connected = true; return fakeReplicaConnection([]); } })
    );
    assert.equal(code, 2);
    assert.equal(connected, false);
});

test('a non-positive-integer --concurrency is rejected before any connection is made', async () => {
    let connected = false;
    const code = await runSweep(
        baseOpts({ concurrency: 0 }),
        baseIo({ connectReplicas: async () => { connected = true; return fakeReplicaConnection([]); } })
    );
    assert.equal(code, 2);
    assert.equal(connected, false);
});

test('--fetch-concurrency defaults to the shared default and accepts an override', () => {
    assert.equal(parseCliArgs(['node', 'sweep.js']).fetchConcurrency, DEFAULT_FETCH_CONCURRENCY);
    assert.equal(parseCliArgs(['node', 'sweep.js', '--fetch-concurrency', '8']).fetchConcurrency, 8);
});

test('a non-positive-integer --fetch-concurrency is rejected before any connection is made', async () => {
    for (const fetchConcurrency of [0, 1.5, NaN]) {
        let connected = false;
        const code = await runSweep(
            baseOpts({ fetchConcurrency }),
            baseIo({ connectReplicas: async () => { connected = true; return fakeReplicaConnection([]); } })
        );
        assert.equal(code, 2, String(fetchConcurrency));
        assert.equal(connected, false);
    }
});

test('--fetch-concurrency N fetches up to N sources at once', async () => {
    const urls = ['a', 'b', 'c', 'd', 'e'].map(h => `https://${h}.example/x`);
    const html = article(
        `<p>${urls.map((_, i) => `Sentence ${i + 1}.@@${i + 1}@@`).join(' ')}</p>`,
        Object.fromEntries(urls.map((u, i) => [i + 1, link(u)]))
    );
    let inFlight = 0;
    let maxInFlight = 0;
    const code = await runSweep(baseOpts({ fetchConcurrency: 3 }), baseIo({
        fetchArticle: async () => ({ html, status: 200, error: null }),
        fetchSourceFn: async url => {
            inFlight++;
            maxInFlight = Math.max(maxInFlight, inFlight);
            await sleep(10);
            inFlight--;
            return { content: `text of ${url}`, status: 200, error: null };
        },
    }));
    assert.equal(code, 0);
    assert.equal(maxInFlight, 3);
});

test('a Wiki Replicas connection failure is a fatal error', async () => {
    const code = await runSweep(baseOpts(), baseIo({
        connectReplicas: async () => { throw new Error('ECONNREFUSED'); },
    }));
    assert.equal(code, 1);
});

test('a ProviderAuthError halts the sweep and still writes the CSV with what was computed so far', async () => {
    let attempts = 0;
    const written = [];
    let started = null;
    const stderrChunks = [];
    const code = await runSweep(baseOpts(), baseIo({
        makeModelCallerFn: () => async () => {
            attempts++;
            throw new ProviderAuthError('publicai: insufficient wallet balance', { status: 402 });
        },
        appendFindingFn: async (_path, finding) => { written.push(finding); },
        startCsvFn: async (path, header) => { started = { path, header }; },
        stderr: { write: s => stderrChunks.push(s) },
    }));

    assert.equal(code, 3);
    assert.equal(attempts, 1, 'the sweep stops at the first auth/billing error');
    assert.deepEqual(written, [], 'nothing was computed before the halt');
    assert.match(started.header, /^page_title,/,
        'the CSV is still created with its header, not left absent');
    assert.match(stderrChunks.join(''), /halting/);
});

test('a non-auth, non-retryable error also halts and still writes the CSV, at exit code 4', async () => {
    // A message that does not match core/retry.js's RETRYABLE_STATUS /
    // RETRYABLE_NETWORK patterns: not recognizably transient, so it is
    // treated as a bug and halts at once. A retryable 429/5xx that exhausts
    // its attempts is recorded as an ERROR row instead — tested below.
    let attempts = 0;
    const written = [];
    let started = null;
    const stderrChunks = [];
    const code = await runSweep(baseOpts(), baseIo({
        makeModelCallerFn: () => async () => {
            attempts++;
            throw new Error('Lift Wing: unexpected response shape');
        },
        appendFindingFn: async (_path, finding) => { written.push(finding); },
        startCsvFn: async (path, header) => { started = { path, header }; },
        stderr: { write: s => stderrChunks.push(s) },
    }));

    assert.equal(code, 4);
    assert.equal(attempts, 1, 'the sweep stops at the first unrecoverable error');
    assert.deepEqual(written, [], 'nothing was computed before the halt');
    assert.match(started.header, /^page_title,/, 'the CSV is still created with its header');
    assert.match(stderrChunks.join(''), /halting/);
});

const LIFT_WING_504 = 'Lift Wing API request failed (504): {"httpCode":504,"httpReason":"upstream request timeout"}';
const supportedResponse = () => ({
    text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }),
    usage: { input: 10, output: 5 },
});
const noBackoff = { retryOptions: { sleepFn: async () => {} } };

test('a transient failure that exhausts its retries becomes an ERROR row and the sweep continues', async () => {
    const written = [];
    let attempts = 0;
    const stderrChunks = [];
    const code = await runSweep(baseOpts(), baseIo({
        ...noBackoff,
        fetchArticle: async () => ({ html: articleWithSoloCitations(3), status: 200, error: null }),
        makeModelCallerFn: () => async (systemPrompt, userContent) => {
            if (userContent.includes('https://x.example/2')) { attempts++; throw new Error(LIFT_WING_504); }
            return supportedResponse();
        },
        appendFindingFn: async (_path, finding) => { written.push(finding); },
        stderr: { write: s => stderrChunks.push(s) },
    }));

    assert.equal(code, 0);
    assert.equal(attempts, 5, 'the failing call is still retried before it is given up on');
    assert.deepEqual(written.map(f => f.verdict).sort(), ['ERROR', 'SUPPORTED', 'SUPPORTED']);
    const error = written.find(f => f.verdict === 'ERROR');
    assert.equal(error.citationNumber, '2');
    assert.equal(error.reasonType, RETRIES_EXHAUSTED);
    assert.match(error.rationale, /504/);
    assert.doesNotMatch(stderrChunks.join(''), /halting/);
    assert.match(stderrChunks.join(''), /1 model call\(s\) still failed after retrying/);
});

const BUDGET_ERROR = 'HuggingFace: the model ran out of output budget (16384 tokens) before answering — it spent the whole budget reasoning.';

test('a model that runs out of output budget on one claim yields an ERROR row and the sweep continues', async () => {
    const written = [];
    const stderrChunks = [];
    const code = await runSweep({ ...baseOpts(), maxConsecutiveFailures: 1 }, baseIo({
        ...noBackoff,
        fetchArticle: async () => ({ html: articleWithSoloCitations(3), status: 200, error: null }),
        makeModelCallerFn: () => async (systemPrompt, userContent) => {
            if (userContent.includes('https://x.example/2')) throw new Error(BUDGET_ERROR);
            return supportedResponse();
        },
        appendFindingFn: async (_path, finding) => { written.push(finding); },
        stderr: { write: s => stderrChunks.push(s) },
    }));

    assert.equal(code, 0, 'not a halt, even with --max-consecutive-failures 1');
    assert.deepEqual(written.map(f => f.verdict).sort(), ['ERROR', 'SUPPORTED', 'SUPPORTED']);
    assert.equal(written.find(f => f.verdict === 'ERROR').reasonType, OUTPUT_BUDGET_EXHAUSTED);
    assert.doesNotMatch(stderrChunks.join(''), /halting/);
    assert.match(stderrChunks.join(''), /1 model call\(s\) gave no usable answer/);
});

test('an empty model response (finish_reason stop) yields an ERROR row; a response with no finish_reason still halts', async () => {
    const run = async message => {
        const written = [];
        const code = await runSweep({ ...baseOpts(), maxConsecutiveFailures: 1 }, baseIo({
            ...noBackoff,
            fetchArticle: async () => ({ html: articleWithSoloCitations(3), status: 200, error: null }),
            makeModelCallerFn: () => async (systemPrompt, userContent) => {
                if (userContent.includes('https://x.example/2')) throw new Error(message);
                return supportedResponse();
            },
            appendFindingFn: async (_path, finding) => { written.push(finding); },
            stderr: { write() {} },
        }));
        return { code, written };
    };

    const empty = await run('Invalid API response format (HuggingFace: no content, finish_reason "stop")');
    assert.equal(empty.code, 0);
    assert.equal(empty.written.find(f => f.verdict === 'ERROR').reasonType, EMPTY_RESPONSE);

    const changedShape = await run('Invalid API response format (HuggingFace: no content)');
    assert.notEqual(changedShape.code, 0, 'a changed response shape is a bug and must still halt');
});

test('--max-consecutive-failures transient failures in a row halt the sweep at exit code 4', async () => {
    const written = [];
    const stderrChunks = [];
    const code = await runSweep(baseOpts({ maxConsecutiveFailures: 2 }), baseIo({
        ...noBackoff,
        fetchArticle: async () => ({ html: articleWithSoloCitations(5), status: 200, error: null }),
        makeModelCallerFn: () => async () => { throw new Error(LIFT_WING_504); },
        appendFindingFn: async (_path, finding) => { written.push(finding); },
        stderr: { write: s => stderrChunks.push(s) },
    }));

    assert.equal(code, 4);
    assert.equal(written.length, 2, 'both failures are recorded, then nothing more is dispatched');
    assert.ok(written.every(f => f.verdict === 'ERROR'));
    assert.match(stderrChunks.join(''), /halting — .*2 consecutive model calls failed after retrying/);
});

test('a successful model call resets the consecutive-failure count', async () => {
    const written = [];
    const code = await runSweep(baseOpts({ maxConsecutiveFailures: 2 }), baseIo({
        ...noBackoff,
        fetchArticle: async () => ({ html: articleWithSoloCitations(6), status: 200, error: null }),
        // Citations 1, 3 and 5 fail; 2, 4 and 6 succeed — never two failures in a row.
        makeModelCallerFn: () => async (systemPrompt, userContent) => {
            if (/https:\/\/x\.example\/[135]\b/.test(userContent)) throw new Error(LIFT_WING_504);
            return supportedResponse();
        },
        appendFindingFn: async (_path, finding) => { written.push(finding); },
    }));

    assert.equal(code, 0);
    assert.equal(written.filter(f => f.verdict === 'ERROR').length, 3);
    assert.equal(written.filter(f => f.verdict === 'SUPPORTED').length, 3);
});

test('a group call that exhausts its retries becomes a collective ERROR row', async () => {
    const written = [];
    const code = await runSweep(baseOpts(), baseIo({
        ...noBackoff,
        makeModelCallerFn: () => async systemPrompt => {
            if (systemPrompt.includes('cited by MULTIPLE sources')) throw new Error(LIFT_WING_504);
            return supportedResponse();
        },
        appendFindingFn: async (_path, finding) => { written.push(finding); },
    }));

    assert.equal(code, 0);
    const collective = written.find(f => f.isCollective);
    assert.equal(collective.verdict, 'ERROR');
    assert.equal(collective.reasonType, RETRIES_EXHAUSTED);
    assert.equal(collective.citationNumber, '2, 3');
    assert.equal(written.filter(f => !f.isCollective && f.verdict === 'SUPPORTED').length, 3);
});

test('--max-consecutive-failures defaults to 10 and must be a positive integer', async () => {
    assert.equal(parseCliArgs(['node', 'run-sweep.js']).maxConsecutiveFailures, DEFAULT_MAX_CONSECUTIVE_FAILURES);
    assert.equal(DEFAULT_MAX_CONSECUTIVE_FAILURES, 10);
    assert.equal(parseCliArgs(['node', 'run-sweep.js', '--max-consecutive-failures', '3']).maxConsecutiveFailures, 3);
    assert.equal(await runSweep(baseOpts({ maxConsecutiveFailures: 0 }), baseIo()), 2);
});

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

test('--concurrency N actually runs up to N model calls at once, not more', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const code = await runSweep(baseOpts({ concurrency: 3 }), baseIo({
        fetchArticle: async () => ({ html: articleWithSoloCitations(6), status: 200, error: null }),
        makeModelCallerFn: () => async () => {
            inFlight++;
            maxInFlight = Math.max(maxInFlight, inFlight);
            await sleep(15);
            inFlight--;
            return {
                text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }),
                usage: { input: 10, output: 5 },
            };
        },
    }));

    assert.equal(code, 0);
    assert.equal(maxInFlight, 3, 'exactly the configured concurrency should overlap, not 1 (serial) or 6 (unbounded)');
});

test('a context-length-exceeded failure records an ERROR finding and does NOT halt the sweep', async () => {
    let written;
    const code = await runSweep(baseOpts({ concurrency: 1 }), baseIo({
        fetchArticle: async () => ({ html: articleWithSoloCitations(3), status: 200, error: null }),
        makeModelCallerFn: () => async (systemPrompt, userContent) => {
            // Only the 2nd citation's source is "too big" — the other two
            // should still succeed normally, proving the run kept going
            // rather than halting on the one bad citation.
            if (userContent.includes('https://x.example/2')) {
                throw new Error(
                    'Lift Wing API request failed (500): VLLMValidationError: maximum context length is 32768 tokens'
                );
            }
            return {
                text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }),
                usage: { input: 10, output: 5 },
            };
        },
        appendFindingFn: async (_path, finding) => { (written ??= []).push(finding); },
    }));

    assert.equal(code, 0, 'a context-length failure must not halt the sweep the way an unrecognized error does');
    assert.equal(written.length, 3, 'all 3 citations got a recorded finding, including the errored one');
    const verdicts = written.map(f => f.verdict).sort();
    assert.deepEqual(verdicts, ['ERROR', 'SUPPORTED', 'SUPPORTED']);
});

test('halting stops new dispatch but keeps findings already in flight when the halt was detected', async () => {
    let attempts = 0;
    let written;
    const code = await runSweep(baseOpts({ concurrency: 2 }), baseIo({
        fetchArticle: async () => ({ html: articleWithSoloCitations(6), status: 200, error: null }),
        makeModelCallerFn: () => async (systemPrompt, userContent) => {
            attempts++;
            // The 2nd citation fails immediately (no delay); the other 5
            // would succeed after a delay long enough that the immediate
            // failure is guaranteed to set `halted` well before any of them
            // resolve, so this deterministically exercises "in-flight work
            // present when halted flips still gets recorded."
            if (userContent.includes('https://x.example/2')) {
                throw new Error('Lift Wing: unexpected response shape');
            }
            await sleep(15);
            return {
                text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }),
                usage: { input: 10, output: 5 },
            };
        },
        appendFindingFn: async (_path, finding) => { (written ??= []).push(finding); },
    }));

    assert.equal(code, 4);
    assert.ok(attempts < 6, `expected new dispatch to stop after halting, got ${attempts} attempts out of 6 possible`);
    assert.equal(written.length, 1, 'only the one call already in flight when the halt was detected should have completed and been recorded');
});

test('halting stops the producer from fetching further articles, not just further verifying', async () => {
    // B is fetched ahead while A is checked (see run-sweep.js's
    // generateTasks()), so it is the one article a halt cannot prevent; C,
    // and anything after it, must never be fetched.
    const candidates = [
        { pageId: 1, pageTitle: 'A', revisionId: 1 },
        { pageId: 2, pageTitle: 'B', revisionId: 2 },
        { pageId: 3, pageTitle: 'C', revisionId: 3 },
    ];
    let fetchCount = 0;
    const code = await runSweep(baseOpts({ max: 3, concurrency: 1 }), baseIo({
        connectReplicas: async () => fakeReplicaConnection(candidates),
        fetchArticle: async () => {
            fetchCount++;
            return { html: articleWithSoloCitations(1), status: 200, error: null };
        },
        makeModelCallerFn: () => async () => {
            throw new Error('Lift Wing: unexpected response shape');
        },
    }));

    assert.equal(code, 4);
    assert.equal(fetchCount, 2, 'only B, already fetched ahead, may follow A; C should never be fetched once A\'s only citation halted the run');
});

test('a ProviderAuthError still closes an open ToolsDB connection', async () => {
    const conn = fakeToolsDbConnection();
    const code = await runSweep(baseOpts({ store: true }), baseIo({
        connectToolsDb: async () => conn,
        makeModelCallerFn: () => async () => { throw new ProviderAuthError('x', { status: 401 }); },
    }));
    assert.equal(code, 3);
    assert.equal(conn.ended, true);
});

test('an article that fails to fetch is counted but contributes no citations', async () => {
    const written = [];
    const code = await runSweep(baseOpts(), baseIo({
        fetchArticle: async () => ({ html: null, status: 404, error: 'not found' }),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
    }));
    assert.equal(code, 0);
    assert.deepEqual(written, []);
});

// The failure mode this guards: a 1223-citation article contributed zero rows
// to a 100-article batch and nothing in the log said which one was missing or
// why — only a count, printed hours later at the end of the run.
test('a skipped article is named on stderr, with its status and error', async () => {
    const stderrChunks = [];
    const code = await runSweep(baseOpts(), baseIo({
        fetchArticle: async () => ({ html: null, status: 404, error: 'not found' }),
        stderr: { write: chunk => stderrChunks.push(chunk) },
    }));

    assert.equal(code, 0);
    const out = stderrChunks.join('');
    assert.match(out, /sweep: skipped Test Article — fetch_failed \(HTTP 404\): not found/);
});

test('a timed-out article fetch is named even with no HTTP status to report', async () => {
    const stderrChunks = [];
    await runSweep(baseOpts(), baseIo({
        fetchArticle: async () => ({ html: null, status: null, error: 'Request to Wikipedia timed out after 20000ms' }),
        stderr: { write: chunk => stderrChunks.push(chunk) },
    }));
    const out = stderrChunks.join('');
    assert.match(out, /sweep: skipped Test Article — fetch_failed: Request to Wikipedia timed out/);
    assert.doesNotMatch(out, /HTTP null/);
});

test('an article with no citations is named too, distinctly from a fetch failure', async () => {
    const stderrChunks = [];
    await runSweep(baseOpts(), baseIo({
        fetchArticle: async () => ({ html: '<!DOCTYPE html><body><p>No citations here.</p></body>', status: 200, error: null }),
        stderr: { write: chunk => stderrChunks.push(chunk) },
    }));
    assert.match(stderrChunks.join(''), /sweep: skipped Test Article — no_citations/);
});

test('the timing summary reports real fetch and verify durations, not zeros', async () => {
    const stderrChunks = [];
    const code = await runSweep(baseOpts({ concurrency: 1 }), baseIo({
        fetchArticle: async () => {
            await sleep(30);
            return { html: articleWithSoloCitations(2), status: 200, error: null };
        },
        makeModelCallerFn: () => async () => {
            await sleep(20);
            return {
                text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }),
                usage: { input: 10, output: 5 },
            };
        },
        stderr: { write: s => stderrChunks.push(s) },
    }));
    assert.equal(code, 0);

    const output = stderrChunks.join('');
    const timingLine = output.match(/sweep: timing — ([\d.]+)s from the first article to the last finding, ([\d.]+)s of it \(\d+%\) waiting on article fetches.*? verify: (\d+) call\(s\), ([\d.]+)s/);
    assert.ok(timingLine, `expected a timing summary line, got:\n${output}`);

    const [, totalSec, fetchSec, verifyCalls, verifySec] = timingLine;
    // One article, so nothing can be fetched ahead of it: its whole fetch is waited on.
    assert.ok(Number(fetchSec) >= 0.025, `the wait should reflect the ~30ms artificial fetch delay, got ${fetchSec}s`);
    assert.ok(Number(totalSec) >= Number(fetchSec) + 0.035, `the total covers the fetch and both checks, got ${totalSec}s`);
    assert.equal(Number(verifyCalls), 2, 'both solo citations should have gone through a verify call');
    assert.ok(Number(verifySec) >= 0.035, `2 calls at ~20ms each should sum to at least ~40ms, got ${verifySec}s`);
});

test('the retries summary reports backoff time separately from verify time, distinguishing it from genuine model latency', async () => {
    let attempts = 0;
    const stderrChunks = [];
    const code = await runSweep(baseOpts({ concurrency: 1 }), baseIo({
        fetchArticle: async () => ({ html: articleWithSoloCitations(1), status: 200, error: null }),
        makeModelCallerFn: () => async () => {
            attempts++;
            if (attempts === 1) throw new Error('Lift Wing API request failed (503): temporarily unavailable');
            return {
                text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }),
                usage: { input: 10, output: 5 },
            };
        },
        stderr: { write: s => stderrChunks.push(s) },
    }));
    assert.equal(code, 0);
    assert.equal(attempts, 2, 'the transient 503 should have been retried once, then succeeded');

    const output = stderrChunks.join('');
    const retriesLine = output.match(/sweep: retries — (\d+) failed attempt\(s\) across (\d+) call\(s\) retried at least once, ([\d.]+)s spent sleeping in backoff/);
    assert.ok(retriesLine, `expected a retries summary line, got:\n${output}`);

    const [, failedAttempts, callsRetried, backoffSec] = retriesLine;
    assert.equal(Number(failedAttempts), 1);
    assert.equal(Number(callsRetried), 1);
    // core/retry.js's default minBackoffMs is 1000 — the one retry here pays
    // at least that much in real backoff, which should now be visible as its
    // own number rather than hidden inside a generic "verify was slow".
    assert.ok(Number(backoffSec) >= 1.0, `expected at least ~1s of real backoff, got ${backoffSec}s`);
});

test('--help prints usage and exits 0 without connecting to anything', async () => {
    const stdout = { chunks: [], write(s) { this.chunks.push(s); } };
    const code = await main(['node', 'sweep.js', '--help'], { stdout });
    assert.equal(code, 0);
    assert.equal(stdout.chunks.join(''), HELP_TEXT);
});

// --- Incremental writing and --resume ---

test('findings are appended as they are computed, not buffered until the end', async () => {
    const events = [];
    await runSweep(baseOpts(), baseIo({
        appendFindingFn: async (_path, finding) => events.push(`append:${finding.citationNumber}`),
        makeModelCallerFn: () => async () => {
            events.push('call');
            return {
                text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }),
                usage: { input: 10, output: 5 },
            };
        },
    }));

    // A row must land between model calls, not all of them after the last
    // one: that interleaving is the whole point -- a SIGKILL partway through
    // has to leave the earlier findings on disk.
    const firstAppend = events.indexOf(events.find(e => e.startsWith('append:')));
    const lastCall = events.lastIndexOf('call');
    assert.ok(firstAppend < lastCall, `expected appends interleaved with calls, got ${events.join(',')}`);
});

test('a fresh run starts the CSV with a header and no resume read', async () => {
    let started = null;
    let readAttempted = false;
    const code = await runSweep(baseOpts(), baseIo({
        startCsvFn: async (path, header) => { started = { path, header }; },
        readCsvFn: async () => { readAttempted = true; return ''; },
    }));

    assert.equal(code, 0);
    assert.equal(started.path, 'findings.csv');
    assert.match(started.header, /^page_title,page_id,/);
    assert.equal(readAttempted, false, '--resume was not passed, so the existing file is not consulted');
});

test('a completed batch automatically writes a separate clean CSV', async () => {
    let cleaned;
    const code = await runSweep(baseOpts({ out: 'reports/run.csv' }), baseIo({
        writeCleanCsvFn: async (input, output) => { cleaned = { input, output }; },
    }));
    assert.equal(code, 0);
    assert.deepEqual(cleaned, { input: 'reports/run.csv', output: 'reports/run-clean.csv' });
});

test('--resume skips articles already present in the CSV and does not rewrite the header', async () => {
    let started = false;
    const fetched = [];
    const code = await runSweep(baseOpts({ resume: true, titlesFile: 'articles.txt', max: undefined }), baseIo({
        readTitlesFile: async () => 'Done Article\nPending Article\n',
        readCsvFn: async () => rowsToCsv([{ pageTitle: 'Done Article', citationNumber: '1' }]),
        startCsvFn: async () => { started = true; },
        fetchArticle: async ({ title }) => {
            fetched.push(title);
            return { html: okArticleHtml, status: 200, error: null };
        },
    }));

    assert.equal(code, 0);
    assert.deepEqual(fetched, ['Pending Article'], 'the finished article is not re-fetched');
    assert.equal(started, false, 'appending to an existing file must not truncate it');
});

test('--resume on a run with nothing left exits cleanly without calling the model', async () => {
    let calls = 0;
    const code = await runSweep(baseOpts({ resume: true, titlesFile: 'articles.txt', max: undefined }), baseIo({
        readTitlesFile: async () => 'Done Article\n',
        readCsvFn: async () => rowsToCsv([{ pageTitle: 'Done Article', citationNumber: '1' }]),
        makeModelCallerFn: () => async () => { calls++; return { text: '{}', usage: {} }; },
    }));

    assert.equal(code, 0);
    assert.equal(calls, 0);
});

test('--resume against a file that does not exist yet behaves like a fresh run', async () => {
    let started = false;
    const code = await runSweep(baseOpts({ resume: true }), baseIo({
        readCsvFn: async () => { throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); },
        startCsvFn: async () => { started = true; },
    }));

    assert.equal(code, 0);
    assert.equal(started, true, 'no file to resume from, so the header is written as usual');
});

// --- --wiki must reach the actual article fetch, not just permalinks ---
//
// service/run-sweep.js accepted --wiki and documented it as controlling the
// fetch host, but never actually threaded it through: fetchArticle defaulted
// straight to fetchArticleHtml, whose own default host is en.wikipedia.org.
// A --wiki ruwiki run fetched every article from en.wikipedia.org regardless
// — silently 404ing on nearly every title. This only shows up when
// fetchArticle is NOT injected (every other test in this file injects its
// own, which bypasses the bug entirely), so it needs its own test that mocks
// global.fetch instead.
test('--wiki reaches the REST host when fetchArticle is not injected (the hostForWiki bug)', async () => {
    let seenUrl;
    const originalFetch = global.fetch;
    global.fetch = async url => {
        seenUrl = url;
        return { ok: false, status: 404 };
    };
    try {
        const code = await runSweep(baseOpts({ wiki: 'ruwiki' }), baseIo({ fetchArticle: undefined }));
        assert.equal(code, 0);
    } finally {
        global.fetch = originalFetch;
    }
    assert.match(seenUrl, /^https:\/\/ru\.wikipedia\.org\//);
});

// --- --wiki reaches the model's comment-language directive ---

test('--wiki ruwiki makes it into the system prompt the model sees', async () => {
    let capturedSystemPrompt;
    const code = await runSweep(baseOpts({ wiki: 'ruwiki' }), baseIo({
        makeModelCallerFn: () => async systemPrompt => {
            capturedSystemPrompt = systemPrompt;
            return {
                text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }),
                usage: { input: 10, output: 5 },
            };
        },
    }));
    assert.equal(code, 0);
    assert.match(capturedSystemPrompt, /Write the "comments" field in Russian \(русский\)\./);
});

test('--wiki enwiki (the default) leaves the system prompt unlocalized', async () => {
    let capturedSystemPrompt;
    await runSweep(baseOpts(), baseIo({
        makeModelCallerFn: () => async systemPrompt => {
            capturedSystemPrompt = systemPrompt;
            return {
                text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }),
                usage: { input: 10, output: 5 },
            };
        },
    }));
    assert.doesNotMatch(capturedSystemPrompt, /LANGUAGE:/);
});

// --- severity pass (--severity) ---

// Answers the verdict prompt with NOT SUPPORTED and the severity prompt with
// one contradicted central subclaim, telling them apart by system prompt.
function severityModel(calls) {
    return () => async (systemPrompt, userContent) => {
        const isSeverity = systemPrompt.includes('decide which citation problems to fix first');
        calls.push({ isSeverity, userContent });
        const body = isSeverity
            ? { subclaims: [{ text: 'opened in 1998', status: 'contradicted', central: true }] }
            : { support_score: 10, verdict: 'NOT SUPPORTED', reason_type: 'contradiction', source_quote: '', comments: 'no' };
        return { text: JSON.stringify(body), usage: { input: 1, output: 1 } };
    };
}

const blpArticleHtml = okArticleHtml.replace(
    '</body>',
    '<link rel="mw:PageProp/Category" href="./Category:Living_people"></body>'
).replace('<p>', '<h2>History</h2><p>');

test('parseCliArgs: --severity is off by default', () => {
    assert.equal(parseCliArgs(['node', 'sweep.js']).severity, false);
    assert.equal(parseCliArgs(['node', 'sweep.js', '--severity']).severity, true);
});

test('--severity ranks every flagged finding, solo and collective, with context and BLP', async () => {
    const calls = [];
    const written = [];
    const stderrChunks = [];
    const code = await runSweep(baseOpts({ severity: true }), baseIo({
        fetchArticle: async () => ({ html: blpArticleHtml, status: 200, error: null }),
        makeModelCallerFn: severityModel(calls),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
        stderr: { write: s => stderrChunks.push(s) },
    }));

    assert.equal(code, 0);
    assert.equal(written.length, 4);
    for (const f of written) {
        assert.equal(f.severityTier, 'T1');
        assert.equal(f.isBlp, true);
        assert.equal(f.sectionTitle, 'History');
        assert.equal(f.severityPromptVersion, 's1');
    }
    const severityCalls = calls.filter(c => c.isSeverity);
    assert.equal(severityCalls.length, 4, 'one per flagged finding');
    assert.match(severityCalls[0].userContent, /^Article: Test Article$/m);
    assert.match(severityCalls[0].userContent, /^Paragraph \(context only, not evidence\): The bridge opened in 1998\./m);
    const collectiveCall = severityCalls.find(c => c.userContent.includes('b.example') && c.userContent.includes('c.example'));
    assert.ok(collectiveCall, 'the collective pass reads the assembled group text');
    assert.match(stderrChunks.join(''), /severity tiers: \{"T1":4\}/);

    const csv = rowsToCsv(written);
    assert.match(csv.split('\n')[1], /,1,History,T1,/);
});

test('--severity discounts absence when a source cited for the claim could not be fetched', async () => {
    // [1] solo; [2][3][4] one group whose [4] is dead. The combined check
    // still runs (two readable sources), and [2] and [3] each get their own
    // row too. All four flagged rows have a central subclaim absent.
    const calls = [];
    const written = [];
    await runSweep(baseOpts({ severity: true }), baseIo({
        fetchArticle: async () => ({
            html: article(
                '<p>The bridge opened in 1998.@@1@@ It was built for $200 million.@@2@@@@3@@@@4@@</p>',
                { 1: link('https://a.example/x'), 2: link('https://b.example/x'), 3: link('https://c.example/x'), 4: link('https://d.example/x') }
            ),
            status: 200, error: null,
        }),
        fetchSourceFn: async url => (url === 'https://d.example/x'
            ? { content: null, status: 404, error: 'not found' }
            : { content: `text of ${url}`, status: 200, error: null }),
        makeModelCallerFn: () => async (systemPrompt, userContent) => {
            const isSeverity = systemPrompt.includes('decide which citation problems to fix first');
            calls.push({ isSeverity, userContent });
            const body = isSeverity
                ? { subclaims: [{ text: 'built for $200 million', status: 'absent', central: true }] }
                : { support_score: 10, verdict: 'NOT SUPPORTED', reason_type: 'contradiction', source_quote: '', comments: 'no' };
            return { text: JSON.stringify(body), usage: { input: 1, output: 1 } };
        },
        appendFindingFn: async (_path, finding) => { written.push(finding); },
    }));

    const tierOf = f => [f.isCollective ? 'combined' : String(f.citationNumber), f.severityTier];
    assert.deepEqual(Object.fromEntries(written.filter(f => f.verdict === 'NOT SUPPORTED').map(tierOf)), {
        1: 'T2', 2: 'discounted', 3: 'discounted', combined: 'discounted',
    });
    assert.equal(written.find(f => String(f.citationNumber) === '4').severityTier, null, 'an unavailable source is not ranked');
    const combinedCall = calls.find(c => c.isSeverity && c.userContent.includes('d.example'));
    assert.match(combinedCall.userContent, /This source could not be retrieved/, 'the model is told the dead source exists');
});

test('without --severity no extra call is made and the columns stay empty', async () => {
    const calls = [];
    const written = [];
    await runSweep(baseOpts(), baseIo({
        makeModelCallerFn: severityModel(calls),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
    }));
    assert.equal(calls.filter(c => c.isSeverity).length, 0);
    assert.ok(written.every(f => f.severityTier === null));
    assert.ok(written.every(f => f.isBlp === false), 'enwiki article with no Living people category');
});

test('--severity skips unflagged findings', async () => {
    const calls = [];
    await runSweep(baseOpts({ severity: true }), baseIo({
        makeModelCallerFn: () => async (systemPrompt) => {
            calls.push(systemPrompt.includes('decide which citation problems to fix first'));
            return { text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }), usage: {} };
        },
    }));
    assert.equal(calls.filter(Boolean).length, 0);
});

test('an auth error in the severity pass halts the run but keeps the already-paid verdict', async () => {
    const written = [];
    const code = await runSweep(baseOpts({ severity: true }), baseIo({
        makeModelCallerFn: () => async (systemPrompt) => {
            if (systemPrompt.includes('decide which citation problems to fix first')) {
                throw new Error('API request failed (402): wallet empty');
            }
            return { text: JSON.stringify({ support_score: 10, verdict: 'NOT SUPPORTED', reason_type: 'omission', source_quote: '', comments: 'no' }), usage: {} };
        },
        appendFindingFn: async (_path, finding) => { written.push(finding); },
    }));
    assert.equal(code, 3);
    assert.equal(written.length, 1);
    assert.equal(written[0].verdict, 'NOT SUPPORTED');
    assert.equal(written[0].severityError, 'halted');
});

test('a transient failure in the severity pass leaves the finding unranked and the sweep running', async () => {
    const written = [];
    const stderrChunks = [];
    const code = await runSweep(baseOpts({ severity: true }), baseIo({
        ...noBackoff,
        fetchArticle: async () => ({ html: articleWithSoloCitations(2), status: 200, error: null }),
        makeModelCallerFn: () => async (systemPrompt, userContent) => {
            if (systemPrompt.includes('decide which citation problems to fix first')) {
                if (userContent.includes('https://x.example/1')) throw new Error(LIFT_WING_504);
                return { text: JSON.stringify({ subclaims: [{ text: 'a', status: 'absent', central: true }] }), usage: {} };
            }
            return { text: JSON.stringify({ support_score: 10, verdict: 'NOT SUPPORTED', reason_type: 'omission', source_quote: '', comments: 'no' }), usage: {} };
        },
        appendFindingFn: async (_path, finding) => { written.push(finding); },
        stderr: { write: s => stderrChunks.push(s) },
    }));

    assert.equal(code, 0);
    const byNumber = Object.fromEntries(written.map(f => [f.citationNumber, f]));
    assert.equal(byNumber['1'].verdict, 'NOT SUPPORTED', 'the verdict is kept');
    assert.equal(byNumber['1'].severityTier, null);
    assert.equal(byNumber['1'].severityError, RETRIES_EXHAUSTED);
    assert.equal(byNumber['2'].severityTier, 'T2');
    assert.doesNotMatch(stderrChunks.join(''), /halting/);
});

test('a failing severity pass alone cannot trip the breaker: the verdict call before it succeeded', async () => {
    const written = [];
    const code = await runSweep(baseOpts({ severity: true, maxConsecutiveFailures: 2 }), baseIo({
        ...noBackoff,
        fetchArticle: async () => ({ html: articleWithSoloCitations(4), status: 200, error: null }),
        makeModelCallerFn: () => async (systemPrompt) => {
            if (systemPrompt.includes('decide which citation problems to fix first')) throw new Error(LIFT_WING_504);
            return { text: JSON.stringify({ support_score: 10, verdict: 'NOT SUPPORTED', reason_type: 'omission', source_quote: '', comments: 'no' }), usage: {} };
        },
        appendFindingFn: async (_path, finding) => { written.push(finding); },
    }));

    // Verdict succeeds (reset), severity fails (1); verdict succeeds (reset),
    // severity fails (1). The breaker never reaches 2, which is the right
    // reading: the model is answering, just not this one prompt.
    assert.equal(code, 0);
    assert.equal(written.length, 4);
    assert.ok(written.every(f => f.severityError === RETRIES_EXHAUSTED));
});

// --- Post-run checks ---

const checksOutcome = status => ({
    result: { status, checks: [{ id: 'x', level: status, title: 'Something', summary: 'went ' + status }] },
    paths: { md: 'findings-checks.md', review: 'findings-review.csv' },
});

test('the post-run checks run over --out with every planned title, and their summary reaches the log', async () => {
    let seen;
    const log = [];
    const code = await runSweep(baseOpts({ resume: true, titlesFile: 'articles.txt', max: undefined }), baseIo({
        readTitlesFile: async () => 'Done Article\nPending Article\n',
        readCsvFn: async () => rowsToCsv([{ pageTitle: 'Done Article', citationNumber: '1' }]),
        runChecksFn: async (path, options) => { seen = { path, ...options }; return checksOutcome('warn'); },
        stderr: { write: s => log.push(s) },
    }));
    assert.equal(code, 0, 'a warning does not change the exit code');
    assert.equal(seen.path, 'findings.csv');
    assert.deepEqual(seen.titles, ['Done Article', 'Pending Article'], 'titles --resume skipped are still expected in the CSV');
    assert.equal(seen.wiki, 'enwiki');
    assert.match(log.join(''), /sweep: checks: WARN\nsweep:   WARN  Something: went warn/);
});

test('a run that finishes but fails a post-run check exits 5', async () => {
    const code = await runSweep(baseOpts(), baseIo({ runChecksFn: async () => checksOutcome('fail') }));
    assert.equal(code, 5);
});

test('--resume with nothing left still runs the checks', async () => {
    let ran = false;
    const code = await runSweep(baseOpts({ resume: true, titlesFile: 'articles.txt', max: undefined }), baseIo({
        readTitlesFile: async () => 'Done Article\n',
        readCsvFn: async () => rowsToCsv([{ pageTitle: 'Done Article', citationNumber: '1' }]),
        runChecksFn: async () => { ran = true; return checksOutcome('fail'); },
    }));
    assert.equal(ran, true);
    assert.equal(code, 5);
});

test('a halt keeps its own exit code even when the checks fail', async () => {
    const code = await runSweep(baseOpts(), baseIo({
        makeModelCallerFn: () => async () => { throw new Error('API request failed (401): bad key'); },
        runChecksFn: async () => checksOutcome('fail'),
    }));
    assert.equal(code, 3);
});

test('a checker that throws costs the report, not the run', async () => {
    const log = [];
    const code = await runSweep(baseOpts(), baseIo({
        runChecksFn: async () => { throw new Error('disk full'); },
        stderr: { write: s => log.push(s) },
    }));
    assert.equal(code, 0);
    assert.match(log.join(''), /post-run checks could not run: disk full/);
});

test('--skip-checks skips them', async () => {
    let ran = false;
    const opts = { ...baseOpts(), skipChecks: parseCliArgs(['node', 'sweep.js', '--skip-checks']).skipChecks };
    await runSweep(opts, baseIo({ runChecksFn: async () => { ran = true; return checksOutcome('pass'); } }));
    assert.equal(ran, false);
    assert.equal(parseCliArgs(['node', 'sweep.js']).skipChecks, false);
});

// --- --lead-check ---

// A Parsoid-shaped article with a lead (one cited sentence, one uncited) and
// a body section, for the lead check.
const leadArticleHtml = '<!DOCTYPE html><body>'
    + '<section data-mw-section-id="0"><p>The bridge opened in 1998 and cost a fortune.'
    + '<sup id="cite_ref-1" class="reference"><a href="./Test#cite_note-1">[1]</a></sup> It is the longest in the state.</p></section>'
    + '<section data-mw-section-id="1"><h2>History</h2><p>The bridge opened to traffic in 1998.'
    + '<sup id="cite_ref-2" class="reference"><a href="./Test#cite_note-2">[2]</a></sup></p></section>'
    + `<ol class="references"><li id="cite_note-1">${link('https://a.example/x')}</li>`
    + `<li id="cite_note-2">${link('https://b.example/x')}</li></ol></body>`;

// Citation checks come back PARTIALLY SUPPORTED; a lead check says sentence 1
// is covered and sentence 2 is not.
const leadModel = calls => () => async (systemPrompt, userContent, opts) => {
    calls?.push(opts?.kind ?? 'verdict');
    if (opts?.kind === 'lead') {
        return {
            text: JSON.stringify([
                { id: 1, verdict: 'SUPPORTED', support_score: 90, source_quote: 'The bridge opened to traffic in 1998.', section: 'History' },
                { id: 2, verdict: 'NOT SUPPORTED', reason_type: 'omission', support_score: 5, source_quote: '' },
            ]),
            usage: { input: 300, output: 40 },
        };
    }
    return {
        text: JSON.stringify({ support_score: 60, verdict: 'PARTIALLY SUPPORTED', source_quote: '', comments: 'part' }),
        usage: { input: 10, output: 5 },
    };
};

test('parseCliArgs: --lead-check is off by default', () => {
    assert.equal(parseCliArgs(['node', 'sweep.js']).leadCheck, false);
    assert.equal(parseCliArgs(['node', 'sweep.js', '--lead-check']).leadCheck, true);
    assert.match(HELP_TEXT, /--lead-check/);
});

test('--lead-check adds one lead_body row per lead sentence and demotes the lead citation\'s partial verdict', async () => {
    const written = [];
    const calls = [];
    const stderrChunks = [];
    const code = await runSweep(baseOpts({ leadCheck: true, severity: true }), baseIo({
        fetchArticle: async () => ({ html: leadArticleHtml, status: 200, error: null }),
        makeModelCallerFn: leadModel(calls),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
        stderr: { write: s => stderrChunks.push(s) },
    }));
    assert.equal(code, 0);

    const lead = written.filter(f => f.checkKind === 'lead_body');
    assert.deepEqual(lead.map(f => [f.claimText, f.verdict, f.reasonType, f.bodySection]), [
        ['The bridge opened in 1998 and cost a fortune.', 'SUPPORTED', null, 'History'],
        ['It is the longest in the state.', 'NOT SUPPORTED', 'omission', null],
    ]);
    assert.ok(lead.every(f => f.sourceUrl === 'https://en.wikipedia.org/w/index.php?curid=7'));

    const citations = written.filter(f => f.checkKind === 'citation');
    assert.deepEqual(citations.map(f => [f.citationNumber, f.inLead, f.leadDemoted, f.severityTier]), [
        ['1', true, true, null],
        ['2', false, false, citations[1].severityTier],
    ], 'the lead citation is demoted and never ranked; the body citation is ranked as usual');
    assert.equal(calls.filter(k => k === 'lead').length, 1);

    const out = stderrChunks.join('');
    assert.match(out, /lead check: 2 lead sentence\(s\) in 1 article\(s\) -> 1 not covered in the body, 0 contradicting it, 0 unchecked; 1 lead citation verdict\(s\) demoted/);
});

test('without --lead-check nothing is demoted and no lead rows are written', async () => {
    const written = [];
    const calls = [];
    await runSweep(baseOpts(), baseIo({
        fetchArticle: async () => ({ html: leadArticleHtml, status: 200, error: null }),
        makeModelCallerFn: leadModel(calls),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
    }));
    assert.ok(written.every(f => f.checkKind === 'citation' && !f.leadDemoted));
    assert.equal(written.find(f => f.citationNumber === '1').inLead, true, 'still marked as being in the lead');
    assert.ok(!calls.includes('lead'));
});

test('an article with no headings gets no lead check, so its lead citations are not demoted', async () => {
    const written = [];
    const calls = [];
    await runSweep(baseOpts({ leadCheck: true }), baseIo({
        makeModelCallerFn: leadModel(calls),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
    }));
    assert.ok(!calls.includes('lead'));
    assert.ok(written.every(f => f.checkKind === 'citation' && !f.leadDemoted));
});

test('a lead-check call that keeps failing is recorded on its sentences, and an auth error halts', async () => {
    const written = [];
    const failing = message => () => async (systemPrompt, userContent, opts) => {
        if (opts?.kind === 'lead') throw new Error(message);
        return { text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }), usage: { input: 1, output: 1 } };
    };
    const noSleep = { sleepFn: async () => {} };
    const code = await runSweep(baseOpts({ leadCheck: true }), baseIo({
        fetchArticle: async () => ({ html: leadArticleHtml, status: 200, error: null }),
        makeModelCallerFn: failing('Lift Wing API request failed (503): unavailable'),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
        retryOptions: noSleep,
    }));
    assert.equal(code, 0);
    assert.deepEqual(written.filter(f => f.checkKind === 'lead_body').map(f => [f.verdict, f.reasonType]), [
        ['ERROR', RETRIES_EXHAUSTED], ['ERROR', RETRIES_EXHAUSTED],
    ]);

    const halted = await runSweep(baseOpts({ leadCheck: true }), baseIo({
        fetchArticle: async () => ({ html: leadArticleHtml, status: 200, error: null }),
        makeModelCallerFn: failing('Lift Wing API request failed (403): forbidden'),
        retryOptions: noSleep,
    }));
    assert.equal(halted, 3, 'auth/billing halts the run, exit 3');
});

// --- --uncited-check ---

// A Parsoid-shaped article: an uncited lead (the lead check's, never this
// check's), and a body paragraph with one cited and two uncited sentences.
const uncitedArticleHtml = '<!DOCTYPE html><body>'
    + '<section data-mw-section-id="0"><p>The bridge is a famous bridge with an uncited lead.</p></section>'
    + '<section data-mw-section-id="1"><h2>History</h2><p>The bridge opened to traffic in 1998.'
    + '<sup id="cite_ref-1" class="reference"><a href="./Test#cite_note-1">[1]</a></sup>'
    + ' It was designed by Gustave Eiffel. It is painted red.</p></section>'
    + `<ol class="references"><li id="cite_note-1">${link('https://a.example/x')}</li></ol></body>`;

// Citation checks come back SUPPORTED; the uncited check doubts statement 1.
const uncitedModel = calls => () => async (systemPrompt, userContent, opts) => {
    calls?.push({ kind: opts?.kind ?? 'verdict', userContent });
    if (opts?.kind === 'uncited') {
        return {
            text: JSON.stringify({ issues: [{ id: 1, excerpt: 'Gustave Eiffel', comments: 'Eiffel did not design it.', confidence: 'high' }] }),
            usage: { input: 200, output: 30 },
        };
    }
    return {
        text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }),
        usage: { input: 10, output: 5 },
    };
};

test('parseCliArgs: --uncited-check is off by default, keeping 3 findings per article', () => {
    assert.equal(parseCliArgs(['node', 'sweep.js']).uncitedCheck, false);
    assert.equal(parseCliArgs(['node', 'sweep.js']).uncitedMaxFindings, 3);
    const on = parseCliArgs(['node', 'sweep.js', '--uncited-check', '--uncited-max-findings', '10']);
    assert.equal(on.uncitedCheck, true);
    assert.equal(on.uncitedMaxFindings, 10);
    assert.match(HELP_TEXT, /--uncited-check/);
    assert.match(HELP_TEXT, /--uncited-max-findings/);
});

test('--uncited-check writes one uncited row per finding, and none for what the model did not report', async () => {
    const written = [];
    const calls = [];
    const stderrChunks = [];
    const code = await runSweep(baseOpts({ uncitedCheck: true, uncitedMaxFindings: 3 }), baseIo({
        fetchArticle: async () => ({ html: uncitedArticleHtml, status: 200, error: null }),
        makeModelCallerFn: uncitedModel(calls),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
        stderr: { write: s => stderrChunks.push(s) },
    }));
    assert.equal(code, 0);

    const uncited = written.filter(f => f.checkKind === 'uncited');
    assert.deepEqual(uncited.map(f => [f.claimText, f.verdict, f.reasonType, f.uncitedConfidence, f.sectionTitle]), [
        ['It was designed by Gustave Eiffel.', 'NOT SUPPORTED', 'doubtful', 'high', 'History'],
    ]);
    assert.equal(uncited[0].sourceUrl, 'https://en.wikipedia.org/w/index.php?curid=7');
    assert.equal(written.filter(f => f.checkKind === 'citation').length, 1, 'citation checks run as usual');

    const uncitedCalls = calls.filter(c => c.kind === 'uncited');
    assert.equal(uncitedCalls.length, 1);
    assert.match(uncitedCalls[0].userContent, /1\. "It was designed by Gustave Eiffel\."\n2\. "It is painted red\."/);
    assert.doesNotMatch(uncitedCalls[0].userContent, /\d\. "The bridge is a famous bridge/, 'the lead is context, never a statement');

    assert.match(stderrChunks.join(''), /uncited check: 2 uncited sentence\(s\) in 1 article\(s\) -> 1 finding\(s\) kept, 0 past the per-article limit, 0 unchecked; 0 article\(s\) had more than the sentence cap; 1 call\(s\), 200 tokens in, 30 out/);
});

test('without --uncited-check no uncited call is made', async () => {
    const calls = [];
    const written = [];
    await runSweep(baseOpts(), baseIo({
        fetchArticle: async () => ({ html: uncitedArticleHtml, status: 200, error: null }),
        makeModelCallerFn: uncitedModel(calls),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
    }));
    assert.ok(!calls.some(c => c.kind === 'uncited'));
    assert.ok(written.every(f => f.checkKind === 'citation'));
});

test('--uncited-max-findings must be a positive integer', async () => {
    const stderrChunks = [];
    const code = await runSweep(baseOpts({ uncitedCheck: true, uncitedMaxFindings: 0 }), baseIo({
        stderr: { write: s => stderrChunks.push(s) },
    }));
    assert.equal(code, 2);
    assert.match(stderrChunks.join(''), /--uncited-max-findings must be a positive integer/);
});

test('an uncited-check call that keeps failing is recorded on its sentences, and an auth error halts', async () => {
    const written = [];
    const failing = message => () => async (systemPrompt, userContent, opts) => {
        if (opts?.kind === 'uncited') throw new Error(message);
        return { text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }), usage: { input: 1, output: 1 } };
    };
    const noSleep = { sleepFn: async () => {} };
    const code = await runSweep(baseOpts({ uncitedCheck: true }), baseIo({
        fetchArticle: async () => ({ html: uncitedArticleHtml, status: 200, error: null }),
        makeModelCallerFn: failing('Lift Wing API request failed (503): unavailable'),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
        retryOptions: noSleep,
    }));
    assert.equal(code, 0);
    assert.deepEqual(written.filter(f => f.checkKind === 'uncited').map(f => [f.claimText, f.verdict, f.reasonType]), [
        ['It was designed by Gustave Eiffel.', 'ERROR', RETRIES_EXHAUSTED],
        ['It is painted red.', 'ERROR', RETRIES_EXHAUSTED],
    ]);

    const halted = await runSweep(baseOpts({ uncitedCheck: true }), baseIo({
        fetchArticle: async () => ({ html: uncitedArticleHtml, status: 200, error: null }),
        makeModelCallerFn: failing('Lift Wing API request failed (402): payment required'),
        retryOptions: noSleep,
    }));
    assert.equal(halted, 3, 'auth/billing halts the run, exit 3');
});

// --- --knowledge-check ---

// Two solo citations in one paragraph; the verdict model flags [2], and the
// knowledge check doubts the one claim it is shown.
const knowledgeArticleHtml = article(
    '<section data-mw-section-id="0"><p>The bridge is a bridge.</p></section>'
    + '<section data-mw-section-id="1"><h2>History</h2>'
    + '<p>The bridge opened to traffic in 1998.@@1@@ It was designed by Gustave Eiffel.@@2@@</p></section>',
    { 1: link('https://a.example/x'), 2: link('https://b.example/x') }
);

const knowledgeModel = (calls, { knowledgeAnswer } = {}) => () => async (systemPrompt, userContent, opts) => {
    calls?.push({ kind: opts?.kind ?? 'verdict', userContent });
    if (opts?.kind === 'knowledge') {
        if (knowledgeAnswer) return knowledgeAnswer();
        return {
            text: JSON.stringify({ issues: [{ id: 1, excerpt: 'Gustave Eiffel', comments: 'Eiffel did not design it.', confidence: 'high' }] }),
            usage: { input: 100, output: 20 },
        };
    }
    const flagged = userContent.includes('Gustave Eiffel');
    return {
        text: JSON.stringify(flagged
            ? { support_score: 5, verdict: 'NOT SUPPORTED', reason_type: 'contradiction', source_quote: '', comments: 'source says Smith' }
            : { support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }),
        usage: { input: 10, output: 5 },
    };
};

test('parseCliArgs: --knowledge-check is off by default', () => {
    assert.equal(parseCliArgs(['node', 'sweep.js']).knowledgeCheck, false);
    assert.equal(parseCliArgs(['node', 'sweep.js', '--knowledge-check']).knowledgeCheck, true);
    assert.match(HELP_TEXT, /--knowledge-check/);
});

test('--knowledge-check checks flagged findings only, blind to source and verdict, and fills their columns', async () => {
    const written = [];
    const calls = [];
    const stderrChunks = [];
    const code = await runSweep(baseOpts({ knowledgeCheck: true }), baseIo({
        fetchArticle: async () => ({ html: knowledgeArticleHtml, status: 200, error: null }),
        makeModelCallerFn: knowledgeModel(calls),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
        stderr: { write: s => stderrChunks.push(s) },
    }));
    assert.equal(code, 0);
    assert.equal(written.length, 2, 'every citation finding is still written once');

    const flagged = written.find(f => f.verdict === 'NOT SUPPORTED');
    assert.equal(flagged.knowledgeCheck, 'doubted');
    assert.equal(flagged.knowledgeConfidence, 'high');
    assert.equal(flagged.knowledgeComment, 'Eiffel did not design it.');
    assert.equal(flagged.knowledgePromptVersion, 'u2');
    const supported = written.find(f => f.verdict === 'SUPPORTED');
    assert.equal(supported.knowledgeCheck, null, 'a supported finding is not checked');

    const knowledgeCalls = calls.filter(c => c.kind === 'knowledge');
    assert.equal(knowledgeCalls.length, 1);
    assert.match(knowledgeCalls[0].userContent, /1\. "It was designed by Gustave Eiffel\."/);
    assert.match(knowledgeCalls[0].userContent, /Earlier in the paragraph, for context:\nThe bridge opened to traffic in 1998\./);
    assert.doesNotMatch(knowledgeCalls[0].userContent, /text of https|Smith|NOT SUPPORTED/, 'never the source, the verdict or its rationale');

    assert.match(stderrChunks.join(''), /knowledge check: 1 flagged finding\(s\) in 1 article\(s\) -> 1 doubted, 0 not doubted, 0 unchecked; 1 call\(s\), 100 tokens in, 20 out/);
});

test('--knowledge-check: a claim the model does not report is not_doubted, never "true"', async () => {
    const written = [];
    await runSweep(baseOpts({ knowledgeCheck: true }), baseIo({
        fetchArticle: async () => ({ html: knowledgeArticleHtml, status: 200, error: null }),
        makeModelCallerFn: knowledgeModel(null, { knowledgeAnswer: () => ({ text: '{"issues": []}', usage: { input: 1, output: 1 } }) }),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
    }));
    const flagged = written.find(f => f.verdict === 'NOT SUPPORTED');
    assert.equal(flagged.knowledgeCheck, 'not_doubted');
    assert.equal(flagged.knowledgeConfidence, null);
});

test('--knowledge-check: a call that keeps failing still writes the finding, as error', async () => {
    const written = [];
    const code = await runSweep(baseOpts({ knowledgeCheck: true }), baseIo({
        fetchArticle: async () => ({ html: knowledgeArticleHtml, status: 200, error: null }),
        makeModelCallerFn: knowledgeModel(null, { knowledgeAnswer: () => { throw new Error('Lift Wing API request failed (503): unavailable'); } }),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
        retryOptions: { sleepFn: async () => {} },
    }));
    assert.equal(code, 0);
    const flagged = written.find(f => f.verdict === 'NOT SUPPORTED');
    assert.equal(flagged.knowledgeCheck, 'error');
    assert.match(flagged.knowledgeComment, /retries_exhausted/);
});

test('--knowledge-check: an auth error halts the run and the held finding is still written', async () => {
    const written = [];
    const code = await runSweep(baseOpts({ knowledgeCheck: true }), baseIo({
        fetchArticle: async () => ({ html: knowledgeArticleHtml, status: 200, error: null }),
        makeModelCallerFn: knowledgeModel(null, { knowledgeAnswer: () => { throw new Error('Lift Wing API request failed (403): forbidden'); } }),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
        retryOptions: { sleepFn: async () => {} },
    }));
    assert.equal(code, 3);
    assert.equal(written.length, 2);
    assert.equal(written.find(f => f.verdict === 'NOT SUPPORTED').knowledgeCheck, null);
});

test('--knowledge-check at --concurrency 4 neither deadlocks nor loses a row', async () => {
    const written = [];
    const code = await runSweep(baseOpts({ knowledgeCheck: true, concurrency: 4 }), baseIo({
        makeModelCallerFn: () => async (s, u, opts) => (opts?.kind === 'knowledge'
            ? { text: '{"issues": []}', usage: { input: 1, output: 1 } }
            : { text: JSON.stringify({ support_score: 20, verdict: 'PARTIALLY SUPPORTED', source_quote: '', comments: 'part' }), usage: { input: 1, output: 1 } }),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
    }));
    assert.equal(code, 0);
    assert.equal(written.length, 4);
    assert.ok(written.every(f => f.knowledgeCheck === 'not_doubted'));
});

test('without --knowledge-check no knowledge call is made and the columns stay empty', async () => {
    const calls = [];
    const written = [];
    await runSweep(baseOpts(), baseIo({
        fetchArticle: async () => ({ html: knowledgeArticleHtml, status: 200, error: null }),
        makeModelCallerFn: knowledgeModel(calls),
        appendFindingFn: async (_path, finding) => { written.push(finding); },
    }));
    assert.ok(!calls.some(c => c.kind === 'knowledge'));
    assert.ok(written.every(f => f.knowledgeCheck === null));
});

// --- Fetching the next article while this one is checked ---

test('the next article is fetched while this one\'s citations are being checked', async () => {
    const events = [];
    let bFetchStarted;
    const bFetch = new Promise(resolve => { bFetchStarted = resolve; });
    const code = await runSweep(baseOpts({ titlesFile: 't.txt', max: undefined, concurrency: 1 }), baseIo({
        readTitlesFile: async () => 'A\nB\n',
        fetchArticle: async ({ title }) => {
            events.push(`fetch ${title}`);
            if (title === 'B') bFetchStarted();
            return { html: articleWithSoloCitations(1), status: 200, error: null };
        },
        makeModelCallerFn: () => async () => {
            // A's check waits for B's fetch to begin. Without fetching ahead,
            // B is only fetched after this returns, so this times out.
            const waitedInVain = await Promise.race([bFetch.then(() => false), sleep(500).then(() => true)]);
            events.push(waitedInVain ? 'check (B not fetched meanwhile)' : 'check');
            return supportedResponse();
        },
    }));
    assert.equal(code, 0);
    assert.deepEqual(events, ['fetch A', 'fetch B', 'check', 'check']);
});

test('a halt aborts the article fetched ahead: its remaining sources are not fetched', async () => {
    const fetchedSources = [];
    let written = 0;
    const code = await runSweep(baseOpts({ titlesFile: 't.txt', max: undefined, concurrency: 1, fetchConcurrency: 1 }), baseIo({
        readTitlesFile: async () => 'A\nB\nC\n',
        fetchArticle: async ({ title }) => ({
            html: article(
                `<p>${[1, 2, 3, 4].map(i => `Sentence ${i}.@@${i}@@`).join(' ')}</p>`,
                Object.fromEntries([1, 2, 3, 4].map(i => [i, link(`https://${title}${i}.example/x`)]))
            ),
            status: 200, error: null,
        }),
        fetchSourceFn: async url => {
            fetchedSources.push(new URL(url).host);
            await sleep(20);
            return { content: `text of ${url}`, status: 200, error: null };
        },
        makeModelCallerFn: () => async () => {
            throw new ProviderAuthError('liftwing: bad key', { status: 401 });
        },
        appendFindingFn: async () => { written++; },
    }));
    assert.equal(code, 3);
    assert.equal(written, 0);
    assert.deepEqual(fetchedSources.filter(h => h.startsWith('a')).length, 4, 'A was fetched whole before its first check');
    assert.ok(fetchedSources.filter(h => h.startsWith('b')).length < 4, 'B, fetched ahead, stopped at the halt');
    assert.equal(fetchedSources.filter(h => h.startsWith('c')).length, 0, 'nothing after B was fetched');
});

test('the summary reports the share of the run spent waiting on fetches', async () => {
    const chunks = [];
    const code = await runSweep(baseOpts(), baseIo({ stderr: { write: s => chunks.push(s) } }));
    assert.equal(code, 0);
    assert.match(chunks.join(''), /sweep: timing — [\d.]+s from the first article to the last finding, [\d.]+s of it \(\d+%\) waiting on article fetches/);
});
