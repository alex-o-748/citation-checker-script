import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    createHostGate,
    runHostPool,
    hostOf,
    DEFAULT_FETCH_CONCURRENCY,
    notAttemptedResult,
    isRefusal,
    HOST_POLICIES,
} from '../service/host-pool.js';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// Tracks how many calls are running at once, overall and per key.
function concurrencyProbe() {
    const running = new Map();
    let total = 0;
    const probe = { maxTotal: 0, maxPerKey: 0, order: [] };
    probe.run = async (key, ms = 5) => {
        total++;
        running.set(key, (running.get(key) ?? 0) + 1);
        probe.maxTotal = Math.max(probe.maxTotal, total);
        probe.maxPerKey = Math.max(probe.maxPerKey, running.get(key));
        probe.order.push(key);
        await sleep(ms);
        running.set(key, running.get(key) - 1);
        total--;
    };
    return probe;
}

test('hostOf groups by host and port, case-insensitively', () => {
    assert.equal(hostOf('https://Example.COM/a?b=c'), 'example.com');
    assert.equal(hostOf('https://example.com:8443/a'), 'example.com:8443');
    assert.equal(hostOf('https://web.archive.org/web/2020id_/https://x.com/'), 'web.archive.org');
    assert.equal(hostOf('not a url'), 'not a url', 'an unparseable URL is its own key, not a crash');
});

test('the default fetch concurrency is modest — the per-host cap holds regardless', () => {
    assert.ok(DEFAULT_FETCH_CONCURRENCY > 1, 'the point of the change is to not be serial');
    assert.ok(DEFAULT_FETCH_CONCURRENCY <= 8, 'one shared fetcher pod; raise it deliberately, not by default');
});

// --- createHostGate ---

test('the gate never runs two calls for one host at once', async () => {
    const gate = createHostGate();
    const probe = concurrencyProbe();
    await Promise.all(Array.from({ length: 5 }, () => gate('a.example', () => probe.run('a.example'))));
    assert.equal(probe.maxPerKey, 1);
});

test('the gate lets different hosts run in parallel', async () => {
    const gate = createHostGate();
    const probe = concurrencyProbe();
    await Promise.all(['a', 'b', 'c'].map(h => gate(h, () => probe.run(h, 20))));
    assert.equal(probe.maxTotal, 3);
});

test('the gate admits waiters in arrival order and returns each call\'s result', async () => {
    const gate = createHostGate();
    const order = [];
    const results = await Promise.all([1, 2, 3, 4].map(n => gate('h', async () => {
        order.push(n);
        await sleep(1);
        return n * 10;
    })));
    assert.deepEqual(order, [1, 2, 3, 4]);
    assert.deepEqual(results, [10, 20, 30, 40]);
});

test('a throwing call releases its host for the next waiter', async () => {
    const gate = createHostGate();
    const first = gate('h', async () => { throw new Error('boom'); });
    const second = gate('h', async () => 'ran');
    await assert.rejects(first, /boom/);
    assert.equal(await second, 'ran');
});

test('perHost raises the per-host ceiling exactly', async () => {
    const gate = createHostGate({ perHost: 2 });
    const probe = concurrencyProbe();
    await Promise.all(Array.from({ length: 6 }, () => gate('h', () => probe.run('h'))));
    assert.equal(probe.maxPerKey, 2);
});

// --- runHostPool ---

test('the pool runs up to `concurrency` jobs at once, and no more', async () => {
    const probe = concurrencyProbe();
    const jobs = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    await runHostPool(jobs, job => probe.run(job, 10), { concurrency: 3, keyOf: j => j });
    assert.equal(probe.maxTotal, 3);
    assert.equal(probe.order.length, jobs.length, 'every job ran');
});

test('the pool never runs two jobs with the same key at once', async () => {
    const probe = concurrencyProbe();
    const jobs = ['a', 'a', 'a', 'b', 'a', 'c'].map((host, i) => ({ host, i }));
    await runHostPool(jobs, job => probe.run(job.host, 5), { concurrency: 4, keyOf: j => j.host });
    assert.equal(probe.maxPerKey, 1);
    assert.equal(probe.order.length, jobs.length);
});

