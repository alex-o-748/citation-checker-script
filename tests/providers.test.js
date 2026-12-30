import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  callPublicAIAPI,
  callHuggingFaceAPI,
  callLiftwingAPI,
  callClaudeAPI,
  callGeminiAPI,
  callOpenRouterAPI,
  callProviderAPI,
} from '../core/providers.js';

function withMockFetch(fn) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    calls.push({ url, opts });
    return fn(url, opts);
  };
  return {
    calls,
    restore: () => { globalThis.fetch = original; },
  };
}

test('callClaudeAPI sends Anthropic headers and parses response', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      content: [{ type: 'text', text: 'OK' }],
      usage: { input_tokens: 10, output_tokens: 5 },
    }),
  }));
  try {
    const result = await callClaudeAPI({
      apiKey: 'sk-test',
      model: 'claude-3-5-sonnet-20241022',
      systemPrompt: 'system',
      userContent: 'user',
    });
    assert.equal(result.text, 'OK');
    assert.equal(result.usage.input, 10);
    assert.equal(result.usage.output, 5);
    assert.equal(mock.calls[0].opts.headers['x-api-key'], 'sk-test');
  } finally {
    mock.restore();
  }
});

test('callPublicAIAPI posts to workerBase and returns text + usage', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'verdict' } }],
      usage: { prompt_tokens: 100, completion_tokens: 20 },
    }),
  }));
  try {
    const result = await callPublicAIAPI({
      model: 'qwen',
      systemPrompt: 's',
      userContent: 'u',
    });
    assert.equal(result.text, 'verdict');
    assert.ok(mock.calls[0].url.startsWith('https://publicai-proxy.alaexis.workers.dev'));
  } finally {
    mock.restore();
  }
});

test('callHuggingFaceAPI posts to workerBase /hf and returns text + usage', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'hf-verdict' } }],
      usage: { prompt_tokens: 50, completion_tokens: 10 },
    }),
  }));
  try {
    const result = await callHuggingFaceAPI({
      model: 'meta-llama/Llama-3.3-70B-Instruct',
      systemPrompt: 's',
      userContent: 'u',
    });
    assert.equal(result.text, 'hf-verdict');
    assert.equal(result.usage.input, 50);
    assert.equal(result.usage.output, 10);
    assert.equal(mock.calls[0].url, 'https://publicai-proxy.alaexis.workers.dev/hf');
    const sent = JSON.parse(mock.calls[0].opts.body);
    assert.equal(sent.model, 'meta-llama/Llama-3.3-70B-Instruct');
  } finally {
    mock.restore();
  }
});

test('callHuggingFaceAPI with apiKey hits HF router with Bearer header', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'hf-direct' } }],
      usage: { prompt_tokens: 30, completion_tokens: 5 },
    }),
  }));
  try {
    const result = await callHuggingFaceAPI({
      apiKey: 'hf_test_key',
      model: 'meta-llama/Llama-3.3-70B-Instruct',
      systemPrompt: 's',
      userContent: 'u',
    });
    assert.equal(result.text, 'hf-direct');
    assert.equal(mock.calls[0].url, 'https://router.huggingface.co/v1/chat/completions');
    assert.equal(mock.calls[0].opts.headers['Authorization'], 'Bearer hf_test_key');
  } finally {
    mock.restore();
  }
});

test('callHuggingFaceAPI without apiKey omits Authorization header', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'ok' } }],
      usage: {},
    }),
  }));
  try {
    await callHuggingFaceAPI({ model: 'm', systemPrompt: 's', userContent: 'u' });
    assert.equal(mock.calls[0].url, 'https://publicai-proxy.alaexis.workers.dev/hf');
    assert.equal(mock.calls[0].opts.headers['Authorization'], undefined);
  } finally {
    mock.restore();
  }
});

test('callHuggingFaceAPI returns usage.cost_usd: null (HF does not surface per-call cost)', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'ok' } }],
      usage: { prompt_tokens: 40, completion_tokens: 8 },
    }),
  }));
  try {
    const result = await callHuggingFaceAPI({ model: 'm', systemPrompt: 's', userContent: 'u' });
    assert.equal(result.usage.cost_usd, null);
    assert.equal(result.usage.input, 40);
    assert.equal(result.usage.output, 8);
  } finally {
    mock.restore();
  }
});

