import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { addConfirmed, main } from '../service/run-confirm-cards.js';
import { readConfirmed } from '../service/run-build-cards.js';
import { cardIdFor, normalizeFinding } from '../service/cards/selection.js';

const row = (over = {}) => ({
    page_title: 'Combat Zone Wrestling', page_id: '1', revision_id: '100',
    claim_text: 'Combat Zone Wrestling was founded in 1999 by John Zandig.',
    source_url: 'https://example.org/czw', verdict: 'NOT SUPPORTED', reason_type: 'contradiction',
    source_quote: 'CZW was born in 1998', quote_status: 'exact', is_collective: '0', check_kind: 'citation', lead_demoted: '0',
    glm_model: 'zai-org/GLM-5.3', glm_verdict: 'NOT SUPPORTED', glm_reason_type: 'contradiction', glm_error: '',
    ...over,
});
const opts = { wiki: 'enwiki', prefix: 'glm', now: new Date('2026-12-26T01:00:00Z') };
const idOf = r => cardIdFor(normalizeFinding(r, { wiki: 'enwiki' }));

test('only a contradiction the second model also calls one is added', () => {
    const { list, added } = addConfirmed(null, [
        row(),
        row({ page_id: '2', glm_reason_type: 'omission' }),
        row({ page_id: '3', glm_verdict: 'PARTIALLY SUPPORTED' }),
        row({ page_id: '4', glm_error: 'HTTP 429' }),
        row({ page_id: '5', is_collective: '1' }),
    ], opts);
    assert.deepEqual(list.ids, [idOf(row())]);
    assert.equal(added.length, 1);
    assert.equal(list.added[list.ids[0]].model, 'zai-org/GLM-5.3');
});

test('a card already listed is not added twice, and one taken off by hand stays off', () => {
    const first = addConfirmed(null, [row()], opts).list;
    assert.equal(addConfirmed(first, [row()], opts).added.length, 0);
    const removed = { ...first, ids: [] };
    const again = addConfirmed(removed, [row(), row({ page_id: '2' })], opts).list;
    assert.deepEqual(again.ids, [idOf(row({ page_id: '2' }))]);
});

test('a list for another wiki is refused', () => {
    assert.throws(() => addConfirmed({ wiki: 'ruwiki', ids: [] }, [row()], opts), /ruwiki/);
});

test('the written list is one the card build reads, on top of the committed one', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'confirm-cards-'));
    const r = row();
    const cell = v => `"${v.replace(/"/g, '""')}"`;
    const csv = join(dir, 'kept.csv');
    await writeFile(csv, `${Object.keys(r).join(',')}\n${Object.values(r).map(cell).join(',')}\n`);
    const committed = join(dir, 'committed.json');
    await writeFile(committed, JSON.stringify({ wiki: 'enwiki', ids: ['0123456789ab'] }));
    const list = join(dir, 'new', 'added.json');
    const read = () => readConfirmed({ confirmed: committed, confirmedAdded: list, wiki: 'enwiki' }, { log() {} });

    assert.deepEqual([...await read()], ['0123456789ab'], 'no added list yet');
    const out = join(dir, 'added.csv');
    assert.equal(await main([csv, '--prefix', 'glm', '--list', list, '--out', out], { stdout: { write() {} } }), 0);
    assert.deepEqual([...await read()], ['0123456789ab', idOf(r)]);
    assert.match(await readFile(out, 'utf8'), /founded in 1999/);

    await writeFile(list, '{');
    await assert.rejects(read(), 'a damaged added list stops the build');
});
