/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.wcms/media/test/mediaReferenceLookupContract
 * @description Validates secured media media item and media set reference lookup boundaries.
 * @layer test
 * @owner media
 * @override Later lookup projections may add safe fields but must not expose storage authority to caller modules.
 */

const assert = require('assert');
const properties = require('../config/properties');
const service = require('../src/service/reference/defaultMediaReferenceLookupService');

class NodicsError extends Error { constructor(code, message) { super(message || code); this.code = code; } }

const mediaItems = [
    { code: 'phone-primary-file', folderCode: 'productAssets', formatCode: 'original', providerCode: 'local', storageKey: 'private/key', url: '/do-not-project-as-authority', access: 'PUBLIC', mimeType: 'image/png', extension: 'png', status: 'READY' },
    { code: 'draft-upload', folderCode: 'productAssets', formatCode: 'original', providerCode: 'local', storageKey: 'private/draft', access: 'PRIVATE', status: 'UPLOADED' }
];
const mediaSets = [
    { code: 'phone-primary-set', mediaType: 'IMAGE', businessPurpose: 'product-gallery', status: 'ACTIVE' },
    { code: 'retired-set', mediaType: 'IMAGE', businessPurpose: 'product-gallery', status: 'RETIRED' }
];

const matches = (item, query) => Object.keys(query || {}).every(key => {
    let expected = query[key];
    if (expected && expected.$in) return expected.$in.includes(item[key]);
    return item[key] === expected;
});

global.CLASSES = { NodicsError };
global.CONFIG = { get: key => properties[key] };
global.SERVICE = {
    DefaultMediaService: { get: async request => ({ result: mediaItems.filter(item => matches(item, request.query)) }) },
    DefaultMediaSetService: { get: async request => ({ result: mediaSets.filter(item => matches(item, request.query)) }) }
};

