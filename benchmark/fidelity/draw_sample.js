#!/usr/bin/env node
// Footnote Fidelity: draw a random sample of citations, one per article.
// The sampling design and its weights are explained in sampling.js.
//
//   node benchmark/fidelity/draw_sample.js --seed ff-2026-12 --target 250
//
// Writes, into --out-dir (default benchmark/fidelity/):
//   draws.json   every article drawn, in order, with its marker count and
//                the accept/reject coin: the audit trail of the draw
//   sample.json  the drawn citations, in draw order. Label them in this
//                order and report on a prefix of it, never a selection.
//
// Network: list=random and Special:Export on the wiki (50 pages a request),
// then the REST HTML of accepted articles only, at their counted revision.

import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectCitations } from '../../core/citations.js';
import { extractClaimText } from '../../core/claim.js';
import { isArchiveUrl } from '../../core/urls.js';
import {
    seededRandom, isDisambiguation, countWikitextMarkers, acceptProbability,
    samplingWeight, markerLocation, isEligible, sectionHeading,
} from './sampling.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
    const opts = {
        wiki: 'en.wikipedia.org', seed: null, target: 250, cap: 500,
        outDir: HERE, pauseMs: 3000, userAgent: 'citation-sampling-script/0.1',
    };
    for (let i = 0; i < argv.length; i++) {
        const [k, v] = argv[i].includes('=') ? argv[i].split(/=(.*)/s) : [argv[i], argv[i + 1]];
        const take = () => { if (!argv[i].includes('=')) i++; return v; };
        if (k === '--wiki') opts.wiki = take();
        else if (k === '--seed') opts.seed = take();
        else if (k === '--target') opts.target = Number(take());
        else if (k === '--cap') opts.cap = Number(take());
        else if (k === '--out-dir') opts.outDir = path.resolve(take());
        else if (k === '--pause-ms') opts.pauseMs = Number(take());
        else if (k === '--user-agent') opts.userAgent = take();
        else throw new Error(`Unknown argument ${k}`);
    }
    if (!opts.seed) throw new Error('--seed is required: it is published with the sample');
    return opts;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function politeFetch(url, opts, init = {}) {
    for (let attempt = 0; attempt < 6; attempt++) {
        const res = await fetch(url, { ...init, headers: { 'User-Agent': opts.userAgent, ...(init.headers || {}) } });
        if (res.status === 429 || res.status >= 500) {
            const wait = 15000 * (attempt + 1);
            process.stderr.write(`\n${res.status} from ${new URL(url).pathname}, waiting ${wait / 1000}s\n`);
            await sleep(wait);
            continue;
        }
        if (!res.ok) throw new Error(`${res.status} ${url}`);
        return res;
    }
    throw new Error(`gave up after repeated 429/5xx: ${url}`);
}

async function randomTitles(opts) {
    const url = `https://${opts.wiki}/w/api.php?action=query&list=random&rnnamespace=0&rnfilterredir=nonredirects&rnlimit=500&format=json`;
    const data = await (await politeFetch(url, opts)).json();
    return data.query.random.map(p => p.title);
}

function decodeXml(s) {
    return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, '&');
}

