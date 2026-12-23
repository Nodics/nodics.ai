/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/test/cmsPublicationContentPackBaselineService.test
 * @description Exercises CMS content-pack installation, original import authority and subsequent
 *   initialization status.
 * @layer test
 * @owner cms
 * @override Extend the cms test fixtures and expectations when this owner contract changes.
 */

/** Proves a qualified content pack imports only through Staged and enters the normal publication workflow once. */
const assert = require('assert');
class NodicsError extends Error { constructor(code, message) { super(message || code); this.code = code; } }
global.CLASSES = { NodicsError: NodicsError };
const publication = { runtimeRole: 'STAGED', baselines: { documentation: {
    contentPackCode: 'nodicsDocumentation', releaseVersion: '0.0.0', rootType: 'site',
    rootCode: 'nodicsDocumentationSite', sourceVersion: '0'
} } };
global.CONFIG = { get: key => key === 'cms' ? { publication: publication } : undefined };

let installed = false;
let lifecycle;
let imported = 0;
let importContext;
global.SERVICE = {
    DefaultCmsPublicationWorkflowService: {
        reference: value => 'workflow-' + value.code + '-' + value.revision
    },
    DefaultContentPackService: {
        contentPackBaselineSite: require('../../../../nodics.foundation/modules/nData/nImport/import/src/service/contentPack/defaultContentPackService').contentPackBaselineSite,
        resolvePackContext: code => ({ code: code }),
        inspectRelease: () => ({ available: true, version: '0.0.0', manifest: {
            destinationRole: 'WCMS_STAGED', lifecycle: 'PUBLISHABLE',
            initialPublicationPolicy: 'ADMIN_INITIATED', sites: ['nodicsDocumentationSite']
        } }),
        getStatus: async () => ({ data: { state: installed ? 'CURRENT' : 'NOT_INSTALLED' } }),
        importPack: async request => { imported += 1; importContext = request; installed = true; return { data: { state: 'CURRENT' } }; }
    },
    DefaultPublicationLifecycleService: {
        get: async () => { if (!lifecycle) throw new NodicsError('ERR_PUB_00000', 'not found'); return lifecycle; },
        create: async request => (lifecycle = Object.assign({}, request.publication,
            { state: 'STAGED', revision: 0, correlationId: request.correlationId })),
        validate: async () => (lifecycle = Object.assign({}, lifecycle, { state: 'VALIDATED', revision: 1 })),
        requestApproval: async () => (lifecycle = Object.assign({}, lifecycle,
            { state: 'PENDING_APPROVAL', revision: 2 }))
    }
};

const service = require('../src/service/publication/defaultCmsPublicationBaselineService');
const request = { tenant: 'default', authData: { principalId: 'platform-service', tokenType: 'service' },
    baseline: { requestedBy: 'admin', correlationId: 'documentation-1' } };

(async () => {
    const bind = require('./helpers/signedBaselineOperator');
    request.packCode = 'foreignPack';
    await bind(request, 'installContentPack', 'documentation');
    assert.strictEqual((await service.installContentPack('documentation', request)).state, 'CURRENT');
    assert.strictEqual(lifecycle, undefined, 'install-only must not create publication or approval');
    assert.strictEqual(importContext.packCode, 'nodicsDocumentation');
    assert.strictEqual(importContext.authData.principalId, 'employee-id');
    assert.deepEqual(importContext.authData.userGroups, ['nativeAuthorGroup']);
    assert.strictEqual(request.authData.tokenType, 'service', 'caller authority must not be mutated');
    await service.installContentPack('documentation', request);
    assert.strictEqual(imported, 1, 'current pack must not dispatch another import');
    await assert.rejects(service.installContentPack('documentation', { ...request, baseline: {} }), error => error.code === 'ERR_AUTH_00003');
    publication.baselines.nonPack = { ...publication.baselines.documentation, contentPackCode: undefined, releaseCode: 'example:init' };
    await assert.rejects(service.installContentPack('nonPack', request), error => error.code === 'CMS_BASELINE_INVALID');
    await assert.rejects(service.initiate('documentation', request), {code: 'ERR_AUTH_00003'});
    await bind(request, 'initiate', 'documentation');
    const initiated = await service.initiate('documentation', request);
    assert.strictEqual(initiated.releaseCode, 'contentPack:nodicsDocumentation');
    assert.strictEqual(initiated.publication.state, 'PENDING_APPROVAL');
    assert.strictEqual(imported, 1);
    await service.initiate('documentation', request);
    assert.strictEqual(imported, 1, 'replay must not re-import a current immutable content pack');
    publication.baselines.documentation.releaseVersion = '9.9.9';
    const invalidRelease = await service.status('documentation', request);
    assert.strictEqual(invalidRelease.releaseStatus, 'INVALID_RELEASE');
    assert.strictEqual(invalidRelease.publicationDiagnostic.status, 'STAGED_SOURCE_INVALID_RELEASE');
    await assert.rejects(service.initiate('documentation', request),
        error => error.code === 'CMS_BASELINE_RELEASE_INVALID');
    await bind(request, 'installContentPack', 'documentation');
    await assert.rejects(service.installContentPack('documentation', request),
        error => error.code === 'CMS_BASELINE_RELEASE_INVALID');
    assert.strictEqual(imported, 1, 'invalid baseline must not import content');
    publication.runtimeRole = 'ONLINE';
    await assert.rejects(service.installContentPack('documentation', request), error => error.code === 'CMS_BASELINE_SOURCE_ROLE_INVALID');
    await assert.rejects(service.status('documentation', request),
        error => error.code === 'CMS_BASELINE_SOURCE_ROLE_INVALID');
    console.log('CMS content-pack publication baseline service validated');
})().catch(error => { console.error(error); process.exit(1); });
