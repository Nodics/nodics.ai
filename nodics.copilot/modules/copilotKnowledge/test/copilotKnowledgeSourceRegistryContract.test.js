/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotKnowledge/test/copilotKnowledgeSourceRegistryContract.test
 * @description Checks Knowledge source templates against explicit source identities, scopes and replacement
 *   choices.
 * @layer test
 * @owner copilotKnowledge
 * @override Extend the copilotKnowledge test fixtures and expectations when this owner contract changes.
 */
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const registryService = require('../src/service/defaultCopilotKnowledgeSourceRegistryService');
const runtimeService = require('../src/service/defaultCopilotKnowledgeRuntimeService');
const knowledgeConfiguration = require('../config/properties').copilot.knowledge.sourceRegistry;
const fullKnowledgeConfiguration = require('../config/properties').copilot.knowledge;
const policy = require('../../copilotPolicy/src/service/defaultCopilotPolicyService');
const policyConfiguration = require('../../copilotPolicy/config/properties').copilot.policy;

const definition = overrides => Object.assign({
    code: 'nodics-public-docs', repository: 'nodics.docs', project: 'nodics', module: 'nodics.docs', owner: 'nodics.docs',
    version: 'main', sourceType: 'PUBLISHED_DOCUMENTATION', classification: 'PUBLIC', paths: ['data/online'],
    public: true, lifecycle: 'ONLINE', allowedChannels: ['PUBLIC', 'CUSTOMER', 'EMPLOYEE'],
    secretScanPolicy: 'REQUIRED', enabled: true
}, overrides || {});

test('opt-in templates preserve explicit identity, scope and replacement semantics', () => {
    const source = {
        code: 'partner-readme', repository: 'partner.repo', project: 'partner', module: 'partner.module',
        owner: 'partner', version: '1', template: 'employeeReadme', enabled: true,
    };
    const normalized = registryService.normalize(source, knowledgeConfiguration, policy);
    assert.equal(normalized.classification, 'INTERNAL');
    assert.deepEqual(normalized.requiredPermissions, ['copilot.knowledge.internal.read']);
    assert.deepEqual(registryService.normalize({ ...source, paths: ['README.md'] }, knowledgeConfiguration, policy).paths, ['README.md']);
    assert.throws(() => registryService.normalize({ ...source, paths: [] }, knowledgeConfiguration, policy), /SOURCE_INVALID/);
    for (const value of ['C:/project/guide.md', 'D:guide.md', 'C:\\project\\guide.md', '//server/guide', '/root/guide', '  ', 42]) {
        assert.equal(registryService.validRelativePath(value), false);
        assert.throws(() => registryService.normalize({ ...source, paths: [value] }, knowledgeConfiguration, policy), /SOURCE_INVALID/);
    }
    assert.equal(registryService.validRelativePath('docs/guide.md'), true);
    assert.throws(() => registryService.normalize({ ...source, template: 'missing' }, knowledgeConfiguration, policy), /TEMPLATE_INVALID/);
    assert.throws(() => registryService.normalize({ ...source, template: 'customerReadme' }, knowledgeConfiguration, policy), /PROJECT_SCOPE_REQUIRED/);
    assert.throws(() => registryService.normalize({ ...source, classification: 'PUBLIC' }, knowledgeConfiguration, policy), /CLASSIFICATION_TOO_WEAK/);
    assert.throws(() => registryService.normalize({ ...source, secretScanPolicy: 'NONE' }, knowledgeConfiguration, policy), /SECRET_SCAN_REQUIRED/);
    assert.throws(() => registryService.normalize({ ...source, repository: undefined }, knowledgeConfiguration, policy), /SOURCE_INVALID/);
    assert.throws(() => registryService.normalize(source, {
        ...knowledgeConfiguration, templates: { employeeReadme: { enabled: true } },
    }, policy), /TEMPLATE_INVALID/);
    assert.equal(source.sourceType, undefined);
    const registry = registryService.createRegistry([source], knowledgeConfiguration, policy);
    const publicContext = policy.normalizeSecurityContext({ channel: 'PUBLIC' }, policyConfiguration);
    assert.deepEqual(registryService.buildQueryScope(registry, publicContext, policyConfiguration, policy).sourceCodes, []);
});

