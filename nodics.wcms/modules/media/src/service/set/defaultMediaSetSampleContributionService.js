/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/service/DefaultMediaSetSampleContributionService
 * @description Adopts an optional Staged image set after verifying current public Media and the signed operator.
 * @layer service
 * @owner media
 * @override Supply an explicitly selected Sample through an active content pack and preserve Media scope, source checksums and insert-only replay.
 */
module.exports = {
    /** Reject a changed or unavailable source, or a conflicting stored reference. */
    fail: function () {
        throw new CLASSES.NodicsError('ERR_MED_00014', 'The selected Media image set could not be verified');
    },

    /** Load and qualify the one sealed reference set contributed to the current destination. */
    source: async function (request) {
        const release = request.contribution;
        const library = SERVICE.DefaultMediaLibraryService;
        library.assertOperator(request, 'media.set.manage');
        if (release?.dataType !== 'sample' || release.destinationRole !== 'WCMS_STAGED' ||
            release.lifecycle !== 'REFERENCE' || release.selectionPolicy !== 'EXPLICIT') this.fail();
        const source = await SERVICE.DefaultDataReleaseService.readContributionPayload(release, 'MEDIA_PUBLIC_IMAGE_SET', 'mediaImageSet.json');
        library.assertInput(source, ['contractVersion', 'enterpriseCode', 'set', 'entries']);
        const set = source.set;
        library.assertInput(set, ['code', 'name', 'description', 'businessPurpose']);
        if (source.contractVersion !== 1 || request.authData.entCode !== source.enterpriseCode ||
            !library.identifier(set.code) || !library.identifier(set.businessPurpose) ||
            typeof set.name !== 'string' || !set.name.trim() || set.name.length > 180 ||
            typeof set.description !== 'string' || set.description.length > 1024 ||
            !Array.isArray(source.entries) || !source.entries.length || source.entries.length > 100) this.fail();
        const manager = SERVICE.DefaultMediaSetEntryManagementService;
        const entries = source.entries.map(input => {
            library.assertInput(input, ['code', 'mediaCode', 'formatCode', 'variantRole', 'position', 'checksum']);
            if (!/^[a-f0-9]{64}$/.test(input.checksum) || !library.identifier(input.formatCode) ||
                !input.variantRole || !Number.isSafeInteger(input.position) || input.position < 1) this.fail();
            const model = manager.normalizeEntry({ ...input, mediaSetCode: set.code });
            return { model, checksum: input.checksum };
        });
        for (const field of ['code', 'position'])
            if (new Set(entries.map(entry => entry.model[field])).size !== entries.length) this.fail();
        return { set: { ...set, mediaType: 'IMAGE', status: 'ACTIVE', active: true }, entries };
    },

    /** Verify the current scoped asset and its actual format. Collection membership never changes ownership or reuse rights. */
    verifyAsset: async function (request, set, entry) {
        const asset = await SERVICE.DefaultMediaLibraryService.current(entry.model.mediaCode, request);
        const format = SERVICE.DefaultMediaStoragePolicyService.getFormatPolicy(entry.model.formatCode, request.tenant);
        if (asset.active !== true || asset.status !== 'READY' || asset.access !== 'PUBLIC' ||
            !!asset.enterpriseCode || !asset.mimeType?.startsWith('image/') ||
            asset.businessPurpose !== set.businessPurpose || asset.formatCode !== format.code ||
            entry.model.formatCode !== format.code || asset.checksum !== entry.checksum) this.fail();
        return asset;
    },

    /** Return an existing exact record or absence. A managed change can never be overwritten by a Sample install. */
    existing: async function (owner, request, model) {
        const row = await SERVICE.DefaultMediaSetEntryManagementService.readScoped(owner, request, { code: model.code });
        if (row && Object.entries(model).some(([key, value]) => value === undefined ? row[key] != null : row[key] !== value)) this.fail();
        return row;
    },

    /** Examine all sources and existing identities before writing any member, including on retry. */
    plan: async function (request) {
        const source = await this.source(request);
        const manager = SERVICE.DefaultMediaSetEntryManagementService;
        const context = { tenant: request.tenant, authData: request.authData, options: { recursive: false } };
        const set = await this.existing(manager.getSetService(), context, source.set);
        const entries = [];
        for (const entry of source.entries) {
            await this.verifyAsset(context, source.set, entry);
            const retained = await this.existing(manager.getEntryService(), context, { ...entry.model, active: true });
            entries.push({ ...entry, retained: Boolean(retained) });
        }
        return { context, set: source.set, retained: Boolean(set), entries };
    },

    /** Fingerprint the durable scoped state without disclosing file locations or original image bytes. */
    evidenceHash: function (value) {
        return require('node:crypto').createHash('sha256').update(JSON.stringify(value)).digest('hex');
    },

    /** Verify source-declared values, generated access defaults and the absence of extra stored fields. */
    assertRecoveryRow: function (row, model, schemaName, tenant) {
        const schema = NODICS.getModule('media')?.rawSchema?.[schemaName];
        const groups = schema?.schemaOptions?.[tenant]?.defaultValues?.accessGroups ?? schema?.definition?.accessGroups?.default;
        const fields = new Set([...Object.keys(model), '_id', 'created', 'updated', 'accessGroups']);
        if (!row || !Array.isArray(groups) || !require('node:util').isDeepStrictEqual(row.accessGroups, groups) ||
            Object.keys(row).some(key => !fields.has(key)) ||
            Object.entries(model).some(([key, value]) => value === undefined ? row[key] != null : row[key] !== value)) this.fail();
    },

    /** Bind retained row identity; a complete subsequent outcome binds both generated timestamps. */
    creationIdentity: function (row, window, verifiedOutcome = false) {
        const id = String(row?._id || ''), created = new Date(row?.created).getTime(), updated = new Date(row?.updated).getTime();
        if (!/^[a-f0-9]{24}$/.test(id) || !Number.isFinite(created) || !Number.isFinite(updated) ||
            created < Date.parse(window.startedAt) || updated < created || updated > Date.parse(window.failedAt)) this.fail();
        const identity = [id, new Date(created).toISOString()];
        if (verifiedOutcome) {
            if (!(created > Date.parse(window.previousFailureAt))) this.fail();
            return [...identity, new Date(updated).toISOString(), row.accessGroups];
        }
        if (created !== updated) this.fail();
        return identity;
    },

    /** Prove the complete, unchanged set and every current source byte before offering or executing receipt recovery. */
    proveRetainedFirstInstallMembers: async function (request, window) {
        if (!Number.isFinite(Date.parse(window?.startedAt)) || !Number.isFinite(Date.parse(window?.failedAt))) this.fail();
        const plan = await this.plan(request), manager = SERVICE.DefaultMediaSetEntryManagementService;
        const library = SERVICE.DefaultMediaLibraryService;
        library.assertOperator(request, 'media.content.read');
        if (!plan.retained) this.fail();
        const set = await this.existing(manager.getSetService(), plan.context, plan.set);
        this.assertRecoveryRow(set, plan.set, 'mediaSet', plan.context.tenant);
        const setIdentity = this.creationIdentity(set, window);
        const result = await manager.getEntryService().get({ ...plan.context, query: { mediaSetCode: plan.set.code },
            skipcache: true, searchOptions: { pageNumber: 1, pageSize: plan.entries.length + 1 } });
        const { isCompleteGeneratedFind } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
        if (!isCompleteGeneratedFind(result, plan.entries.length) || result.count !== result.result.length ||
            result.result.some(row => row.mediaSetCode !== plan.set.code || !plan.entries.some(entry => entry.model.code === row.code))) this.fail();
        const complete = result.result.length === plan.entries.length;
        const physical = SERVICE.DefaultMediaPublicationTransferService;
        const policy = physical.transferPolicy();
        if (plan.entries.length > policy.maximumAssets) this.fail();
        const assets = [], members = {}, missing = [];
        let remainingBytes = policy.maximumTotalBytes;
        for (const entry of plan.entries) {
            const current = await this.verifyAsset(plan.context, plan.set, entry);
            const date = new Date(current.updated).getTime();
            const max = Math.min(policy.maximumAssetBytes, remainingBytes);
            if (!Number.isFinite(date) || date > Date.parse(window.startedAt) || !Number.isSafeInteger(current.sizeBytes) ||
                current.sizeBytes < 1 || current.sizeBytes > max || !library.identifier(current.ownerType) ||
                !library.identifier(current.ownerReference) || !Number.isSafeInteger(current.versionId) || current.versionId < 0) this.fail();
            const bytes = await SERVICE.DefaultMediaStorageProviderRegistryService.read({
                providerCode: current.providerCode, storageKey: current.storageKey, maximumBytes: max });
            if (!Buffer.isBuffer(bytes) || bytes.length !== current.sizeBytes || physical.checksum(bytes, 'sha256') !== entry.checksum) this.fail();
            remainingBytes -= bytes.length;
            assets.push([current.code, String(current._id), current.versionId, current.formatCode, current.folderCode,
                current.checksum, current.sizeBytes, current.ownerType, current.ownerReference, current.reusable === true,
                // Preserve the original receipt digest. This slot never grants or denies a Media operation.
                current.legalHold === true, current.access, current.enterpriseCode ?? null, new Date(date).toISOString()]);
            const retained = result.result.find(row => row.code === entry.model.code);
            if (Boolean(retained) !== entry.retained) this.fail();
            if (!retained) missing.push(entry.model.code);
            else {
                this.assertRecoveryRow(retained, { ...entry.model, active: true }, 'mediaSetEntry', plan.context.tenant);
                const newlyCompleted = complete && window.previouslyMissing?.includes(entry.model.code);
                members[entry.model.code] = this.evidenceHash([entry.model, this.creationIdentity(retained, window, newlyCompleted)]);
            }
        }
        return { label: 'Complete verified Media set', binding: this.evidenceHash([plan.set, setIdentity, assets]), members, missing };
    },

    /** Revalidate live references on preflight even when an import receipt already exists. */
    preflightContribution: async function (request) {
        const plan = await this.plan(request);
        return { ready: true, entryCount: plan.entries.length, present: plan.retained && plan.entries.every(entry => entry.retained) };
    },

    /** Create absent references through Media and confirm the exact durable state after each owner write. */
    installContribution: async function (request) {
        const recovery = request.ownerMemberRecovery;
        if (recovery) {
            const current = await this.proveRetainedFirstInstallMembers(request, recovery.window);
            if (this.evidenceHash(current) !== recovery.command.proofDigest) this.fail();
            if (!current.missing.length) {
                const plan = await this.source(request);
                return { data: { setCode: plan.set.code, entryCount: plan.entries.length } };
            }
        }
        const plan = await this.plan(request);
        const manager = SERVICE.DefaultMediaSetEntryManagementService;
        const owner = manager.getSetService();
        if (!plan.retained) {
            if (recovery) this.fail();
            const saved = await owner.save({ ...plan.context, model: { ...plan.set }, options: { recursive: false, insertOnly: true } });
            if (!manager.acknowledged(saved) || !await this.existing(owner, plan.context, plan.set)) this.fail();
        }
        for (const entry of plan.entries) {
            await this.verifyAsset(plan.context, plan.set, entry);
            if (!entry.retained) {
                if (recovery && !recovery.proof.missing.includes(entry.model.code)) this.fail();
                await manager.addEntry({ ...plan.context, ...entry.model });
            }
            if (!await this.existing(manager.getEntryService(), plan.context, { ...entry.model, active: true })) this.fail();
        }
        if (recovery) {
            const completed = await this.proveRetainedFirstInstallMembers(request, {
                ...recovery.window, previousFailureAt: recovery.window.failedAt, previouslyMissing: recovery.proof.missing,
                failedAt: new Date().toISOString()
            });
            if (completed.binding !== recovery.proof.binding || completed.missing.length ||
                Object.entries(recovery.proof.members).some(([code, digest]) => completed.members[code] !== digest)) this.fail();
        }
        return { data: { setCode: plan.set.code, entryCount: plan.entries.length } };
    }
};
