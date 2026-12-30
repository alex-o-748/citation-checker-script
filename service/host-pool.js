// Concurrent source fetching for the batch pipeline, without ever putting two
// requests in flight to one host.
//
// Fetching used to be fully serial: one citation at a time, ~2.2s each, so a
// 238-article batch spent 6.7 hours in stage 3 with the network idle almost
// all of that time. Almost every citation in an article points at a different
// publisher, so the wait was never politeness — just one connection at a time.
//
// The constraint docs/design-plans/2026-08-25-verify-concurrency-and-the-fetch-
// question.md set for doing this is the one these two pieces enforce: a cap
// *per host*, as a hard property rather than a tunable. Each publisher sees at
// most one request from a sweep at a time — the same exposure the serial loop
// gave it. Only the number of *different* publishers in flight goes up.
//
// Two pieces, because the host a citation names is not the only host it
// touches:
//
//   runHostPool()  schedules citations: up to `concurrency` at once, never two
//                  whose URLs share a host, skipping ahead in the queue rather
//                  than parking a slot behind a busy host.
//   createHostGate() is passed into core/worker.js's fetchSourceContent as
//                  `hostGate`, and wraps each request it actually makes. That
//                  is what catches the convergence the pool cannot see: every
//                  dead link's fallback goes to archive.org and then
//                  web.archive.org, whatever host the citation named. It
//                  also stops sending to a host that keeps refusing
//                  connections (see "Hosts that keep refusing" below).
//
// tf-source-fetcher additionally paces each host at one request per second on
// its own side (src/rateLimiter.js), so this is a second, client-side layer,
// not the only one.

// The runners' default for --fetch-concurrency: how many *different* hosts a
// sweep fetches from at once. Deliberately modest. The per-host cap protects
// publishers whatever this is, so the number is about our own side: every
// request lands on the one tf-source-fetcher pod, whose heap ceiling is what
// crash-looped it in September (its README, "Memory"). HTML extraction there
// is synchronous, so concurrent requests do not stack extraction peaks, but
// downloaded bodies and PDF parses do overlap. Raise it while watching that
// pod's GET /metrics, not blind.
export const DEFAULT_FETCH_CONCURRENCY = 4;

/** The key both pieces group by: the URL's host (with port), lowercased. */
export function hostOf(url) {
    try {
        return new URL(url).host;
    } catch (_) {
        return String(url);
    }
}

// --- Hosts that keep refusing connections ---
//
// core/worker.js retries a refused connection (ECONNREFUSED) on purpose: a
// publisher that refuses for a while — a firewall reacting to a burst, a
// server mid-restart — is common, and the retry often gets through. That is
// right for one citation and very wrong for a host that refuses *everything*.
//
// Found 2026-12-12: web.archive.org refused every connection from
// tf-source-fetcher (archive.org, the availability API, still answered).
// About half of all sources are web.archive.org links — the URL picker
// prefers a citation's archived copy — and each one spent four attempts and
// ~7s of backoff, ~10s in all, in the one queue every web.archive.org request
// shares, before falling back to the live URL. On a 40-article enwiki sample
// that is ~3,500 sources, about ten hours of a sweep spent waiting in line to
// be refused.
//
// So the gate counts consecutive refusals per host. After `refusalTrip` in a
// row, it stops sending that host anything for `refusalCooldownMs` and answers
// for it at once with a result core/worker.js does not retry (below): an
// archived citation goes straight to its live URL, a dead link straight past
// its Wayback snapshot. After the cooldown, the next request is let through;
// one more refusal closes the host again, anything else clears it.
//
// A 429 from the host counts the same as a refusal: it is the host asking us
// to stop, in HTTP rather than at the connection. (A 429 from our own gateway
// is a proxyFailure, and is not the host's.)
export const DEFAULT_REFUSAL_TRIP = 5;
export const DEFAULT_REFUSAL_COOLDOWN_MS = 5 * 60 * 1000;

