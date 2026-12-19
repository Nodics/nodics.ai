/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/BackofficeRegistryBatchSnapshot
 * @description Qualifies bounded batch snapshot work, partial-write recovery,
 * authority checks and interleaved registration through the actual registry owner.
 * @layer test
 * @owner backoffice
 * @override Layered registry implementations must retain these snapshot and admission contracts.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const definition = require('../src/service/registry/defaultBackofficeRegistryService');
const contracts = require('../src/service/contract/defaultBackofficeContractService');

function deferred() {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return { promise, resolve };
}

function fixture(hooks = {}) {
    const records = new Map();
    const snapshots = [];
    const audits = [];
    let scans = 0;
    let claimChecks = 0;
    const store = {
        isDistributed: () => hooks.distributed === true,
        get: async key => records.get(key),
        deleteIfExpiresAt: async (key, expiry) =>
            records.get(key)?.expiresAt === expiry && records.delete(key),
        set: async (key, value, ttl, validate) => {
            await hooks.beforeSet?.(key, value);
            if (validate) validate([...records].map(([key, value]) => ({ key, value })));
            records.set(key, value);
            await hooks.afterSet?.(key, value);
            return value;
        },
        values: async () => {
            scans++;
            await hooks.beforeScan?.();
            return [...records].map(([key, value]) => ({ key, value }));
        },
    };
    global.CONFIG = { get: key => key === 'backofficeRegistry' ? {
        leaseTtlMs: 30000, operationalStateTtlMs: 30000,
        maxModulesPerRegistration: 512, allowedSchemes: ['http', 'https'],
    } : undefined };
    global.CLASSES = { NodicsError: class extends Error {
        constructor(code, message) { super(message); this.code = code; }
    } };
    global.SERVICE = {
        DefaultBackofficeContractService: contracts,
        DefaultRuntimeRegistryResolverService: {
            refreshSnapshot: leases => {
                hooks.onSnapshot?.(leases);
                snapshots.push(leases.map(lease => ({ ...lease })));
            },
        },
        DefaultBackofficeAuditService: { record: async event => {
            await hooks.beforeAudit?.(event);
            audits.push(event);
            return true;
        } },
        DefaultFunctionalModuleCatalogueService: {
            buildLeaseFunctionalModuleIndex: batch => Object.fromEntries(
                batch.registrations.map(item => [item.moduleName, 'fixtureFunctional'])),
            reconcileRuntimeBatch: async batch => {
                await hooks.reconcileRuntime?.(batch);
                return [{ functionalModule: 'fixtureFunctional',
                    registrationState: 'REGISTERED', enabled: true, catalogueRevision: 1 }];
            },
            reconcileActiveRuntimeLeases: async (...args) => hooks.reconcileActive?.(...args),
        },
    };
    const registry = Object.assign({}, definition, { _store: store,
        _metrics: { registrations: 0, renewals: 0, rejected: 0, expirations: 0 } });
    registry.assertAuthorityClaimsAvailable = function (...args) {
        claimChecks++;
        return definition.assertAuthorityClaimsAvailable.apply(this, args);
    };
    function batch(instanceId, names) {
        return { instanceId, project: 'fixtureProject', environment: 'fixtureEnvironment',
            server: instanceId + 'Server', runtimeRole: { code: 'TEST', publication: 'OPERATIONAL' }, registrations: names.map(moduleName => ({
                moduleName, displayName: moduleName, canonicalIdentity: moduleName, instanceId,
                clientCallable: true, endpoint: 'http://127.0.0.1:4300',
            })) };
    }
    function auth(batchValue) {
        return { tokenType: 'service', runtimeInstanceId: batchValue.instanceId,
            modules: batchValue.registrations.map(item => item.moduleName), runtimeScope: {
                assignmentCode: 'fixtureAssignment', projectCode: batchValue.project,
                environmentCode: batchValue.environment, serverCode: batchValue.server,
                instanceCode: batchValue.instanceId,
            } };
    }
    function standalone(batchValue) {
        return registry.register({ body: batchValue.registrations[0], authData: auth(batchValue), _runtimeCoordinates: { runtimeRole: batchValue.runtimeRole } });
    }
    return { registry, records, snapshots, audits, batch, auth, standalone,
        get scans() { return scans; }, get claimChecks() { return claimChecks; } };
}