test('callHuggingFaceAPI surfaces upstream error messages', async () => {
  const mock = withMockFetch(async () => ({
    ok: false,
    status: 429,
    text: async () => JSON.stringify({ error: { message: 'rate limited' } }),
  }));
  try {
    await assert.rejects(
      () => callHuggingFaceAPI({ model: 'm', systemPrompt: 's', userContent: 'u' }),
      /HuggingFace API request failed \(429\): rate limited/
    );
  } finally {
    mock.restore();
  }
});

test('callOpenAICompatibleChat maps 413 to a legible, actionable message', async () => {
  // The CORS proxy caps request-body size; an oversized source comes back as
  // HTTP 413. Surface a message that tells the user how to recover rather than
  // the raw "Request body too large".
  const mock = withMockFetch(async () => ({
    ok: false,
    status: 413,
    text: async () => JSON.stringify({ error: { message: 'Request body too large' } }),
  }));
  try {
    await assert.rejects(
      () => callHuggingFaceAPI({ model: 'm', systemPrompt: 's', userContent: 'u' }),
      (err) => {
        assert.match(err.message, /too large to send/);
        assert.match(err.message, /Trim the source text/);
        assert.doesNotMatch(err.message, /request failed \(413\)/);
        return true;
      }
    );
  } finally {
    mock.restore();
  }
});

test('callOpenAICompatibleChat maps empty content + finish_reason "length" to a budget message', async () => {
  // Reasoning models (gpt-oss) can spend the whole output budget reasoning and
  // return empty content with finish_reason "length". Name that specifically.
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: '', reasoning_content: 'thinking...' }, finish_reason: 'length' }],
      usage: { prompt_tokens: 26000, completion_tokens: 8192 },
    }),
  }));
  try {
    await assert.rejects(
      () => callHuggingFaceAPI({ model: 'openai/gpt-oss-20b', systemPrompt: 's', userContent: 'u' }),
      (err) => {
        assert.match(err.message, /ran out of output budget/);
        assert.doesNotMatch(err.message, /Invalid API response format/);
        return true;
      }
    );
  } finally {
    mock.restore();
  }
});

test('callOpenAICompatibleChat still reports invalid format for empty content without length', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: '' }, finish_reason: 'stop' }],
      usage: {},
    }),
  }));
  try {
    await assert.rejects(
      () => callHuggingFaceAPI({ model: 'm', systemPrompt: 's', userContent: 'u' }),
      /Invalid API response format/
    );
  } finally {
    mock.restore();
  }
});

test('callOpenAICompatibleChat defaults max_tokens to 16384 (headroom for reasoning models)', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content: 'ok' } }], usage: {} }),
  }));
  try {
    await callHuggingFaceAPI({ model: 'm', systemPrompt: 's', userContent: 'u' });
    const sent = JSON.parse(mock.calls[0].opts.body);
    assert.equal(sent.max_tokens, 16384);
  } finally {
    mock.restore();
  }
});

test('callLiftwingAPI defaults to Toolforge with no auth and caps max_tokens at 4096', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'lw-verdict' } }],
      usage: { prompt_tokens: 60, completion_tokens: 12 },
    }),
  }));
  try {
    const result = await callLiftwingAPI({
      model: 'llm-qwen3-14b',
      systemPrompt: 's',
      userContent: 'u',
    });
    assert.equal(result.text, 'lw-verdict');
    assert.equal(result.usage.input, 60);
    assert.equal(result.usage.output, 12);
    assert.equal(mock.calls[0].url, 'https://llm-router.toolforge.org/liftwing');
    // The Toolforge router holds any credential, so no Bearer here.
    assert.equal(mock.calls[0].opts.headers['Authorization'], undefined);
    const sent = JSON.parse(mock.calls[0].opts.body);
    assert.equal(sent.model, 'llm-qwen3-14b');
    // The worker clamps max_tokens to 4096; default to that rather than 16384.
    assert.equal(sent.max_tokens, 4096);
  } finally {
    mock.restore();
  }
});

