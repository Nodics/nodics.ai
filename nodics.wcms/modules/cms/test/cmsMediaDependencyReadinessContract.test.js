/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */

/**
 * @module cms/test/cmsMediaDependencyReadinessContract
 * @description Protects exact-release dependency qualification, separate Media approval and fail-closed
 *   readiness.
 * @layer test
 * @owner cms
 * @override Extend the cms test fixtures and expectations when this owner contract changes.
 */
const assert = require('node:assert/strict');
const { describe, it, beforeEach } = require('node:test');
const consumer = require('../src/service/publication/defaultCmsMediaDependencyReadinessService');
const mediaReadiness = require('../../media/src/service/publication/defaultMediaDependencyReadinessService');
const mediaReview = require('../../media/src/service/publication/defaultMediaPublicationReviewService');
const baseline = require('../src/service/publication/defaultCmsPublicationBaselineService');

describe('CMS retained Media dependency readiness', () => {
    let asset;
    let root;
    let active;
    let actual;
    let policy;
    let calls;
    let request;
    let publication;
    beforeEach(() => {
        asset = {
            code: 'hero',
            versionId: 4,
            name: 'Hero',
            folderCode: 'cmsAssets',
            formatCode: 'original',
            originalFileName: 'hero.png',
            mimeType: 'image/png',
            sizeBytes: 5,
            checksum: 'a'.repeat(64),
            checksumAlgorithm: 'sha256',
            access: 'PUBLIC',
            reusable: true
        };
        actual = { ...asset };
        publication = {
            code: 'site-publication',
            state: 'ONLINE',
            targetVersion: 'site-manifest',
            mediaCodes: ['hero']
        };
        root = {
            code: 'site-manifest',
            publicationCode: publication.code,
            mediaAssets: [asset]
        };
        active = { version: 'b'.repeat(64), revision: 2 };
        policy = { versionProviderEnabled: true, maximumAssets: 2 };
        calls = [];
        request = {
            tenant: 'tenant-a',
            authData: { principalId: 'scoped-owner' }
        };
        global.CONFIG = {
            get: (key) =>
                key === 'media'
                    ? { publication: policy }
                    : { publication: { maxBundleRoutes: 2 } }
        };
        global.SERVICE = {
            DefaultCmsMediaDependencyReadinessService: consumer,
            DefaultMediaDependencyReadinessService: mediaReadiness,
            DefaultMediaPublicationReviewService: mediaReview,
            DefaultCmsPublicationVersionProviderService: {
                getLineage: async current => ({ status: 'CONSISTENT', manifest: { code: current.targetVersion } }),
                manifests: () => ({
                    ...require('../src/service/publication/defaultCmsPublicationManifestOrchestrationService'),
                    getManifest: async (code, context) => {
                        calls.push(['cms', code, context]);
                        return root;
                    }
                })
            },
            DefaultMediaPublicationVersionProviderService: {
                transport: () => ({
                    reconcile: async (input, context) => {
                        calls.push(['physical', input, context]);
                        return {
                            ...input,
                            intact: true,
                            active: true,
                            repaired: false,
                            deleted: false
                        };
                    }
                }),
                getOnlineVersion: async (input, context) => {
                    calls.push(['status', input, context]);
                    return active;
                },
                getVersion: async (input, context) => {
                    calls.push(['version', input, context]);
                    return {
                        code: active.version,
                        artifacts: { asset: actual }
                    };
                }
            }
        };
    });
    it('qualifies only the exact pinned CMS asset using owner APIs and unchanged context', async () => {
        const result = await consumer.inspect(publication, request);
        assert.equal(result.qualified, true);
        assert.equal(result.dependencies[0].status, 'ACTIVE');
        assert.equal(calls.length, 5);
        assert.deepEqual(calls[1][1], { rootCode: 'hero' });
        assert.equal(calls[2][1].sourceVersion, active.version);
        for (const call of calls) assert.equal(call[2], request);
        assert.equal(JSON.stringify(result).includes('contentBase64'), false);
    });
    it('reports separate normal approval when CMS is Online but Media is not activated', async () => {
        active = null;
        const result = await consumer.inspect(publication, request);
        assert.equal(result.qualified, false);
        assert.equal(result.dependencies[0].status, 'NOT_ACTIVATED');
        assert.match(result.dependencies[0].publicationCode, /^cmsMedia_[a-f0-9]{64}$/);
        assert.equal(result.dependencies[0].publicationCode, mediaReadiness.publicationCode(publication, asset));
        const reference = mediaReadiness.publicationCode(publication, asset);
        for (const [source, key, value] of [
            [publication, 'code', 'another-publication'],
            [publication, 'targetVersion', 'another-manifest'],
            [asset, 'code', 'another-asset'],
            [asset, 'versionId', 5],
            [asset, 'checksum', 'c'.repeat(64)]
        ]) {
            const changed = { ...source, [key]: value };
            assert.notEqual(mediaReadiness.publicationCode(source === publication ? changed : publication,
                source === asset ? changed : asset), reference);
        }
        assert.equal(calls.length, 2);
        assert.deepEqual(result.dependencies[0].publicationRequest.input, {
            mediaCode: 'hero',
            versionId: 4
        });
        assert.equal(
            result.dependencies[0].publicationRequest.automaticExecution,
            false
        );
        assert.equal(
            result.dependencies[0].publicationRequest.approvalRequired,
            true
        );
    });
    it('batches owner pointer reads around exact metadata and byte checks', async () => {
        let batches = 0;
        SERVICE.DefaultMediaPublicationVersionProviderService.getOnlineVersions = async (codes, context) => {
            assert.equal(context, request);
            assert.deepEqual(codes, ['hero']);
            batches++;
            return { statuses: [{ mediaCode: 'hero', status: active }] };
        };
        const result = await consumer.inspect(publication, request);
        assert.equal(result.qualified, true);
        assert.equal(batches, 2);
        assert.equal(calls.filter(call => call[0] === 'status').length, 0);
        assert.equal(calls.filter(call => call[0] === 'physical').length, 1);
        assert.equal(calls.filter(call => call[0] === 'version').length, 1);
    });
    it('rejects batched pointer changes after retained bytes were checked', async () => {
        let batches = 0;
        SERVICE.DefaultMediaPublicationVersionProviderService.getOnlineVersions = async () => ({
            statuses: [{ mediaCode: 'hero', status: { ...active, revision: ++batches } }]
        });
        const result = await consumer.inspect(publication, request);
        assert.equal(result.qualified, false);
        assert.equal(result.dependencies[0].status, 'ACTIVATION_CHANGED');
        assert.equal(result.dependencies[0].storedBytesVerified, undefined);
    });
    it('uses one exact integrity batch between unchanged pointer batches and fails closed on bad bytes or evidence', async () => {
        root.mediaAssets.push({ ...asset, code: 'second' });
        publication.mediaCodes.push('second');
        const owner = SERVICE.DefaultMediaPublicationVersionProviderService;
        owner.getOnlineVersions = async codes => ({ statuses: codes.map(mediaCode => ({ mediaCode, status: active })) });
        owner.getVersion = async input => ({ code: active.version, artifacts: { asset: { ...actual, code: input.rootCode } } });
        let response;
        let count = 0;
        owner.reconcileVersions = async (assets, context) => {
            assert.equal(context, request); count++;
            assert.deepEqual(assets.map(item => item.mediaCode), ['hero', 'second']);
            return response || { results: assets.map(item => ({ ...item, intact: true, active: true, protected: true, repaired: false, deleted: false })) };
        };
        const result = await consumer.inspect(publication, request);
        assert.equal(result.qualified, true); assert.equal(count, 1);
        assert(result.dependencies.every(item => item.storedBytesVerified));
        assert.equal(calls.filter(call => call[0] === 'physical').length, 0);
        const valid = root.mediaAssets.map(item => ({ mediaCode: item.code, manifestCode: active.version,
            intact: true, active: true, protected: true, repaired: false, deleted: false }));
        response = { results: [{ ...valid[0], intact: false }, valid[1]] };
        const damaged = await consumer.inspect(publication, request);
        assert.equal(damaged.qualified, false);
        assert.equal(damaged.dependencies[0].status, 'BYTES_UNAVAILABLE');
        for (const results of [[], [...valid].reverse(), [valid[0], valid[0]], [{ ...valid[0], repaired: true }, valid[1]]]) {
            response = { results };
            assert.equal((await consumer.inspect(publication, request)).status, 'UNAVAILABLE');
        }
        response = undefined;
        let reads = 0;
        owner.getOnlineVersions = async codes => ({ statuses: codes.map(mediaCode => ({ mediaCode, status: { ...active, revision: ++reads } })) });
        const drift = await consumer.inspect(publication, request);
        assert.equal(drift.qualified, false);
        assert(drift.dependencies.every(item => item.status === 'ACTIVATION_CHANGED' && !item.storedBytesVerified));
    });
    it('fails closed on omitted, foreign or malformed batched owner evidence', async () => {
        for (const statuses of [[], [{ mediaCode: 'foreign', status: active }],
            [{ mediaCode: 'hero', status: {} }], [{ mediaCode: 'hero', status: active }, { mediaCode: 'hero', status: active }]]) {
            SERVICE.DefaultMediaPublicationVersionProviderService.getOnlineVersions = async () => ({ statuses });
            const result = await consumer.inspect(publication, request);
            assert.equal(result.status, 'UNAVAILABLE');
            assert.equal(result.qualified, false);
            assert.equal(calls.filter(call => call[0] === 'physical').length, 0);
        }
    });
    it('exposes only a fixed inspection stage and safe owner error code on failure', async () => {
        SERVICE.DefaultMediaPublicationVersionProviderService.getOnlineVersions = async () => {
            throw Object.assign(new Error('/private/provider?secret=hidden'), { code: 'ERR_RTR_00004' });
        };
        const result = await consumer.inspect(publication, request);
        assert.equal(result.inspectionStage, 'MEDIA_POINTERS');
        assert.equal(result.ownerErrorCode, 'ERR_RTR_00004');
        assert.equal(JSON.stringify(result).includes('secret'), false);
    });
    it('does not accept matching bytes at another metadata version', async () => {
        actual.versionId = 5;
        const result = await consumer.inspect(publication, request);
        assert.equal(result.qualified, false);
        assert.equal(result.dependencies[0].status, 'VERSION_MISMATCH');
    });
    it('requires target-owned physical byte verification without any repair command', async () => {
        SERVICE.DefaultMediaPublicationVersionProviderService.transport =
            () => ({
                reconcile: async (input) => ({
                    ...input,
                    intact: false,
                    active: true,
                    repaired: false,
                    deleted: false
                })
            });
        const result = await consumer.inspect(publication, request);
        assert.equal(result.qualified, false);
        assert.equal(result.dependencies[0].status, 'BYTES_UNAVAILABLE');
    });
    it('does not silently refresh or rebase when activation changes during inspection', async () => {
        let count = 0;
        SERVICE.DefaultMediaPublicationVersionProviderService.getOnlineVersion =
            async () => ({ ...active, revision: ++count });
        const result = await consumer.inspect(publication, request);
        assert.equal(result.qualified, false);
        assert.equal(result.dependencies[0].status, 'ACTIVATION_CHANGED');
        assert.equal(count, 2);
    });
    it('never guesses a latest version for an old unpinned CMS manifest', async () => {
        delete asset.versionId;
        const result = await consumer.inspect(publication, request);
        assert.equal(result.qualified, false);
        assert.equal(result.dependencies[0].status, 'VERSION_UNPINNED');
        assert.equal(result.dependencies[0].publicationRequest, undefined);
        assert.equal(calls.length, 1);
    });
    it('fails closed on missing manifest, omitted declared assets, or malformed target evidence', async () => {
        root = undefined;
        assert.equal(
            (await consumer.inspect(publication, request)).status,
            'UNAVAILABLE'
        );
        root = {
            code: 'site-manifest',
            publicationCode: publication.code,
            mediaAssets: []
        };
        assert.equal(
            (await consumer.inspect(publication, request)).status,
            'UNAVAILABLE'
        );
        root.mediaAssets = [asset];
        active = {};
        assert.equal(
            (await consumer.inspect(publication, request)).status,
            'UNAVAILABLE'
        );
    });
    it('sanitizes denial without fabricating readiness or triggering mutation', async () => {
        SERVICE.DefaultMediaPublicationVersionProviderService.getOnlineVersion =
            async () => {
                throw new Error('secret path');
            };
        const result = await consumer.inspect(publication, request);
        assert.equal(result.qualified, false);
        assert.equal(result.status, 'UNAVAILABLE');
        assert.equal(JSON.stringify(result).includes('secret path'), false);
    });
    it('keeps dependency readiness unqualified when an active Media receiver loses its selector', async t => {
        const own = Object.hasOwn(global, 'NODICS');
        const previous = global.NODICS;
        t.after(() => { if (own) global.NODICS = previous; else delete global.NODICS; });
        global.NODICS = { getModule: name => name === 'media' && {} };
        policy.runtimeRole = 'ONLINE';
        policy.versionProviderEnabled = null;
        const expected = { contractVersion: 1, owner: 'media', status: 'UNAVAILABLE', qualified: false, dependencies: [] };
        assert.deepEqual(await consumer.inspect(publication, request), expected);
        delete SERVICE.DefaultCmsMediaDependencyReadinessService;
        assert.deepEqual(await baseline.mediaDependencyStatus(publication, request), expected);
        assert.equal(calls.length, 0);
    });

    it('preserves explicitly non-retained deployment behavior without guessing another runtime', async () => {
        policy.versionProviderEnabled = false;
        assert.equal(
            (await consumer.inspect(publication, request)).status,
            'NOT_REQUIRED'
        );
        assert.equal(calls.length, 0);
    });
    it('reports NOT_REQUIRED for an exact CMS release with no required Media assets', async () => {
        publication.mediaCodes = [];
        root.mediaAssets = [];
        const result = await consumer.inspect(publication, request);
        assert.equal(result.status, 'NOT_REQUIRED');
        assert.equal(result.qualified, true);
        assert.deepEqual(result.dependencies, []);
        assert.equal(calls.length, 1);
    });
    it('takes the review handoff from the Media owner without manufacturing command authority', async () => {
        SERVICE.DefaultMediaBackofficeCapabilityService = {
            getCapability: () => ({
                navigation: [
                    {
                        id: 'media-publication-requests',
                        route: '/custom/media/review',
                        label: 'Custom review',
                        featureState: 'ACTIVE',
                        requiredPermissions: ['publish.lifecycle.create'],
                        backendWorkspace: { workspaceCode: 'media.publication' }
                    }
                ]
            })
        };
        active = null;
        const result = await consumer.inspect(publication, request);
        const handoff = result.dependencies[0].handoff;
        assert.equal(handoff.route, '/custom/media/review');
        assert.equal(handoff.label, 'Custom review');
        assert.equal(handoff.requiresOwnerInspection, true);
        assert.equal(handoff.automaticExecution, false);
        assert.deepEqual(handoff.query, { mediaCode: 'hero' });
        assert.equal(result.qualified, false);
    });
    it('checks the exact published component use independently of byte availability and reuse elsewhere', async () => {
        const manifests = SERVICE.DefaultCmsPublicationVersionProviderService.manifests();
        const component = { code: 'headline', media: [{ mediaCode: 'hero' }], components: [] };
        root.snapshot = manifests.compactSiteSnapshot({ bundleType: 'SITE', routes: [{ page: { components: [component, component] } }] });
        SERVICE.DefaultMediaLibraryService = require('../../media/src/service/defaultMediaLibraryService');
        assert.equal((await consumer.inspect(publication, request)).qualified, true);
        actual.reusable = asset.reusable = false;
        let reads = 0;
        SERVICE.DefaultMediaReferenceService = { get: async ({ query }) => {
            reads++;
            assert.equal(query.ownerCode, 'headline');
            assert.equal(query.ownerModule, 'cms');
            assert.equal(query.ownerSchema, 'cmsComponent');
            return { code: 'SUC_FIND_00000', result: [{ ...query, evidence: {
                approvalStatus: 'APPROVED', rightsStatus: 'APPROVED', targetCode: 'headline', productionUseAllowed: true,
                checksum: asset.checksum, checksumAlgorithm: 'sha256' } }] };
        } };
        assert.equal((await consumer.inspect(publication, request)).qualified, true);
        assert.equal(reads, 1);
        SERVICE.DefaultMediaReferenceService.get = async () => ({ code: 'SUC_FIND_00000', result: [] });
        assert.equal((await consumer.inspect(publication, request)).qualified, false);
        root.mediaAssets = [];
        publication.mediaCodes = [];
        assert.equal((await consumer.inspect(publication, request)).qualified, false);
    });

    it('rejects mismatched route scopes and an actor change during Media readback', async () => {
        const route = { site: 'site', path: '/blog', locale: 'en', channel: 'web', accessMode: 'PUBLIC' };
        const child = { ...root, code: 'article', rootType: 'pageRoute', contentHash: 'digest', snapshot: { ...route } };
        root.snapshot = { bundleType: 'SITE_INDEX', site: route.site, routes: [{ ...route, manifestCode: child.code, contentHash: child.contentHash }] };
        root.mediaAssets = [];
        const owner = SERVICE.DefaultCmsPublicationVersionProviderService.manifests();
        owner.getManifest = async code => code === root.code ? root : child;
        SERVICE.DefaultCmsPublicationVersionProviderService.manifests = () => owner;
        assert.equal((await consumer.inspect(publication, request)).qualified, true);
        child.snapshot.locale = 'ar';
        assert.equal((await consumer.inspect(publication, request)).qualified, false);
        child.snapshot.locale = 'en';
        SERVICE.DefaultMediaDependencyReadinessService = { inspectAssets: async () => {
            request.authData.principalId = 'other';
            return { qualified: true };
        } };
        assert.equal((await consumer.inspect(publication, request)).qualified, false);
    });

    it('rejects oversized or mismatched chunked child manifests rather than omitting their dependencies', async () => {
        root.snapshot = { bundleType: 'SITE_INDEX', routes: [{}, {}, {}] };
        assert.equal(
            (await consumer.inspect(publication, request)).status,
            'UNAVAILABLE'
        );
        root.snapshot.routes = [
            { manifestCode: 'child', contentHash: 'expected' }
        ];
        assert.equal(
            (await consumer.inspect(publication, request)).status,
            'UNAVAILABLE'
        );
    });
    it('keeps CMS ONLINE separate from application READY in the baseline status API', async () => {
        active = null;
        const owner = Object.create(baseline);
        owner.assertStaged = () => {};
        owner.descriptor = () => ({ code: 'site' });
        owner.release = async () => ({
            releaseCode: 'site-release',
            version: '1',
            status: 'CURRENT'
        });
        owner.publication = async () => publication;
        owner.approvalDiagnostic = async () => undefined;
        owner.review = () => ({});
        owner.publicationDiagnostic = () => ({});
        owner.publicationDependencyGraph = () => ({});
        const result = await owner.status('site', request);
        assert.equal(result.publication.state, 'ONLINE');
        assert.equal(result.readiness, 'MEDIA_DEPENDENCIES_PENDING');
        assert.equal(result.mediaDependencies.qualified, false);
    });
    it('explicit Initialize submits new approval for an unpinned Online baseline without reinstall or activation', async () => {
        delete asset.versionId;
        let lifecycle = { ...publication, revision: 7 };
        const operations = [];
        const owner = Object.create(baseline);
        owner.assertStaged = () => {};
        owner.descriptor = () => ({
            code: 'site',
            rootCode: 'site',
            rootType: 'site',
            sourceVersion: '0',
            releaseVersion: '1'
        });
        owner.release = async () => ({
            status: 'CURRENT',
            releaseCode: 'site-release',
            version: '1'
        });
        owner.publication = async () => lifecycle;
        owner.actorRequest = (context) => context;
        owner.review = () => ({});
        SERVICE.DefaultDataReleaseService = {
            execute: async () => {
                throw new Error('Current data must not be reinstalled');
            }
        };
        SERVICE.DefaultPublicationLifecycleService = {
            validate: async (input) => {
                operations.push(['validate', input.expectedRevision]);
                lifecycle = {
                    ...lifecycle,
                    state: 'VALIDATED',
                    revision: lifecycle.revision + 1
                };
                return lifecycle;
            },
            requestApproval: async (input) => {
                operations.push(['requestApproval', input.expectedRevision]);
                lifecycle = {
                    ...lifecycle,
                    state: 'PENDING_APPROVAL',
                    revision: lifecycle.revision + 1,
                    workflowRef: 'fresh-review'
                };
                return lifecycle;
            }
        };
        request.baseline = { ...request.baseline, requestedBy: 'admin' };
        await require('./helpers/signedBaselineOperator')(request, 'initiate', 'site');
        const result = await owner.initiate('site', request);
        assert.equal(result.readiness, 'PUBLICATION_PENDING');
        assert.equal(result.publication.state, 'PENDING_APPROVAL');
        assert.equal(result.publication.workflowRef, 'fresh-review');
        assert.deepEqual(operations, [
            ['validate', 7],
            ['requestApproval', 8]
        ]);
        assert.equal(root.mediaAssets[0].versionId, undefined);
        assert.equal(root.code, 'site-manifest');
    });
});
