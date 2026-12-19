/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/service/publication/DefaultCmsPublicationVersionProviderService
 * @description Implements the nPublish version-provider contract with CMS immutable manifests and atomic Online pointers.
 * @layer service
 * @owner cms
 * @override Projects may replace storage orchestration while preserving exact-version activation, idempotency, and rollback contracts.
 */
const runtimeSettings = require('../../utils/cmsRuntimeSettings');

module.exports = {
    /** Initializes the CMS publication version provider. */
    init: function () { return Promise.resolve(true); },
    /** Completes CMS publication version provider initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Resolves the CMS-owned publication adapter. */
    adapter: function () { return SERVICE.DefaultCmsPublicationAdapterService; },
    /** Resolves the configured CMS manifest orchestration service. */
    manifests: function () {
        let name = ((CONFIG.get('cms') || {}).publication || {}).manifestService;
        if (!name || !SERVICE[name]) throw new CLASSES.NodicsError('CMS_PUBLICATION_SERVICE_UNAVAILABLE', 'CMS manifest orchestration is unavailable');
        return SERVICE[name];
    },
    /** Rejects source lifecycle operations outside the explicitly configured Staged runtime. */
    assertStagedRuntime: function () {
        if (((CONFIG.get('cms') || {}).publication || {}).runtimeRole !== 'STAGED') {
            throw new CLASSES.NodicsError('CMS_PUBLICATION_SOURCE_ROLE_INVALID', 'CMS source publication requires a versioned Staged runtime');
        }
    },
    /** Resolves the configured transport to the independently deployed Online CMS target. */
    transport: function () {
        let name = ((CONFIG.get('cms') || {}).publication || {}).targetTransportProvider;
        if (!name || !SERVICE[name]) throw new CLASSES.NodicsError('CMS_PUBLICATION_TARGET_UNAVAILABLE', 'CMS Online target transport is unavailable');
        return SERVICE[name];
    },
    /** Loads the immutable root version selected by the publication request. */
    getVersion: function (publication, request) {
        this.assertStagedRuntime();
        return this.adapter().getVersion(publication, request);
    },
    /** Returns the currently active immutable manifest for the publication route scope. */
    getOnlineVersion: async function (publication, request) {
        this.assertStagedRuntime();
        let route = await this.getVersion(publication, request);
        if (publication.rootType !== 'site') {
            const locales = this.manifests().routePublicationLocales(route, request.tenant);
            if (locales.length > 1 || locales[0] !== route.locale) {
                const versions = [];
                for (const locale of locales) versions.push(await this.transport().getStatus({ scope: {
                    site: route.site, path: route.path, locale, channel: route.channel, accessMode: route.accessMode
                } }, request));
                if (versions.every(version => !version)) return undefined;
                if (versions.some(version => !version || typeof version.version !== 'string' || !version.version) ||
                    new Set(versions.map(version => version.version)).size !== 1)
                    throw new CLASSES.NodicsError('CMS_PUBLICATION_POINTER_CONFLICT', 'Shared-route Online locale pointers do not agree');
                return { version: versions[0].version, routeCount: locales.length };
            }
        }
        let scope = publication.rootType === 'site' ? { site: route.code, bundle: true } :
            { site: route.site, path: route.path, locale: route.locale, channel: route.channel, accessMode: route.accessMode };
        return this.transport().getStatus({ scope: scope }, request);
    },
    /** Returns sanitized target evidence for one exact deployed manifest. */
    getLineage: async function (publication, request) {
        this.assertStagedRuntime();
        if (!publication.targetVersion) return undefined;
        const manifestCode = publication.targetVersion;
        if (publication.state !== 'ONLINE') return this.transport().getStatus({ manifestCode }, request);
        const observed = await this.reconcile(publication, { ...request, repairEvidence: false });
        if (observed?.manifestCode !== manifestCode) return { status: 'RECEIPT_MISMATCH', manifestCode };
        if (observed.status !== 'CONSISTENT') return observed;
        const evidence = await this.transport().getStatus({ manifestCode }, request);
        if (!evidence?.manifest) return { status: 'MANIFEST_MISSING', manifestCode };
        if (evidence.manifest.code !== manifestCode || evidence.manifest.publicationCode !== publication.code ||
            evidence.manifest.sourceVersion !== publication.sourceVersion)
            return { status: 'RECEIPT_MISMATCH', manifestCode };
        return { ...evidence, status: observed.status };
    },
    /** Retains the original activation identity across callback and transport recovery. */
    activationIdentity: function (publication) {
        const fallback = publication.code + ':activate:' + Number(publication.revision || 0);
        const key = publication.activationOperation?.key || fallback;
        const prefix = publication.code + ':activate:';
        const suffix = key.startsWith(prefix) ? key.slice(prefix.length) : '';
        const revision = Number(suffix);
        if (!/^(0|[1-9][0-9]*)$/.test(suffix) || !Number.isSafeInteger(revision) || revision > Number(publication.revision || 0))
            throw new CLASSES.NodicsError('ERR_CMS_00117');
        return { key, revision };
    },
    /** Locate the retained root by the exact activation key, even before Staged receives the target version. */
    retainedActivation: async function (publication, revision, request) {
        const owner = this.manifests();
        const code = owner.publicationManifestCode(publication, revision);
        if (publication.rootType === 'site') {
            const index = await owner.getManifest(code + '_index', request);
            if (index) return index;
        }
        return owner.getManifest(code, request);
    },
    /** Reconciles Online evidence for the exact target manifest without permitting pointer repair. */
    reconcile: async function (publication, request) {
        this.assertStagedRuntime();
        const interrupted = ['ACTIVATING', 'FAILED'].includes(publication.state) && publication.activationOperation?.key;
        if (!publication.targetVersion && !interrupted) return { status: 'NOT_DEPLOYED', repaired: false };
        const source = interrupted ? await this.retainedActivation(publication, this.activationIdentity(publication).revision, request) :
            await this.manifests().getManifest(publication.targetVersion, request);
        const manifestCode = interrupted ? source?.code : publication.targetVersion;
        const refuse = status => ({ status, manifestCode, repaired: false, repairRefused: true });
        if (!source) return refuse('MANIFEST_MISSING');
        return this.reconcileSource(publication, request, source, manifestCode);
    },
    /** Read only the original route snapshots after Online proves the same payload, active pointers and deployment. */
    inspectDelivery: async function (publication, request) {
        if (publication.rootType !== 'pageRoute' || publication.state !== 'ONLINE') return undefined;
        this.assertStagedRuntime();
        const unavailable = { status: 'UNVERIFIED' };
        if (!publication.targetVersion) return unavailable;
        const source = await this.manifests().getManifest(publication.targetVersion, request);
        if (!source) return unavailable;
        const result = await this.reconcileSource(publication, { ...request, repairEvidence: false }, source, publication.targetVersion);
        if (result?.manifestCode !== source.code || result.repaired !== false) return unavailable;
        if (['POINTER_DRIFT', 'EVIDENCE_GAP'].includes(result.status)) return { status: result.status };
        if (result.status !== 'CONSISTENT' || result.missingReceipt !== false || result.missingOutbox !== false ||
            typeof result.receiptCode !== 'string' || !result.receiptCode.trim()) return unavailable;
        const routes = this.manifests().deliveryScopes(source).map(({ site, path, locale, channel, accessMode, page }) =>
            ({ site, path, locale, channel, accessMode, pageCode: page?.code }));
        if (routes.some(route => !route.pageCode || publication.siteCode && publication.siteCode !== route.site)) return unavailable;
        return { status: 'CONSISTENT', publicationCode: publication.code, rootCode: publication.rootCode,
            sourceVersion: publication.sourceVersion, manifestCode: source.code, receiptCode: result.receiptCode, routes };
    },
    /** Bind the target observation to the exact retained source and original activation operation. */
    reconcileSource: async function (publication, request, source, manifestCode) {
        const refuse = status => ({ status, manifestCode, repaired: false, repairRefused: true });
        if (source.code !== manifestCode || source.publicationCode !== publication.code ||
            source.sourceVersion !== publication.sourceVersion || source.rootType !== publication.rootType ||
            source.rootCode !== publication.rootCode) return refuse('RECEIPT_MISMATCH');
        const expectedProof = await this.manifests().retainedProof(source, request);
        if (!expectedProof) return refuse('PAYLOAD_UNAVAILABLE');
        const prefix = [publication.code, publication.sourceVersion, ''].join('_');
        const revision = manifestCode.startsWith(prefix) && manifestCode.slice(prefix.length).replace(/_index$/, '');
        if (!/^(0|[1-9][0-9]*)$/.test(revision)) return refuse('RECEIPT_MISMATCH');
        const operationKey = publication.code + ':activate:' + revision;
        if (publication.activationOperation?.key && this.activationIdentity(publication).key !== operationKey)
            return refuse('RECEIPT_MISMATCH');
        return this.transport().reconcile({ manifestCode, operationKey, expectedProof,
            repairEvidence: request.repairEvidence === true && ['ONLINE', 'ACTIVATING'].includes(publication.state) }, request);
    },
    /** Recovers a target deploy whose Online commit succeeded but whose transport response failed. */
    recoverCommittedDeploy: async function (publication, manifest, request, error) {
        let operationKey = this.activationIdentity(publication).key;
        let reconciliation = await this.reconcile({ ...publication, state: 'ACTIVATING', targetVersion: manifest.code },
            { ...request, repairEvidence: true }).catch(() => undefined);
        if (!reconciliation || reconciliation.manifestCode !== manifest.code ||
            !['CONSISTENT', 'REPAIRED'].includes(reconciliation.status)) throw error;
        let status = await this.transport().getStatus({ manifestCode: manifest.code, deploymentOnly: true }, request).catch(() => undefined);
        let deployReceipt = [].concat(status && status.receipts || [])
            .find(item => item.operation === 'DEPLOY' && item.active === true && item.status === 'ONLINE' && item.operationKey === operationKey &&
                item.manifestCode === manifest.code && item.targetVersion === manifest.code &&
                item.publicationCode === publication.code && item.sourceVersion === publication.sourceVersion);
        if (!deployReceipt || status.receipts.length !== 1 || status.manifest?.code !== manifest.code ||
            status.manifest.publicationCode !== publication.code || status.manifest.sourceVersion !== publication.sourceVersion ||
            status.manifest.contentHash !== manifest.contentHash) throw error;
        return { version: manifest.code,
            previousOnlineVersion: deployReceipt && deployReceipt.previousOnlineVersion,
            recovered: true, recoveryStatus: reconciliation.status };
    },
    /** Builds an immutable manifest and atomically activates its Online pointer. */
    activate: async function (publication, request) {
        this.assertStagedRuntime();
        if (publication.targetVersion && ['ROLLED_BACK', 'WITHDRAWN'].includes(publication.recoveryFromState)) {
            return this.transport().rollback({ manifestCode: publication.targetVersion,
                operationKey: publication.code + ':recover:' + String(publication.revision) }, request);
        }
        const activation = this.activationIdentity(publication);
        const retained = { ...publication, revision: activation.revision };
        // A retry of the original intent must inspect a retained commit before rebuilding or sending any route.
        const existing = await this.retainedActivation(publication, activation.revision, request);
        if (existing) {
            const status = publication.activationOperation ? undefined :
                await this.transport().getStatus({ manifestCode: existing.code, deploymentOnly: true }, request);
            if (publication.activationOperation || status?.receipts?.length || status?.outbox?.length) {
                return this.recoverCommittedDeploy(publication, existing, request, new CLASSES.NodicsError('ERR_CMS_00117'));
            }
        }
        if (activation.revision !== Number(publication.revision || 0))
            throw new CLASSES.NodicsError('ERR_CMS_00117');
        let chunkThreshold;
        if (publication.rootType === 'site') {
            const policy = CONFIG.get('cms')?.publication;
            chunkThreshold = policy?.siteBundleChunkThresholdBytes === undefined && policy?.target?.maxManifestBytes !== undefined
                ? runtimeSettings.integer(policy.target, runtimeSettings.defaults.publication.target, 'maxManifestBytes')
                : runtimeSettings.integer(policy, runtimeSettings.defaults.publication, 'siteBundleChunkThresholdBytes');
        }
        let manifest = await this.manifests().persist(retained, request);
        if (publication.rootType === 'site') {
            if (manifest.snapshot && manifest.snapshot.bundleType === 'SITE' && this.manifests().manifestBytes(manifest) > chunkThreshold) {
                manifest = await this.manifests().persistChunkedSite(retained, manifest, request);
            }
            for (let child of [].concat(manifest.preparedRouteManifests || [])) {
                await this.transport().deploy({ manifest: child, prepareOnly: true,
                    operationKey: publication.code + ':prepare:' + child.code + ':' + String(activation.revision) }, request);
            }
        }
        try {
            return await this.transport().deploy({ manifest: manifest,
                operationKey: activation.key }, request);
        } catch (error) {
            return this.recoverCommittedDeploy(publication, manifest, request, error);
        }
    },
    /** Qualifies the original current release before offering or starting rollback. */
    assertRollbackTarget: async function (publication, request) {
        const current = await this.getOnlineVersion(publication, request);
        if (!publication.targetVersion || current?.version !== publication.targetVersion)
            throw new CLASSES.NodicsError('ERR_CMS_00116');
    },
    /** Allows a fresh retry only for a journaled scope rejection that occurred before the target transaction wrote anything. */
    canRetryRejectedRollback: async function (publication, request) {
        const trail = publication.auditTrail || [], failed = trail.at(-1), started = trail.at(-2), online = trail.at(-3);
        if (publication.state !== 'FAILED' || !Number.isSafeInteger(publication.revision) ||
            failed?.publicationCode !== publication.code || failed.revision !== publication.revision || failed.toState !== 'FAILED' ||
            failed.fromState !== 'ROLLING_BACK' || failed.details?.failureCode !== 'ERR_CMS_00116' ||
            started?.publicationCode !== publication.code || started.revision !== publication.revision - 1 ||
            started.fromState !== 'ONLINE' || started.toState !== 'ROLLING_BACK' ||
            online?.publicationCode !== publication.code || online.revision !== publication.revision - 2 || online.toState !== 'ONLINE' ||
            online.details?.version !== publication.targetVersion || online.details?.previousOnlineVersion !== publication.previousOnlineVersion ||
            !publication.previousOnlineVersion || publication.previousOnlineVersion === publication.targetVersion) return false;
        const current = await this.getOnlineVersion(publication, request);
        return current?.version === publication.targetVersion;
    },

    /** Atomically restores a previously active immutable manifest. */
    rollback: async function (publication, targetVersion, request) {
        this.assertStagedRuntime();
        if (!targetVersion) throw new CLASSES.NodicsError('CMS_PUBLICATION_ROLLBACK_UNAVAILABLE', 'Previous CMS Online manifest is unavailable');
        return this.transport().rollback({ manifestCode: targetVersion, expectedCurrentManifestCode: publication.targetVersion,
            operationKey: publication.code + ':rollback:' + String(publication.revision) }, request);
    },
    /** Removes the publication's currently active route pointers from Online delivery. */
    withdraw: async function (publication, request) {
        this.assertStagedRuntime();
        if (!publication.targetVersion) throw new CLASSES.NodicsError('CMS_PUBLICATION_WITHDRAWAL_UNAVAILABLE', 'CMS Online manifest is unavailable');
        return this.transport().withdraw({ manifestCode: publication.targetVersion,
            operationKey: publication.code + ':withdraw:' + String(publication.revision) }, request);
    }
};
