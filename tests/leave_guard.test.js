import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const MAIN_JS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'main.js');
const SRC = fs.readFileSync(MAIN_JS, 'utf8');

function extractMethod(signature) {
    const start = SRC.indexOf(`        ${signature}`);
    assert.ok(start !== -1, `method not found in main.js: ${signature}`);
    const end = SRC.indexOf('\n        }\n', start);
    return SRC.slice(start, end + '\n        }\n'.length);
}

function harness() {
    const dom = new JSDOM('<!DOCTYPE html><body></body>');
    const window = dom.window;
    const Cls = new Function('window', `return class { constructor() { this.leaveGuard = null; }\n${extractMethod('setLeaveGuard(on) {')}\n};`)(window);
    return { window, verifier: new Cls() };
}

// Dispatch a cancelable beforeunload and report whether something asked to stay.
function leaveIsQuestioned(window) {
    const e = new window.Event('beforeunload', { cancelable: true });
    window.dispatchEvent(e);
    return e.defaultPrevented;
}

test('the guard asks before leaving only while it is on', () => {
    const { window, verifier } = harness();
    assert.equal(leaveIsQuestioned(window), false);
    verifier.setLeaveGuard(true);
    assert.equal(leaveIsQuestioned(window), true);
    verifier.setLeaveGuard(false);
    assert.equal(leaveIsQuestioned(window), false);
});

test('turning it on twice attaches one listener, and one release removes it', () => {
    const { window, verifier } = harness();
    verifier.setLeaveGuard(true);
    const first = verifier.leaveGuard;
    verifier.setLeaveGuard(true);
    assert.equal(verifier.leaveGuard, first);
    verifier.setLeaveGuard(false);
    assert.equal(leaveIsQuestioned(window), false);
    verifier.setLeaveGuard(false); // releasing when off is a no-op
    assert.equal(verifier.leaveGuard, null);
});

test('Verify All holds the guard from setup to finalize, and both Stop buttons release it', () => {
    const start = SRC.indexOf('        async verifyAllCitations(');
    const body = SRC.slice(start, SRC.indexOf('\n        }\n', start));
    const on = body.indexOf('this.setLeaveGuard(true)');
    const off = body.indexOf('this.setLeaveGuard(false)');
    assert.ok(on > body.indexOf('this.reportRunning = true'), 'attached once the run starts');
    assert.ok(off > on && off > body.indexOf('// Finalize'), 'released when the run ends');
    assert.match(SRC, /stopBtn\.addEventListener\('click', \(\) => \{\s*this\.reportCancelled = true;\s*this\.setLeaveGuard\(false\);/);
    assert.match(SRC, /stopAll\.on\('click', \(\) => \{\s*this\.reportCancelled = true;\s*this\.setLeaveGuard\(false\);/);
});