test('registry rejects missing classification, weak classification, unpublished public content, and missing secret policy', () => {
    assert.throws(() => registryService.normalize(definition({ classification: undefined }), knowledgeConfiguration, policy), /COPILOT_KNOWLEDGE_SOURCE_INVALID/);
    assert.throws(() => registryService.normalize(definition({ sourceType: 'README' }), knowledgeConfiguration, policy), /COPILOT_KNOWLEDGE_SOURCE_CLASSIFICATION_TOO_WEAK/);
    assert.throws(() => registryService.normalize(definition({ lifecycle: 'STAGED' }), knowledgeConfiguration, policy), /COPILOT_PUBLIC_SOURCE_NOT_PUBLISHED/);
    assert.throws(() => registryService.normalize(definition({ secretScanPolicy: undefined }), knowledgeConfiguration, policy), /COPILOT_KNOWLEDGE_SECRET_SCAN_REQUIRED/);
    assert.throws(() => registryService.normalize(definition({ allowedChannels: [] }), knowledgeConfiguration, policy), /COPILOT_KNOWLEDGE_SOURCE_CHANNEL_SCOPE_REQUIRED/);
    assert.throws(() => registryService.normalize(definition({ code: 'customer-data', sourceType: 'CUSTOMER_PROJECT', classification: 'CUSTOMER', public: false, lifecycle: null, customerProjectScopes: ['acme'] }), knowledgeConfiguration, policy), /COPILOT_CUSTOMER_SOURCE_SCOPE_REQUIRED/);
    assert.throws(() => registryService.normalize(definition({ paths: ['../secrets'] }), knowledgeConfiguration, policy), /COPILOT_KNOWLEDGE_SOURCE_INVALID/);
    assert.throws(() => registryService.normalize(definition({ excludedPaths: ['../secrets'] }), knowledgeConfiguration, policy), /COPILOT_KNOWLEDGE_SOURCE_EXCLUSION_INVALID/);
    assert.throws(() => registryService.normalize(definition({ allowedExtensions: ['js'] }), knowledgeConfiguration, policy), /COPILOT_KNOWLEDGE_SOURCE_EXTENSION_INVALID/);
    assert.throws(() => registryService.normalize(definition({ limits: { maximumFiles: 0 } }), knowledgeConfiguration, policy), /COPILOT_KNOWLEDGE_SOURCE_LIMIT_INVALID/);
    assert.throws(() => registryService.normalize(definition({ version: 'UNRESOLVED' }), knowledgeConfiguration, policy), /COPILOT_KNOWLEDGE_SOURCE_VERSION_UNRESOLVED/);
});

test('registry is immutable, unique, and requires customer-project scope', () => {
    const registry = registryService.createRegistry([definition()], knowledgeConfiguration, policy);
    assert.equal(Object.isFrozen(registry), true);
    assert.equal(Object.isFrozen(registry.sources[0]), true);
    assert.throws(() => registryService.createRegistry([definition(), definition()], knowledgeConfiguration, policy), /COPILOT_KNOWLEDGE_SOURCE_DUPLICATED/);
    assert.throws(() => registryService.normalize(definition({ code: 'customer', sourceType: 'CUSTOMER_PROJECT', classification: 'CUSTOMER', public: false, lifecycle: null }), knowledgeConfiguration, policy), /COPILOT_CUSTOMER_PROJECT_SCOPE_REQUIRED/);
});

test('pre-retrieval scopes expose only sources authorized for the current channel and identity', () => {
    const sources = [
        definition(),
        definition({ code: 'framework-readmes', sourceType: 'README', classification: 'INTERNAL', public: false, lifecycle: null, paths: ['**/README.md'], allowedChannels: ['EMPLOYEE'], requiredPermissions: ['copilot.knowledge.internal.read'] }),
        definition({ code: 'framework-agents', sourceType: 'AGENTS_CONTRACT', classification: 'RESTRICTED', public: false, lifecycle: null, paths: ['**/AGENTS.md'], allowedChannels: ['EMPLOYEE'], requiredPermissions: ['copilot.knowledge.restricted.read'] }),
        definition({ code: 'acme-project', sourceType: 'CUSTOMER_PROJECT', classification: 'CUSTOMER', public: false, lifecycle: null, project: 'acme', module: 'acme.platform', paths: ['README.md'], allowedChannels: ['CUSTOMER', 'EMPLOYEE'], customerProjectScopes: ['acme'], tenantScopes: ['acmeTenant'], customerScopes: ['customer-1'] })
    ];
    const registry = registryService.createRegistry(sources, knowledgeConfiguration, policy);
    const publicContext = policy.normalizeSecurityContext({ channel: 'PUBLIC' }, policyConfiguration);
    const publicScope = registryService.buildQueryScope(registry, publicContext, policyConfiguration, policy);
    assert.deepEqual(publicScope.sourceCodes, ['nodics-public-docs']);
    const axisAdmin = policy.normalizeSecurityContext({ channel: 'EMPLOYEE', actor: 'admin', tenant: 'default', permissions: ['copilot.knowledge.internal.read', 'copilot.knowledge.restricted.read'] }, policyConfiguration);
    assert.deepEqual(registryService.buildQueryScope(registry, axisAdmin, policyConfiguration, policy).sourceCodes, ['nodics-public-docs', 'framework-readmes', 'framework-agents']);
    const customer = policy.normalizeSecurityContext({ channel: 'CUSTOMER', actor: 'customer-1', customer: 'customer-1', tenant: 'acmeTenant', customerProject: 'acme' }, policyConfiguration);
    assert.deepEqual(registryService.buildQueryScope(registry, customer, policyConfiguration, policy).sourceCodes, ['nodics-public-docs', 'acme-project']);
});

