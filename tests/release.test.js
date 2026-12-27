import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SCRIPT_VERSION, RELEASES, CHANGELOG_URL, majorOf } from '../core/release.js';
import { PROMPT_VERSION } from '../core/prompts.js';
import { PROVIDERS, DEFAULT_PROVIDER } from '../core/models.js';
import { LEAD_PROMPT_VERSION } from '../core/lead-check.js';
import { SEVERITY_PROMPT_VERSION } from '../core/severity.js';
import { UNCITED_PROMPT_VERSION } from '../core/uncited-check.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// Every released version, as released. Editors pin these; an entry edited
// after the fact would say a pinned copy holds a prompt it doesn't. Add a
// line per release, oldest first; never change one.
const RELEASED = [
  { version: '4.2', date: '2026-12-27', prompt: 'v4', provider: 'liftwing', model: 'llm-qwen38-27b',
    checks: { lead: 'l1', severity: 's1', uncited: 'u2' } },
  { version: '4.1', date: '2026-12-26', prompt: 'v4', provider: 'liftwing', model: 'llm-qwen38-27b',
    checks: { lead: 'l1', severity: 's1', uncited: 'u2' } },
  { version: '4.0', date: '2026-12-15', prompt: 'v4', provider: 'liftwing', model: 'llm-qwen38-27b',
    checks: { lead: 'l1', severity: 's1', uncited: 'u2' } },
];

const plain = r => JSON.parse(JSON.stringify(r));

test('SCRIPT_VERSION is the newest release', () => {
  assert.match(SCRIPT_VERSION, /^\d+\.\d+$/);
  assert.equal(RELEASES[0].version, SCRIPT_VERSION);
});

test('the newest release names the prompts and default model the script ships', () => {
  // Fails when a prompt or the default model changes without a new release
  // entry: add one in core/release.js (a new major if it is the verdict
  // prompt, the default provider or its model).
  assert.deepEqual(plain(RELEASES[0]), {
    ...plain(RELEASES[0]),
    prompt: PROMPT_VERSION,
    provider: DEFAULT_PROVIDER,
    model: PROVIDERS[DEFAULT_PROVIDER].model,
    checks: { lead: LEAD_PROMPT_VERSION, severity: SEVERITY_PROMPT_VERSION, uncited: UNCITED_PROMPT_VERSION },
  });
});

test('a change of verdict basis starts a new major, and a new major has one', () => {
  const basis = r => `${r.prompt} ${r.provider} ${r.model}`;
  for (let i = 0; i < RELEASES.length - 1; i++) {
    const newer = RELEASES[i];
    const older = RELEASES[i + 1];
    if (majorOf(newer.version) === majorOf(older.version)) {
      assert.equal(basis(newer), basis(older),
        `${newer.version} changes verdicts (${basis(older)} -> ${basis(newer)}) without a new major version`);
    } else {
      assert.notEqual(basis(newer), basis(older),
        `${newer.version} is a new major version with the same verdict basis as ${older.version}`);
    }
  }
});

test('releases are newest first, with increasing, unique versions and dates', () => {
  const key = v => v.split('.').map(Number);
  for (let i = 0; i < RELEASES.length - 1; i++) {
    const [a, b] = [key(RELEASES[i].version), key(RELEASES[i + 1].version)];
    assert.ok(a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]),
      `${RELEASES[i].version} should be newer than ${RELEASES[i + 1].version}`);
    assert.ok(RELEASES[i].date >= RELEASES[i + 1].date);
  }
  for (const r of RELEASES) assert.match(r.date, /^\d{4}-\d{2}-\d{2}$/);
});

test('released entries are never edited', () => {
  const byVersion = new Map(RELEASES.map(r => [r.version, plain(r)]));
  for (const r of RELEASED) {
    assert.deepEqual(byVersion.get(r.version), r, `release ${r.version} was edited or removed`);
  }
  assert.equal(RELEASED.length, RELEASES.length,
    'add the new release to RELEASED in this file as well');
});

test('CHANGELOG.md has a section for every release', () => {
  const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
  for (const r of RELEASES) {
    assert.ok(changelog.includes(`### ${r.version} (${r.date})`),
      `CHANGELOG.md is missing "### ${r.version} (${r.date})"`);
  }
  assert.ok(CHANGELOG_URL.endsWith('/CHANGELOG.md'));
});

test('the settings panel shows the version', () => {
  const main = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
  assert.ok(main.includes("const SCRIPT_VERSION = '" + SCRIPT_VERSION + "'"), 'main.js is stale: npm run build');
  assert.match(main, /id="verifier-version-note">\$\{this\.t\('Version \{version\}', \{ version: SCRIPT_VERSION \}\)\}/);
});
