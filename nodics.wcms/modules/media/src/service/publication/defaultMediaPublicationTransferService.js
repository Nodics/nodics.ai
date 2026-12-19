/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require('crypto');

const mediaPolicy = require('../../utils/utils');
const { isCompleteGeneratedFind } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

/**
 * @module media/service/publication/DefaultMediaPublicationTransferService
 * @description Exports referenced Staged media and imports it into Online through media-owned providers.
 * @layer service
 * @owner media
 * @override Providers may replace byte transport while preserving bounded, checksum-verified, path-free payloads.
 */
module.exports = {
    /** Initializes media publication transfer. */
    init: function () { return Promise.resolve(true); },
    /** Completes media publication transfer initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Confirms the prepared evidence receiver; ordinary caller and schema access checks still apply. */
    providerRead: function (request, model) {
        return model?.moduleName === 'media' && model.schemaName === 'mediaReplicationQueue';
    },
    /** Projects stored provider failure fields before an authorized generated read or export returns. */
    providerResult: function (request, response, model) {
        return this.providerRead(request, model) && mediaPolicy.mediaProjectFailureRows(response, row => this.projectReplicationReceipt(row));
    },
    /** Returns generated-service records. */
    items: function (response) { return response && Array.isArray(response.result) ? response.result : []; },
    /** Returns effective transfer policy. */
    policy: function () { return ((CONFIG.get('media') || {}).publication || {}); },
    /** Admits each mandatory transfer bound before consulting the provider or decoding incoming content. */
    transferPolicy: function (policy = this.policy()) {
        for (const key of ['maximumAssets', 'maximumAssetBytes', 'maximumTotalBytes']) mediaPolicy.mediaPublicationLimit(policy, key);
        return policy;
    },
    /** Returns role-based production topology policy for target imports and replication. */
    topology: function () {
        let policy = this.policy();
        let topology = Object.assign({}, policy.topology || {});
        topology.policy = topology.policy || (topology.replicationEnabled ? 'PRIMARY_FIRST_WITH_DR_RECONCILIATION' : 'PRIMARY_ONLY');
        topology.activeLocationRole = mediaPolicy.mediaPolicyText(topology, 'topology', 'activeLocationRole');
        topology.replicationLocationRole = mediaPolicy.mediaPolicyText(topology, 'topology', 'replicationLocationRole');
        if (topology.activeLocationRole === topology.replicationLocationRole) throw new CLASSES.NodicsError('ERR_MED_00012', 'Media replication locations must have distinct roles');
        topology.retryDelaySeconds = mediaPolicy.mediaPolicyInteger(topology, 'topology', 'retryDelaySeconds');
        topology.maxRetryAttempts = mediaPolicy.mediaPolicyInteger(topology, 'topology', 'maxRetryAttempts');
        return topology;
    },
    /** Calculates the declared payload checksum. */
    checksum: function (buffer, algorithm) { return crypto.createHash(algorithm || 'sha256').update(buffer).digest('hex'); },
    /** Builds a stable code for target placement/replication records. */
    recordCode: function (parts) {
        return crypto.createHash('sha256').update([].concat(parts || []).map(part => String(part || '')).join('|')).digest('hex');
    },
    /** Normalizes redacted error details for operator-visible receipts. */
    errorCode: function (error) {
        return mediaPolicy.mediaFailureEvidence(error, 'MEDIA_REPLICATION_FAILED').failureCode;
    },
    /** Normalizes redacted error text without exposing provider paths or secrets. */
    errorMessage: function (error) {
        return mediaPolicy.mediaFailureEvidence(error, 'MEDIA_REPLICATION_FAILED').failureMessage;
    },
    /** Builds a request for publication evidence that must not join the caller's CMS transaction. */
    evidenceRequest: function (request, extension) {
        return Object.assign({
            tenant: request && request.tenant,
            authData: request && request.authData,
            requestId: request && request.requestId,
            correlationId: request && request.correlationId
        }, extension || {});
    },
    /** Bind the original publication and partition before consulting asynchronous receiver policy. */
    transferScope: function (request) {
        const { tenant, publicationCode, manifestCode } = request;
        const verify = () => {
            if (!tenant || request.tenant !== tenant || request.publicationCode !== publicationCode ||
                request.manifestCode !== manifestCode || [request.authData?.tenant, request.authData?.tenantCode]
                    .some(value => value !== undefined && value !== tenant))
                throw new CLASSES.NodicsError('ERR_MED_00013', 'Media transfer scope is unavailable');
        };
        verify();
        return verify;
    },
    /** Both publication paths require one acknowledged, fresh READY record before accessing storage. */
    exportRecord: async function (code, request, verify) {
        verify();
        const response = await SERVICE.DefaultMediaService.get({ tenant: request.tenant, authData: request.authData,
            query: { code, active: true, status: 'READY' }, options: { recursive: false, skipItemCache: true },
            skipcache: true, searchOptions: { limit: 2, pageSize: 2, pageNumber: 1 } });
        verify();
        const row = response?.result?.[0];
        if (!isCompleteGeneratedFind(response, 1) || !row || row.code !== code || row.active !== true ||
            row.status !== 'READY' || [row.tenant, row.tenantCode].some(value => value !== undefined && value !== request.tenant))
            throw new CLASSES.NodicsError('ERR_MED_00013', 'Exact referenced Media is unavailable');
        return row;
    },
    /** Exports only explicitly referenced READY media without provider paths or credentials. */
    exportReferenced: async function (mediaCodes, request) {
        const verify = this.transferScope(request);
        const codes = Array.from(new Set([].concat(mediaCodes || []).filter(Boolean)));
        if (codes.some(code => typeof code !== 'string' || !code.trim()))
            throw new CLASSES.NodicsError('ERR_MED_00012', 'Invalid Media publication asset selection');
        const policy = this.policy();
        const retained = SERVICE.DefaultMediaRetainedPublicationService;
        const current = await mediaPolicy.mediaRetainedPublicationEnabled(request, policy, retained);
        verify();
        if (current) return this.exportCurrentReferenced(codes, request);
        this.transferPolicy(policy);
        codes.sort();
        if (codes.length > policy.maximumAssets) throw new CLASSES.NodicsError('ERR_MED_00012', 'Media publication asset boundary exceeded');
        let assets = [];
        let total = 0;
        for (let code of codes) {
            const media = await this.exportRecord(code, request, verify);
            const maximumAsset = Math.min(policy.maximumAssetBytes, policy.maximumTotalBytes - total);
            if (maximumAsset < 1) throw new CLASSES.NodicsError('ERR_MED_00012', 'Media publication total boundary exceeded');
            let buffer = await SERVICE.DefaultMediaStorageProviderRegistryService.read({ tenant: request.tenant,
                providerCode: media.providerCode, storageKey: media.storageKey, maximumBytes: maximumAsset });
            verify();
            if (!Buffer.isBuffer(buffer) || buffer.length > maximumAsset) throw new CLASSES.NodicsError('ERR_MED_00012', 'Media publication byte boundary exceeded');
            let algorithm = media.checksumAlgorithm || 'sha256';
            if (!media.checksum || this.checksum(buffer, algorithm) !== media.checksum) {
                throw new CLASSES.NodicsError('ERR_MED_00014', 'Referenced media checksum validation failed');
            }
            total += buffer.length;
            assets.push({ code: media.code, name: media.name, description: media.description, folderCode: media.folderCode,
                formatCode: media.formatCode, originalFileName: media.originalFileName, mimeType: media.mimeType,
                sizeBytes: buffer.length, checksum: media.checksum, checksumAlgorithm: algorithm, access: media.access,
                businessPurpose: media.businessPurpose, ownerType: media.ownerType, enterpriseCode: media.enterpriseCode,
                ownerReference: media.ownerReference, reusable: media.reusable === true,
                publicationCode: request.publicationCode, manifestCode: request.manifestCode,
                contentBase64: buffer.toString('base64') });
        }
        return assets;
    },
    /** Pins qualified CURRENT metadata and verifies exact bytes plus unchanged full retained projection without fabricating legacy versions. */
    exportCurrentReferenced: async function (mediaCodes, request) {
        const verify = this.transferScope(request);
        const retained = SERVICE.DefaultMediaRetainedPublicationService;
        if (!retained) throw new CLASSES.NodicsError('ERR_MED_00014', 'Qualified Media export owner is unavailable');
        await retained.assertScope(request, 'STAGED');
        retained.assertVersionedSource(request);
        const policy = this.transferPolicy();
        await retained.transactionScope(request);
        const codes = Array.from(new Set([].concat(mediaCodes || []).filter(Boolean))).sort();
        if (codes.length > policy.maximumAssets || codes.some(code => typeof code !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,191}$/.test(code))) {
            throw new CLASSES.NodicsError('ERR_MED_00012', 'Invalid Media publication asset selection');
        }
        const assets = [];
        let total = 0;
        for (const code of codes) {
            const media = await this.exportRecord(code, request, verify);
            const asset = retained.project(media);
            if (!Number.isSafeInteger(asset.versionId) || asset.versionId < 0) {
                throw new CLASSES.NodicsError('ERR_MED_00014', 'Exact current referenced Media version is unavailable');
            }
            const remaining = Math.min(policy.maximumAssetBytes, policy.maximumTotalBytes - total);
            if (remaining < 1) throw new CLASSES.NodicsError('ERR_MED_00012', 'Media publication total boundary exceeded');
            const buffer = await SERVICE.DefaultMediaStorageProviderRegistryService.read({ tenant: request.tenant,
                providerCode: media.providerCode, storageKey: media.storageKey, maximumBytes: remaining });
            verify();
            if (!Buffer.isBuffer(buffer) || buffer.length > remaining) throw new CLASSES.NodicsError('ERR_MED_00012', 'Media publication total or asset boundary exceeded');
            retained.validateBytes(asset, buffer);
            const fresh = await this.exportRecord(code, request, verify);
            if (fresh.providerCode !== media.providerCode || fresh.storageKey !== media.storageKey ||
                retained.digest(retained.project(fresh)) !== retained.digest(asset)) {
                throw new CLASSES.NodicsError('ERR_MED_00014', 'Referenced Media changed during exact export');
            }
            total += buffer.length;
            assets.push({ ...asset, publicationCode: request.publicationCode, manifestCode: request.manifestCode,
                contentBase64: buffer.toString('base64') });
        }
        return assets;
    },
    /** Persists physical-placement evidence when the generated placement service is available. */
    savePlacement: async function (media, asset, role, request, status, evidence) {
        if (!SERVICE.DefaultMediaPlacementService || typeof SERVICE.DefaultMediaPlacementService.save !== 'function' || !media) return undefined;
        let topology = this.topology();
        let code = this.recordCode([asset.code, asset.checksum, role, asset.manifestCode || request.manifestCode || request.correlationId]);
        let model = { code: code, active: true, mediaCode: asset.code, mediaChecksum: asset.checksum,
            checksumAlgorithm: asset.checksumAlgorithm || 'sha256', targetRole: role,
            providerCode: media.providerCode, storageKey: media.storageKey, relativePath: media.relativePath,
            fullPath: media.fullPath, url: media.url, accessUrl: media.accessUrl,
            publicationCode: asset.publicationCode || request.publicationCode,
            manifestCode: asset.manifestCode || request.manifestCode,
            topologyCode: topology.topologyCode, status: status || 'ACTIVE',
            evidence: Object.assign({ correlationId: request.correlationId || request.requestId,
                operationKey: request.publicationOperationKey }, evidence || {}) };
        try {
            let response = await SERVICE.DefaultMediaPlacementService.save(this.evidenceRequest(request, {
                tenant: request.tenant, authData: request.authData, query: { code: code }, model: model
            }));
            if (!response || response.success === false || response.acknowledged === false ||
                response.error || response.errors?.length || /^ERR_/.test(response.code || '')) throw response;
            return response && Array.isArray(response.result) ? response.result[0] : model;
        } catch (error) {
            this.LOG.warn('Media placement evidence could not be saved', { placementCode: code, failureCode: this.errorCode(error) });
            return undefined;
        }
    },
    /** Retains stored retry evidence while safely projecting historical provider diagnostics. */
    projectReplicationReceipt: function (receipt) {
        if (!Object.hasOwn(receipt, 'failureCode') && !Object.hasOwn(receipt, 'failureMessage')) return receipt;
        return { ...receipt, ...mediaPolicy.mediaFailureEvidence({ code: receipt.failureCode }, 'MEDIA_REPLICATION_FAILED') };
    },
    /** Records a durable replication obligation when the replication target cannot be synchronized now. */
    recordReplicationFailure: async function (asset, activeMedia, request, error) {
        if (!SERVICE.DefaultMediaReplicationQueueService || typeof SERVICE.DefaultMediaReplicationQueueService.save !== 'function') return undefined;
        let topology = this.topology();
        let retryCount = Number(request.retryCount || 0);
        let delay = topology.retryDelaySeconds;
        let code = this.recordCode([asset.code, asset.checksum, asset.manifestCode || request.manifestCode || request.correlationId,
            topology.activeLocationRole, topology.replicationLocationRole]);
        let model = { code: code, active: true, mediaCode: asset.code, mediaChecksum: asset.checksum,
            checksumAlgorithm: asset.checksumAlgorithm || 'sha256',
            ownerModule: asset.ownerModule || request.ownerModule,
            ownerType: asset.ownerType,
            ownerReference: asset.ownerReference,
            publicationType: asset.publicationType || request.publicationType,
            publicationCode: asset.publicationCode || request.publicationCode,
            manifestCode: asset.manifestCode || request.manifestCode,
            activeLocationRole: topology.activeLocationRole,
            replicationLocationRole: topology.replicationLocationRole,
            activeProviderCode: activeMedia && activeMedia.providerCode || topology.activeProviderCode,
            replicationProviderCode: topology.replicationProviderCode,
            sourceStorageKey: activeMedia && activeMedia.storageKey,
            failureCode: this.errorCode(error), failureMessage: this.errorMessage(error),
            retryCount: retryCount,
            nextRetryAt: new Date(Date.now() + delay * 1000),
            status: retryCount >= topology.maxRetryAttempts ? 'REPLICATION_ESCALATED' : 'REPLICATION_RETRY_SCHEDULED',
            evidence: { correlationId: request.correlationId || request.requestId,
                operationKey: request.publicationOperationKey,
                publicationPolicy: topology.policy,
                recordedAt: new Date().toISOString() } };
        let response = await SERVICE.DefaultMediaReplicationQueueService.save(this.evidenceRequest(request, {
            tenant: request.tenant, authData: request.authData, query: { code: code }, model: model
        }));
        return this.projectReplicationReceipt(this.items(response)[0] || model);
    },
    /** Marks one replication obligation synchronized after a successful target placement. */
    markReplicationSynchronized: async function (asset, replicationMedia, request) {
        if (!SERVICE.DefaultMediaReplicationQueueService || typeof SERVICE.DefaultMediaReplicationQueueService.save !== 'function') return undefined;
        let topology = this.topology();
        let code = this.recordCode([asset.code, asset.checksum, asset.manifestCode || request.manifestCode || request.correlationId,
            topology.activeLocationRole, topology.replicationLocationRole]);
        let model = { code: code, active: true, mediaCode: asset.code, mediaChecksum: asset.checksum,
            checksumAlgorithm: asset.checksumAlgorithm || 'sha256',
            ownerModule: asset.ownerModule || request.ownerModule,
            ownerType: asset.ownerType,
            ownerReference: asset.ownerReference,
            publicationType: asset.publicationType || request.publicationType,
            publicationCode: asset.publicationCode || request.publicationCode,
            manifestCode: asset.manifestCode || request.manifestCode,
            activeLocationRole: topology.activeLocationRole,
            replicationLocationRole: topology.replicationLocationRole,
            activeProviderCode: topology.activeProviderCode,
            replicationProviderCode: replicationMedia && replicationMedia.providerCode || topology.replicationProviderCode,
            targetStorageKey: replicationMedia && replicationMedia.storageKey,
            retryCount: Number(request.retryCount || 0),
            status: 'REPLICATION_SYNCHRONIZED',
            evidence: { correlationId: request.correlationId || request.requestId,
                operationKey: request.publicationOperationKey,
                synchronizedAt: new Date().toISOString() } };
        let response = await SERVICE.DefaultMediaReplicationQueueService.save(this.evidenceRequest(request, {
            tenant: request.tenant, authData: request.authData, query: { code: code }, model: model
        }));
        return this.projectReplicationReceipt(this.items(response)[0] || model);
    },
    /** Stores one physical target copy without changing the logical Online media identity. */
    storePlacementCopy: async function (asset, buffer, request, providerCode, sourceMedia) {
        const size = Buffer.isBuffer(buffer) ? buffer.length : asset.sizeBytes;
        const maximum = mediaPolicy.mediaPublicationLimit(this.policy(), 'maximumAssetBytes');
        if (!Number.isSafeInteger(size) || size < 1 || size > maximum || (!buffer && !sourceMedia?.storageKey)) {
            throw new CLASSES.NodicsError('ERR_MED_00012', 'Media placement size or source is unavailable');
        }
        let storage = await SERVICE.DefaultMediaStorageProviderRegistryService.transfer({ tenant: request.tenant,
            authData: request.authData, enterpriseCode: asset.enterpriseCode, targetProviderCode: providerCode,
            sourceProviderCode: sourceMedia && sourceMedia.providerCode,
            sourceStorageKey: sourceMedia && sourceMedia.storageKey,
            folderCode: asset.folderCode || 'default', formatCode: asset.formatCode || 'original',
            mediaCode: sourceMedia?.retained ? this.recordCode([asset.code, asset.manifestCode]) : asset.code,
            fileName: asset.originalFileName, originalFileName: asset.originalFileName,
            mimeType: asset.mimeType, sizeBytes: size, maximumBytes: size, buffer: buffer });
        return Object.assign({ code: asset.code, checksum: asset.checksum, checksumAlgorithm: asset.checksumAlgorithm,
            folderCode: asset.folderCode, formatCode: asset.formatCode }, storage);
    },
    /** Keep legacy CMS attribution deterministic without granting cross-owner reuse by omission. */
    publicationOwnership: function (asset) {
        return {
            enterpriseCode: asset.enterpriseCode,
            businessPurpose: asset.businessPurpose || 'CMS_PUBLICATION',
            ownerType: asset.ownerType || 'CMS_PUBLICATION_ASSET',
            ownerReference: asset.ownerReference || asset.checksum,
            reusable: asset.reusable === true
        };
    },
    /** Require the same Online owner before reusing bytes or refreshing an existing locator. */
    onlineAsset: async function (asset, request, verify) {
        verify();
        const response = await SERVICE.DefaultMediaService.get({ tenant: request.tenant, authData: request.authData,
            query: { code: asset.code }, options: { recursive: false, skipItemCache: true },
            searchOptions: { pageSize: 2, pageNumber: 1 } });
        verify();
        if (!isCompleteGeneratedFind(response, 1))
            throw new CLASSES.NodicsError('ERR_MED_00015', 'Online media identity conflict');
        const row = response.result[0];
        if (!row) return;
        const owner = this.publicationOwnership(asset);
        // Older unversioned CMS assets use the checksum of their own version as the owner reference.
        if (!asset.ownerReference && owner.ownerType === 'CMS_PUBLICATION_ASSET') owner.ownerReference = row.checksum;
        if (row.code !== asset.code || row.active !== true || row.status !== 'READY' ||
            [row.tenant, row.tenantCode].some(value => value !== undefined && value !== request.tenant) ||
            Object.entries(owner).some(([key, value]) => row[key] !== value))
            throw new CLASSES.NodicsError('ERR_MED_00015', 'Online Media ownership conflict');
        if (row.checksum !== asset.checksum && row.legalHold === true)
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Media legal hold blocks re-upload');
        return row;
    },
    /** Imports path-free assets idempotently; Online generates its own provider locator. */
    importReferenced: async function (assets, request) {
        let policy = this.transferPolicy();
        assets = [].concat(assets || []);
        if (assets.length > policy.maximumAssets) throw new CLASSES.NodicsError('ERR_MED_00012', 'Media publication asset boundary exceeded');
        const verify = this.transferScope(request);
        const selected = assets.map(asset => ({ ...asset }));
        const imported = [];
        let total = 0;
        for (const asset of selected) {
            const remaining = Math.min(policy.maximumAssetBytes, policy.maximumTotalBytes - total);
            if (typeof asset.code !== 'string' || !asset.code.trim() || typeof asset.contentBase64 !== 'string' || asset.contentBase64.length > 4 * Math.ceil(remaining / 3) ||
                !Number.isSafeInteger(Number(asset.sizeBytes)) || Number(asset.sizeBytes) < 1 || Number(asset.sizeBytes) > remaining) {
                throw new CLASSES.NodicsError('ERR_MED_00014', 'Published media payload exceeds its declared boundary');
            }
            let buffer = Buffer.from(asset.contentBase64, 'base64');
            total += buffer.length;
            if (!buffer.length || buffer.length !== Number(asset.sizeBytes) ||
                buffer.length > policy.maximumAssetBytes ||
                total > policy.maximumTotalBytes ||
                this.checksum(buffer, asset.checksumAlgorithm) !== asset.checksum) {
                throw new CLASSES.NodicsError('ERR_MED_00014', 'Published media payload integrity validation failed');
            }
            const existing = await this.onlineAsset(asset, request, verify);
            verify();
            const reusedExisting = existing?.checksum === asset.checksum;
            const owner = this.publicationOwnership(asset);
            const activeMedia = reusedExisting ? existing : await SERVICE.DefaultMediaUploadService.upload({ tenant: request.tenant, authData: request.authData,
                providerCode: this.topology().activeProviderCode || request.providerCode,
                mediaCode: asset.code, name: asset.name,
                description: asset.description, folderCode: asset.folderCode, formatCode: asset.formatCode,
                ...owner,
                retentionUntil: asset.retentionUntil || new Date(Date.now() + mediaPolicy.mediaPolicyInteger(policy, 'publication', 'retentionDays', 0) * 86400000),
                files: [{ fieldName: 'publication', originalFileName: asset.originalFileName,
                    mimeType: asset.mimeType, sizeBytes: buffer.length, buffer: buffer }] });
            verify();
            if (activeMedia?.code !== asset.code || activeMedia.checksum !== asset.checksum ||
                [activeMedia.tenant, activeMedia.tenantCode].some(value => value !== undefined && value !== request.tenant) ||
                Object.entries(owner).some(([key, value]) => activeMedia[key] !== value))
                throw new CLASSES.NodicsError('ERR_MED_00015', 'Online Media ownership was not confirmed');
            imported.push(activeMedia);
            await this.savePlacement(activeMedia, asset, this.topology().activeLocationRole, request, 'ACTIVE', { reusedExisting });
            verify();
            await this.replicateAsset(asset, buffer, activeMedia, request);
            verify();
        }
        return imported;
    },
    /** Attempts replication and records a durable retry obligation when it cannot complete. */
    replicateAsset: async function (asset, buffer, activeMedia, request) {
        let topology = this.topology();
        if (topology.replicationEnabled !== true && topology.policy !== 'PRIMARY_FIRST_WITH_DR_RECONCILIATION' &&
            topology.policy !== 'STRICT_PROD_WITH_DR') return undefined;
        if (!topology.replicationProviderCode) {
            let error = new CLASSES.NodicsError('ERR_MED_00021', 'Media replication provider is not configured');
            let queued = await this.recordReplicationFailure(asset, activeMedia, request, error);
            if (topology.strictReplication === true || topology.policy === 'STRICT_PROD_WITH_DR') throw error;
            return queued;
        }
        try {
            let replicationMedia = await this.storePlacementCopy(asset, buffer, request, topology.replicationProviderCode, activeMedia);
            if (activeMedia?.retained) {
                const replica = await SERVICE.DefaultMediaStorageProviderRegistryService.read({
                    providerCode: replicationMedia.providerCode, storageKey: replicationMedia.storageKey,
                    maximumBytes: buffer.length
                });
                if (replica.length !== buffer.length || this.checksum(replica, asset.checksumAlgorithm) !== asset.checksum) {
                    throw new CLASSES.NodicsError('ERR_MED_00014', 'Retained Media replica bytes failed integrity validation');
                }
            }
            const placement = await this.savePlacement(replicationMedia, asset, topology.replicationLocationRole, request,
                'REPLICATION_SYNCHRONIZED', { sourceProviderCode: activeMedia && activeMedia.providerCode });
            if (activeMedia?.retained) {
                if (!placement?.code || !SERVICE.DefaultMediaPublicationReceiptService) {
                    throw new CLASSES.NodicsError('ERR_MED_00024', 'Retained replica placement or receipt evidence is unavailable');
                }
                await SERVICE.DefaultMediaArtifactPublicationService.recordReceipt(this.evidenceRequest(request, {
                    receiptType: 'REPLICATION_RECEIPT', status: 'ACCEPTED',
                    targetRuntimeRole: topology.replicationLocationRole,
                    mediaCode: asset.code, checksum: asset.checksum, publicationCode: asset.publicationCode,
                    manifestCode: asset.manifestCode, evidence: { placementCode: placement.code, providerCode: replicationMedia.providerCode }
                }));
            }
            return this.markReplicationSynchronized(asset, replicationMedia, request);
        } catch (error) {
            let queued = await this.recordReplicationFailure(asset, activeMedia, request, error);
            if (topology.strictReplication === true || topology.policy === 'STRICT_PROD_WITH_DR') {
                const failure = new CLASSES.NodicsError('ERR_MED_00022', this.errorMessage(error));
                failure.code = this.errorCode(error);
                throw failure;
            }
            return queued;
        }
    },
    /** Distinguishes a retained Online manifest from generic transfer manifests on the same runtime. */
    usesRetainedReplication: async function (manifestCode, request) {
        const policy = this.policy();
        if (policy.runtimeRole !== 'ONLINE' || !/^[a-f0-9]{64}$/.test(manifestCode || '')) return false;
        const manifests = SERVICE.DefaultMediaRetainedPublicationService;
        if (!await mediaPolicy.mediaRetainedPublicationEnabled(request, policy, manifests)) return false;
        const manifest = await manifests.one(SERVICE.DefaultMediaTransferManifestService, { code: manifestCode }, request);
        return Boolean(manifest?.artifacts?.asset);
    },
    /** Resolves and verifies the exact retained revision before copying or retrying its bytes. */
    replicateRetainedAsset: async function (identity, request) {
        const retry = { ...request, retryCount: Number(request.retryCount || 0) + 1 };
        let retained;
        try {
            retained = await SERVICE.DefaultMediaPublicationTargetService.resolveDelivery(identity.code, request);
            if (!identity.manifestCode || retained.manifestCode !== identity.manifestCode ||
                retained.media.checksum !== identity.checksum) {
                throw new CLASSES.NodicsError('ERR_MED_00014', 'Active retained Media differs from the requested replica revision');
            }
        } catch (error) {
            return this.recordReplicationFailure(identity, undefined, retry, error);
        }
        const asset = { ...identity, ...retained.media, manifestCode: retained.manifestCode };
        return this.replicateAsset(asset, retained.buffer, { retained: true }, retry);
    },
    /** Replays replication for approved package assets through governed provider APIs. */
    reconcileReplication: async function (assets, request) {
        let topology = this.topology();
        assets = [].concat(assets || []);
        let result = { scanned: assets.length, synchronized: 0, queued: 0, skipped: 0, escalated: 0,
            status: 'REPLICATION_RECONCILIATION_COMPLETE' };
        if (topology.replicationEnabled !== true && topology.policy !== 'PRIMARY_FIRST_WITH_DR_RECONCILIATION' &&
            topology.policy !== 'STRICT_PROD_WITH_DR') {
            result.status = 'REPLICATION_DISABLED';
            result.skipped = assets.length;
            return result;
        }
        for (let asset of assets) {
            const manifestCode = asset.manifestCode || request.manifestCode;
            if (await this.usesRetainedReplication(manifestCode, request)) {
                const outcome = await this.replicateRetainedAsset({ ...asset, manifestCode }, request);
                if (outcome?.status === 'REPLICATION_SYNCHRONIZED') result.synchronized += 1;
                else if (outcome?.status === 'REPLICATION_ESCALATED') result.escalated += 1;
                else if (outcome) result.queued += 1;
                else result.skipped += 1;
                continue;
            }
            let existing = this.items(await SERVICE.DefaultMediaService.get({ tenant: request.tenant, authData: request.authData,
                query: { code: asset.code, checksum: asset.checksum }, searchOptions: { pageSize: 2, pageNumber: 1 } }));
            if (existing.length !== 1) {
                await this.recordReplicationFailure(asset, undefined, request,
                    new CLASSES.NodicsError('ERR_MED_00013', 'Active media is unavailable for replication replay'));
                result.queued += 1;
                continue;
            }
            let activeMedia = existing[0];
            let buffer = Buffer.from(String(asset.contentBase64 || ''), 'base64');
            if (!buffer.length && activeMedia.providerCode && activeMedia.storageKey &&
                SERVICE.DefaultMediaStorageProviderRegistryService &&
                typeof SERVICE.DefaultMediaStorageProviderRegistryService.read === 'function') {
                buffer = await SERVICE.DefaultMediaStorageProviderRegistryService.read({ tenant: request.tenant, authData: request.authData, providerCode: activeMedia.providerCode,
                    storageKey: activeMedia.storageKey, maximumBytes: Number(asset.sizeBytes || 0) || undefined });
            }
            if (!buffer.length || buffer.length !== Number(asset.sizeBytes) ||
                this.checksum(buffer, asset.checksumAlgorithm) !== asset.checksum) {
                let queued = await this.recordReplicationFailure(asset, activeMedia, request,
                    new CLASSES.NodicsError('ERR_MED_00014', 'Published media payload integrity validation failed'));
                if (queued && queued.status === 'REPLICATION_ESCALATED') result.escalated += 1;
                else result.queued += 1;
                continue;
            }
            let replay = await this.replicateAsset(asset, buffer, activeMedia, Object.assign({}, request, {
                retryCount: Number(request.retryCount || 0) + 1
            }));
            if (replay && replay.status === 'REPLICATION_SYNCHRONIZED') result.synchronized += 1;
            else if (replay && replay.status === 'REPLICATION_ESCALATED') result.escalated += 1;
            else if (replay) result.queued += 1;
            else result.skipped += 1;
        }
        if (result.escalated) result.status = 'REPLICATION_ESCALATED';
        else if (result.queued) result.status = 'REPLICATION_RETRY_SCHEDULED';
        return result;
    },
    /** Retries due generic media replication obligations without assuming CMS ownership. */
    retryPendingReplication: async function (request) {
        if (!SERVICE.DefaultMediaReplicationQueueService || typeof SERVICE.DefaultMediaReplicationQueueService.get !== 'function') {
            throw new CLASSES.NodicsError('ERR_MED_00024', 'Media replication queue service is unavailable');
        }
        let statuses = request.statuses || ['REPLICATION_PENDING', 'REPLICATION_FAILED', 'REPLICATION_RETRY_SCHEDULED'];
        let maximum = mediaPolicy.mediaOperationalPageSize(request.batchSize);
        let now = request.now ? new Date(request.now) : new Date();
        let response = await SERVICE.DefaultMediaReplicationQueueService.get({ tenant: request.tenant, authData: request.authData,
            query: { active: true, status: { $in: statuses }, $or: [{ nextRetryAt: { $lte: now } }, { nextRetryAt: { $exists: false } }] },
            searchOptions: { pageNumber: 1, pageSize: maximum } });
        if (!mediaPolicy.mediaPageConfirmed(response, response?.result, maximum)) throw new CLASSES.NodicsError('ERR_MED_00024', 'Media replication queue read could not be confirmed');
        let rows = response.result;
        let result = { scanned: rows.length, synchronized: 0, queued: 0, skipped: 0, escalated: 0,
            status: 'MEDIA_REPLICATION_RETRY_COMPLETE' };
        for (let row of rows) {
            if (await this.usesRetainedReplication(row.manifestCode, request)) {
                const topology = this.topology();
                if (row.replicationProviderCode !== topology.replicationProviderCode ||
                    row.replicationLocationRole !== topology.replicationLocationRole ||
                    row.activeLocationRole !== topology.activeLocationRole) {
                    result.skipped += 1;
                    continue;
                }
                const outcome = await this.replicateRetainedAsset({
                    code: row.mediaCode, checksum: row.mediaChecksum, checksumAlgorithm: row.checksumAlgorithm,
                    ownerModule: row.ownerModule, ownerType: row.ownerType, ownerReference: row.ownerReference,
                    publicationType: row.publicationType, publicationCode: row.publicationCode, manifestCode: row.manifestCode
                }, { ...request, retryCount: row.retryCount });
                if (outcome?.status === 'REPLICATION_SYNCHRONIZED') result.synchronized += 1;
                else if (outcome?.status === 'REPLICATION_ESCALATED') result.escalated += 1;
                else if (outcome) result.queued += 1;
                else result.skipped += 1;
                continue;
            }
            const page = await SERVICE.DefaultMediaService.get({ tenant: request.tenant, authData: request.authData,
                query: { code: row.mediaCode, checksum: row.mediaChecksum }, skipcache: true,
                options: { skipItemCache: true }, searchOptions: { pageSize: 2, pageNumber: 1 } });
            const active = page?.result;
            if (!mediaPolicy.mediaPageConfirmed(page, active, 1, true) || active.some(asset =>
                asset?.code !== row.mediaCode || asset.checksum !== row.mediaChecksum ||
                asset.tenant !== undefined && asset.tenant !== request.tenant ||
                asset.ownerType && row.ownerType && asset.ownerType !== row.ownerType ||
                asset.ownerReference && row.ownerReference && asset.ownerReference !== row.ownerReference))
                throw new CLASSES.NodicsError('ERR_MED_00024', 'Active media for replication could not be confirmed');
            if (active.length !== 1 || !active[0].storageKey) {
                let missingAsset = { code: row.mediaCode, checksum: row.mediaChecksum, checksumAlgorithm: row.checksumAlgorithm,
                    ownerModule: row.ownerModule, ownerType: row.ownerType, ownerReference: row.ownerReference,
                    publicationType: row.publicationType, publicationCode: row.publicationCode, manifestCode: row.manifestCode };
                let queued = await this.recordReplicationFailure(missingAsset, undefined, Object.assign({}, request, {
                    retryCount: Number(row.retryCount || 0) + 1
                }), new CLASSES.NodicsError('ERR_MED_00013', 'Active media is unavailable for generic replication retry'));
                if (queued && queued.status === 'REPLICATION_ESCALATED') result.escalated += 1;
                else result.queued += 1;
                continue;
            }
            let media = active[0];
            let asset = { code: row.mediaCode, name: media.name, description: media.description,
                folderCode: media.folderCode, formatCode: media.formatCode, originalFileName: media.originalFileName,
                mimeType: media.mimeType, sizeBytes: media.sizeBytes, checksum: row.mediaChecksum,
                checksumAlgorithm: row.checksumAlgorithm || media.checksumAlgorithm || 'sha256',
                access: media.access, businessPurpose: media.businessPurpose, ownerModule: row.ownerModule,
                ownerType: row.ownerType || media.ownerType, ownerReference: row.ownerReference || media.ownerReference,
                publicationType: row.publicationType, publicationCode: row.publicationCode, manifestCode: row.manifestCode };
            try {
                let target = await this.storePlacementCopy(asset, undefined, request,
                    row.replicationProviderCode || this.topology().replicationProviderCode, {
                        providerCode: row.activeProviderCode || media.providerCode,
                        storageKey: row.sourceStorageKey || media.storageKey
                    });
                await this.savePlacement(target, asset, row.replicationLocationRole || this.topology().replicationLocationRole,
                    request, 'REPLICATION_SYNCHRONIZED', { sourceProviderCode: row.activeProviderCode || media.providerCode });
                let synchronized = await this.markReplicationSynchronized(asset, target, Object.assign({}, request, {
                    retryCount: Number(row.retryCount || 0) + 1
                }));
                if (synchronized && synchronized.status === 'REPLICATION_SYNCHRONIZED') result.synchronized += 1;
                else result.skipped += 1;
            } catch (error) {
                let queued = await this.recordReplicationFailure(asset, media, Object.assign({}, request, {
                    retryCount: Number(row.retryCount || 0) + 1
                }), error);
                if (queued && queued.status === 'REPLICATION_ESCALATED') result.escalated += 1;
                else result.queued += 1;
            }
        }
        if (result.escalated) result.status = 'MEDIA_REPLICATION_RETRY_ESCALATED';
        else if (result.queued) result.status = 'MEDIA_REPLICATION_RETRY_SCHEDULED';
        return result;
    },
    /** Deletes only expired Online copies owned by publication and absent from the CMS protected reference set. */
    collectGarbage: async function (request) {
        if (SERVICE.DefaultMediaLifecycleCoordinationService) await SERVICE.DefaultMediaLifecycleCoordinationService.assertPhysicalCleanup(request);
        let policy = this.policy();
        let protectedCodes = new Set([].concat(request.protectedMediaCodes || []).filter(Boolean));
        let maximum = mediaPolicy.mediaPolicyInteger(policy, 'publication', 'garbageCollectionBatchSize');
        let response = await SERVICE.DefaultMediaService.get({ tenant: request.tenant, authData: request.authData,
            query: { businessPurpose: 'CMS_PUBLICATION', status: 'READY' }, searchOptions: { pageNumber: 1, pageSize: maximum + 1 } });
        const rows = response?.result;
        if (!mediaPolicy.mediaPageConfirmed(response, rows, maximum, true)) throw new CLASSES.NodicsError('ERR_MED_00020', 'Published media garbage collection batch boundary exceeded');
        const now = new Date(mediaPolicy.mediaRetentionClock(request.now));
        let result = { scanned: rows.length, protected: 0, retained: 0, deleted: 0, deletedMediaCodes: [] };
        for (let media of rows) {
            if (protectedCodes.has(media.code)) { result.protected += 1; continue; }
            const elapsed = mediaPolicy.mediaTimestamp(media.retentionUntil) <= now.getTime();
            if (media.legalHold === true || !elapsed) {
                result.retained += 1; continue;
            }
            if (request.dryRun === true) { result.retained += 1; continue; }
            const receipt = await SERVICE.DefaultMediaLifecycleCoordinationService.deleteExpired({ tenant: request.tenant,
                authData: request.authData, mediaCode: media.code, now: now, businessPurpose: 'CMS_PUBLICATION',
                version: media.version, checksum: media.checksum });
            if (receipt?.deleted !== true || receipt.mediaCode !== media.code || receipt.error || receipt.success === false)
                throw new CLASSES.NodicsError('ERR_MED_00019', 'Published Media removal was not confirmed for the selected asset.');
            result.deleted += 1;
            result.deletedMediaCodes.push(media.code);
        }
        return result;
    }
};