test('callLiftwingAPI permits an explicit workerBase override', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content: 'ok' } }] }),
  }));
  try {
    await callLiftwingAPI({
      model: 'm', systemPrompt: 's', userContent: 'u',
      workerBase: 'https://example.test/router',
    });
    assert.equal(mock.calls[0].url, 'https://example.test/router/liftwing');
  } finally {
    mock.restore();
  }
});

const okChat = async () => ({
  ok: true,
  status: 200,
  json: async () => ({ choices: [{ message: { content: 'ok' } }] }),
});

test('callLiftwingAPI sends a routerKey to tf-llm-router as a Bearer token', async () => {
  const mock = withMockFetch(okChat);
  try {
    await callLiftwingAPI({ model: 'm', systemPrompt: 's', userContent: 'u', routerKey: 'k1' });
    assert.equal(mock.calls[0].url, 'https://llm-router.toolforge.org/liftwing');
    assert.equal(mock.calls[0].opts.headers['Authorization'], 'Bearer k1');
  } finally {
    mock.restore();
  }
});

test('a routerKey never leaves for any host but tf-llm-router', async () => {
  const mock = withMockFetch(okChat);
  try {
    await callLiftwingAPI({
      model: 'm', systemPrompt: 's', userContent: 'u', routerKey: 'k1',
      workerBase: 'https://example.test/router',
    });
    // The keyless /hf default is the Cloudflare worker.
    await callHuggingFaceAPI({ model: 'm', systemPrompt: 's', userContent: 'u', routerKey: 'k1' });
    // A look-alike host must not match on prefix.
    await callLiftwingAPI({
      model: 'm', systemPrompt: 's', userContent: 'u', routerKey: 'k1',
      workerBase: 'https://llm-router.toolforge.org.example.test',
    });
    for (const call of mock.calls) {
      assert.equal(call.opts.headers['Authorization'], undefined, call.url);
    }
  } finally {
    mock.restore();
  }
});

test('callHuggingFaceAPI sends a routerKey to the router /hf, and the user key to HF direct', async () => {
  const mock = withMockFetch(okChat);
  try {
    await callHuggingFaceAPI({
      model: 'm', systemPrompt: 's', userContent: 'u', routerKey: 'k1',
      workerBase: 'https://llm-router.toolforge.org',
      extraHeaders: { 'X-Extra': '1' },
    });
    assert.equal(mock.calls[0].url, 'https://llm-router.toolforge.org/hf');
    assert.equal(mock.calls[0].opts.headers['Authorization'], 'Bearer k1');
    assert.equal(mock.calls[0].opts.headers['X-Extra'], '1');

    await callHuggingFaceAPI({
      apiKey: 'hf-user', model: 'm', systemPrompt: 's', userContent: 'u', routerKey: 'k1',
      workerBase: 'https://llm-router.toolforge.org',
    });
    assert.equal(mock.calls[1].url, 'https://router.huggingface.co/v1/chat/completions');
    assert.equal(mock.calls[1].opts.headers['Authorization'], 'Bearer hf-user');
  } finally {
    mock.restore();
  }
});

test('callProviderAPI passes routerKey through to the Lift Wing call', async () => {
  const mock = withMockFetch(okChat);
  try {
    await callProviderAPI('liftwing', { model: 'm', systemPrompt: 's', userContent: 'u', routerKey: 'k2' });
    assert.equal(mock.calls[0].opts.headers['Authorization'], 'Bearer k2');
  } finally {
    mock.restore();
  }
});

test('callProviderAPI dispatches liftwing to /liftwing', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'ok' } }],
      usage: {},
    }),
  }));
  try {
    await callProviderAPI('liftwing', {
      model: 'llm-qwen3-14b',
      systemPrompt: 's',
      userContent: 'u',
    });
    assert.ok(mock.calls[0].url.endsWith('/liftwing'));
  } finally {
    mock.restore();
  }
});

test('callProviderAPI dispatches liftwing-safeguard to /liftwing with its model', async () => {
  // Lift Wing serves this model behind KServe :predict; tf-llm-router
  // translates it, so the client sends an ordinary chat-completions body.
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'ok' } }],
      usage: {},
    }),
  }));
  try {
    await callProviderAPI('liftwing-safeguard', {
      model: 'llm-gpt-oss-safeguard-20b',
      systemPrompt: 's',
      userContent: 'u',
    });
    assert.equal(mock.calls[0].url, 'https://llm-router.toolforge.org/liftwing');
    assert.equal(JSON.parse(mock.calls[0].opts.body).model, 'llm-gpt-oss-safeguard-20b');
  } finally {
    mock.restore();
  }
});