// Current revision of up to 50 pages. Never omit curonly: without it the
// export carries the full history.
async function exportPages(titles, opts) {
    const body = new URLSearchParams({ pages: titles.join('\n'), curonly: '1', action: 'submit' });
    const xml = await (await politeFetch(`https://${opts.wiki}/w/index.php?title=Special:Export&action=submit`, opts, { method: 'POST', body })).text();
    const byTitle = new Map();
    for (const m of xml.matchAll(/<page>([\s\S]*?)<\/page>/g)) {
        const p = m[1];
        const title = decodeXml((p.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
        const rev = (p.match(/<revision>([\s\S]*?)<\/revision>/) || [])[1] || '';
        byTitle.set(title, {
            title,
            pageId: Number((p.match(/<ns>\d+<\/ns>\s*<id>(\d+)<\/id>/) || [])[1]),
            revisionId: Number((rev.match(/<id>(\d+)<\/id>/) || [])[1]),
            revisionTimestamp: (rev.match(/<timestamp>(.*?)<\/timestamp>/) || [])[1],
            wikitext: decodeXml((rev.match(/<text[^>]*>([\s\S]*?)<\/text>/) || [])[1] || ''),
        });
    }
    return byTitle;
}

async function renderedCitations(page, opts) {
    const t = encodeURIComponent(page.title.replace(/ /g, '_'));
    const html = await (await politeFetch(`https://${opts.wiki}/api/rest_v1/page/html/${t}/${page.revisionId}`, opts)).text();
    const frag = JSDOM.fragment(html);
    // core/urls.js logs every lookup; a draw touches hundreds of pages.
    const log = console.log;
    console.log = () => {};
    try {
        return collectCitations(frag, { claimScope: 'paragraph' }).map(c => ({ ...c, location: markerLocation(c) }));
    } finally {
        console.log = log;
    }
}

function sampleRow(c, page, counts, opts, sampleIndex, drawIndex) {
    const quiet = console.log;
    console.log = () => {};
    try {
        return {
            sample_index: sampleIndex,
            draw_index: drawIndex,
            wiki: opts.wiki,
            article_title: page.title,
            page_id: page.pageId,
            revision_id: page.revisionId,
            revision_timestamp: page.revisionTimestamp,
            // The marker's own id (cite_ref-…), which is not derivable from the
            // footnote id for named or reused refs.
            article_url: `https://${opts.wiki}/w/index.php?oldid=${page.revisionId}` +
                ((c.refElement.closest('.reference') || {}).id ? `#${c.refElement.closest('.reference').id}` : ''),
            section: sectionHeading(c.refElement),
            citation_number: c.citationNumber,
            ref_id: c.refId,
            ref_name: c.refName,
            location: c.location,
            claim_sentence: extractClaimText(c.refElement, { scope: 'sentence' }),
            claim_paragraph: c.claimText,
            claim_too_short: !!c.skipReason,
            reference_text: c.referenceText,
            source_url: c.url,
            source_is_archive: c.url ? isArchiveUrl(c.url) : false,
            page_number: c.pageNum,
            wikitext_markers: counts.wikitext,
            rendered_markers: counts.rendered,
            eligible_markers: counts.eligible,
            weight: samplingWeight(counts.eligible, counts.wikitext, opts.cap),
        };
    } finally {
        console.log = quiet;
    }
}

export async function drawSample(opts) {
    const rng = seededRandom(opts.seed);
    const draws = [];
    const sample = [];
    // Every marker in an accepted article, weighted by the inverse of the
    // article's acceptance probability: an estimate of where the wiki's
    // markers sit, so the report can say what share is out of scope.
    const locationTotals = {};
    const meta = {
        project: 'Footnote Fidelity',
        wiki: opts.wiki, seed: opts.seed, cap: opts.cap, target: opts.target,
        started: new Date().toISOString(),
        scope: 'One footnote marker per article, drawn with probability proportional to the article\'s citation count; in scope: a single marker (not an adjacent group) in prose or a list item.',
    };
    const write = () => {
        fs.mkdirSync(opts.outDir, { recursive: true });
        const locTotal = Object.values(locationTotals).reduce((a, b) => a + b, 0);
        const locationShares = Object.fromEntries(Object.entries(locationTotals)
            .sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, +(v / locTotal).toFixed(4)]));
        fs.writeFileSync(path.join(opts.outDir, 'draws.json'), JSON.stringify({ ...meta, updated: new Date().toISOString(), estimated_marker_locations: locationShares, draws }, null, 1) + '\n');
        fs.writeFileSync(path.join(opts.outDir, 'sample.json'), JSON.stringify({ ...meta, updated: new Date().toISOString(), entries: sample }, null, 2) + '\n');
    };

    while (sample.length < opts.target) {
        const titles = await randomTitles(opts);
        await sleep(opts.pauseMs);
        for (let i = 0; i < titles.length && sample.length < opts.target; i += 50) {
            const chunk = titles.slice(i, i + 50);
            const pages = await exportPages(chunk, opts);
            await sleep(opts.pauseMs);
            for (const title of chunk) {
                if (sample.length >= opts.target) break;
                const page = pages.get(title);
                const draw = { draw_index: draws.length, title };
                draws.push(draw);
                if (!page) { draw.outcome = 'missing_from_export'; continue; }
                Object.assign(draw, { page_id: page.pageId, revision_id: page.revisionId });
                // One coin per draw, used or not, so the coin sequence
                // depends only on the order of the drawn titles.
                const u = rng();
                if (isDisambiguation(page.wikitext)) { draw.outcome = 'disambiguation'; continue; }
                const W = countWikitextMarkers(page.wikitext);
                draw.wikitext_markers = W;
                draw.coin = +u.toFixed(6);
                if (u >= acceptProbability(W, opts.cap)) { draw.outcome = 'rejected'; continue; }

                let cits;
                try {
                    cits = await renderedCitations(page, opts);
                } catch (e) {
                    draw.outcome = 'html_fetch_failed';
                    draw.error = String(e.message || e);
                    continue;
                } finally {
                    await sleep(opts.pauseMs / 2);
                }
                const accW = Math.min(Math.max(W, 1), opts.cap);
                for (const c of cits) locationTotals[c.location] = (locationTotals[c.location] || 0) + 1 / accW;
                const eligible = cits.filter(c => isEligible(c.location));
                draw.rendered_markers = cits.length;
                draw.eligible_markers = eligible.length;
                const pick = rng();
                if (!eligible.length) { draw.outcome = 'no_eligible_marker'; continue; }
                const c = eligible[Math.floor(pick * eligible.length)];
                draw.outcome = 'sampled';
                draw.sample_index = sample.length;
                sample.push(sampleRow(c, page, { wikitext: W, rendered: cits.length, eligible: eligible.length }, opts, sample.length, draw.draw_index));
                process.stderr.write(`\r${sample.length}/${opts.target} sampled, ${draws.length} articles drawn`);
                write();
            }
        }
    }
    meta.finished = new Date().toISOString();
    write();
    process.stderr.write('\n');
    return { draws, sample };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    drawSample(parseArgs(process.argv.slice(2))).catch(e => { console.error(e); process.exit(1); });
}
