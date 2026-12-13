#!/usr/bin/env node
// Runnable validation script for pipeline stages 1-3: selects candidate
// articles from Wiki Replicas, fetches each one's real rendered HTML from the
// Wikipedia REST API, extracts its citations and claims, and (opt-in only)
// fetches the cited sources via the tf-source-fetcher Toolforge tool
// (https://github.com/alex-o-748/tf-source-fetcher).
//
// Stage 3 defaults to a stub. Pass --live-source-fetch to fetch real sources
// via tf-source-fetcher. That needs no clearance: WMCS cleared unattended
// fetching of third-party publisher URLs from Toolforge (confirmed by the
// maintainer, 2026-09-13), closing the last open part of docs/design-plans/
// 2026-08-24-csv-deliverable-and-component-names.md's G3. The flag stays
// opt-in because this runner's job is the citations/URLs/fetched/failed
// funnel, which the stub reports just as well without spending anyone's
// bandwidth. Every other run stays stubbed.
//
// Usage (on a Toolforge bastion, inside the tool account):
//   node service/run-extract.js
//   node service/run-extract.js --criterion citation-needed --max 5
//   node service/run-extract.js --live-source-fetch --max 1

import { JSDOM } from 'jsdom';
import { parseArgs } from 'node:util';
import { openReplicaConnection, makeQueryFn } from './replicas.js';
import { selectCandidates, CRITERIA } from './article-picker.js';
import { runBatch, ARTICLE_OUTCOMES } from './claim-extractor.js';
import { fetchArticleHtml, hostForWiki, langCodeForWiki } from '../core/wikipedia.js';
import { fetchSourceContent, STUB_FETCH_ERROR } from '../core/worker.js';
import { createHostGate, DEFAULT_FETCH_CONCURRENCY } from './host-pool.js';

// Same contract, same query shape (?fetch=&page=), same Google-Books-skip and
// Wayback-fallback behavior as the reference Cloudflare Worker proxy — see
// that repo's README ("Behavior carried over from the reference Worker").
const TOOLFORGE_SOURCE_FETCHER_BASE = 'https://source-fetcher.toolforge.org';

function parseCliArgs(argv) {
    const { values } = parseArgs({
        args: argv.slice(2),
        options: {
            criterion:        { type: 'string', default: 'failed-verification' },
            wiki:             { type: 'string', default: 'enwiki' },
            max:              { type: 'string', default: '3' },
            'live-source-fetch': { type: 'boolean', default: false },
            'fetch-concurrency': { type: 'string', default: String(DEFAULT_FETCH_CONCURRENCY) },
            help:             { type: 'boolean', short: 'h', default: false },
        },
        strict: true,
    });

    return {
        help: values.help,
        criterion: values.criterion,
        wiki: values.wiki,
        max: Number(values.max),
        liveSourceFetch: values['live-source-fetch'],
        fetchConcurrency: Number(values['fetch-concurrency']),
    };
}

const HELP_TEXT = `usage: node service/run-extract.js [options]

Selects candidate articles from Wiki Replicas, fetches each one's real
rendered HTML, and extracts its citations and claims. Source fetching (stage
3) is stubbed by default — pass --live-source-fetch to fetch real sources via
tf-source-fetcher. WMCS cleared unattended fetching from Toolforge on
2026-09-13; the flag stays opt-in because the funnel this runner prints reads
the same either way, not because anything is blocked.

Options:
  --criterion <name>  Selection criterion. One of: ${Object.keys(CRITERIA).join(', ')}
                       (default: failed-verification)
  --wiki <db>          Wiki database name, e.g. enwiki, frwiki (default: enwiki)
  --max <n>            Maximum articles to process (default: 3)
  --live-source-fetch  Fetch real sources via tf-source-fetcher instead of the
                        stub. Manual smoke-test use only (see above).
  --fetch-concurrency <n>
                       Sources to fetch at once, never two to one host
                        (default: ${DEFAULT_FETCH_CONCURRENCY}; 1 = serial). Same as run-sweep.js's.
  --help, -h           Show this help and exit.
`;

// JSDOM.fragment() parses without building a full Window/browsing context
// (CSSOM, timers, navigator, ...) -- new JSDOM(html).window leaks several MB
// per article that global.gc() never reclaims, which OOMs a run processing
// hundreds of candidates in one process. core/citations.js's
// collectCitations() calls getElementById directly on whatever root it's
// given (never through .ownerDocument), which is what makes a fragment root
// safe here.
const parseHtml = html => JSDOM.fragment(html);

