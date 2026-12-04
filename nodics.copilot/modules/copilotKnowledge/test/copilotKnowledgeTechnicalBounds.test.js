/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotKnowledge/test/copilotKnowledgeTechnicalBounds.test
 * @description Checks effective Knowledge technical limits and the supported zero-overlap setting.
 * @layer test
 * @owner copilotKnowledge
 * @override Extend the copilotKnowledge test fixtures and expectations when this owner contract changes.
 */
'use strict';

// @nodics-capability-behavior @nodics-area copilot
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const defaults = require('../config/properties').copilot.knowledge;
const core = require('../../copilotCore/config/properties').copilot.core;
const chunks = require('../src/service/defaultCopilotKnowledgeChunkService');
const retrieval = require('../src/service/defaultCopilotKnowledgeRetrievalService');
const repository = require('../src/service/defaultCopilotRepositoryKnowledgeSourceProviderService');
const publication = require('../src/service/defaultCopilotKnowledgePublicationService');
const ingestion = require('../src/service/defaultCopilotKnowledgeIngestionService');
const runtime = require('../src/service/defaultCopilotKnowledgeRuntimeService');
const models = require('../src/service/defaultCopilotKnowledgeModelService');
const evidence = require('../src/service/defaultCopilotKnowledgeService');

function install(t, values) {
    for (const [name, value] of Object.entries(values)) {
        const previous = Object.getOwnPropertyDescriptor(global, name);
        t.after(() => {
            if (previous) Object.defineProperty(global, name, previous);
            else delete global[name];
        });
        global[name] = value;
    }
}

test('Knowledge uses effective technical defaults and accepts zero overlap', t => {
    const knowledge = structuredClone(defaults);
    knowledge.ingestion.chunkCharacters = 500;
    knowledge.ingestion.chunkOverlapCharacters = 0;
    knowledge.retrieval.maximumSize = 3;
    knowledge.retrieval.defaultSize = 2;
    knowledge.retrieval.maximumQueryCharacters = 5;
    knowledge.retrieval.maximumExcerptCharacters = 3;
    install(t, { CONFIG: { get: () => ({ knowledge, core: { ...core, defaultLocale: 'fr' } }) } });
    const file = { relativePath: 'guide', content: 'a'.repeat(500) + 'b'.repeat(30) };
    const source = { code: 'guide' };
    assert.deepEqual(chunks.chunk(file, source).map(x => x.content.length), [500, 30]);
    assert.equal(chunks.chunk(file, source, { chunkOverlapCharacters: 10 })[1].content.length, 40);
    assert.equal(retrieval.normalizeRequest({ query: 'text', indexTenant: 'tenant' }, {}).size, 2);
    assert.equal(retrieval.resultSize(30, {}), 3);
    assert.throws(() => retrieval.normalizeRequest({ query: 'longer', indexTenant: 'tenant' }, {}));
    assert.throws(() => retrieval.resultSize(0, {}));
    assert.equal(retrieval.toEvidence({ payload: { content: 'abcdef' } }, {}).excerpt, 'abc');
    const chunk = { code: 'x', allowedChannels: [], version: '1' };
    const builder = { build: data => data };
    assert.equal(ingestion.buildProjection(chunk, {}, {}, builder).locale, 'fr');
    assert.equal(ingestion.buildProjection(chunk, { locale: 'de' }, {}, builder).locale, 'de');
    delete knowledge.ingestion.chunkCharacters;
    assert.throws(() => chunks.chunk(file, source), /BOUND_INVALID/);
    for (const invalid of [0, -2, Infinity, NaN, '', false, [4], 1.25]) {
        assert.throws(() => retrieval.normalizeRequest({ query: 'text', indexTenant: 'tenant' }, { maximumQueryCharacters: invalid }));
        assert.throws(() => repository.effectiveConfiguration(source, { maximumSourceBytes: invalid }));
    }
    assert.throws(() => repository.effectiveConfiguration({ limits: { maximumFiles: 'bad' } }, {}));
});

test('repository and governed model readers enforce the same source limits before releasing records', async t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-knowledge-owner-limits-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    fs.writeFileSync(path.join(root, 'guide.md'), 'abcde');
    const source = { code: 'guide', repository: 'repo', classification: 'INTERNAL', paths: ['**/*'] };
    const config = { ...defaults.ingestion, allowedExtensions: ['.md'], maximumFileBytes: 5, maximumSourceBytes: 5 };
    const options = { repositoryRoots: { repo: root }, configuration: config };
    assert.equal((await repository.read(source, options)).length, 1);
    await assert.rejects(repository.read({ ...source, limits: { maximumFileBytes: 4 } }, options), /FILE_BOUND_EXCEEDED/);
    fs.writeFileSync(path.join(root, 'next.md'), 'x');
    await assert.rejects(repository.read(source, options), /SOURCE_BYTE_LIMIT_EXCEEDED/);
    await assert.rejects(repository.read({ ...source, limits: { maximumFiles: 1 } }, options), /FILE_LIMIT_EXCEEDED/);

    let totalCount = 1;
    const service = { ...models, readDescriptor: async () => ({
        schemaName: 'item', queryCapabilities: { allowedPageSizes: [1], sortableFields: ['code'] }
    }), owner: () => ({}), invoke: async () => ({
        pageNumber: 1, pageSize: 1, totalCount, records: [{ code: 'one', label: 'yes' }]
    }) };
    install(t, { SERVICE: { DefaultCopilotDatabaseSourceService: {
        searchOperation: () => ({}), inspectionFields: () => [{ name: 'code', primary: true }],
        responseData: response => response
    } }, CLASSES: { NodicsError: Error } });
    const selection = { fields: ['label'] };
    assert.equal((await service.read({}, {}, selection, defaults.ingestion))[0].content, 'label: yes');
    await assert.rejects(service.read({}, {}, selection, config), /ERR_CPK_00027/);
    totalCount = 5001;
    await assert.rejects(service.read({}, {}, selection, { ...defaults.ingestion, maximumFilesPerSource: 8000 }), /ERR_CPK_00027/);
});

