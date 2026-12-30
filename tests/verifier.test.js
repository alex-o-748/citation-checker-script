import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    verifyCitation,
    verifyGroup,
    isAuthOrBillingError,
    ProviderAuthError,
    makeModelCaller,
    verifyLead,
    verifyUncited,
} from '../service/verifier.js';
import { fitBody } from '../core/lead.js';

const okResponse = (body) => async () => ({
    text: JSON.stringify(body),
    usage: { input: 120, output: 30 },
});

const source = (content, extra = {}) => ({ content, status: 200, error: null, ...extra });

const withContent = body => `Source URL: https://example.com\n\nSource Content:\n${body}`;

// One member of an adjacent-citation group, in the shape
// service/claim-extractor.js's processArticle() produces.
const member = (citationNumber, { url = `https://example.com/${citationNumber}`, pageNum = null, content = null, status = 200, error = null, groupId = 'g1', groupSize = 2, groupIndex = 0 } = {}) => ({
    citationNumber,
    claimText: 'The bridge, built in 1998, cost $200 million.',
    url,
    pageNum,
    groupId,
    groupSize,
    groupIndex,
    source: { content, status, error },
});

test('a no-URL / unfetched source resolves to SOURCE UNAVAILABLE without calling the model', async () => {
    let called = false;
    const result = await verifyCitation('The bridge opened in 1998.', { content: null, status: null }, {
        callModel: async () => { called = true; return { text: '{}', usage: {} }; },
    });

    assert.equal(result.verdict, 'SOURCE UNAVAILABLE');
    assert.equal(result.usage, null);
    assert.equal(result.quoteStatus, null);
    assert.equal(called, false, 'no source content means nothing to send to the model');
});

test('a fetch failure carries its status through untouched', async () => {
    const result = await verifyCitation('The bridge opened in 1998.', { content: null, status: 403 }, {
        callModel: async () => ({ text: '{}', usage: {} }),
    });
    assert.equal(result.fetchStatus, 403, '403 must stay distinguishable from a dead link');
});

// Without this, every SOURCE UNAVAILABLE row in the CSV had a blank
// reason_type, and "this citation has no URL to check" looked exactly like
// "we tried and the fetch failed" — two problems with different owners.
test('a SOURCE UNAVAILABLE row records which kind of unavailable it is', async () => {
    const noUrl = await verifyCitation('The bridge opened in 1998.', {
        content: null, status: null, error: null, unavailableReason: 'no_url',
    }, { callModel: async () => ({ text: '{}', usage: {} }) });
    assert.equal(noUrl.reasonType, 'no_url');

    const failed = await verifyCitation('The bridge opened in 1998.', {
        content: null, status: 402, error: 'HTTP 402', unavailableReason: 'fetch_failed',
    }, { callModel: async () => ({ text: '{}', usage: {} }) });
    assert.equal(failed.reasonType, 'fetch_failed');
    assert.equal(failed.fetchStatus, 402);
});

test('an unavailable source with no reason recorded stays null rather than guessing', async () => {
    const result = await verifyCitation('The bridge opened in 1998.', { content: null }, {
        callModel: async () => ({ text: '{}', usage: {} }),
    });
    assert.equal(result.reasonType, null);
});

test('a supported verdict carries a verified quote', async () => {
    const src = source('Source URL: https://example.com\n\nSource Content:\nAcme Corp was founded in 1985 by John Smith.');
    const result = await verifyCitation('The company was founded in 1985 by John Smith.', src, {
        callModel: okResponse({
            support_score: 95,
            verdict: 'SUPPORTED',
            source_quote: 'Acme Corp was founded in 1985 by John Smith.',
            comments: 'Direct match.',
        }),
    });

    assert.equal(result.verdict, 'SUPPORTED');
    assert.equal(result.supportScore, 95);
    assert.equal(result.quoteStatus, 'exact');
    assert.equal(result.sourceQuote, 'Acme Corp was founded in 1985 by John Smith.');
    assert.deepEqual(result.usage, { input: 120, output: 30 });
});

test('a quote the source does not contain is still recorded, with its own status', async () => {
    const src = source('Source URL: https://example.com\n\nSource Content:\nAcme Corp was founded in 1985.');
    const result = await verifyCitation('The company was founded by John Smith.', src, {
        callModel: okResponse({
            support_score: 40,
            verdict: 'NOT SUPPORTED',
            reason_type: 'omission',
            source_quote: 'John Smith personally founded the company.',
            comments: 'Fabricated — not in the source.',
        }),
    });

    // Per CLAUDE.md: the log/store layer keeps a not-found quote rather than
    // discarding it — that is the row worth inspecting later.
    assert.equal(result.sourceQuote, 'John Smith personally founded the company.');
    assert.equal(result.quoteStatus, 'not-found');
});