test('72-module registration and renewal each publish one consolidated snapshot', async () => {
    const f = fixture();
    const batch = f.batch('batch', Array.from({ length: 72 }, (_, i) => 'module' + i));
    let overrideCalls = 0;
    f.registry.register = function (request) {
        overrideCalls++;
        return definition.register.call(this, request);
    };
    for (let attempt = 1; attempt <= 2; attempt++) {
        const result = await f.registry.registerBatch(batch, f.auth(batch));
        assert.equal(result.data.registeredModules, 72);
        assert(result.data.operationalState.modules.every(item => item.enabled));
        assert.equal(f.scans, attempt);
        assert.equal(f.snapshots.length, attempt);
        assert.equal(f.snapshots.at(-1).length, 72);
        assert.equal(f.claimChecks, attempt * 72);
        assert.equal(overrideCalls, attempt * 72);
    }
    assert.equal(f.registry._metrics.registrations, 72);
    assert.equal(f.registry._metrics.renewals, 72);
    assert.deepEqual(f.audits.map(event => event.outcome), ['registered', 'renewed']);
});

test('registration timing attributes an outstanding catalogue call without retaining authority data', async () => {
    const entered = deferred(), resume = deferred();
    const f = fixture({ reconcileRuntime: async () => { entered.resolve(); await resume.promise; } });
    const batch = f.batch('timed', ['module']);
    const pending = f.registry.registerBatch(batch, f.auth(batch));
    await entered.promise;
    const timing = f.registry._metrics.registrationTiming;
    assert.equal(timing.batch.active, 1);
    assert.equal(timing.catalogue.active, 1);
    assert.equal(timing.leases.completed, 1);
    assert.equal(timing.snapshot, undefined);
    resume.resolve();
    await pending;
    assert.deepEqual(Object.keys(timing).sort(), ['activeCatalogue', 'audit', 'batch', 'catalogue', 'leases', 'snapshot']);
    for (const metric of Object.values(timing)) {
        assert.equal(metric.active, 0);
        assert.equal(metric.completed, 1);
        assert.equal(metric.rejected, 0);
        assert(Object.values(metric).every(value => Number.isSafeInteger(value) && value >= 0));
    }
    assert.equal(JSON.stringify(timing).includes(batch.instanceId), false);
});

test('registration timing preserves rejection identity and clears active counters', async () => {
    const failure = new Error('private owner failure');
    const f = fixture({ reconcileRuntime: async () => { throw failure; } });
    const batch = f.batch('failedTiming', ['module']);
    await assert.rejects(f.registry.registerBatch(batch, f.auth(batch)), error => error === failure);
    const timing = f.registry._metrics.registrationTiming;
    assert.equal(timing.batch.rejected, 1);
    assert.equal(timing.catalogue.rejected, 1);
    assert(Object.values(timing).every(metric => metric.active === 0));
    assert.equal(JSON.stringify(timing).includes(failure.message), false);
    assert.throws(() => f.registry.measureRegistrationPhase('catalogue', () => { throw failure; }),
        error => error === failure);
    assert.equal(timing.catalogue.active, 0);
    assert.equal(timing.catalogue.rejected, 2);
});

