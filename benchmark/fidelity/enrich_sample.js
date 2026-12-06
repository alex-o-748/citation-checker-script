#!/usr/bin/env node
// Adds what the labelling sheet needs and the first draw didn't store: the
// whole paragraph (or list item) around each drawn citation, and a link to
// the citation's own marker. Refetches each entry's pinned revision; the
// draw itself (which citation, which revision) is never changed.
//
//   node benchmark/fidelity/enrich_sample.js [--sample path] [--pause-ms 2000]

import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectCitations } from '../../core/citations.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Visible text of a paragraph, without footnote markers or hidden spans.
export function paragraphText(container) {
    const clone = container.cloneNode(true);
    clone.querySelectorAll('sup.reference, .mw-ref, sup.noprint, .noprint, style, .mw-cite-backlink').forEach(n => n.remove());
    return clone.textContent.replace(/\s+/g, ' ').trim();
}

async function main() {
    const args = process.argv.slice(2);
    const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
    const file = path.resolve(opt('--sample', path.join(HERE, 'sample.json')));
    const pauseMs = Number(opt('--pause-ms', 2000));
    const ua = { 'User-Agent': 'citation-sampling-script/0.1' };
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));

    for (const e of data.entries) {
        if (e.paragraph) continue;
        const t = encodeURIComponent(e.article_title.replace(/ /g, '_'));
        let html;
        for (let attempt = 0; attempt < 6; attempt++) {
            const res = await fetch(`https://${e.wiki}/api/rest_v1/page/html/${t}/${e.revision_id}`, { headers: ua });
            if (res.status === 429 || res.status >= 500) { await sleep(15000 * (attempt + 1)); continue; }
            if (res.ok) html = await res.text();
            break;
        }
        await sleep(pauseMs);
        if (!html) { e.enrich_error = 'fetch_failed'; continue; }
        const log = console.log; console.log = () => {};
        let match;
        try {
            const cits = collectCitations(JSDOM.fragment(html), { claimScope: 'paragraph' });
            // A reused named ref shares its ref_id; the claim tells the
            // occurrences apart.
            const same = cits.filter(c => c.refId === e.ref_id && c.citationNumber === e.citation_number);
            match = same.find(c => c.claimText === e.claim_paragraph) || (same.length === 1 ? same[0] : null);
        } finally { console.log = log; }
        if (!match) { e.enrich_error = 'marker_not_found'; continue; }
        const sup = match.refElement.closest('.reference');
        if (sup && sup.id) e.article_url = `https://${e.wiki}/w/index.php?oldid=${e.revision_id}#${sup.id}`;
        const container = match.refElement.closest('p, li, dd');
        e.paragraph = container ? paragraphText(container) : e.claim_paragraph;
        delete e.enrich_error;
        process.stderr.write(`\r${e.sample_index + 1}/${data.entries.length}`);
        fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
    }
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
    const failed = data.entries.filter(e => e.enrich_error);
    process.stderr.write(`\ndone; ${failed.length} not enriched: ${failed.map(e => `${e.sample_index}:${e.enrich_error}`).join(', ')}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e); process.exit(1); });