test('callProviderAPI dispatches huggingface to /hf', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'ok' } }],
      usage: {},
    }),
  }));
  try {
    await callProviderAPI('huggingface', {
      model: 'meta-llama/Llama-3.3-70B-Instruct',
      systemPrompt: 's',
      userContent: 'u',
    });
    assert.ok(mock.calls[0].url.endsWith('/hf'));
  } finally {
    mock.restore();
  }
});

test('callProviderAPI dispatches to the named provider', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ content: [{ type: 'text', text: 'via-dispatcher' }], usage: {} }),
  }));
  try {
    const result = await callProviderAPI('claude', {
      apiKey: 'k',
      model: 'm',
      systemPrompt: 's',
      userContent: 'u',
    });
    assert.equal(result.text, 'via-dispatcher');
  } finally {
    mock.restore();
  }
});

test('callProviderAPI throws on unknown provider', async () => {
  await assert.rejects(
    () => callProviderAPI('nope', {}),
    /Unknown provider: nope/
  );
});

test('callGeminiAPI sends the key in the header and keeps it out of the URL', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text: 'OK' }] } }] }),
  }));
  try {
    await callGeminiAPI({
      apiKey: 'test-key', model: 'gemini-2.5-flash', systemPrompt: 's', userContent: 'u',
    });
    const { url, opts } = mock.calls[0];
    assert.equal(new URL(url).searchParams.has('key'), false);
    assert.equal(opts.headers['x-goog-api-key'], 'test-key');
  } finally {
    mock.restore();
  }
});

test('callGeminiAPI requests JSON-only output via responseMimeType', async () => {
  // Issue #75: Gemini occasionally emits prose, markdown-fenced JSON, or
  // truncated JSON which the verdict parser then fails to read. Setting
  // responseMimeType: application/json constrains Gemini to emit syntactically
  // valid JSON, recovering parse-failed rows.
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: '{"verdict":"Supported"}' }] } }],
      usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 },
    }),
  }));
  try {
    await callGeminiAPI({
      apiKey: 'k',
      model: 'gemini-2.5-flash',
      systemPrompt: 's',
      userContent: 'u',
    });
    const body = JSON.parse(mock.calls[0].opts.body);
    assert.equal(body.generationConfig.responseMimeType, 'application/json');
  } finally {
    mock.restore();
  }
});

test('callOpenRouterAPI hits OpenRouter API with attribution headers and surfaces cost', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'or-verdict' } }],
      usage: { prompt_tokens: 80, completion_tokens: 12, cost: 0.000345 },
    }),
  }));
  try {
    const result = await callOpenRouterAPI({
      apiKey: 'or_test_key',
      model: 'qwen/qwen3-32b',
      systemPrompt: 's',
      userContent: 'u',
    });
    assert.equal(result.text, 'or-verdict');
    assert.equal(result.usage.input, 80);
    assert.equal(result.usage.output, 12);
    assert.equal(result.usage.cost_usd, 0.000345);
    assert.equal(mock.calls[0].url, 'https://openrouter.ai/api/v1/chat/completions');
    assert.equal(mock.calls[0].opts.headers['Authorization'], 'Bearer or_test_key');
    assert.ok(mock.calls[0].opts.headers['HTTP-Referer']);
    assert.ok(mock.calls[0].opts.headers['X-Title']);
  } finally {
    mock.restore();
  }
});

test('callOpenRouterAPI forwards responseFormat as request_body.response_format', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: '{"verdict":"SUPPORTED"}' } }],
      usage: { prompt_tokens: 10, completion_tokens: 2 },
    }),
  }));
  try {
    await callOpenRouterAPI({
      apiKey: 'k',
      model: 'ibm-granite/granite-4.1-8b',
      systemPrompt: 's',
      userContent: 'u',
      responseFormat: { type: 'json_object' },
    });
    const body = JSON.parse(mock.calls[0].opts.body);
    assert.deepEqual(body.response_format, { type: 'json_object' });
  } finally {
    mock.restore();
  }
});

