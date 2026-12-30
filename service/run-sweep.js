#!/usr/bin/env node
// Runnable entry point joining all five built stages of the batch pipeline —
// select, extract, fetch, verify, assemble — into the one command docs/design-plans/
// 2026-08-24-csv-deliverable-and-component-names.md describes: "I run a
// script and I get a CSV at the end that I can share." That doc's G1 (this
// runner) + G5 (the funnel below) + the CSV half of G2
// (service/csv-report.js).
//
// No runner joined these stages before this file: service/run-extract.js
// stops at stage 3 and prints a citations/URLs/fetched/failed funnel;
// service/run-replay.js does stages 4-5 but reads benchmark/dataset.json
// instead of stage 3's output. See that analysis doc's "The seam that has
// never been crossed" for the fuller story.
//
// Adjacent-citation groups are handled here, unlike run-replay.js (whose
// replay corpus has none to exercise): every citation, solo or grouped, gets
// its own per-source verifyCitation() call, and each group additionally gets
// one verifyGroup() collective call — mirroring main.js's
// verifyAllCitations(), and matching what core/groups.js's header describes.
// A group's collective finding and its members' per-source findings are all
// written; core/groups.js's mergeReportUnits() decides which one an editor
// should see, and nothing downstream of this runner applies that yet.
//
// Source fetching defaults to the stub — the same one service/run-extract.js
// uses. Real sources are opt-in only (--live-source-fetch). With the stub,
// every finding is SOURCE UNAVAILABLE — the CSV proves the pipeline wiring,
// not sourcing accuracy, until it's turned on.
//
// --live-source-fetch needs no permission: WMCS has cleared unattended
// fetching of third-party publisher URLs from Toolforge (confirmed by the
// maintainer, 2026-09-13), which was the last open part of the design doc's
// G3. The flag stays opt-in so a default run costs nobody else's bandwidth,
// not because anything is blocked. What it does require is a host with open
// egress to the wiki's REST API, TOOLFORGE_SOURCE_FETCHER_BASE below, and the
// chosen model provider — not every environment has that (a sandboxed Claude
// Code session's own proxy, for one, may not allow-list those hosts; check
// before assuming a run just hung).
//
// Every finding goes to the CSV and to ToolsDB. The store used to be opt-in
// (--store), on the grounds that ToolsDB is unreachable from almost
// everywhere; but sweeps run as Toolforge jobs, and none of the 2026-10
// ruwiki batches ever wrote to it, so the table that should say which
// articles were already checked (run-pick-pilot.js reads it) said nothing.
// Outside Toolforge, pass --no-store. The CSV stays the record: a failed
// write is counted and reported, never fatal, and service/run-import-findings.js
// can backfill ToolsDB from the CSV afterwards.
//
// Usage:
//   node service/run-sweep.js --max 5 --out findings.csv
//   node service/run-sweep.js --max 50 --live-source-fetch --out findings.csv
//   node service/run-sweep.js --max 5 --out findings.csv --no-store   # CSV only, e.g. off Toolforge
//   node service/run-sweep.js --max 50 --concurrency 16 --out findings.csv
//   node service/run-sweep.js --titles-file articles.txt --live-source-fetch --out findings.csv
//   node service/run-sweep.js --titles-file articles.txt --live-source-fetch --fetch-concurrency 8
//   node service/run-sweep.js --help
//
// --concurrency controls the verify stage (model calls); --fetch-concurrency
// controls source fetching, which is never more than one request per host at
// once whatever it is set to (service/host-pool.js). See --concurrency's
// --help text and scripts/probe-concurrency.js for how to (re-)measure the
// ceiling for whatever model backend you're calling.

import { JSDOM } from 'jsdom';
import { parseArgs } from 'node:util';
import { readFile as fsReadFile, writeFile as fsWriteFile } from 'node:fs/promises';

import { openReplicaConnection, makeQueryFn } from './replicas.js';
import { selectCandidates, CRITERIA, isBlpByCategories } from './article-picker.js';
import { runBatch, ARTICLE_OUTCOMES } from './claim-extractor.js';
import { fetchArticleHtml, hostForWiki, langCodeForWiki } from '../core/wikipedia.js';
import { fetchSourceContent, STUB_FETCH_ERROR } from '../core/worker.js';
import { createHostGate, DEFAULT_FETCH_CONCURRENCY } from './host-pool.js';
import { verifyCitation, verifyGroup, verifyLead, verifyUncited, verifyKnowledge, makeModelCaller, ProviderAuthError } from './verifier.js';
import { isLeadDemotedVerdict } from '../core/lead.js';
import { isJudgedUnavailable } from '../core/groups.js';
import { leadChunkSize, LEAD_OUTCOMES } from '../core/lead-check.js';
import { uncitedChunkSize, UNCITED_MAX_FINDINGS } from '../core/uncited-check.js';
import { KNOWLEDGE_OUTCOMES } from '../core/knowledge-check.js';
import { assembleFinding, assembleGroupFinding, assembleLeadFinding, assembleUncitedFinding, withKnowledge } from './finding-builder.js';
import { assessSeverity, needsSeverity, assembleGroupText, groupHasUnreadSource } from './severity-assessor.js';
import { upsertFinding } from './findings-store.js';
import { openToolsDbConnection, openReconnectingQuery } from './toolsdb.js';
import { resolveTitleInfo } from './wikipedia-pageids.js';
import { csvHeaderLine, appendFinding, csvPageTitles, cleanCsvPath, writeCleanCsv } from './csv-report.js';
import { PROMPT_VERSION } from '../core/prompts.js';
import { PROVIDER_MODELS, PROVIDER_ENV_VARS } from './provider-config.js';
import { isRetryableError, isOutputBudgetError } from '../core/retry.js';
import { runChecksOnFile, summaryLines } from './run-checks.js';

// reason_type on an ERROR row whose model call kept failing transiently.
export const RETRIES_EXHAUSTED = 'retries_exhausted';

// reason_type on an ERROR row whose model spent its whole output budget
// reasoning (core/providers.js throws this for finish_reason "length" with no
// content). The model answered — it was just too verbose on this one claim —
// so it says nothing about the service being down: it is recorded and the
// sweep moves on, and it never counts toward --max-consecutive-failures.
// Real incident, 2026-10-04: one such call halted a ruwiki sweep with gpt-oss
// after 2 articles.
export const OUTPUT_BUDGET_EXHAUSTED = 'output_budget_exhausted';
export { isOutputBudgetError };

// reason_type on an ERROR row whose model finished normally (finish_reason
// "stop") but returned no text. Same standing as the budget case: the service
// answered, this one call is unusable, so record it and move on. Matched on
// the "stop" finish_reason on purpose — a response with no choices at all, or
// no finish_reason, is a changed response shape (a bug), and still halts.
// Real incident, 2026-10-05: halted a ruwiki sweep 44 articles into 100.
export const EMPTY_RESPONSE = 'empty_model_response';
export const isEmptyResponseError = error => /no content, finish_reason "stop"/.test(error?.message ?? '');
const isPerCallModelFailure = error => isOutputBudgetError(error) || isEmptyResponseError(error);
const perCallReasonType = error => isOutputBudgetError(error) ? OUTPUT_BUDGET_EXHAUSTED : EMPTY_RESPONSE;

// Same contract as service/run-extract.js's — see that file's comment.
const TOOLFORGE_SOURCE_FETCHER_BASE = 'https://source-fetcher.toolforge.org';

// How many model calls in a row may exhaust their retries before the sweep
// stops treating them as one citation's bad luck and halts: a Lift Wing that
// is actually down should stop the run, not fill the CSV with ERROR rows.
export const DEFAULT_MAX_CONSECUTIVE_FAILURES = 10;

