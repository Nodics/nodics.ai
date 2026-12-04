/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/FunctionalModuleCatalogueService
 * @description Validates explicit functional-root aggregation, project-module exclusion, durable first registration, and restart-safe reconciliation.
 * @layer test
 * @owner backoffice
 * @override Functional-module catalogue replacements must preserve the same project and runtime-state boundaries.
 */
const assert = require('assert');

global.CONFIG = { get: key => key === 'defaultPageSize' ? 10 : key === 'defaultTenant' ? 'default' :
    key === 'moduleIdentityAliases' ? { 'nodics.core': 'nodics.foundation' } : undefined };
global.SERVICE = {};
global.NODICS = { getEnvironmentName: () => 'example.project' };
global.CLASSES = { NodicsError: class NodicsError extends Error {
    constructor(code, message) { super(message || code); this.code = code; }
} };

const definition = require('../src/service/registry/defaultFunctionalModuleCatalogueService');
const service = Object.assign({}, definition);

const batch = {
    project: 'example.project', environment: 'localEnvironment', server: 'platformServer', node: null,
    registrations: [
        { moduleName: 'nodics.foundation', version: '0.0.0', moduleIndex: '10.99', functionalModule: {
            identity: 'nodics.foundation', displayName: 'Foundation', type: 'STANDARD', protected: true } },
        { moduleName: 'nConfig', parentModule: 'nodics.foundation' },
        { moduleName: 'nodics.platform', parentModule: 'nodics.foundation', version: '0.0.0', moduleIndex: '60.99', functionalModule: {
            identity: 'nodics.platform', displayName: 'Platform', type: 'STANDARD', protected: true } },
        { moduleName: 'profile', parentModule: 'nodics.platform' },
        { moduleName: 'backoffice', parentModule: 'nodics.platform' },
        { moduleName: 'nodics.wcms', parentModule: 'nodics.foundation', version: '0.0.0', moduleIndex: '80.99', functionalModule: {
            identity: 'nodics.wcms', displayName: 'WCMS', type: 'STANDARD', protected: true } },
        { moduleName: 'cms', parentModule: 'nodics.wcms', activationDataPackages: [{
            code: 'cms:core-reference', classification: 'reference', owner: 'cms', required: true,
            trigger: 'ACTIVATION', targetModule: 'cms', operation: 'IMPORT', dataType: 'core'
        }] },
        { moduleName: 'media', parentModule: 'nodics.wcms', activationDataPackages: [{
            code: 'media:sample-demo', classification: 'sample', owner: 'media', required: false,
            trigger: 'USER', targetModule: 'media', operation: 'IMPORT', dataType: 'sample'
        }] },
        { moduleName: 'wcms', parentModule: 'nodics.wcms' },
        { moduleName: 'example.project', parentModule: undefined },
        { moduleName: 'projectCore', parentModule: 'example.project' }
    ]
};