test('the pool skips past a busy host instead of parking a slot behind it', async () => {
    // Four citations to one slow publisher, then two to others. A queue that
    // only ever took its head would run b and c after all four a's.
    const started = [];
    const jobs = [
        { host: 'a', ms: 30 }, { host: 'a', ms: 30 }, { host: 'a', ms: 30 }, { host: 'a', ms: 30 },
        { host: 'b', ms: 1 }, { host: 'c', ms: 1 },
    ];
    await runHostPool(jobs, async job => {
        started.push(job.host);
        await sleep(job.ms);
    }, { concurrency: 2, keyOf: j => j.host });
    assert.deepEqual(started.slice(0, 3), ['a', 'b', 'c']);
});

test('the pool starts nothing new once the signal aborts, and lets running jobs finish', async () => {
    const controller = new AbortController();
    const finished = [];
    await runHostPool(['a', 'b', 'c', 'd'], async job => {
        if (job === 'a') controller.abort();
        await sleep(5);
        finished.push(job);
    }, { concurrency: 1, keyOf: j => j, signal: controller.signal });
    assert.deepEqual(finished, ['a']);
});

test('a throwing job does not stall the pool', async () => {
    const ran = [];
    await runHostPool(['a', 'b', 'c'], async job => {
        ran.push(job);
        if (job === 'a') throw new Error('boom');
    }, { concurrency: 1, keyOf: j => j });
    assert.deepEqual(ran, ['a', 'b', 'c']);
});

test('an empty job list resolves immediately', async () => {
    await runHostPool([], () => { throw new Error('should not run'); }, { concurrency: 4, keyOf: j => j });
});

// --- Hosts that keep refusing connections ---

const refused = () => ({ content: null, error: 'fetch failed', status: null, errorCode: 'ECONNREFUSED' });
const fetched = () => ({ content: 'x'.repeat(200), error: null, status: 200 });

// A gate on a hand-moved clock, recording every call it actually makes. No
// host policies unless a test passes some, so these tests are about the
// generic breaker whatever host they name.
function refusalGate(options = {}) {
    const clock = { t: 0 };
    const trips = [];
    const gate = createHostGate({
        refusalTrip: 3, refusalCooldownMs: 1000, now: () => clock.t, hostPolicies: {},
        onRefusalTrip: (host, n) => trips.push([host, n]), ...options,
    });
    const sent = [];
    const call = (host, answer) => gate(host, async () => { sent.push(host); return answer(); });
    return { gate, clock, trips, sent, call };
}

test('a host that refuses refusalTrip times in a row is not called again during the cooldown', async () => {
    const g = refusalGate();
    for (let i = 0; i < 3; i++) await g.call('web.archive.org', refused);
    assert.deepEqual(g.trips, [['web.archive.org', 3]]);

    const result = await g.call('web.archive.org', fetched);
    assert.equal(g.sent.length, 3, 'the fourth request was answered without being sent');
    assert.equal(result.content, null);
    assert.equal(result.notAttempted, true);
    assert.match(result.error, /^fetch failed \(not attempted: web\.archive\.org refused or rate-limited the last 3 requests\)$/);
    assert.deepEqual(g.gate.refusalStats().get('web.archive.org'), { trips: 1, notAttempted: 1 });
});

test('the refusal count is per host and consecutive: any other answer clears it', async () => {
    const g = refusalGate();
    await g.call('a.example', refused);
    await g.call('a.example', refused);
    await g.call('a.example', fetched);
    await g.call('a.example', refused);
    await g.call('a.example', refused);
    await g.call('b.example', refused);
    assert.deepEqual(g.trips, [], 'never three refusals in a row from one host');
    assert.equal(g.sent.length, 6);

    // A 404 or a timeout is an answer about the source, not a refusal.
    await g.call('a.example', () => ({ content: null, error: 'Source returned HTTP 404', status: 404 }));
    await g.call('a.example', refused);
    await g.call('a.example', refused);
    assert.deepEqual(g.trips, []);
});

test('a non-object result (the Wayback lookup\'s URL or null) neither counts nor clears', async () => {
    const g = refusalGate();
    await g.call('archive.org', refused);
    await g.call('archive.org', refused);
    await g.call('archive.org', () => null);
    await g.call('archive.org', () => 'https://web.archive.org/web/2020id_/https://x.example/');
    await g.call('archive.org', refused);
    assert.deepEqual(g.trips, [['archive.org', 3]]);
});