test('partial failure waits for late sibling writes before refreshing persisted leases', async () => {
    const late = deferred();
    const entered = deferred();
    const failure = new Error('isolated write failure');
    const f = fixture({ beforeSet: async key => {
        if (JSON.parse(key)[3] === 'failed') throw failure;
        if (JSON.parse(key)[3] === 'late') { entered.resolve(); await late.promise; }
    } });
    const batch = f.batch('partial', ['early', 'failed', 'late']);
    let settled = false;
    const result = f.registry.registerBatch(batch, f.auth(batch));
    const checked = assert.rejects(result, error => error === failure);
    result.then(() => { settled = true; }, () => { settled = true; });
    await entered.promise;
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(settled, false);
    assert.equal(f.snapshots.length, 0);
    late.resolve();
    await checked;
    assert.equal(f.scans, 1);
    assert.deepEqual(f.snapshots[0].map(item => item.moduleName).sort(), ['early', 'late']);
    assert.equal(f.audits.length, 0);
});

test('failed write acknowledgement still refreshes a lease that was persisted', async () => {
    const failure = new Error('isolated acknowledgement failure');
    const f = fixture({ afterSet: async () => { throw failure; } });
    const batch = f.batch('acknowledgement', ['persisted']);
    await assert.rejects(f.registry.registerBatch(batch, f.auth(batch)), error => error === failure);
    assert.equal(f.records.size, 1);
    assert.equal(f.snapshots[0][0].moduleName, 'persisted');
});

test('catalogue reconciliation failures retain one coherent lease snapshot', async () => {
    for (const hook of ['reconcileRuntime', 'reconcileActive']) {
        const failure = new Error('isolated reconciliation failure');
        const f = fixture({ [hook]: async () => { throw failure; } });
        const batch = f.batch('reconciliation', ['persisted']);
        await assert.rejects(f.registry.registerBatch(batch, f.auth(batch)), error => error === failure);
        assert.equal(f.scans, 1);
        assert.equal(f.snapshots.length, 1);
        assert.equal(f.snapshots[0][0].moduleName, 'persisted');
    }
});

test('recovery refresh failures preserve both errors and never report success', async () => {
    const writeFailure = new Error('isolated write failure');
    const refreshFailure = new Error('isolated snapshot failure');
    const f = fixture({ afterSet: async () => { throw writeFailure; },
        onSnapshot: () => { throw refreshFailure; } });
    const batch = f.batch('failure', ['persisted']);
    await assert.rejects(f.registry.registerBatch(batch, f.auth(batch)), error => {
        assert(error instanceof AggregateError);
        assert.deepEqual(error.errors, [writeFailure, refreshFailure]);
        return true;
    });
    assert.equal(f.snapshots.length, 0);
});

test('concurrent batches never suppress standalone registration refreshes', async () => {
    const late = deferred();
    const entered = deferred();
    const f = fixture({ beforeSet: async key => {
        if (JSON.parse(key)[3] === 'late' && JSON.parse(key)[4] === 'batchA') { entered.resolve(); await late.promise; }
    } });
    const a = f.batch('batchA', ['early', 'late']);
    const b = f.batch('batchB', ['other']);
    const single = f.batch('standalone', ['single']);
    const pendingA = f.registry.registerBatch(a, f.auth(a));
    await entered.promise;
    await f.registry.registerBatch(b, f.auth(b));
    assert.equal(f.snapshots.length, 1);
    await f.standalone(single);
    assert.equal(f.snapshots.length, 2);
    assert(f.snapshots.at(-1).some(item => item.moduleName === 'single'));
    late.resolve();
    await pendingA;
    assert.equal(f.snapshots.length, 3);
    assert.equal(f.scans, 3);
    assert.equal(f.snapshots.at(-1).length, 4);
});

test('a slow reconciliation cannot publish an older snapshot over a concurrent registration', async () => {
    const resume = deferred();
    const entered = deferred();
    let calls = 0;
    const f = fixture({ reconcileActive: async () => {
        if (++calls === 1) { entered.resolve(); await resume.promise; }
    } });
    const a = f.batch('batchA', ['early']);
    const b = f.batch('batchB', ['later']);
    const pendingA = f.registry.registerBatch(a, f.auth(a));
    await entered.promise;
    await f.registry.registerBatch(b, f.auth(b));
    resume.resolve();
    await pendingA;
    assert.equal(f.snapshots.length, 2);
    assert.deepEqual(f.snapshots.at(-1).map(item => item.moduleName).sort(), ['early', 'later']);
});