export function parseCliArgs(argv) {
    const { values } = parseArgs({
        args: argv.slice(2),
        options: {
            criterion:           { type: 'string', default: 'failed-verification' },
            wiki:                { type: 'string', default: 'enwiki' },
            max:                 { type: 'string' },
            'titles-file':       { type: 'string' },
            provider:            { type: 'string', default: 'liftwing' },
            model:               { type: 'string' },
            'worker-base':       { type: 'string' },
            'delay-ms':          { type: 'string', default: '1000' },
            concurrency:         { type: 'string', default: '1' },
            'fetch-concurrency': { type: 'string', default: String(DEFAULT_FETCH_CONCURRENCY) },
            'max-consecutive-failures': { type: 'string', default: String(DEFAULT_MAX_CONSECUTIVE_FAILURES) },
            'live-source-fetch': { type: 'boolean', default: false },
            // Default on. --store is still accepted (a no-op) so older
            // command lines keep working; node 18's parseArgs has no
            // built-in --no-<flag>, hence the explicit option.
            store:               { type: 'boolean', default: false },
            'no-store':          { type: 'boolean', default: false },
            resume:              { type: 'boolean', default: false },
            severity:            { type: 'boolean', default: false },
            'lead-check':        { type: 'boolean', default: false },
            'uncited-check':     { type: 'boolean', default: false },
            'uncited-max-findings': { type: 'string', default: String(UNCITED_MAX_FINDINGS) },
            'knowledge-check':   { type: 'boolean', default: false },
            'skip-checks':       { type: 'boolean', default: false },
            out:                 { type: 'string', default: 'findings.csv' },
            help:                { type: 'boolean', short: 'h', default: false },
        },
        strict: true,
    });

    // No default for --max: with --titles-file, "unset" means "every title
    // in the file" (resolved once the file is read, since the count isn't
    // known yet here); without it, the Wiki-Replicas branch falls back to 5.
    const maxProvided = values.max !== undefined;

    return {
        help: values.help,
        criterion: values.criterion,
        wiki: values.wiki,
        max: maxProvided ? Number(values.max) : undefined,
        titlesFile: values['titles-file'],
        provider: values.provider,
        model: values.model || PROVIDER_MODELS[values.provider],
        workerBase: values['worker-base'],
        delayMs: Number(values['delay-ms']),
        concurrency: Number(values.concurrency),
        fetchConcurrency: Number(values['fetch-concurrency']),
        maxConsecutiveFailures: Number(values['max-consecutive-failures']),
        liveSourceFetch: values['live-source-fetch'],
        store: !values['no-store'],
        resume: values.resume,
        severity: values.severity,
        leadCheck: values['lead-check'],
        uncitedCheck: values['uncited-check'],
        uncitedMaxFindings: Number(values['uncited-max-findings']),
        knowledgeCheck: values['knowledge-check'],
        skipChecks: values['skip-checks'],
        out: values.out,
    };
}

export const HELP_TEXT = `usage: node service/run-sweep.js [options]

Selects candidate articles, extracts and fetches their citations, verifies
each claim against its source, and writes a CSV — the full pipeline in one
command. Source fetching (stage 3) is stubbed by default; every finding will
be SOURCE UNAVAILABLE until you opt in.

Options:
  --criterion <name>   Selection criterion. One of: ${Object.keys(CRITERIA).join(', ')}
                        (default: failed-verification). Ignored with --titles-file.
  --wiki <db>           Wiki database name, e.g. enwiki, ruwiki (default: enwiki).
                        Controls the REST fetch host, the permalink domain in
                        the CSV, and the language the model is asked to write
                        its rationale in — English is only assumed when this
                        is enwiki (or unset). With --titles-file, --wiki is
                        still how a non-English titles list is identified; no
                        Wiki Replicas query is made either way.
  --titles-file <path>  Check an explicit list of articles instead of selecting
                         via Wiki Replicas: a text file, one article title per
                         line (blank lines and lines starting with # ignored).
                         Bypasses stage 1 entirely — no Wiki Replicas connection
                         is opened. Each title is resolved to its page ID and
                         current revision via the Action API first, so rows get
                         a permalink and the run is pinned to one revision per
                         article. A title that doesn't resolve is still checked,
                         at its latest revision and with no permalink.
  --max <n>             Maximum articles to process. Default: 5 without
                         --titles-file; every listed title with it.
  --provider <name>     One of: ${Object.keys(PROVIDER_MODELS).join(', ')} (default: liftwing)
  --model <id>          Override the provider's default model
  --worker-base <url>   Base URL the model call goes through, e.g.
                         https://llm-router.toolforge.org to send the
                         huggingface provider via tf-llm-router's /hf route
                         instead of the default Cloudflare worker. Unset
                         keeps each provider's own default.
  --delay-ms <n>        Delay after each model call, ms (default: 1000)
  --concurrency <n>     Model calls (verifyCitation/verifyGroup) to run at once
                         (default: 1, i.e. serial — matches every prior version
                         of this runner). --delay-ms still applies per worker,
                         so effective sustained rate is roughly
                         concurrency / delay-ms. Measured against tf-llm-router
                         on 2026-08-24: throughput scaled up through
                         concurrency=32 (~2.2 calls/s) then flattened/regressed
                         at 64 — that plateau is specific to whichever backend
                         you're calling and worth re-measuring
                         (scripts/probe-concurrency.js) before trusting a
                         number this comment will go stale on.
  --fetch-concurrency <n>
                        Sources to fetch at once (default: ${DEFAULT_FETCH_CONCURRENCY}). Never more than
                         one request in flight per host, whatever this is set
                         to — including the archive.org fallback every dead
                         link converges on — so publishers see no more than a
                         serial fetch gave them; this sets how many different
                         hosts are in flight. 1 restores the old serial fetch.
                         Every request lands on the one tf-source-fetcher
                         pod: raise it while watching that pod's /metrics.
  --max-consecutive-failures <n>
                        Halt once this many model calls in a row have failed
                         even after retrying (default: ${DEFAULT_MAX_CONSECUTIVE_FAILURES}). A single such
                         failure is recorded as an ERROR row and the sweep
                         moves on; a run of them means the model service is
                         down, and halting beats filling the CSV with ERRORs.
  --live-source-fetch   Fetch real sources via tf-source-fetcher instead of the
                         stub. Needs no permission — WMCS cleared unattended
                         fetching from Toolforge on 2026-09-13. It stays
                         opt-in so a default run costs nobody else's
                         bandwidth. Requires a host with open egress to the
                         wiki's REST API and to tf-source-fetcher, which not
                         every environment has.
  --no-store            Don't upsert findings into ToolsDB. Storing is the
                         default, and needs ToolsDB, i.e. a Toolforge job or
                         bastion; pass this anywhere else. The CSV is written
                         either way, and a failed write to ToolsDB is counted
                         and reported, never fatal (backfill it with
                         service/run-import-findings.js).
  --resume              Continue into an existing --out CSV instead of starting
                         a new one: every article already present in it is
                         skipped and new findings are appended. For picking a
                         long sweep back up after it was killed. "Already
                         present" means at least one row, not necessarily a
                         complete one: an article that was mid-flight when the
                         run died is treated as done and keeps only the
                         citations it got through. That undercounts one or two
                         articles per interruption rather than duplicating
                         them — check the CSV's per-article row counts against
                         the article if completeness matters.
  --severity            Run the severity pass on every flagged finding: one
                         extra model call per NOT SUPPORTED / PARTIALLY
                         SUPPORTED row, filling severity_tier and
                         severity_subclaims (see core/severity.js). Off by
                         default because it adds model calls in proportion to
                         the flag rate.
  --lead-check          Check every lead sentence against the article's body
                         (core/lead-check.js): one lead_body row per sentence,
                         reporting what the lead says that the body doesn't
                         cover or contradicts. In those articles, a lead
                         citation's PARTIALLY SUPPORTED or omission verdict is
                         marked lead_demoted (left out of the clean CSV and
                         the severity pass): in the lead, "the source doesn't
                         mention it" is the lead check's question. A few model
                         calls per article, each carrying the body. Off by
                         default; an article with no headings gets neither.
  --uncited-check       Check the body sentences no citation covers against
                         the model's own knowledge (core/uncited-check.js):
                         one uncited row (NOT SUPPORTED, reason_type
                         doubtful) per sentence the model has a specific
                         reason to think is wrong, best first, at most
                         --uncited-max-findings per article. Sentences it
                         doesn't report get no row. The lead is left out
                         (the lead check reads it); an article with no
                         headings is read whole. Off by default.
  --uncited-max-findings <n>
                        Findings kept per article by --uncited-check
                         (default: ${UNCITED_MAX_FINDINGS}). Raise it to measure the
                         ranking: the kept rows are the top n.
  --knowledge-check     Check each article's flagged citation findings (NOT
                         SUPPORTED / PARTIALLY SUPPORTED, not lead_demoted)
                         against the model's own knowledge, with the
                         uncited-text check's prompt (core/knowledge-check.js):
                         does the model, without the source, have a specific
                         reason to think the claim is wrong? Fills
                         knowledge_check (doubted / not_doubted / error),
                         knowledge_confidence and knowledge_comment. A few
                         calls per article with a flagged finding; the
                         article's flagged rows are written once it is done.
                         "not_doubted" is never "true". Off by default.
  --out <path>          CSV output path (default: findings.csv)
                        A cleaned copy is also written beside it as
                        <name>-clean.csv.
  --skip-checks         Don't run the post-run checks. By default, once the
                         CSV is written, service/run-checks.js's checks run
                         over it and write <name>-checks.md, -checks.json and
                         -review.csv beside it (see service/sweep-checks.js).
  --help, -h            Show this help and exit.

A model call that still fails with a transient error (429, 5xx, timeout,
network) after its retries is recorded as an ERROR row with reason_type
retries_exhausted, and the sweep continues. --resume treats that article as
done, so those citations are not retried automatically.

The run halts instead:
  - on an auth/billing error (401/402/403), immediately, exit code 3 — see
    ProviderAuthError in service/verifier.js;
  - after --max-consecutive-failures transient failures in a row, exit code 4;
  - on any error that isn't transient (not a 429/5xx/network failure, e.g. an
    unexpected response shape), immediately, exit code 4.
Either way the CSV (and, unless --no-store, ToolsDB) still gets every finding
computed before the halt; nothing already written is rolled back.

A run that finishes but fails a post-run check (a fetch outage, missing
articles, too many ERROR rows, ...) exits 5, so a Toolforge job submitted
with --emails onfailure emails you about it. The CSV is complete either way;
5 means "read <name>-checks.md before using it".
`;