test('after the cooldown one request goes through: a refusal closes the host again, an answer clears it', async () => {
    const g = refusalGate();
    for (let i = 0; i < 3; i++) await g.call('h.example', refused);
    g.clock.t = 999;
    await g.call('h.example', fetched);
    assert.equal(g.sent.length, 3, 'still closed just before the cooldown ends');

    g.clock.t = 1000;
    await g.call('h.example', refused);
    assert.equal(g.sent.length, 4, 'one request let through once the cooldown is over');
    assert.equal(g.trips.length, 2, 'and its refusal closes the host again at once');
    await g.call('h.example', fetched);
    assert.equal(g.sent.length, 4);

    g.clock.t = 2000;
    await g.call('h.example', fetched);
    await g.call('h.example', fetched);
    assert.equal(g.sent.length, 6, 'an answer after the cooldown clears it');
    assert.deepEqual(g.gate.refusalStats().get('h.example'), { trips: 2, notAttempted: 2 });
});

test('calls already waiting for the host when it trips are answered without being sent', async () => {
    const g = refusalGate();
    const pending = Array.from({ length: 6 }, () => g.call('w.example', refused));
    const results = await Promise.all(pending);
    assert.equal(g.sent.length, 3);
    assert.equal(results.filter(r => r.notAttempted).length, 3);
});

test('refusalTrip: Infinity keeps calling a host however often it refuses', async () => {
    const g = refusalGate({ refusalTrip: Infinity });
    for (let i = 0; i < 20; i++) await g.call('w.example', refused);
    assert.equal(g.sent.length, 20);
    assert.deepEqual(g.trips, []);
});

test('core/worker.js does not retry the gate\'s answer, and files it as the publisher\'s network failure', async () => {
    const { isRetryableProxyResult, classifyFetchError, FETCH_ERROR_KINDS } = await import('../core/worker.js');
    // The real refusal it replaces is retried; that is the cost being avoided.
    assert.equal(isRetryableProxyResult(refused()), true);
    const answer = notAttemptedResult('web.archive.org', 5);
    assert.equal(isRetryableProxyResult(answer), false);
    assert.equal(classifyFetchError(answer.error), FETCH_ERROR_KINDS.PUBLISHER_NETWORK);
});

test('with the gate, a refused archived citation stops costing retries and goes to its live URL', async () => {
    const { fetchSourceContent } = await import('../core/worker.js');
    const originalFetch = globalThis.fetch;
    const proxied = [];
    globalThis.fetch = async url => {
        const target = decodeURIComponent(String(url).split('?fetch=')[1] ?? '');
        proxied.push(new URL(target).host);
        if (target.startsWith('https://web.archive.org/')) {
            return { status: 200, json: async () => ({ content: null, error: 'fetch failed', status: null, errorCode: 'ECONNREFUSED' }) };
        }
        return { status: 200, json: async () => ({ content: 'live text '.repeat(30), status: 200 }) };
    };
    const hostGate = createHostGate({ refusalTrip: 5, hostPolicies: {} });
    const retry = { minBackoffMs: 0, maxBackoffMs: 0, jitterMs: 0 };
    try {
        for (let i = 0; i < 10; i++) {
            const result = await fetchSourceContent(
                `https://web.archive.org/web/20200101000000/https://news${i}.example/story`, null,
                { workerBase: 'https://fetcher.example', hostGate, retry },
            );
            assert.ok(result.content, `citation ${i} falls back to its live URL`);
        }
        const toArchive = proxied.filter(h => h === 'web.archive.org').length;
        assert.equal(toArchive, 5, 'four attempts for the first citation, one for the second, then none');
        assert.equal(proxied.length - toArchive, 10, 'every citation still reaches its live URL');
    } finally {
        globalThis.fetch = originalFetch;
    }
});

// --- web.archive.org's own limit ---

const rateLimited = () => ({ content: null, error: 'Source returned HTTP 429', status: 429 });

// A gate with the real host policies, on a clock that sleeping moves forward:
// a sleep ends at the time it was asked for, so sleeps that overlap don't add.
function policyGate(options = {}) {
    const clock = { t: 0 };
    const trips = [];
    const starts = [];
    const gate = createHostGate({
        now: () => clock.t,
        sleep: async ms => { const until = clock.t + ms; await null; clock.t = Math.max(clock.t, until); },
        onRefusalTrip: (host, n, cooldownMs) => trips.push([host, n, cooldownMs]),
        ...options,
    });
    const call = (host, answer) => gate(host, async () => { starts.push([host, clock.t]); return answer(); });
    return { gate, clock, trips, starts, call };
}