test('expiry reconciliation cannot erase a concurrent registration or its observers', async () => {
    const resume = deferred();
    const entered = deferred();
    const f = fixture({ reconcileActive: async () => {
        entered.resolve();
        await resume.promise;
    } });
    const availability = new Set();
    const discovery = new Set();
    global.SERVICE.DefaultBackofficeAvailabilityService = {
        scheduleObservation: lease => availability.add(lease.instanceId),
        reconcileActiveInstances: ids => {
            for (const id of availability) if (!ids.includes(id)) availability.delete(id);
            return 0;
        },
    };
    global.SERVICE.DefaultBackofficeDiscoveryService = {
        scheduleDiscovery: lease => discovery.add(lease.moduleName),
        reconcileActiveModules: names => {
            for (const name of discovery) if (!names.includes(name)) discovery.delete(name);
            return 0;
        },
    };
    const old = f.batch('expired', ['old']);
    await f.standalone(old);
    f.records.get(JSON.stringify(['fixtureProject', 'fixtureEnvironment', 'expiredServer', 'old', 'expired'])).expiresAt = Date.now() - 1;
    const sweep = f.registry.expireStale();
    await entered.promise;
    const fresh = f.batch('fresh', ['new']);
    await f.standalone(fresh);
    resume.resolve();
    assert.equal(await sweep, 1);
    assert.deepEqual(f.snapshots.at(-1).map(item => item.moduleName), ['new']);
    assert.deepEqual([...availability], ['fresh']);
    assert.deepEqual([...discovery], ['new']);
    assert.equal(f.records.has(JSON.stringify(['fixtureProject', 'fixtureEnvironment', 'freshServer', 'new', 'fresh'])), true);
});

test('catalogue failure cannot prevent expiry from publishing remaining owners', async () => {
    const failure = new Error('catalogue unavailable');
    const f = fixture({ reconcileActive: async () => { throw failure; } });
    await f.standalone(f.batch('expired', ['old']));
    await f.standalone(f.batch('active', ['current']));
    f.records.get(JSON.stringify(['fixtureProject', 'fixtureEnvironment', 'expiredServer', 'old', 'expired'])).expiresAt = Date.now() - 1;
    await assert.rejects(f.registry.expireStale(), error => error === failure);
    assert.equal(f.records.has(JSON.stringify(['fixtureProject', 'fixtureEnvironment', 'expiredServer', 'old', 'expired'])), false);
    assert.deepEqual(f.snapshots.at(-1).map(item => item.moduleName), ['current']);
});

test('every authority claim is still checked, including duplicate rejection', async () => {
    const f = fixture();
    const owner = f.batch('owner', ['claimed']);
    owner.registrations[0].authorityClaims = [{ kind: 'schema', moduleName: 'claimed',
        claimName: 'claimedItem', authorityContext: 'fixture.claimed' }];
    await f.standalone(owner);
    const challenger = f.batch('challenger', ['claimed', 'independent']);
    challenger.registrations[0].authorityClaims = owner.registrations[0].authorityClaims;
    await assert.rejects(f.registry.registerBatch(challenger, f.auth(challenger)),
        error => error.code === 'ERR_BOF_00000');
    assert.equal(f.claimChecks, 3);
    assert.equal(f.records.has(JSON.stringify(['fixtureProject', 'fixtureEnvironment', 'challengerServer', 'claimed', 'challenger'])), false);
    assert.equal(f.records.has(JSON.stringify(['fixtureProject', 'fixtureEnvironment', 'challengerServer', 'independent', 'challenger'])), true);
    assert.equal(f.snapshots.at(-1).length, 2);
    assert(f.audits.some(event => event.reasonCode === 'DUPLICATE_MODULE_OWNER'));
});