test('a malformed model response surfaces as the PARSE_ERROR sentinel, not a throw', async () => {
    const src = source('Source URL: https://example.com\n\nSource Content:\nSome text.');
    const result = await verifyCitation('The bridge opened in 1998.', src, {
        callModel: async () => ({ text: 'not json at all', usage: { input: 5, output: 5 } }),
    });
    assert.equal(result.verdict, 'PARSE_ERROR');
});

test('a transient 503 is retried and eventually succeeds', async () => {
    let attempts = 0;
    const src = source('Source URL: https://example.com\n\nSource Content:\nSome text about a bridge.');
    const result = await verifyCitation('The bridge opened in 1998.', src, {
        callModel: async () => {
            attempts++;
            if (attempts < 3) throw new Error('PublicAI API request failed (503): upstream unavailable');
            return { text: JSON.stringify({ support_score: 80, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' }), usage: {} };
        },
        retry: { maxRetries: 5, minBackoffMs: 0, maxBackoffMs: 0, jitterMs: 0, sleepFn: async () => {} },
    });

    assert.equal(attempts, 3);
    assert.equal(result.verdict, 'SUPPORTED');
});

for (const status of [401, 402, 403]) {
    test(`a ${status} from the model halts with ProviderAuthError rather than retrying`, async () => {
        let attempts = 0;
        const src = source('Source URL: https://example.com\n\nSource Content:\nSome text.');
        await assert.rejects(
            () => verifyCitation('The bridge opened in 1998.', src, {
                callModel: async () => {
                    attempts++;
                    throw new Error(`PublicAI API request failed (${status}): insufficient wallet balance`);
                },
                retry: { maxRetries: 5, minBackoffMs: 0, maxBackoffMs: 0, jitterMs: 0, sleepFn: async () => {} },
            }),
            ProviderAuthError
        );
        assert.equal(attempts, 1, 'an auth/billing error must not be retried');
    });
}

test('a context-length-exceeded failure resolves to a per-citation ERROR result, not a throw, and is not retried', async () => {
    let attempts = 0;
    const src = source('Source URL: https://example.com\n\nSource Content:\nSome very long text about a bridge.');
    const result = await verifyCitation('The bridge opened in 1998.', src, {
        callModel: async () => {
            attempts++;
            throw new Error(
                'Lift Wing API request failed (500): {"error":"VLLMValidationError : This model\'s maximum context ' +
                'length is 32768 tokens. However, you requested 0 output tokens and your prompt contains at least ' +
                '32769 input tokens, for a total of at least 32769 tokens."}'
            );
        },
        retry: { maxRetries: 5, minBackoffMs: 0, maxBackoffMs: 0, jitterMs: 0, sleepFn: async () => {} },
    });

    assert.equal(attempts, 1, 'a context-length failure is permanent for this exact prompt — retrying it is pointless');
    assert.equal(result.verdict, 'ERROR');
    assert.equal(result.reasonType, 'source_too_large');
    assert.match(result.rationale, /maximum context length/);
    assert.equal(result.usage, null, 'no tokens were actually generated');
    assert.equal(result.sourceQuote, null);
    assert.equal(result.quoteStatus, null);
});

test('verifyGroup: a context-length-exceeded failure resolves to a per-group ERROR result, not a throw', async () => {
    const members = [
        member('5', { groupIndex: 0, url: 'https://a.example', content: withContent('A'.repeat(200)) }),
        member('6', { groupIndex: 1, url: 'https://b.example', content: withContent('B'.repeat(200)) }),
    ];
    const result = await verifyGroup(members, {
        callModel: async () => {
            throw new Error('Lift Wing API request failed (500): VLLMValidationError: maximum context length is 32768 tokens');
        },
        retry: { maxRetries: 5, minBackoffMs: 0, maxBackoffMs: 0, jitterMs: 0, sleepFn: async () => {} },
    });

    assert.equal(result.skipped, false);
    assert.equal(result.verdict, 'ERROR');
    assert.equal(result.reasonType, 'source_too_large');
    assert.equal(result.groupId, 'g1');
    assert.deepEqual(result.memberCitationNumbers, ['5', '6']);
    assert.equal(result.usage, null);
});

test('isAuthOrBillingError is narrower than a generic 4xx', () => {
    assert.equal(isAuthOrBillingError(new Error('API request failed (402): no balance')), true);
    assert.equal(isAuthOrBillingError(new Error('API request failed (429): rate limited')), false);
    assert.equal(isAuthOrBillingError(new Error('API request failed (400): bad request')), false);
    assert.equal(isAuthOrBillingError(new Error('socket hang up')), false);
});

test('verifyCitation requires a callModel function', async () => {
    await assert.rejects(
        () => verifyCitation('The bridge opened in 1998.', source('x'), {}),
        TypeError
    );
});

test('makeModelCaller binds provider config without leaking it into the returned function signature', async () => {
    let seenConfig;
    // Swap in a fake by constructing the caller from a fake callProviderAPI
    // is not possible without module mocking, so this test instead checks
    // the returned function's arity/shape contract that verifyCitation relies
    // on: two positional args in, a promise of {text, usage} out.
    const caller = makeModelCaller({ provider: 'claude', apiKey: 'k', model: 'm' });
    assert.equal(typeof caller, 'function');
    assert.equal(caller.length, 2, 'callModel must accept (systemPrompt, userContent)');
});

test('makeModelCaller sends LLM_ROUTER_KEY to tf-llm-router, or an explicit routerKey', async () => {
    const originalFetch = globalThis.fetch;
    const originalKey = process.env.LLM_ROUTER_KEY;
    const seen = [];
    globalThis.fetch = async (url, opts) => {
        seen.push(opts.headers['Authorization']);
        return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'ok' } }] }) };
    };
    try {
        process.env.LLM_ROUTER_KEY = 'from-env';
        await makeModelCaller({ provider: 'liftwing', model: 'm' })('s', 'u');
        await makeModelCaller({ provider: 'liftwing', model: 'm', routerKey: 'explicit' })('s', 'u');
        delete process.env.LLM_ROUTER_KEY;
        await makeModelCaller({ provider: 'liftwing', model: 'm' })('s', 'u');
        assert.deepEqual(seen, ['Bearer from-env', 'Bearer explicit', undefined]);
    } finally {
        globalThis.fetch = originalFetch;
        if (originalKey === undefined) delete process.env.LLM_ROUTER_KEY;
        else process.env.LLM_ROUTER_KEY = originalKey;
    }
});