(async () => {
    let media = await service.validateInternal({ tenant: 't1', authData: { tokenType: 'access' }, body: { referenceType: 'MEDIA', referenceCode: 'phone-primary-file' } });
    assert.strictEqual(media.referenceType, 'MEDIA');
    assert.strictEqual(media.code, 'phone-primary-file');
    assert.strictEqual(media.storageKey, undefined, 'lookup must not expose provider storage keys');
    assert.strictEqual(media.url, undefined, 'lookup must not expose delivery URLs as Product authority');

    let set = await service.validateInternal({ tenant: 't1', authData: {}, body: { referenceType: 'MEDIA_SET', referenceCode: 'phone-primary-set' } });
    assert.strictEqual(set.referenceType, 'MEDIA_SET');
    assert.strictEqual(set.businessPurpose, 'product-gallery');

    await assert.rejects(service.validateInternal({ tenant: 't1', authData: {}, body: { referenceType: 'MEDIA', referenceCode: 'draft-upload' } }), error => error.code === 'ERR_MED_00008');
    await assert.rejects(service.validateInternal({ tenant: 't1', authData: {}, body: { referenceType: 'MEDIA_SET', referenceCode: 'retired-set' } }), error => error.code === 'ERR_MED_00008');
    await assert.rejects(service.validate({ tenant: 't1', authData: { tokenType: 'access' }, body: { referenceType: 'MEDIA', referenceCode: 'phone-primary-file' } }), error => error.code === 'ERR_MED_00007');

    let remote = await service.validate({ tenant: 't1', authData: { tokenType: 'service', tenant: 't1', serviceId: 'apiAdmin' }, body: { referenceType: 'MEDIA_SET', referenceCode: 'phone-primary-set' } });
    assert.strictEqual(remote.code, 'SUC_MED_00003');
    assert.strictEqual(remote.data.code, 'phone-primary-set');
    assert.deepEqual(require('../src/router/routers').media.referenceLookup.validate.authTokenTypes, ['service']);
    const remoteInput = { tenant: 't1', body: { referenceType: 'MEDIA_SET', referenceCode: 'phone-primary-set' } };
    const originalSet = SERVICE.DefaultMediaSetService.get;
    let remoteReads = 0;
    SERVICE.DefaultMediaSetService.get = async r => { remoteReads++; return originalSet(r); };
    const oldPolicy = CONFIG.get;
    CONFIG.get = (k, t) => k === 'media' ? { ...properties.media, referenceLookup: {
        ...properties.media.referenceLookup, requireServiceToken: false } } : oldPolicy(k, t);
    for (const authData of [{ tokenType: 'access', serviceId: 'apiAdmin', tenant: 't1' },
        { tokenType: 'service', serviceId: 'apiAdmin', tenant: 'other' },
        { tokenType: 'service', tenant: 't1' }, { tokenType: 'service', serviceId: 'apiAdmin' }]) {
        await assert.rejects(service.validate({ ...remoteInput, authData }), { code: 'ERR_MED_00007' });
    }
    assert.equal(remoteReads, 0);
    const signed = { tokenType: 'service', serviceId: 'apiAdmin', tenant: 't1', modules: ['externalCaller'] };
    SERVICE.DefaultMediaSetService.get = async r => {
        assert.deepEqual(r.authData, signed); signed.tenant = 'other'; return originalSet(r);
    };
    await assert.rejects(service.validate({ ...remoteInput, authData: signed }), { code: 'ERR_MED_00007' });
    SERVICE.DefaultMediaSetService.get = originalSet;
    CONFIG.get = oldPolicy;
    const retry = require('../../../../nodics.foundation/modules/nData/nImport/import/src/service/process/init/defaultImportRetryPolicyService');
    const cms = require('../../cms/src/service/validation/defaultCmsContractValidationService');
    SERVICE.DefaultMediaReferenceLookupService = service;
    const originalGet = SERVICE.DefaultMediaService.get;
    const query = { code: 'later-asset', status: { $in: properties.media.referenceLookup.activeMediaStatuses } };
    const empty = { code: 'SUC_FIND_00000', query, count: 0, result: [] };
    SERVICE.DefaultMediaService.get = async () => structuredClone(empty);
    await assert.rejects(cms.validateNMediaReference({ tenant: 't1', authData: {} }, 'MEDIA', 'later-asset'),
        error => error.code === 'ERR_MED_00008' && retry.canRetry(error));
    for (const response of [
        { result: [] }, { ...empty, code: 'ERR_FIND_00000' }, { ...empty, responseCode: 403 },
        { ...empty, query: { code: 'foreign' } }, { ...empty, count: 1 },
        { ...empty, total: 1 }, { ...empty, success: false }, { ...empty, acknowledged: false },
        { ...empty, error: true }, { ...empty, errors: [{ code: 'ERR_AUTH_00003' }] },
        { ...empty, count: 2, result: [{ code: 'later-asset', status: 'READY' }, { code: 'later-asset', status: 'READY' }] },
    ]) {
        SERVICE.DefaultMediaService.get = async () => structuredClone(response);
        await assert.rejects(cms.validateNMediaReference({ tenant: 't1', authData: {} }, 'MEDIA', 'later-asset'),
            error => error.code === 'ERR_MED_00008' && !retry.canRetry(error));
    }
    const human = { tenant: 't1', tokenType: 'access', employeeCode: 'editor' };
    SERVICE.DefaultMediaService.get = async input => {
        assert.equal(input.tenant, 't1');
        assert.deepEqual(input.authData, human);
        return { code: 'SUC_FIND_00000', query, count: 1, result: [{ code: 'later-asset', status: 'READY' }] };
    };
    assert.equal(await cms.validateNMediaReference({ tenant: 't1', authData: human }, 'MEDIA', 'later-asset'), true);
    SERVICE.DefaultMediaService.get = originalGet;
    const purpose = { tenant: 't1', mediaCode: 'purpose-file' };
    for (const retentionUntil of [false, '', 'invalid', 0]) {
        SERVICE.DefaultMediaService.get = async () => ({ result: [{ code: purpose.mediaCode, status: 'READY', retentionUntil }] });
        await assert.rejects(service.validatePurposeBound(purpose), { code: 'ERR_MED_00008' });
    }
    for (const retentionUntil of [undefined, null, new Date(Date.now() + 60000)]) {
        SERVICE.DefaultMediaService.get = async () => ({ result: [{ code: purpose.mediaCode, status: 'READY', retentionUntil }] });
        assert.equal((await service.validatePurposeBound(purpose)).code, purpose.mediaCode);
    }
    SERVICE.DefaultMediaService.get = originalGet;
    console.log('media reference lookup contract validated');
})().catch(error => { console.error(error); process.exit(1); });

require('node:test')('shared storage cannot return a different Enterprise or a substituted owner reference', async () => {
    const lookup = { ...service, loadReference: async () => ({code: 'photo', enterpriseCode: 'shop', ownerReference: 'person'}) };
    const scope = {tenant: 't1', authData: {tenant: 't1', entCode: 'shop'}, body: {referenceType: 'MEDIA', referenceCode: 'photo'}};
    assert.equal((await lookup.validateInternal(scope)).code, 'photo');
    await assert.rejects(lookup.validateInternal({...scope, tenant: 't2'}));
    await assert.rejects(lookup.validateInternal({...scope, authData: {...scope.authData, entCode: 'other'}}));
    await assert.rejects(lookup.validateInternal({...scope, body: {...scope.body, ownerReference: 'another'}}));
});
