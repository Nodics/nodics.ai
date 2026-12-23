/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/test/mediaEvidencePreviewContract
 * @description Proves bounded service-authorized public media previews without weakening customer-original ownership.
 * @layer test
 * @owner media
 * @override Public preview MIME policy may be narrowed while retaining internal service, access and owner checks.
 */
const assert = require('node:assert/strict');
const service = require('../src/service/storage/defaultCustomerMediaService');
class NodicsError extends Error { constructor(code, message) { super(message); this.code = code; } }
global.CLASSES = { NodicsError };
let item, reads = 0;
const policy = { maximumBytes: 1024, publicPreviewMimeTypes: ['image/png', 'image/svg+xml'] };
global.CONFIG = { get: (name, tenant) => name === 'media' && tenant === 'test' ? { evidenceRead: policy } : undefined };
global.SERVICE = {
    DefaultServiceTokenService: require('../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService'),
    DefaultSecuredRequestPipelineService: require('../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService'),
    DefaultMediaReferenceLookupService: { loadReference: async () => item },
    DefaultMediaStorageProviderRegistryService: { read: async request => {
        assert.equal(request.maximumBytes, 1024); reads++; return Buffer.from('image');
    } }
};
const context = { ...service, owner: async request => {
    if (request.authData.principalType !== 'customer') throw new NodicsError('ERR_MED_00007', 'Customer required');
    return request.authData.code;
} };
const internal = { tenant: 'test', code: 'sample', internalEvidenceRead: true, authData: {
    tenant: 'test', entCode: 'enterprise', tokenType: 'service', principalType: 'service', serviceId: 'runtime',
    runtimeInstanceId: 'one', runtimeScope: { instanceCode: 'one', projectCode: 'project', environmentCode: 'env',
        serverCode: 'server', assignmentCode: 'approved' }, modules: ['media'], permissions: ['media.evidence.read'] } };
const customer = { code: 'original', tenant: 'test', authData: { tenant: 'test', entCode: 'enterprise',
    tokenType: 'access', principalType: 'customer', code: 'alice', userGroups: ['customerUserGroup'] } };
(async () => {
    item = { code: 'sample', ownerType: 'APPLICATION', access: 'PUBLIC', mimeType: 'image/svg+xml', storageKey: 'private/provider/key' };
    const sample = await context.read(internal);
    assert.equal(sample.previewType, 'PUBLIC_MEDIA'); assert.equal(sample.contentBase64, 'aW1hZ2U=');
    assert.equal(sample.storageKey, undefined); assert.equal(reads, 1);
    for (const change of [{ tokenType: undefined }, { tenant: 'foreign' }, { modules: [] }, { runtimeScope: null }])
        await assert.rejects(context.read({ ...internal, authData: { ...internal.authData, ...change } }), { code: 'ERR_AUTH_00003' });
    await assert.rejects(context.read({ ...internal, authData: { ...internal.authData, permissions: [] } }), { code: 'ERR_MED_00008' });
    item.enterpriseCode = 'foreign';
    await assert.rejects(context.read(internal), { code: 'ERR_MED_00008' });
    item.enterpriseCode = 'enterprise';
    await assert.rejects(() => context.read(customer), { code: 'ERR_MED_00008' });
    await assert.rejects(() => context.read({ ...internal, internalEvidenceRead: false }));
    item = { ...item, access: 'PRIVATE' };
    await assert.rejects(() => context.read(internal), { code: 'ERR_MED_00008' });
    item = { ...item, access: 'PUBLIC', mimeType: 'text/html' };
    await assert.rejects(() => context.read(internal), { code: 'ERR_MED_00008' });
    assert.equal(reads, 1, 'rejected previews must never read storage');
    item = { code: 'original', ownerType: 'CUSTOMER', ownerReference: 'alice', access: 'PRIVATE', mimeType: 'image/png' };
    await assert.rejects(context.read(customer), { code: 'ERR_MED_00008' });
    item.enterpriseCode = 'other';
    await assert.rejects(context.read(customer), { code: 'ERR_MED_00008' });
    item.enterpriseCode = 'enterprise';
    assert.equal((await context.read(customer)).previewType, 'CUSTOMER_ORIGINAL');
    await assert.rejects(() => context.read({ ...customer, authData: { ...customer.authData, code: 'bob' } }), { code: 'ERR_MED_00008' });
    assert.equal((await context.read({ ...internal, code: 'original' })).previewType, 'CUSTOMER_ORIGINAL');
    const actor = { ...customer, authData: { ...customer.authData, principalType: 'human',
        userGroups: ['employeeUserGroup'], permissions: ['media.customer.read'] } };
    assert.equal((await context.read(actor)).previewType, 'CUSTOMER_ORIGINAL');
    actor.authData.permissions = [];
    await assert.rejects(context.read(actor));
    item = { code: 'sample', ownerType: 'APPLICATION', access: 'PUBLIC', mimeType: 'image/svg+xml' };
    assert.equal((await context.read({ ...customer, code: 'sample' })).previewType, 'PUBLIC_MEDIA');
    console.log('Media evidence preview contract validated');
})().catch(error => { console.error(error); process.exitCode = 1; });