test('governed and legacy evidence share the final ceiling and keep distinct index scopes', async t => {
    const knowledge = structuredClone(defaults);
    knowledge.maximumEvidenceItems = 2;
    knowledge.retrieval.maximumSize = 3;
    knowledge.ingestion.indexName = 'knowledge-physical';
    knowledge.ingestion.indexConfigurationCode = 'reviewed-writes';
    knowledge.retrieval.indexConfigurationCode = 'registered-reads';
    const config = { knowledge };
    assert.equal(Object.hasOwn(knowledge, 'requireCitations'), false);
    const result = prefix => ({
        evidence: [1, 2, 3].map(i => ({ id: prefix + i })),
        citations: [1, 2, 3].map(i => ({ id: prefix + i }))
    });
    const retrieved = [];
    install(t, { CONFIG: { get: () => config }, SERVICE: {
        DefaultCopilotKnowledgeDefinitionService: { evidenceSources: async () => [{ code: 'model', sourcePolicyDigest: 'approved' }] },
        DefaultCopilotKnowledgeRetrievalService: { ...retrieval, search: async request => { retrieved.push(request); return result('model'); } },
        DefaultDiscoveryGenerationPublicationService: { read: async scope => { retrieved.push(scope); return null; } }
    } });
    const scoped = { ...runtime, retrievalEnabled: () => true, searchRegistered: async () => result('legacy'), securityContext: () => ({}) };
    const merged = await scoped.searchWithDefinitions({ query: 'example', size: 500, indexTenant: 'tenant' }, config);
    assert.deepEqual(merged.evidence.map(item => item.id), ['model1', 'model2']);
    assert.deepEqual(merged.citations.map(item => item.id), ['model1', 'model2']);
    assert.equal(evidence.buildContext(result('m').evidence, { maximumEvidenceItems: 100 }).evidence.length, 2);
    assert.equal(retrieved[0].indexConfiguration.indexName, 'knowledge-physical');
    assert.equal(retrieved[0].configuration.indexConfigurationCode, 'reviewed-writes');
    const req = { indexTenant: 'tenant', configuration: {} };
    const source = { code: 'source' };
    assert.equal(publication.scope(req, source).indexConfigurationCode, 'reviewed-writes');
    assert.equal((await publication.active(req, [source])).size, 0);
    assert.equal(retrieved[1].indexConfigurationCode, 'registered-reads');
    assert.equal(publication.scope({ ...req, indexConfiguration: { indexName: 'historical' } }, source).indexName, 'historical');
    await assert.rejects(retrieval.search({ configuration: { enabled: false } }, {}), /RETRIEVAL_DISABLED/);
    await assert.rejects(ingestion.ingestSource({ source: { enabled: true }, configuration: { enabled: 'false' }, indexTenant: 'tenant' }, {}),
        /INGESTION_CONTEXT_INVALID/);
});

test("dedicated evidence and locale bounds apply to physical projections and returned citations", t => {
    const before = global.CONFIG;
    t.after(() => { if (before === undefined) delete global.CONFIG; else global.CONFIG = before; });
    const settings = require("../src/service/defaultCopilotKnowledgeSettingsService");
    const evidence = require("../src/service/defaultCopilotKnowledgeService");
    const runtime = require("../src/service/defaultCopilotKnowledgeRuntimeService");
    const service = global.SERVICE;
    t.after(() => { if (service === undefined) delete global.SERVICE; else global.SERVICE = service; });
    global.SERVICE = {};
    global.CONFIG = { get(key, tenant) {
        assert.equal(key, "copilot");
        return tenant === "dedicated" ? { core: { defaultLocale: "ar" }, knowledge: { maximumEvidenceItems: 1 } }
            : { core: { defaultLocale: "en" }, knowledge: { maximumEvidenceItems: 5 } };
    } };
    const three = ["one", "two", "three"].map(id => ({ id, title: id }));
    assert.equal(evidence.buildContext(three, { tenant: "dedicated", maximumEvidenceItems: 3 }).citations.length, 1);
    assert.equal(evidence.buildContext(three, { tenant: "default", maximumEvidenceItems: 3 }).citations.length, 3);
    assert.equal(settings.defaultLocale(undefined, "dedicated"), "ar");
    const value = runtime.withConfiguration({ securityContext: { tenant: "dedicated" }, indexTenant: "default" }, config => config);
    assert.equal(value.core.defaultLocale, "ar");
});
