/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module testimonial/src/service/defaultTestimonialModerationService
 * @description Keeps the private submission, proposed wording, participant decision and independent approval distinct.
 * @layer service
 * @owner testimonial
 * @override Extend editorial formats only with matching participant evidence and projection checks.
 */
const engagement = require('../../../engagementCore/src/utils/utils');
const receipts = require('../../../engagementCore/src/utils/engagementReceipts');

module.exports = {
    /** Reject ambiguous identity, scope and lifecycle results without returning private evidence. */
    require: function (condition) {
        if (!condition) throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00006', 'testimonial review unavailable');
    },
    /** Only plain text can enter this short quotation flow. */
    text: function (value, maximum) {
        this.require(typeof value === 'string' && value.trim() && value.length <= maximum && !/[\u0000-\u001f\u007f<>]/.test(value));
        return value.trim();
    },
    /** Use the authenticated Enterprise and principal. Headers and payload cannot change either. */
    scope: function (request, participant) {
        const auth = request.authData || {};
        const enterprise = auth.enterpriseCode ?? auth.entCode;
        const routed = typeof request.enterprise === 'string' ? request.enterprise : request.enterprise?.code;
        const actor = participant ? engagement.customerOwnerId(request) : engagement.resolvePrincipalId(request, false);
        this.require(auth.tokenType === 'access' && auth.tenant && auth.tenant === request.tenant &&
            typeof enterprise === 'string' && enterprise.trim() && (auth.entCode == null || auth.entCode === enterprise) &&
            (routed == null || routed === enterprise) && actor && !actor.startsWith('public:'));
        return { enterprise, actor };
    },
    /** Each command accepts exactly the reviewed input, never a replacement model. */
    fields: function (request, names) {
        const body = request.payload;
        this.require(body && !Array.isArray(body) && Object.keys(body).length === names.length &&
            names.every(name => Object.hasOwn(body, name)));
        return body;
    },
    /** A verified customer submits directly. Neither email nor an anonymous receipt can claim this record. */
    submit: async function (request) {
        const { enterprise, actor } = this.scope(request, true);
        const input = this.fields(request, ['originalText', 'materialRelationship']);
        const originalText = this.text(input.originalText, SERVICE.DefaultTestimonialPolicyService.intakeLimit(request.tenant));
        const materialRelationship = input.materialRelationship === '' ? '' : this.text(input.materialRelationship, 256);
        const row = await SERVICE.DefaultTestimonialRepositoryService.savePublicIntake({
            tenant: request.tenant, enterpriseCode: enterprise, ownerId: actor, sourceType: 'DIRECT',
            sourceModule: 'engagementApi', sourceRecordType: 'CUSTOMER_TESTIMONIAL', originalText,
            materialRelationship, provenance: { enterpriseCode: enterprise }, status: 'CANDIDATE', revision: 0,
            capturedAt: new Date(), correlationId: request.correlationId,
        }, request);
        this.require(row.ownerId === actor && row.enterpriseCode === enterprise && row.originalText === originalText &&
            !row.anonymizedAt && (row.materialRelationship || '') === materialRelationship);
        return { tenant: row.tenant, ownerId: actor, referenceCode: row.code, status: row.status, verificationRequired: true };
    },
    /** Select only attributable records in the operator's current Enterprise. Never list contact details. */
    candidates: async function (request) {
        const { enterprise, actor } = this.scope(request, false);
        const tenant = request.tenant;
        const rows = await SERVICE.DefaultTestimonialRepositoryService.reviewPage(request, enterprise);
        const current = this.scope(request, false);
        this.require(current.enterprise === enterprise && current.actor === actor && request.tenant === tenant);
        return rows.map(row => ({ tenant: row.tenant, candidateCode: row.code, capturedAt: row.capturedAt }));
    },
    /** Load one exact private source before any internal edition read. */
    context: async function (request, participant) {
        const { enterprise, actor } = this.scope(request, participant);
        const repo = SERVICE.DefaultTestimonialRepositoryService;
        const { tenant, testimonialCode } = request;
        const verify = () => {
            const current = this.scope(request, participant);
            this.require(current.actor === actor && current.enterprise === enterprise &&
                tenant === request.tenant && request.testimonialCode === testimonialCode);
        };
        const candidate = await repo.get('testimonialCandidate', request.tenant, request.testimonialCode, request.authData);
        verify();
        this.require(candidate?.tenant === tenant && candidate.code === testimonialCode && candidate.enterpriseCode === enterprise && candidate.sourceRecordType === 'CUSTOMER_TESTIMONIAL' &&
            candidate.active === true && candidate.status === 'CANDIDATE' && !candidate.anonymizedAt &&
            candidate.ownerId && !candidate.ownerId.startsWith('public:') && (!participant || candidate.ownerId === actor));
        // A customer cannot access the operational schema. Project only this owner's current proposal.
        const version = await repo.latestEdition(candidate, participant ? repo.internalAccess() : request.authData);
        verify();
        if (version) this.require(this.digest(candidate, version) === version.proposal?.digest);
        return { candidate, version, actor, repo, verify };
    },
    /** Digest stable scalar coordinates, including exact wording and exclusions. */
    digest: function (candidate, version) {
        const terms = version.proposal;
        this.require(terms && version.tenant === candidate.tenant && version.candidateCode === candidate.code &&
            version.enterpriseCode === candidate.enterpriseCode && version.editorialText === version.sanitizedText &&
            version.variant === 'SHORT_QUOTE' && Array.isArray(version.mediaCodes) && !version.mediaCodes.length);
        return receipts.receiptCode('edition', [candidate.tenant, candidate.enterpriseCode, candidate.code,
            candidate.ownerId, candidate.originalText, candidate.materialRelationship || '', candidate.revision,
            version.code, version.version, version.sanitizedText, version.locale, terms.editor,
            terms.channel, terms.region, terms.attribution, terms.expiresAt, terms.policyVersion, false, false]);
    },
    /** Private read with no transport identity, private provenance, editor or unreviewed HTML. */
    preview: function (candidate, version, participant) {
        const result = { tenant: candidate.tenant, ownerId: candidate.ownerId, candidateCode: candidate.code,
            enterpriseCode: candidate.enterpriseCode, materialRelationship: candidate.materialRelationship || '',
            originalText: candidate.originalText, version: version?.version ?? 0, status: version?.status ?? 'CANDIDATE' };
        if (version) {
            const { channel, region, attribution, expiresAt, policyVersion, digest } = version.proposal;
            Object.assign(result, { versionCode: version.code, editorialText: version.sanitizedText, locale: version.locale,
                channel, region, attribution, expiresAt, policyVersion, digest, mediaAllowed: false, likenessAllowed: false });
            if (participant && version.customerConfirmedAt) result.consentCode = this.consentCode(version);
        }
        return result;
    },
    /** Inspect a signed submission as an editor or its actual participant. */
    inspect: async function (request, participant) {
        const { candidate, version, repo, verify } = await this.context(request, participant);
        const result = this.preview(candidate, version, participant);
        if (version) {
            const consent = await repo.get('testimonialConsent', candidate.tenant, this.consentCode(version), request.authData);
            verify();
            if (consent) {
                const policy = SERVICE.DefaultTestimonialPolicyService;
                this.require(policy.matchesProposal(candidate, version, consent));
                result.decision = consent.status;
                if (participant) result.consentCode = consent.code;
            }
        }
        return result;
    },
    /** Every edit occupies a new insert-only slot. Concurrent proposals cannot overwrite one another. */
    propose: async function (request) {
        const { candidate, version, actor, repo, verify } = await this.context(request, false);
        const input = this.fields(request, ['previousVersion', 'editorialText', 'locale', 'channel', 'region', 'attribution', 'expiresAt']);
        const previous = input.previousVersion;
        this.require(Number.isSafeInteger(previous) && previous >= 0 && previous < 2147483647 &&
            (previous === (version?.version ?? 0) || previous + 1 === version?.version));
        const editorialText = this.text(input.editorialText, SERVICE.DefaultTestimonialPolicyService.intakeLimit(request.tenant));
        const { locale, channel, region, expiresAt } = input;
        this.require([locale, channel, region].every(value => typeof value === 'string' && /^[a-zA-Z0-9][\w.-]{0,63}$/.test(value)) &&
            typeof expiresAt === 'string' && Date.parse(expiresAt) > Date.now() && new Date(expiresAt).toISOString() === expiresAt);
        const next = SERVICE.DefaultTestimonialLifecycleService.createVersion(candidate, [{ version: previous }],
            { locale, editorialText, correlationId: request.correlationId });
        next.code = receipts.receiptCode('quote', [candidate.tenant, candidate.code, next.version]);
        next.enterpriseCode = candidate.enterpriseCode;
        next.proposal = { editor: actor, channel, region, expiresAt, attribution: this.text(input.attribution, 128),
            policyVersion: 'TEXT_ONLY_V1' };
        next.proposal.digest = this.digest(candidate, next);
        const saved = await repo.insertEvidence('testimonialVersion', next, request.authData);
        verify();
        this.require(this.digest(candidate, saved) === next.proposal.digest && saved.proposal.digest === next.proposal.digest);
        return this.preview(candidate, saved);
    },
    /** One irreversible participant decision per edition. Another grant requires a new edition. */
    consentCode: function (version) { return receipts.receiptCode('consent', [version.code]); },
    /** Require the exact previously displayed edition and validity window. */
    reviewed: function (request, version, participant) {
        const input = this.fields(request, participant ? ['versionCode', 'digest', 'decision'] : ['versionCode', 'digest']);
        this.require(version && input.versionCode === version.code && input.digest === version.proposal.digest &&
            Date.parse(version.proposal.expiresAt) > Date.now());
        return input;
    },
    /** Store the signed participant decision first. A lost transition resumes from the original receipt. */
    decide: async function (request) {
        const { candidate, version, actor, repo, verify } = await this.context(request, true);
        const { decision } = this.reviewed(request, version, true);
        this.require(['GRANTED', 'DENIED'].includes(decision));
        const terms = version.proposal;
        const consent = await repo.insertEvidence('testimonialConsent', {
            code: this.consentCode(version), tenant: candidate.tenant, enterpriseCode: candidate.enterpriseCode,
            candidateCode: candidate.code, ownerId: actor, version: 1, status: decision,
            attribution: { name: terms.attribution }, channels: [terms.channel], regions: [terms.region],
            likenessAllowed: false, mediaAllowed: false, policyVersion: terms.policyVersion,
            evidence: { versionCode: version.code, locale: version.locale, digest: terms.digest },
            validFrom: new Date(), expiresAt: new Date(terms.expiresAt), correlationId: request.correlationId,
        }, request.authData);
        verify();
        this.require(consent.status === decision && !consent.withdrawnAt &&
            SERVICE.DefaultTestimonialPolicyService.matchesProposal(candidate, version, consent));
        let saved = version;
        if (version.status === 'PENDING_CUSTOMER_CONFIRMATION') {
            const next = decision === 'GRANTED'
                ? SERVICE.DefaultTestimonialLifecycleService.confirmVersion(version, { now: consent.validFrom })
                : { ...version, status: 'REJECTED' };
            saved = await repo.transitionEdition(version, next, repo.internalAccess());
        }
        verify();
        this.require(decision === 'GRANTED' ? ['CUSTOMER_CONFIRMED', 'APPROVED'].includes(saved.status) : saved.status === 'REJECTED');
        return this.preview(candidate, saved, true);
    },
    /** An independent reviewer approves only the exact current participant-confirmed quotation. */
    approve: async function (request) {
        const { candidate, version, actor, repo, verify } = await this.context(request, false);
        this.reviewed(request, version, false);
        this.require(actor !== version.proposal.editor && ['CUSTOMER_CONFIRMED', 'APPROVED'].includes(version.status));
        const consent = await repo.get('testimonialConsent', candidate.tenant, this.consentCode(version), request.authData);
        verify();
        const policy = SERVICE.DefaultTestimonialPolicyService;
        this.require(policy.matchesProposal(candidate, version, consent));
        const lifecycle = SERVICE.DefaultTestimonialLifecycleService;
        const terms = version.proposal;
        policy.assertConsent(consent, terms, new Date());
        const approved = version.status === 'APPROVED' ? version : lifecycle.approveVersion(version, { actorId: actor });
        this.require(approved.approvedBy === actor);
        const projection = lifecycle.prepareProjection(candidate, approved, consent, terms, new Date());
        if (version.status !== 'APPROVED') await repo.transitionEdition(version, approved, request.authData);
        verify();
        const saved = await repo.insertEvidence('testimonialProjection', { ...projection, enterpriseCode: candidate.enterpriseCode,
            code: receipts.receiptCode('preview', [version.code]) }, request.authData);
        verify();
        this.require(['PREVIEW', 'PUBLISHED'].includes(saved.status) && await repo.permitsProjection(saved, request.authData));
        verify();
        return { ...this.preview(candidate, approved), projectionCode: saved.code };
    },
};