test('a 429 from the host counts as a refusal; one from our own gateway does not', () => {
    assert.equal(isRefusal(rateLimited()), true);
    assert.equal(isRefusal({ content: null, error: 'Backing off web.archive.org after a recent rate-limit response; retry in 21s', status: 429 }), true);
    assert.equal(isRefusal({ content: null, error: 'Proxy returned non-JSON response (HTTP 429)', status: 429, proxyFailure: true }), false);
    assert.equal(isRefusal({ content: null, error: 'Source returned HTTP 404', status: 404 }), false);
});

test('web.archive.org requests start at least 3 seconds apart; other hosts are not delayed', async () => {
    assert.equal(HOST_POLICIES['web.archive.org'].minIntervalMs, 3000);
    const g = policyGate();
    for (let i = 0; i < 3; i++) await g.call('web.archive.org', fetched);
    await g.call('news.example', fetched);
    await g.call('news.example', fetched);
    assert.deepEqual(g.starts, [
        ['web.archive.org', 0], ['web.archive.org', 3000], ['web.archive.org', 6000],
        ['news.example', 6000], ['news.example', 6000],
    ]);
});

test('the spacing holds for callers waiting together, and with perHost above 1', async () => {
    // Real time, at a 30ms interval, for callers queued on one slot.
    const gate = createHostGate({ hostPolicies: { 'w.example': { minIntervalMs: 30 } } });
    const starts = [];
    await Promise.all(Array.from({ length: 4 }, () =>
        gate('w.example', async () => { starts.push(Date.now()); return fetched(); })));
    const gaps = starts.slice(1).map((t, i) => t - starts[i]);
    assert.ok(gaps.every(g => g >= 30), `gaps ${gaps}ms`);

    // Callers that hold slots at once (perHost 3) each reserve their own
    // start before sleeping. Frozen clock: only the sleeps asked for count.
    const sleeps = [];
    const wide = createHostGate({
        perHost: 3, now: () => 0, sleep: async ms => { sleeps.push(ms); },
        hostPolicies: { 'w.example': { minIntervalMs: 3000 } },
    });
    await Promise.all(Array.from({ length: 3 }, () => wide('w.example', async () => fetched())));
    assert.deepEqual(sleeps, [3000, 6000]);
});

test('web.archive.org pauses at its first refusal or 429, for a little over a minute', async () => {
    for (const answer of [refused, rateLimited]) {
        const g = policyGate();
        await g.call('web.archive.org', answer);
        assert.deepEqual(g.trips, [['web.archive.org', 1, 70000]]);
        const next = await g.call('web.archive.org', fetched);
        assert.equal(next.notAttempted, true, 'nothing more is sent during the pause');
        assert.match(next.error, /refused or rate-limited the last request\)$/);
        assert.equal(g.starts.length, 1);

        g.clock.t = 70000;
        await g.call('web.archive.org', fetched);
        assert.equal(g.starts.length, 2, 'after the pause one request goes through');
    }
});

test('other hosts keep the generic breaker: five in a row, five minutes', async () => {
    const g = policyGate();
    for (let i = 0; i < 4; i++) await g.call('news.example', rateLimited);
    assert.deepEqual(g.trips, []);
    await g.call('news.example', rateLimited);
    assert.deepEqual(g.trips, [['news.example', 5, 5 * 60 * 1000]]);
});

test('a refused Wayback snapshot costs one request, not four, and the citation goes to its live URL', async () => {
    const { fetchSourceContent } = await import('../core/worker.js');
    const originalFetch = globalThis.fetch;
    const proxied = [];
    globalThis.fetch = async url => {
        const target = decodeURIComponent(String(url).split('?fetch=')[1] ?? '');
        proxied.push(new URL(target).host);
        if (target.startsWith('https://web.archive.org/')) {
            return { status: 200, json: async () => ({ content: null, error: 'fetch failed', status: null, errorCode: 'ECONNREFUSED' }) };
        }
        return { status: 200, json: async () => ({ content: 'live text '.repeat(30), status: 200 }) };
    };
    let t = 0;
    const hostGate = createHostGate({ now: () => t, sleep: async ms => { t += ms; } });
    const retry = { minBackoffMs: 0, maxBackoffMs: 0, jitterMs: 0 };
    try {
        for (let i = 0; i < 3; i++) {
            const result = await fetchSourceContent(
                `https://web.archive.org/web/20200101000000/https://news${i}.example/story`, null,
                { workerBase: 'https://fetcher.example', hostGate, retry },
            );
            assert.ok(result.content, `citation ${i} falls back to its live URL`);
        }
        assert.equal(proxied.filter(h => h === 'web.archive.org').length, 1);
    } finally {
        globalThis.fetch = originalFetch;
    }
});