test('callOpenRouterAPI omits response_format when not supplied', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'x' } }],
      usage: { prompt_tokens: 10, completion_tokens: 2 },
    }),
  }));
  try {
    await callOpenRouterAPI({ apiKey: 'k', model: 'm', systemPrompt: 's', userContent: 'u' });
    const body = JSON.parse(mock.calls[0].opts.body);
    assert.equal(body.response_format, undefined);
  } finally {
    mock.restore();
  }
});

test('callOpenRouterAPI returns cost_usd: null when usage.cost missing', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'no-cost' } }],
      usage: { prompt_tokens: 10, completion_tokens: 2 },
    }),
  }));
  try {
    const result = await callOpenRouterAPI({
      apiKey: 'k',
      model: 'm',
      systemPrompt: 's',
      userContent: 'u',
    });
    assert.equal(result.usage.cost_usd, null);
  } finally {
    mock.restore();
  }
});

test('callOpenRouterAPI forwards extraBody fields into the request body', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'ok' } }],
      usage: { prompt_tokens: 1, completion_tokens: 1 },
    }),
  }));
  try {
    await callOpenRouterAPI({
      apiKey: 'k',
      model: 'nvidia/nemotron-nano-9b-v2',
      systemPrompt: 's',
      userContent: 'u',
      extraBody: { reasoning: { enabled: false } },
    });
    const body = JSON.parse(mock.calls[0].opts.body);
    assert.deepEqual(body.reasoning, { enabled: false });
    assert.equal(body.model, 'nvidia/nemotron-nano-9b-v2');
  } finally {
    mock.restore();
  }
});

test('callOpenRouterAPI omits extraBody fields when not provided', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'ok' } }],
      usage: { prompt_tokens: 1, completion_tokens: 1 },
    }),
  }));
  try {
    await callOpenRouterAPI({
      apiKey: 'k',
      model: 'm',
      systemPrompt: 's',
      userContent: 'u',
    });
    const body = JSON.parse(mock.calls[0].opts.body);
    assert.equal(body.reasoning, undefined);
  } finally {
    mock.restore();
  }
});

test('callOpenRouterAPI surfaces upstream error messages', async () => {
  const mock = withMockFetch(async () => ({
    ok: false,
    status: 402,
    text: async () => JSON.stringify({ error: { message: 'insufficient credits' } }),
  }));
  try {
    await assert.rejects(
      () => callOpenRouterAPI({ apiKey: 'k', model: 'm', systemPrompt: 's', userContent: 'u' }),
      /OpenRouter API request failed \(402\): insufficient credits/
    );
  } finally {
    mock.restore();
  }
});

test('callProviderAPI dispatches openrouter to OpenRouter API', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'via-dispatcher' } }],
      usage: {},
    }),
  }));
  try {
    const result = await callProviderAPI('openrouter', {
      apiKey: 'k',
      model: 'm',
      systemPrompt: 's',
      userContent: 'u',
    });
    assert.equal(result.text, 'via-dispatcher');
    assert.ok(mock.calls[0].url.startsWith('https://openrouter.ai/'));
  } finally {
    mock.restore();
  }
});

test('callPublicAIAPI honors maxTokens parameter (overrides default)', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'ok' } }],
      usage: {},
    }),
  }));
  try {
    await callPublicAIAPI({
      model: 'm',
      systemPrompt: 's',
      userContent: 'u',
      maxTokens: 500,
    });
    const sent = JSON.parse(mock.calls[0].opts.body);
    assert.equal(sent.max_tokens, 500);
  } finally {
    mock.restore();
  }
});

test('callClaudeAPI honors maxTokens parameter', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      content: [{ type: 'text', text: 'ok' }],
      usage: { input_tokens: 0, output_tokens: 0 },
    }),
  }));
  try {
    await callClaudeAPI({
      apiKey: 'k',
      model: 'm',
      systemPrompt: 's',
      userContent: 'u',
      maxTokens: 750,
    });
    const sent = JSON.parse(mock.calls[0].opts.body);
    assert.equal(sent.max_tokens, 750);
  } finally {
    mock.restore();
  }
});