// --- Hosts with a known limit of their own ---
//
// web.archive.org told us its limit (2026-12-12): an address that opens about
// 20 connections in about 40 seconds is refused for about a minute, and a
// client should wait that out before retrying. Every Toolforge tool shares
// one outgoing address, so the 20 are shared too. Two rules for it:
//
//   minIntervalMs     at most one request every 3 seconds, retries included:
//                     about 13 in 40 seconds, leaving room for other tools.
//                     tf-source-fetcher keeps one connection to it open
//                     (keep-alive), which only stays open if requests come
//                     sooner than its idle timeout; 3s does.
//   refusalTrip 1     stop at the first refusal or 429, not the fifth: the
//                     retries in between are new connections into a block,
//                     and each one can extend it.
//   refusalCooldownMs a little over the minute the block lasts; then one
//                     request goes through to see if it is over.
//
// The policy applies to every request the gate passes for that host, so the
// Wayback fallback's snapshot fetches are paced too. archive.org (the
// availability lookup) is a different host and still answered throughout.
export const HOST_POLICIES = Object.freeze({
    'web.archive.org': Object.freeze({
        minIntervalMs: 3000,
        refusalTrip: 1,
        refusalCooldownMs: 70 * 1000,
    }),
});

const REFUSED = 'ECONNREFUSED';

/**
 * Whether a fetch result says the host pushed back: refused the connection,
 * or answered 429.
 */
export function isRefusal(result) {
    if (!result || typeof result !== 'object') return false;
    if (result.errorCode === REFUSED) return true;
    return result.status === 429 && !result.content && !result.proxyFailure;
}

// What the gate returns instead of calling a host it has stopped sending to.
// Shaped for core/worker.js: the message starts "fetch failed", so
// classifyFetchError() files it under publisher_network as before, but is not
// exactly "fetch failed", so isRetryableProxyResult() does not retry it.
// tests/host-pool.test.js checks both against the real functions.
export function notAttemptedResult(host, refusals) {
    return {
        content: null,
        error: `fetch failed (not attempted: ${host} refused or rate-limited the last ${refusals === 1 ? 'request' : `${refusals} requests`})`,
        status: null,
        errorCode: REFUSED,
        notAttempted: true,
    };
}

/**
 * A per-host mutex: `gate(host, fn)` runs `fn` once fewer than `perHost`
 * calls for that host are running, in arrival order, and resolves with its
 * result. Idle hosts are dropped, so the map holds only hosts with work.
 *
 * It also stops calling a host that has refused (or answered 429)
 * `refusalTrip` times in a row (see above); `onRefusalTrip(host, refusals,
 * cooldownMs)` is told each time that happens, and `gate.refusalStats()`
 * reports, per host that tripped, how many times it did and how many
 * requests were answered without being sent. `refusalTrip: Infinity` turns
 * this off.
 *
 * `hostPolicies` overrides `refusalTrip` and `refusalCooldownMs` for the hosts
 * it names, and can space their requests `minIntervalMs` apart (start to
 * start). Defaults to HOST_POLICIES; pass `{}` for none.
 */