test('runtime readiness reports configured, indexed, and blocked knowledge source state', () => {
    const sourceDefinition = definition();
    global.CONFIG = { get: key => key === 'copilot' ? {
        providers: { enabled: true, adapters: { fixture: { enabled: true, locality: 'LOCAL_PROCESS', model: { name: 'fixture' } } } },
        policy: policyConfiguration, knowledge: Object.assign({}, fullKnowledgeConfiguration, {
        ingestion: Object.assign({}, fullKnowledgeConfiguration.ingestion, { enabled: true }),
        retrieval: Object.assign({}, fullKnowledgeConfiguration.retrieval, { enabled: true }),
        sourceRegistry: Object.assign({}, fullKnowledgeConfiguration.sourceRegistry, { definitions: [sourceDefinition] })
    }) } : undefined };
    global.SERVICE = {
        DefaultCopilotKnowledgeSourceRegistryService: registryService,
        DefaultCopilotProviderService: require("../../copilotProviders/modules/copilotProvider/src/service/defaultCopilotProviderService"),
        DefaultCopilotPolicyService: policy
    };
    try {
        runtimeService.state.reports = new Map([[runtimeService.reportKey(fullKnowledgeConfiguration.ingestion.indexTenant, sourceDefinition.code), { sourceCode: sourceDefinition.code, sourceVersion: sourceDefinition.version, sourcePolicyDigest: runtimeService.registry(CONFIG.get('copilot')).sources[0].sourcePolicyDigest, state: 'PROJECTED' }]]);
        runtimeService.state.lastRefreshAt = '2026-09-24T00:00:00.000Z';
        const ready = runtimeService.readiness();
        assert.equal(ready.businessStatus, 'READY');
        assert.equal(ready.enabledSourceCount, 1);
        assert.equal(ready.indexedSourceCount, 1);
        assert.equal(ready.blockers.length, 0);
        assert.equal(ready.selectedProviderCode, 'fixture');
        assert.equal(ready.providerConfigured, true);
        runtimeService.state.reports = new Map();
        const notIndexed = runtimeService.readiness();
        assert.equal(notIndexed.businessStatus, 'NEEDS_ATTENTION');
        assert.equal(notIndexed.notIndexedSourceCount, 1);
        assert.equal(notIndexed.blockers[0].code, 'COPILOT_KNOWLEDGE_SOURCES_NOT_INDEXED');
    } finally {
        runtimeService.state.reports = new Map();
        runtimeService.state.lastRefreshAt = null;
        delete global.CONFIG;
        delete global.SERVICE;
    }
});

test('readiness never silently selects another enabled provider', () => {
    const previousConfig = global.CONFIG, previousService = global.SERVICE;
    global.SERVICE = { DefaultCopilotProviderService: require("../../copilotProviders/modules/copilotProvider/src/service/defaultCopilotProviderService") };
    const service = Object.assign({}, runtimeService, { registry: () => ({ sources: [] }) });
    try {
        for (const providers of [
            { enabled: true, default: { adapter: 'missing' }, adapters: { other: { enabled: true } } },
            { enabled: false, default: { adapter: 'selected' }, adapters: { selected: { enabled: true } } },
            { enabled: true, default: { adapter: 'selected' }, adapters: { selected: { enabled: false } } }
        ]) {
            global.CONFIG = { get: () => ({ providers, knowledge: { retrieval: { enabled: true } } }) };
            const result = service.readiness();
            assert.equal(result.providerConfigured, false);
            assert.ok(result.blockers.some(blocker => blocker.code === 'COPILOT_PROVIDER_NOT_CONFIGURED'));
            assert.notEqual(result.selectedProviderCode, 'other');
        }
    } finally {
        if (previousConfig === undefined) delete global.CONFIG;
        else global.CONFIG = previousConfig;
        if (previousService === undefined) delete global.SERVICE;
        else global.SERVICE = previousService;
    }
});

test('registry accepts a narrower classification policy and refuses malformed or weakened floors', () => {
    const source = definition({ sourceType: 'README', classification: 'INTERNAL', public: false });
    const normalize = (policyDelta, input = source) =>
        registryService.normalize(input, { ...knowledgeConfiguration, ...policyDelta }, policy);
    for (const allowedClassifications of [null, 'INTERNAL', [], ['INTERNAL', 'UNREVIEWED']])
        assert.throws(() => normalize({ allowedClassifications }), /SOURCE_INVALID/);
    for (const minimum of ['MISSING', null, 'CUSTOMER'])
        assert.throws(() => normalize({ minimumClassificationByType: { README: minimum } }), /CLASSIFICATION_TOO_WEAK/);
    const stricter = { allowedClassifications: ['RESTRICTED'], minimumClassificationByType: { README: 'RESTRICTED' } };
    assert.equal(normalize(stricter, { ...source, classification: 'RESTRICTED' }).classification, 'RESTRICTED');
    assert.throws(() => normalize(stricter), /SOURCE_INVALID/);
});
