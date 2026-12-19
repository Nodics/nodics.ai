/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const crypto = require('crypto');
const engagement = require('../../../engagementCore/src/utils/utils');
/** @module testimonial/src/service/defaultTestimonialOperationService @description Implements bounded public, customer, and operator testimonial use cases without exposing generated schema CRUD. @layer service @owner testimonial @override Later modules may extend actions through secured gateway contracts. */
module.exports = {
    /** Normalizes one public testimonial intake field. */
    text: function (value) { return String(value || '').trim(); },
    /** Creates a stable anonymous owner key for public testimonial intake. */
    publicOwnerId: function (email, request) { let source = this.text(email) || this.text(request.correlationId) || crypto.randomUUID(); return 'public:' + crypto.createHash('sha256').update(source.toLowerCase()).digest('hex').slice(0, 24); },
    /** Accepts a public testimonial candidate for Axis curation without publishing it. */
    submitCandidate: async function (request) {
        let payload = request.payload || {};
        let originalText = this.text(payload.originalText || payload.testimonial || payload.message);
        let email = this.text(payload.contactEmail || payload.email);
        const maximumTextLength = SERVICE.DefaultTestimonialPolicyService.intakeLimit(request.tenant);
        if (!originalText) throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00009', 'testimonial text is required');
        if (originalText.length > maximumTextLength) throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00010', 'testimonial text exceeds configured public intake length');
        let now = new Date();
        const value = {
            tenant: request.tenant,
            ownerId: this.publicOwnerId(email, request),
            sourceType: 'DIRECT',
            sourceModule: 'engagementApi',
            sourceRecordType: 'PUBLIC_TESTIMONIAL_INTAKE',
            originalText: originalText,
            provenance: {
                contactEmail: email,
                contactName: this.text(payload.name || payload.contactName),
                organization: this.text(payload.organization || payload.company),
                role: this.text(payload.role),
                sourcePage: this.text(payload.sourcePage),
                channel: this.text(request.channel || payload.channel || 'WEB')
            },
            evidenceReferences: [],
            materialRelationship: this.text(payload.materialRelationship),
            status: 'CANDIDATE',
            revision: 0,
            correlationId: request.correlationId,
            capturedAt: now
        };
        const repository = SERVICE.DefaultTestimonialRepositoryService;
        const candidate = request.idempotencyKey === undefined
            ? await repository.save('testimonialCandidate', request.tenant, value, request.authData)
            : await repository.savePublicIntake(value, request);
        return { referenceCode: candidate.code, status: 'CANDIDATE', verificationRequired: true };
    },
    /** Returns active public projections for one explicit channel, region, and locale. */
    listPublished: async function (request) {
        const query = request.query || {};
        if (typeof query.channel !== 'string' || !query.channel.trim() || typeof query.region !== 'string' || !query.region.trim()) return [];
        const repository = SERVICE.DefaultTestimonialRepositoryService, policy = SERVICE.DefaultTestimonialPolicyService;
        const locale = query.locale || policy.defaultLocale(request.tenant);
        const items = await repository.list('testimonialProjection', request.tenant,
            { status: 'PUBLISHED', channel: query.channel, region: query.region, locale }, undefined, query.limit);
        const evidence = new Map(), result = [];
        for (const item of items) {
            if (item?.tenant !== request.tenant || !item.candidateCode || item.status !== 'PUBLISHED' ||
                item.channel !== query.channel || item.region !== query.region || item.locale !== locale) continue;
            if (item.enterpriseCode && item.enterpriseCode !== (typeof request.enterprise === 'string'
                ? request.enterprise : request.enterprise?.code)) continue;
            if (await repository.permitsProjection(item, undefined, evidence)) result.push(item);
        }
        return result;
    },
    /** Returns one customer-owned consent record. */
    getOwnConsent: async function (request) {
        const auth = request.authData || {}, principal = engagement.customerOwnerId(request);
        if (!principal || !request.consentCode || auth.tenant !== request.tenant) return undefined;
        const record = await SERVICE.DefaultTestimonialRepositoryService.get('testimonialConsent', request.tenant, request.consentCode, auth);
        if (record?.enterpriseCode && record.enterpriseCode !==
            SERVICE.DefaultTestimonialModerationService.scope(request, true).enterprise) return undefined;
        return record?.tenant === request.tenant && record.code === request.consentCode && record.ownerId === principal ? record : undefined;
    },
    /** Hides matching projections under the actor who owns the operation. */
    hideProjections: async function (tenant, candidate, reason, now, auth) {
        const repo = SERVICE.DefaultTestimonialRepositoryService;
        let hiddenCount = 0;
        for await (const page of repo.candidatePages('testimonialProjection', tenant, candidate, auth)) {
            const hidden = SERVICE.DefaultTestimonialLifecycleService.hideAll(page, reason, now);
            for (let i = 0; i < page.length; i++) {
                if (hidden[i] !== page[i]) await repo.save('testimonialProjection', tenant, hidden[i], auth);
                if (hidden[i].status === (reason === 'CONSENT_WITHDRAWN' ? 'WITHDRAWN' : 'HIDDEN')) hiddenCount++;
            }
        }
        return hiddenCount;
    },
    /** Withdraws verified customer consent before removing every active projection. */
    withdrawOwnConsent: async function (request) {
        const consent = await this.getOwnConsent(request);
        if (!consent?.candidateCode || consent.status === 'DENIED') throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00001', 'testimonial consent not found');
        const withdrawnAt = consent.withdrawnAt ?? new Date();
        if (consent.status !== 'WITHDRAWN' || !consent.withdrawnAt)
            await SERVICE.DefaultTestimonialRepositoryService.save('testimonialConsent', request.tenant,
                { ...consent, status: 'WITHDRAWN', withdrawnAt }, request.authData);
        const hiddenCount = await this.hideProjections(request.tenant, consent.candidateCode, 'CONSENT_WITHDRAWN', withdrawnAt);
        return { tenant: request.tenant, ownerId: consent.ownerId, consentCode: consent.code, status: 'WITHDRAWN', hiddenCount, withdrawnAt };
    },
    /** Executes the admitted operator action against a single candidate. */
    act: async function (request) {
        const action = String(request.actionCode || '').toUpperCase(), now = new Date();
        const candidate = request.testimonialCode, auth = request.authData, repo = SERVICE.DefaultTestimonialRepositoryService;
        const source = await repo.get('testimonialCandidate', request.tenant, candidate, auth);
        if (!source || (source.enterpriseCode && source.enterpriseCode !==
            SERVICE.DefaultTestimonialModerationService.scope(request, false).enterprise))
            throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00001', 'testimonial candidate unavailable');
        if (action === 'EMERGENCY_HIDE') {
            const hiddenCount = await this.hideProjections(request.tenant, candidate, 'EMERGENCY', now, auth);
            return { tenant: request.tenant, testimonialCode: candidate, status: 'HIDDEN', hiddenCount };
        }
        if (action !== 'RECONCILE') throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00006', 'unsupported testimonial action');
        const consents = await repo.consentsFor(request.tenant, candidate, auth);
        const result = { tenant: request.tenant, testimonialCode: candidate, examined: 0, repaired: 0, projections: [] };
        for await (const page of repo.candidatePages('testimonialProjection', request.tenant, candidate, auth)) {
            const batch = SERVICE.DefaultTestimonialLifecycleService.reconcile(page, consents, now);
            for (let i = 0; i < page.length; i++) if (page[i] !== batch.projections[i])
                await repo.save('testimonialProjection', request.tenant, batch.projections[i], auth);
            result.examined += batch.examined;
            result.repaired += batch.repaired;
            result.projections.push(...batch.projections);
        }
        return result;
    },
    /** Performs an exact operation against the original customer record and legal-hold decision. */
    privacy: async function (request) {
        const repository = SERVICE.DefaultTestimonialRepositoryService;
        const record = await repository.get('testimonialCandidate', request.tenant, request.domainCode, request.authData);
        if (!record) throw Object.assign(new Error('testimonialCandidate not found'), { code: 'ERR_TESTIMONIAL_00001' });
        return SERVICE.DefaultEngagementPrivacyService.applyToOwner(request, record, {
            exportFields: ['code', 'sourceType', 'originalText', 'status', 'capturedAt'],
            redactFields: ['originalText'], clearArrayFields: ['evidenceReferences'], clearObjectFields: ['provenance'],
        }, change => repository.updatePrivacy(change), 'ERR_TESTIMONIAL_00005');
    }
};