// Parses --titles-file's contents: one article title per line, blank lines
// and comment lines (starting with #) skipped. Kept separate from the actual
// file read so it's unit-testable without a filesystem, matching csv-report.js's
// rowsToCsv()/writeCsvReport() split.
export function parseTitlesFile(text) {
    return text
        .split('\n')
        .map(line => line.trim())
        .filter(line => line && !line.startsWith('#'));
}

// Stage 3 stand-in, identical to service/run-extract.js's stubFetchSource.
// Every citation with a URL resolves to unavailableReason "fetch_failed"
// carrying this message — accurate (it genuinely was not fetched), not a
// disguised real failure.
export async function stubFetchSource() {
    return {
        content: null,
        status: null,
        error: STUB_FETCH_ERROR,
    };
}

// One gate per run, shared by every fetch in it: it is what keeps two
// concurrent citations whose fallbacks both land on web.archive.org from
// reaching it at once, and what stops sending to a host that keeps refusing
// connections. See service/host-pool.js. The gate rides on the returned
// function so the summary can report the hosts it stopped sending to.
function makeLiveFetchSource(stderr) {
    const hostGate = createHostGate({
        onRefusalTrip: (host, refusals, cooldownMs) => stderr.write(
            `sweep: ${host} refused or rate-limited ${refusals} request(s) in a row; not fetching from it for ` +
            `${Math.round(cooldownMs / 1000)}s (archived citations go to their live URL meanwhile)\n`
        ),
    });
    const fetchSource = (url, pageNum) =>
        fetchSourceContent(url, pageNum, { workerBase: TOOLFORGE_SOURCE_FETCHER_BASE, hostGate });
    fetchSource.hostGate = hostGate;
    return fetchSource;
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// A promise with its resolve exposed, for one task to wait on another.
function settleable() {
    let resolve;
    const promise = new Promise(r => { resolve = r; });
    return { promise, resolve };
}

// Splits one article's citations into solo citations and adjacent groups
// (groupSize > 1), grouped by groupId and sorted by groupIndex — the shape
// both verifyGroup() and assembleGroupFinding() expect.
export function splitCitations(citations) {
    const solos = [];
    const groupsById = new Map();
    for (const citation of citations) {
        if (citation.groupSize > 1) {
            if (!groupsById.has(citation.groupId)) groupsById.set(citation.groupId, []);
            groupsById.get(citation.groupId).push(citation);
        } else {
            solos.push(citation);
        }
    }
    const groups = [...groupsById.values()].map(
        members => members.slice().sort((a, b) => (a.groupIndex ?? 0) - (b.groupIndex ?? 0))
    );
    return { solos, groups };
}

// One member per footnote, for a group's per-source checks. Wikitext that
// cites the same named ref twice in a row ("…выступил[231][231]") renders two
// markers for one footnote; both share the group's claim and the same source,
// so checking each would be the same model call twice and two identical CSV
// rows (25 such rows in the 2026-10 ruwiki batch of 500). The collective call
// already collapses them (core/groups.js's groupSourceEntries()); this is the
// per-source side of the same rule. Keyed on refId, the footnote's own id,
// which every reuse of a named ref shares.
export function firstPerFootnote(members) {
    const seen = new Set();
    return members.filter(member => {
        if (!member.refId) return true;
        if (seen.has(member.refId)) return false;
        seen.add(member.refId);
        return true;
    });
}

// A "flag" is any verdict that would surface as a suggestion — matches the
// parent design doc's §1 "any-flag" definition (NOT SUPPORTED or PARTIALLY
// SUPPORTED). Kept as its own predicate so the funnel and any future
// publication filter read the same definition.
function isFlagged(verdict) {
    return verdict === 'NOT SUPPORTED' || verdict === 'PARTIALLY SUPPORTED';
}

export async function runSweep(opts, {
    stdout = process.stdout,
    stderr = process.stderr,
    env = process.env,
    connectReplicas = openReplicaConnection,
    connectToolsDb = openToolsDbConnection,
    fetchArticle,
    fetchSourceFn,
    makeModelCallerFn = makeModelCaller,
    appendFindingFn = appendFinding,
    startCsvFn = async (path, header) => fsWriteFile(path, header, 'utf8'),
    readCsvFn = path => fsReadFile(path, 'utf8'),
    writeCleanCsvFn = writeCleanCsv,
    // JSDOM.fragment() parses without building a full Window/browsing
    // context (CSSOM, timers, navigator, ...) -- new JSDOM(html).window
    // leaks several MB per article that global.gc() never reclaims, which
    // OOMs a long batch sweep. core/citations.js's collectCitations() calls
    // getElementById directly on whatever root it's given (never through
    // .ownerDocument), which is what makes a fragment root safe here.
    parseHtml = html => JSDOM.fragment(html),
    readFile,
    readTitlesFile = path => fsReadFile(path, 'utf8'),
    resolveTitleInfoFn = resolveTitleInfo,
    // Merged into every call's core/retry.js options; tests pass a no-op
    // sleepFn so exhausting retries doesn't cost real backoff time.
    retryOptions = {},
    runChecksFn = runChecksOnFile,
} = {}) {
    // opts.max is left undefined by parseCliArgs when --titles-file is given
    // and --max wasn't — the titles-file branch below resolves that to "every
    // listed title" once it knows the count. An explicit --max (any branch)
    // is still validated up front, before any I/O.
    if (opts.max !== undefined && (!Number.isInteger(opts.max) || opts.max < 1)) {
        stderr.write(`sweep: --max must be a positive integer (got: ${opts.max})\n`);
        return 2;
    }
    if (!Number.isInteger(opts.concurrency) || opts.concurrency < 1) {
        stderr.write(`sweep: --concurrency must be a positive integer (got: ${opts.concurrency})\n`);
        return 2;
    }
    const fetchConcurrency = opts.fetchConcurrency ?? DEFAULT_FETCH_CONCURRENCY;
    if (!Number.isInteger(fetchConcurrency) || fetchConcurrency < 1) {
        stderr.write(`sweep: --fetch-concurrency must be a positive integer (got: ${opts.fetchConcurrency})\n`);
        return 2;
    }
    const maxConsecutiveFailures = opts.maxConsecutiveFailures ?? DEFAULT_MAX_CONSECUTIVE_FAILURES;
    if (!Number.isInteger(maxConsecutiveFailures) || maxConsecutiveFailures < 1) {
        stderr.write(`sweep: --max-consecutive-failures must be a positive integer (got: ${opts.maxConsecutiveFailures})\n`);
        return 2;
    }
    const uncitedMaxFindings = opts.uncitedMaxFindings ?? UNCITED_MAX_FINDINGS;
    if (!Number.isInteger(uncitedMaxFindings) || uncitedMaxFindings < 1) {
        stderr.write(`sweep: --uncited-max-findings must be a positive integer (got: ${opts.uncitedMaxFindings})\n`);
        return 2;
    }

    // Defaulted here rather than in the destructuring above so a real run
    // (no fetchArticle injected) resolves the REST host from --wiki instead
    // of always hitting en.wikipedia.org — the bug hostForWiki()'s comment
    // describes. A test that injects its own fetchArticle bypasses this
    // entirely, same as before.
    const fetchArticleFn = fetchArticle
        ?? (params => fetchArticleHtml(params, { host: hostForWiki(opts.wiki) }));

    // Passed to every verifyCitation()/verifyGroup() call below so the
    // model's free-text "comments" come back in the article's language
    // (core/prompts.js's withCommentLanguage()) rather than English on a
    // non-English sweep. Derived from --wiki, not --titles-file's contents —
    // a titles file has no wiki of its own, it's just a list of strings, so
    // --wiki is still how a Russian titles-file run says "these are Russian
    // titles" (also see hostForWiki()'s comment: same flag, same gap, before
    // 2026-09-13).
    const articleLangCode = langCodeForWiki(opts.wiki);

    const envVar = PROVIDER_ENV_VARS[opts.provider];
    const apiKey = envVar ? env[envVar] : undefined;
    if (envVar && !apiKey) {
        stderr.write(`sweep: ${envVar} environment variable is required for provider "${opts.provider}"\n`);
        return 2;
    }

    let candidates;
    if (opts.titlesFile) {
        // Stage 1 replaced entirely: the caller already knows which articles
        // to check, so there's nothing to select and no Wiki Replicas
        // connection to open.
        //
        // The ids still have to come from somewhere. They used to come from
        // nowhere — pageId/revisionId were left null, which meant every row a
        // --titles-file run wrote had an empty page_id, revision_id and
        // permalink. That is most of what makes the CSV shareable
        // (csv-report.js's permalink(): "a reviewer reading a row needs to
        // click through to the claim in the revision it was actually judged
        // against"), and it was silent — the reader of the CSV has no way to
        // tell a run that couldn't resolve the ids from one that never tried.
        // So resolve them up front off the Action API
        // (service/wikipedia-pageids.js), which also pins the fetch to a
        // revision instead of letting each article be read at whatever
        // "latest" meant at the moment it was fetched.
        let text;
        try {
            text = await readTitlesFile(opts.titlesFile);
        } catch (error) {
            stderr.write(`sweep: could not read --titles-file ${opts.titlesFile}: ${error.message}\n`);
            return 1;
        }
        const titles = parseTitlesFile(text);
        if (titles.length === 0) {
            stderr.write(`sweep: --titles-file ${opts.titlesFile} contains no titles\n`);
            return 2;
        }
        const max = opts.max ?? titles.length;
        const chosen = titles.slice(0, max);
        stderr.write(`sweep: loaded ${chosen.length} of ${titles.length} article(s) from ${opts.titlesFile}\n`);

        // Degrades rather than aborts: a run that can reach the REST API and
        // the model but not the Action API should still produce findings —
        // just without permalinks, which is where this branch was before.
        // Both the whole-query failure and the per-title miss are reported,
        // because "no permalinks in this CSV" is the kind of thing that has
        // to be noticed while the run is happening.
        let resolved = new Map();
        try {
            resolved = await resolveTitleInfoFn(chosen, { host: hostForWiki(opts.wiki) });
        } catch (error) {
            stderr.write(
                `sweep: WARNING — could not resolve page IDs/revisions for --titles-file: ${error.message}. ` +
                `Rows will carry no page_id, revision_id or permalink, and each article is read at its latest revision.\n`
            );
        }
        // A title that has become a #REDIRECT (the article was renamed since
        // the list was written — the normal case for a rerun of an earlier
        // batch by its stored titles) is checked under the target's title:
        // that is what the REST fetch must ask for, and what the CSV's
        // page_title should say. The listed title goes in redirected_from,
        // which is how the coverage check knows it was covered.
        candidates = [];
        const byTitle = new Map();
        for (const title of chosen) {
            const info = resolved.get(title);
            const redirectedFrom = info?.redirectedFrom ? title : null;
            const candidate = {
                pageId: info?.pageId ?? null,
                title: redirectedFrom ? info.title : title,
                revisionId: info?.revisionId ?? null,
                redirectedFrom,
            };
            if (redirectedFrom) stderr.write(`sweep: ${title} redirects to ${candidate.title}\n`);
            // Two listed titles landing on one article (a title and its old
            // name, or two old names) would check it twice and write every
            // row twice, which the structure check fails as duplicates.
            const earlier = byTitle.get(candidate.title);
            if (earlier) {
                stderr.write(
                    `sweep: ${title} is the same article as ${earlier.redirectedFrom ?? earlier.title} ` +
                    `(${candidate.title}) — checking it once\n`
                );
                continue;
            }
            byTitle.set(candidate.title, candidate);
            candidates.push(candidate);
        }
        const unresolved = candidates.filter(c => !c.pageId).map(c => c.title);
        if (unresolved.length) {
            stderr.write(
                `sweep: WARNING — ${unresolved.length} of ${candidates.length} title(s) did not resolve to a page ` +
                `(missing, moved, or misspelled?) and will have no permalink: ${unresolved.join(', ')}\n`
            );
        }
    } else {
        let replicaConnection;
        try {
            replicaConnection = await connectReplicas({ wikiDb: opts.wiki });
        } catch (error) {
            stderr.write(`sweep: could not connect to Wiki Replicas: ${error.message}\n`);
            return 1;
        }

        try {
            candidates = await selectCandidates(makeQueryFn(replicaConnection), {
                criterion: opts.criterion,
                max: opts.max ?? 5,
            });
        } catch (error) {
            stderr.write(`sweep: ${error.message}\n`);
            return 1;
        } finally {
            await replicaConnection.end();
        }
        stderr.write(`sweep: selected ${candidates.length} article(s)\n`);
    }

    // Findings are appended to the CSV as they are computed rather than
    // buffered until the end. describeHalt() below already guards the
    // in-process error case; a SIGKILL — an OOM kill, a job timeout, a closed
    // session — walks straight past it, and at a hundred articles a run is
    // long enough that losing everything to one is a real outcome rather than
    // a theoretical one.
    //
    // --resume picks such a run back up. Article granularity, read back from
    // the CSV itself rather than a sidecar file that could disagree with it:
    // whichever articles have any rows are considered done.
    //
    // The cost of reading completion off the rows themselves is that a
    // partially-written article is indistinguishable from a finished one, so
    // an article interrupted mid-flight is skipped with only the citations it
    // managed. Bounded to however many were in flight (concurrency, so a
    // handful), and it undercounts rather than duplicating. Distinguishing
    // the two would need a completion marker per article, which is a sidecar
    // by another name — deliberately not built until an undercount of that
    // size actually matters to someone.
    // Every title the run was asked for, including ones --resume skips: the
    // post-run coverage check asks which of these produced no rows at all.
    const plannedTitles = candidates.map(candidate => candidate.title);
    // processArticle() hands back only pageId/title/revisionId, so the
    // listed title a redirected candidate came from is looked up by the
    // article's (target) title when its findings are assembled.
    const redirectedFromByTitle = new Map(
        candidates.filter(c => c.redirectedFrom).map(c => [c.title, c.redirectedFrom])
    );

    // Runs the post-run checks over the finished CSV. Never throws and never
    // touches the CSV: a checker problem costs the report, not the findings.
    // Returns true when a check failed.
    async function runPostRunChecks() {
        if (opts.skipChecks) return false;
        try {
            const { result, paths } = await runChecksFn(opts.out, { titles: plannedTitles, wiki: opts.wiki });
            stderr.write(summaryLines(result, paths).map(line => `sweep: ${line}`).join('\n') + '\n');
            return result.status === 'fail';
        } catch (error) {
            stderr.write(`sweep: post-run checks could not run: ${error.message}\n`);
            return false;
        }
    }

    let resumeSkipped = 0;
    let existingCsv = null;
    if (opts.resume) {
        try {
            existingCsv = await readCsvFn(opts.out);
        } catch {
            existingCsv = null; // no file yet: --resume on a fresh run is a no-op
        }
    }
    if (existingCsv) {
        const done = csvPageTitles(existingCsv);
        const before = candidates.length;
        candidates = candidates.filter(candidate => !done.has(candidate.title));
        resumeSkipped = before - candidates.length;
        stderr.write(
            `sweep: --resume: ${resumeSkipped} article(s) already in ${opts.out}, ` +
            `${candidates.length} left to check\n`
        );
        if (candidates.length === 0) {
            stderr.write('sweep: nothing left to do\n');
            const cleanOut = cleanCsvPath(opts.out);
            try {
                await writeCleanCsvFn(opts.out, cleanOut);
                stderr.write(`sweep: wrote clean CSV to ${cleanOut}\n`);
                return (await runPostRunChecks()) ? 5 : 0;
            } catch (error) {
                stderr.write(`sweep: could not write clean CSV: ${error.message}\n`);
                return 1;
            }
        }
    } else {
        await startCsvFn(opts.out, csvHeaderLine());
    }

    let toolsDbConnection = null;
    let toolsDbQuery = null;
    if (opts.store) {
        try {
            // Reopened when it drops: one connection held for a day-long
            // sweep stored 183 findings of the November 2026 ruwiki rerun
            // and failed the next 8,679 (service/toolsdb.js).
            toolsDbConnection = await openReconnectingQuery(() => connectToolsDb(readFile ? { readFile } : {}), {
                onReconnect: (error, n) => stderr.write(`sweep: ToolsDB connection lost (${error.message}); reconnected (${n})\n`),
            });
            toolsDbQuery = toolsDbConnection.query;
        } catch (error) {
            stderr.write(`sweep: could not connect to ToolsDB: ${error.message} (pass --no-store to write the CSV only)\n`);
            return 1;
        }
    }

    // Not a warning any more (WMCS cleared unattended fetching, 2026-09-13),
    // but still worth one line: stub-vs-live is the difference between a CSV
    // of real verdicts and a CSV of SOURCE UNAVAILABLE, and the run's own log
    // is where someone reading it back looks for which one this was.
    if (opts.liveSourceFetch) {
        stderr.write(`sweep: fetching real sources via ${TOOLFORGE_SOURCE_FETCHER_BASE}.\n`);
    }
    const fetchSource = fetchSourceFn ?? (opts.liveSourceFetch ? makeLiveFetchSource(stderr) : stubFetchSource);

    const callModel = makeModelCallerFn({
        provider: opts.provider, apiKey, model: opts.model, workerBase: opts.workerBase,
    });

    // A count, not the findings themselves: each carries claim, rationale,
    // quote and severity text, and holding a whole sweep's worth (113,680 on
    // the November 2026 ruwiki rerun) only to print its length is memory the
    // run can't spare. Every finding is already in the CSV and ToolsDB.
    let findingsWritten = 0;
    const storeStats = { written: 0, failed: 0 };
    // citationsSeen -> withUrl -> fetched -> verified -> flagged -> published
    // is deliberately citation-denominated and monotonic (each stage's count
    // can only be <= the one before it), matching the parent design doc's §7
    // funnel. A group's collective check is a genuinely separate thing — one
    // extra model call per group, not one more citation — so it gets its own
    // counters below rather than being folded in, where it would let
    // "verified" or "flagged" exceed "seen" and stop meaning what a funnel
    // is supposed to mean.
    const funnel = {
        articles: 0, articlesFailed: 0,
        citationsSeen: 0, citationsWithUrl: 0, citationsFetched: 0,
        verified: 0, flagged: 0, published: 0,
        groupsChecked: 0, groupsSkipped: 0, groupsFlagged: 0,
        leadArticles: 0, leadSentences: 0, leadNotCovered: 0, leadContradicted: 0, leadUnchecked: 0,
        leadDemoted: 0,
        uncitedArticles: 0, uncitedSentences: 0, uncitedFound: 0, uncitedDropped: 0, uncitedUnchecked: 0,
        uncitedCapped: 0,
        // A call that finds nothing writes no row, so its tokens are counted
        // here or nowhere.
        uncitedCalls: 0, uncitedTokensIn: 0, uncitedTokensOut: 0,
        knowledgeArticles: 0, knowledgeClaims: 0, knowledgeDoubted: 0, knowledgeNotDoubted: 0,
        knowledgeErrors: 0, knowledgeCalls: 0, knowledgeTokensIn: 0, knowledgeTokensOut: 0,
    };
    // Severity pass tallies, by tier ('T1'...'disagreement', or 'error').
    const severityCounts = {};
    const verdictCounts = {};

    const recordVerdict = verdict => {
        verdictCounts[verdict] = (verdictCounts[verdict] || 0) + 1;
        return isFlagged(verdict);
    };

    // Every finding this phase computes is published:false (the §1
    // publication threshold doesn't exist yet — see service/finding-builder.js).
    // Counted here anyway so the funnel prints a real 0 rather than omitting
    // the column, which is the whole point of measuring the funnel now.
    const record = async finding => {
        findingsWritten++;
        if (finding.published) funnel.published++;
        await appendFindingFn(opts.out, finding);
        if (!toolsDbQuery) return;
        try {
            await upsertFinding(toolsDbQuery, finding);
            storeStats.written++;
        } catch (error) {
            // The row is already in the CSV, which is the record; a lost
            // write is backfilled from it. Halting a day-long sweep over a
            // database hiccup would cost far more than the row.
            storeStats.failed++;
            if (storeStats.failed === 1) {
                stderr.write(`sweep: ToolsDB write failed (continuing; the CSV has the row): ${error.message}\n`);
            }
        }
    };

    // core/urls.js logs one console.log per citation it examines — fine for
    // a human watching one article in devtools, noise for a batch sweep. See
    // service/run-extract.js's identical suppression for the fuller comment.
    const realLog = console.log;
    console.log = () => {};

    // Producer/pool split: a single producer coroutine drives runBatch()
    // (which fetches each article's sources fetchConcurrency at a time, one
    // per host — a separate pool from this one) and yields one task
    // per solo citation or per group; opts.concurrency worker coroutines pull
    // from that *same* async generator concurrently. Multiple concurrent
    // `for await` consumers over one shared async generator is a real,
    // verified pattern (each .next() call queues and resolves with the next
    // distinct value, in call order) — not a hand-rolled queue class, just
    // this file relying on that generator semantics.
    //
    // `halted` is checked by the producer between articles (so a fatal error
    // stops further fetching, not just further verifying — the property the
    // old fully-serial loop had for free; the one article fetched ahead is
    // aborted, see generateTasks()) and by each worker before acting on
    // a pulled task (so tasks already queued up from an already-fetched
    // article are drained without dispatching new model calls, rather than
    // processed). Tasks already in flight when halted flips are allowed to
    // finish and record normally — halting stops new dispatch, not work
    // already committed to the network.
    let halted = false;
    let haltError = null;

    // A transient failure (429/5xx/timeout/network) that outlasted
    // core/retry.js's attempts is one citation's bad luck, not proof the run
    // is broken: three sweeps in a row were halted by a single Lift Wing call
    // timing out on every attempt while the calls around it succeeded. So it
    // becomes an ERROR row, and only a run of them in a row halts. The count
    // resets only on a call that actually reached the model — a SOURCE
    // UNAVAILABLE short-circuit says nothing about whether the model is up.
    let consecutiveFailures = 0;
    let transientFailures = 0;
    let perCallFailures = 0;

    // Counts a failed model call toward the consecutive-failure breaker, and
    // trips it. Returns false when the error must halt the run on its own
    // (auth/billing, or not recognizably transient). Shared by the verdict
    // calls and the severity pass: both hit the same model service, so a run
    // of failures in either means the same thing.
    function countTransientFailure(error) {
        if (isPerCallModelFailure(error)) return true; // recorded, but not a sign the service is down
        if (error instanceof ProviderAuthError || !isRetryableError(error)) return false;
        consecutiveFailures++;
        if (consecutiveFailures >= maxConsecutiveFailures && !halted) {
            halted = true;
            haltError = new Error(
                `${consecutiveFailures} consecutive model calls failed after retrying; last error: ${error.message}`
            );
        }
        return true;
    }

    // Returns the ERROR verification to record for `error`, or null when the
    // error must halt the run: auth/billing, or anything not recognizably
    // transient (an unexpected response shape is a bug, not bad luck).
    function absorbFailure(error, fields) {
        if (!countTransientFailure(error)) return null;
        const perCall = isPerCallModelFailure(error);
        if (perCall) perCallFailures++; else transientFailures++;
        return {
            ...fields,
            verdict: 'ERROR',
            supportScore: null,
            reasonType: perCall ? perCallReasonType(error) : RETRIES_EXHAUSTED,
            rationale: perCall
                ? `Model gave no usable answer: ${error.message}`
                : `Model call failed after retrying: ${error.message}`,
            sourceQuote: null,
            quoteStatus: null,
            usage: null,
        };
    }

    // Answers "is fetch or verify the bottleneck" without guessing.
    // `fetchWaitMs` is wall-clock time the run spent with an article's tasks
    // all handed out and the next article still being fetched: the part of
    // fetching that checking did not hide (see generateTasks()'s fetch-ahead).
    // Near zero means the model is the bottleneck; a large share of the run's
    // total means fetching is. `verifyMs`/`verifyCalls` are summed across
    // opts.concurrency workers running in parallel — a sum of durations, not
    // wall-clock — so `verifyMs / verifyCalls` is a genuine average per-call
    // latency, but `verifyMs` itself is not a wall-clock figure (divide by
    // concurrency for a rough wall-clock estimate). Includes short-circuited
    // SOURCE UNAVAILABLE citations and skipped groups, which return near
    // instantly — noted where this prints, not filtered out, to keep this
    // one pass over every task instead of two.
    const timing = { fetchWaitMs: 0, verifyMs: 0, verifyCalls: 0, verifyMinMs: Infinity, verifyMaxMs: 0 };
    const runStartedAt = Date.now();

    // withRetry() (core/retry.js) already exposes onAttemptFailed for
    // exactly this — verifyCitation()/verifyGroup() already pass their
    // `retry` option straight through to it, so no changes were needed
    // there. Without this, a call that silently retried once or twice
    // before succeeding (a transient 429/5xx, or a temporary connection
    // blip now that core/retry.js retries those — see the "fetch failed"
    // fix) is indistinguishable from a call that was just genuinely slow:
    // both show up as one big number in `timing.verifyMs`. This answers
    // that directly: `backoffMs` is real sleep time paid waiting to retry,
    // separable from `verifyMs` to see how much of a slow average is
    // retry backoff versus actual model latency.
    const retryStats = { failedAttempts: 0, backoffMs: 0, callsRetried: 0 };

    // Called once per verifyCitation()/verifyGroup() call; returns the
    // onAttemptFailed handler to pass as that call's `retry` option, plus a
    // finish() to call after the call settles (success or throw) that folds
    // any retries observed into retryStats exactly once per call, not once
    // per attempt.
    function trackRetries() {
        let retried = false;
        const onAttemptFailed = ({ backoff }) => {
            retryStats.failedAttempts++;
            retryStats.backoffMs += backoff;
            retried = true;
        };
        return { onAttemptFailed, finish: () => { if (retried) retryStats.callsRetried++; } };
    }

    function recordVerifyDuration(startedAt) {
        const ms = Date.now() - startedAt;
        timing.verifyMs += ms;
        timing.verifyCalls++;
        if (ms < timing.verifyMinMs) timing.verifyMinMs = ms;
        if (ms > timing.verifyMaxMs) timing.verifyMaxMs = ms;
    }

    // Aborted once the run halts: the article being fetched ahead (below)
    // starts no new source fetch after that, though the ones in flight finish.
    const fetchAbort = new AbortController();

    async function* generateTasks() {
        // Fetch ahead: the next article's fetch starts as soon as this one's
        // is done, so its sources come in while this article's citations are
        // checked. It used to start only once every task of this article had
        // been taken by a worker, which with one worker (the scheduled jobs'
        // setting until 2026-12-12) meant fetching and checking never
        // overlapped at all: a sweep's time was the sum of the two rather
        // than the larger. One article ahead, not more: it bounds the extra
        // memory to one article's sources.
        //
        // Halting is still checked before each article is taken. What it can
        // no longer prevent is the one fetch already started ahead; that one
        // is aborted (runBatch's signal: no new source fetches) and its
        // result dropped. Driving runBatch's iterator by hand rather than with
        // for-await-of is what keeps that to one article.
        const articles = runBatch(candidates, {
            parseHtml, fetchArticle: fetchArticleFn, fetchSource, langCode: articleLangCode, fetchConcurrency,
            signal: fetchAbort.signal,
        });
        let ahead = articles.next();
        const stop = () => {
            fetchAbort.abort();
            // Never awaited now, so a failure in it must not surface as an
            // unhandled rejection after the run has stopped.
            ahead.catch(() => {});
        };
        while (true) {
            if (halted) { stop(); return; }
            const waitStartedAt = Date.now();
            const { value: article, done } = await ahead;
            timing.fetchWaitMs += Date.now() - waitStartedAt;
            if (done) return;
            if (halted) { stop(); return; }
            ahead = articles.next();

            funnel.articles++;
            if (article.outcome !== ARTICLE_OUTCOMES.OK) {
                funnel.articlesFailed++;
                // Name it. This used to increment the counter and move on,
                // which meant an article could contribute zero rows to a
                // sweep with no trace beyond a number printed hours later at
                // the end — and the bigger the article, the likelier it is to
                // hit the REST timeout, so the ones that vanish silently are
                // the ones that matter most. A real case: "Timeline of the
                // 2026 Iran war" produced 1223 rows in one run of a
                // 100-article batch and 0 in the next, and nothing in the log
                // said which article was missing or why.
                // service/run-extract.js has always reported this per article.
                stderr.write(
                    `sweep: skipped ${article.title} — ${article.outcome}`
                    + (article.fetchStatus ? ` (HTTP ${article.fetchStatus})` : '')
                    + (article.error ? `: ${article.error}` : '')
                    + '\n'
                );
                continue;
            }

            const wikiCandidate = {
                wiki: opts.wiki, pageId: article.pageId, title: article.title, revisionId: article.revisionId,
                redirectedFrom: redirectedFromByTitle.get(article.title) ?? null,
                isBlp: isBlpByCategories(article.categories, opts.wiki),
            };
            const { solos, groups } = splitCitations(article.citations);
            // A group member's own finding is judged on its source alone, so
            // a sibling source that couldn't be fetched leaves its "absent"
            // subclaims unproven, the same as for the group's combined one.
            const unreadGroups = new Set(groups.filter(groupHasUnreadSource).map(members => members[0].groupId));
            // Demotion applies only where a lead check runs: without one, a
            // demoted lead citation would be a real failure with nothing to
            // report it instead.
            const leadChecked = Boolean(opts.leadCheck && article.lead?.body?.text && article.lead.sentences.length);

            // A group's combined check waits for its members' own checks: a
            // source its own check found no text behind (an error page, a
            // paywall preview) is unread for the group too
            // (core/groups.js's isJudgedUnavailable()). Every member's solo
            // task is yielded before its group's, so by the time a worker
            // takes the group task, each member is already running or done:
            // the wait can't deadlock, at any --concurrency.
            const ownChecks = new Map(groups.flatMap(members => firstPerFootnote(members).map(m => [m, settleable()])));
            // --knowledge-check: the article's flagged findings are held
            // here instead of recorded, and checked together (and then
            // recorded) by one 'knowledge' task once every citation and
            // group task of the article has settled. Yielded after them, so
            // by the time a worker takes it they are all taken: no deadlock.
            const knowledge = opts.knowledgeCheck
                ? { held: [], settles: [], opening: article.uncited?.opening ?? '' }
                : null;
            const settle = () => {
                if (!knowledge) return null;
                const s = settleable();
                knowledge.settles.push(s.promise);
                return s;
            };
            for (const citation of [...solos, ...groups.flatMap(firstPerFootnote)]) {
                funnel.citationsSeen++;
                if (citation.url) funnel.citationsWithUrl++;
                if (citation.source?.content) funnel.citationsFetched++;
                // Fetch-level only: a member's own finding is ranked as soon
                // as it is verified, before its siblings' verdicts are in.
                const unreadSources = citation.groupSize > 1 && unreadGroups.has(citation.groupId);
                yield { kind: 'solo', wikiCandidate, citation, unreadSources, leadChecked, ownCheck: ownChecks.get(citation) ?? null, knowledge, settled: settle() };
            }
            for (const members of groups) {
                yield {
                    kind: 'group', wikiCandidate, members, leadChecked,
                    ownChecks: firstPerFootnote(members).map(m => ownChecks.get(m).promise),
                    knowledge, settled: settle(),
                };
            }
            if (leadChecked) yield { kind: 'lead', wikiCandidate, lead: article.lead };
            if (opts.uncitedCheck && article.uncited?.sentences?.length) {
                yield { kind: 'uncited', wikiCandidate, uncited: article.uncited };
            }
            if (knowledge && knowledge.settles.length) yield { kind: 'knowledge', wikiCandidate, knowledge };
        }
    }

    // The severity pass for one flagged finding, or null when it doesn't
    // apply. Never throws: the verdict it ranks is already paid for and is
    // recorded either way, so a failure here only leaves the finding
    // unranked. Same failure policy as the verdict call — a transient failure
    // that outlasted its retries is recorded (severity_error
    // retries_exhausted) and counts toward --max-consecutive-failures; an
    // auth/billing or non-transient error halts the run after this finding.
    async function rankFinding({ claimText, sourceInfo, sourceTruncated, unreadSources = false, verification, wikiCandidate, context, leadDemoted = false }) {
        if (!opts.severity || !needsSeverity(verification) || leadDemoted) return null;
        const { onAttemptFailed, finish } = trackRetries();
        let severity;
        try {
            severity = await assessSeverity({
                claimText, sourceInfo, sourceTruncated, unreadSources, verification,
                articleTitle: wikiCandidate.title,
                sectionTitle: context?.sectionTitle ?? null,
                paragraphText: context?.paragraphText ?? null,
            }, { callModel, retry: { ...retryOptions, onAttemptFailed } });
        } catch (error) {
            if (countTransientFailure(error)) {
                severity = { tier: null, subclaims: null,
                    error: isPerCallModelFailure(error) ? perCallReasonType(error) : RETRIES_EXHAUSTED };
            } else {
                if (!halted) { halted = true; haltError = error; }
                severity = { tier: null, subclaims: null, error: 'halted' };
            }
        } finally {
            finish();
        }
        const key = severity.tier ?? 'error';
        severityCounts[key] = (severityCounts[key] || 0) + 1;
        if (severity.usage) {
            consecutiveFailures = 0;
            await sleep(opts.delayMs);
        }
        return severity;
    }

    // Whether a citation finding is demoted (core/lead.js): in lead prose, in
    // an article that gets a lead check, and partial or an omission.
    function demotes(task, citation, verification) {
        const demoted = Boolean(task.leadChecked && citation?.inLead
            && isLeadDemotedVerdict(verification.verdict, verification.reasonType));
        if (demoted) funnel.leadDemoted++;
        return demoted;
    }

    // The lead check for one article: every lead sentence against its body,
    // one row per sentence. A failed call is recorded on its sentences under
    // the same policy as a citation's (retries_exhausted and the
    // consecutive-failure breaker; per-call failures recorded and passed
    // over); an auth/billing or non-transient error halts the run.
    async function checkLead(task) {
        const verifyStartedAt = Date.now();
        const { onAttemptFailed, finish } = trackRetries();
        let run;
        try {
            run = await verifyLead(task.lead, {
                callModel,
                articleTitle: task.wikiCandidate.title,
                chunkSize: leadChunkSize(opts.provider),
                retry: { ...retryOptions, onAttemptFailed },
                articleLangCode,
                // --delay-ms applies between a lead check's calls as between
                // any other two model calls.
                pause: () => sleep(opts.delayMs),
                onChunkError: error => {
                    if (!countTransientFailure(error)) return null;
                    const perCall = isPerCallModelFailure(error);
                    if (perCall) perCallFailures++; else transientFailures++;
                    return perCall ? perCallReasonType(error) : RETRIES_EXHAUSTED;
                },
            });
        } catch (error) {
            if (!halted) { halted = true; haltError = error; }
            return;
        } finally {
            recordVerifyDuration(verifyStartedAt);
            finish();
        }
        funnel.leadArticles++;
        if (run.results.some(r => r.verdict)) {
            consecutiveFailures = 0;
            await sleep(opts.delayMs);
        }
        for (const result of run.results) {
            funnel.leadSentences++;
            if (result.outcome === LEAD_OUTCOMES.NOT_COVERED) funnel.leadNotCovered++;
            else if (result.outcome === LEAD_OUTCOMES.CONTRADICTED) funnel.leadContradicted++;
            else if (!result.verdict) funnel.leadUnchecked++;
            await record(assembleLeadFinding({
                candidate: task.wikiCandidate, result,
                provider: opts.provider, model: opts.model, promptVersion: run.promptVersion,
            }));
        }
    }

    // The uncited-text check for one article: its uncited body sentences
    // against the model's knowledge, one row per finding kept (and one ERROR
    // row per sentence a failed call left unchecked). Same failure policy as
    // checkLead().
    async function checkUncited(task) {
        const verifyStartedAt = Date.now();
        const { onAttemptFailed, finish } = trackRetries();
        let run;
        try {
            run = await verifyUncited(task.uncited, {
                callModel,
                articleTitle: task.wikiCandidate.title,
                chunkSize: uncitedChunkSize(opts.provider),
                maxFindings: uncitedMaxFindings,
                retry: { ...retryOptions, onAttemptFailed },
                articleLangCode,
                // --delay-ms applies between its calls, as for the lead check.
                pause: () => sleep(opts.delayMs),
                onChunkError: error => {
                    if (!countTransientFailure(error)) return null;
                    const perCall = isPerCallModelFailure(error);
                    if (perCall) perCallFailures++; else transientFailures++;
                    return perCall ? perCallReasonType(error) : RETRIES_EXHAUSTED;
                },
            });
        } catch (error) {
            if (!halted) { halted = true; haltError = error; }
            return;
        } finally {
            recordVerifyDuration(verifyStartedAt);
            finish();
        }
        funnel.uncitedArticles++;
        funnel.uncitedSentences += run.checked;
        funnel.uncitedFound += run.findings.length;
        funnel.uncitedDropped += run.dropped;
        funnel.uncitedUnchecked += run.unchecked.length;
        if (task.uncited.capped) funnel.uncitedCapped++;
        funnel.uncitedCalls += run.calls;
        funnel.uncitedTokensIn += run.usage.input;
        funnel.uncitedTokensOut += run.usage.output;
        if (run.checked > 0) {
            consecutiveFailures = 0;
            await sleep(opts.delayMs);
        }
        for (const result of [...run.findings, ...run.unchecked]) {
            await record(assembleUncitedFinding({
                candidate: task.wikiCandidate, result,
                provider: opts.provider, model: opts.model, promptVersion: run.promptVersion,
            }));
        }
    }

    // A finding --knowledge-check will look at is held for its article's
    // 'knowledge' task, which records it; anything else is recorded now.
    async function recordOrHold(task, finding, citation) {
        if (task.knowledge && !finding.leadDemoted && isFlagged(finding.verdict)) {
            task.knowledge.held.push({
                finding,
                claim: {
                    key: task.knowledge.held.length,
                    claimText: citation.claimText,
                    sectionTitle: citation.sectionTitle ?? null,
                    paragraphText: citation.paragraphText ?? null,
                },
            });
            return;
        }
        await record(finding);
    }

    // The knowledge check for one article's held flagged findings, then their
    // rows. Waits for every citation and group task of the article first. A
    // halted run, or a check that failed as a whole, still records every
    // held finding (without a result): the verdicts are already paid for.
    // Same failure policy as checkUncited().
    async function checkKnowledge(task) {
        await Promise.all(task.knowledge.settles);
        const { held, opening } = task.knowledge;
        if (held.length === 0) return;
        let run = null;
        if (!halted) {
            const verifyStartedAt = Date.now();
            const { onAttemptFailed, finish } = trackRetries();
            try {
                run = await verifyKnowledge(held.map(h => h.claim), {
                    callModel,
                    articleTitle: task.wikiCandidate.title,
                    opening,
                    chunkSize: uncitedChunkSize(opts.provider),
                    retry: { ...retryOptions, onAttemptFailed },
                    articleLangCode,
                    pause: () => sleep(opts.delayMs),
                    onChunkError: error => {
                        if (!countTransientFailure(error)) return null;
                        const perCall = isPerCallModelFailure(error);
                        if (perCall) perCallFailures++; else transientFailures++;
                        return perCall ? perCallReasonType(error) : RETRIES_EXHAUSTED;
                    },
                });
            } catch (error) {
                if (!halted) { halted = true; haltError = error; }
            } finally {
                recordVerifyDuration(verifyStartedAt);
                finish();
            }
        }
        if (run) {
            funnel.knowledgeArticles++;
            funnel.knowledgeCalls += run.calls;
            funnel.knowledgeTokensIn += run.usage.input;
            funnel.knowledgeTokensOut += run.usage.output;
            if ([...run.results.values()].some(r => r.outcome !== KNOWLEDGE_OUTCOMES.ERROR)) {
                consecutiveFailures = 0;
                await sleep(opts.delayMs);
            }
        }
        for (const { finding, claim } of held) {
            const result = run?.results.get(claim.key) ?? null;
            if (result) {
                funnel.knowledgeClaims++;
                if (result.outcome === KNOWLEDGE_OUTCOMES.DOUBTED) funnel.knowledgeDoubted++;
                else if (result.outcome === KNOWLEDGE_OUTCOMES.NOT_DOUBTED) funnel.knowledgeNotDoubted++;
                else funnel.knowledgeErrors++;
            }
            await record(withKnowledge(finding, result, run?.promptVersion));
        }
    }

    async function worker(tasks) {
        for await (const task of tasks) {
            try {
                if (task.kind === 'knowledge') {
                    await checkKnowledge(task);
                    continue;
                }
                if (halted) {
                    // Drain without dispatching new model calls, but release any
                    // group task already waiting on this one.
                    task.ownCheck?.resolve();
                    continue;
                }

                if (task.kind === 'solo') {
                    let verification;
                    const verifyStartedAt = Date.now();
                    const { onAttemptFailed, finish } = trackRetries();
                    try {
                        verification = await verifyCitation(task.citation.claimText, task.citation.source, {
                            callModel, retry: { ...retryOptions, onAttemptFailed }, articleLangCode,
                            citationText: task.citation.referenceText, sourceUrl: task.citation.url,
                        });
                    } catch (error) {
                        verification = absorbFailure(error, { fetchStatus: task.citation.source?.status ?? null });
                        if (!verification && !halted) { halted = true; haltError = error; }
                    } finally {
                        recordVerifyDuration(verifyStartedAt);
                        finish();
                        if (task.ownCheck) {
                            task.citation.judgedUnavailable = isJudgedUnavailable(verification?.verdict);
                            task.ownCheck.resolve();
                        }
                    }
                    if (!verification) continue;
                    if (verification.usage) {
                        consecutiveFailures = 0;
                        funnel.verified++;
                        await sleep(opts.delayMs);
                    }
                    if (recordVerdict(verification.verdict)) funnel.flagged++;
                    const leadDemoted = demotes(task, task.citation, verification);

                    const content = task.citation.source?.content ?? null;
                    const severity = await rankFinding({
                        claimText: task.citation.claimText,
                        sourceInfo: content,
                        sourceTruncated: Boolean(content?.includes('\nTruncated: true')),
                        unreadSources: task.unreadSources,
                        verification, wikiCandidate: task.wikiCandidate, context: task.citation, leadDemoted,
                    });

                    await recordOrHold(task, assembleFinding({
                        candidate: task.wikiCandidate, citation: task.citation, verification,
                        provider: opts.provider, model: opts.model, promptVersion: PROMPT_VERSION,
                        severity, leadDemoted,
                    }), task.citation);
                } else if (task.kind === 'group') {
                    let verification;
                    const verifyStartedAt = Date.now();
                    const { onAttemptFailed, finish } = trackRetries();
                    await Promise.all(task.ownChecks);
                    if (halted) continue;
                    try {
                        verification = await verifyGroup(task.members, {
                            callModel, retry: { ...retryOptions, onAttemptFailed }, articleLangCode,
                        });
                    } catch (error) {
                        verification = absorbFailure(error, {
                            skipped: false,
                            groupId: task.members[0].groupId,
                            memberCitationNumbers: task.members.map(m => m.citationNumber),
                        });
                        if (!verification && !halted) { halted = true; haltError = error; }
                    } finally {
                        recordVerifyDuration(verifyStartedAt);
                        finish();
                    }
                    if (!verification) continue;
                    funnel.groupsChecked++;
                    if (verification.skipped) { funnel.groupsSkipped++; continue; }
                    if (verification.usage) {
                        consecutiveFailures = 0;
                        await sleep(opts.delayMs);
                    }
                    if (recordVerdict(verification.verdict)) funnel.groupsFlagged++;
                    const leadDemoted = demotes(task, task.members[0], verification);

                    const severity = await rankFinding({
                        claimText: task.members[0].claimText,
                        // The same assembled text verifyGroup() judged.
                        sourceInfo: assembleGroupText(task.members),
                        sourceTruncated: task.members.some(m => m.source?.content?.includes('\nTruncated: true')),
                        unreadSources: groupHasUnreadSource(task.members),
                        verification, wikiCandidate: task.wikiCandidate, context: task.members[0], leadDemoted,
                    });

                    await recordOrHold(task, assembleGroupFinding({
                        candidate: task.wikiCandidate, members: task.members, verification,
                        provider: opts.provider, model: opts.model, promptVersion: PROMPT_VERSION,
                        severity, leadDemoted,
                    }), task.members[0]);
                } else if (task.kind === 'lead') {
                    await checkLead(task);
                } else if (task.kind === 'uncited') {
                    await checkUncited(task);
                }
            } finally {
                // Releases the article's knowledge task, whatever this one did.
                task.settled?.resolve();
            }
        }
    }

    try {
        // One shared source cache across the whole sweep, not per article —
        // the same reason service/claim-extractor.js's own header gives:
        // "one source is often cited across many articles."
        const tasks = generateTasks();
        await Promise.all(Array.from({ length: opts.concurrency }, () => worker(tasks)));
    } finally {
        console.log = realLog;
        if (toolsDbConnection) await toolsDbConnection.end();
    }

    // Computed after every worker has drained, not at the moment haltError
    // was set — other workers may have finished and recorded findings
    // concurrently between the failure and the pool actually stopping, so
    // findingsWritten here is the true final count, not a lower bound.
    const haltCode = haltError ? describeHalt(stderr, opts.provider, haltError, findingsWritten) : null;

    const cleanOut = cleanCsvPath(opts.out);
    let cleanError = null;
    try {
        await writeCleanCsvFn(opts.out, cleanOut);
    } catch (error) {
        cleanError = error;
        stderr.write(`sweep: could not write clean CSV: ${error.message}\n`);
    }

    stderr.write(
        `sweep: done. ${funnel.articles} article(s) (${funnel.articlesFailed} failed/no citations), ` +
        `${funnel.citationsSeen} citation(s) seen -> ${funnel.citationsWithUrl} had a URL -> ` +
        `${funnel.citationsFetched} fetched -> ${funnel.verified} verified -> ${funnel.flagged} flagged -> ` +
        `${funnel.published} published.\n` +
        `sweep: adjacent-citation groups: ${funnel.groupsChecked} checked, ${funnel.groupsSkipped} skipped ` +
        `(<=1 usable source), ${funnel.groupsFlagged} flagged.\n` +
        `sweep: verdicts: ${JSON.stringify(verdictCounts)}\n` +
        (opts.severity ? `sweep: severity tiers: ${JSON.stringify(severityCounts)}\n` : '') +
        (opts.leadCheck
            ? `sweep: lead check: ${funnel.leadSentences} lead sentence(s) in ${funnel.leadArticles} article(s) -> ` +
              `${funnel.leadNotCovered} not covered in the body, ${funnel.leadContradicted} contradicting it, ` +
              `${funnel.leadUnchecked} unchecked; ${funnel.leadDemoted} lead citation verdict(s) demoted.\n`
            : '') +
        (opts.uncitedCheck
            ? `sweep: uncited check: ${funnel.uncitedSentences} uncited sentence(s) in ${funnel.uncitedArticles} article(s) -> ` +
              `${funnel.uncitedFound} finding(s) kept, ${funnel.uncitedDropped} past the per-article limit, ` +
              `${funnel.uncitedUnchecked} unchecked; ${funnel.uncitedCapped} article(s) had more than the sentence cap; ` +
              `${funnel.uncitedCalls} call(s), ${funnel.uncitedTokensIn} tokens in, ${funnel.uncitedTokensOut} out.\n`
            : '') +
        (opts.knowledgeCheck
            ? `sweep: knowledge check: ${funnel.knowledgeClaims} flagged finding(s) in ${funnel.knowledgeArticles} article(s) -> ` +
              `${funnel.knowledgeDoubted} doubted, ${funnel.knowledgeNotDoubted} not doubted, ${funnel.knowledgeErrors} unchecked; ` +
              `${funnel.knowledgeCalls} call(s), ${funnel.knowledgeTokensIn} tokens in, ${funnel.knowledgeTokensOut} out.
`
            : '') +
        `sweep: wrote ${findingsWritten} finding(s) to ${opts.out}` +
        `${toolsDbQuery ? ` and ${storeStats.written} to ToolsDB` : ''}` +
        `${resumeSkipped ? ` (${resumeSkipped} article(s) skipped as already done)` : ''}.\n` +
        (storeStats.failed
            ? `sweep: ${storeStats.failed} ToolsDB write(s) failed; backfill them with `
              + `node service/run-import-findings.js ${opts.out} --wiki ${opts.wiki}\n`
            : '')
    );
    if (!cleanError) stderr.write(`sweep: wrote clean CSV to ${cleanOut}.\n`);
    const totalMs = Date.now() - runStartedAt;
    stderr.write(
        `sweep: timing — ${(totalMs / 1000).toFixed(3)}s from the first article to the last finding, ` +
        `${(timing.fetchWaitMs / 1000).toFixed(3)}s of it (${totalMs ? Math.round(100 * timing.fetchWaitMs / totalMs) : 0}%) ` +
        `waiting on article fetches that checking did not overlap (up to ${fetchConcurrency} source(s) fetched at once; ` +
        `the next article is fetched while this one is checked). ` +
        `verify: ${timing.verifyCalls} call(s), ${(timing.verifyMs / 1000).toFixed(3)}s summed across ` +
        `${opts.concurrency} concurrent worker(s) (~${timing.verifyCalls ? (timing.verifyMs / timing.verifyCalls).toFixed(0) : 0}ms/call avg, ` +
        `min ${timing.verifyCalls ? timing.verifyMinMs : 0}ms, max ${timing.verifyMaxMs}ms; ` +
        `includes near-instant short-circuited/skipped tasks, which pull the average and min down).\n`
    );
    const refusals = fetchSource.hostGate?.refusalStats?.() ?? new Map();
    if (refusals.size) {
        stderr.write(
            `sweep: hosts that refused connections or answered 429 until the sweep paused sending to them: ` +
            [...refusals].map(([host, s]) => `${host} (${s.trips} time(s); ${s.notAttempted} request(s) not sent)`).join(', ') +
            `. Their archived citations were checked against the live URL where it answered.\n`
        );
    }
    stderr.write(
        `sweep: retries — ${retryStats.failedAttempts} failed attempt(s) across ${retryStats.callsRetried} call(s) ` +
        `retried at least once, ${(retryStats.backoffMs / 1000).toFixed(3)}s spent sleeping in backoff. This time is ` +
        `already included in the verify total above — a high number here means a slow verify average may be ` +
        `mostly retry backoff, not model latency.\n`
    );
    if (transientFailures) {
        stderr.write(
            `sweep: ${transientFailures} model call(s) still failed after retrying and were recorded as ERROR ` +
            `(reason_type ${RETRIES_EXHAUSTED}); --resume will not retry them.\n`
        );
    }

    if (perCallFailures) {
        stderr.write(
            `sweep: ${perCallFailures} model call(s) gave no usable answer (output budget exhausted or empty ` +
            `response) and were recorded as ERROR (reason_type ${OUTPUT_BUDGET_EXHAUSTED} / ${EMPTY_RESPONSE}); ` +
            `--resume will not retry them.\n`
        );
    }

    const checksFailed = await runPostRunChecks();
    return haltCode ?? (cleanError ? 1 : (checksFailed ? 5 : 0));
}

// Reports why the run halted. The worker halts on ProviderAuthError, on any
// error core/retry.js doesn't recognize as transient, and on a run of
// --max-consecutive-failures transient failures in a row; a lone transient
// failure is recorded as an ERROR row instead (see absorbFailure()).
//
// Every one of those used to halt, on the reasoning that an error surviving 5
// attempts is not a blip. In practice one Lift Wing call timing out on every
// attempt (~316s each time) halted three large sweeps while the calls around
// it succeeded — hence the consecutive-failure breaker. The halt path itself
// exists because an uncaught error once crashed the process before the CSV
// write at the bottom of runSweep() ran, discarding every finding.
function describeHalt(stderr, provider, error, writtenSoFar) {
    if (error instanceof ProviderAuthError) {
        stderr.write(
            `sweep: halting — ${provider} returned an auth/billing error (${error.status ?? '?'}): ${error.message}\n` +
            `sweep: ${writtenSoFar} finding(s) computed so far are already written to the CSV.\n`
        );
        return 3;
    }
    stderr.write(
        `sweep: halting — unrecoverable error calling ${provider}: ${error.message}\n` +
        `sweep: ${writtenSoFar} finding(s) computed so far are already written to the CSV.\n`
    );
    return 4;
}

export async function main(argv, io = {}) {
    const opts = parseCliArgs(argv);
    if (opts.help) {
        (io.stdout ?? process.stdout).write(HELP_TEXT);
        return 0;
    }
    return runSweep(opts, io);
}

if (import.meta.url === `file://${process.argv[1]}`) {
    main(process.argv).then(code => process.exit(code));
}