test('callClaudeAPI sets output_config.effort when effort is passed', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      content: [{ type: 'text', text: 'ok' }],
      usage: { input_tokens: 0, output_tokens: 0 },
    }),
  }));
  try {
    await callClaudeAPI({
      apiKey: 'k',
      model: 'claude-sonnet-5',
      systemPrompt: 's',
      userContent: 'u',
      effort: 'medium',
    });
    const sent = JSON.parse(mock.calls[0].opts.body);
    assert.deepEqual(sent.output_config, { effort: 'medium' });
  } finally {
    mock.restore();
  }
});

test('callClaudeAPI omits output_config when effort is not passed', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      content: [{ type: 'text', text: 'ok' }],
      usage: { input_tokens: 0, output_tokens: 0 },
    }),
  }));
  try {
    await callClaudeAPI({
      apiKey: 'k',
      model: 'claude-sonnet-4-5-20250929',
      systemPrompt: 's',
      userContent: 'u',
    });
    const sent = JSON.parse(mock.calls[0].opts.body);
    assert.equal(sent.output_config, undefined);
  } finally {
    mock.restore();
  }
});

test('callGeminiAPI honors maxTokens parameter (maps to maxOutputTokens)', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: 'ok' }] } }],
      usageMetadata: {},
    }),
  }));
  try {
    await callGeminiAPI({
      apiKey: 'k',
      model: 'm',
      systemPrompt: 's',
      userContent: 'u',
      maxTokens: 1100,
    });
    const sent = JSON.parse(mock.calls[0].opts.body);
    assert.equal(sent.generationConfig.maxOutputTokens, 1100);
  } finally {
    mock.restore();
  }
});

test('callOpenAIAPI honors maxTokens parameter', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: 'ok' } }],
      usage: {},
    }),
  }));
  try {
    const { callOpenAIAPI } = await import('../core/providers.js');
    await callOpenAIAPI({
      apiKey: 'k',
      model: 'm',
      systemPrompt: 's',
      userContent: 'u',
      maxTokens: 600,
    });
    const sent = JSON.parse(mock.calls[0].opts.body);
    assert.equal(sent.max_tokens, 600);
  } finally {
    mock.restore();
  }
});

test('callOpenAICompatibleChat-based providers honor temperature parameter (default 0.1)', async () => {
  // Default temperature = 0.1
  let mock = withMockFetch(async () => ({
    ok: true, status: 200,
    json: async () => ({ choices: [{ message: { content: 'ok' } }], usage: {} }),
  }));
  try {
    await callPublicAIAPI({ model: 'm', systemPrompt: 's', userContent: 'u' });
    let sent = JSON.parse(mock.calls[0].opts.body);
    assert.equal(sent.temperature, 0.1);
  } finally {
    mock.restore();
  }

  // Override via temperature parameter
  mock = withMockFetch(async () => ({
    ok: true, status: 200,
    json: async () => ({ choices: [{ message: { content: 'ok' } }], usage: {} }),
  }));
  try {
    await callPublicAIAPI({ model: 'm', systemPrompt: 's', userContent: 'u', temperature: 0.5 });
    let sent = JSON.parse(mock.calls[0].opts.body);
    assert.equal(sent.temperature, 0.5);
  } finally {
    mock.restore();
  }
});

test('callOpenAIAPI honors temperature parameter (default 0.1, override works)', async () => {
  const { callOpenAIAPI } = await import('../core/providers.js');
  const mock = withMockFetch(async () => ({
    ok: true, status: 200,
    json: async () => ({ choices: [{ message: { content: 'ok' } }], usage: {} }),
  }));
  try {
    await callOpenAIAPI({
      apiKey: 'k', model: 'm', systemPrompt: 's', userContent: 'u', temperature: 0.3,
    });
    const sent = JSON.parse(mock.calls[0].opts.body);
    assert.equal(sent.temperature, 0.3);
  } finally {
    mock.restore();
  }
});

test('callGeminiAPI default temperature is 0.1 (was 0.0; aligned with other providers)', async () => {
  const mock = withMockFetch(async () => ({
    ok: true, status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: 'ok' }] } }],
      usageMetadata: {},
    }),
  }));
  try {
    await callGeminiAPI({
      apiKey: 'k', model: 'm', systemPrompt: 's', userContent: 'u',
    });
    const body = JSON.parse(mock.calls[0].opts.body);
    assert.equal(body.generationConfig.temperature, 0.1);
  } finally {
    mock.restore();
  }
});

