/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
'use strict';
/**
 * @module nPublish/test/publicationSetupObservation
 * @description Exact service/plan and uncached owner proof without runtime calls.
 * @layer test
 * @owner publish
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the publish owner checks.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const base = require('../src/service/defaultPublicationSetupObservationService');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

test('a reviewed plan follows its exact owner recipe unless an explicit selection is authored', t => {
    const previous = global.SERVICE;
    t.after(() => previous === undefined ? delete global.SERVICE : global.SERVICE = previous);
    const reads = { owner: 'partner', preparationSelection: 'reviewed' };
    const read = ([namespace, entry, code, field]) => {
        assert.equal(namespace, 'backofficeApplicationInitialization');
        if (entry === 'profiles') {
            assert.equal(code, 'partner');
            return reads;
        }
        assert.equal(code, 'reviewed');
        return reads[field];
    };
    let recipeReads = 0;
    global.SERVICE = { DefaultDataReleaseService: { applicationPreparationRecipe(owner, code, options) {
        recipeReads++;
        assert.equal(owner, 'partner');
        assert.equal(code, 'partner');
        assert.deepEqual(options, { declarationOnly: true });
        return { referencePreparation: { unrelated: { observationPlan: 'foreign' },
            reviewed: { observationPlan: 'owner-reviewed' } } };
    } } };
    assert.equal(base.selectedPlanCode('partner', 'partner', read), 'owner-reviewed');
    assert.equal(base.selectedPlanCode('partner', 'foreign', read), undefined);
    reads.observationPlan = 'explicit-reviewed';
    assert.equal(base.selectedPlanCode('partner', 'partner', read), 'explicit-reviewed');
    reads.enabled = false;
    assert.equal(base.selectedPlanCode('partner', 'partner', read), undefined);
    assert.equal(recipeReads, 1);
});

function fixture(t) {
    const previous = Object.fromEntries(['CONFIG', 'SERVICE', 'CLASSES', 'NODICS'].map(key => [key, global[key]]));
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-observation-'));
    t.after(() => { fs.rmSync(root, { recursive: true, force: true });
        for (const [key, value] of Object.entries(previous)) value === undefined ? delete global[key] : global[key] = value; });
    const service = Object.create(base), reads = [], state = { server: 'staged', role: 'COMMERCE_STAGED', source: 'digest',
        target: 'digest', mutate: undefined, policyEnabled: true };
    const item = { code: 'partner-publication', domain: 'partner', rootType: 'policy', rootCode: 'partner-root', sourceVersion: 'source-v1',
        input: { publicationCode: 'partner-publication' } };
    const publicationStep = { type: 'GOVERNED_PUBLICATIONS', phase: 'AFTER_PUBLICATION', code: 'partner:publication',
        operatorEnterpriseCode: 'partnerEnterprise', targetServer: 'staged', targetRuntimeRole: 'COMMERCE_STAGED',
        publicationPlan: { contractVersion: 1, items: [item] } };
    const releaseStep = { type: 'DATA_RELEASE', phase: 'BEFORE_PUBLICATION', code: 'partner:reference',
        dataType: 'core', targetServer: 'staged', targetRuntimeRole: 'COMMERCE_STAGED' };
    const profile = { code: 'partner', owner: 'partner', baselineCode: 'partner',
        target: { connectionName: 'staged', publication: 'STAGED' }, preparation: { steps: [releaseStep, publicationStep] } };
    const fileBytes = Buffer.from('{"source":true}\n');
    const prerequisites = [{ moduleName: 'foundation', sectionCode: 'reference', version: '1.0.0', checksum: hash('foundation') }];
    const release = { moduleName: 'partner', releaseCode: 'partner:reference', sectionCode: 'reference', dataType: 'core',
        version: '1.0.0', checksum: hash('core-v001/reference.json:' + hash(fileBytes) + '|prerequisites:' + JSON.stringify(prerequisites)), sourceRoot: 'core-v001',
        declaredFiles: ['core-v001/reference.json'], lifecycle: 'OPERATIONAL_REFERENCE', destinationRole: 'COMMERCE_STAGED',
        environmentScope: ['local'], prerequisites };
    const plan = { contractVersion: 1, code: 'partner-reviewed', revision: 1, tenant: 'tenantA', profileCode: 'partner',
        baselineCode: 'partner', profileDigest: service.digest(profile), stages: [
            { code: releaseStep.code, server: 'staged', descriptor: service.stepIdentity(releaseStep), enterpriseCode: 'sharedEnterprise', release: structuredClone(release) },
            { code: publicationStep.code, server: 'staged', descriptor: service.stepIdentity(publicationStep), enterpriseCode: 'partnerEnterprise',
                online: { server: 'online', runtimeRole: 'COMMERCE' }, publications: [
                    { code: item.code, revision: 4, targetVersion: 'digest', operationKey: 'activation-key', previousOnlineVersion: null }] },
        ] };
    const policy = { enabled: true, maximumPlanBytes: 100000, maximumSourceBytes: 8388608, maximumSourcePayloadBytes: 4194304,
        targetObservers: { partner: 'PartnerProvider' }, plans: {}, callers: {
        platform: { tenant: 'tenantA', enterpriseCode: 'platformEnterprise', serviceId: 'platform-service', projectCode: 'projectA',
            environmentCode: 'local', serverCode: 'platform', instanceCode: 'instanceA', assignmentCode: 'deploymentA', plans: [plan.code] },
    } };
    const writePlan = () => { const bytes = Buffer.from(JSON.stringify(plan)); fs.writeFileSync(path.join(root, 'observation.json'), bytes);
        policy.plans[plan.code] = { moduleName: 'partner', path: 'observation.json', checksum: hash(bytes), revision: plan.revision }; };
    writePlan();
    const input = (mode = 'SOURCE') => ({ contractVersion: 1, planCode: plan.code, checksum: policy.plans[plan.code].checksum,
        revision: plan.revision, stageCode: mode === 'INSTALLATION' ? releaseStep.code : publicationStep.code, mode,
        ...(mode === 'TARGET' ? { operations: [{ code: item.code, operationKey: 'activation-key' }] } : {}) });
    const authData = { tokenType: 'service', principalType: 'service', tenant: 'tenantA', entCode: 'platformEnterprise', serviceId: 'platform-service',
        modules: ['publish'], permissions: ['publish.setup.observe'], runtimeInstanceId: 'instanceA', userGroups: [],
        runtimeScope: { projectCode: 'projectA', environmentCode: 'local', serverCode: 'platform', instanceCode: 'instanceA', assignmentCode: 'deploymentA' } };
    const request = { tenant: 'tenantA', authData };
    const receipt = { operationKey: 'activation-key', publicationCode: item.code, sourceVersion: item.sourceVersion,
        targetVersion: 'digest', previousOnlineVersion: null, committed: true };
    const row = { ...item, tenantCode: 'tenantA', enterpriseCode: 'partnerEnterprise', state: 'ONLINE', revision: 4,
        targetVersion: 'digest', activationOperation: { key: 'activation-key', previousOnlineVersion: null },
        auditTrail: [{ toState: 'APPROVED' }, { toState: 'ONLINE', details: { receipt } }] };
    const installation = { code: 'local:tenantA:partner:reference:core', tenant: 'tenantA', environment: 'local', active: true, status: 'CURRENT',
        moduleName: release.moduleName, releaseCode: release.releaseCode, sectionCode: release.sectionCode, dataType: release.dataType,
        version: release.version, checksum: release.checksum, runId: 'runA', executionId: 'executionA' };
    const get = kind => async r => {
        assert.notEqual(r.authData, authData); assert.equal(r.authData.isSystem, true); assert.equal(authData.isSystem, undefined);
        assert.equal(r.authData.serviceId, authData.serviceId); assert.equal(r.options.skipItemCache, true); assert.equal(r.options.recursive, false);
        assert.equal(r.searchOptions.limit, 2); reads.push([kind, structuredClone(r.query)]);
        state.mutate?.(kind, reads.length);
        return { code: 'SUC_FIND_00000', result: (kind === 'publication' && state.missingPublication) || (kind === 'installation' && state.missingInstallation) ? [] :
            [structuredClone(kind === 'publication' ? row : installation)] };
    };
    global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
    global.NODICS = { getRawModule: code => code === 'partner' ? { name: 'partner', path: root } : undefined,
        isModuleActive: code => code === 'partner',
        getServerName: () => state.server, getSelectedEnvironmentName: () => 'local' };
    const catalog = ['publish.setup.observe'];
    global.CONFIG = { get: key => ({ publish: { setup: { observation: policy }, providers: {
        versionProviders: { partner: 'PartnerProvider' }, domainAdapters: { partner: 'Adapter' }, workflowProviders: { partner: 'Workflow' } } },
        backofficeApplicationInitialization: { profiles: { partner: profile } }, runtimeRole: { code: state.role },
        identityGovernance: { permissionCatalog: catalog } })[key] };
    const forbidden = () => { throw new Error('mutation invoked'); };
    global.SERVICE = {
        DefaultIdentityGovernanceService: Object.assign(Object.create(require('../../nAuth/src/service/identity/defaultIdentityGovernanceService')),
            { getConfiguration: () => require('../../nAuth/config/properties').identityGovernance }),
        DefaultServiceTokenService: require('../../nAuth/src/service/identity/defaultServiceTokenService'),
        DefaultPublicationRequestService: { get: get('publication'), save: forbidden, update: forbidden },
        DefaultDataInstallationService: { get: get('installation'), save: forbidden, update: forbidden },
        PartnerProvider: { validateSetup: async (p, r) => { assert.notEqual(r.authData, authData); assert.equal(r.authData.isSystem, true); assert.equal(r.enterpriseCode, 'partnerEnterprise');
            reads.push(['source']); return state.source; },
            isSetupReceiptCommitted: (p, r, receipt) => receipt?.committed === true,
            observeSetupTarget: async (p, r) => { assert.notEqual(r.authData, authData); assert.equal(r.authData.isSystem, true); reads.push(['target']);
                return { version: state.target, revision: 1, receipt }; }, prepareSetup: forbidden, activate: forbidden },
        DefaultDataReleaseService: { discoverReleases: () => [release],
            discoverManifestRelease: (pin, type) => {
                assert.equal(pin.moduleName, release.moduleName);
                assert.equal(pin.sectionCode, release.sectionCode);
                assert.equal(type, release.dataType);
                return release;
            }, validateDestination: () => {},
            installationCode: () => installation.code,
            contributionSourceSnapshot: () => ({ files: new Map([['core-v001/reference.json', fileBytes]]) }),
            preparePlan: forbidden, preflight: forbidden, execute: forbidden },
        DefaultPublicationLifecycleService: { create: forbidden, validate: forbidden, requestApproval: forbidden, activate: forbidden },
    };
    return { service, request, authData, policy, plan, profile, release, installation, row, receipt, state, reads, input, root, writePlan, catalog };
}

test('an explicitly pinned module evidence path uses the same bounded reader and does not discover neighbors', t => {
    const f = fixture(t), relative = 'test/evidence/setup-observation/reviewed.json';
    const target = path.join(f.root, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(f.root, 'observation.json'), target);
    const reference = { ...f.policy.plans[f.plan.code], path: relative };
    fs.writeFileSync(path.join(path.dirname(target), 'unselected.json'), 'not a reviewed plan');
    f.policy.plans[f.plan.code] = reference;
    assert.deepEqual(f.service.resolvePlan(f.plan.code).plan, f.plan);
    assert.equal(f.service.bytes(reference).equals(fs.readFileSync(target)), true);
    assert.deepEqual(f.reads, [], 'reading selected bytes must not query or activate owners');
    assert.throws(() => f.service.bytes({ ...reference, checksum: '0'.repeat(64) }));
    assert.throws(() => f.service.bytes({ ...reference, path: 'test/evidence/../reviewed.json' }));
    fs.unlinkSync(target);
    fs.symlinkSync(path.join(f.root, 'observation.json'), target);
    assert.throws(() => f.service.bytes(reference));
});

test('installation observes the exact release twice without full catalogue discovery', async t => {
    const f = fixture(t);
    const owner = global.SERVICE.DefaultDataReleaseService;
    const discover = owner.discoverManifestRelease;
    let inspections = 0;
    owner.discoverManifestRelease = (...args) => { inspections++; return discover(...args); };
    global.SERVICE.DefaultDataReleaseService.discoverReleases = () => assert.fail('full catalogue discovery');
    assert.equal((await f.service.observe(f.request, f.input('INSTALLATION'))).ready, true);
    assert.equal(inspections, 2);
});

test('installation distinguishes genuine absence, exact attempts and unknown records without linking stale runs', async t => {
    const f = fixture(t), input = f.input('INSTALLATION'), owner = global.SERVICE.DefaultDataReleaseService;
    const check = async expected => {
        const result = await f.service.observe(f.request, input);
        assert.equal(result.installationStatus, expected);
        assert.equal(result.ready, expected === 'CURRENT');
        if (!result.ready) assert.equal(result.installationRunId, undefined);
    };
    await check('CURRENT');
    f.state.missingInstallation = true;
    await check('NOT_INSTALLED');
    owner.activeExecutions = new Set(['tenantA:core']);
    await check('UNKNOWN');
    owner.activeExecutions.clear();
    f.state.missingInstallation = false;
    Object.assign(f.installation, { status: 'FAILED', availableVersion: f.release.version, availableChecksum: f.release.checksum });
    await check('FAILED');
    f.installation.status = 'RUNNING';
    await check('RUNNING');
    f.installation.availableChecksum = 'stale';
    await check('UNKNOWN');
    f.installation.availableChecksum = f.release.checksum;
    f.installation.active = false;
    await check('UNKNOWN');
    f.installation.active = true;
    f.installation.status = 'UNRECOGNIZED';
    await check('UNKNOWN');
});

test('disabled policy and missing explicit permission refuse before owner reads', async t => {
    const f = fixture(t); f.policy.enabled = false;
    await assert.rejects(f.service.observe(f.request, f.input()), { code: 'ERR_PUB_SETUP_OBSERVATION' });
    f.policy.enabled = null;
    await assert.rejects(f.service.observe(f.request, f.input()), { code: 'ERR_PUB_SETUP_OBSERVATION' });
    f.policy.enabled = true; f.authData.permissions = [];
    await assert.rejects(f.service.observe(f.request, f.input()));
    f.authData.permissions = ['*']; await assert.rejects(f.service.observe(f.request, f.input())); assert.deepEqual(f.reads, []);
});
test('a configuration catalogue is neither a grant nor a prerequisite for an exact signed grant', async t => {
    const f = fixture(t);
    f.catalog.length = 0;
    assert.equal((await f.service.observe(f.request, f.input())).ready, true);
    f.catalog.push('publish.setup.observe'); f.authData.permissions = [];
    const reads = f.reads.length;
    await assert.rejects(f.service.observe(f.request, f.input()));
    assert.equal(f.reads.length, reads);
});
test('exact original signed deployment observes foreign publication source without financial or submit grants', async t => {
    const f = fixture(t), original = structuredClone(f.authData);
    const result = await f.service.observe(f.request, f.input());
    assert.equal(result.ready, true); assert.equal(result.enterpriseCode, 'partnerEnterprise');
    assert.equal(result.items[0].revision, 4); assert.equal(f.reads.filter(row => row[0] === 'publication').length, 4);
    assert.deepEqual(f.authData, original); assert.deepEqual(f.authData.permissions, ['publish.setup.observe']);
});
test('target proof reads actual owner target and never infers CURRENT from source receipt alone', async t => {
    const f = fixture(t); f.state.server = 'online'; f.state.role = 'COMMERCE';
    assert.equal((await f.service.observe(f.request, f.input('TARGET'))).ready, true);
    f.state.target = 'other'; assert.equal((await f.service.observe(f.request, f.input('TARGET'))).ready, false);
    assert.equal(f.reads.filter(row => row[0] === 'target').length, 4);
});
test('TARGET admits only exact complete operation selectors and rejects extra authority before reads', async t => {
    const f = fixture(t); f.state.server = 'online'; f.state.role = 'COMMERCE';
    const valid = f.input('TARGET');
    for (const operations of [undefined, [], [null], [valid.operations[0], valid.operations[0]],
        [{ ...valid.operations[0], code: 'foreign' }], [{ ...valid.operations[0], operationKey: '' }],
        [{ ...valid.operations[0], enterpriseCode: 'foreign' }]]) {
        const input = { ...valid, operations };
        if (operations === undefined) delete input.operations;
        await assert.rejects(f.service.observe(f.request, input));
    }
    await assert.rejects(f.service.observe(f.request, { ...valid, mode: 'SOURCE' }));
    assert.deepEqual(f.reads, []);
    assert.equal((await f.service.observe(f.request, valid)).ready, true);
});
for (const field of ['serviceId', 'principalType', 'tenant', 'entCode', 'runtimeInstanceId']) {
    test('wrong signed principal field ' + field + ' refuses before owner reads', async t => {
        const f = fixture(t); f.authData[field] = 'foreign';
        await assert.rejects(f.service.observe(f.request, f.input())); assert.deepEqual(f.reads, []);
    });
}
for (const field of ['projectCode', 'environmentCode', 'serverCode', 'instanceCode', 'assignmentCode']) {
    test('wrong deployment coordinate ' + field + ' refuses before owner reads', async t => {
        const f = fixture(t); f.authData.runtimeScope[field] = 'foreign';
        await assert.rejects(f.service.observe(f.request, f.input())); assert.deepEqual(f.reads, []);
    });
}
test('an assignment-only observer selects the exact local BackOffice owner and default service partition', async t => {
    const f = fixture(t), scope = f.authData.runtimeScope;
    f.policy.callers.platform = { assignmentCode: scope.assignmentCode, plans: [f.plan.code] };
    f.authData.serviceId = 'apiAdmin';
    const get = CONFIG.get;
    CONFIG.get = key => key === 'defaultAuthDetail' ? { entCode: 'platformEnterprise' } : get(key);
    const placement = { ...scope, runtimeRole: { publication: 'OPERATIONAL' }, modules: ['backoffice'], remoteModules: [] };
    SERVICE.DefaultDeploymentModuleOwnershipService = { runtimeTopology: () => [placement] };
    assert.equal((await f.service.observe(f.request, f.input())).ready, true);
    f.reads.length = 0;
    for (const override of [{ projectCode: 'foreign' }, { instanceCode: 'other' }, { remoteModules: ['backoffice'] },
        { runtimeRole: { publication: 'STAGED' } }, { modules: ['publish'] }]) {
        SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology = () => [{ ...placement, ...override }];
        await assert.rejects(f.service.observe(f.request, f.input()), { code: 'ERR_PUB_SETUP_OBSERVATION' });
    }
    assert.deepEqual(f.reads, []);
});

test('derives native observation for each locally active owner and its coordinator-selected plan', async t => {
    const f = fixture(t), scope = f.authData.runtimeScope;
    f.policy.callers = null;
    f.policy.enabled = null;
    f.authData.serviceId = 'apiAdmin';
    scope.assignmentCode = SERVICE.DefaultServiceTokenService.runtimeDeploymentGrantCode(scope.environmentCode, scope.serverCode);
    const get = CONFIG.get;
    CONFIG.get = key => key === 'defaultAuthDetail' ? { entCode: 'platformEnterprise' } : get(key);

    const alternate = { ...f.plan, code: 'second-reviewed', profileCode: 'second' };
    const bytes = Buffer.from(JSON.stringify(alternate));
    fs.writeFileSync(path.join(f.root, 'second.json'), bytes);
    f.policy.plans[alternate.code] = { moduleName: 'second.owner', path: 'second.json', checksum: hash(bytes), revision: alternate.revision };
    const getRawModule = NODICS.getRawModule;
    NODICS.getRawModule = name => name === 'second.owner' ? { name, path: f.root } : getRawModule(name);
    const alternateInput = { ...f.input(), planCode: alternate.code, checksum: hash(bytes) };

    let placement = { ...scope, nodeCode: 'worker', runtimeRole: { publication: 'OPERATIONAL' },
        modules: ['backoffice', 'partner', 'second.owner'], remoteModules: [] };
    let topology = [placement];
    SERVICE.DefaultDeploymentModuleOwnershipService = { runtimeTopology: () => topology };
    const coordinatorPolicy = { plans: structuredClone(f.policy.plans) };
    const profiles = {
        partner: { owner: 'partner', preparationSelection: 'partnerRecipe' },
        second: { owner: 'second.owner', preparationSelection: 'secondRecipe' },
    };
    const referencePreparation = {
        partnerRecipe: { observationPlan: f.plan.code },
        secondRecipe: { observationPlan: alternate.code },
    };
    const configuration = { publish: { setup: { observation: coordinatorPolicy } },
        backofficeApplicationInitialization: { profiles, referencePreparation } };
    const initializer = require('../../nConfig/src/service/DefaultFrameworkInitializerService');
    const { getPropertyBindingContext, discoverDeploymentServers } = initializer;
    t.after(() => Object.assign(initializer, { getPropertyBindingContext, discoverDeploymentServers }));
    NODICS.getServerPath = () => f.root;
    initializer.discoverDeploymentServers = () => [{ code: scope.serverCode }];
    initializer.getPropertyBindingContext = () => ({
        projectCode: scope.projectCode, environmentCode: scope.environmentCode,
        readRuntimeProperty: (server, property, node, owner) => {
            assert.equal(server, scope.serverCode);
            assert.equal(node, placement.nodeCode);
            assert(['partner', 'second.owner'].includes(owner));
            return property.reduce((current, key) => current?.[key], configuration);
        },
    });

    assert.equal((await f.service.observe(f.request, f.input())).ready, true);
    assert.equal(f.service.authorize(f.request, alternateInput).plan.code, alternate.code);
    f.reads.length = 0;
    const denied = { code: 'ERR_PUB_SETUP_OBSERVATION' };
    delete profiles.second.preparationSelection;
    assert.throws(() => f.service.authorize(f.request, alternateInput), denied);
    profiles.second.preparationSelection = 'secondRecipe';
    coordinatorPolicy.plans[alternate.code].revision++;
    assert.throws(() => f.service.authorize(f.request, alternateInput), denied);
    coordinatorPolicy.plans[alternate.code].revision--;
    coordinatorPolicy.plans[alternate.code].checksum = '0'.repeat(64);
    assert.throws(() => f.service.authorize(f.request, alternateInput), denied);
    coordinatorPolicy.plans[alternate.code].checksum = alternateInput.checksum;
    placement.remoteModules = ['second.owner'];
    assert.throws(() => f.service.authorize(f.request, alternateInput), denied);
    placement.remoteModules = [];
    placement.modules = ['backoffice', 'partner'];
    assert.throws(() => f.service.authorize(f.request, alternateInput), denied);
    topology = [placement, { ...placement }];
    assert.throws(() => f.service.authorize(f.request, f.input()), denied);
    topology = [placement];
    const assignment = scope.assignmentCode;
    scope.assignmentCode = 'different-assignment';
    assert.throws(() => f.service.authorize(f.request, f.input()), denied);
    scope.assignmentCode = assignment;
    coordinatorPolicy.enabled = false;
    assert.throws(() => f.service.authorize(f.request, f.input()), denied);
    delete coordinatorPolicy.enabled;
    f.policy.enabled = true;
    f.policy.callers = {};
    assert.throws(() => f.service.authorize(f.request, f.input()), denied);
    assert.deepEqual(f.reads, []);

    f.policy.callers = null;
    f.state.mutate = () => { delete profiles.partner.preparationSelection; };
    await assert.rejects(f.service.observe(f.request, f.input()), denied);
});

test('human, system, wrong module, aliases, duplicate callers and foreign server are refused', async t => {
    const f = fixture(t);
    for (const mutate of [() => f.authData.tokenType = 'access', () => f.authData.isSystem = true,
        () => f.authData.modules = [], () => f.request.enterpriseCode = 'partnerEnterprise',
        () => f.request.httpRequest = { headers: { tenant: 'foreign' } },
        () => f.policy.callers.duplicate = structuredClone(f.policy.callers.platform), () => f.state.server = 'foreign']) {
        const auth = structuredClone(f.authData), policy = structuredClone(f.policy); mutate();
        await assert.rejects(f.service.observe(f.request, f.input()));
        Object.assign(f.authData, auth); delete f.authData.isSystem; Object.assign(f.policy, policy); delete f.policy.callers.duplicate;
        delete f.request.enterpriseCode; delete f.request.httpRequest; f.state.server = 'staged';
    }
    assert.deepEqual(f.reads, []);
});
test('unknown plan, checksum, revision and stage selectors refuse before reads', async t => {
    const f = fixture(t);
    for (const patch of [{ planCode: 'foreign' }, { checksum: '0'.repeat(64) }, { revision: 2 },
        { stageCode: 'partner:foreign' }, { mode: 'TARGET' }, { enterpriseCode: 'caller-chosen' }])
        await assert.rejects(f.service.observe(f.request, { ...f.input(), ...patch }));
    assert.deepEqual(f.reads, []);
});
test('an omitted configuration revision is read from the verified plan bytes', async t => {
    const f = fixture(t), input = f.input(), reference = f.policy.plans[input.planCode];
    delete reference.revision;
    assert.equal(f.service.resolvePlan(input.planCode).plan.revision, input.revision);
    assert.equal((await f.service.observe(f.request, input)).ready, true);
    const reads = f.reads.length;
    await assert.rejects(f.service.observe(f.request, { ...input, revision: input.revision + 1 }));
    reference.revision = input.revision + 1;
    await assert.rejects(f.service.observe(f.request, input));
    assert.equal(f.reads.length, reads);
    reference.revision = input.revision;
    assert.equal((await f.service.observe(f.request, input)).ready, true);
});
test('target plan authority is independent of globally discovered partial or absent BackOffice profiles', async t => {
    const f = fixture(t);
    f.profile.preparation = undefined; f.profile.dataPackages = [{ code: 'different-global-contribution' }];
    assert.equal((await f.service.observe(f.request, f.input())).ready, true);
    const get = global.CONFIG.get;
    global.CONFIG.get = key => key === 'backofficeApplicationInitialization' ? undefined : get(key);
    assert.equal((await f.service.observe(f.request, f.input())).ready, true);
    f.row.rootCode = 'foreign'; await assert.rejects(f.service.observe(f.request, f.input()));
});
test('a connection alias is not receiving server authority; the reviewed canonical server pin is exact', async t => {
    const f = fixture(t);
    f.plan.stages.forEach(stage => stage.descriptor.targetServer = 'stagedAlias'); f.writePlan();
    assert.equal((await f.service.observe(f.request, f.input())).ready, true);
    f.plan.stages[1].server = 'stagedAlias'; f.writePlan();
    await assert.rejects(f.service.observe(f.request, f.input()));
});
test('confined plan rejects traversal, absolute paths, symlinks and changed bytes', async t => {
    const f = fixture(t), reference = f.policy.plans[f.plan.code], original = reference.path;
    for (const name of ['../observation.json', path.join(f.root, 'observation.json'), 'link.json']) {
        if (name === 'link.json') fs.symlinkSync(path.join(f.root, original), path.join(f.root, name));
        reference.path = name; await assert.rejects(f.service.observe(f.request, f.input()));
    }
    reference.path = original; fs.appendFileSync(path.join(f.root, original), ' ');
    await assert.rejects(f.service.observe(f.request, f.input())); assert.deepEqual(f.reads, []);
});
test('foreign publication tenant, enterprise, root, source and revision refuse even with a CURRENT target', async t => {
    const f = fixture(t);
    for (const [key, value] of [['tenantCode', 'other'], ['enterpriseCode', 'other'], ['rootCode', 'other'],
        ['sourceVersion', 'other'], ['revision', 5]]) {
        const original = f.row[key]; f.row[key] = value;
        await assert.rejects(f.service.observe(f.request, f.input())); f.row[key] = original;
    }
});
test('fresh reads detect mid-observation revision drift and policy revocation, never reuse old READY', async t => {
    const f = fixture(t); assert.equal((await f.service.observe(f.request, f.input())).ready, true);
    f.state.source = 'changed'; assert.equal((await f.service.observe(f.request, f.input())).ready, false);
    f.state.source = 'digest'; let count = 0;
    f.state.mutate = kind => { if (kind === 'publication' && ++count === 2) f.row.revision++; };
    await assert.rejects(f.service.observe(f.request, f.input())); f.row.revision = 4;
    f.state.mutate = () => f.policy.enabled = false;
    await assert.rejects(f.service.observe(f.request, f.input()));
});
test('installed proof rechecks source bytes and exact uncached nImport receipt without preflight or preparation', async t => {
    const f = fixture(t); assert.equal((await f.service.observe(f.request, f.input('INSTALLATION'))).ready, true);
    assert.equal(f.reads.filter(row => row[0] === 'installation').length, 2);
    f.installation.checksum = 'changed'; assert.equal((await f.service.observe(f.request, f.input('INSTALLATION'))).ready, false);
    f.installation.tenant = 'foreign'; await assert.rejects(f.service.observe(f.request, f.input('INSTALLATION')));
    f.installation.tenant = 'tenantA'; f.release.version = '2.0.0'; await assert.rejects(f.service.observe(f.request, f.input('INSTALLATION')));
});

test('changed actual release bytes refuse even when discovery and installation still claim the old checksum', async t => {
    const f = fixture(t);
    global.SERVICE.DefaultDataReleaseService.contributionSourceSnapshot = () => ({ files: new Map([
        ['core-v001/reference.json', Buffer.from('changed actual bytes')],
    ]) });
    await assert.rejects(f.service.observe(f.request, f.input('INSTALLATION'))); assert.deepEqual(f.reads, []);
});
test('observation source budgets are bounded and private; global nImport installer limits remain unchanged', t => {
    const f = fixture(t), installerPolicy = { maximumContributionBytes: 1024, maximumContributionPayloadBytes: 256 };
    global.SERVICE.DefaultDataReleaseService.configuration = () => installerPolicy;
    global.SERVICE.DefaultDataReleaseService.contributionSourceSnapshot = function () {
        assert.equal(this.configuration().maximumContributionBytes, f.policy.maximumSourceBytes);
        assert.equal(this.configuration().maximumContributionPayloadBytes, f.policy.maximumSourcePayloadBytes);
        return { files: new Map() };
    };
    f.service.sourceSnapshot(f.release); assert.equal(global.SERVICE.DefaultDataReleaseService.configuration(), installerPolicy);
    for (const patch of [{ maximumSourceBytes: Infinity }, { maximumSourceBytes: 67108865 },
        { maximumSourcePayloadBytes: 16777217 }, { maximumSourcePayloadBytes: 8388609 }]) {
        const original = { ...f.policy }; Object.assign(f.policy, patch);
        assert.throws(() => f.service.policy()); Object.assign(f.policy, original);
    }
});

test('observation requires a complete successful generated lookup of the exact routed record', async t => {
    const f = fixture(t), row = f.row, code = row.code, request = { tenant: f.request.tenant, authData: f.request.authData };
    for (const response of [{ result: [row] }, { code: 'SUC_SAVE_00000', result: [row] },
        { code: 'SUC_FIND_00000', failed: true, result: [row] }, { code: 'SUC_FIND_00000', totalCount: 2, result: [row] },
        { code: 'SUC_FIND_00000', result: [row], data: [] }, { code: 'SUC_FIND_00000', result: [{ ...row, code: 'other' }] },
        { code: 'SUC_FIND_00000', result: [{ ...row, tenant: 'other' }] }]) {
        await assert.rejects(f.service.readOne({ get: async () => response }, request, { code }));
    }
    assert.equal(await f.service.readOne({ get: async () => ({ code: 'SUC_FIND_00000', count: 0, result: [] }) }, request, { code }), undefined);
});

test('real group-free principal uses canonical private read authority through generated checkAccess, never external groups', async t => {
    const f = fixture(t), get = require('../../nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService');
    const schemaAccess = require('../../nDatabase/database/src/service/schema/defaultSchemaAccessHandlerService');
    f.authData.userGroups = [];
    global.CONFIG.get = ((original) => key => key === 'accessPoints' ? { readAccessPoint: 5, fullAccessPoint: 7 } : original(key))(global.CONFIG.get);
    const oldUtils = global.UTILS; t.after(() => oldUtils === undefined ? delete global.UTILS : global.UTILS = oldUtils);
    global.UTILS = { isBlank: value => !Object.keys(value).length };
    global.SERVICE.DefaultSchemaAccessHandlerService = schemaAccess;
    global.SERVICE.DefaultRecordOwnershipPolicyService = require('../../nDatabase/database/src/service/access/defaultRecordOwnershipPolicyService');
    global.SERVICE.DefaultPublicationRequestService.get = request => new Promise((resolve, reject) => get.checkAccess.call(
        { LOG: { debug() {} } }, { ...request, schemaModel: { rawSchema: { accessGroups: { serviceAccountUserGroup: 5 } } } }, {},
        { nextSuccess: () => resolve({ code: 'SUC_FIND_00000', count: 1, result: [f.row] }), error: (r, response, error) => reject(error) }));
    assert.equal((await f.service.observe(f.request, f.input())).ready, true);
    assert.deepEqual(f.authData.userGroups, []); assert.equal(f.authData.isSystem, undefined);
    assert.equal(f.reads.filter(row => row[0] === 'source').length, 2);
});
test('target-only observer selection needs no source version, domain adapter or workflow registration', async t => {
    const f = fixture(t), get = global.CONFIG.get;
    global.CONFIG.get = key => key === 'publish' ? { setup: { observation: f.policy },
        providers: { versionProviders: {}, domainAdapters: {}, workflowProviders: {} } } : get(key);
    f.state.server = 'online'; f.state.role = 'COMMERCE';
    assert.equal((await f.service.observe(f.request, f.input('TARGET'))).ready, true);
    delete f.policy.targetObservers.partner;
    await assert.rejects(f.service.observe(f.request, f.input('TARGET')));
    f.policy.targetObservers.partner = 'PartnerProvider'; global.NODICS.isModuleActive = () => false;
    await assert.rejects(f.service.observe(f.request, f.input('TARGET')));
    assert.deepEqual(f.authData.userGroups, []); assert.equal(f.authData.isSystem, undefined);
});
test('missing canonical private persistence authority refuses without adding groups or mutating external claims', async t => {
    const f = fixture(t), original = structuredClone(f.authData);
    delete global.SERVICE.DefaultIdentityGovernanceService;
    await assert.rejects(f.service.observe(f.request, f.input()));
    assert.deepEqual(f.authData, original); assert.deepEqual(f.reads, []);
});
test('service-only observer has its own permission; human submission and all decision routes remain distinct', () => {
    const routes = require('../src/router/routers').publish.publicationLifecycle;
    assert.deepEqual(routes.setupObserve.authTokenTypes, ['service']); assert.deepEqual(routes.setupObserve.accessGroups, ['serviceAccountUserGroup']);
    assert.equal(routes.setupObserve.permission, 'publish.setup.observe');
    for (const name of ['setupStatus', 'setupSubmit', 'create', 'get', 'validate', 'requestApproval'])
        assert.deepEqual(routes[name].authTokenTypes, ['access']);
    for (const name of ['approve', 'reject', 'activate']) assert.deepEqual(routes[name].accessGroups, ['runtimeConfigAdminUserGroup']);
    assert.deepEqual(require('../config/properties').publish.setup.observation.plans, {});
    const auth = structuredClone(require('../../nAuth/config/properties'));
    const permissions = Object.values(require('../data/init-v001/records/identity/publishPermissionData'));
    assert.equal(permissions.filter(permission => permission.code === 'publish.setup.observe' && permission.active).length, 1);
    assert(!JSON.stringify(auth).includes('publish.setup.observe'), 'recognition must not create default grants');
});
test('actual secured route admits group-free scoped service only with its explicit module and permission', async t => {
    const f = fixture(t), security = require('../../nRouter/src/service/request/defaultSecuredRequestPipelineService');
    const properties = require('../../nAuth/config/properties'), get = global.CONFIG.get;
    global.CONFIG.get = key => key === 'authSecurity' ? properties.authSecurity : get(key);
    const request = { ...f.request, moduleName: 'publish', router: require('../src/router/routers').publish.publicationLifecycle.setupObserve };
    const check = () => new Promise((resolve, reject) => security.checkAccess(request, {}, {
        nextSuccess: () => resolve(true), error: (r, response, error) => reject(error),
    }));
    assert.equal(await check(), true); assert.deepEqual(f.authData.userGroups, []);
    f.authData.permissions = []; await assert.rejects(check(), { code: 'ERR_AUTH_00003' });
    f.authData.permissions = ['publish.setup.observe']; f.authData.modules = [];
    await assert.rejects(check(), { code: 'ERR_AUTH_00003' });
    f.authData.modules = ['publish']; f.authData.tokenType = 'access';
    await assert.rejects(check(), { code: 'ERR_AUTH_00003' }); assert.deepEqual(f.reads, []);
});

test('bootstrap plan needs no final operation pins; shared BEFORE qualifies before any AFTER publication exists', async t => {
    const f = fixture(t); delete f.plan.stages[1].publications; f.writePlan(); f.state.missingPublication = true;
    assert.equal((await f.service.observe(f.request, f.input('INSTALLATION'))).ready, true);
    assert.equal((await f.service.observe(f.request, f.input())).ready, false);
    f.state.missingPublication = false;
    const source = await f.service.observe(f.request, f.input());
    assert.equal(source.ready, true); assert.equal(source.items[0].operationKey, 'activation-key');
    f.state.server = 'online'; f.state.role = 'COMMERCE';
    assert.equal((await f.service.observe(f.request, f.input('TARGET'))).ready, true);
    f.state.server = 'staged'; f.state.role = 'COMMERCE_STAGED'; f.row.revision++;
    assert.equal((await f.service.observe(f.request, f.input())).items[0].revision, 5);
});
test('read-only plan review material derives current prerequisites and sources, never lifecycle receipts or grants', t => {
    const f = fixture(t);
    f.release.selectionPolicy = 'EXPLICIT';
    const draft = f.service.describePlan('partner', 'tenantA', 'review-draft');
    assert.equal(draft.profileDigest, f.service.digest(f.profile)); assert.equal(draft.stages.length, 2);
    assert.equal(draft.stages[0].release.checksum, f.release.checksum);
    assert.equal(draft.stages[0].release.selectionPolicy, 'EXPLICIT');
    assert.deepEqual(draft.stages[0].release.prerequisites, f.release.prerequisites); assert.equal(draft.stages[0].enterpriseCode, null);
    assert.equal(draft.stages[1].publications, undefined); assert.deepEqual(f.reads, []);
    global.SERVICE.DefaultDataReleaseService.discoverReleases = () => [];
    assert.equal(f.service.describePlan('partner', 'tenantA', 'review-draft').stages[0].release, null);
    assert.throws(() => f.service.describeRelease(f.release.releaseCode, f.release.dataType));
});
test('CMS baseline reuses exact owner status, current target pointer and Media qualification without final publication pins', async t => {
    const f = fixture(t), descriptor = { code: 'partner', rootType: 'site', rootCode: 'partnerSite', sourceVersion: 'source-v1' };
    f.plan.baseline = { server: 'staged', runtimeRole: 'COMMERCE_STAGED', enterpriseCode: 'partnerEnterprise',
        descriptorDigest: f.service.digest(descriptor) }; f.writePlan();
    Object.assign(f.row, { domain: 'cms', rootType: 'site', rootCode: 'partnerSite' });
    let qualified = true, pointer = 'digest';
    global.SERVICE.DefaultCmsPublicationBaselineService = { descriptor: () => descriptor, publicationCode: () => f.row.code,
        status: async () => ({ baselineCode: 'partner', readiness: 'READY', releaseStatus: 'CURRENT', publication: structuredClone(f.row),
            mediaDependencies: { owner: 'media', qualified, status: qualified ? 'READY' : 'ACTION_REQUIRED', dependencies: [] } }) };
    global.SERVICE.DefaultCmsPublicationVersionProviderService = { transport: () => ({ getStatus: async () => ({ version: pointer }) }) };
    const input = { ...f.input(), mode: 'BASELINE', stageCode: 'partner' };
    assert.equal((await f.service.observe(f.request, input)).ready, true);
    pointer = 'changed'; assert.equal((await f.service.observe(f.request, input)).ready, false);
    pointer = 'digest'; qualified = false;
    const mediaDependency = { owner: 'media', mediaCode: 'partner-hero', versionId: 3,
        checksum: 'b'.repeat(64), publicationCode: `cmsMedia_${'a'.repeat(64)}`,
        status: 'NOT_ACTIVATED', qualified: false };
    global.SERVICE.DefaultCmsPublicationBaselineService.status = async () => ({ baselineCode: 'partner',
        readiness: 'MEDIA_DEPENDENCIES_PENDING', releaseStatus: 'CURRENT', publication: structuredClone(f.row),
        mediaDependencies: { owner: 'media', qualified, status: 'ACTION_REQUIRED', dependencies: [mediaDependency] } });
    const pending = await f.service.observe(f.request, input);
    assert.equal(pending.ready, false);
    assert.equal(pending.authority.readiness, 'MEDIA_DEPENDENCIES_PENDING');
    assert.deepEqual(pending.authority.mediaDependencies.dependencies, [mediaDependency]);
    descriptor.sourceVersion = 'changed'; await assert.rejects(f.service.observe(f.request, input));
});

test('CMS pending approval preserves safe owner workflow, diagnostic and release metadata', async t => {
    const f = fixture(t), descriptor = { code: 'partner', rootType: 'site', rootCode: 'partnerSite', sourceVersion: 'source-v1' };
    f.plan.baseline = { server: 'staged', runtimeRole: 'COMMERCE_STAGED', enterpriseCode: 'partnerEnterprise',
        descriptorDigest: f.service.digest(descriptor) }; f.writePlan();
    Object.assign(f.row, { domain: 'cms', rootType: 'site', rootCode: 'partnerSite', state: 'PENDING_APPROVAL' });
    const diagnostic = { source: 'PUBLICATION_APPROVAL', owner: 'PROCESS', status: 'WAITING_REVIEWER',
        publicationCode: f.row.code, publicationRevision: f.row.revision, publicationState: f.row.state,
        workflowRef: 'approval-workflow', taskCode: 'approval-task', taskStatus: 'OPEN', queue: 'reviewers',
        message: 'Waiting for review.', suggestedAction: 'Review approval queue', disabledReason: 'Approval is pending.' };
    const task = { code: 'approval-task', status: 'OPEN', queue: 'reviewers', requiresAssignee: false };
    const evidence = { baselineCode: 'partner', readiness: 'PUBLICATION_PENDING', releaseCode: 'partner:content',
        releaseVersion: '1.0.0', releaseStatus: 'CURRENT', publication: { ...f.row, workflowRef: 'approval-workflow',
            correlationId: 'correlation', approvalDiagnostic: { ...diagnostic, errorCode: 'private failure',
                authData: { token: 'secret' }, stack: 'private stack', workflow: { private: true } },
            approvalTask: { ...task, payload: { private: true } } },
        publicationDiagnostic: { status: 'PUBLICATION_APPROVAL_PENDING', owner: 'cms', raw: { private: true } },
        review: { private: true }, lineage: { private: true } };
    global.SERVICE.DefaultCmsPublicationBaselineService = { descriptor: () => descriptor, publicationCode: () => f.row.code,
        status: async () => structuredClone(evidence) };
    global.SERVICE.DefaultCmsPublicationVersionProviderService = { transport: () => assert.fail('pending approval needs no Online pointer') };
    const input = { ...f.input(), mode: 'BASELINE', stageCode: 'partner' };
    const result = await f.service.observe(f.request, input), authority = result.authority;
    assert.equal(result.ready, false);
    assert.equal(authority.readiness, 'PUBLICATION_PENDING');
    assert.equal(authority.publication.state, 'PENDING_APPROVAL');
    assert.equal(authority.publication.workflowRef, 'approval-workflow');
    assert.equal(authority.publication.correlationId, 'correlation');
    assert.deepEqual(authority.publication.approvalDiagnostic, diagnostic);
    const backoffice = require('../../../../nodics.platform/modules/backoffice/src/service/defaultBackofficeApplicationInitializationService');
    assert.equal(backoffice.approvalWorkflowDiagnostic(authority).status, 'WAITING_REVIEWER');
    assert.equal(backoffice.approvalWorkflowDiagnostic(authority).workflowRef, 'approval-workflow');
    assert.deepEqual(authority.publication.approvalTask, task);
    assert.equal(authority.releaseCode, evidence.releaseCode);
    assert.equal(authority.releaseVersion, evidence.releaseVersion);
    assert.equal(authority.releaseStatus, 'CURRENT');
    assert.deepEqual(authority.publicationDiagnostic, { owner: 'cms', status: 'PUBLICATION_APPROVAL_PENDING' });
    assert(!JSON.stringify(authority).includes('private'));
    assert.equal(authority.publication.auditTrail, undefined);
    for (const readiness of ['NOT_IMPORTED', 'IMPORTING', 'IMPORTED', 'RETIRED', 'ROLLED_BACK', 'REJECTED', 'FAILED', 'MEDIA_DEPENDENCIES_PENDING']) {
        evidence.readiness = readiness;
        assert.equal((await f.service.observe(f.request, input)).authority.readiness, readiness);
    }
    evidence.readiness = 'UNKNOWN_OWNER_STATE';
    assert.equal((await f.service.observe(f.request, input)).authority.readiness, 'BLOCKED');
    for (const [key, value] of Object.entries({ publicationCode: 'foreign', publicationRevision: 99,
        publicationState: 'ONLINE', workflowRef: 'foreign' })) {
        evidence.publication.approvalDiagnostic[key] = value;
        await assert.rejects(f.service.observe(f.request, input));
        evidence.publication.approvalDiagnostic[key] = diagnostic[key];
    }
    f.row.workflowRef = 'different-stored-workflow';
    await assert.rejects(f.service.observe(f.request, input));
    assert.deepEqual(f.service.baselineFields({ status: { token: 'secret' }, message: 'x'.repeat(2049),
        publicationRevision: -1, requiresAssignee: 'yes' }, ['status', 'message'], ['publicationRevision'], ['requiresAssignee']), {});
});

test('CMS owner READY remains BLOCKED without every independent readiness proof', async t => {
    const f = fixture(t), descriptor = { code: 'partner', rootType: 'site', rootCode: 'partnerSite', sourceVersion: 'source-v1' };
    f.plan.baseline = { server: 'staged', runtimeRole: 'COMMERCE_STAGED', enterpriseCode: 'partnerEnterprise',
        descriptorDigest: f.service.digest(descriptor) }; f.writePlan();
    Object.assign(f.row, { domain: 'cms', rootType: 'site', rootCode: 'partnerSite' });
    let pointer = 'digest', qualified = true, releaseStatus = 'CURRENT';
    global.SERVICE.DefaultCmsPublicationBaselineService = { descriptor: () => descriptor, publicationCode: () => f.row.code,
        status: async () => ({ baselineCode: 'partner', readiness: 'READY', releaseStatus, publication: { ...f.row },
            mediaDependencies: { qualified } }) };
    global.SERVICE.DefaultCmsPublicationVersionProviderService = { transport: () => ({ getStatus: async () => ({ version: pointer }) }) };
    const input = { ...f.input(), mode: 'BASELINE', stageCode: 'partner' };
    assert.equal((await f.service.observe(f.request, input)).ready, true);
    const journal = f.row.auditTrail;
    for (const mutate of [() => { f.row.auditTrail = []; }, () => { pointer = 'stale'; },
        () => { qualified = false; }, () => { releaseStatus = 'NOT_CURRENT'; },
        () => { f.row.state = 'PENDING_APPROVAL'; }, () => { pointer = undefined; delete f.row.targetVersion; }]) {
        mutate();
        const result = await f.service.observe(f.request, input);
        assert.equal(result.ready, false); assert.equal(result.authority.readiness, 'BLOCKED');
        f.row.auditTrail = journal; pointer = 'digest'; qualified = true; releaseStatus = 'CURRENT';
        f.row.state = 'ONLINE'; f.row.targetVersion = 'digest';
    }
    const original = f.service.baselineFields;
    let calls = 0;
    f.service.baselineFields = function (...args) { calls++; return original.apply(this, args); };
    assert.equal((await f.service.observe(f.request, input)).ready, true);
    assert(calls > 0, 'projection honors later-layer method overrides');
});

function generatedGate(t, f) {
    const initializer = require('../../nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService');
    const oldUtils = global.UTILS, get = global.CONFIG.get;
    t.after(() => oldUtils === undefined ? delete global.UTILS : global.UTILS = oldUtils);
    global.UTILS = { ...require('../../nDatabase/database/src/utils/utils'),
        isBlank: value => !Object.keys(value).length, createModelName: name => name + 'Model' };
    global.CONFIG.get = key => key === 'accessPoints' ? { readAccessPoint: 5, fullAccessPoint: 7 } : get(key);
    global.SERVICE.DefaultSchemaAccessHandlerService = require('../../nDatabase/database/src/service/schema/defaultSchemaAccessHandlerService');
    global.SERVICE.DefaultRecordOwnershipPolicyService = require('../../nDatabase/database/src/service/access/defaultRecordOwnershipPolicyService');
    const reads = [];
    const service = (rows, groups) => ({
        get: request => new Promise((resolve, reject) => {
            assert.equal(request.tenant, f.request.tenant); assert.notEqual(request.authData, f.authData);
            assert.equal(request.authData.isSystem, true); assert.equal(f.authData.isSystem, undefined);
            assert.deepEqual(f.authData.userGroups, []); assert.equal(request.options.skipItemCache, true);
            assert.equal(typeof request.query.code, 'string'); reads.push(request);
            initializer.checkAccess.call({ LOG: { debug() {} } }, { ...request,
                schemaModel: { rawSchema: { accessGroups: groups } } }, {}, {
                nextSuccess: () => {
                    const result = rows.filter(row => Object.entries(request.query).every(([key, value]) => row[key] === value));
                    resolve({ code: 'SUC_FIND_00000', result: structuredClone(result), count: result.length });
                }, error: (r, response, error) => reject(error),
            });
        }),
        save: () => assert.fail('observation must not save'), update: () => assert.fail('observation must not update'),
        remove: () => assert.fail('observation must not remove'),
    });
    return { service, reads };
}

for (const domain of ['pricing', 'inventory', 'tax', 'promotion']) {
    test(domain + ' actual retained-source and target descendants pass generated access with group-free external claims', async t => {
        const f = fixture(t), gate = generatedGate(t, f), prefix = domain[0].toUpperCase() + domain.slice(1);
        const directory = path.resolve(__dirname, '../../../../nodics.commerce/modules/baseCommerce/modules', domain);
        const owner = require(path.join(directory, 'src/service/default' + prefix + 'PublicationService'));
        const properties = require(path.join(directory, 'config/properties'));
        const groups = properties.schemaPolicies[domain].operational.accessGroups;
        const item = f.plan.stages[1].descriptor.publicationPlan.items[0], rootType = Object.keys(owner.policyFields())[0];
        Object.assign(item, { domain, rootType, input: { publicationCode: item.code,
            references: [{ schema: rootType, code: item.rootCode, versionId: 0 }] } });
        const scope = { tenant: f.request.tenant, enterpriseCode: 'partnerEnterprise' };
        const payload = { ...scope, rootType, rootCode: item.rootCode,
            records: [{ schema: rootType, policy: { code: item.rootCode, versionId: 0 } }] };
        const version = owner.fingerprint(payload); item.sourceVersion = version;
        const release = { ...scope, code: version, rootType, rootCode: item.rootCode, payload, fingerprint: version };
        const pointerCode = owner.pointerCode(item, scope);
        const receipt = { ...scope, code: 'receipt', operationKey: 'activation-key', publicationCode: item.code,
            sourceVersion: version, targetVersion: version, fingerprint: version, pointerCode,
            expectedRevision: 0, previousOnlineVersion: null, applied: true };
        const pointer = { ...scope, code: pointerCode, active: true, version, revision: 1, receiptCode: receipt.code };
        Object.assign(f.row, { ...item, targetVersion: version,
            auditTrail: [{ toState: 'APPROVED' }, { toState: 'ONLINE', details: { receipt: structuredClone(receipt) } }] });
        f.plan.stages[1].publications[0].targetVersion = version;
        f.policy.targetObservers[domain] = 'ActualOwner'; f.writePlan();
        const get = global.CONFIG.get;
        global.CONFIG.get = key => key === domain ? { publication: {
            runtimeRole: f.state.server === 'staged' ? 'STAGED' : 'ONLINE', sourceVersioningQualified: true } } :
            key === 'publish' ? { setup: { observation: f.policy }, providers: { versionProviders: { [domain]: 'ActualOwner' },
                domainAdapters: { [domain]: 'Adapter' }, workflowProviders: { [domain]: 'Workflow' } } } : get(key);
        global.NODICS.isModuleActive = code => code === domain;
        global.SERVICE.ActualOwner = owner;
        global.SERVICE['Default' + prefix + 'PolicyReleaseService'] = gate.service([release], groups);
        global.SERVICE['Default' + prefix + 'PolicyPointerService'] = gate.service([pointer], groups);
        global.SERVICE['Default' + prefix + 'PolicyReceiptService'] = gate.service([receipt], groups);
        assert.equal((await f.service.observe(f.request, f.input())).ready, true);
        // Optional typed predecessor is absent in persistence; the committed journal remains explicit null.
        delete receipt.previousOnlineVersion;
        f.state.server = 'online'; f.state.role = 'COMMERCE';
        assert.equal((await f.service.observe(f.request, f.input('TARGET'))).ready, true);
        receipt.previousOnlineVersion = 'foreign-predecessor';
        assert.equal((await f.service.observe(f.request, f.input('TARGET'))).ready, false);
        delete receipt.previousOnlineVersion;
        pointer.revision++;
        await assert.rejects(f.service.observe(f.request, f.input('TARGET')));
        pointer.revision--;
        assert(gate.reads.length >= 8); assert(gate.reads.every(read => read.query.enterpriseCode === scope.enterpriseCode));
        const original = structuredClone(f.authData); receipt.enterpriseCode = 'foreign';
        await assert.rejects(f.service.observe(f.request, f.input('TARGET')));
        assert.deepEqual(f.authData, original);
    });
}

test('Product actual sealed graph and target pointer descendants use generated private reads, not external group grants', async t => {
    const f = fixture(t), gate = generatedGate(t, f);
    const directory = path.resolve(__dirname, '../../../../nodics.commerce/modules/baseCommerce/modules/product');
    const graph = require(path.join(directory, 'src/service/defaultProductPublicationGraphService'));
    const provider = require(path.join(directory, 'src/service/defaultProductPublicationVersionProviderService'));
    const target = require(path.join(directory, 'src/service/defaultProductPublicationTargetService'));
    const groups = require(path.join(directory, 'config/properties')).schemaPolicies.product.tenantOwned.accessGroups;
    const item = f.plan.stages[1].descriptor.publicationPlan.items[0];
    Object.assign(item, { domain: 'product', rootType: 'product', sourceVersion: '1',
        input: { publicationCode: item.code, storeCode: 'reviewedStore', versionId: 0 } });
    const root = { code: item.rootCode, tenant: f.request.tenant, enterpriseCode: 'partnerEnterprise', versionId: 1,
        status: 'ACTIVE', publicationReferences: { storeCode: 'reviewedStore', capturedFromVersion: 0, records: [] } };
    const scope = { tenant: f.request.tenant, productCode: item.rootCode, storeCode: 'reviewedStore' };
    const version = graph.hash({ scope, references: [{ schema: 'product', code: root.code, versionId: 1, hash: graph.hash(root) }] });
    const receipt = { committed: true, publicationCode: item.code, sourceVersion: '1', targetVersion: version,
        operationKey: 'activation-key', previousOnlineVersion: null };
    const pointer = { code: graph.hash(scope), tenant: f.request.tenant, active: true, version, revision: 1, receipts: [receipt] };
    Object.assign(f.row, { ...item, targetVersion: version,
        auditTrail: [{ toState: 'APPROVED' }, { toState: 'ONLINE', details: { receipt } }] });
    f.plan.stages[1].publications[0].targetVersion = version;
    f.policy.targetObservers.product = 'ActualProduct'; f.writePlan();
    const get = global.CONFIG.get;
    const product = require(path.join(directory, 'config/properties')).product;
    global.CONFIG.get = key => key === 'product' ? { ...product, publication: { ...product.publication, maximumDependencies: 10, target: { runtimeRole: 'COMMERCE' } },
        localization: { ...product.localization, requiredLocales: [] } } : key === 'runtimeRole' ? { ...get(key), publication: f.state.server === 'staged' ? 'STAGED' : 'OPERATIONAL' } :
        key === 'publish' ? { setup: { observation: f.policy }, providers: { versionProviders: { product: 'ActualProduct' },
            domainAdapters: { product: 'Adapter' }, workflowProviders: { product: 'Workflow' } } } : get(key);
    global.NODICS.isModuleActive = code => code === 'product';
    global.NODICS.getModels = () => ({ productModel: { versioned: true, rawSchema: { versionedReadMode: 'CURRENT' } } });
    Object.assign(global.SERVICE, { ActualProduct: provider, DefaultProductPublicationGraphService: graph,
        DefaultModuleService: { isLocalModuleActive: code => code === 'product' },
        DefaultProductPublicationTargetService: target,
        DefaultProductLocalizationPolicyService: require(path.join(directory, 'src/service/defaultProductLocalizationPolicyService')),
        DefaultProductService: gate.service([root], groups), DefaultProductPublicationPointerService: gate.service([pointer], groups) });
    assert.equal((await f.service.observe(f.request, f.input())).ready, true);
    delete f.row.enterpriseCode;
    delete f.row.tenantCode;
    assert.equal((await f.service.observe(f.request, f.input())).ready, true);
    assert.equal(f.row.enterpriseCode, undefined);
    assert.equal(f.row.tenantCode, undefined);
    for (const tenantCode of ['foreign', null, '']) {
        f.row.tenantCode = tenantCode;
        await assert.rejects(f.service.observe(f.request, f.input()));
    }
    delete f.row.tenantCode;
    f.row.tenant = 'foreign';
    await assert.rejects(f.service.observe(f.request, f.input())); delete f.row.tenant;
    for (const field of ['enterpriseCode', 'tenant', 'code', 'versionId']) {
        const original = root[field]; root[field] = 'foreign';
        await assert.rejects(f.service.observe(f.request, f.input()), { code: 'ERR_PUB_SETUP_OBSERVATION' });
        root[field] = original;
    }
    for (const enterpriseCode of ['foreign', null, '']) {
        f.row.enterpriseCode = enterpriseCode;
        await assert.rejects(f.service.observe(f.request, f.input()));
    }
    delete f.row.enterpriseCode;
    f.state.server = 'online'; f.state.role = 'COMMERCE';
    assert.equal((await f.service.observe(f.request, f.input('TARGET'))).ready, true);
    pointer.version = 'changed'; assert.equal((await f.service.observe(f.request, f.input('TARGET'))).ready, false);
    assert(gate.reads.length >= 6); assert(gate.reads.every(read => read.query.tenant === f.request.tenant));
    f.state.server = 'staged'; f.state.role = 'COMMERCE_STAGED'; root.enterpriseCode = 'foreign';
    await assert.rejects(f.service.observe(f.request, f.input()));
    assert.deepEqual(f.authData.userGroups, []); assert.equal(f.authData.isSystem, undefined);
});

test('installation binds distinct plan and release hashes and permits canonical receipts without an import run', async t => {
    const f = fixture(t), input = f.input('INSTALLATION');
    delete f.installation.runId;
    const result = await f.service.observe(f.request, input);
    assert.equal(result.ready, true);
    assert.equal(result.checksum, input.checksum);
    assert.equal(result.releaseChecksum, f.release.checksum);
    assert.notEqual(result.checksum, result.releaseChecksum);
    assert.equal(result.installationRunId, undefined);
    assert.equal(f.installation.runId, undefined);
    for (const executionId of [undefined, '', 'invalid execution']) {
        f.installation.executionId = executionId;
        assert.equal((await f.service.observe(f.request, input)).ready, false);
    }
});

test('owner result cannot overwrite sealed plan or deployment response bindings', async t => {
    const f = fixture(t);
    f.service.source = async () => ({ ready: true, checksum: 'foreign', tenant: 'foreign',
        enterpriseCode: 'foreign', stageCode: 'foreign', revision: 999, server: 'foreign' });
    const result = await f.service.observe(f.request, f.input());
    assert.equal(result.checksum, f.input().checksum); assert.equal(result.tenant, f.plan.tenant);
    assert.equal(result.enterpriseCode, 'partnerEnterprise'); assert.equal(result.stageCode, f.input().stageCode);
    assert.equal(result.revision, f.plan.revision); assert.equal(result.server, f.state.server);
});

test('missing non-Product enterprise never delegates to a provider and final journal changes refuse', async t => {
    const f = fixture(t);
    global.SERVICE.PartnerProvider.getPublicationEnterprise = () => { throw new Error('must not delegate'); };
    delete f.row.enterpriseCode;
    await assert.rejects(f.service.observe(f.request, f.input()));
    f.row.enterpriseCode = 'partnerEnterprise'; let count = 0;
    f.state.mutate = kind => { if (kind === 'publication' && ++count === 2) f.row.enterpriseCode = undefined; };
    await assert.rejects(f.service.observe(f.request, f.input()));
});

test('absent predecessor from an unqualified target owner is never inferred as no predecessor', async t => {
    const f = fixture(t);
    f.state.server = 'online'; f.state.role = 'COMMERCE';
    delete f.receipt.previousOnlineVersion;
    assert.equal((await f.service.observe(f.request, f.input('TARGET'))).ready, false);
});

 test('plan compiler adopts BackOffice publication defaults and exact two-argument binding without migrating reviewed role pins', t => {
    const f=fixture(t), calls=[];
    delete f.profile.preparation;
    f.profile.dataPackages=[{code:f.release.releaseCode,kind:'CORE_CONTENT'}];
    SERVICE.DefaultBackofficeApplicationInitializationService={applicationTargetBinding(...args){
        calls.push(args);assert.deepEqual(args,['staged','publish']);
        return {connectionName:'canonicalStaged',targetAuthority:{server:'canonicalStaged',publication:'STAGED'}};
    }};
    const draft=f.service.describePlan('partner','tenantA','review-draft');
    assert.equal(draft.stages[0].descriptor.targetRuntimeRole,'STAGED');
    assert.equal(draft.stages[0].server,'canonicalStaged');assert.equal(calls.length,1);
    f.profile.dataPackages[0].targetRuntimeRole='REVIEWED_EXACT_PIN';
    assert.equal(f.service.describePlan('partner','tenantA','review-draft').stages[0].descriptor.targetRuntimeRole,'REVIEWED_EXACT_PIN');
    f.profile.target.runtimeRole='WCMS_STAGED';
    assert.throws(()=>f.service.describePlan('partner','tenantA','review-draft'));
    delete f.profile.target.runtimeRole;delete f.profile.target.publication;
    assert.throws(()=>f.service.describePlan('partner','tenantA','review-draft'));
 });

test('a reviewed relative selection requires the same concrete journal, source and Online receipt', async t => {
    const f = fixture(t), version = hash('captured version');
    const item = f.profile.preparation.steps[1].publicationPlan.items[0];
    item.sourceVersion = 'sample.' + hash('same terms');
    f.plan.stages[1].descriptor = f.service.stepIdentity(f.profile.preparation.steps[1]);
    f.plan.profileDigest = f.service.digest(f.profile);
    f.plan.stages[1].publications[0].targetVersion = version;
    f.row.sourceVersion = f.row.targetVersion = f.state.source = f.state.target = version;
    f.receipt.sourceVersion = f.receipt.targetVersion = version;
    SERVICE.PartnerProvider.isSetupSelection = selection => selection.sourceVersion === item.sourceVersion;
    f.writePlan();
    const source = await f.service.observe(f.request, f.input());
    assert.equal(source.ready, true);
    assert.equal(f.service.matchesResolvedSelection(item, source.items[0]), true);
    assert.equal(f.service.matchesResolvedSelection({ sourceVersion: version }, { ...source.items[0], selectionVersion: version }), false);
    assert.equal(f.service.matchesResolvedSelection(item, { ...source.items[0], targetVersion: hash('another') }), false);
    f.state.server = 'online'; f.state.role = 'COMMERCE';
    const getTarget = () => f.service.observe(f.request, f.input('TARGET'));
    const target = await getTarget();
    assert.equal(target.ready, true);
    assert.equal(target.items[0].sourceVersion, version);
    f.receipt.sourceVersion = item.sourceVersion;
    assert.equal((await getTarget()).ready, false);
    f.state.server = 'staged'; f.state.role = 'COMMERCE_STAGED';
    f.row.sourceVersion = item.sourceVersion;
    await assert.rejects(f.service.observe(f.request, f.input()));
});