async function run() {
    assert.deepStrictEqual(service.getQuery({ httpRequest: { query: { project: 'example.project' } } }), { project: 'example.project' });
    assert.deepStrictEqual(service.getBody({ httpRequest: { body: { reason: 'approved' } } }), { reason: 'approved' });
    assert.strictEqual(service.normalizeFunctionalModule('nodics.core'), 'nodics.foundation');
    assert.strictEqual(service.getCode('example.project', 'nodics.core'), 'example.project::nodics.foundation');
    let observations = service.buildObservations(batch);
    assert.deepStrictEqual(observations.map(item => item.functionalModule), ['nodics.foundation', 'nodics.platform', 'nodics.wcms']);
    assert.deepStrictEqual(observations[0].technicalModules, ['nConfig']);
    assert.strictEqual(observations[0].moduleIndex, '10.99');
    assert.deepStrictEqual(observations[1].technicalModules, ['backoffice', 'profile']);
    assert.deepStrictEqual(observations[2].technicalModules, ['cms', 'media', 'wcms']);
    assert.strictEqual(observations[2].required, true, 'WCMS is an Axis prerequisite and must be default-registered');
    assert.deepStrictEqual(observations[2].activationDataPackages.map(item => [item.code, item.trigger]),
        [['cms:core-reference', 'ACTIVATION'], ['media:sample-demo', 'USER']],
        'technical-module data releases must roll up to their functional activation plan');
    assert(!observations.some(item => item.functionalModule === 'example.project'));
    let leaseIndex = service.buildLeaseFunctionalModuleIndex(batch);
    assert.strictEqual(leaseIndex.profile, 'nodics.platform');
    assert.strictEqual(leaseIndex.media, 'nodics.wcms');
    assert.strictEqual(leaseIndex.projectCore, undefined, 'project modules must not become functional capability owners');

    const structuralMetadata = require('../../../../nodics.accelerators/package.json');
    const previousRawModule = NODICS.getRawModule;
    NODICS.getRawModule = name => name === 'example.composition'
        ? { metaData: structuralMetadata } : undefined;
    try {
        const structuralBatch = { ...batch, registrations: [
            { moduleName: 'example.composition', functionalModule: {
                identity: 'example.composition', displayName: 'Old umbrella', type: 'STANDARD' } },
            { moduleName: 'industryChild', parentModule: 'example.composition' },
            { moduleName: 'industryCapability', parentModule: 'example.composition', functionalModule: {
                identity: 'industryCapability', displayName: 'Industry capability', type: 'STANDARD' } },
        ] };
        assert.deepStrictEqual(service.buildObservations(structuralBatch).map(item => item.functionalModule),
            ['industryCapability'], 'stale umbrella declarations must not recreate activation owners');
        const structuralIndex = service.buildLeaseFunctionalModuleIndex(structuralBatch);
        assert.strictEqual(structuralIndex.industryChild, undefined);
        assert.strictEqual(structuralIndex.industryCapability, 'industryCapability');
        const nestedBatch = { ...batch, registrations: [
            ...batch.registrations,
            { moduleName: 'example.composition', parentModule: 'nodics.platform' },
            { moduleName: 'nestedCapability', parentModule: 'example.composition' },
        ] };
        assert.strictEqual(service.buildLeaseFunctionalModuleIndex(nestedBatch).nestedCapability,
            'nodics.platform', 'ordinary intermediate groups must preserve their real functional ancestor');
        const projection = Object.assign({}, definition, {
            getAllRecords: async () => [
                { functionalModule: 'example.composition', technicalModules: ['industryChild'],
                    runtimeState: 'ACTIVE', registrationState: 'REGISTERED', enabled: true },
                { functionalModule: 'nodics.commerce', technicalModules: ['product'],
                    runtimeState: 'ACTIVE', registrationState: 'REGISTERED', enabled: true },
            ],
            projectClientSafeWithReceipts: async record => record,
            getPersistenceAuthData: auth => auth,
            getTenant: () => 'default',
        });
        const request = { project: 'example.project', authData: {} };
        const list = await projection.listRegistrations(request);
        assert.deepStrictEqual(list.data.items.map(item => item.functionalModule), ['nodics.commerce']);
        const eligibility = await projection.getPresentationEligibility(request);
        assert(!eligibility.governedModules.includes('industryChild'));
        assert(eligibility.eligibleModules.includes('product'), 'actual capability gates remain intact');
        projection.getLifecycleContext = () => ({ functionalModule: 'example.composition' });
        await assert.rejects(() => projection.transition(request, 'activate'), /Composition-only groups/);
        projection.getSelectionContext = () => ({ modules: [{ functionalModule: 'example.composition' }] });
        await assert.rejects(() => projection.applySelection(request), /Composition-only groups/);
        let retired;
        const remote = Object.assign({}, definition, {
            getAllRecords: async () => [{ code: 'example.project::remote.group', catalogueRevision: 2 }],
            getRecord: async () => ({ code: 'example.project::remote.group', catalogueRevision: 2 }),
            updateRecord: async change => { retired = change; return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } }; },
            getTenant: () => 'default',
            getPersistenceAuthData: auth => auth,
        });
        await remote.reconcileRuntimeBatch({ project: 'example.project', registrations: [
            { moduleName: 'remote.group', moduleKind: 'group' },
        ] }, {});
        assert.strictEqual(retired.model.compositionOnly, true);
        assert.strictEqual(retired.model.catalogueRevision, 3);
        assert.strictEqual(retired.query.catalogueRevision, 2);
        remote.getAllRecords = async () => [{ functionalModule: 'remote.group', compositionOnly: true }];
        remote.projectClientSafeWithReceipts = async record => record;
        assert.deepStrictEqual((await remote.listAvailable(request)).data.items, []);
        assert.deepStrictEqual((await remote.getPresentationEligibility(request)).governedModules, []);
    } finally {
        NODICS.getRawModule = previousRawModule;
    }

    let saved;
    let updated;
    let existing;
    service.getReceiptRecords = async () => ({ code: "SUC_FIND_00000", count: 0, result: [] });
    service.getRecord = async () => existing;
    service.retireDuplicateLegacyRecords = async () => 0;
    service.saveRecord = async request => { saved = request.model; return { code: "SUC_SAVE_00000", result: request.model }; };
    service.updateRecord = async request => { updated = request.model; return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } }; };
    service.getPersistenceAuthData = authData => authData;

    let first = await service.reconcileObservation(observations[0], { tenant: 'default', authData: {} });
    assert(saved);
    assert.strictEqual(first.registrationState, 'REGISTERED');
    assert.strictEqual(first.catalogueRevision, 1);
    assert.strictEqual(first.required, true);
    assert.strictEqual(first.code, 'example.project::nodics.foundation');

    existing = Object.assign({}, first, { registeredAt: new Date('2026-01-01T00:00:00Z') });
    saved = undefined;
    let renewed = await service.reconcileObservation(observations[0], { tenant: 'default', authData: {} });
    assert.strictEqual(saved, undefined, 'restart reconciliation must not recreate registration');
    assert(updated, 'restart reconciliation should refresh observed time');
    assert.strictEqual(renewed.catalogueRevision, 1, 'unchanged restart must not advance catalogue revision');
    assert.strictEqual(renewed.registeredAt.toISOString(), '2026-01-01T00:00:00.000Z');

    existing = Object.assign({}, first, { code: 'example.project::nodics.core', functionalModule: 'nodics.core',
        registeredAt: new Date('2026-01-01T00:00:00Z') });
    updated = undefined;
    let migrated = await service.reconcileObservation(observations[0], { tenant: 'default', authData: {} });
    assert.strictEqual(updated.code, 'example.project::nodics.foundation');
    assert.strictEqual(updated.functionalModule, 'nodics.foundation');
    assert.strictEqual(migrated.catalogueRevision, 2, 'legacy identity migration must advance the catalogue revision');

    const migrationService = Object.assign({}, definition);
    let retiredRequest;
    migrationService.getRecordForExactIdentity = async (project, identity) => identity === 'nodics.core' ? {
        code: 'example.project::nodics.core', functionalModule: 'nodics.core', registrationState: 'REGISTERED',
        enabled: true, runtimeState: 'ACTIVE', catalogueRevision: 4
    } : undefined;
    migrationService.updateRecord = async request => { retiredRequest = request; return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } }; };
    migrationService.getPersistenceAuthData = authData => authData;
    let retired = await migrationService.retireDuplicateLegacyRecords('example.project', 'nodics.foundation',
        { tenant: 'default', authData: {} }, first);
    assert.strictEqual(retired, 1);
    assert.strictEqual(retiredRequest.model.functionalModule, 'nodics.foundation');
    assert.strictEqual(retiredRequest.model.registrationState, 'DEREGISTERED');
    assert.strictEqual(retiredRequest.model.enabled, false);

    let requiredRequest = { body: { project: 'example.project', expectedRevision: 1, reason: 'not allowed' },
        params: { functionalModule: 'nodics.foundation' }, authData: { tokenType: 'access', principalId: 'admin' } };
    await assert.rejects(() => service.deactivate(requiredRequest), /Required functional module/);

    existing = Object.assign({}, first, { code: 'example.project::nodics.process', functionalModule: 'nodics.process',
        displayName: 'Process', required: false, registrationState: 'AVAILABLE', enabled: false,
        runtimeState: 'ACTIVE', catalogueRevision: 1 });
    updated = undefined;
    let optionalRequest = { body: { project: 'example.project', expectedRevision: 1, reason: 'approved for project' },
        params: { functionalModule: 'nodics.process' }, authData: { tokenType: 'access', principalId: 'admin' } };
    let registered = await service.register(optionalRequest);
    assert.strictEqual(registered.data.registrationState, 'REGISTERED');
    assert.strictEqual(registered.data.enabled, false);
    assert.strictEqual(registered.data.catalogueRevision, 2);

    existing = Object.assign({}, existing, updated);
    optionalRequest.body.expectedRevision = 2;
    let activated = await service.activate(optionalRequest);
    assert.strictEqual(activated.data.enabled, true);
    assert.strictEqual(activated.data.catalogueRevision, 3);

    let selectionRecords = {
        'nodics.location': {
            code: 'example.project::nodics.location', projectCode: 'example.project',
            functionalModule: 'nodics.location', displayName: 'Location', required: false,
            registrationState: 'AVAILABLE', enabled: false, runtimeState: 'ACTIVE',
            catalogueRevision: 1, technicalModules: ['locationMap'], activationDataPackages: []
        },
        'nodics.loyalty': {
            code: 'example.project::nodics.loyalty', projectCode: 'example.project',
            functionalModule: 'nodics.loyalty', displayName: 'Loyalty', required: false,
            registrationState: 'REGISTERED', enabled: true, runtimeState: 'ACTIVE',
            catalogueRevision: 4, technicalModules: ['loyaltyCore'], activationDataPackages: []
        }
    };
    service.getRecord = async (project, functionalModule) => selectionRecords[functionalModule];
    service.updateRecord = async request => {
        let moduleCode = request.query.code.replace('example.project::', '');
        selectionRecords[moduleCode] = Object.assign({}, selectionRecords[moduleCode], request.model);
        return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
    };
    let selection = await service.applySelection({
        body: { project: 'example.project', reason: 'business selection update', modules: [
            { functionalModule: 'nodics.location', expectedRevision: 1, selected: true },
            { functionalModule: 'nodics.loyalty', expectedRevision: 4, selected: false }
        ] },
        authData: { tokenType: 'access', principalId: 'admin' }
    });
    assert.strictEqual(selection.data.applied, 2);
    assert.deepStrictEqual(selection.data.items.map(item => [item.functionalModule, item.action, item.status]), [
        ['nodics.location', 'registerActivate', 'APPLIED'],
        ['nodics.loyalty', 'deactivate', 'APPLIED']
    ]);
    assert.strictEqual(selectionRecords['nodics.location'].registrationState, 'REGISTERED');
    assert.strictEqual(selectionRecords['nodics.location'].enabled, true);
    assert.strictEqual(selectionRecords['nodics.location'].catalogueRevision, 3);
    assert.strictEqual(selectionRecords['nodics.loyalty'].registrationState, 'REGISTERED',
        'deselection must deactivate, not deregister');
    assert.strictEqual(selectionRecords['nodics.loyalty'].enabled, false);
    assert.strictEqual(selectionRecords['nodics.loyalty'].catalogueRevision, 5);

    service.getRecord = async () => existing;
    service.updateRecord = async request => { updated = request.model; return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } }; };
    existing = Object.assign({}, existing, updated);
    optionalRequest.body.expectedRevision = 3;
    let deregistered = await service.deregister(optionalRequest);
    assert.strictEqual(deregistered.data.registrationState, 'AVAILABLE',
        'live optional modules must return to available after deregistration');
    assert.strictEqual(deregistered.data.enabled, false);
    assert.strictEqual(deregistered.data.catalogueRevision, 4);

    existing = Object.assign({}, existing, updated, { registrationState: 'DEREGISTERED', runtimeState: 'ACTIVE' });
    let rediscovered = await service.reconcileObservation(Object.assign({}, observations[0], {
        functionalModule: 'nodics.process', displayName: 'Process', required: false
    }), { tenant: 'default', authData: {} });
    assert.strictEqual(rediscovered.registrationState, 'AVAILABLE',
        'live reconciliation must make previously deregistered optional modules available again');

    await assert.rejects(() => service.deregister(Object.assign({}, optionalRequest, {
        authData: { tokenType: 'service', principalId: 'runtime' }
    })), /human employee/);

    service.getRecords = async ({ query }) => ({ code: 'SUC_FIND_00000', count: 2, result: [
        { code: 'platform', projectCode: query.projectCode, functionalModule: 'nodics.platform', technicalModules: ['backoffice', 'profile'],
            registrationState: 'REGISTERED', enabled: true, runtimeState: 'ACTIVE' },
        { code: 'process', projectCode: query.projectCode, functionalModule: 'nodics.process', technicalModules: ['cronjob', 'workflow'],
            registrationState: 'REGISTERED', enabled: false, runtimeState: 'ACTIVE' }
    ] });
    let eligibility = await service.getPresentationEligibility({ tenant: 'default', authData: {} });
    assert.deepStrictEqual(eligibility.eligibleModules, ['backoffice', 'nodics.platform', 'profile']);
    assert(eligibility.governedModules.includes('cronjob'));
    assert(!eligibility.eligibleModules.includes('workflow'));

    let activationPlan = service.buildActivationDataPlan({
        projectCode: 'example.project', functionalModule: 'nodics.wcms',
        registrationState: 'REGISTERED', runtimeState: 'ACTIVE',
        activationDataPackages: observations[2].activationDataPackages
    }, 'activate', {});
    assert.deepStrictEqual(activationPlan.packages.map(item => item.code),
        ['cms:core-reference', 'media:sample-demo']);
    assert.strictEqual(activationPlan.receipts[0].status, 'PENDING_IMPORT');
    assert.strictEqual(activationPlan.receipts[1].status, 'SKIPPED_USER_TRIGGERED');

    let runtimeRecords = [{ code: 'example.project::nodics.process', projectCode: 'example.project',
        functionalModule: 'nodics.process', runtimeState: 'ACTIVE', observedServers: ['local:oldServer:default'],
        catalogueRevision: 8 }];
    let runtimeUpdates = [];
    service.getRecords = async () => ({ code: "SUC_FIND_00000", count: runtimeRecords.length, result: runtimeRecords });
    service.updateRecord = async request => { runtimeUpdates.push(request); return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } }; };
    let reconciled = await service.reconcileActiveRuntimeLeases([], ['example.project'], { tenant: 'default', authData: {} });
    assert.strictEqual(reconciled, 1);
    assert.strictEqual(runtimeUpdates[0].model.runtimeState, 'OFFLINE');
    assert.deepStrictEqual(runtimeUpdates[0].model.observedServers, []);
    runtimeRecords[0] = Object.assign({}, runtimeRecords[0], runtimeUpdates[0].model);
    runtimeUpdates = [];
    reconciled = await service.reconcileActiveRuntimeLeases([{ projectCode: 'example.project',
        functionalModuleIdentity: 'nodics.process', environment: 'local', server: 'processServer', node: null }],
    ['example.project'], { tenant: 'default', authData: {} });
    assert.strictEqual(reconciled, 1);
    assert.strictEqual(runtimeUpdates[0].model.runtimeState, 'ACTIVE');
    assert.deepStrictEqual(runtimeUpdates[0].model.observedServers, ['local:processServer:default']);
    assert.deepStrictEqual(service.projectRuntimeObservations(Object.assign({}, runtimeRecords[0], runtimeUpdates[0].model, {
        lastObservedAt: new Date('2026-08-28T12:00:00.000Z')
    })), [{
        observedServer: 'local:processServer:default',
        environment: 'local',
        server: 'processServer',
        node: 'default',
        lastObservedAt: new Date('2026-08-28T12:00:00.000Z'),
        reasonCode: 'RUNTIME_OBSERVED',
        recoveryAction: 'Runtime heartbeat is currently linked to this module.'
    }]);

    let originalConfigGet = CONFIG.get;
    let originalNodics = NODICS;
    let resolvedOptions;
    let transportOptions;
    let internalToken = 'internal-token';
    let refreshedTenants = [];
    CONFIG.get = key => key === 'defaultTenant' ? 'default' :
        key === 'backofficeFunctionalModuleActivationData' ? { timeoutMs: 1234 } :
            key === 'servers' ? { options: { contextRoot: 'nodics' } } : originalConfigGet(key);
    NODICS = {
        getEnvironmentName: () => 'example.project',
        getServerName: () => 'platformServer',
        getInternalAuthToken: tenant => tenant === 'default' ? internalToken : undefined
    };
    SERVICE.DefaultInternalAuthenticationProviderService = {
        refreshInternalAuthTokens: async tenant => {
            refreshedTenants.push(tenant);
            internalToken = 'refreshed-internal-token';
            return [tenant];
        }
    };
    SERVICE.DefaultBackofficeRegistryService = {
        resolveRuntimeOwner: async options => {
            resolvedOptions = options;
            return { moduleName: 'system', server: 'commerceServer', endpoint: 'http://localhost:4350/nodics/system',
                httpsEndpoint: 'https://localhost:4351/nodics/system' };
        }
    };
    SERVICE.DefaultModuleService = {
        buildExternalRequest: options => {
            transportOptions = options;
            return Object.assign({ built: true }, options);
        },
        fetch: async request => ({ code: 'SUC_IMP_00000', data: { requestUri: request.uri, releases: [
            { releaseCode: 'store:testActivationFixture', status: 'CURRENT' }
        ] } })
    };
    const initializer = require("../../../../nodics.foundation/modules/nConfig/src/service/DefaultFrameworkInitializerService");
    const binding = require("node:test").mock.method(initializer, "getPropertyBindingContext", () => ({
        readRuntimeProperty: (server, property) => {
            assert.strictEqual(server, "commerceServer");
            assert.deepStrictEqual(property, ["runtimeRole", "publication"]);
            return "OPERATIONAL";
        },
    }));
    let remotePreflight = await service.runActivationDataReleaseOperation('preflight',
        { dataType: 'core', releaseCodes: ['store:testActivationFixture'] },
        { targetServer: 'commerceServer', targetModule: 'commerce' },
        { tenant: 'default', body: { correlationId: 'activation-1' } });
    assert.strictEqual(resolvedOptions.moduleName, 'system');
    assert.strictEqual(resolvedOptions.connectionName, 'commerceServer');
    assert.deepStrictEqual(resolvedOptions.targetAuthority, { server: 'commerceServer', publication: 'OPERATIONAL' });
    assert.strictEqual(transportOptions.uri, 'https://localhost:4351/nodics/import/v0/core/validate');
    assert.deepEqual(transportOptions.secureTransport, { required: true });
    assert.equal(transportOptions.followRedirects, false);
    assert.throws(() => service.buildActivationDataReleaseUrl({ endpoint: 'http://localhost:4350/nodics/system' }, 'core', 'preflight'));
    assert.deepStrictEqual(refreshedTenants, ['default']);
    assert.strictEqual(transportOptions.header.Authorization, 'Bearer refreshed-internal-token');
    assert.deepStrictEqual(transportOptions.requestBody, { releaseCodes: ['store:testActivationFixture'] });
    assert.strictEqual(remotePreflight.data.releases[0].status, 'CURRENT');
    const release = { dataType: 'core', releaseCodes: ['store:testActivationFixture'] };
    const target = { targetServer: 'commerceServer', targetModule: 'commerce' };
    const operator = { tenant: 'default', authData: { principalId: 'admin' }, httpRequest: { headers: { authorization: 'Bearer operator-token' } } };
    refreshedTenants = [];
    internalToken = 'stale-internal-token';
    await service.runActivationDataReleaseOperation('execute', release, target, operator);
    assert.deepStrictEqual(refreshedTenants, ['default']);
    assert.strictEqual(transportOptions.header.Authorization, 'Bearer operator-token');
    SERVICE.DefaultInternalAuthenticationProviderService.refreshInternalAuthTokens = async tenant => {
        refreshedTenants.push(tenant);
        internalToken = undefined;
        return [];
    };
    await service.runActivationDataReleaseOperation('execute', release, target, operator);
    assert.strictEqual(transportOptions.header.Authorization, 'Bearer operator-token');
    await assert.rejects(service.runActivationDataReleaseOperation('execute', release, target, { tenant: 'default' }),
        error => error.code === 'ERR_AUTH_00003');
    binding.mock.restore();
    delete SERVICE.DefaultInternalAuthenticationProviderService;
    CONFIG.get = originalConfigGet;
    NODICS = originalNodics;

    const dependencyService = Object.assign({}, definition);
    let dependencyRecords = {
        'nodics.commerce': { functionalModule: 'nodics.commerce', displayName: 'Commerce',
            registrationState: 'REGISTERED', enabled: true, runtimeState: 'ACTIVE' },
        'nodics.discovery': { functionalModule: 'nodics.discovery', displayName: 'Discovery',
            registrationState: 'AVAILABLE', enabled: false, runtimeState: 'ACTIVE' }
    };
    CONFIG.get = key => key === 'defaultTenant' ? 'default' :
        key === 'backofficeFunctionalModuleActivationData' ? { modules: {
            'nodics.accelerators': { dependencies: ['nodics.commerce', 'nodics.discovery'] }
        } } : originalConfigGet(key);
    dependencyService.getRecord = async (project, functionalModule) => dependencyRecords[functionalModule];
    let acceleratorRecord = { projectCode: 'example.project', functionalModule: 'nodics.accelerators' };
    let dependencyStates = await dependencyService.getFunctionalDependencyStates(acceleratorRecord, {});
    assert.deepStrictEqual(dependencyStates.map(item => item.functionalModule), ['nodics.commerce', 'nodics.discovery']);
    assert.strictEqual(dependencyStates[0].satisfied, true);
    assert.strictEqual(dependencyStates[1].satisfied, false);
    assert.strictEqual(dependencyStates[1].reason, 'Discovery is not registered.');
    assert.strictEqual(dependencyStates[1].resolution, 'Register and activate Discovery.');
    assert.strictEqual(dependencyService.buildActivationDataPlan(acceleratorRecord, 'status', {
        dependencyStates: dependencyStates
    }).readiness, 'BLOCKED', 'status views must not report READY while dependencies are unmet');
    let dependencyPlan = dependencyService.buildActivationDataPlan(Object.assign({}, acceleratorRecord, {
        registrationState: 'REGISTERED', runtimeState: 'ACTIVE'
    }), 'dryRun', { dependencyStates: dependencyStates });
    assert(dependencyPlan.preflight.blockedReasons.includes('MISSING_DEPENDENCY:nodics.discovery'),
        'dry-run activation plan must expose missing functional dependencies');
    await assert.rejects(() => dependencyService.assertFunctionalDependenciesSatisfied(acceleratorRecord, {}), /Discovery/);
    dependencyRecords['nodics.discovery'] = Object.assign({}, dependencyRecords['nodics.discovery'], {
        registrationState: 'REGISTERED', enabled: true
    });
    await dependencyService.assertFunctionalDependenciesSatisfied(acceleratorRecord, {});
    for (const [registrationState, enabled, runtimeState, reason, resolution] of [
        ['REGISTERED', false, 'ACTIVE', 'registered but not activated', 'Activate Discovery.'],
        ['REGISTERED', true, 'OFFLINE', 'runtime is offline', 'Restore a healthy runtime'],
        ['REGISTERED', true, 'DEGRADED', 'runtime is degraded', 'Restore a healthy runtime'],
        ['REGISTERED', true, 'INCOMPATIBLE', 'runtime is incompatible', 'resolve the runtime compatibility issue']
    ]) {
        Object.assign(dependencyRecords['nodics.discovery'], { registrationState, enabled, runtimeState });
        let state = (await dependencyService.getFunctionalDependencyStates(acceleratorRecord, {}))[1];
        assert.strictEqual(state.satisfied, false);
        assert(state.reason.includes(reason));
        assert(state.resolution.includes(resolution));
    }
    delete dependencyRecords['nodics.discovery'];
    let unavailable = (await dependencyService.getFunctionalDependencyStates(acceleratorRecord, {}))[1];
    assert.strictEqual(unavailable.satisfied, false, 'a missing record must serialize a boolean, not undefined');
    assert(unavailable.reason.includes('has not been discovered'));
    dependencyService.getRecord = async () => { throw new Error('private database details'); };
    let unknown = (await dependencyService.getFunctionalDependencyStates(acceleratorRecord, {}))[0];
    assert.strictEqual(unknown.registrationState, 'UNKNOWN');
    assert.strictEqual(unknown.satisfied, false);
    assert(unknown.reason.includes('could not be checked'));
    assert(!JSON.stringify(unknown).includes('private database details'));
    dependencyService.describeFunctionalDependency = () => ({ reason: 'Project guidance', resolution: 'Contact project operations' });
    assert.strictEqual((await dependencyService.getFunctionalDependencyStates(acceleratorRecord, {}))[0].reason,
        'Project guidance', 'later-layer presentation overrides must be honored');
    CONFIG.get = originalConfigGet;

    console.log('Functional-module catalogue service validated');
}

run().catch(error => { console.error(error); process.exit(1); });
