/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
const { isCompleteGeneratedFind } = require('../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const sellerReads = new WeakSet();

const ownerDefaults = require('../../config/properties').promotion;

/**
 * @module promotion/src/service/defaultPromotionPublicationService
 * @description Owns retained Promotion policy capture, hidden target preparation,
 * managed-CAS activation receipts and activated reads for nPublish providers.
 * Uses generated persistence and module transport; never owns approval or operational state.
 * Legacy mutable restoration stays disabled and installed registration remains gated.
 * @layer service
 * @owner promotion
 * @override Extend policy fields through this owner; preserve scope, operational exclusions
 * and nPublish authority. Never implement a second journal or activate through restore.
 */
module.exports = {
    /** Pin every policy value including the interval. Only the original import instant varies across installations. */
    samplePolicySelection: function (policy) {
        const start = new Date(policy.validFrom).getTime(), end = new Date(policy.validTo).getTime();
        const days = (end - start) / 86400000;
        if (!policy.validFrom || !policy.validTo || !Number.isSafeInteger(days) || days < 1 ||
            policy.couponOffer?.expiry?.mode !== 'FIXED' || policy.couponOffer.expiry.at !== new Date(end).toISOString())
            throw new CLASSES.NodicsError('ERR_PROMOTION_SETUP_INVALID');
        const { validFrom, validTo, ...selected } = policy;
        return 'sample.' + this.fingerprint({ ...selected, couponOffer: { ...policy.couponOffer, expiry: { mode: 'FROM_IMPORT', days } } });
    },
    /** Only this provider can recognize its Sample selector. It never becomes a publication or financial version. */
    isSetupSelection: function (item) {
        return item.domain === 'promotion' && typeof item.sourceVersion === 'string' && /^sample\.[a-f0-9]{64}$/.test(item.sourceVersion);
    },
    /** Verify one scoped root and its authored version against a captured or retained policy. */
    assertSetupSelection: function (release, item, request) {
        const records = release.payload.records, refs = item.input?.references;
        const policy = records?.[0]?.policy;
        if (release.code !== this.fingerprint(release.payload) || release.fingerprint !== release.code ||
            release.payload.rootType !== item.rootType || release.payload.rootCode !== item.rootCode ||
            policy?.tenant !== request.tenant || policy?.enterpriseCode !== request.enterpriseCode ||
            item.rootType !== 'promotion' || item.input.rootType !== item.rootType || item.input.rootCode !== item.rootCode ||
            release.payload.tenant !== request.tenant || release.payload.enterpriseCode !== request.enterpriseCode ||
            records?.length !== 1 || records[0].schema !== item.rootType || policy?.code !== item.rootCode ||
            !Array.isArray(refs) || refs.length !== 1 || refs[0].schema !== item.rootType || refs[0].code !== item.rootCode ||
            refs[0].versionId !== policy.versionId || this.samplePolicySelection(policy) !== item.sourceVersion)
            throw new CLASSES.NodicsError('ERR_PUB_SETUP_INVALID');
        return release.code;
    },
    /** Captures an exact application setup intent through this domain's existing publication owner. */
    prepareSetup: function (request, item) {
        if (item.domain !== 'promotion' || item.input.rootType !== item.rootType || item.input.rootCode !== item.rootCode)
            throw new CLASSES.NodicsError('ERR_PUB_SETUP_INVALID');
        return this.createGoverned(request, item.input, item);
    },
    /** Qualifies this domain's applied policy receipt without borrowing Product commit flags. */
    isSetupReceiptCommitted: function (publication, request, receipt) {
        return receipt?.applied === true && receipt.tenant === request.tenant && receipt.enterpriseCode === request.enterpriseCode &&
            receipt.fingerprint === publication.sourceVersion && receipt.previousOnlineVersion === publication.activationOperation?.previousOnlineVersion;
    },
    /** Verifies intended immutable policy membership and trusted scope without changing source or target. */
    validateSetup: async function (publication, request, item) {
        const release = await this.getVersion(publication, request), refs = item.input.references;
        if (this.isSetupSelection(item)) return this.assertSetupSelection(release, item, request);
        if (!Array.isArray(refs) || !refs.length || release.payload.tenant !== request.tenant ||
            release.payload.enterpriseCode !== request.enterpriseCode || release.code !== item.sourceVersion ||
            refs.length !== release.payload.records.length || new Set(refs.map(ref => ref.schema + ':' + ref.code)).size !== refs.length ||
            refs.some(ref => !release.payload.records.some(row => row.schema === ref.schema && row.policy.code === ref.code && row.policy.versionId === ref.versionId)))
            throw new CLASSES.NodicsError('ERR_PUB_SETUP_INVALID');
        return release.code;
    },
    /** Creates the nPublish request from retained capture with fixed domain and trusted scope. */
    createGoverned: async function (request, input, selection) {
        request = { ...request, authData: structuredClone(request.authData || {}) };
        input = structuredClone(input);
        const scope = this.scope(request);
        const item = selection && structuredClone(selection);
        const release = await this.capture(request, input);
        if (item && this.isSetupSelection(item)) this.assertSetupSelection(release, item, request);
        return SERVICE.DefaultPublicationLifecycleService.create({ ...request, publication: {
            code: input.publicationCode, domain: 'promotion', rootType: input.rootType, rootCode: input.rootCode,
            sourceVersion: release.code, tenantCode: scope.tenant, enterpriseCode: scope.enterpriseCode
        } });
    },
    /** Independently authorizes target commands against stored nPublish intent, never caller-supplied approval. */
    authorizeTarget: async function (command, request) {
        command = structuredClone(command);
        this.requireSource(request.tenant);
        const auth = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, 'promotion');
        const scope = this.scope(request);
        if (auth.tenant !== scope.tenant) throw new Error('Publication runtime tenant mismatch');
        let checkEnterprise;
        if (auth.entCode !== scope.enterpriseCode) {
            const workflow = SERVICE.DefaultPublicationApprovalWorkflowService;
            if (!workflow?.openRuntimeEnterprise) throw new Error('Cross-enterprise publication is not selected');
            checkEnterprise = await workflow.openRuntimeEnterprise(request, scope.enterpriseCode);
        }
        if (command.enterpriseCode !== undefined && command.enterpriseCode !== scope.enterpriseCode)
            throw new Error('Publication business enterprise mismatch');
        if (!command || !['prepare', 'activate', 'reconcile'].includes(command.operation) ||
            typeof command.publicationCode !== 'string' || !command.publicationCode ||
            typeof command.operationKey !== 'string' || !command.operationKey) throw new Error('Unsupported source authorization operation');
        this.pointerCode(command, request);
        // Only the fixed private intent read uses canonical local system authority.
        const local = { ...request, authData: Object.assign({}, request.authData,
            SERVICE.DefaultIdentityGovernanceService.getSystemAuthData()) };
        const publication = await SERVICE.DefaultPublicationLifecycleService.getRepository().get(command.publicationCode, local);
        if (!publication || publication.domain !== 'promotion' || publication.tenantCode !== scope.tenant ||
            publication.enterpriseCode !== scope.enterpriseCode || publication.sourceVersion !== command.sourceVersion ||
            publication.rootType !== command.rootType || publication.rootCode !== command.rootCode) throw new Error('Stored publication authority mismatch');
        const activation = publication.activationOperation;
        if (command.operation === 'prepare' || command.operation === 'reconcile' ||
            (command.operation === 'activate' && command.targetVersion === publication.sourceVersion)) {
            if (!['ACTIVATING', 'ONLINE', 'FAILED'].includes(publication.state) || !activation ||
                activation.key !== command.operationKey) throw new Error('Stored activation authority missing');
            if (command.operation !== 'reconcile' && command.targetVersion !== publication.sourceVersion) throw new Error('Target source version mismatch');
            if (command.operation === 'activate' && (command.expectedVersion !== activation.previousOnlineVersion ||
                command.expectedRevision !== activation.previousOnlineRevision)) throw new Error('Stored activation precondition mismatch');
        } else if (command.operation === 'activate') {
            if (publication.state !== 'ROLLING_BACK' || command.targetVersion !== publication.previousOnlineVersion ||
                command.expectedVersion !== publication.targetVersion ||
                command.operationKey !== publication.code + ':rollback:' + publication.revision) throw new Error('Stored rollback authority missing');
        } else throw new Error('Unsupported source authorization operation');
        const recovery = this.legacyRecoverySelection(command, request);
        const legacyCasRecovery = recovery && command.operation === 'activate' &&
            publication.state === 'ACTIVATING' && activation.previousOnlineVersion === null &&
            activation.previousOnlineRevision === 0 && command.expectedVersion === null &&
            command.expectedRevision === 0 && command.targetVersion === publication.sourceVersion
            ? recovery : undefined;
        await checkEnterprise?.();
        return { authorized: true, fingerprint: this.fingerprint(command), legacyCasRecovery };
    },
    /** Selects a reviewed exact operation, never a wildcard or caller-controlled recovery flag. */
    legacyRecoverySelection: function (command, request) {
        const config = this.publicationSettings(request.tenant).legacyCasRecovery || {};
        if (config.enabled !== true) return undefined;
        if (!Array.isArray(config.operations) || config.operations.length > 100) throw new Error('Invalid legacy CAS recovery selection');
        const identity = { ...this.scope(request), publicationCode: command.publicationCode,
            operationKey: command.operationKey, rootType: command.rootType, rootCode: command.rootCode,
            sourceVersion: command.sourceVersion };
        const matches = config.operations.filter(entry => entry && Object.keys(identity).every(key => entry[key] === identity[key]));
        if (!matches.length) return undefined;
        if (matches.length !== 1 || !['reason', 'approvedBy', 'approvalReference'].every(key =>
            typeof matches[0][key] === 'string' && matches[0][key].trim())) throw new Error('Reviewed legacy CAS recovery evidence required');
        return { ...identity, reason: matches[0].reason, approvedBy: matches[0].approvedBy,
            approvalReference: matches[0].approvalReference };
    },
    /** Attests only the proven pre-fix pointer via generated CAS; never supplies a counter value. */
    recoverLegacyPointer: async function (command, receipt, pointer, release, request) {
        const selection = this.legacyRecoverySelection({ ...command, publicationCode: command.publication.code,
            sourceVersion: command.publication.sourceVersion, rootType: command.publication.rootType,
            rootCode: command.publication.rootCode }, request);
        if (!selection || !request.legacyCasRecoveryAuthorization ||
            this.fingerprint(selection) !== this.fingerprint(request.legacyCasRecoveryAuthorization)) return pointer;
        const pointerCode = this.pointerCode(command.publication, request);
        const receiptCode = this.fingerprint({ ...this.scope(request), pointerCode, operationKey: command.operationKey });
        if (!pointer || !receipt || pointer.revision !== 0 || receipt.revision !== 0 || receipt.applied !== false ||
            receipt.expectedRevision !== 0 || (receipt.previousOnlineVersion ?? null) !== null ||
            command.expectedVersion !== null || command.expectedRevision !== 0 || pointer.legacyCasRecovery ||
            pointer.code !== pointerCode || receipt.pointerCode !== pointerCode || receipt.code !== receiptCode ||
            pointer.receiptCode !== receiptCode || pointer.version !== command.targetVersion ||
            receipt.targetVersion !== command.targetVersion || receipt.sourceVersion !== command.targetVersion ||
            receipt.publicationCode !== command.publication.code || receipt.operationKey !== command.operationKey ||
            receipt.fingerprint !== release.code || release.code !== command.publication.sourceVersion ||
            release.rootType !== command.publication.rootType || release.rootCode !== command.publication.rootCode) {
            throw new Error('Legacy CAS recovery evidence mismatch');
        }
        for (const suffix of ['Pointer', 'Receipt']) {
            const model = (NODICS.getModels('promotion', request.tenant) || {})[UTILS.createModelName('promotionPolicy' + suffix)];
            if (!model || model.versioned === true ||
                SERVICE.DefaultModelConcurrencyService.getField(model.rawSchema) !== 'revision') {
                throw new Error('Legacy CAS recovery requires effective managed models');
            }
        }
        const history = await this.targetServices().receipt.get({ tenant: request.tenant, authData: request.authData,
            query: { ...this.scope(request), pointerCode }, searchOptions: { pageSize: 2, pageNumber: 1 } });
        if (!isCompleteGeneratedFind(history, 1) || history.result.length !== 1 ||
            history.result[0].code !== receiptCode || history.result[0].pointerCode !== pointerCode ||
            history.result[0].tenant !== receipt.tenant || history.result[0].enterpriseCode !== receipt.enterpriseCode) throw new Error('Legacy CAS recovery has competing history');
        const evidence = { kind: 'PRE_FIX_UNMANAGED_CAS', ...selection,
            recordedAt: new Date().toISOString(),
            pointerCode, receiptCode, priorPointerRevision: 0, priorReceiptRevision: 0,
            priorPointerFingerprint: this.fingerprint(pointer), priorReceiptFingerprint: this.fingerprint(receipt) };
        try {
            await this.targetServices().pointer.update({ tenant: request.tenant, authData: request.authData,
                query: { ...this.scope(request), code: pointerCode, revision: 0, version: release.code, receiptCode },
                model: { legacyCasRecovery: evidence } });
        } catch (error) {
            const recovered = await this.readRecord(this.targetServices().pointer, pointerCode, request);
            if (!recovered || recovered.revision !== 1 ||
                this.fingerprint(recovered.legacyCasRecovery) !== this.fingerprint(evidence)) throw error;
        }
        const recovered = await this.readRecord(this.targetServices().pointer, pointerCode, request);
        if (!recovered || recovered.revision !== 1 ||
            this.fingerprint(recovered.legacyCasRecovery) !== this.fingerprint(evidence)) throw new Error('Legacy CAS recovery was not committed');
        return recovered;
    },
    /** Reads governed delivery on a runtime eligible to consume activated policies. */
    approvedDelivery: async function (request) {
        const modules = typeof SERVICE === 'undefined' ? undefined : SERVICE.DefaultModuleService;
        const role = typeof CONFIG === 'undefined' ? undefined : CONFIG.get('runtimeRole')?.publication;
        if (!['OPERATIONAL', 'ONLINE'].includes(role) ||
            modules?.isLocalModuleActive?.('promotion') !== true || modules.isLocalModuleActive('publish') !== true)
            return { adopted: false };
        const resolver = SERVICE.DefaultPublicationDeliverySelectionService;
        if (typeof resolver?.resolve !== 'function') throw new Error('Approved publication delivery policy is unavailable');
        return resolver.resolve(request, 'promotion');
    },
    /** Allows the retained policy path only for this Store's approved rollout. */
    deliveryEnabled: async function (request) {
        const approved = await this.approvedDelivery(request);
        return approved.adopted === true && approved.selected === true;
    },
    /** Requires the exact approved Store root selection before retained reads. */
    approvedRoots: function (approved, tenant) {
        const roots = approved.rootCodes;
        if (approved.adopted !== true || approved.selected !== true ||
            !Array.isArray(roots) || !roots.length ||
            roots.length > (this.maximumDependencies(tenant)))
            throw new Error('Activated delivery roots are unavailable');
        return [...roots];
    },
    /** Returns the current approved Store roots. */
    deliveryRoots: async function (request) {
        return this.approvedRoots(await this.approvedDelivery(request), request.tenant);
    },
    /** Loads each approved root once and rejects ambiguous membership and approval drift. */
    readConfigured: async function (request) {
        const scope = { tenant: request.tenant, storeCode: request.storeCode };
        const context = { ...request };
        const approved = await this.approvedDelivery(scope);
        const result = [], identities = new Set();
        for (const rootCode of this.approvedRoots(approved, request.tenant)) {
            const records = await this.readActivated({ rootType: 'promotion', rootCode }, context);
            for (const item of records) {
                const identity = item.schema + ':' + item.policy.code;
                if (identities.has(identity)) throw new Error('Activated policy membership conflict');
                identities.add(identity);
                result.push(item);
            }
        }
        const current = await this.approvedDelivery(scope);
        if (request.tenant !== scope.tenant || request.storeCode !== scope.storeCode ||
            !require('node:util').isDeepStrictEqual(current, approved))
            throw new Error('Approved Store delivery policy changed during read');
        return result;
    },
    /** Combines retained promotion policy with current consumption; missing counters never imply zero. */
    readActivatedWithConsumption: async function (request, rootCode) {
        const records = await this.readActivated({ rootType: 'promotion', rootCode }, request);
        const policies = [];
        for (const item of records) {
            const policy = structuredClone(item.policy);
            if (policy.budget) {
                const current = await this.readRecord(SERVICE.DefaultPromotionService, policy.code, request);
                if (!current || !current.budget || typeof current.budget.spent !== 'string') throw new Error('Current budget consumption unavailable');
                policy.budget.spent = current.budget.spent;
            }
            policies.push(policy);
        }
        return policies;
    },
    /** Reuses Promotion simulation on activated rules and separately read live consumption. */
    simulateActivated: async function (request, rootCode) {
        return SERVICE.DefaultPromotionSimulationService.simulate(request, await this.readActivatedWithConsumption(request, rootCode));
    },
targetReceiptContract: 'v1',
    /** Returns layered domain settings; no default enables registration or installed versioning. */
    publicationSettings: function (tenant) {
        const publication = CONFIG.get('promotion', tenant)?.publication || {};
        if (tenant && publication.runtimeRole !== undefined && publication.runtimeRole !== CONFIG.get('promotion')?.publication?.runtimeRole)
            throw new Error('Promotion publication role differs from the deployed receiver');
        return publication;
    },
    /** Returns the positive dependency ceiling owned by this publication domain. */
    maximumDependencies: function (tenant) {
        const { maxDependencies: maximum = ownerDefaults.publication.maxDependencies } = this.publicationSettings(tenant);
        if (!Number.isSafeInteger(maximum) || maximum < 1) throw new Error('Publication dependency limit is unavailable');
        return maximum;
    },
    /** Checks deployment role and explicit installed-source qualification before authoring capture. */
    requireSource: function (tenant) {
        const settings = this.publicationSettings(tenant);
        if (settings.runtimeRole !== 'STAGED' ||
            settings.sourceVersioningQualified !== true && (settings.sourceVersioningQualified !== null ||
                SERVICE.DefaultPublicationSourceReadinessService?.admitted('promotion', 'promotionPublicationAuthoring') !== true))
            throw new Error('Promotion immutable source is not qualified');
    },
    /** Guards ordinary Staged authoring against an unqualified effective model before persistence. */
    validateSourceAuthoring: function (request) {
        if (this.publicationSettings(request.tenant).runtimeRole !== 'STAGED') return true;
        const schema = request.schemaModel && request.schemaModel.schemaName;
        if (!Object.hasOwn(this.policyFields(), schema) || !request.tenant) throw new Error('Policy authoring schema and tenant are required');
        const model = (NODICS.getModels('promotion', request.tenant) || {})[UTILS.createModelName(schema)];
        if (!model || model.versioned !== true || !model.rawSchema || model.rawSchema.versionedReadMode !== 'CURRENT') {
            throw new Error('Promotion authoring requires qualified CURRENT versioned storage: ' + schema);
        }
        return true;
    },
    /** Rejects target operations outside an explicitly selected Online runtime. */
    requireTarget: function (tenant) {
        if (this.publicationSettings(tenant).runtimeRole !== 'ONLINE') throw new Error('Promotion publication target requires Online role');
    },
    /** Computes stable content identity, including nested policy objects, independent of key order. */
    fingerprint: function (value) {
        const canonical = item => item instanceof Date ? item.toISOString() : Array.isArray(item)
            ? item.map(canonical) : item && typeof item === 'object'
                ? Object.fromEntries(Object.keys(item).sort().filter(key => item[key] !== undefined).map(key => [key, canonical(item[key])])) : item;
        return require('node:crypto').createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
    },
    /** Requires trusted tenant/enterprise context; neither default tenant nor request fallback is invented. */
    scope: function (request) {
        const enterpriseCode = request && (request.enterpriseCode || request.entCode ||
            request.authData && (request.authData.enterpriseCode || request.authData.entCode));
        if (!request || typeof request.tenant !== 'string' || !request.tenant || typeof enterpriseCode !== 'string' || !enterpriseCode) throw new Error('Publication scope is required');
        return { tenant: request.tenant, enterpriseCode };
    },
    /** Admits the real Staged publisher for this owner's fixed scoped persistence, never generic schema CRUD. */
    sourcePersistenceAuth: function (request) {
        const auth = request.authData || {}, security = SERVICE.DefaultSecuredRequestPipelineService;
        if (auth.principalType !== 'human' || !security?.getGrantedPermissions || !security.isPermissionGranted)
            return request.authData;
        const required = ['publish.lifecycle.create', 'commerce.product.publish',
            CONFIG.get('publish', request.tenant)?.setup?.permissions?.promotion];
        if (required.some(permission => typeof permission !== 'string' || !permission.trim())) return request.authData;
        const granted = security.getGrantedPermissions(request);
        if (![...new Set(required)].every(permission => security.isPermissionGranted(permission, granted, {})))
            return request.authData;
        const enterpriseCode = auth.enterpriseCode || auth.entCode;
        if (auth.tokenType !== 'access' || auth.isSystem || !(auth.principalId || auth.loginId || auth.code) ||
            typeof auth.tenant !== 'string' || !auth.tenant || request.tenant !== auth.tenant ||
            typeof enterpriseCode !== 'string' || !enterpriseCode ||
            [auth.enterpriseCode, auth.entCode, request.enterpriseCode, request.entCode].some(value => value !== undefined && value !== enterpriseCode))
            throw new Error('Authenticated Promotion publisher scope is required');
        this.requireSource(request.tenant);
        const owner = SERVICE.DefaultIdentityGovernanceService;
        if (!owner?.getSystemAuthData) throw new Error('Promotion publication persistence owner is unavailable');
        return owner.getSystemAuthData();
    },
    /** Admits Online human publication reads only for this owner's fixed retained services; never grants source capture or writes. */
    activatedReadAuth: function (request, service) {
        this.requireTarget(request.tenant);
        const auth = request.authData || {}, security = SERVICE.DefaultSecuredRequestPipelineService;
        if (!['human', 'customer'].includes(auth.principalType)) return request.authData;
        const enterpriseCode = auth.enterpriseCode || auth.entCode;
        if (auth.tokenType !== 'access' || auth.isSystem || !(auth.principalId || auth.loginId || auth.code) ||
            typeof auth.tenant !== 'string' || !auth.tenant || request.tenant !== auth.tenant ||
            typeof enterpriseCode !== 'string' || !enterpriseCode ||
            [auth.tenantCode, request.tenantCode].some(value => value !== undefined && value !== auth.tenant) ||
            [auth.enterpriseCode, auth.entCode, request.enterpriseCode, request.entCode].some(value => value !== undefined && value !== enterpriseCode))
            throw new Error('Authenticated Promotion activated reader scope is required');
        if (auth.principalType !== 'human' || !security?.getGrantedPermissions || !security.isPermissionGranted ||
            !['commerce.product.publish', CONFIG.get('publish', request.tenant)?.setup?.permissions?.promotion]
                .every(permission => typeof permission === 'string' && permission &&
                    security.isPermissionGranted(permission, security.getGrantedPermissions(request), {})) ||
            !Object.values(this.targetServices()).includes(service)) return request.authData;
        const owner = SERVICE.DefaultIdentityGovernanceService;
        if (!owner?.getSystemAuthData) throw new Error('Promotion publication persistence owner is unavailable');
        return owner.getSystemAuthData();
    },
    /** Reads at most one scoped record through generated services, rejecting malformed or ambiguous results. */
    readRecord: async function (service, code, request) {
        const authData = this.publicationSettings(request.tenant).runtimeRole === 'ONLINE'
            ? this.activatedReadAuth(request, service) : this.sourcePersistenceAuth(request);
        const scope = this.scope(request);
        const response = await service.get({ tenant: scope.tenant, authData,
            query: { ...scope, code }, searchOptions: { pageNumber: 1, limit: 2, pageSize: 2 },
            options: { recursive: false, skipItemCache: true } });
        if (!isCompleteGeneratedFind(response, 1)) throw new Error('Invalid publication persistence response');
        const item = response.result[0];
        if (item && (item.code !== code || item.tenant !== scope.tenant || item.enterpriseCode !== scope.enterpriseCode)) throw new Error('Publication persistence scope mismatch');
        return item;
    },
    /** Resolves domain-owned generated retention, pointer and receipt services. */
    targetServices: function () {
        const result = { release: SERVICE.DefaultPromotionPolicyReleaseService, pointer: SERVICE.DefaultPromotionPolicyPointerService, receipt: SERVICE.DefaultPromotionPolicyReceiptService };
        if (Object.values(result).some(service => !service || typeof service.get !== 'function' || typeof service.save !== 'function' || typeof service.update !== 'function')) throw new Error('Policy persistence unavailable');
        return result;
    },
    /** Insert-only managed save; only an identical durable record can resolve a duplicate/lost response. */
    retain: async function (service, model, request) {
        const scope = this.scope(request);
        if (model.tenant !== scope.tenant || model.enterpriseCode !== scope.enterpriseCode) throw new Error('Retained publication scope mismatch');
        const matches = item => item && Object.keys(model).filter(key => key !== 'revision').every(key => this.fingerprint(item[key]) === this.fingerprint(model[key]));
        let existing = await this.readRecord(service, model.code, request);
        if (existing) { if (!matches(existing)) throw new Error('Retained publication identity conflict'); return existing; }
        try {
            await service.save({ tenant: request.tenant, authData: this.sourcePersistenceAuth(request), model: { ...model, revision: 0 } });
        } catch (error) {
            existing = await this.readRecord(service, model.code, request);
            if (!matches(existing)) throw error;
            return existing;
        }
        existing = await this.readRecord(service, model.code, request);
        if (!matches(existing)) throw new Error('Retained publication write was not verified');
        return existing;
    },
    /** Captures explicit exact source references into immutable domain retention before publication creation.
     * @param {Object} request Trusted scope/auth context.
     * @param {Object} input Root identity and bounded references [{schema,code,versionId}].
     * @returns {Promise<Object>} Retained release; use its code as nPublish sourceVersion.
     */
    capture: async function (request, input) {
        request = { ...request, authData: structuredClone(request.authData || {}) };
        input = structuredClone(input);
        this.requireSource(request.tenant);
        const services = {"promotion":"DefaultPromotionService"};
        const maximum = this.maximumDependencies(request.tenant);
        if (!Number.isSafeInteger(maximum) || maximum < 1 || !input || !Object.hasOwn(services, input.rootType) || typeof input.rootCode !== 'string' || !input.rootCode ||
            !Array.isArray(input.references) || !input.references.length || input.references.length > maximum) throw new Error('Exact policy references required');
        const assertAdmitted = this.publicationSettings(request.tenant).sourceVersioningQualified === null
            ? await SERVICE.DefaultPublicationSourceReadinessService.captureAdmission(
                'promotion', request.tenant, Object.keys(services), () => this.publicationSettings(request.tenant), () => this.requireSource(request.tenant))
            : undefined;
        const seen = new Set(), records = [];
        for (const ref of input.references) {
            if (!ref || !Object.hasOwn(services, ref.schema) || typeof ref.code !== 'string' || !ref.code ||
                !Number.isSafeInteger(ref.versionId) || ref.versionId < 0 || seen.has(ref.schema + ':' + ref.code)) throw new Error('Invalid or duplicate policy reference');
            seen.add(ref.schema + ':' + ref.code);
            const model = (NODICS.getModels('promotion', request.tenant) || {})[UTILS.createModelName(ref.schema)];
            if (!model || model.versioned !== true || !model.rawSchema || model.rawSchema.versionedReadMode !== 'CURRENT') {
                throw new Error('Promotion publication requires qualified CURRENT versioned storage: ' + ref.schema);
            }
            const response = await SERVICE[services[ref.schema]].get({ tenant: request.tenant, authData: this.sourcePersistenceAuth(request),
                query: { ...this.scope(request), code: ref.code, versionId: ref.versionId }, searchOptions: { pageSize: 2, pageNumber: 1 } });
            assertAdmitted?.();
            if (!isCompleteGeneratedFind(response, 1) || response.result.length !== 1 ||
                response.result[0].code !== ref.code || response.result[0].versionId !== ref.versionId) throw new Error('Exact policy version unavailable');
            const policy = this.capturePolicy(ref.schema, response.result[0], request);
            this.assertPublishableCouponOffer(policy, request.tenant);
            records.push({ schema: ref.schema, policy });
        }
        if (!seen.has(input.rootType + ':' + input.rootCode)) throw new Error('Policy root is missing');
        records.sort((a,b) => (a.schema + ':' + a.policy.code).localeCompare(b.schema + ':' + b.policy.code));
        const payload = { ...this.scope(request), rootType: input.rootType, rootCode: input.rootCode, records };
        const code = this.fingerprint(payload);
        assertAdmitted?.();
        return this.retain(this.targetServices().release, { ...this.scope(request), code, rootType: input.rootType,
            rootCode: input.rootCode, payload, fingerprint: code }, request);
    },
    /** Loads retained capture, never mutable source. Also used by target preparation and activated reads. */
    retainedVersion: async function (code, request) {
        const release = await this.readRecord(this.targetServices().release, code, request);
        if (!release || release.fingerprint !== code || this.fingerprint(release.payload) !== code) throw new Error('Retained policy unavailable or corrupt');
        return release;
    },
    /** Implements nPublish exact source lookup. */
    getVersion: async function (publication, request) {
        this.requireSource(request.tenant);
        const release = await this.retainedVersion(publication.sourceVersion, request);
        if (publication.domain !== 'promotion' || release.rootType !== publication.rootType || release.rootCode !== publication.rootCode) throw new Error('Publication root mismatch');
        return release;
    },
    /** Supplies exact dependency identities without re-reading current authoring rows. */
    resolveDependencies: function (publication, release) {
        return release.payload.records.map(item => ({ schema: item.schema, code: item.policy.code, version: String(item.policy.versionId) }));
    },
    /** Validates retained content for the existing nPublish adapter hook. */
    validate: async function (publication, release, request) {
        const retained = await this.getVersion(publication, request);
        for (const item of retained.payload.records) this.assertPublishableCouponOffer(item.policy, request.tenant);
        return { valid: retained.fingerprint === release.fingerprint };
    },
    /** New Product-bound coupon publications require explicit current acquisition rights; retained reads stay unchanged. */
    assertPublishableCouponOffer: function (policy, tenant) {
        if (policy.couponOffer !== undefined && policy.purchasedCouponPolicy !== undefined)
            throw new CLASSES.NodicsError('ERR_PROMOTION_COUPON_OFFER_INVALID');
        if (policy.couponOffer !== undefined || policy.conditions?.sourceProductCode !== undefined ||
            policy.purchasedCouponPolicy !== undefined) {
            SERVICE.DefaultCouponOfferService.validate(policy.couponOffer, tenant);
        }
    },
    /** Resolves the configured owner transport. An absent transport never falls back to local source. */
    transport: function (tenant) {
        const name = this.publicationSettings(tenant).targetTransportProvider;
        const transport = name && SERVICE[name];
        if (!transport) throw new Error('Promotion target transport unavailable');
        return transport;
    },
    /** Reads the target's authoritative pointer for nPublish's pre-activation evidence. */
    getOnlineVersion: function (publication, request) { return this.transport(request.tenant).getTargetStatus(publication, request); },
    /** Prepares immutable content without changing the target pointer. */
    prepareTarget: async function (release, request) {
        this.requireTarget(request.tenant);
        if (!release || !release.payload || !Array.isArray(release.payload.records) || !release.payload.records.length ||
            release.payload.records.length > (this.maximumDependencies(request.tenant)) ||
            release.payload.rootType !== release.rootType || release.payload.rootCode !== release.rootCode ||
            release.payload.tenant !== request.tenant || release.payload.enterpriseCode !== this.scope(request).enterpriseCode ||
            this.fingerprint(release.payload) !== release.code || release.fingerprint !== release.code ||
            release.tenant !== request.tenant || release.enterpriseCode !== this.scope(request).enterpriseCode) throw new Error('Target policy scope or fingerprint mismatch');
        for (const item of release.payload.records) {
            this.assertPublishableCouponOffer(item.policy, request.tenant);
            if (this.fingerprint(this.capturePolicy(item.schema, item.policy, request)) !== this.fingerprint(item.policy)) throw new Error('Target policy contains non-policy fields');
        }
        return this.retain(this.targetServices().release, { ...this.scope(request), code: release.code,
            rootType: release.rootType, rootCode: release.rootCode, payload: release.payload, fingerprint: release.fingerprint }, request);
    },
    /** Derives the domain root pointer key from explicit scope and root identity. */
    pointerCode: function (publication, request) {
        if (!publication || (publication.domain && publication.domain !== 'promotion') ||
            !Array.isArray(this.policyFields()[publication.rootType]) || typeof publication.rootCode !== 'string' || !publication.rootCode) throw new Error('Target root required');
        return this.fingerprint({ ...this.scope(request), rootType: publication.rootType, rootCode: publication.rootCode });
    },
    /** Reads Online version and optimistic pointer token; absent pointer means no published content. */
    getTargetStatus: async function (publication, request) {
        this.requireTarget(request.tenant);
        const pointer = await this.readRecord(this.targetServices().pointer, this.pointerCode(publication, request), request);
        return pointer ? { version: pointer.version ?? null, revision: pointer.revision } : { version: null, revision: 0 };
    },
    /** Pure exact target observation; never settles or repairs an incomplete activation receipt. */
    observeSetupTarget: async function (publication, request) {
        this.requireTarget(request.tenant);
        const services = this.targetServices();
        const pointer = await this.readRecord(services.pointer, this.pointerCode(publication, request), request);
        if (!pointer || pointer.active === false || !pointer.version) return { version: null, revision: pointer?.revision, receipt: null };
        const receipt = await this.readRecord(services.receipt, pointer.receiptCode, request);
        const release = await this.retainedVersion(pointer.version, request);
        if (!receipt || receipt.applied !== true || receipt.pointerCode !== pointer.code || receipt.targetVersion !== pointer.version ||
            receipt.expectedRevision + 1 !== pointer.revision || receipt.fingerprint !== release.fingerprint ||
            release.rootType !== publication.rootType || release.rootCode !== publication.rootCode)
            throw new CLASSES.NodicsError('ERR_PUB_SETUP_OBSERVATION');
        if (this.isSetupSelection(publication)) this.assertSetupSelection(release, publication, request);
        return { version: pointer.version, revision: pointer.revision, receipt };
    },
    /** Finalizes only a receipt proven by the durable pointer CAS, including a lost-update response. */
    settleReceipt: async function (receipt, pointer, request) {
        if (!pointer || pointer.code !== receipt.pointerCode || pointer.receiptCode !== receipt.code ||
            pointer.version !== receipt.targetVersion || pointer.revision !== receipt.expectedRevision + 1) {
            throw new Error(receipt.applied ? 'Target receipt superseded conflict' : 'Target receipt is not committed');
        }
        if (receipt.applied) return { ...receipt, previousOnlineVersion: receipt.previousOnlineVersion ?? null };
        const service = this.targetServices().receipt;
        try {
            await service.update({ tenant: request.tenant, authData: request.authData,
                query: { ...this.scope(request), code: receipt.code, revision: receipt.revision }, model: { applied: true } });
        } catch (error) {
            const recovered = await this.readRecord(service, receipt.code, request);
            if (!recovered || recovered.applied !== true) throw error;
        }
        const applied = await this.readRecord(service, receipt.code, request);
        if (!applied || applied.applied !== true) throw new Error('Receipt completion not acknowledged');
        return { ...applied, previousOnlineVersion: applied.previousOnlineVersion ?? null };
    },
    /** Applies one durable target operation using existing generated managed CAS; owns no approval state.
     * @param {Object} command Publication scope, operation key, exact target and expected Online version.
     * @param {Object} request Trusted target context.
     * @returns {Promise<Object>} nPublish-compatible receipt and retained target identity.
     */
    switchTarget: async function (command, request) {
        this.requireTarget(request.tenant);
        const { publication, operationKey, targetVersion, expectedVersion, expectedRevision } = command;
        if (typeof operationKey !== 'string' || !operationKey || typeof publication.code !== 'string' ||
            !(expectedVersion === null || typeof expectedVersion === 'string')) throw new Error('Target operation binding required');
        const services = this.targetServices(), pointerCode = this.pointerCode(publication, request);
        const release = await this.retainedVersion(targetVersion, request);
        if (release.rootCode !== publication.rootCode || release.rootType !== publication.rootType) throw new Error('Target release root mismatch');
        const receiptCode = this.fingerprint({ ...this.scope(request), pointerCode, operationKey });
        let pointer = await this.readRecord(services.pointer, pointerCode, request);
        let receipt = await this.readRecord(services.receipt, receiptCode, request);
        if (receipt && pointer && pointer.revision === 0) {
            pointer = await this.recoverLegacyPointer(command, receipt, pointer, release, request);
        }
        if (receipt) {
            if (receipt.targetVersion !== targetVersion || receipt.publicationCode !== publication.code ||
                receipt.sourceVersion !== publication.sourceVersion || (receipt.previousOnlineVersion ?? null) !== expectedVersion) throw new Error('Target operation replay conflict');
            if (receipt.applied) return { version: targetVersion, receipt: await this.settleReceipt(receipt, pointer, request) };
        }
        if (!pointer) pointer = await this.retain(services.pointer, { ...this.scope(request), code: pointerCode,
            rootType: publication.rootType, rootCode: publication.rootCode }, request);
        if (pointer.receiptCode) {
            const previousReceipt = await this.readRecord(services.receipt, pointer.receiptCode, request);
            if (!previousReceipt) throw new Error('Pointer receipt is missing');
            await this.settleReceipt(previousReceipt, pointer, request);
        }
        if (receipt && pointer.receiptCode === receiptCode) return { version: targetVersion, receipt: await this.settleReceipt(receipt, pointer, request) };
        if ((pointer.version ?? null) !== expectedVersion || !Number.isSafeInteger(expectedRevision) || expectedRevision < 0 ||
            !(pointer.revision === expectedRevision || (expectedRevision === 0 && pointer.revision === 1 && !pointer.receiptCode && (pointer.version ?? null) === null))) throw new Error('Online policy revision conflict');
        if (!receipt) receipt = await this.retain(services.receipt, { ...this.scope(request), code: receiptCode,
            pointerCode, operationKey, publicationCode: publication.code, sourceVersion: publication.sourceVersion,
            targetVersion, ...(expectedVersion === null ? {} : { previousOnlineVersion: expectedVersion }), expectedRevision: pointer.revision,
            fingerprint: release.fingerprint, applied: false }, request);
        if (receipt.expectedRevision !== pointer.revision) throw new Error('Target pointer CAS conflict');
        try {
            await services.pointer.update({ tenant: request.tenant, authData: request.authData,
                query: { ...this.scope(request), code: pointerCode, revision: receipt.expectedRevision },
                model: { version: targetVersion, receiptCode } });
        } catch (error) {
            pointer = await this.readRecord(services.pointer, pointerCode, request);
            if (!pointer || pointer.receiptCode !== receiptCode) throw error;
        }
        pointer = await this.readRecord(services.pointer, pointerCode, request);
        return { version: targetVersion, receipt: await this.settleReceipt(receipt, pointer, request) };
    },
    /** Performs approved nPublish activation; target preparation alone is not visible. */
    activate: async function (publication, request) {
        this.requireSource(request.tenant);
        if (publication.state !== 'ACTIVATING' || !publication.activationOperation) throw new Error('nPublish activation operation required');
        const release = await this.getVersion(publication, request);
        await this.transport(request.tenant).prepareTarget(release, request, publication);
        return this.transport(request.tenant).switchTarget({ publication, operationKey: publication.activationOperation.key,
            targetVersion: release.code, expectedVersion: publication.activationOperation.previousOnlineVersion,
            expectedRevision: publication.activationOperation.previousOnlineRevision }, request);
    },
    /** Restores retained policy through target CAS without touching operational state. */
    rollback: async function (publication, targetVersion, request) {
        this.requireSource(request.tenant);
        if (publication.state !== 'ROLLING_BACK' || !targetVersion || !publication.targetVersion) throw new Error('Retained rollback target required');
        const status = await this.transport(request.tenant).getTargetStatus(publication, request);
        return this.transport(request.tenant).switchTarget({ publication, operationKey: publication.code + ':rollback:' + publication.revision,
            targetVersion, expectedVersion: publication.targetVersion, expectedRevision: status.revision }, request);
    },
    /** Reconciles a known operation only; never repairs pointer identity or resolves latest source. */
    reconcileTarget: async function (publication, operationKey, request) {
        this.requireTarget(request.tenant);
        const services = this.targetServices(), pointerCode = this.pointerCode(publication, request);
        const code = this.fingerprint({ ...this.scope(request), pointerCode, operationKey });
        const receipt = await this.readRecord(services.receipt, code, request);
        if (!receipt || receipt.publicationCode !== publication.code || receipt.sourceVersion !== publication.sourceVersion) throw new Error('Target receipt unavailable');
        const pointer = await this.readRecord(services.pointer, pointerCode, request);
        return { version: receipt.targetVersion, receipt: await this.settleReceipt(receipt, pointer, request) };
    },
    /** Implements the existing provider reconciliation hook for the pinned activation operation. */
    reconcile: function (publication, request) {
        this.requireSource(request.tenant);
        if (!publication.activationOperation) throw new Error('Activation operation required');
        return this.transport(request.tenant).reconcileTarget(publication, publication.activationOperation.key, request);
    },
    /** Resolves one activated policy release, rejecting absence rather than querying source data. */
    readActivated: async function (publication, request) {
        this.requireTarget(request.tenant);
        request = { ...request, authData: structuredClone(request.authData || {}) };
        publication = { ...publication };
        const services = this.targetServices();
        const pointer = await this.readRecord(services.pointer, this.pointerCode(publication, request), request);
        if (!pointer) throw new CLASSES.NodicsError('ERR_PROMOTION_POLICY_NOT_ACTIVE');
        if (!pointer.version) throw new Error('Activated policy pointer is missing its version');
        const receipt = await this.readRecord(services.receipt, pointer.receiptCode, request);
        if (!receipt || receipt.pointerCode !== pointer.code || receipt.targetVersion !== pointer.version ||
            receipt.expectedRevision + 1 !== pointer.revision) throw new Error('Activated policy receipt mismatch');
        const release = await this.retainedVersion(pointer.version, request);
        if (receipt.fingerprint !== release.fingerprint) throw new Error('Activated policy fingerprint mismatch');
        if (release.rootType !== publication.rootType || release.rootCode !== publication.rootCode) throw new Error('Activated root mismatch');
        return structuredClone(release.payload.records);
    },
    /** Selects exactly the original issuer-reviewed policy, without relaxing ordinary publication scope or exposing sibling records. @param {Array} records Verified activated records. @param {Object} binding Private original issuance binding. @returns {Object} Detached pinned policy. */
    sellerPolicyFromRecords: function (records, binding) {
        const matches = records.filter(item => item.schema === 'promotion' && item.policy?.code === binding.promotionCode);
        if (matches.length !== 1) throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
        const policy = matches[0].policy, same = require('node:util').isDeepStrictEqual;
        if (this.fingerprint(policy) !== binding.policyFingerprint || policy.tenant !== binding.tenant ||
            policy.enterpriseCode !== binding.issuerEnterpriseCode || policy.status !== 'ACTIVE' || policy.active === false ||
            policy.enterpriseRef?.moduleName !== 'profile' || policy.enterpriseRef?.schemaName !== 'enterprise' ||
            policy.enterpriseRef.code !== binding.issuerEnterpriseCode ||
            !same(policy.issuerEnterpriseRef, binding.issuerEnterpriseRef) || !same(policy.vendorEnterpriseRef, binding.vendorEnterpriseRef) ||
            !policy.budget || Object.keys(policy.budget).join(',') !== 'limit' ||
            typeof policy.budget.limit !== 'string' || !/^\d+(?:\.\d+)?$/.test(policy.budget.limit))
            throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
        return structuredClone(policy);
    },
    /** Requires a completed current activation for a delegated read, without settling or repairing it. Reuses the canonical activated reader and exact issuer scope. @param {Object} root Pinned root. @param {Object} owner Private issuer read owner. @returns {Promise<Array>} Canonical activated records. */
    readSellerActivated: async function (root, owner) {
        const records = await this.readActivated(root, owner), services = this.targetServices();
        const pointer = await this.readRecord(services.pointer, this.pointerCode(root, owner), owner);
        const receipt = pointer && await this.readRecord(services.receipt, pointer.receiptCode, owner);
        if (!pointer || !receipt || receipt.applied !== true || receipt.pointerCode !== pointer.code ||
            receipt.targetVersion !== pointer.version || receipt.expectedRevision + 1 !== pointer.revision ||
            typeof receipt.operationKey !== 'string' || !receipt.operationKey ||
            receipt.code !== this.fingerprint({ ...this.scope(owner), pointerCode: pointer.code, operationKey: receipt.operationKey }))
            throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
        const release = await this.retainedVersion(pointer.version, owner);
        if (release.payload.tenant !== owner.tenant || release.payload.enterpriseCode !== owner.enterpriseCode ||
            release.rootType !== root.rootType || release.rootCode !== root.rootCode || receipt.fingerprint !== release.fingerprint ||
            this.fingerprint(records) !== this.fingerprint(release.payload.records))
            throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
        return records;
    },
    /** Reads one exact own-issuer Product policy for a privately admitted Product command. Applied retained roots remain the policy owner; mutable state contributes consumption only. */
    readOwnProduct: async function (command, includePolicy) {
        const admission = SERVICE.DefaultPromotionDistributionAdmissionService;
        const { request, projection } = admission.resolveMembershipRead(command);
        this.requireTarget(request.tenant);
        const roots = [...(await this.deliveryRoots(request))], maximum = this.maximumDependencies(request.tenant);
        if (!(await this.deliveryEnabled(request)) || !Array.isArray(roots) || !roots.length || !Number.isSafeInteger(maximum) ||
            maximum < 1 || roots.length > maximum || new Set(roots).size !== roots.length ||
            request.enterpriseCode !== projection.enterpriseCode || request.productCode !== projection.productCode)
            throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
        const authData = SERVICE.DefaultIdentityGovernanceService?.getSystemAuthData();
        if (authData?.isSystem !== true) throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
        const owner = { tenant: request.tenant, enterpriseCode: projection.enterpriseCode, authData };
        const snapshots = [], policies = [];
        await SERVICE.DefaultPromotionSellerPolicyService.productRootPhase(command, async () => {
            for (const rootCode of roots) {
                const root = { rootType: 'promotion', rootCode };
                const pointer = await this.readRecord(this.targetServices().pointer, this.pointerCode(root, owner), owner);
                if (!pointer) {
                    const delegated = await SERVICE.DefaultPromotionSellerPolicyService.productRootOwnership(command, rootCode);
                    if (delegated !== undefined) {
                        snapshots.push({ root, delegated });
                        continue;
                    }
                }
                const records = await this.readSellerActivated(root, owner);
                snapshots.push({ root, records });
                for (const row of records) if (row.schema === 'promotion' && row.policy?.conditions?.sourceProductCode === request.productCode)
                    policies.push(row.policy);
            }
        });
        if (policies.length > 1) throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
        const policy = policies[0], same = require('node:util').isDeepStrictEqual;
        const ref = { moduleName: 'profile', schemaName: 'enterprise', code: owner.enterpriseCode };
        if (policy && (policy.tenant !== owner.tenant || policy.enterpriseCode !== owner.enterpriseCode || policy.status !== 'ACTIVE' ||
            policy.active === false || !same(policy.issuerEnterpriseRef, ref) || !same(policy.vendorEnterpriseRef, ref)))
            throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
        const selected = policy && structuredClone(policy);
        if (includePolicy && selected?.budget) {
            const current = await this.readRecord(SERVICE.DefaultPromotionService, selected.code, owner);
            if (!current || current.tenant !== owner.tenant || current.enterpriseCode !== owner.enterpriseCode ||
                !current.budget || typeof current.budget.spent !== 'string')
                throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
            selected.budget.spent = current.budget.spent;
        }
        await SERVICE.DefaultPromotionSellerPolicyService.productRootPhase(command, async () => {
            for (const snapshot of snapshots) {
                if (snapshot.delegated !== undefined) {
                    if (await this.readRecord(this.targetServices().pointer, this.pointerCode(snapshot.root, owner), owner) ||
                        await SERVICE.DefaultPromotionSellerPolicyService.productRootOwnership(command, snapshot.root.rootCode) !== snapshot.delegated)
                        throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
                } else if (!same(await this.readSellerActivated(snapshot.root, owner), snapshot.records))
                    throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
            }
        });
        admission.resolveMembershipRead(command);
        if (!(await this.deliveryEnabled(request)) || !same((await this.deliveryRoots(request)), roots))
            throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
        if (!selected) return undefined;
        return includePolicy ? selected : { productCode: request.productCode, issuerEnterpriseCode: owner.enterpriseCode };
    },
    /** Returns only own-issuer membership for a privately admitted canonical public Product. */
    readOwnProductIssuer: function (command) {
        return this.readOwnProduct(command, false);
    },
    /** Returns one exact own-issuer policy only to an active Product admission. */
    readOwnProductPolicy: function (command) {
        return this.readOwnProduct(command, true);
    },
    /** Reads only an exact issuer policy and original budget admitted by the Seller bridge's in-flight identity. Constructs a distinct system-owner read context, never a seller impersonating an issuer. No mutation authority is returned. @param {Object} command Exact private bridge envelope. @returns {Promise<Object>} Pure retainedPolicy, consumption-enriched preview policy and safe issuer budget snapshot. */
    readSellerPolicy: async function (command) {
        const bridge = SERVICE.DefaultPromotionSellerPolicyService;
        const { request, binding } = bridge.resolvePolicyRead(command);
        this.requireTarget(request.tenant);
        if (!(await this.deliveryRoots(request)).includes(binding.rootCode)) throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
        const identity = SERVICE.DefaultIdentityGovernanceService;
        if (!identity?.getSystemAuthData) throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
        // The verified original binding alone supplies this private read selector; caller authentication is untouched.
        const owner = { tenant: binding.tenant, enterpriseCode: binding.issuerEnterpriseCode, authData: identity.getSystemAuthData() };
        if (owner.authData?.isSystem !== true) throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
        sellerReads.add(owner);
        try {
            const root = { rootType: 'promotion', rootCode: binding.rootCode };
            const policy = this.sellerPolicyFromRecords(await this.readSellerActivated(root, owner), binding);
            const response = await SERVICE.DefaultPromotionService.get({ tenant: owner.tenant, authData: owner.authData,
                query: { tenant: owner.tenant, enterpriseCode: owner.enterpriseCode, code: binding.promotionCode },
                options: { recursive: false, skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: 2, limit: 2 } });
            const current = isCompleteGeneratedFind(response, 1) ? response.result[0] : undefined;
            const original = current?.budgetAdmission?.command, same = require('node:util').isDeepStrictEqual;
            if (!current || current.tenant !== owner.tenant || current.enterpriseCode !== owner.enterpriseCode || current.code !== binding.promotionCode ||
                current.budget?.limit !== policy.budget.limit || !same(current.issuerEnterpriseRef, binding.issuerEnterpriseRef) ||
                !same(current.vendorEnterpriseRef, binding.vendorEnterpriseRef) || !same(current.enterpriseRef, policy.enterpriseRef) ||
                typeof original?.commandReference !== 'string' || !/^[A-Za-z0-9_.:-]{1,128}$/.test(original.commandReference))
                throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED');
            SERVICE.DefaultPromotionBudgetAdmissionService.replay(current, { tenant: owner.tenant, enterpriseCode: owner.enterpriseCode,
                promotionCode: binding.promotionCode, actorId: original.actorId, contribution: binding.admissionContribution,
                storeCode: binding.storeCode, rootCode: binding.rootCode, policyFingerprint: binding.policyFingerprint,
                commandReference: binding.admissionCommandReference || original.commandReference });
            this.sellerPolicyFromRecords(await this.readSellerActivated(root, owner), binding);
            bridge.resolvePolicyRead(command);
            return { retainedPolicy: policy,
                policy: { ...structuredClone(policy), budget: { limit: policy.budget.limit, spent: current.budget.spent } },
                budget: { tenant: owner.tenant, enterpriseCode: owner.enterpriseCode, promotionCode: binding.promotionCode,
                    revision: current.revision, budget: { limit: policy.budget.limit, spent: current.budget.spent } } };
        } finally { sellerReads.delete(owner); }
    },
    /** Reads an exact coupon-benefit policy under the private accounting identity, with uncached completed-activation checks and no general scope change. @param {Object} command Exact in-flight coupon budget envelope. @returns {Promise<Object>} Original pure retained policy. */
    readCouponBudgetPolicy: async function (command) {
        const bridge = SERVICE.DefaultPromotionCouponBudgetService;
        if (!bridge?.resolveMutation || !bridge.persistenceOwner) throw new CLASSES.NodicsError('ERR_PROMOTION_BUDGET_ADMISSION_UNCONFIRMED');
        const admitted = await bridge.resolveMutation(command), binding = admitted.binding;
        if (admitted.mutationType !== 'COMMIT') throw new CLASSES.NodicsError('ERR_PROMOTION_BUDGET_ADMISSION_UNCONFIRMED');
        const owner = bridge.persistenceOwner(command);
        this.requireTarget(owner.tenant);
        if (!(await this.deliveryRoots(owner)).includes(binding.rootCode)) throw new CLASSES.NodicsError('ERR_PROMOTION_BUDGET_ADMISSION_UNCONFIRMED');
        sellerReads.add(owner);
        try {
            const policy = this.sellerPolicyFromRecords(await this.readSellerActivated({ rootType: 'promotion', rootCode: binding.rootCode }, owner), binding);
            await bridge.resolveMutation(command);
            return policy;
        } finally { sellerReads.delete(owner); }
    },
    /**
     * Returns the domain's release field allowlist; technical schema identities are not runtime policy.
     * @returns {Object<string, string[]>} Policy-only fields keyed by supported source schema.
     */
    policyFields: function () {
        return {
        "promotion": [
                "code",
                "tenant",
                "enterpriseCode",
                "enterpriseRef",
                "issuerEnterpriseRef",
                "vendorEnterpriseRef",
                "versionId",
                "revision",
                "active",
                "name",
                "status",
                "priority",
                "conditions",
                "actions",
                "purchasedCouponPolicy",
                "couponOffer",
                "validFrom",
                "validTo"
        ]
};
    },
    /**
     * Copies a supplied exact-version record into release policy without changing the source.
     * The caller must resolve retained immutable storage; a versionId alone does not prove that.
     * @param {string} schema Supported domain source schema, never an operational schema.
     * @param {Object} record Record returned by the owning exact-version reader.
     * @param {Object} request Trusted tenant and enterprise context.
     * @returns {Object} Detached policy projection, retaining exact version identity.
     * @throws {Error} Missing version, unsupported schema or scope mismatch, before any side effect.
     */
    capturePolicy: function (schema, record, request) {
        const fields = this.policyFields()[schema];
        const enterprise = request && (request.enterpriseCode || request.entCode ||
            request.authData && (request.authData.enterpriseCode || request.authData.entCode));
        if (!Array.isArray(fields) || !record || !request || !request.tenant || !enterprise ||
            record.tenant !== request.tenant || typeof record.code !== 'string' || !record.code ||
            !Number.isSafeInteger(record.versionId) || record.versionId < 0) {
            throw new Error('Promotion policy requires an exact version and trusted scope');
        }
        const association = this.enterpriseCodeFrom(record.enterpriseRef);
        if ((association || record.enterpriseCode) !== enterprise ||
            (record.enterpriseCode && record.enterpriseCode !== enterprise)) {
            throw new Error('Promotion policy escaped its enterprise boundary');
        }
        const policy = {};
        if (record.couponOffer !== undefined) SERVICE.DefaultCouponOfferService.validate(record.couponOffer, request.tenant);
        for (const field of fields) {
            if (Object.prototype.hasOwnProperty.call(record, field)) policy[field] = structuredClone(record[field]);
        }
        for (const field of ['enterpriseRef', 'issuerEnterpriseRef', 'vendorEnterpriseRef']) {
            if (record[field] !== undefined) {
                const code = this.enterpriseCodeFrom(record[field]);
                if (typeof code !== 'string' || !code) throw new Error('Promotion policy requires a valid enterprise reference');
                policy[field] = { moduleName: 'profile', schemaName: 'enterprise', code };
            }
        }
        if (record.budget !== undefined) {
            if (!record.budget || typeof record.budget !== 'object' || Array.isArray(record.budget) ||
                typeof record.budget.limit !== 'string') throw new Error('Promotion budget policy requires an exact limit');
            policy.budget = { limit: record.budget.limit };
        }
        return policy;
    },
    /** Resolves a Profile enterprise association without copying an enterprise record. */
    enterpriseCodeFrom: function (value) {
        return typeof value === 'string' ? value : value && typeof value === 'object' && !Array.isArray(value)
            ? value.code || value.ref || value.id : undefined;
    },
    /**
     * Rejects the old direct-to-Online restore path before accessing any generated service.
     * @param {Object} request Authenticated request; caller flags cannot qualify installed migration.
     * @param {Object} input Legacy transport payload; never restored or published here.
     * @returns {Promise<never>} Rejected until owner integration replaces this transport via nPublish.
     */
    restoreOperational: async function (request, input) {
        throw new CLASSES.NodicsError('ERR_PUB_00006',
            'Promotion publication requires qualified immutable migration and nPublish target activation; mutable restoration is disabled');
    }
};