// Stage 3 stand-in. Every citation with a URL will resolve to
// unavailableReason "fetch_failed" carrying this message, which is accurate —
// it genuinely was not fetched — rather than a real failure.
async function stubFetchSource() {
    return {
        content: null,
        status: null,
        error: STUB_FETCH_ERROR,
    };
}

// One gate per run, as in service/run-sweep.js: no two requests in flight to
// one host, the Wayback fallback's included, and none to a host that keeps
// refusing connections.
function makeLiveFetchSource() {
    const hostGate = createHostGate({
        onRefusalTrip: (host, refusals, cooldownMs) => process.stderr.write(
            `${host} refused or rate-limited ${refusals} request(s) in a row; not fetching from it for ` +
            `${Math.round(cooldownMs / 1000)}s\n`
        ),
    });
    return (url, pageNum) =>
        fetchSourceContent(url, pageNum, { workerBase: TOOLFORGE_SOURCE_FETCHER_BASE, hostGate });
}

function describeSource(source) {
    if (source.content) {
        const cached = source.cached ? ', cached' : '';
        return `fetched, ${source.content.length} chars (status ${source.status}${cached})`;
    }
    return `unavailable (${source.unavailableReason}, status ${source.status}): ${source.error}`;
}

// What the lead check (core/lead-check.js) would read for this article: how
// many lead sentences, and how much body. An article with no body gets no
// lead check, and its lead citations are not demoted.
export function describeLead(lead) {
    if (!lead) return null;
    const { sentences, body } = lead;
    if (!body.text) return `lead: ${sentences.length} sentence(s); no body, so no lead check`;
    const cut = body.truncated ? `, cut from ${body.totalChars}` : '';
    return `lead: ${sentences.length} sentence(s) against a body of ${body.chars} chars in ${body.sections.length} section(s)${cut}`;
}

// What the uncited-text check (core/uncited-check.js) would read: how many
// sentences no citation covers, outside the lead.
export function describeUncited(uncited) {
    if (!uncited) return null;
    const where = uncited.usesLead ? ' (no headings, so the whole article)' : '';
    const cap = uncited.capped ? `, ${uncited.sentences.length} checked under the cap` : '';
    return `uncited: ${uncited.total} sentence(s) in ${uncited.paragraphs.length} paragraph(s)${where}${cap}`;
}

function printArticle(result) {
    process.stdout.write(`## ${result.title} (page ${result.pageId}, rev ${result.revisionId})\n`);
    process.stdout.write(`outcome: ${result.outcome}\n`);

    if (result.outcome === ARTICLE_OUTCOMES.FETCH_FAILED) {
        process.stdout.write(`  article fetch failed (status ${result.fetchStatus}): ${result.error}\n\n`);
        return { citations: 0, withUrl: 0, fetched: 0, failed: 0, leadSentences: 0, leadCitations: 0, uncitedSentences: 0 };
    }
    const leadLine = describeLead(result.lead);
    if (leadLine) process.stdout.write(`  ${leadLine}\n`);
    const leadSentences = result.lead && result.lead.body.text ? result.lead.sentences.length : 0;
    const uncitedLine = describeUncited(result.uncited);
    if (uncitedLine) process.stdout.write(`  ${uncitedLine}\n`);
    const uncitedSentences = result.uncited ? result.uncited.total : 0;
    if (result.outcome === ARTICLE_OUTCOMES.NO_CITATIONS) {
        process.stdout.write(`  no citations extracted\n\n`);
        return { citations: 0, withUrl: 0, fetched: 0, failed: 0, leadSentences, leadCitations: 0, uncitedSentences };
    }

    // Skipped citations (claim too short to check) are never fetched, so
    // they stay out of the fetch funnel rather than reading as failures.
    const skipped = result.citations.filter(c => c.skipReason).length;
    const withUrlCitations = result.citations.filter(c => c.url && !c.skipReason);
    const fetched = withUrlCitations.filter(c => c.source.content).length;
    const failed = withUrlCitations.length - fetched;
    const withUrl = withUrlCitations.length;
    const leadCitations = result.citations.filter(c => c.inLead).length;
    process.stdout.write(`  citations: ${result.citations.length} (${withUrl} with a fetchable URL${skipped ? `, ${skipped} skipped: claim too short` : ''}${leadCitations ? `, ${leadCitations} in the lead` : ''})\n`);
    if (withUrl > 0) {
        process.stdout.write(`  sources: ${fetched} fetched, ${failed} failed (of ${withUrl} attempted)\n`);
    }

    for (const c of result.citations.slice(0, 2)) {
        const claim = c.claimText.length > 100 ? `${c.claimText.slice(0, 100)}…` : c.claimText;
        process.stdout.write(`  [${c.citationNumber}] ${claim}\n`);
        process.stdout.write(`      url: ${c.url || '(none)'}\n`);
        if (c.url) {
            process.stdout.write(`      source: ${describeSource(c.source)}\n`);
        }
    }
    process.stdout.write('\n');

    return { citations: result.citations.length, withUrl, fetched, failed, leadSentences, leadCitations, uncitedSentences };
}