test('callGeminiAPI honors temperature parameter override', async () => {
  const mock = withMockFetch(async () => ({
    ok: true, status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: 'ok' }] } }],
      usageMetadata: {},
    }),
  }));
  try {
    await callGeminiAPI({
      apiKey: 'k', model: 'm', systemPrompt: 's', userContent: 'u', temperature: 0.7,
    });
    const body = JSON.parse(mock.calls[0].opts.body);
    assert.equal(body.generationConfig.temperature, 0.7);
  } finally {
    mock.restore();
  }
});

test('callGeminiAPI uses structured systemInstruction + contents by default', async () => {
  const mock = withMockFetch(async () => ({
    ok: true, status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: 'ok' }] } }],
      usageMetadata: {},
    }),
  }));
  try {
    await callGeminiAPI({
      apiKey: 'k', model: 'm', systemPrompt: 'SYS', userContent: 'USR',
    });
    const body = JSON.parse(mock.calls[0].opts.body);
    assert.deepEqual(body.systemInstruction, { parts: [{ text: 'SYS' }] });
    assert.deepEqual(body.contents, [{ parts: [{ text: 'USR' }] }]);
  } finally {
    mock.restore();
  }
});

test('callGeminiAPI with useStructuredPrompt:false concatenates system+user', async () => {
  const mock = withMockFetch(async () => ({
    ok: true, status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: 'ok' }] } }],
      usageMetadata: {},
    }),
  }));
  try {
    await callGeminiAPI({
      apiKey: 'k', model: 'm', systemPrompt: 'SYS', userContent: 'USR',
      useStructuredPrompt: false,
    });
    const body = JSON.parse(mock.calls[0].opts.body);
    assert.equal(body.systemInstruction, undefined);
    assert.deepEqual(body.contents, [{ parts: [{ text: 'SYS\n\nUSR' }] }]);
  } finally {
    mock.restore();
  }
});

test('callClaudeAPI throws on non-ok response', async () => {
  const mock = withMockFetch(async () => ({
    ok: false,
    status: 401,
    text: async () => 'unauthorized',
  }));
  try {
    await assert.rejects(
      () => callClaudeAPI({ apiKey: 'bad', model: 'm', systemPrompt: 's', userContent: 'u' }),
      /401/
    );
  } finally {
    mock.restore();
  }
});

// Regression guard: a model with adaptive thinking on (Sonnet 5, Opus 5/4.7/4.8,
// Fable 5 — enabled by default when `thinking` is omitted, which this codebase
// never sets) returns a `thinking` block before the `text` block. Indexing
// content[0] blindly grabbed the thinking block, which has no `.text`, and
// downstream parsing crashed on `undefined.trim()` — surfaced as
// "Cannot read properties of undefined (reading 'trim')" with no indication
// this was a Claude response-shape issue. Sonnet 4.6/Opus 4.6 don't hit this
// (thinking requires opting in there), which is why it wasn't caught earlier.

test('callClaudeAPI finds the text block when a thinking block precedes it', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      content: [
        { type: 'thinking', thinking: 'reasoning about the claim...' },
        { type: 'text', text: 'the actual verdict JSON' },
      ],
      usage: { input_tokens: 10, output_tokens: 50 },
    }),
  }));
  try {
    const result = await callClaudeAPI({
      apiKey: 'k', model: 'claude-sonnet-5', systemPrompt: 's', userContent: 'u', effort: 'medium',
    });
    assert.equal(result.text, 'the actual verdict JSON');
  } finally {
    mock.restore();
  }
});

test('callClaudeAPI throws a clear error when no text block is present', async () => {
  const mock = withMockFetch(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      content: [{ type: 'thinking', thinking: 'only reasoning, no answer' }],
      usage: { input_tokens: 10, output_tokens: 50 },
      stop_reason: 'max_tokens',
    }),
  }));
  try {
    await assert.rejects(
      () => callClaudeAPI({ apiKey: 'k', model: 'claude-sonnet-5', systemPrompt: 's', userContent: 'u' }),
      (err) => {
        assert.match(err.message, /no text block/);
        assert.match(err.message, /max_tokens/);
        return true;
      }
    );
  } finally {
    mock.restore();
  }
});