test('claim-bearing batches retain atomic admission checks and one snapshot refresh', async () => {
    const f = fixture();
    const batch = f.batch('claims', Array.from({ length: 72 }, (_, i) => 'module' + i));
    for (const item of batch.registrations) {
        item.authorityClaims = [{ kind: 'schema', moduleName: item.moduleName,
            claimName: item.moduleName + 'Item', authorityContext: 'fixture.' + item.moduleName }];
    }
    await f.registry.registerBatch(batch, f.auth(batch));
    assert.equal(f.claimChecks, 72);
    assert.equal(f.scans, 1);
    assert.equal(f.snapshots.length, 1);
});

test('a transient snapshot failure repairs coherence without acknowledging the failed batch', async () => {
    const failure = new Error('isolated transient snapshot failure');
    let attempts = 0;
    const f = fixture({ onSnapshot: () => { if (++attempts === 1) throw failure; } });
    const batch = f.batch('snapshot', ['persisted']);
    await assert.rejects(f.registry.registerBatch(batch, f.auth(batch)), error => error === failure);
    assert.equal(attempts, 2);
    assert.equal(f.scans, 2);
    assert.equal(f.snapshots.length, 1);
    assert.equal(f.snapshots[0][0].moduleName, 'persisted');
    assert.equal(f.audits.length, 0);
});

test('an audit failure after snapshot publication does not rescan or report success', async () => {
    const failure = new Error('isolated audit failure');
    const f = fixture();
    f.registry.audit = async () => { throw failure; };
    const batch = f.batch('audit', ['persisted']);
    await assert.rejects(f.registry.registerBatch(batch, f.auth(batch)), error => error === failure);
    assert.equal(f.scans, 1);
    assert.equal(f.snapshots.length, 1);
    assert.equal(f.snapshots[0][0].moduleName, 'persisted');
});

test('body-chosen private flags and invalid scope cannot defer snapshots or write leases', async () => {
    const f = fixture();
    const batch = f.batch('admission', ['module']);
    const auth = f.auth(batch);
    await assert.rejects(f.registry.register({ body: { ...batch.registrations[0],
        _batchRegistration: true }, authData: auth }), error => error.code === 'ERR_BOF_00000');
    await assert.rejects(f.registry.registerBatch({ ...batch, _batchRegistration: true }, auth),
        error => error.code === 'ERR_BOF_00000');
    await assert.rejects(f.registry.registerBatch(batch, { ...auth, modules: [] }),
        error => error.code === 'ERR_BOF_00000');
    assert.equal(f.records.size, 0);
    assert.equal(f.scans, 0);
    assert.equal(f.snapshots.length, 0);
    await f.standalone(batch);
    assert.equal(f.scans, 1);
    assert.equal(f.snapshots.length, 1);
});


test('actual Promotion operational report descriptor survives registration and rejects unknown roles', async () => {
    const f = fixture();
    global.SERVICE.DefaultBackofficeCapabilityDefinitionService = require('../../../../nodics.foundation/modules/nService/src/service/module/defaultBackofficeCapabilityDefinitionService');
    const capability = require('../../../../nodics.commerce/modules/baseCommerce/modules/promotion/src/service/defaultPromotionBackofficeCapabilityService').getCapability();
    const batch = f.batch('promotionRuntime', ['promotion']);
    batch.runtimeRole = { code: 'COMMERCE', publication: 'OPERATIONAL' };
    batch.registrations[0].backoffice = capability;
    await f.registry.registerBatch(batch, f.auth(batch));
    const retained = [...f.records.values()].find(item => item.moduleName === 'promotion');
    const report = retained.backoffice.navigation.find(item => item.id === 'coupon-acquisition-reporting');
    assert.deepEqual(report.backendWorkspace.ownerSelector, { runtimeRoleCode: 'COMMERCE', publicationRole: 'OPERATIONAL' });
    assert.deepEqual(retained.runtimeRole, batch.runtimeRole);
    const invalid = structuredClone(batch);
    invalid.registrations[0].backoffice.navigation.find(item => item.id === 'coupon-acquisition-reporting').backendWorkspace.ownerSelector.publicationRole = 'UNKNOWN';
    await assert.rejects(f.registry.registerBatch(invalid, f.auth(invalid)), /Invalid module registration batch/);
});


