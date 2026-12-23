/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.wcms/media/test/mediaStorageProviderSummaryContract
 * @description Validates safe provider summary metadata for Media Management operations.
 * @layer test
 * @owner media
 * @override Provider/customer modules may publish richer safe health details without exposing secrets or raw paths.
 */

const assert = require('assert');

const properties = require('../config/properties');
const facade = require('../src/facade/storage/defaultMediaStorageFacade');
const registry = require('../src/service/storage/defaultMediaStorageProviderRegistryService');
const policyService = require('../src/service/storage/defaultMediaStoragePolicyService');
const localProvider = require('../src/service/storage/provider/defaultLocalMediaStorageProviderService');

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

global.CONFIG = {
    media: clone(properties.media),
    get: function (key) {
        if (key === 'media') {
            return this.media;
        }
        return undefined;
    }
};
global.SERVICE = {
    DefaultMediaStoragePolicyService: policyService,
    DefaultMediaStorageProviderRegistryService: registry,
    DefaultLocalMediaStorageProviderService: localProvider
};

(async function () {
    const response = await facade.summarizeStorageProviders({});
    assert.strictEqual(response.code, 'SUC_MED_00018');
    assert.strictEqual(response.data.activeProviderCode, 'local');
    assert.strictEqual(response.data.keyStrategyName, 'tenantEnterpriseSchemaDateMedia');
    assert.strictEqual(response.data.delivery.enabled, true);
    assert.strictEqual(response.data.delivery.publicAccessEnabled, true);

    const local = response.data.providers.find(provider => provider.providerCode === 'local');
    assert(local, 'local provider summary must be present');
    assert.strictEqual(local.providerType, 'LOCAL_FILESYSTEM');
    assert.strictEqual(local.enabled, true);
    assert.strictEqual(local.active, true);
    assert.strictEqual(local.health.status, 'AVAILABLE');
    assert.strictEqual(local.health.pathExposed, false);
    assert.strictEqual(local.rawPathsHidden, true);
    assert.strictEqual(local.secretsHidden, true);

    const serialized = JSON.stringify(response.data);
    assert(!serialized.includes('temp/media') && !serialized.includes('runtimeData/media'), 'provider summary must not expose fallback path');
    assert(!serialized.includes('/mnt/nodics-media'), 'provider summary must not expose NAS path');
    assert(!serialized.includes('bucket'), 'provider summary must not expose bucket fields');
    assert(!serialized.includes('baseUrl'), 'provider summary must not expose provider URL config');

    const custom = { enabled: true, service: 'PartnerHealth', basePath: '/private/test' };
    global.SERVICE.PartnerHealth = { summarizeHealth: request => {
        assert.equal(request.tenant, 'dedicated');
        return { status: 'DEGRADED', providerType: 'private-endpoint', rootMode: 'private-root',
            message: 'private-adapter-reason', details: { endpoint: 'private-endpoint' } };
    } };
    let probes = 0;
    global.SERVICE.DisabledProbe = { summarizeHealth: () => { probes++; return { status: 'AVAILABLE' }; } };
    assert.equal(registry.projectProviderSummary('offline', { enabled: false, service: 'DisabledProbe' }, false, 'dedicated').health.status, 'DISABLED');
    assert.equal(probes, 0, 'disabled providers cannot receive a health probe');
    const health = registry.projectProviderSummary('partner', custom, true, 'dedicated').health;
    assert.deepStrictEqual(health, { status: 'DEGRADED', message: 'Provider reports degraded health.', pathExposed: false });
    global.SERVICE.PartnerHealth.summarizeHealth = () => { throw new Error('private-adapter-reason'); };
    assert.equal(registry.projectProviderSummary('partner', custom, true, 'dedicated').health.status, 'UNKNOWN');
    global.CONFIG.media.storage.keyStrategies = { default: 'partnerPlacement' };
    assert.equal(registry.summarizeProviders({ tenant: 'dedicated' }).keyStrategyName, 'partnerPlacement');

    const scoped = Object.create(registry);
    let writes = 0;
    const source = {}, destination = { store: () => ++writes };
    let active = destination;
    scoped.resolveProvider = ({ providerCode }) => ({ code: providerCode, policy: {},
        service: providerCode === 'source' ? source : active });
    const transfer = { tenant: 'dedicated', sourceProviderCode: 'source', targetProviderCode: 'destination',
        sourceStorageKey: 'image', maximumBytes: 10, buffer: Buffer.from('image') };
    scoped.read = async () => Buffer.from('image');
    await scoped.transfer(transfer);
    scoped.read = async () => { active = { ...destination }; return Buffer.from('image'); };
    global.CLASSES = { NodicsError: class extends Error {} };
    await assert.rejects(scoped.transfer(transfer), /ERR_MED_00012/);
    assert.equal(writes, 1);
    console.log('media storage provider summary contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