test('makeModelCaller requires a provider name', () => {
    assert.throws(() => makeModelCaller({}), TypeError);
});

test('verifyGroup skips the model call when at most one member has a usable source', async () => {
    let called = false;
    const members = [
        member('5', { groupIndex: 0, content: withContent('some text'), status: 200 }),
        member('6', { groupIndex: 1, content: null, status: 403, error: 'forbidden' }),
    ];
    const result = await verifyGroup(members, {
        callModel: async () => { called = true; return { text: '{}', usage: {} }; },
    });
    assert.deepEqual(result, { skipped: true, groupId: 'g1' });
    assert.equal(called, false, 'a group with <=1 usable source must not call the model');
});

test('verifyGroup skips when a member\'s own check judged its fetched page unavailable', async () => {
    const members = [
        { groupId: 'g', citationNumber: '1', claimText: 'A long enough claim to check.', url: 'https://a.example', source: { content: 'Source Content:\nreal text', status: 200 } },
        { groupId: 'g', citationNumber: '2', claimText: 'A long enough claim to check.', url: 'https://b.example', source: { content: 'Source Content:\npaywall', status: 200 }, judgedUnavailable: true },
    ];
    let called = false;
    const result = await verifyGroup(members, { callModel: async () => { called = true; return { text: '{}', usage: {} }; } });
    assert.deepEqual(result, { skipped: true, groupId: 'g' });
    assert.equal(called, false);
});

test('verifyGroup calls the model with assembled sources when two or more are usable', async () => {
    const members = [
        member('5', { groupIndex: 0, url: 'https://a.example', content: withContent('The bridge opened in 1998.') }),
        member('6', { groupIndex: 1, url: 'https://b.example', content: withContent('Funding came from state and federal grants.') }),
    ];
    const result = await verifyGroup(members, {
        callModel: okResponse({
            support_score: 88,
            verdict: 'PARTIALLY SUPPORTED',
            source_quote: 'The bridge opened in 1998.',
            comments: 'Only the date is confirmed.',
        }),
    });

    assert.equal(result.skipped, false);
    assert.equal(result.groupId, 'g1');
    assert.deepEqual(result.memberCitationNumbers, ['5', '6']);
    assert.equal(result.verdict, 'PARTIALLY SUPPORTED');
    assert.equal(result.quoteStatus, 'exact');
    assert.deepEqual(result.usage, { input: 120, output: 30 });
});