test('batch accepts only code/publication and rejects the retired roles field before writing', async () => {
    const f = fixture(), batch = f.batch('shape', ['module']);
    batch.runtimeRole.roles = ['TEST'];
    await assert.rejects(f.registry.registerBatch(batch, f.auth(batch)), /Invalid module registration batch/);
    assert.equal(f.records.size, 0);
    delete batch.runtimeRole.roles;
    await f.registry.registerBatch(batch, f.auth(batch));
    assert.deepEqual([...f.records.values()][0].runtimeRole, { code: 'TEST', publication: 'OPERATIONAL' });
});

// Exercise the complete batch owner, including later-layer register overrides and retry callbacks.
test('one lazy installed-source snapshot serves a whole batch and retries; later batches refresh it', async t => {
    const previous = { NODICS: global.NODICS, UTILS: global.UTILS };
    t.after(() => Object.assign(global, previous));
    let scans = 0, scope = 'functional';
    global.NODICS = { getRawModule: () => undefined };
    global.UTILS = { createInstalledSourceResolver: () => {
        scans++;
        const snapshotScope = scope;
        return name => ({ name, metaData: { nodics: { runtime: { ownership: snapshotScope } } } });
    }, resolveInstalledSourceDescriptor: () => { throw Error('Unexpected per-claim discovery'); } };
    const f = fixture(), names = Array.from({length: 24}, (_, i) => 'owner' + i);
    // Every candidate must inspect other logical servers, rather than skip same-server leases.
    for (let i = 0; i < 32; i++) f.records.set('peer' + i, {
        moduleName: 'peer' + i, projectCode: 'fixtureProject', environment: 'fixtureEnvironment',
        server: 'peerServer', runtimeRole: {publication: 'OPERATIONAL'}, clientCallable: true,
        authorityClaims: [], expiresAt: Date.now() + 60000,
    });
    const admission = f.registry.assertAuthorityClaimsAvailable;
    f.registry.assertAuthorityClaimsAvailable = function (...args) {
        admission.apply(this, args);
        return admission.apply(this, args); // same operation, fresh atomic-store callback
    };
    f.registry.register = function (request) { return definition.register.call(this, request); };
    const batch = f.batch('batch', names);
    await f.registry.registerBatch(batch, f.auth(batch));
    assert.equal(scans, 1);
    assert.equal(f.claimChecks, names.length * 2);
    await f.registry.registerBatch(batch, f.auth(batch));
    assert.equal(scans, 2, 'renewal must not retain the prior operation snapshot');
    const challenger = f.batch('challenger', names);
    await assert.rejects(f.registry.registerBatch(challenger, f.auth(challenger)), /Duplicate functional/);
    assert.equal(scans, 3, 'failed batch also shares one snapshot');
    scope = 'sourceOnly';
    await assert.rejects(f.registry.registerBatch(batch, f.auth(batch)), /Source-only/);
    assert.equal(scans, 4, 'changed installed metadata must be checked next operation');
    global.UTILS.createInstalledSourceResolver = () => { scans++; throw Error('Ambiguous installed source'); };
    await assert.rejects(f.registry.registerBatch(batch, f.auth(batch)), /Ambiguous installed source/);
    assert.equal(scans, 5, 'failed discovery must not trigger N rescans');
    assert.equal(f.records.size, 56, 'rejected operations cannot install challenger leases');
});

