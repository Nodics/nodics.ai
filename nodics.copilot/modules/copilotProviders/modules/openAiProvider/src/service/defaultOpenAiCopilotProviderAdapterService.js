/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
const providerOwner = require('../../../copilotProvider/src/service/defaultCopilotProviderService');
/** @module openAiProvider/service/DefaultOpenAiCopilotProviderAdapterService @description Maps the provider-neutral contract to the OpenAI Responses API without retaining provider state. @layer service @owner openAiProvider @override Projects may override transport while preserving secret and response contracts. */
module.exports = {
    /** Builds the configured HTTPS Responses endpoint. */
    url: function (adapter) { const value = new URL(adapter.connection.protocol + '//' + adapter.connection.host + ':' + adapter.connection.port + adapter.connection.basePath + adapter.connection.responsePath); if (value.protocol !== 'https:' && adapter.connection.allowInsecure !== true) throw new Error('COPILOT_OPENAI_HTTPS_REQUIRED'); return value.toString(); },
    /** Resolves the API key only for the immediate request. */
    secret: function (adapter, dependencies) { return SERVICE.DefaultCopilotSecretResolverService.resolve(adapter.credential.secretRef, dependencies && dependencies.secretResolver); },
    /** Converts provider-neutral base64 evidence to an image data URL without fetching remote content. */
    imageUrl: function (image) {
        if (typeof image !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(image)) throw new Error('COPILOT_OPENAI_IMAGE_INVALID');
        const bytes = Buffer.from(image, 'base64');
        if (bytes.toString('base64').replace(/=+$/, '') !== image.replace(/=+$/, '')) throw new Error('COPILOT_OPENAI_IMAGE_INVALID');
        let mime;
        if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) mime = 'image/jpeg';
        else if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) mime = 'image/png';
        else if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') mime = 'image/webp';
        if (!mime) throw new Error('COPILOT_OPENAI_IMAGE_FORMAT_UNSUPPORTED');
        return 'data:' + mime + ';base64,' + image;
    },
    /** Maps optional image arrays and structured profiles to stateless Responses requests. */
    body: function (request) {
        const adapter = request.adapter, profile = request.profile || {};
        const detail = profile.imageDetail || 'high';
        if (!['low', 'high', 'original', 'auto'].includes(detail)) throw new Error('COPILOT_OPENAI_IMAGE_DETAIL_INVALID');
        const input = request.messages.map(message => {
            if (message.images === undefined) return message;
            if (!Array.isArray(message.images) || typeof message.content !== 'string' || message.role !== 'user') throw new Error('COPILOT_OPENAI_IMAGE_MESSAGE_INVALID');
            return { role: message.role, content: [{ type: 'input_text', text: message.content }].concat(message.images.map(image => ({ type: 'input_image', image_url: this.imageUrl(image), detail: detail }))) };
        });
        const body = { model: adapter.model.name, input: input, store: adapter.model.store === true, max_output_tokens: profile.maximumOutputTokens };
        const modelDefaults = profile.defaultReasoningEffortByModel || {};
        const defaultEffort = profile.reasoningEffort === undefined && Object.hasOwn(modelDefaults, body.model)
            ? modelDefaults[body.model] : undefined;
        const effort = profile.reasoningEffort || adapter.generation?.reasoningEffort || defaultEffort;
        if (effort) {
            if (typeof effort !== 'string') throw new Error('COPILOT_OPENAI_REASONING_EFFORT_INVALID');
            body.reasoning = { effort };
        }
        if (profile.webSearch === true) {
            body.tools = [{ type: 'web_search' }];
            body.include = ['web_search_call.action.sources'];
            body.tool_choice = 'required';
        }
        if (request.responseSchema !== undefined) {
            const format = request.responseSchema;
            if (!format || !/^[a-zA-Z0-9_-]{1,64}$/.test(format.name || '') || !format.schema || format.schema.type !== 'object' || format.schema.additionalProperties !== false)
                throw new Error('COPILOT_OPENAI_RESPONSE_SCHEMA_INVALID');
            body.text = { format: { type: 'json_schema', name: format.name, strict: true, schema: format.schema } };
        } else if (profile.structuredOutput === true) body.text = { format: { type: 'json_object' } };
        return body;
    },
    /** Extracts normalized text and usage from a Responses payload. */
    normalize: function (payload) {
        if (payload?.status !== 'completed' || payload.error || payload.incomplete_details || !Array.isArray(payload.output))
            throw new Error('COPILOT_OPENAI_RESPONSE_INCOMPLETE');
        const content = [];
        for (const item of payload.output) {
            if (!item || (item.status !== undefined && item.status !== 'completed') ||
                (item.content !== undefined && !Array.isArray(item.content)))
                throw new Error('COPILOT_OPENAI_RESPONSE_INCOMPLETE');
            for (const part of item.content || []) {
                if (part?.type === 'refusal') throw new Error('COPILOT_OPENAI_RESPONSE_REFUSED');
                if (part?.type === 'output_text') {
                    if (typeof part.text !== 'string') throw new Error('COPILOT_OPENAI_RESPONSE_INCOMPLETE');
                    content.push(part.text);
                }
            }
        }
        const usage = payload.usage || {};
        return { model: payload.model, content: content.join(''), toolCalls: [], usage: {
            inputTokens: usage.input_tokens ?? null, outputTokens: usage.output_tokens ?? null,
            totalTokens: usage.total_tokens ?? null
        }, finishReason: payload.status, metadata: { providerRequestId: payload.id } };
    },
    /** Executes one bounded Responses API request. */
    invoke: async function (request, dependencies) {
        const connection = request.adapter.connection;
        const owner = global.SERVICE?.DefaultCopilotProviderService || providerOwner;
        const serialized = owner.serializeRequest(this.body(request), request.limits);
        const key = await this.secret(request.adapter, dependencies);
        return owner.requestHttp(this.url(request.adapter), {
            method: 'POST',
            headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json', accept: 'application/json' },
            body: serialized
        }, connection, dependencies, async response => {
            const text = await owner.readResponseText(response, connection.maximumResponseBytes);
            if (!response.ok) throw new Error('COPILOT_OPENAI_HTTP_' + response.status);
            const payload = JSON.parse(text);
            const result = this.normalize(payload);
            result.metadata.sources = this.sources(payload);
            return result;
        });
    },
    /** Preserves bounded HTTP source references returned by search, never model-invented citations. */
    sources: function (payload) {
        const sources = [];
        for (const item of payload.output || []) {
            const candidates = [...(item.action?.sources || []), ...(item.action?.url ? [{ url: item.action.url }] : []), ...(item.action?.urls || []).map(url => ({ url })), ...(item.content || []).flatMap(part => part.annotations || [])];
            for (const source of candidates) {
                if (typeof source.url !== 'string' || source.url.length > 2048 || !/^https?:\/\//.test(source.url)) continue;
                if (!sources.some(value => value.url === source.url)) sources.push({ url: source.url, title: String(source.title || '').slice(0, 200) });
            }
        }
        return sources.slice(0, 50);
    },
    /** Uses the same real API and emits one normalized completion when chunk transport is not selected. */
    invokeStream: async function (request, onEvent, dependencies) { const result = await this.invoke(request, dependencies); onEvent(result); return result; }
};
