/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require('crypto');

const mediaBounds = require('../../utils/utils');

/**
 * @module media/service/publication/DefaultMediaRetainedPublicationService
 * @description Retains exact Media metadata and bytes in existing transfer manifests and storage providers.
 * @layer service
 * @owner media
 * @override Extend metadata projection through this service; preserve digest, scope, byte retention and transaction guarantees.
 */
const { isCompleteGeneratedFind, confirmedGeneratedInsertRow } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

module.exports = {
    /** Recognizes the only retained mode supported by Media publication. */
    isRetainedPublication: function (entries) {
        return Array.isArray(entries) && entries.length === 1 && entries[0] === 'RETAINED';
    },
    /** Returns effective Media publication policy. */
    policy: function () { return (CONFIG.get('media') || {}).publication || {}; },
    /** Produces a bounded owner error without leaking storage locators. */
    invalid: function (message) { return new CLASSES.NodicsError('ERR_MED_00014', message); },
    /** Admits the exact retained Media mode on a participating publication receiver. */
    validateRetainedPublicationSelection: function ({ entries }) {
        const role = CONFIG.get('runtimeRole')?.publication;
        return ['STAGED', 'ONLINE'].includes(role) && this.policy().runtimeRole === role && this.isRetainedPublication(entries);
    },
    /** Reads the exact deployment selection before choosing a retained or ordinary Media path. */
    isEnabled: async function (request) {
        const policy = this.policy();
        if (typeof NODICS === 'undefined' || !NODICS.getModule?.('media')) return policy.versionProviderEnabled === true;
        const role = CONFIG.get('runtimeRole')?.publication;
        if (!['STAGED', 'ONLINE'].includes(role) && !['STAGED', 'ONLINE'].includes(policy.runtimeRole))
            return policy.versionProviderEnabled === true;
        const tenant = request?.tenant;
        if (!tenant || (request.authData?.tenant !== undefined && request.authData.tenant !== tenant))
            throw this.invalid('Media publication tenant is unavailable');
        try {
            const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
            const scope = owner.scope(tenant, 'media', 'retainedPublication');
            const approval = await owner.read(scope);
            if (tenant !== request.tenant || owner.scope(tenant, 'media', 'retainedPublication').code !== scope.code)
                throw new Error('Media selection changed');
            // A participating receiver always protects its own content, including a newly placed Enterprise.
            const current = CONFIG.get('media')?.publication;
            const local = CONFIG.get('media', tenant)?.publication;
            if (scope.receiver.publication !== role || role !== policy.runtimeRole || current?.runtimeRole !== role ||
                (local?.runtimeRole != null && local.runtimeRole !== policy.runtimeRole)) throw new Error();
            if ([current.versionProviderEnabled, local?.versionProviderEnabled].every(value => value == null || value === true) &&
                (approval === undefined || (approval.status === 'APPROVED' && this.isRetainedPublication(approval.entries)))) return true;
        } catch (_) {
            throw this.invalid('Media retained publication selection is unavailable');
        }
        // Never switch to mutable reads or physical purge after a decision is revoked.
        throw this.invalid('Media retained publication is disabled for this scope');
    },
    /** Requires an explicit tenant and current qualification for internal publication operations. */
    assertScope: async function (request, role) {
        if (!request || typeof request.tenant !== 'string' || !request.tenant.trim() ||
            (role && this.policy().runtimeRole !== role) || !await this.isEnabled(request)) {
            throw this.invalid('Media retained publication is not qualified for this scope');
        }
    },
    /** Checks the existing transaction authority before allocating retained storage. */
    transactionScope: async function (request) {
        await this.assertScope(request);
        let service = SERVICE.DefaultDatabaseTransactionService;
        let scope = { tenant: request.tenant, moduleName: mediaBounds.mediaPolicyText(this.policy(), 'publication', 'transactionModuleName') };
        let capabilities = service && service.capabilities(scope);
        if (!capabilities || capabilities.multiRecordAtomic !== true || capabilities.contextPropagation !== true) {
            throw this.invalid('Media publication requires atomic transaction context propagation');
        }
        return scope;
    },
    /** Delegates atomic evidence writes to the existing provider-neutral database authority. */
    transaction: async function (request, work) {
        let scope = await this.transactionScope(request);
        return SERVICE.DefaultDatabaseTransactionService.execute(scope,
            transactionContext => work(Object.assign({}, request, { transactionContext })));
    },
    /** Reads one unambiguous record through its generated owner service. */
    one: async function (service, query, request) {
        const tenant = request.tenant;
        const response = await service.get({ tenant, authData: request.authData, options: { recursive: false, skipItemCache: true },
            transactionContext: request.transactionContext, query, searchOptions: { pageSize: 2, pageNumber: 1 } });
        const row = response?.result?.[0];
        if (request.tenant !== tenant || !isCompleteGeneratedFind(response, 1) ||
            (row && (row.tenant !== undefined && row.tenant !== tenant || Object.keys(query).some(field => row[field] !== query[field]))))
            throw this.invalid('Ambiguous Media publication evidence');
        return response.result[0];
    },
    /** Canonicalizes JSON metadata for exact identity independent of field order. */
    canonical: function (value) {
        if (Array.isArray(value)) return value.map(item => this.canonical(item));
        if (value && typeof value === 'object') return Object.keys(value).sort().reduce((result, key) => {
            if (value[key] !== undefined) result[key] = this.canonical(value[key]);
            return result;
        }, {});
        return value;
    },
    /** Hashes the complete path-free metadata, including byte checksum and exact metadata version. */
    digest: function (asset) { return crypto.createHash('sha256').update(JSON.stringify(this.canonical(asset))).digest('hex'); },
    /** Projects delivery and ownership metadata without exposing provider locations. */
    project: function (record) {
        let asset = {};
        for (let key of ['code', 'versionId', 'name', 'description', 'folderCode', 'formatCode',
            'originalFileName', 'mimeType', 'extension', 'sizeBytes', 'checksum', 'checksumAlgorithm',
            'access', 'businessPurpose', 'ownerType', 'ownerReference', 'enterpriseCode', 'reusable']) {
            if (record[key] !== undefined) asset[key] = record[key];
        }
        return JSON.parse(JSON.stringify(asset));
    },
    /** Validates bytes against bounded SHA-256 metadata before any target side effect. */
    validateBytes: function (asset, bytes) {
        if (!asset || typeof asset.code !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,191}$/.test(asset.code) ||
            !Number.isSafeInteger(asset.versionId) || asset.versionId < 0 || asset.checksumAlgorithm !== 'sha256' ||
            !['PUBLIC', 'PRIVATE', 'SIGNED'].includes(asset.access) || !Buffer.isBuffer(bytes) || !bytes.length ||
            bytes.length !== asset.sizeBytes || bytes.length > mediaBounds.mediaPublicationLimit(this.policy(), 'maximumAssetBytes') ||
            crypto.createHash('sha256').update(bytes).digest('hex') !== asset.checksum) {
            throw this.invalid('Retained Media metadata or bytes failed integrity validation');
        }
    },
    /** Requires the installed Media model, not a caller flag or configured policy, to expose CURRENT immutable versions. */
    assertVersionedSource: function (request) {
        const models = typeof NODICS !== 'undefined' && typeof NODICS.getModels === 'function' && NODICS.getModels('media', request.tenant);
        const name = typeof UTILS !== 'undefined' && typeof UTILS.createModelName === 'function' && UTILS.createModelName('media');
        const model = models && name && models[name];
        if (!model || model.versioned !== true || !model.rawSchema || model.rawSchema.versionedReadMode !== 'CURRENT') {
            throw this.invalid('Media publication requires qualified CURRENT versioned metadata storage');
        }
    },
    /** Reads exact source metadata, then pins its verified bytes before returning a publication source identity. */
    capture: async function (identity, request) {
        await this.assertScope(request, 'STAGED');
        if (!identity || typeof identity.code !== 'string' || !Number.isSafeInteger(identity.versionId) || identity.versionId < 0) {
            throw this.invalid('Exact Media metadata version is required');
        }
        this.assertVersionedSource(request);
        let record = await this.one(SERVICE.DefaultMediaService,
            { code: identity.code, versionId: identity.versionId, active: true, status: 'READY' }, request);
        if (!record || record.code !== identity.code || record.versionId !== identity.versionId) throw this.invalid('Exact Media source is unavailable');
        let bytes = await SERVICE.DefaultMediaStorageProviderRegistryService.read({ tenant: request.tenant, authData: request.authData, providerCode: record.providerCode,
            storageKey: record.storageKey, maximumBytes: mediaBounds.mediaPublicationLimit(this.policy(), 'maximumAssetBytes') });
        let asset = this.project(record);
        this.validateBytes(asset, bytes);
        return this.retain(asset, bytes, request);
    },
    /** Creates an invisible retained placement and atomically persists its existing transfer manifest. */
    retain: async function (asset, bytes, request) {
        await this.assertScope(request);
        await this.transactionScope(request);
        this.validateBytes(asset, bytes);
        if (JSON.stringify(this.canonical(asset)) !== JSON.stringify(this.canonical(this.project(asset)))) {
            throw this.invalid('Media publication metadata contains unsupported fields');
        }
        let code = this.digest(asset);
        let existing = await this.one(SERVICE.DefaultMediaTransferManifestService, { code }, request);
        if (existing) { await this.readBytes(existing, request); return existing; }
        let retained = await SERVICE.DefaultMediaStorageProviderRegistryService.storeRetained({ tenant: request.tenant,
            authData: request.authData, providerCode: this.policy().topology && this.policy().topology.activeProviderCode || undefined,
            enterpriseCode: asset.enterpriseCode, folderCode: asset.folderCode, formatCode: asset.formatCode,
            fileName: asset.originalFileName, originalFileName: asset.originalFileName, mimeType: asset.mimeType,
            sizeBytes: bytes.length, buffer: bytes });
        let manifest = { code, active: true, manifestCode: code, sourceRuntimeRole: 'STAGED', targetRuntimeRole: 'ONLINE',
            transportStrategy: 'PROVIDER_COPY', artifactCount: 1, totalBytes: bytes.length, status: 'READY',
            artifacts: { asset }, evidence: { retained } };
        await this.readBytes(manifest, request);
        return this.transaction(request, async context => {
            let winner = await this.one(SERVICE.DefaultMediaTransferManifestService, { code }, context);
            if (winner) { await this.readBytes(winner, context); return winner; }
            const stored = await SERVICE.DefaultMediaTransferManifestService.save({ tenant: context.tenant, authData: context.authData,
                transactionContext: context.transactionContext, options: { insertOnly: true }, model: manifest });
            const inserted = confirmedGeneratedInsertRow(stored);
            if (inserted?.code !== code || inserted.manifestCode !== code || inserted.status !== manifest.status ||
                this.digest(inserted.artifacts?.asset || {}) !== code) throw this.invalid('Retained Media manifest was not acknowledged');
            let saved = await this.one(SERVICE.DefaultMediaTransferManifestService, { code }, context);
            if (!saved) throw this.invalid('Retained Media manifest was not acknowledged');
            await this.readBytes(saved, context);
            return saved;
        });
    },
    /** Reads exact retained metadata with positive uncached owner evidence and no provider access. */
    inspectMetadata: async function (code, mediaCode, request) {
        await this.assertScope(request, 'STAGED');
        if (!/^[a-f0-9]{64}$/.test(code || '') || typeof mediaCode !== 'string' ||
            !/^[A-Za-z0-9][A-Za-z0-9._-]{0,191}$/.test(mediaCode)) throw this.invalid('Exact Media review identity is required');
        const response = await SERVICE.DefaultMediaTransferManifestService.get({ tenant: request.tenant,
            authData: request.authData, query: { code }, options: { recursive: false, skipItemCache: true }, skipcache: true,
            searchOptions: { pageSize: 2, pageNumber: 1 } });
        if (!isCompleteGeneratedFind(response, 1) || response.result.length !== 1 || response.valid === false || response.confirmed === false ||
            (response.result[0].tenant !== undefined && response.result[0].tenant !== request.tenant))
            throw this.invalid('Media review evidence is unconfirmed');
        const manifest = response.result[0], asset = manifest?.artifacts?.asset;
        if (manifest.code !== code || manifest.status !== 'READY' || manifest.artifactCount !== 1 ||
            !asset || asset.code !== mediaCode || this.digest(asset) !== code ||
            !Number.isSafeInteger(asset.versionId) || asset.versionId < 0 ||
            !Number.isSafeInteger(asset.sizeBytes) || asset.sizeBytes < 1 || asset.sizeBytes !== manifest.totalBytes ||
            asset.sizeBytes > mediaBounds.mediaPublicationLimit(this.policy(), 'maximumAssetBytes') ||
            asset.checksumAlgorithm !== 'sha256' || !/^[a-f0-9]{64}$/.test(asset.checksum || '') ||
            !['PUBLIC', 'PRIVATE', 'SIGNED'].includes(asset.access)) throw this.invalid('Media review identity is unverified');
        return manifest;
    },
    /** Loads a manifest whose identity is bound to exact metadata; no latest-record fallback is allowed. */
    load: async function (code, mediaCode, request) {
        const manifest = await this.loadMetadata(code, mediaCode, request);
        await this.readBytes(manifest, request);
        return manifest;
    },
    /** Resolves the tenant's exact immutable asset metadata before any storage access. */
    loadMetadata: async function (code, mediaCode, request) {
        await this.assertScope(request);
        if (typeof code !== 'string' || !/^[a-f0-9]{64}$/.test(code)) throw this.invalid('Exact Media manifest identity is required');
        let manifest = await this.one(SERVICE.DefaultMediaTransferManifestService, { code }, request);
        if (!manifest || !manifest.artifacts || !manifest.artifacts.asset || manifest.artifacts.asset.code !== mediaCode) throw this.invalid('Retained Media manifest is unavailable');
        if (manifest.code !== code || this.digest(manifest.artifacts.asset) !== code) throw this.invalid('Retained Media manifest integrity failed');
        return manifest;
    },
    /** Reads only retained storage and checks both metadata and bytes on every export/delivery/rollback. */
    readBytes: async function (manifest, request, maximumBytes) {
        await this.assertScope(request);
        let asset = manifest && manifest.artifacts && manifest.artifacts.asset;
        let retained = manifest && manifest.evidence && manifest.evidence.retained;
        if (!asset || this.digest(asset) !== manifest.code || !retained || !retained.providerCode || !retained.storageKey) {
            throw this.invalid('Retained Media manifest integrity failed');
        }
        const policyMaximum = mediaBounds.mediaPublicationLimit(this.policy(), 'maximumAssetBytes');
        const maximum = maximumBytes === undefined ? policyMaximum : maximumBytes;
        if (!Number.isSafeInteger(maximum) || maximum < 1 || maximum > policyMaximum) throw this.invalid('Media read boundary is invalid');
        let bytes = await SERVICE.DefaultMediaStorageProviderRegistryService.read({ tenant: request.tenant, authData: request.authData,
            providerCode: retained.providerCode, storageKey: retained.storageKey, maximumBytes: maximum });
        this.validateBytes(asset, bytes);
        return bytes;
    },
    /** Exports path-free exact metadata and pinned bytes; targets generate their own private placement. */
    exportPackage: async function (manifest, request) {
        let bytes = await this.readBytes(manifest, request);
        return { code: manifest.code, asset: this.project(manifest.artifacts.asset), contentBase64: bytes.toString('base64') };
    }
};
