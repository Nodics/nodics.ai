/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module media/service/defaultMediaReadinessRepairService
 * @description Resolve one signed Staged intervention from current owner evidence under the durable BackOffice claim.
 * @owner media
 * @layer service
 * @override Extend only with a scoped proposal, owner compare-and-set and verified acknowledgement.
 */
const crypto = require('node:crypto');
const policy = require('../utils/utils');
const equal = require('lodash').isEqual;
module.exports = {
    /** Only the listed operation, blocker and permission triples can ever be paired. */
    operations: function () {
        return [
            ['media.repairObjects','REPAIR_MEDIA_OBJECT_METADATA','MEDIA_OBJECT_METADATA_INCOMPLETE','media.upload.create'],
            ['media.reconcilePhysicalArtifacts','RECONCILE_MEDIA_PHYSICAL_ARTIFACTS','MEDIA_PHYSICAL_ARTIFACT_MISSING','media.upload.create'],
            ['media.reconcileReferences','RECONCILE_MEDIA_REFERENCES','MEDIA_REFERENCE_BROKEN','media.reference.lifecycle.manage'],
            ['media.cleanup.reviewCandidates','REVIEW_MEDIA_CLEANUP_CANDIDATES','MEDIA_CLEANUP_REVIEW_REQUIRED','media.cleanup.manage']
        ].map(([operation, action, blockerCode, permission]) => ({ operation, action, blockerCode, permission }));
    },
    /** Supply only exact operations to the owner registry. */
    repairCapability: function () {
        return { repairContractVersion: 1, supportedOperations: this.operations(), available: true };
    },
    /** Avoid leaking the failed target, storage path or operator identity. */
    refuse: function () {
        throw new CLASSES.NodicsError('ERR_MED_00020', 'A current signed Media review is required.');
    },
    /** Resolve the original BackOffice owner through deployment metadata. No inbound endpoint or service credential. */
    handoff: async function (request, repair, ticket, phase, proof) {
        const { confirmedModuleResult } = require('../../../../../nodics.foundation/modules/nService/src/utils/utils');
        const headers = request.httpRequest.headers;
        const authorization = headers.authorization || headers.Authorization;
        const topology = SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology();
        const owns = (row,name) => row.modules.includes(name) && !row.remoteModules.includes(name);
        const authorities = topology.filter(row => owns(row,'backoffice'));
        const targets = topology.filter(row => owns(row,'media') && row.runtimeRole?.publication === 'STAGED');
        const build = SERVICE.DefaultInfraService.getValidatedBuildIdentity();
        if (typeof authorization !== 'string' || !/^Bearer [^\s]+$/i.test(authorization) ||
            typeof ticket !== 'string' || !/^[a-f0-9]{64}$/.test(ticket) ||
            targets.length !== 1 || targets[0].serverCode !== build.server || authorities.length !== 1 ||
            authorities[0].serverCode === build.server || [targets[0],authorities[0]].some(row =>
                row.projectCode !== build.project || row.environmentCode !== build.environment)) this.refuse();
        return SERVICE.DefaultModuleService.invokeModule({tenant:request.tenant, moduleName:'backoffice', local:false,
            secureTransport:{required:true}, followRedirects:false, maxAttempts:1, methodName:'POST',
            apiName:'/operations/readiness/accept', requestBody:{repair,ticket,phase,proof},
            header:{Authorization:authorization,'x-enterprise-code':request.authData.entCode},
            responseSelector:response => confirmedModuleResult(response,'SUC_SYS_00000')});
    },
    /** Validate the current human for every phase. Consume a private, intent-bound claim before mutation. */
    receive: async function (request) {
        const {repair,phase,ticket} = request.httpRequest.body;
        const receiver = SERVICE.DefaultInfraService.getValidatedBuildIdentity().server;
        const result = { receiver, phase };
        if (phase === 'readiness') {
            if (CONFIG.get('runtimeRole')?.publication !== 'STAGED' || request.authData?.principalType !== 'human' ||
                request.authData.isSystem || request.authData.runtimeScope) this.refuse();
            SERVICE.DefaultMediaLibraryService.assertOperator(request,'media.storage.policy.view');
            const report = await SERVICE.DefaultMediaOperationalReadinessService.readiness({
                tenant:request.tenant,authData:request.authData
            });
            return {...result,report};
        }
        this.authorizeRepair(repair,request);
        if (phase === 'authorize') return {...result,authorized:true};
        if (phase === 'preview' && repair.dryRun) return {...result,previewResult:await this.executeRepair(repair,request)};
        if (repair.dryRun || !['check','execute'].includes(phase)) this.refuse();
        await this.checkProposal(repair,request);
        if (phase === 'check') return {...result,checked:true};
        const claim = await this.handoff(request,repair,ticket,'accept');
        if (!claim?.accepted || typeof claim.token !== 'string' || !/^[a-f0-9]{64}$/.test(claim.token)) this.refuse();
        const receipt = await this.executeRepair(repair,request);
        if (!receipt.completionVerified || receipt.evidenceReference !== repair.context.reviewDigest) this.refuse();
        const confirmed = await this.handoff(request,repair,ticket,'confirm',claim.token);
        if (!confirmed?.confirmed) this.refuse();
        return {...result,confirmed:true};
    },
    /** Recheck operator authority for both dispatch and completed receipt replay. */
    authorizeRepair: function (repair, request) {
        const auth = request.authData;
        const library = SERVICE.DefaultMediaLibraryService;
        const operation = this.operations().find(row => row.operation === repair.operation &&
            row.action === repair.action && row.blockerCode === repair.blockerCode);
        const context = repair.context || {};
        if (typeof repair.dryRun !== 'boolean' || (!repair.dryRun &&
            (typeof repair.idempotencyKey !== 'string' || !repair.idempotencyKey.trim())) ||
            !operation || repair.ownerModule !== 'media' || repair.batch ||
            CONFIG.get('runtimeRole')?.publication !== 'STAGED' || auth?.principalType !== 'human' ||
            auth.runtimeScope || auth.isSystem || typeof auth.loginId !== 'string' || !auth.loginId.trim() ||
            Object.keys(repair.targetIdentifiers || {}).length !== 1 || !library.identifier(repair.targetIdentifiers.sourceCode) ||
            Object.keys(context).some(key => !['reviewDigest','direction'].includes(key)) ||
            (repair.operation === 'media.reconcileReferences' ? !['ACTIVATE','SUSPEND'].includes(context.direction)
                : context.direction !== undefined) ||
            (!repair.dryRun && (typeof context.reviewDigest !== 'string' || !/^[a-f0-9]{64}$/.test(context.reviewDigest)))) this.refuse();
        library.assertOperator(request, operation.permission);
        return true;
    },
    /** Bind actor, action, target and source evidence without returning private fields. */
    digest: function (repair, request, source) {
        return crypto.createHash('sha256').update(JSON.stringify([request.tenant, request.authData.entCode,
            request.authData.loginId, request.authData.principalId, repair.operation, repair.action, repair.blockerCode,
            repair.targetIdentifiers.sourceCode, repair.context?.direction, source])).digest('hex');
    },
    /** An existing placement may restore a missing pointer only after exact provider and byte verification. */
    metadata: async function (request, media, physical) {
        const owner = SERVICE.DefaultMediaRetainedPublicationService;
        const maximum = policy.mediaPublicationLimit(owner.policy(), 'maximumAssetBytes');
        if (!SERVICE.DefaultMediaLifecycleCoordinationService.isVersioned(request) || !media.providerCode ||
            !Number.isSafeInteger(media.sizeBytes) || media.sizeBytes < 1 || media.sizeBytes > maximum ||
            physical === Boolean(media.storageKey)) this.refuse();
        const patch = {};
        let placement;
        if (physical) {
            const query = { active:true, status:'ACTIVE', targetRole:'STAGED', providerCode:media.providerCode,
                mediaCode:media.code, mediaChecksum:media.checksum, checksumAlgorithm:'sha256' };
            const page = await SERVICE.DefaultMediaPlacementService.get({ ...request, skipcache:true, query,
                searchOptions:{ pageNumber:1, pageSize:2 } });
            placement = page?.result?.[0];
            if (!policy.mediaPageConfirmed(page, page?.result, 1, true) || !placement?.storageKey ||
                (placement.tenant !== undefined && placement.tenant !== request.tenant) ||
                Object.keys(query).some(key => placement[key] !== query[key])) this.refuse();
            patch.storageKey = placement.storageKey;
        }
        const bytes = await SERVICE.DefaultMediaStorageProviderRegistryService.read({ ...request,
            providerCode:media.providerCode, storageKey:patch.storageKey || media.storageKey, maximumBytes:media.sizeBytes });
        owner.validateBytes(owner.project(media), bytes);
        if (!physical) {
            const { width, height } = require('../utils/pngRaster').inspect(bytes, maximum);
            for (const [key, value] of Object.entries({ width, height, mimeType:'image/png' })) {
                if (media[key] == null || media[key] === '') patch[key] = value;
                else if (media[key] !== value) this.refuse();
            }
        }
        if (!Object.keys(patch).length) this.refuse();
        return { placement, patch };
    },
    /** Resolve one existing target. Never accept caller-supplied bytes, replacement rights or removal instructions. */
    proposal: async function (repair, request) {
        const lifecycle = SERVICE.DefaultMediaLifecycleCoordinationService;
        const cleanup = SERVICE.DefaultMediaCleanupLifecycleService;
        const code = repair.targetIdentifiers.sourceCode;
        const scope = { tenant:request.tenant, authData:request.authData };
        let reference, candidate;
        if (repair.operation === 'media.reconcileReferences')
            ({ reference } = await lifecycle.referenceDecision({ ...scope, referenceCode:code }));
        if (repair.operation === 'media.cleanup.reviewCandidates')
            candidate = await lifecycle.loadScoped(scope, SERVICE.DefaultMediaCleanupCandidateService, code);
        const media = await SERVICE.DefaultMediaLibraryService.current((reference || candidate || {mediaCode:code}).mediaCode, scope);
        if (media.enterpriseCode !== scope.authData.entCode || media.active !== true || media.legalHold ||
            !Number.isSafeInteger(media.versionId) || media.versionId < 0 || !/^[a-f0-9]{64}$/.test(media.checksum || '')) this.refuse();
        if (reference) {
            const evidence = reference.evidence;
            if (reference.enterpriseCode !== scope.authData.entCode || reference.mediaSetCode ||
                !reference.ownerCode || evidence?.targetCode !== reference.ownerCode) this.refuse();
            if (repair.context.direction === 'ACTIVATE') {
                if (reference.status !== 'INACTIVE' || media.status !== 'READY' || evidence.approvalStatus !== 'APPROVED' ||
                    typeof evidence.reviewer !== 'string' || !evidence.reviewer.trim() ||
                    evidence.reviewer.trim().toLowerCase() === scope.authData.loginId.trim().toLowerCase() ||
                    !(Date.parse(evidence.approvalTimestamp) <= Date.now()) || evidence.checksum !== media.checksum ||
                    evidence.rightsStatus !== 'APPROVED' || !policy.mediaReferenceLicenseCurrent(evidence)) this.refuse();
                lifecycle.assertChecksumEvidence(media, evidence);
            } else if (reference.status !== 'ACTIVE') this.refuse();
            return { media, reference };
        }
        if (candidate) {
            const notice = candidate.evidence?.notice;
            const ownerModule = policy.mediaNoticeOwner(media);
            if (candidate.active !== true || candidate.legalHold || candidate.status !== 'CLEANUP_CANDIDATE' ||
                candidate.mediaChecksum !== media.checksum || !media.ownerReference || !ownerModule ||
                notice?.ownerModule !== ownerModule || notice.ownerReference !== media.ownerReference ||
                (candidate.ownerModule !== undefined && candidate.ownerModule !== ownerModule) ||
                (candidate.ownerReference !== undefined && candidate.ownerReference !== media.ownerReference) ||
                candidate.evidence.acknowledgement || await cleanup.hasActiveReferences(media, scope)) this.refuse();
            return { media, candidate };
        }
        return { media, ...await this.metadata(scope, media, repair.operation === 'media.reconcilePhysicalArtifacts') };
    },
    /** An interrupted acknowledgement may finish only on the exact persisted decision. No retry writes. */
    reconcileRepair: async function (repair, request) {
        this.authorizeRepair(repair, request);
        if (repair.operation !== 'media.cleanup.reviewCandidates' || repair.dryRun) return;
        const key = this.digest(repair, request, repair.idempotencyKey);
        const scope = { tenant:request.tenant, authData:request.authData };
        const candidate = await SERVICE.DefaultMediaLifecycleCoordinationService.loadScoped(
            scope, SERVICE.DefaultMediaCleanupCandidateService, repair.targetIdentifiers.sourceCode);
        const acknowledgement = candidate.evidence?.acknowledgement;
        if (!acknowledgement || acknowledgement.commandDigest !== key ||
            acknowledgement.reviewDigest !== repair.context.reviewDigest ||
            acknowledgement.reviewedBy !== request.authData.loginId) return;
        const media = await SERVICE.DefaultMediaLibraryService.current(candidate.mediaCode, scope);
        const original = structuredClone(candidate);
        delete original.evidence.acknowledgement;
        this.authorizeRepair(repair, request);
        if (key !== this.digest(repair, request, repair.idempotencyKey) ||
            media.versionId !== acknowledgement.mediaVersion || media.checksum !== candidate.mediaChecksum ||
            media.enterpriseCode !== request.authData.entCode ||
            this.digest(repair, request, { media, candidate:original }) !== acknowledgement.reviewDigest) return;
        return { completionVerified:true, state:'COMPLETED', evidenceReference:acknowledgement.reviewDigest, changedCount:1 };
    },
    /** Check before reserving an unclaimed target. Completed or uncertain receipts skip this preflight. */
    checkProposal: async function (repair, request) {
        this.authorizeRepair(repair, request);
        const source = await this.proposal(repair, request);
        if (this.digest(repair, request, source) !== repair.context.reviewDigest) this.refuse();
    },
    /** Re-resolve the proposal for every dispatch. Approval of a reference remains a separate Media operation. */
    executeRepair: async function (repair, request) {
        this.authorizeRepair(repair, request);
        const actor = this.digest(repair, request);
        const source = await this.proposal(repair, request);
        const reviewDigest = this.digest(repair, request, source);
        this.authorizeRepair(repair, request);
        if (actor !== this.digest(repair, request)) this.refuse();
        const code = repair.targetIdentifiers.sourceCode;
        if (repair.dryRun) return { dryRun:true, state:'DRY_RUN', preview:{ reviewDigest, targetCodes:[code], changedCount:1 },
            plan: { businessSteps: SERVICE.DefaultMediaOperationalReadinessService.reviewPlan({ repair }, [{ code }]).businessSteps } };
        if (reviewDigest !== repair.context.reviewDigest) this.refuse();
        const scope = { tenant:request.tenant, authData:request.authData };
        const lifecycle = SERVICE.DefaultMediaLifecycleCoordinationService;
        const { reference, media, candidate, patch } = source;
        if (reference) {
            const action = repair.context.direction === 'ACTIVATE' ? 'activateReference' : 'deactivateReference';
            await lifecycle[action]({ ...scope, referenceCode:code, targetCode:reference.ownerCode }, reference);
        } else if (candidate) {
            const cleanup = SERVICE.DefaultMediaCleanupLifecycleService;
            const acknowledgement = { reviewedBy:scope.authData.loginId, reviewedAt:new Date().toISOString(),
                mediaVersion:media.versionId, reviewDigest, commandDigest:this.digest(repair, request, repair.idempotencyKey) };
            const evidence = { ...candidate.evidence, acknowledgement };
            await cleanup.transitionCleanup(scope, candidate, candidate.status, evidence);
            const saved = await lifecycle.loadScoped(scope, SERVICE.DefaultMediaCleanupCandidateService, code);
            if (saved.status !== candidate.status || saved.mediaChecksum !== media.checksum ||
                !equal(saved.evidence, evidence)) this.refuse();
        } else await lifecycle.updateMetadata(scope, media, patch);
        this.authorizeRepair(repair, request);
        if (actor !== this.digest(repair, request)) this.refuse();
        return { completionVerified:true, state:'COMPLETED', evidenceReference:reviewDigest, changedCount:1 };
    }
};
