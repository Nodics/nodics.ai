/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/test/CmsPublicationMediaRetention
 * @description Checks retained media evidence during CMS publication target selection and manifest
 *   preparation.
 * @layer test
 * @owner cms
 * @override Extend the cms test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
const service = require('../src/service/publication/defaultCmsPublicationTargetService');

class NodicsError extends Error { constructor(code, message) { super(message || code); this.code = code; } }

(async function () {
    let collectorRequest;
    const manifests = require('../src/service/publication/defaultCmsPublicationManifestOrchestrationService');
    global.CLASSES = { NodicsError };
    global.CONFIG = { get: key => key === 'cms' ? { publication: { runtimeRole: 'ONLINE',
        mediaGarbageCollection: { maximumProtectedManifests: 10 } } } : key === 'publishEnabled' ? false : undefined };
    global.SERVICE = {
        DefaultCmsPublicationManifestOrchestrationService: { ...manifests,
            getRetentionPointers: async () => [
                { active: true, manifestCode: 'release-2', previousManifestCode: 'release-1' },
                { active: false, manifestCode: 'withdrawn', previousManifestCode: 'release-0' }
            ],
            getManifest: async code => ({ code: code, snapshot: { page: { code: 'home', components: [{ mediaCode: 'snapshot-only' }] } }, mediaAssets: {
                'release-2': [{ code: 'hero-2' }], 'release-1': [{ code: 'hero-1' }],
                withdrawn: [{ code: 'withdrawn-asset' }], 'release-0': [{ code: 'shared' }, { code: 'hero-0' }]
            }[code] })
        },
        DefaultMediaPublicationTransferService: { collectGarbage: async request => {
            collectorRequest = request; return { deleted: 1 };
        } }
    };
    let result = await service.collectMediaGarbage({ tenant: 'default', authData: { code: 'service' },
        cmsPublicationTarget: { dryRun: false, now: '2026-06-01T00:00:00.000Z' } });
    assert.deepStrictEqual(result, { deleted: 1 });
    assert.strictEqual(collectorRequest.dryRun, false);
    assert.strictEqual(collectorRequest.now, '2026-06-01T00:00:00.000Z');
    assert.deepStrictEqual(collectorRequest.protectedMediaCodes.sort(),
        ['hero-0', 'hero-1', 'hero-2', 'shared', 'snapshot-only', 'withdrawn-asset']);

    global.SERVICE.DefaultCmsPublicationManifestOrchestrationService.getManifest = async code => code === 'release-1' ? undefined : { code: code };
    await assert.rejects(service.collectMediaGarbage({ cmsPublicationTarget: {} }),
        error => error.code === 'CMS_PUBLICATION_MEDIA_RETENTION_INCOMPLETE');
    collectorRequest = undefined;
    SERVICE.DefaultCmsPublicationManifestOrchestrationService = manifests;
    const pointer = { code: 'p', manifestCode: 'm', active: true };
    const complete = row => ({ code: 'SUC_FIND_00000', result: [row], count: 1 });
    const valid = { code: 'm', snapshot: { page: { code: 'home', components: [] } } };
    const sweep = () => service.collectMediaGarbage({ tenant: 'default', cmsPublicationTarget: { dryRun: false } });
    const blocked = { code: 'CMS_PUBLICATION_MEDIA_RETENTION_INCOMPLETE' };
    SERVICE.DefaultCmsPublicationManifestService = { get: async () => complete(valid) };
    for (const response of [undefined, { code: 'ERR_FIND_00001', result: [] }, { ...complete(pointer), count: 2 },
        complete({ ...pointer, previousManifestCode: ' ' }), complete({ ...pointer, tenant: 'other' })]) {
        SERVICE.DefaultCmsOnlinePublicationPointerService = { get: async () => response };
        await assert.rejects(sweep(), blocked);
    }
    SERVICE.DefaultCmsOnlinePublicationPointerService.get = async () => complete(pointer);
    for (const response of [complete({ ...valid, code: 'foreign' }), complete({ ...valid, mediaAssets: [{}] }),
        complete({ ...valid, mediaAssets: {} }), complete({ ...valid, tenant: 'other' }),
        complete({ ...valid, snapshot: {} }), complete({ ...valid, snapshot: { bundleType: 'SITE', routes: [] } }),
        { ...complete(valid), total: 2 }, { code: 'ERR_FIND_00001', result: [valid] }]) {
        SERVICE.DefaultCmsPublicationManifestService.get = async () => response;
        await assert.rejects(sweep(), blocked);
    }
    SERVICE.DefaultCmsPublicationManifestService.get = async () => complete(valid);
    let reads = 0;
    SERVICE.DefaultCmsOnlinePublicationPointerService.get = async () =>
        complete(++reads === 1 ? pointer : { ...pointer, previousManifestCode: 'prior' });
    await assert.rejects(sweep(), blocked);
    assert.equal(collectorRequest, undefined);
    const originalGet = CONFIG.get;
    CONFIG.get = key => key === 'cms' ? { publication: { runtimeRole: 'ONLINE',
        mediaGarbageCollection: { maximumProtectedManifests: null, maximumPointers: -1 },
        mediaReplicationRetry: { maximumQueueRecords: 3 } } } : originalGet(key);
    await assert.rejects(manifests.getRetentionPointers({ tenant: 'default' }), { code: 'ERR_CMS_00109' });
    await assert.rejects(service.collectMediaGarbage({ tenant: 'default' }), { code: 'ERR_CMS_00109' });
    const pageSizes = [];
    SERVICE.DefaultMediaReplicationQueueService = { get: async request => {
        pageSizes.push(request.searchOptions.pageSize);
        return { code: 'SUC_FIND_00000', result: [] };
    } };
    for (const limit of [0, null, -1, 'invalid']) {
        await assert.rejects(service.retryPendingMediaReplication({ tenant: 'default', limit }), { code: 'ERR_CMS_00109' });
    }
    await assert.rejects(service.retryPendingMediaReplication({ tenant: 'default', limit: 4 }), { code: 'ERR_CMS_00109' });
    await service.retryPendingMediaReplication({ tenant: 'default', limit: '2' });
    await service.retryPendingMediaReplication({ tenant: 'default' });
    assert.deepEqual(pageSizes, [2, 3]);
    console.log('cms publication media retention validated');
})().catch(error => { console.error(error); process.exit(1); });
