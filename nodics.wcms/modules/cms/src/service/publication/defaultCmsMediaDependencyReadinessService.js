/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */

/**
 * @module cms/service/publication/DefaultCmsMediaDependencyReadinessService
 * @description Qualifies retained Media dependencies of the exact CMS Online release through owner APIs.
 * @layer service
 * @owner cms
 * @override Later layers may decorate diagnostics, preserving immutable release bindings and Media approval authority.
 */
const { isDeepStrictEqual } = require('node:util');
const runtimeSettings = require('../../utils/cmsRuntimeSettings');

module.exports = {
    /** Reads only persisted CMS manifests and Media-owned activation evidence; never publishes assets. */
    inspect: async function (publication, request) {
        const { tenant } = request;
        const subject = structuredClone(request.authData);
        const selected = structuredClone(publication);
        const unchanged = () => tenant === request.tenant && isDeepStrictEqual(subject, request.authData) &&
            isDeepStrictEqual(selected, publication);
        const policy = (CONFIG.get('media') || {}).publication || {};
        const retained = SERVICE.DefaultMediaRetainedPublicationService;
        let enabled;
        const unavailableSelection = { contractVersion: 1, owner: 'media', status: 'UNAVAILABLE', qualified: false, dependencies: [] };
        try {
            if (typeof retained?.isEnabled === 'function') enabled = await retained.isEnabled(request);
            else if (!['STAGED', 'ONLINE'].includes(policy.runtimeRole) || !global.NODICS?.getModule?.('media'))
                enabled = policy.versionProviderEnabled === true;
        } catch (_) { return unavailableSelection; }
        if (!unchanged() || typeof enabled !== 'boolean') return unavailableSelection;
        if (!enabled) {
            return {
                contractVersion: 1,
                owner: 'media',
                status: 'NOT_REQUIRED',
                qualified: true,
                dependencies: []
            };
        }
        let inspectionStage = 'CMS_MANIFEST';
        const unavailable = (cause) => ({
            contractVersion: 1,
            owner: 'media',
            status: 'UNAVAILABLE',
            qualified: false,
            dependencies: [],
            inspectionStage,
            ownerErrorCode: cause && /^ERR_[A-Z0-9]+_[0-9]{5}$/.test(cause.code) ? cause.code : undefined,
            message:
                'Exact Media dependency evidence is unavailable. Review Media publication before declaring the application ready.'
        });
        try {
            if (!publication || !publication.targetVersion)
                return unavailable();
            const manifests =
                SERVICE.DefaultCmsPublicationVersionProviderService.manifests();
            const root = await manifests.getManifest(
                publication.targetVersion,
                request, true
            );
            if (
                !unchanged() || !root || root.active === false ||
                (root.tenant !== undefined && root.tenant !== tenant) ||
                (publication.sourceVersion !== undefined && root.sourceVersion !== publication.sourceVersion) ||
                root.code !== publication.targetVersion ||
                root.publicationCode !== publication.code
            )
                return unavailable();
            const releases = [root];
            if (root.snapshot && root.snapshot.bundleType === 'SITE_INDEX') {
                const routes = root.snapshot.routes;
                const maximum = runtimeSettings.integer(CONFIG.get('cms')?.publication, runtimeSettings.defaults.publication, 'maxBundleRoutes');
                if (!Array.isArray(routes) || !routes.length || routes.length > maximum)
                    return unavailable();
                const seen = new Set(), scopes = new Set();
                const fields = ['site', 'path', 'locale', 'channel', 'accessMode'];
                for (const route of routes) {
                    if (!route?.manifestCode || !route.contentHash || seen.has(route.manifestCode) ||
                        fields.some(key => typeof route[key] !== 'string' || !route[key]) || route.site !== root.snapshot.site)
                        return unavailable();
                    const key = JSON.stringify(fields.map(field => route[field]));
                    if (scopes.has(key)) return unavailable();
                    scopes.add(key);
                    seen.add(route.manifestCode);
                    const child = await manifests.getManifest(
                        route.manifestCode,
                        request, true
                    );
                    if (
                        !unchanged() || !child || child.active === false || child.rootType !== 'pageRoute' ||
                        (child.tenant !== undefined && child.tenant !== tenant) ||
                        child.sourceVersion !== root.sourceVersion || child.snapshot?.bundleType ||
                        fields.some(key => child.snapshot?.[key] !== route[key]) ||
                        child.code !== route.manifestCode ||
                        child.publicationCode !== publication.code ||
                        child.contentHash !== route.contentHash
                    )
                        return unavailable();
                    releases.push(child);
                }
            }
            const assets = new Map();
            for (const release of releases) {
                const localCodes = new Set();
                for (const asset of release.mediaAssets || []) {
                    if (
                        !asset || localCodes.has(asset.code) ||
                        (asset.enterpriseCode && request.authData?.entCode && asset.enterpriseCode !== request.authData.entCode) ||
                        typeof asset.code !== 'string' ||
                        !/^[A-Za-z0-9][A-Za-z0-9._-]{0,191}$/.test(asset.code)
                    )
                        return unavailable();
                    localCodes.add(asset.code);
                    const previous = assets.get(asset.code);
                    if (previous && !['versionId', 'checksum', 'checksumAlgorithm', 'enterpriseCode', 'ownerType',
                        'ownerReference', 'reusable', 'access'].every(key => previous[key] === asset[key])) return unavailable();
                    assets.set(asset.code, asset);
                }
                if (release.snapshot) {
                    if (manifests.collectMediaCodes(release.snapshot).some(code => !localCodes.has(code))) return unavailable();
                    await manifests.assertMediaUses(release.snapshot, release.mediaAssets || [], request);
                    if (!unchanged()) return unavailable();
                }
            }
            const maximum = policy.maximumAssets;
            if (
                (assets.size && (!Number.isSafeInteger(maximum) || maximum < 1 || assets.size > maximum)) ||
                (publication.mediaCodes || []).some((code) => !assets.has(code))
            )
                return unavailable();
            if (assets.size === 0) {
                return {
                    contractVersion: 1,
                    owner: 'media',
                    status: 'NOT_REQUIRED',
                    qualified: true,
                    dependencies: []
                };
            }
            const result = await SERVICE.DefaultMediaDependencyReadinessService.inspectAssets(publication, [...assets.values()], request);
            return unchanged() ? result : unavailable();
        } catch (cause) {
            return unavailable(cause);
        }
    }
};