export function createHostGate({
    perHost = 1,
    refusalTrip = DEFAULT_REFUSAL_TRIP,
    refusalCooldownMs = DEFAULT_REFUSAL_COOLDOWN_MS,
    onRefusalTrip,
    hostPolicies = HOST_POLICIES,
    now = Date.now,
    sleep = ms => new Promise(resolve => setTimeout(resolve, ms)),
} = {}) {
    const policyFor = host => (Object.hasOwn(hostPolicies, host) ? hostPolicies[host] : null);
    const tripFor = host => policyFor(host)?.refusalTrip ?? refusalTrip;
    const cooldownFor = host => policyFor(host)?.refusalCooldownMs ?? refusalCooldownMs;
    // host -> when its next request may start: only hosts with minIntervalMs.
    const nextStart = new Map();
    const hosts = new Map(); // host -> { active, waiters: [resolve] }
    // host -> { refusals, openUntil }: only hosts whose latest answer was a
    // refusal, so it stays as small as the set of refusing hosts.
    const refusing = new Map();
    const stats = new Map(); // host -> { trips, notAttempted }

    const closed = host => {
        const r = refusing.get(host);
        return Boolean(r && r.refusals >= tripFor(host) && now() < r.openUntil);
    };
    const answerFor = host => {
        const s = stats.get(host);
        s.notAttempted++;
        return notAttemptedResult(host, refusing.get(host).refusals);
    };
    const record = (host, result) => {
        if (!isRefusal(result)) {
            // A non-object (the Wayback lookup returns a URL or null) says
            // nothing about refusals either way.
            if (result && typeof result === 'object') refusing.delete(host);
            return;
        }
        const r = refusing.get(host) ?? { refusals: 0, openUntil: 0 };
        r.refusals++;
        refusing.set(host, r);
        if (r.refusals >= tripFor(host)) {
            const cooldownMs = cooldownFor(host);
            r.openUntil = now() + cooldownMs;
            const s = stats.get(host) ?? { trips: 0, notAttempted: 0 };
            s.trips++;
            stats.set(host, s);
            onRefusalTrip?.(host, r.refusals, cooldownMs);
        }
    };

    async function gate(host, fn) {
        if (closed(host)) return answerFor(host);
        let state = hosts.get(host);
        if (!state) {
            state = { active: 0, waiters: [] };
            hosts.set(host, state);
        }
        if (state.active < perHost) {
            state.active++;
        } else {
            // The slot is handed over directly on release (below), so
            // `active` already counts this call when it wakes.
            await new Promise(resolve => state.waiters.push(resolve));
        }
        try {
            // Checked again: the host may have tripped while this call waited.
            if (closed(host)) return answerFor(host);
            const interval = policyFor(host)?.minIntervalMs ?? 0;
            if (interval > 0) {
                // Reserved before sleeping, so callers sharing a host with
                // perHost > 1 still start minIntervalMs apart.
                const startAt = Math.max(now(), nextStart.get(host) ?? 0);
                nextStart.set(host, startAt + interval);
                if (startAt > now()) await sleep(startAt - now());
                // From the actual start: a timer that fired late must not
                // shorten the next gap.
                nextStart.set(host, Math.max(nextStart.get(host), now() + interval));
                if (closed(host)) return answerFor(host);
            }
            const result = await fn();
            record(host, result);
            return result;
        } finally {
            const next = state.waiters.shift();
            if (next) {
                next();
            } else if (--state.active === 0) {
                hosts.delete(host);
            }
        }
    }

    gate.refusalStats = () => new Map([...stats].map(([host, s]) => [host, { ...s }]));
    return gate;
}

/**
 * Runs `run(job)` for every job, at most `concurrency` at once and at most one
 * per `keyOf(job)` at once. Picks the first queued job whose key is idle, so a
 * run of citations to one publisher waits its turn without holding up the
 * citations behind it. Resolves when every started job has settled.
 *
 * With `signal` aborted, no new job starts; jobs already running finish. A
 * job that throws is the caller's to record — `run` should catch its own
 * failures — but a throw here never stalls the pool.
 */
export function runHostPool(jobs, run, { concurrency = 1, keyOf, signal } = {}) {
    const queue = [...jobs];
    const busy = new Set();
    let active = 0;

    return new Promise(resolve => {
        const pump = () => {
            while (active < concurrency && queue.length > 0 && !signal?.aborted) {
                const index = queue.findIndex(job => !busy.has(keyOf(job)));
                if (index === -1) break; // every queued host is busy: wait for one to free up
                const [job] = queue.splice(index, 1);
                const key = keyOf(job);
                busy.add(key);
                active++;
                Promise.resolve()
                    .then(() => run(job))
                    .catch(() => {})
                    .finally(() => {
                        busy.delete(key);
                        active--;
                        pump();
                    });
            }
            if (active === 0) resolve();
        };
        pump();
    });
}