test('verifyGroup dedupes members sharing the same URL into one source block', async () => {
    const members = [
        member('5', { groupIndex: 0, groupSize: 3, url: 'https://shared.example', content: withContent('Shared source text.') }),
        member('6', { groupIndex: 1, groupSize: 3, url: 'https://shared.example', content: withContent('Shared source text.') }),
        member('7', { groupIndex: 2, groupSize: 3, url: 'https://distinct.example', content: withContent('Distinct source text.') }),
    ];
    let seenUserContent;
    const result = await verifyGroup(members, {
        callModel: async (systemPrompt, userContent) => {
            seenUserContent = userContent;
            return {
                text: JSON.stringify({ support_score: 90, verdict: 'SUPPORTED', source_quote: 'Shared source text.', comments: 'ok' }),
                usage: { input: 1, output: 1 },
            };
        },
    });

    assert.equal(result.skipped, false);
    assert.deepEqual(result.memberCitationNumbers, ['5', '6', '7']);
    // The label is by URL, not citation number (citation numbers are the
    // article's live footnote numbers and can go stale - see
    // assembleGroupSources() in core/prompts.js), so the shared source
    // shows up once, keyed by its URL.
    assert.equal((seenUserContent.match(/Source \(https:\/\/shared\.example\):/g) || []).length, 1, 'the shared source contributes one block, not two');
    assert.match(seenUserContent, /Source \(https:\/\/distinct\.example\):/, 'the distinct source gets its own block');
    assert.ok(!/\[\d+\]/.test(seenUserContent), 'no bracketed citation number should reach the model');
});

test('verifyGroup verifies a quote against any member source, not just the first', async () => {
    const members = [
        member('5', { groupIndex: 0, url: 'https://a.example', content: withContent('Alpha fact only.') }),
        member('6', { groupIndex: 1, url: 'https://b.example', content: withContent('Beta fact confirmed here.') }),
    ];
    const result = await verifyGroup(members, {
        callModel: okResponse({
            support_score: 70,
            verdict: 'PARTIALLY SUPPORTED',
            source_quote: 'Beta fact confirmed here.',
            comments: 'ok',
        }),
    });
    assert.equal(result.quoteStatus, 'exact');
});

for (const status of [401, 402, 403]) {
    test(`verifyGroup halts with ProviderAuthError on a ${status}`, async () => {
        const members = [
            member('5', { groupIndex: 0, url: 'https://a.example', content: withContent('text a') }),
            member('6', { groupIndex: 1, url: 'https://b.example', content: withContent('text b') }),
        ];
        let attempts = 0;
        await assert.rejects(
            () => verifyGroup(members, {
                callModel: async () => {
                    attempts++;
                    throw new Error(`PublicAI API request failed (${status}): insufficient wallet balance`);
                },
                retry: { maxRetries: 5, minBackoffMs: 0, maxBackoffMs: 0, jitterMs: 0, sleepFn: async () => {} },
            }),
            ProviderAuthError
        );
        assert.equal(attempts, 1, 'an auth/billing error must not be retried');
    });
}

test('verifyGroup requires a callModel function', async () => {
    const members = [member('5', { groupIndex: 0, content: withContent('a') })];
    await assert.rejects(() => verifyGroup(members, {}), TypeError);
});

test('verifyGroup requires a non-empty members array', async () => {
    await assert.rejects(
        () => verifyGroup([], { callModel: async () => ({ text: '{}', usage: {} }) }),
        TypeError
    );
});

// --- articleLangCode: verdict comments in the article's language ---