test('a ready singleton memory owner reconciles after one lease window without peer traffic', async t => {
    const previous = global.NODICS;
    t.after(() => { global.NODICS = previous; });
    let now = 100000;
    t.mock.method(Date, 'now', () => now);
    const scope = { projectCode: 'fixtureProject', environmentCode: 'fixtureEnvironment' };
    const owner = { ...scope, serverCode: 'platform', nodeCode: null, modules: ['backoffice'], remoteModules: [] };
    const peer = { ...scope, serverCode: 'peer', nodeCode: null, modules: ['backoffice'], remoteModules: ['backoffice'] };
    global.NODICS = {
        getEnvironmentName: () => scope.projectCode,
        getSelectedEnvironmentName: () => scope.environmentCode,
        getServerName: () => owner.serverCode,
        getNodeName: () => undefined,
    };
    const calls = [];
    const f = fixture({ reconcileActive: async (...args) => {
        calls.push(args);
        if (calls.length === 1) throw Error('catalogue unavailable');
    } });
    let ready;
    SERVICE.DefaultRuntimeLifecycleService = { registerContributor: (name, contributor) => { ready = contributor.ready; } };
    SERVICE.DefaultDeploymentModuleOwnershipService = { runtimeTopology: () => [owner, peer] };
    f.registry.startSweeper = () => {};
    await f.registry.init();
    await f.registry.expireStale(true);
    assert.equal(calls.length, 0);
    ready();
    now += 29999;
    await f.registry.expireStale(true);
    assert.equal(calls.length, 0);
    now += 1;
    await assert.rejects(f.registry.expireStale(true), /catalogue unavailable/);
    await f.registry.expireStale(true);
    await f.registry.expireStale(true);
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[1], [[], [scope.projectCode], {}, {
        completeSnapshot: false, completeScope: scope, snapshotAt: now, removedLeases: [],
    }]);
    assert.equal(f.registry.catalogueSnapshotPolicy(now - 1).completeScope, undefined);
    assert.deepEqual(f.registry.catalogueSnapshotPolicy(now).completeScope, scope);

    for (const topology of [[], [peer], [owner, { ...owner, nodeCode: 'another' }],
        [owner, { ...peer, remoteModules: undefined }]]) {
        const ambiguous = fixture();
        SERVICE.DefaultDeploymentModuleOwnershipService = { runtimeTopology: () => topology };
        ambiguous.registry.prepareSingletonMemory();
        assert.equal(ambiguous.registry.catalogueSnapshotPolicy(now + 30000).completeScope, undefined);
    }
    const shared = fixture({ distributed: true });
    SERVICE.DefaultDeploymentModuleOwnershipService = { runtimeTopology: () => [owner] };
    shared.registry.prepareSingletonMemory();
    assert.equal(shared.registry.catalogueSnapshotPolicy(now + 30000).completeSnapshot, true);
    assert.equal(shared.registry.catalogueSnapshotPolicy(now + 30000).completeScope, undefined);
});

test('authenticated System leases retain only contract evidence and reject a foreign assignment or secret', async () => {
    const f = fixture();
    const batch = f.batch('runtimeOne', ['system']);
    const row = batch.registrations[0];
    const receipt = { checkedAt: Date.now(), state: 'CURRENT', expected: 'a'.repeat(64), applied: 'a'.repeat(64) };
    const connection = { checkedAt: Date.now(), outcome: 'RESPONDED', instanceId: 'peer', moduleName: 'profile' };
    row.configurationObservation = receipt;
    row.peerObservations = [connection];
    await f.registry.registerBatch(batch, f.auth(batch));
    const stored = [...f.records.values()][0];
    assert.deepEqual(stored.configurationObservation, receipt);
    assert.deepEqual(stored.peerObservations, [connection]);
    assert.equal(f.registry.projectClientSafe(stored).configurationObservation, undefined);
    assert.equal(f.registry.projectClientSafe(stored).peerObservations, undefined);
    const foreign = f.auth(batch);
    foreign.runtimeScope.instanceCode = 'different';
    await assert.rejects(f.registry.registerBatch(batch, foreign));
    for (const change of [{ expected: 'b'.repeat(64) }, { value: 'private' }, { checkedAt: -1 }]) {
        row.configurationObservation = { ...receipt, ...change };
        await assert.rejects(f.registry.registerBatch(batch, f.auth(batch)));
    }
    row.configurationObservation = receipt;
    row.peerObservations = [{ ...connection, url: 'private' }];
    await assert.rejects(f.registry.registerBatch(batch, f.auth(batch)));
    row.peerObservations = [connection, connection];
    await assert.rejects(f.registry.registerBatch(batch, f.auth(batch)));
    row.peerObservations = [connection];
    row.moduleName = 'another';
    await assert.rejects(f.registry.registerBatch(batch, f.auth(batch)));
});