async function main(argv) {
    const opts = parseCliArgs(argv);
    if (opts.help) {
        process.stdout.write(HELP_TEXT);
        return 0;
    }
    if (!Number.isInteger(opts.max) || opts.max < 1) {
        process.stderr.write(`error: --max must be a positive integer (got: ${opts.max})\n`);
        return 2;
    }
    if (!Number.isInteger(opts.fetchConcurrency) || opts.fetchConcurrency < 1) {
        process.stderr.write(`error: --fetch-concurrency must be a positive integer (got: ${opts.fetchConcurrency})\n`);
        return 2;
    }

    let connection;
    try {
        connection = await openReplicaConnection({ wikiDb: opts.wiki });
    } catch (error) {
        process.stderr.write(`error: could not connect to Wiki Replicas: ${error.message}\n`);
        return 1;
    }

    let candidates;
    try {
        candidates = await selectCandidates(makeQueryFn(connection), {
            criterion: opts.criterion,
            max: opts.max,
        });
    } catch (error) {
        process.stderr.write(`error: ${error.message}\n`);
        return 1;
    } finally {
        // Done with Replicas before the (slower, external) REST fetches begin
        // — no reason to hold the DB connection open across them.
        await connection.end();
    }

    // See service/run-sweep.js's matching line: informational, not a warning
    // — which stage 3 ran is the difference between a real funnel and a
    // stubbed one.
    if (opts.liveSourceFetch) {
        process.stderr.write(`fetching real sources via ${TOOLFORGE_SOURCE_FETCHER_BASE}.\n`);
    }

    process.stderr.write(`selected ${candidates.length} article(s); fetching and extracting...\n\n`);

    let totalCitations = 0;
    let totalWithUrl = 0;
    let totalFetched = 0;
    let totalFailed = 0;
    let totalLeadSentences = 0;
    let totalLeadCitations = 0;
    let totalUncitedSentences = 0;

    // core/urls.js logs one console.log per citation it examines (no-URL,
    // page-number-extracted, Harvard/sfn resolution) — fine for a human
    // watching one article in devtools, unusable noise for a batch article
    // with 80+ citations and nobody reading in real time. That module is
    // shared with the live userscript and the CLI, where the logging is
    // legitimate, so it stays as-is there; this suppresses only around the
    // extraction loop in this script.
    const realLog = console.log;
    console.log = () => {};
    try {
        for await (const result of runBatch(candidates, {
            parseHtml,
            fetchArticle: params => fetchArticleHtml(params, { host: hostForWiki(opts.wiki) }),
            langCode: langCodeForWiki(opts.wiki),
            fetchSource: opts.liveSourceFetch ? makeLiveFetchSource() : stubFetchSource,
            fetchConcurrency: opts.fetchConcurrency,
        })) {
            const { citations, withUrl, fetched, failed, leadSentences, leadCitations, uncitedSentences } = printArticle(result);
            totalCitations += citations;
            totalWithUrl += withUrl;
            totalFetched += fetched;
            totalFailed += failed;
            totalLeadSentences += leadSentences;
            totalLeadCitations += leadCitations;
            totalUncitedSentences += uncitedSentences;
        }
    } finally {
        console.log = realLog;
    }

    process.stderr.write(
        `done. ${totalCitations} citation(s) extracted across ${candidates.length} article(s), ` +
        `${totalWithUrl} with a fetchable URL — ${totalFetched} fetched, ${totalFailed} failed. ` +
        `Lead check: ${totalLeadSentences} lead sentence(s) with a body to check against; ` +
        `${totalLeadCitations} lead citation(s). ` +
        `Uncited-text check: ${totalUncitedSentences} uncited sentence(s) outside the lead.\n`
    );
    return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
    main(process.argv).then(code => process.exit(code));
}