test('verifyCitation passes articleLangCode through to the system prompt', async () => {
    // Unlike main.js (UI language vs. article language can differ — a French
    // UI user can view an English article), the batch pipeline knows the
    // swept wiki's language with certainty, so articleLangCode is passed as
    // both withCommentLanguage() params: a ru/fr/es sweep gets the curated
    // "Write in Russian (русский)" instruction, not just the generic one.
    let capturedSystemPrompt;
    await verifyCitation('The bridge opened in 1998.', source(withContent('The bridge opened in 1998.')), {
        callModel: async systemPrompt => {
            capturedSystemPrompt = systemPrompt;
            return okResponse({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' })();
        },
        articleLangCode: 'ru',
    });
    assert.match(capturedSystemPrompt, /Write the "comments" field in Russian \(русский\)\./);
});

test('verifyCitation falls back to the generic directive for a wiki with no curated language name', async () => {
    let capturedSystemPrompt;
    await verifyCitation('The bridge opened in 1998.', source(withContent('The bridge opened in 1998.')), {
        callModel: async systemPrompt => {
            capturedSystemPrompt = systemPrompt;
            return okResponse({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' })();
        },
        articleLangCode: 'de',
    });
    assert.match(capturedSystemPrompt, /LANGUAGE:.*same language as the claim and source text above, not in English/s);
});

test('verifyCitation leaves the system prompt unlocalized without articleLangCode', async () => {
    let capturedSystemPrompt;
    await verifyCitation('The bridge opened in 1998.', source(withContent('The bridge opened in 1998.')), {
        callModel: async systemPrompt => {
            capturedSystemPrompt = systemPrompt;
            return okResponse({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' })();
        },
    });
    assert.doesNotMatch(capturedSystemPrompt, /LANGUAGE:/);
});

test('verifyGroup passes articleLangCode through to the system prompt', async () => {
    let capturedSystemPrompt;
    const members = [
        member('2', { content: withContent('Alpha body.') }),
        member('3', { url: 'https://example.com/3', content: withContent('Beta body.') }),
    ];
    await verifyGroup(members, {
        callModel: async systemPrompt => {
            capturedSystemPrompt = systemPrompt;
            return okResponse({ support_score: 90, verdict: 'SUPPORTED', source_quote: '', comments: 'ok' })();
        },
        articleLangCode: 'ru',
    });
    assert.match(capturedSystemPrompt, /Write the "comments" field in Russian \(русский\)\./);
});

test('a claim too short to check is SKIPPED without calling the model, even when the source is missing', async () => {
    let called = false;
    const callModel = async () => { called = true; return { text: '{}', usage: {} }; };

    for (const src of [source(withContent('R. Sankar was an Ezhava leader.')), { content: null, unavailableReason: 'no_url' }]) {
        const result = await verifyCitation('R. Sankar', src, { callModel });
        assert.equal(result.verdict, 'SKIPPED');
        assert.equal(result.reasonType, 'claim_too_short');
        assert.equal(result.usage, null);
    }
    assert.equal(called, false);
});

test('a group whose shared claim is too short is skipped without calling the model', async () => {
    let called = false;
    const members = [
        { ...member('1', { content: withContent('first source') }), claimText: 'R. Sankar' },
        { ...member('2', { content: withContent('second source'), groupIndex: 1 }), claimText: 'R. Sankar' },
    ];
    const result = await verifyGroup(members, { callModel: async () => { called = true; return { text: '{}', usage: {} }; } });
    assert.deepEqual(result, { skipped: true, groupId: 'g1' });
    assert.equal(called, false);
});

test('verifyGroup asks callModel for the larger group output budget', async () => {
    let opts;
    const members = [
        member('5', { groupIndex: 0, url: 'https://a.example', content: withContent('A'.repeat(200)) }),
        member('6', { groupIndex: 1, url: 'https://b.example', content: withContent('B'.repeat(200)) }),
    ];
    await verifyGroup(members, {
        callModel: async (_system, _user, o) => {
            opts = o;
            return { text: '{"verdict":"SUPPORTED","support_score":90,"comments":"ok","source_quote":""}', usage: {} };
        },
    });
    assert.deepEqual(opts, { kind: 'group' });
});

const leadInput = {
    sentences: [
        { index: 0, paragraphIndex: 0, text: 'The bridge opened in 1998.' },
        { index: 1, paragraphIndex: 0, text: 'It cost $200 million.' },
    ],
    body: fitBody([{ level: 2, heading: 'History', text: 'The bridge opened to traffic in 1998.' }]),
};

test('verifyLead checks every lead sentence against the body, with the comment-language directive', async () => {
    const prompts = [];
    const callModel = async (systemPrompt, userContent, opts) => {
        prompts.push({ systemPrompt, userContent, opts });
        return {
            text: JSON.stringify([
                { id: 1, verdict: 'SUPPORTED', source_quote: 'The bridge opened to traffic in 1998.', section: 'History' },
                { id: 2, verdict: 'NOT SUPPORTED', reason_type: 'omission', source_quote: '' },
            ]),
            usage: { input: 50, output: 20 },
        };
    };
    const run = await verifyLead(leadInput, { callModel, articleTitle: 'Morrison Bridge', articleLangCode: 'ru' });
    assert.equal(prompts.length, 1);
    assert.deepEqual(prompts[0].opts, { kind: 'lead' });
    assert.match(prompts[0].systemPrompt, /Write the "comments" field in Russian/);
    assert.match(prompts[0].userContent, /^Article: Morrison Bridge$/m);
    assert.deepEqual(run.results.map(r => [r.outcome, r.section, r.quoteStatus]), [
        ['covered', 'History', 'exact'],
        ['not_covered', null, 'empty'],
    ]);
});

test('verifyLead halts on an auth error, and hands any other failure to onChunkError', async () => {
    const denied = async () => { throw new Error('API request failed (402): balance exhausted'); };
    await assert.rejects(verifyLead(leadInput, { callModel: denied, retry: { maxRetries: 1 } }), ProviderAuthError);

    const flaky = async () => { throw new Error('API request failed (503): unavailable'); };
    const seen = [];
    const run = await verifyLead(leadInput, {
        callModel: flaky,
        retry: { maxRetries: 1 },
        onChunkError: error => { seen.push(error.message); return 'retries_exhausted'; },
    });
    assert.equal(seen.length, 1);
    assert.deepEqual(run.results.map(r => r.error), ['retries_exhausted', 'retries_exhausted']);
    await assert.rejects(verifyLead(leadInput, { callModel: flaky, retry: { maxRetries: 1 } }), /503/,
        'with no policy for it, the failure is thrown');
});

test('verifyLead requires a callModel function, and asks nothing of an article with no body', async () => {
    await assert.rejects(() => verifyLead(leadInput, {}), TypeError);
    const callModel = async () => { throw new Error('must not be called'); };
    const run = await verifyLead({ sentences: leadInput.sentences, body: fitBody([]) }, { callModel });
    assert.deepEqual(run.results, []);
});

const uncitedInput = {
    sentences: [
        { index: 0, paragraphIndex: 0, sectionTitle: 'History', text: 'It was designed by Gustave Eiffel.', start: 38 },
        { index: 1, paragraphIndex: 0, sectionTitle: 'History', text: 'It is painted red.', start: 73 },
    ],
    paragraphs: [{ index: 0, sectionTitle: 'History', text: 'The bridge opened to traffic in 1998. It was designed by Gustave Eiffel. It is painted red.' }],
    opening: 'The Morrison Bridge is a bridge.',
};

test('verifyUncited asks for the uncited output budget, in the wiki\'s language, and returns the best findings', async () => {
    const prompts = [];
    const callModel = async (systemPrompt, userContent, opts) => {
        prompts.push({ systemPrompt, userContent, opts });
        return {
            text: JSON.stringify({ issues: [{ id: 1, excerpt: 'Gustave Eiffel', comments: 'Не он.', confidence: 'medium' }] }),
            usage: { input: 80, output: 10 },
        };
    };
    const run = await verifyUncited(uncitedInput, { callModel, articleTitle: 'Morrison Bridge', articleLangCode: 'ru', maxFindings: 1 });
    assert.equal(prompts.length, 1);
    assert.deepEqual(prompts[0].opts, { kind: 'uncited' });
    assert.match(prompts[0].systemPrompt, /Write the "comments" field in Russian/);
    assert.match(prompts[0].userContent, /^Article: Morrison Bridge$/m);
    assert.match(prompts[0].userContent, /^Earlier in the paragraph, for context:\nThe bridge opened to traffic in 1998\.$/m);
    assert.deepEqual(run.findings.map(f => [f.index, f.confidence, f.excerptStatus]), [[0, 'medium', 'exact']]);
});

test('verifyUncited halts on an auth error, and hands any other failure to onChunkError', async () => {
    const denied = async () => { throw new Error('API request failed (401): invalid key'); };
    await assert.rejects(verifyUncited(uncitedInput, { callModel: denied, retry: { maxRetries: 1 } }), ProviderAuthError);
    const flaky = async () => { throw new Error('API request failed (503): unavailable'); };
    const run = await verifyUncited(uncitedInput, {
        callModel: flaky, retry: { maxRetries: 1 }, onChunkError: () => 'retries_exhausted',
    });
    assert.deepEqual(run.unchecked.map(u => u.error), ['retries_exhausted', 'retries_exhausted']);
    await assert.rejects(() => verifyUncited(uncitedInput, {}), TypeError);
});
