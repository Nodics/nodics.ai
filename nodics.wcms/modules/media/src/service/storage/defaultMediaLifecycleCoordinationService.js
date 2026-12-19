/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const { isConfirmedGeneratedRevisionUpdate } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const mediaPolicy = require('../../utils/utils');

/**
 * @module media/service/storage/DefaultMediaLifecycleCoordinationService
 * @description Lets an owning capability bind retention and legal-hold policy while media alone mutates storage lifecycle.
 * @layer service
 * @owner media
 * @override Storage providers may replace deletion mechanics while retaining purpose, hold, optimistic version, and safe result contracts.
 */
module.exports = {
    /** Completes initialization without opening an additional resource. */
    init: function () { return Promise.resolve(true); },
    /** Completes post-initialization after dependencies are available. */
    postInit: function () { return Promise.resolve(true); },
    /** Returns the available record collection from the owning persistence result without mutating it. */
    records: function (value) { return value && Array.isArray(value.result) ? value.result : []; },
    /** Resolves installed metadata mode; policy opt-in cannot silently use an unmigrated model. */
    isVersioned: function (request) {
        const models = typeof NODICS !== 'undefined' && typeof NODICS.getModels === 'function' && NODICS.getModels('media', request.tenant);
        const name = typeof UTILS !== 'undefined' && typeof UTILS.createModelName === 'function' && UTILS.createModelName('media');
        const model = models && name && models[name];
        const owner = typeof NODICS !== 'undefined' && NODICS.getModule?.('media');
        const effective = owner?.rawSchema?.media || model?.rawSchema;
        if (model && model.versioned === true) {
            if (!model.rawSchema || model.rawSchema.versionedReadMode !== 'CURRENT') throw this.error('ERR_MED_00014', 'Media writers require CURRENT versioned metadata');
            return true;
        }
        if (effective?.isVersionedEnabled === true || effective?.versioned === true) {
            throw this.error('ERR_MED_00014', 'Installed Media versioned metadata is unavailable');
        }
        if (owner && (!effective || !model)) {
            throw this.error('ERR_MED_00014', 'Installed Media metadata is unavailable');
        }
        return false;
    },
    /** Uses generated immutable updates and verifies the exact successor without bypassing cache/event ownership. */
    updateMetadata: async function (request, media, patch) {
        if (!this.isVersioned(request)) {
            const receipt = await SERVICE.DefaultMediaService.update({ tenant: request.tenant, authData: request.authData,
                query: { code: media.code, version: media.version ?? { $exists: false },
                    legalHold: media.legalHold ?? { $exists: false } }, model: { $set: patch } });
            if (!isConfirmedGeneratedRevisionUpdate(receipt)) throw this.error('ERR_MED_00014', 'Media metadata update was not confirmed');
            return receipt;
        }
        if (!Number.isSafeInteger(media.versionId) || media.versionId < 0 || media.versionId === Number.MAX_SAFE_INTEGER ||
            (request.versionId !== undefined && request.versionId !== media.versionId)) throw this.error('ERR_MED_00014', 'Media metadata version conflict');
        const fields = Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined));
        if (Object.keys(fields).some(key => key.startsWith('$') || ['_id', 'code', 'versionId'].includes(key))) throw this.error('ERR_MED_00014', 'Invalid Media metadata update');
        await SERVICE.DefaultMediaService.update({ tenant: request.tenant, authData: request.authData,
            query: { code: media.code, versionId: media.versionId }, model: fields });
        const rows = this.records(await SERVICE.DefaultMediaService.get({ tenant: request.tenant, authData: request.authData,
            query: { code: media.code, versionId: media.versionId + 1 }, searchOptions: { pageSize: 2, pageNumber: 1 } }));
        const equal = require('lodash').isEqual;
        if (rows.length !== 1 || rows[0].code !== media.code || rows[0].versionId !== media.versionId + 1 ||
            Object.entries(fields).some(([key, value]) => !equal(rows[0][key], value))) throw this.error('ERR_MED_00014', 'Media successor was not acknowledged');
        return rows[0];
    },
    /** Keeps physical history/retained cleanup closed until a reference-aware purge is qualified. */
    assertPhysicalCleanup: async function (request) {
        const media = typeof CONFIG !== 'undefined' && CONFIG.get('media') || {};
        const owner = SERVICE.DefaultMediaRetainedPublicationService;
        let retained = media.publication?.versionProviderEnabled === true;
        if (!retained) {
            try { retained = await mediaPolicy.mediaRetainedPublicationEnabled(request, media.publication, owner); }
            catch (_) { retained = true; }
        }
        if (retained || this.isVersioned(request)) {
            throw this.error('ERR_MED_00019', 'Physical cleanup is disabled for versioned or retained Media');
        }
    },

    /**

     * Loads the module artifact within the media-owned layered contract.

     *

     * @param {*} request Value defined by the surrounding Nodics operation contract.

     * @returns {*} The synchronous value or Promise produced by the implementation.

     * @throws Propagates validation, authorization, persistence, or delegated service failures.

     * @override Later project or customer modules may override this exported extension point.

     */

    load: async function (request) {
        return this.loadScoped(request, SERVICE.DefaultMediaService, request.mediaCode);
    },

    /** Review one private upload at its actual version. This read grants no removal or release of a hold. */
    customerReleaseDecision: async function (request,input) {
        const auth=request.authData, security=SERVICE.DefaultSecuredRequestPipelineService;
        const deny=()=>{throw this.error('ERR_MED_00019','Customer Media release is protected');};
        const admitted=()=>{
            SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
            if (CONFIG.get('runtimeRole')?.publication!=='STAGED' || auth!==request.authData ||
                auth?.principalType!=='human' || !auth.loginId || auth.isSystem || auth.runtimeScope ||
                !auth.entCode || auth.tenant!==request.tenant || !request.tenant ||
                !security.isPermissionGranted('media.cleanup.manage',security.getGrantedPermissions(request),{})) deny();
        };
        admitted();
        const {mediaCode,ownerReference,checksum}=input || {};
        if (Object.keys(input||{}).sort().join()!=='checksum,mediaCode,ownerReference' ||
            ![mediaCode,ownerReference].every(v=>typeof v==='string' && v.trim()) ||
            !/^[0-9a-f]{64}$/.test(checksum)) deny();
        const target={tenant:request.tenant,authData:auth,mediaCode};
        // CURRENT versions can enter review and are always retained. The physical removal gate is independent.
        const versioned=this.isVersioned(target);
        if (!versioned) await this.assertPhysicalCleanup(target);
        const current=structuredClone(await this.load(target));
        const version=versioned ? current.versionId : current.version;
        if (current.active!==true || current.ownerType!=='CUSTOMER' || current.ownerReference!==ownerReference ||
            current.businessPurpose!=='CUSTOMER_SUBMISSION' || current.reusable!==false ||
            current.enterpriseCode && current.enterpriseCode!==auth.entCode ||
            current.checksum!==checksum || !Number.isSafeInteger(version) || version<0 ||
            current.status!=='READY' || current.formatCode!=='original' || current.legalHold || current.publication ||
            current.publishedAt || current.publicSafe || current.retained ||
            current.retentionUntil!=null && !(mediaPolicy.mediaTimestamp(current.retentionUntil)<=Date.now()) ||
            await SERVICE.DefaultMediaCleanupLifecycleService.hasActiveReferences(current,target)) deny();
        if (!require('node:util').isDeepStrictEqual(current,await this.load(target))) deny();
        if (this.isVersioned(target)!==versioned) deny();
        if (!versioned) await this.assertPhysicalCleanup(target);
        admitted();
        return {mediaCode,checksum,version,versioned,enterpriseCode:auth.entCode,
            tenant:auth.tenant,status:'REVIEWABLE',deletionAuthorized:false};
    },

    /** Loads one governed media reference by code. */
    loadReference: async function (request) {
        return this.loadScoped(request, SERVICE.DefaultMediaReferenceService, request.referenceCode);
    },

    /** A lookup for a destructive operation must identify one current record in the same scope. */
    loadScoped: async function (request, owner, code) {
        if (typeof code !== 'string' || !code.trim()) throw this.error('ERR_MED_00001', 'A Media code is required.');
        const response = await owner.get({ tenant: request.tenant, authData: request.authData, skipcache: true,
            options: { skipItemCache: true, recursive: false }, query: { code }, searchOptions: { pageSize: 2, pageNumber: 1 } });
        const rows = response?.result;
        if (!mediaPolicy.mediaPageConfirmed(response, rows, 1, true) || rows[0]?.code !== code ||
            (rows[0].tenant !== undefined && rows[0].tenant !== request.tenant)) {
            throw this.error('ERR_MED_00001', 'The scoped Media record could not be confirmed.');
        }
        return rows[0];
    },

    /** Apply only to the reviewed owner, asset and evidence. Never acknowledge an uncertain or superseded write. */
    persistReference: async function (request, reference, model) {
        const query = { code: reference.code };
        for (const key of ['ownerModule', 'ownerSchema', 'ownerCode', 'mediaCode', 'mediaSetCode', 'relationType',
            'status', 'active', 'version', 'revision', 'position', 'enterpriseCode', 'evidence']) {
            query[key] = reference[key] === undefined ? { $exists: false } : { $eq: reference[key] };
        }
        const evidence = require('lodash').omitBy(model.evidence, value => value === undefined);
        const receipt = await SERVICE.DefaultMediaReferenceService.update({ tenant: request.tenant, authData: request.authData,
            query, model: { mediaCode: model.mediaCode, status: model.status, evidence } });
        if (!isConfirmedGeneratedRevisionUpdate(receipt)) throw this.error('ERR_MED_00020', 'The Media reference update was not confirmed.');
        const current = await this.loadReference(request);
        const equal = require('lodash').isEqual;
        if (['ownerModule', 'ownerSchema', 'ownerCode', 'relationType', 'mediaCode', 'mediaSetCode', 'status', 'active', 'position', 'enterpriseCode'].some(key =>
            current[key] !== model[key]) || !equal(current.evidence, evidence) ||
            (current.status === 'ACTIVE' && !mediaPolicy.mediaReferenceLicenseCurrent(current.evidence))) {
            throw this.error('ERR_MED_00020', 'The Media reference changed during its update.');
        }
    },

    /** Ensures replacement media has backend-calculated checksum evidence before approval. */
    assertChecksumEvidence: function (media, request) {
        if (typeof media.checksum !== 'string' || !media.checksum.trim()) {
            throw this.error('ERR_MED_00020', 'Media checksum evidence is required.');
        }
        if ((request.checksum !== undefined && request.checksum !== media.checksum) ||
            (request.checksumAlgorithm !== undefined && request.checksumAlgorithm !== mediaPolicy.mediaUploadChecksum(media))) {
            throw this.error('ERR_MED_00020', 'Media checksum evidence does not match the stored asset.');
        }
        return media.checksum;
    },

    /**
     * Bind each rights decision to the signed operator and current reference.
     * @param {Object} request Tenant and human identity verified at the management route.
     * @returns {Promise<Object>} The original target and signed actor. No body field selects the actor.
     */
    referenceDecision: async function (request) {
        const operator = () => {
            const auth = request.authData;
            if (auth?.principalType !== 'human' || auth.isSystem || auth.runtimeScope ||
                typeof auth.loginId !== 'string' || !auth.loginId.trim())
                throw this.error('ERR_MED_00020', 'A signed Media operator is required.');
            SERVICE.DefaultMediaLibraryService.assertOperator(request, 'media.reference.lifecycle.manage');
            return { login: auth.loginId, tenant: request.tenant, enterprise: auth.entCode, code: request.referenceCode };
        };
        const actor = operator();
        const reference = await this.loadReference(request);
        const verify = () => {
            if (!require('lodash').isEqual(actor, operator()) || reference.code !== actor.code ||
                reference.active === false || reference.status === 'RETIRED' ||
                (reference.enterpriseCode && reference.enterpriseCode !== actor.enterprise) ||
                (request.targetCode !== undefined && request.targetCode !== reference.ownerCode))
                throw this.error('ERR_MED_00020', 'The reviewed Media target is unavailable.');
        };
        verify();
        return { reference, login: actor.login, verify };
    },

    /** Place a scheduled in-app notice on the actual reference. A new rights decision supersedes the old notice. */
    scheduleRightsNotice: function (request, reference, evidence, login) {
        const previous = reference.evidence || {};
        delete evidence.rightsNotice;
        if (reference.mediaCode !== request.mediaCode && request.mediaCode && reference.mediaCode && previous.checksum) {
            evidence.previousUse = { mediaCode:reference.mediaCode, checksum:previous.checksum,
                checksumAlgorithm:previous.checksumAlgorithm, approvalTimestamp:previous.approvalTimestamp,
                targetCode:reference.ownerCode, licenseExpiresAt:previous.licenseExpiresAt, noticeReceipt:previous.rightsNotice?.receipt };
            for (const key of Object.keys(evidence.previousUse))
                if (evidence.previousUse[key] === undefined) delete evidence.previousUse[key];
        }
        const schedule = request.rightsNotice;
        if (schedule === undefined) return;
        if (!schedule || !Number.isSafeInteger(schedule.leadDays) || schedule.leadDays <= 0 ||
            Object.keys(schedule).some(key => !['leadDays','recipient'].includes(key)) ||
            typeof schedule.recipient !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9@._:+-]{0,255}$/.test(schedule.recipient) ||
            !evidence.licenseExpiresAt || !mediaPolicy.mediaReferenceLicenseCurrent(evidence) ||
            !reference.enterpriseCode || reference.enterpriseCode !== request.authData.entCode)
            throw this.error('ERR_MED_00020','A current licence, employee and advance notice period are required.');
        const due = Date.parse(evidence.licenseExpiresAt) - schedule.leadDays * 86400000;
        if (!Number.isSafeInteger(due) || due < 0) throw this.error('ERR_MED_00020','Invalid notice period.');
        evidence.rightsNotice = { recipient:schedule.recipient, scheduledBy:login, dueAt:new Date(due).toISOString(),
            licenseExpiresAt:evidence.licenseExpiresAt, checksum:evidence.checksum, mediaCode:request.mediaCode || reference.mediaCode };
    },
    /** Find due notices for this signed employee. Never take a recipient or scope selector from the client. */
    dueRightsNotices: async function (request) {
        const actor = structuredClone(request.authData);
        const tenant = request.tenant;
        const now = new Date().toISOString();
        const fail = () => { throw this.error('ERR_MED_00020','The rights notice page could not be confirmed.'); };
        const verify = () => {
            if (actor?.principalType !== 'human' || actor.tokenType !== 'access' || actor.isSystem || actor.runtimeScope ||
                !tenant || actor.tenant !== tenant || tenant !== request.tenant || !actor.entCode || !actor.loginId ||
                !require('lodash').isEqual(actor,request.authData)) fail();
            SERVICE.DefaultMediaLibraryService.assertOperator(request,'media.reference.lifecycle.manage');
        };
        verify();
        const after = request.after;
        if (after !== undefined && !SERVICE.DefaultMediaLibraryService.identifier(after)) fail();
        const size = mediaPolicy.mediaOperationalPageSize();
        const page = await SERVICE.DefaultMediaReferenceService.get({tenant,authData:request.authData,skipcache:true,
            options:{skipItemCache:true,recursive:false},searchOptions:{pageSize:size,pageNumber:1,sort:{code:1}},
            query:{active:true,enterpriseCode:actor.entCode,status:{$ne:'RETIRED'},
                'evidence.rightsNotice.recipient':actor.loginId,'evidence.rightsNotice.dueAt':{$lte:now},
                'evidence.rightsNotice.receipt':{$exists:false},...(after ? {code:{$gt:after}} : {})}});
        verify();
        if (!mediaPolicy.mediaPageConfirmed(page,page?.result,size)) fail();
        const records = [];
        let cursor = after;
        for (const item of page.result) {
            const notice = item?.evidence?.rightsNotice;
            if (!SERVICE.DefaultMediaLibraryService.identifier(item?.code) || (cursor && item.code <= cursor) ||
                item.active !== true || item.status === 'RETIRED' || (item.tenant !== undefined && item.tenant !== tenant) ||
                item.enterpriseCode !== actor.entCode || notice?.recipient !== actor.loginId || notice.receipt ||
                !(Date.parse(notice.dueAt) <= Date.parse(now)) || notice.mediaCode !== item.mediaCode ||
                !notice.checksum || notice.checksum !== item.evidence.checksum || item.evidence.targetCode !== item.ownerCode ||
                notice.licenseExpiresAt !== item.evidence.licenseExpiresAt) fail();
            cursor = item.code;
            records.push({referenceCode:item.code,licenseExpiresAt:notice.licenseExpiresAt});
        }
        return {records,next:records.length === size ? cursor : null};
    },
    /** Deliver the exact version in-app. Only a second signed acknowledgement proves it was received. */
    rightsNotice: async function (request) {
        const { reference, login, verify } = await this.referenceDecision(request);
        const evidence = reference.evidence;
        const notice = evidence?.rightsNotice;
        const fail = () => { throw this.error('ERR_MED_00020','This notice is unavailable or has changed.'); };
        if (!notice || reference.enterpriseCode !== request.authData.entCode || notice.recipient !== login ||
            evidence.targetCode !== reference.ownerCode || notice.mediaCode !== reference.mediaCode ||
            !notice.checksum || notice.checksum !== evidence.checksum || notice.licenseExpiresAt !== evidence.licenseExpiresAt ||
            !(Date.parse(notice.dueAt) <= Date.now())) fail();
        const asset = await this.load({...request,mediaCode:reference.mediaCode});
        if (!SERVICE.DefaultMediaLibraryService.inScope(asset,request)) fail();
        this.assertChecksumEvidence(asset,evidence);
        const digest = require('node:crypto').createHash('sha256').update(JSON.stringify([request.tenant,reference.enterpriseCode,
            reference.code,reference.ownerModule,reference.ownerSchema,reference.ownerCode,notice.mediaCode,notice.checksum,
            notice.licenseExpiresAt,notice.dueAt,login,evidence.approvalTimestamp])).digest('hex');
        verify();
        let receipt = notice.receipt;
        if (receipt && (receipt.digest !== digest || receipt.employee !== login)) fail();
        if (request.acknowledge !== undefined) {
            if (request.acknowledge !== digest) fail();
            if (!receipt) {
                if (reference.status === 'ACTIVE' && !mediaPolicy.mediaReferenceLicenseCurrent(evidence)) fail();
                receipt = { digest, employee:login, receivedAt:new Date().toISOString() };
                await this.persistReference(request,reference,{...reference,evidence:{...evidence,rightsNotice:{...notice,receipt}}});
            }
        }
        verify();
        return { digest, referenceCode:reference.code, mediaCode:reference.mediaCode, targetCode:reference.ownerCode,
            licenseExpiresAt:notice.licenseExpiresAt, receivedAt:receipt?.receivedAt, previousUse:evidence.previousUse };
    },
    /** Build a review for one Media use. No caller can choose its target, approval status or reviewer. */
    referenceReview: function (request, reference, media) {
        const library = SERVICE.DefaultMediaLibraryService, evidence = reference.evidence || {};
        const reject = () => { throw this.error('ERR_MED_00020', 'Reload this image use before making a decision.'); };
        if (CONFIG.get('runtimeRole')?.publication !== 'STAGED' ||
            reference.mediaSetCode || reference.mediaCode !== media.code || reference.status !== 'INACTIVE' ||
            ![reference.code, reference.ownerModule, reference.ownerSchema, reference.ownerCode, media.code]
                .every(code => library.identifier(code)) ||
            !library.inScope(media, request) || media.active !== true || media.status !== 'READY' ||
            media.access !== 'PUBLIC' || !Number.isSafeInteger(media.versionId) || media.versionId < 0 ||
            mediaPolicy.mediaUploadChecksum(media) !== 'sha256' || !/^[a-f0-9]{64}$/.test(media.checksum)) reject();
        if (evidence.deactivatedAt || evidence.deactivatedBy || evidence.deactivationReason) reject();
        const approved = evidence.approvalStatus === 'APPROVED';
        if (approved && evidence.reviewedUse &&
            !require('lodash').isEqual(evidence.reviewedUse, this.reviewedUse(reference, media))) reject();
        if (approved && (evidence.targetCode !== reference.ownerCode || evidence.rightsStatus !== 'APPROVED' ||
            evidence.checksum !== media.checksum || evidence.checksumAlgorithm !== 'sha256' ||
            !mediaPolicy.mediaReferenceLicenseCurrent(evidence) || evidence.productionUseAllowed === true)) reject();
        const review = { referenceCode: reference.code, mediaCode: media.code, versionId: media.versionId,
            checksum: media.checksum, ownerModule: reference.ownerModule, ownerSchema: reference.ownerSchema,
            targetCode: reference.ownerCode, decision: approved ? 'activate' : 'approve' };
        const reviewDigest = require('node:crypto').createHash('sha256').update(JSON.stringify([
            request.tenant, request.authData.entCode, request.authData.loginId, review, reference.revision,
            reference.version, reference.position, reference.relationType, evidence, media.enterpriseCode,
            media.ownerReference, media.ownerType, media.ownerModule, media.legalHold
        ])).digest('hex');
        return { ...review, reviewDigest };
    },

    /** Signed read-only preparation. The separate write repeats the review against the current owner records. */
    inspectReference: async function (request) {
        const { reference, verify } = await this.referenceDecision(request);
        const media = await this.load({ ...request, mediaCode: reference.mediaCode });
        verify();
        return this.referenceReview(request, reference, media);
    },

    /** Pin the reviewed use across the separate approval and activation commands. */
    reviewedUse: function (reference, media) {
        return { ownerModule: reference.ownerModule, ownerSchema: reference.ownerSchema,
            ownerCode: reference.ownerCode, mediaCode: media.code, versionId: media.versionId,
            relationType: reference.relationType ?? null, position: reference.position ?? null };
    },

    /** Reject a changed selection on a reviewed action without substituting a different image or employee. */
    confirmReferenceReview: function (request, reference, media, decision) {
        if (request.reviewDigest === undefined) return;
        const current = this.referenceReview(request, reference, media);
        if (decision !== current.decision || request.reviewDigest !== current.reviewDigest ||
            request.targetCode !== current.targetCode || request.mediaCode !== current.mediaCode ||
            request.checksum !== current.checksum || decision === 'approve' &&
            (request.usageScope !== 'TARGET_ONLY' || ![request.sourceSystem, request.licenseType, request.assetOwner]
                .every(value => typeof value === 'string' && value.trim() && value.length <= 160)))
            throw this.error('ERR_MED_00020', 'The selected use or its rights information changed.');
    },

    /** Approves rights and target usage without activating the reference. */
    approveReference: async function (request) {
        const { reference, login, verify } = await this.referenceDecision(request);
        const media = await this.load(Object.assign({}, request, { mediaCode: request.mediaCode || reference.mediaCode }));
        if (!SERVICE.DefaultMediaLibraryService.inScope(media, request))
            throw this.error('ERR_MED_00020', 'The reference asset is outside the current Enterprise.');
        this.confirmReferenceReview(request, reference, media, 'approve');
        const checksum = this.assertChecksumEvidence(media, request);
        const evidence = Object.assign({}, reference.evidence || {}, {
            rightsStatus: 'APPROVED',
            approvalStatus: 'APPROVED',
            approvedReferenceSiteAsset: false,
            productionUseAllowed: false,
            checksum: checksum,
            checksumAlgorithm: mediaPolicy.mediaUploadChecksum(media),
            sourceSystem: request.sourceSystem,
            licenseType: request.licenseType,
            assetOwner: request.assetOwner,
            reviewer: login,
            approvalTimestamp: new Date().toISOString(),
            targetType: request.targetType || reference.relationType,
            targetCode: reference.ownerCode,
            usageScope: request.usageScope || 'TARGET_ONLY'
        });
        if (request.reviewDigest !== undefined) {
            evidence.reviewedUse = this.reviewedUse(reference, media);
        }
        if (request.mediaCode && request.mediaCode !== reference.mediaCode) {
            delete evidence.licenseExpiresAt;
            if (reference.evidence?.licenseExpiresAt && !Object.hasOwn(request,'licenseExpiresAt'))
                throw this.error('ERR_MED_00020','Supply the replacement licence before renewing a time-limited use.');
        }
        if (Object.hasOwn(request, 'licenseExpiresAt')) evidence.licenseExpiresAt = request.licenseExpiresAt;
        this.scheduleRightsNotice(request,reference,evidence,login);
        if (!mediaPolicy.mediaReferenceLicenseCurrent(evidence))
            throw this.error('ERR_MED_00020', 'Current licence evidence is required for this reference.');
        const model = Object.assign({}, reference, { mediaCode: media.code, status: 'INACTIVE', evidence });
        verify();
        await this.persistReference(request, reference, model);
        return { referenceCode: reference.code, mediaCode: media.code, approved: true, activated: false, evidence };
    },

    /** Activates an already approved media reference for the target usage. */
    activateReference: async function (request, reviewed) {
        const { reference, login, verify } = await this.referenceDecision(request);
        if (reviewed && !require('lodash').isEqual(reference, reviewed))
            throw this.error('ERR_MED_00020', 'The reviewed reference has changed.');
        const evidence = Object.assign({}, reference.evidence || {});
        if (evidence.targetCode !== reference.ownerCode ||
            evidence.approvalStatus !== 'APPROVED' || !evidence.checksum) throw this.error('ERR_MED_00020', 'Approved checksum evidence is required before activation.');
        const media = await this.load({ ...request, mediaCode: reference.mediaCode });
        if (!SERVICE.DefaultMediaLibraryService.inScope(media, request))
            throw this.error('ERR_MED_00020', 'The reference asset is outside the current Enterprise.');
        if (evidence.reviewedUse && (evidence.deactivatedAt ||
            !require('lodash').isEqual(evidence.reviewedUse, this.reviewedUse(reference, media))))
            throw this.error('ERR_MED_00020', 'A new approval is required for this use.');
        this.confirmReferenceReview(request, reference, media, 'activate');
        this.assertChecksumEvidence(media, evidence);
        if (evidence.rightsStatus !== 'APPROVED' || !mediaPolicy.mediaReferenceLicenseCurrent(evidence))
            throw this.error('ERR_MED_00020', 'Current rights approval is required for activation.');
        const nextEvidence = Object.assign({}, evidence, {
            productionUseAllowed: true,
            activationRevision: String(Number(reference.revision || reference.version || 0) + 1),
            activatedBy: login,
            activatedAt: new Date().toISOString()
        });
        const model = Object.assign({}, reference, { status: 'ACTIVE', evidence: nextEvidence });
        verify();
        await this.persistReference(request, reference, model);
        return { referenceCode: reference.code, mediaCode: reference.mediaCode, approved: true, activated: true, evidence: nextEvidence };
    },

    /** Deactivates a reference while retaining previous approval and rollback evidence. */
    deactivateReference: async function (request, reviewed) {
        const { reference, login, verify } = await this.referenceDecision(request);
        if (reviewed && !require('lodash').isEqual(reference, reviewed))
            throw this.error('ERR_MED_00020', 'The reviewed reference has changed.');
        const evidence = Object.assign({}, reference.evidence || {}, {
            productionUseAllowed: false,
            deactivationReason: request.reasonCode || 'DEACTIVATION_REQUESTED',
            deactivatedBy: login,
            deactivatedAt: new Date().toISOString(),
            recoveryNote: request.recoveryNote
        });
        const model = Object.assign({}, reference, { status: 'INACTIVE', evidence });
        verify();
        await this.persistReference(request, reference, model);
        return { referenceCode: reference.code, mediaCode: reference.mediaCode, deactivated: true, evidence };
    },

    /**

     * Executes the bind operation within the media-owned layered contract.

     *

     * @param {*} request Value defined by the surrounding Nodics operation contract.

     * @returns {*} The synchronous value or Promise produced by the implementation.

     * @throws Propagates validation, authorization, persistence, or delegated service failures.

     * @override Later project or customer modules may override this exported extension point.

     */

    bind: async function (request) {
        const media = await this.load(request);
        if (media.businessPurpose && media.businessPurpose !== request.businessPurpose) throw this.error('ERR_MED_00001', 'Media purpose cannot be rebound.');
        if (media.ownerReference && media.ownerReference !== request.ownerReference && media.reusable !== true) throw this.error('ERR_MED_00001', 'Media owner cannot be rebound.');
        const legalHold = media.legalHold === true || request.legalHold === true;
        const retentionUntil = request.retentionUntil ?? media.retentionUntil;
        await this.updateMetadata(request, media, { businessPurpose: request.businessPurpose, ownerType: request.ownerType,
            ownerReference: request.ownerReference, reusable: request.reusable === true, retentionUntil, legalHold,
            version: Number(media.version || 0) + 1 });
        return { mediaCode: media.code, businessPurpose: request.businessPurpose, retentionUntil, legalHold };
    },

    /**

     * Executes the set legal hold operation within the media-owned layered contract.

     *

     * @param {*} request Value defined by the surrounding Nodics operation contract.

     * @returns {*} The synchronous value or Promise produced by the implementation.

     * @throws Propagates validation, authorization, persistence, or delegated service failures.

     * @override Later project or customer modules may override this exported extension point.

     */

    setLegalHold: async function (request) {
        if (typeof request.legalHold !== 'boolean') throw this.error('ERR_MED_00019', 'An explicit Media hold decision is required.');
        const media = await this.load(request);
        await this.updateMetadata(request, media, { legalHold: request.legalHold === true, version: Number(media.version || 0) + 1 });
        return { mediaCode: media.code, legalHold: request.legalHold === true };
    },

    /**

     * Deletes expired within the media-owned layered contract.

     *

     * @param {*} request Value defined by the surrounding Nodics operation contract.

     * @returns {*} The synchronous value or Promise produced by the implementation.

     * @throws Propagates validation, authorization, persistence, or delegated service failures.

     * @override Later project or customer modules may override this exported extension point.

     */

    deleteExpired: async function (request) {
        await this.assertPhysicalCleanup(request);
        const media = require('lodash').cloneDeep(await this.load(request));
        if (media.legalHold === true || request.legalHold === true) throw this.error('ERR_MED_00019', 'Media deletion is blocked by legal hold.');
        const elapsed = mediaPolicy.mediaTimestamp(media.retentionUntil) <= mediaPolicy.mediaRetentionClock(request.now);
        if (!elapsed) throw this.error('ERR_MED_00019', 'Media retention has not elapsed.');
        if (media.status === 'DELETED') return { mediaCode: media.code, deleted: true, idempotent: true };
        const cleanup = SERVICE.DefaultMediaCleanupLifecycleService;
        if (typeof cleanup?.hasActiveReferences !== 'function' || await cleanup.hasActiveReferences(media, request)) {
            throw this.error('ERR_MED_00019', 'Media deletion requires verified absence of active references.');
        }
        const current = require('lodash').cloneDeep(await this.load(request));
        if (!require('lodash').isEqual(media, current) || current.legalHold === true ||
            (current.version !== undefined && (!Number.isSafeInteger(current.version) || current.version < 0 || current.version >= Number.MAX_SAFE_INTEGER)) ||
            (request.businessPurpose !== undefined && current.businessPurpose !== request.businessPurpose) ||
            (request.checksum !== undefined && current.checksum !== request.checksum) ||
            (request.version !== undefined && current.version !== request.version)) {
            throw this.error('ERR_MED_00019', 'Media changed during cleanup.');
        }
        const removed = await SERVICE.DefaultMediaStorageProviderRegistryService.remove({ tenant: request.tenant,
            authData: request.authData, providerCode: current.providerCode, storageKey: current.storageKey });
        if (!mediaPolicy.mediaRemovalConfirmed(removed, current))
            throw this.error('ERR_MED_00006', 'Media removal was not acknowledged.');
        const receipt = await SERVICE.DefaultMediaService.update({ tenant: request.tenant, authData: request.authData,
            query: { code: current.code, version: current.version ?? { $exists: false }, storageKey: current.storageKey,
                providerCode: current.providerCode, legalHold: { $ne: true }, retentionUntil: current.retentionUntil,
                checksum: current.checksum ?? { $exists: false } },
            model: { $set: { status: 'DELETED', storageKey: 'deleted', version: (current.version ?? 0) + 1 },
                $unset: { relativePath: '', fullPath: '', url: '', accessUrl: '' } } });
        if (!isConfirmedGeneratedRevisionUpdate(receipt)) throw this.error('ERR_MED_00019', 'Media cleanup metadata was not confirmed.');
        return { mediaCode: media.code, deleted: true, idempotent: false };
    },

    /**

     * Executes the error operation within the media-owned layered contract.

     *

     * @param {*} code Value defined by the surrounding Nodics operation contract.

     * @param {*} message Value defined by the surrounding Nodics operation contract.

     * @returns {*} The synchronous value or Promise produced by the implementation.

     * @throws Propagates validation, authorization, persistence, or delegated service failures.

     * @override Later project or customer modules may override this exported extension point.

     */

    error: function (code, message) { const error = new Error(message); error.code = code; return error; }
};
