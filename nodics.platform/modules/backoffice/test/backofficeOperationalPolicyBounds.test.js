/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/backofficeOperationalPolicyBounds
 * @description Exercises effective bounds where health, discovery, administration and employee policy
 *   consume them.
 * @layer test
 * @owner backoffice
 * @nodics-capability-behavior @nodics-area system
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
const assert = require('node:assert/strict');
const { test, afterEach } = require('node:test');
const owner = require('../config/properties');
const availability = require('../src/service/availability/defaultBackofficeAvailabilityService');
const discovery = require('../src/service/discovery/defaultBackofficeDiscoveryService');
const administration = require('../src/service/security/defaultBackofficeAdministrativeSecurityService');
const axis = require('../src/service/policy/defaultAxisExperiencePolicyService');
const readiness = require('../src/service/operations/defaultBackofficeOperationalReadinessService');
const previous = { CONFIG: global.CONFIG, CLASSES: global.CLASSES, SERVICE: global.SERVICE };
afterEach(() => {
    for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete global[key];
        else global[key] = value;
    }
});
const policy = () => {
    const config = structuredClone(owner);
    global.CONFIG = { get: key => config[key] };
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    global.SERVICE = {};
    return config;
};
const receiver = { instanceId: 'node', moduleName: 'cms', clientCallable: true, endpoint: 'https://host/nodics/cms',
    backoffice: { discovery: { contractVersion: 1 } } };
test('invalid observer bounds stop work and held observations remain unknown', async () => {
    const config = policy(), registry = config.backofficeRegistry;
    const observer = Object.create(availability);
    observer._observations = new Map([['node', { state: 'UP', observedAt: new Date().toISOString() }]]);
    for (const timeout of [undefined, null, -1, NaN, 'bad']) {
        registry.availability.timeoutMs = timeout;
        assert.equal(await observer.scheduleObservation(receiver), false);
        assert.equal(observer.getInstanceAvailability('node').state, 'UNKNOWN');
    }
    registry.availability = { ...owner.backofficeRegistry.availability, maxQueuedObservations: 0 };
    assert.equal(await observer.scheduleObservation(receiver), false);
    assert.ok(readiness.validateConfiguration().failures.includes('AVAILABILITY_PRESSURE_LIMIT_INVALID'));
    registry.availability.enabled = false;
    assert.equal(await observer.scheduleObservation(receiver), false);
    registry.availability = { ...owner.backofficeRegistry.availability, events: {} };
    assert.equal(await observer.publishTransition(receiver, null, { state: 'UP' }), false);
});
test('an unselected discovery reads no credential; explicit zero budgets admit an empty document only', async () => {
    const registry = policy().backofficeRegistry;
    for (const settings of [undefined, {}, { ...registry.discovery, enabled: false }, { ...registry.discovery, maxResponseBytes: NaN }]) {
        registry.discovery = settings;
        assert.equal(await discovery.scheduleDiscovery(receiver), false);
        await assert.rejects(discovery.fetchContract(receiver), /policy is unavailable/);
    }
    registry.discovery = { ...owner.backofficeRegistry.discovery, maxPaths: 0, maxOperations: 0 };
    assert.deepEqual(discovery.normalizeOpenApi(receiver, { openapi: '3.0.3', paths: {} }).operations, []);
    const document = { openapi: '3.0.3', paths: { '/a': { get: { 'x-nodics': { moduleName: 'cms' } } } } };
    assert.throws(() => discovery.normalizeOpenApi(receiver, document), /path limit/);
    registry.discovery.maxPaths = 1;
    assert.throws(() => discovery.normalizeOpenApi(receiver, document), /operation limit/);
});
test('human administration cannot be weakened; invalid or zero refresh allowance has no execution', () => {
    const settings = policy().backofficeRegistry.administration;
    const service = Object.assign(Object.create(administration), { _counters: new Map(), _results: new Map(), _inflight: new Map() });
    settings.rejectServiceTokens = settings.requirePrincipal = false;
    const user = { tenant: 't', authData: { tokenType: 'access', tenant: 't', principalId: 'human' } };
    for (const extra of [{ serviceId: 'automation' }, { runtimeScope: { assignmentCode: 'system' } }, { principalId: '' }]) {
        assert.throws(() => service.validate({ ...user, authData: { ...user.authData, ...extra } }));
    }
    let calls = 0;
    settings.maxIdempotencyEntries = -1;
    assert.throws(() => service.executeRefresh(user, 'cms', () => ++calls), /policy is invalid/);
    settings.maxIdempotencyEntries = 0;
    settings.refreshMaxPerWindow = 0;
    assert.throws(() => service.executeRefresh(user, 'cms', () => ++calls), /rate limit/);
    assert.equal(calls, 0);
});
test('Axis uses the effective owner defaults and bounds including a deliberately zero navigation limit', () => {
    const settings = policy().backofficeAxisPolicy;
    settings.minimumRecentNavigationLimit = 0;
    settings.recentNavigationLimit = 0;
    settings.screenLockEnabled = false;
    const result = axis.getDefaultPolicy();
    assert.equal(result.recentNavigationLimit, 0);
    assert.equal(result.screenLockEnabled, false);
    delete settings.minimumIdleTimeoutSeconds;
    assert.throws(() => axis.getDefaultPolicy(), /screen-lock bounds/);
    delete settings.code;
    assert.throws(() => axis.getCode(), /code is invalid/);
});
test('readiness requires an actual store result and uses only validated owner thresholds', () => {
    const registry = policy().backofficeRegistry;
    assert.equal(readiness.assess({}).state, 'NOT_READY');
    const partial = readiness.assess({ store: { available: true, metrics: {} } });
    assert.ok(partial.alerts.includes('AVAILABILITY_OBSERVER_UNAVAILABLE'));
    assert.ok(partial.alerts.includes('DISCOVERY_OBSERVER_UNAVAILABLE'));
    registry.availability.enabled = registry.discovery.enabled = false;
    const disabled = readiness.assess({ store: { available: true, metrics: {} } });
    assert.equal(disabled.state, 'READY');
    registry.operations.thresholds.storeErrors = NaN;
    assert.equal(readiness.assess({ store: { available: true, metrics: {} } }).state, 'NOT_READY');
});

test('repair capability caching follows its effective window and uses fresh owner evidence without one', () => {
    const config = policy().backofficeRegistry.operations.repair;
    const service = Object.assign(Object.create(readiness), { _repairProviderCapabilityCache: {} });
    const repair = { ownerModule: 'import', operation: 'inspect' };
    let reads = 0;
    const provider = { repairCapability: () => ({ available: ++reads === 1 }) };
    assert.equal(service.repairProviderCapability(provider, repair).available, true);
    assert.equal(service.repairProviderCapability(provider, repair).available, true);
    delete config.providerCapabilityTtlMs;
    assert.equal(service.repairProviderCapability(provider, repair).available, false);
    assert.equal(service.repairProviderCapability(provider, repair).available, false);
    assert.equal(reads, 3);
    assert.equal(Object.keys(service._repairProviderCapabilityCache).length, 0);
});
