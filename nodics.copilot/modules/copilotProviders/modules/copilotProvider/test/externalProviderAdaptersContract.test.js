/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotProvider/test/externalProviderAdaptersContract.test
 * @description Exercises external provider adaptors and their supported credential-reference resolution
 *   paths.
 * @layer test
 * @owner copilotProvider
 * @override Extend the copilotProvider test fixtures and expectations when this owner contract changes.
 */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');

const neutral = require('../src/service/defaultCopilotProviderService');
const secretService = require('../src/service/defaultCopilotSecretResolverService');
const cases = [
    { name: 'openai', module: 'openAiProvider', handler: 'DefaultOpenAiCopilotProviderAdapterService', payload: { id: 'r1', model: 'gpt-test', status: 'completed', output: [{ content: [{ type: 'output_text', text: 'openai-ok' }] }], usage: { input_tokens: 2, output_tokens: 3, total_tokens: 5 } }, expected: 'openai-ok', header: 'authorization' },
    { name: 'claude', module: 'claudeProvider', handler: 'DefaultClaudeCopilotProviderAdapterService', payload: { id: 'm1', model: 'claude-test', stop_reason: 'end_turn', content: [{ type: 'text', text: 'claude-ok' }], usage: { input_tokens: 2, output_tokens: 3 } }, expected: 'claude-ok', header: 'x-api-key' },
    { name: 'gemini', module: 'geminiProvider', handler: 'DefaultGeminiCopilotProviderAdapterService', payload: { responseId: 'g1', candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'gemini-ok' }] } }], usageMetadata: { promptTokenCount: 2, candidatesTokenCount: 3, totalTokenCount: 5 } }, expected: 'gemini-ok', header: 'x-goog-api-key' }
];

cases.forEach(entry => test(entry.name + ' adapter is disabled by default and becomes functional through configuration plus secret resolution', async t => {
    const previous = global.SERVICE;
    t.after(() => { if (previous === undefined) delete global.SERVICE; else global.SERVICE = previous; });
    const properties = require('../../' + entry.module + '/config/properties').copilot.providers;
    const source = properties.adapters[entry.name];
    assert.equal(source.enabled, false);
    assert.equal(source.credential.mode, 'SECRET_REFERENCE');
    const adapter = Object.assign({}, source, { enabled: true, credential: { mode: 'SECRET_REFERENCE', secretRef: 'secret/test' } });
    const configuration = { enabled: true, contractVersion: 1, default: { adapter: entry.name, profile: 'conversation', maximumMessages: 10, maximumRequestBytes: 262144 }, profiles: { conversation: { maximumOutputTokens: 20 } }, adapters: { [entry.name]: adapter } };
    const handler = require('../../' + entry.module + '/src/service/' + source.handler.replace(/^Default/, 'default'));
    let captured;
    global.SERVICE = { DefaultCopilotSecretResolverService: secretService };
    const result = await neutral.invoke({ messages: [{ role: 'user', content: 'hello' }] }, { configuration: configuration,
        services: { [entry.handler]: handler }, secretResolver: reference => reference === 'secret/test' ? 'resolved-test-key' : null,
        fetch: async (url, init) => { captured = { url: url, init: init }; return { ok: true, status: 200, text: async () => JSON.stringify(entry.payload) }; } });
    assert.equal(result.content, entry.expected);
    assert.equal(result.model, entry.payload.model || adapter.model.name);
    assert.match(captured.url, /^https:/);
    assert.ok(captured.init.headers[entry.header]);
    assert.doesNotMatch(JSON.stringify(configuration), /resolved-test-key/);
}));

test('default secret resolver supports environment references and layered credential references', async () => {
    const previousConfig = global.CONFIG;
    const previous = process.env.NODICS_COPILOT_TEST_KEY;
    process.env.NODICS_COPILOT_TEST_KEY = 'runtime-only-test-value';
    global.CONFIG = { get: key => key === 'credentials' ? { 'copilot.test': { value: 'layered-test-value', status: 'ACTIVE', secret: true } } : {} };
    try {
        assert.equal(await secretService.resolve('env:NODICS_COPILOT_TEST_KEY'), 'runtime-only-test-value');
        assert.equal(await secretService.resolve('credentials:copilot.test'), 'layered-test-value');
        await assert.rejects(secretService.resolve('plain-text-secret'), /COPILOT_SECRET_REFERENCE_UNSUPPORTED/);
    } finally {
        if (previousConfig === undefined) delete global.CONFIG; else global.CONFIG = previousConfig;
        if (previous === undefined) delete process.env.NODICS_COPILOT_TEST_KEY;
        else process.env.NODICS_COPILOT_TEST_KEY = previous;
    }
});

for (const entry of cases) {
    test(entry.name + ' uses its configured deadline, cancels oversized responses and refuses redirects', async t => {
        const previous = global.SERVICE;
        t.after(() => { if (previous === undefined) delete global.SERVICE; else global.SERVICE = previous; });
        global.SERVICE = { DefaultCopilotSecretResolverService: secretService, DefaultCopilotProviderService: neutral };
        const config = require('../../' + entry.module + '/config/properties').copilot.providers.adapters[entry.name];
        const handler = require('../../' + entry.module + '/src/service/' + entry.handler.replace(/^Default/, 'default'));
        const adapter = { ...config, connection: { ...config.connection, timeoutMs: 20, maximumResponseBytes: 12 } };
        const request = { adapter, profile: { maximumOutputTokens: 20 }, messages: [{ role: 'user', content: 'sample' }] };
        for (const maximumRequestBytes of [1, 0, -1, true, 'invalid']) {
            let called = false;
            const dispatch = () => { called = true; throw new Error('unexpected dispatch'); };
            await assert.rejects(handler.invoke({ ...request, limits: { maximumRequestBytes } },
                { secretResolver: dispatch, fetch: dispatch }), /COPILOT_PROVIDER_REQUEST_LIMIT_EXCEEDED/);
            assert.equal(called, false);
        }
        const dependencies = { secretResolver: async () => 'fixture-reference' };
        let cancelled = false;
        const oversized = new Response(new ReadableStream({
            start(controller) { controller.enqueue(new Uint8Array(13)); },
            cancel() { cancelled = true; }
        }));
        await assert.rejects(handler.invoke(request, { ...dependencies, fetch: async (url, init) => {
            assert.equal(init.redirect, 'error');
            return oversized;
        } }), /COPILOT_PROVIDER_RESPONSE_LIMIT_EXCEEDED/);
        assert.equal(cancelled, true);
        let calls = 0;
        await assert.rejects(handler.invoke(request, { ...dependencies, fetch: async (url, init) => {
            ++calls;
            return new Response(new ReadableStream({ start(controller) {
                init.signal.addEventListener('abort', () => controller.error(init.signal.reason), { once: true });
            } }));
        } }), { name: 'AbortError' });
        const controller = new AbortController();
        controller.abort();
        await assert.rejects(handler.invoke(request, { ...dependencies, signal: controller.signal,
            fetch: () => { ++calls; throw new Error('unexpected dispatch'); }
        }), { name: 'AbortError' });
        assert.equal(calls, 1);
    });
}
