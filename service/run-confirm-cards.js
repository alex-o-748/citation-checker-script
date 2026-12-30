#!/usr/bin/env node
// Adds the findings a second model confirmed to Fact Hunt's list of cards it
// may deal, so a scheduled sweep's findings reach the app without anyone
// editing service/cards/confirmed-enwiki.json.
//
//   node service/run-confirm-cards.js recheck-glm-kept.csv --prefix glm --wiki enwiki \
//     --list ~/fact-hunt/confirmed-added-enwiki.json --out added.csv
//
// The rule is the one the committed list was made with: the second model,
// re-reading the claim against a fresh copy of its source, also says NOT
// SUPPORTED with the reason `contradiction`. NOT SUPPORTED alone (what
// run-recheck.js's kept file holds) includes omissions, which are not cards.
//
// The list this writes is a separate file from the committed one, because it
// lives on Toolforge and grows daily; run-build-cards.js reads both
// (--confirmed and --confirmed-added). To take a wrong card off, delete its id
// from `ids`. Its entry in `added` stays, which is how this script knows not
// to put it back.

import { parseArgs } from 'node:util';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { iterateCsvRows } from './csv-stream.js';
import { csvCell } from './csv-report.js';
import { candidateRejection, cardIdFor, normalizeFinding, CARD_REASON, CARD_VERDICT } from './cards/selection.js';

export const CONFIRM_RULE = `${CARD_VERDICT} / ${CARD_REASON}`;

/** Whether the second model's columns on a recheck row confirm the card. */
export function confirmedByRecheck(row, prefix) {
    return !(row[`${prefix}_error`] ?? '').trim()
        && row[`${prefix}_verdict`] === CARD_VERDICT
        && row[`${prefix}_reason_type`] === CARD_REASON;
}

/**
 * Adds the confirmed rows to `list` (the parsed list file, or null for a new
 * one). Returns { list, added }, added being the rows that are new to it.
 */
export function addConfirmed(list, rows, { wiki, prefix, now = new Date() }) {
    if (list && (list.wiki !== wiki || !Array.isArray(list.ids))) {
        throw new Error(`the list is for ${list.wiki ?? 'no wiki'} or has no ids; expected ${wiki}`);
    }
    const ids = [...(list?.ids ?? [])];
    const entries = { ...(list?.added ?? {}) };
    const seen = new Set([...ids, ...Object.keys(entries)]);
    const added = [];
    for (const row of rows) {
        if (!confirmedByRecheck(row, prefix)) continue;
        const f = normalizeFinding(row, { wiki });
        if (candidateRejection(f)) continue;
        const id = cardIdFor(f);
        if (seen.has(id)) continue;
        seen.add(id);
        ids.push(id);
        entries[id] = { title: f.pageTitle, model: row[`${prefix}_model`] || null, checkedAt: now.toISOString().slice(0, 10) };
        added.push({ id, title: f.pageTitle, claim: f.claimText, quote: f.sourceQuote, source: f.sourceUrl });
    }
    return { list: { wiki, rule: CONFIRM_RULE, ids, added: entries }, added };
}

const HELP = `usage: node service/run-confirm-cards.js <recheck.csv> --prefix <p> --list <path> [options]

Adds the cards a recheck pass confirmed (${CONFIRM_RULE}) to a list
run-build-cards.js reads with --confirmed-added.

  --prefix <name>  The recheck pass's column prefix, e.g. glm (required)
  --list <path>    The list to add to; created if missing (required)
  --wiki <db>      Wiki database name (default enwiki)
  --out <path>     Also write the added cards here, as a CSV to read
`;

async function readList(path) {
    let text;
    try {
        text = await readFile(path, 'utf8');
    } catch (error) {
        if (error.code === 'ENOENT') return null;
        throw error;
    }
    return JSON.parse(text);
}

export async function main(argv = process.argv.slice(2), { stdout = process.stdout, stderr = process.stderr } = {}) {
    const { values, positionals } = parseArgs({
        args: argv,
        allowPositionals: true,
        options: {
            prefix: { type: 'string' }, list: { type: 'string' }, out: { type: 'string' },
            wiki: { type: 'string', default: 'enwiki' }, help: { type: 'boolean', short: 'h' },
        },
    });
    if (values.help) { stdout.write(HELP); return 0; }
    if (positionals.length !== 1 || !values.prefix || !values.list) { stderr.write(HELP); return 2; }

    const rows = [];
    for await (const { row } of iterateCsvRows(positionals[0])) if (row) rows.push(row);
    const { list, added } = addConfirmed(await readList(values.list), rows, { wiki: values.wiki, prefix: values.prefix });

    if (added.length) {
        await mkdir(dirname(values.list), { recursive: true });
        const tmp = `${values.list}.tmp`;
        await writeFile(tmp, JSON.stringify(list, null, 1) + '\n');
        await rename(tmp, values.list); // the daily build never reads half a list
    }
    if (values.out) {
        const columns = ['id', 'title', 'claim', 'quote', 'source'];
        await writeFile(values.out, [columns, ...added.map(a => columns.map(c => a[c]))]
            .map(cells => cells.map(csvCell).join(',') + '\n').join(''));
    }
    stdout.write(`confirm-cards: ${added.length} of ${rows.length} rechecked finding(s) added to ${values.list}\n`);
    return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    main().then(code => { process.exitCode = code; }, error => {
        process.stderr.write(`confirm-cards: ${error.message}\n`);
        process.exitCode = 1;
    });
}