test('memory restart reconciles the missing peer and its return without changing catalogue decisions', async t => {
    const previous = global.NODICS;
    t.after(() => { global.NODICS = previous; });
    let now = 100000;
    t.mock.method(Date, 'now', () => now);
    const scope = { projectCode: 'fixtureProject', environmentCode: 'fixtureEnvironment' };
    const owner = { ...scope, serverCode: 'platform', nodeCode: null, modules: ['backoffice'], remoteModules: [] };
    global.NODICS = {
        getEnvironmentName: () => scope.projectCode,
        getSelectedEnvironmentName: () => scope.environmentCode,
        getServerName: () => owner.serverCode, getNodeName: () => undefined,
    };
    const rows = ['healthy', 'absent'].map((name, index) => ({
        code: name, projectCode: scope.projectCode, functionalModule: name, technicalModules: [name],
        runtimeState: 'OFFLINE', observedServers: [], enabled: true, catalogueRevision: index + 4,
    }));
    const catalogue = Object.assign({}, require('../src/service/registry/defaultFunctionalModuleCatalogueService'), {
        getTenant: () => 'default', getPersistenceAuthData: () => ({}), getAllRecords: async () => rows,
        updateRecord: async ({ query, model }) => {
            const row = rows.find(item => item.code === query.code);
            assert.equal(query.catalogueRevision, row.catalogueRevision);
            Object.assign(row, model);
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
        },
    });
    const start = async () => {
        const f = fixture({ reconcileActive: (...args) => catalogue.reconcileActiveRuntimeLeases(...args) });
        SERVICE.DefaultFunctionalModuleCatalogueService.buildLeaseFunctionalModuleIndex = batch =>
            ({ [batch.instanceId]: batch.instanceId });
        let ready;
        SERVICE.DefaultRuntimeLifecycleService = { registerContributor: (_, contributor) => { ready = contributor.ready; } };
        SERVICE.DefaultDeploymentModuleOwnershipService = { runtimeTopology: () => [owner, ...rows.map(row => ({
            ...scope, serverCode: row.code + 'Server', nodeCode: null, modules: [row.code], remoteModules: [],
        }))] };
        f.registry.startSweeper = () => {};
        await f.registry.init();
        ready();
        return f;
    };
    const register = async (f, name) => {
        const batch = f.batch(name, [name]);
        await f.registry.registerBatch(batch, f.auth(batch));
    };
    const before = await start();
    await register(before, 'healthy');
    await register(before, 'absent');
    const original = rows.map(row => [...row.observedServers]);
    assert.deepEqual(original, [['fixtureEnvironment:healthyServer:default'], ['fixtureEnvironment:absentServer:default']]);
    const after = await start();
    now += 29999;
    await register(after, 'healthy');
    assert.deepEqual(rows.map(row => row.observedServers), original);
    now++;
    await after.registry.expireStale(true);
    assert.deepEqual(rows.map(row => row.observedServers), [original[0], []]);
    assert.equal(rows[1].runtimeState, 'OFFLINE');
    assert.deepEqual(rows.map(row => row.catalogueRevision), [4, 5]);
    await register(after, 'absent');
    assert.deepEqual(rows.map(row => row.observedServers), original);
    assert.deepEqual(rows.map(row => [row.catalogueRevision, row.enabled, row.runtimeState]),
        [[4, true, 'ACTIVE'], [5, true, 'ACTIVE']]);
});
