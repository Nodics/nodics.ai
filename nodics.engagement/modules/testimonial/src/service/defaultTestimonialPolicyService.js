/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module testimonial/src/service/defaultTestimonialPolicyService @description Enforces immutable evidence, scoped consent, publication eligibility, and safe public projection rules. @layer service @owner testimonial @override Policy may be strengthened through later configuration or service overrides. */
const defaults = require('../../config/properties').testimonial;
const values = require('../../../engagementCore/src/utils/engagementPolicyValues');
const { isDeepStrictEqual } = require('node:util');

module.exports = {
    /** Resolves an intentional technical override for the routed tenant. */
    settings: function (tenant) {
        return typeof CONFIG !== 'undefined' && CONFIG.get ? CONFIG.get('testimonial', tenant) || {} : {};
    },
    /** Reads the intake limit from the owner baseline or later tenant layer. */
    intakeLimit: function (tenant) {
        return values.integer(this.settings(tenant).intake?.publicCandidateMaximumTextLength,
            defaults.intake.publicCandidateMaximumTextLength, 'testimonial.intake.publicCandidateMaximumTextLength');
    },
    /** Returns the locale used when a caller omits an explicit locale. */
    defaultLocale: function (tenant) {
        return values.text(this.settings(tenant).publication?.defaultLocale,
            defaults.publication.defaultLocale, 'testimonial.publication.defaultLocale');
    },
    /** Resolves the bounded size of each generated storage read. */
    batchSize: function (tenant) {
        return values.integer(this.settings(tenant).recovery?.batchSize,
            defaults.recovery.batchSize, 'testimonial.recovery.batchSize', 1, 100);
    },
    /** Returns milliseconds only for a real date, number or nonblank timestamp. */
    time: function (value) {
        return value instanceof Date || typeof value === 'number' || (typeof value === 'string' && value.trim())
            ? new Date(value).getTime() : NaN;
    },
    /** Creates a stable domain error. */
    error: function (code, message) { let error = new Error(message); error.code = code; return error; },
    /** Verifies the immutable candidate source has not been rewritten. */
    assertOriginalPreserved: function (current, patch) { if (patch.originalText !== undefined && patch.originalText !== current.originalText) throw this.error('ERR_TESTIMONIAL_00002', 'original testimonial evidence is immutable'); return true; },
    /** Verifies a consent record covers the requested target at the supplied time. */
    assertConsent: function (consent, target, now) {
        const time = this.time(now ?? Date.now());
        if (!consent || consent.status !== 'GRANTED' || consent.withdrawnAt != null || !Number.isFinite(time) ||
            (consent.validFrom != null && !(this.time(consent.validFrom) <= time)) ||
            (consent.expiresAt != null && !(this.time(consent.expiresAt) > time)) ||
            (target.expiresAt != null && !(this.time(target.expiresAt) > time))) {
            throw this.error('ERR_TESTIMONIAL_00003', 'active publication consent is required');
        }
        if (typeof target.channel !== 'string' || !target.channel.trim() || typeof target.region !== 'string' || !target.region.trim() ||
            !Array.isArray(consent.channels) || !consent.channels.includes(target.channel) ||
            !Array.isArray(consent.regions) || !consent.regions.includes(target.region)) {
            throw this.error('ERR_TESTIMONIAL_00003', 'publication target is outside consent scope');
        }
        return true;
    },
    /** Consent has its own revision. Its evidence identifies the immutable editorial edition. */
    coversEdition: function (consent, code, locale) {
        return typeof code === 'string' && Boolean(code.trim()) && typeof locale === 'string' && Boolean(locale.trim()) &&
            consent?.evidence?.versionCode === code && consent.evidence.locale === locale;
    },
    /** Keep a grant with the participant who supplied this candidate. */
    ownsConsent: function (candidate, consent) {
        return Boolean(candidate?.tenant && candidate.code && typeof candidate.ownerId === 'string' && candidate.ownerId.trim() &&
            candidate.tenant === consent?.tenant && candidate.code === consent.candidateCode && candidate.ownerId === consent.ownerId);
    },
    /** Verify the original participant's exact short quotation and exclusions at every handoff. */
    matchesProposal: function (candidate, version, consent) {
        const terms = version?.proposal;
        return !!terms && this.ownsConsent(candidate, consent) && candidate.active === true && !candidate.anonymizedAt &&
            candidate.enterpriseCode && candidate.enterpriseCode === consent.enterpriseCode && consent.active === true &&
            version.active === true && terms.digest === SERVICE.DefaultTestimonialModerationService.digest(candidate, version) &&
            this.coversEdition(consent, version.code, version.locale) && consent.evidence.digest === terms.digest &&
            isDeepStrictEqual(consent.channels, [terms.channel]) && isDeepStrictEqual(consent.regions, [terms.region]) &&
            consent.policyVersion === terms.policyVersion && isDeepStrictEqual(consent.attribution, { name: terms.attribution }) &&
            consent.mediaAllowed === false && consent.likenessAllowed === false &&
            this.time(consent.expiresAt) === this.time(terms.expiresAt) && Number.isFinite(this.time(consent.validFrom)) &&
            (version.status === 'PENDING_CUSTOMER_CONFIRMATION' || version.status === 'REJECTED' ||
                this.time(version.customerConfirmedAt) === this.time(consent.validFrom));
    },
    /** Verify the approved text, placement and rights before preparation, restoration or delivery. */
    assertEligible: function (version, consent, target, now) {
        if (version?.status !== 'APPROVED' || !Number.isSafeInteger(version.version) || version.version < 1 ||
            typeof version.sanitizedText !== 'string' || !version.sanitizedText.trim())
            throw this.error('ERR_TESTIMONIAL_00004', 'approved editorial version is required');
        this.assertConsent(consent, target, now);
        if (version.proposal && (consent.evidence?.digest !== version.proposal.digest ||
            consent.enterpriseCode !== version.enterpriseCode || consent.mediaAllowed !== false || consent.likenessAllowed !== false ||
            version.proposal.channel !== target.channel || version.proposal.region !== target.region ||
            this.time(consent.expiresAt) !== this.time(version.proposal.expiresAt) ||
            !isDeepStrictEqual(consent.attribution, { name: version.proposal.attribution })))
            throw this.error('ERR_TESTIMONIAL_00003', 'publication scope differs from the reviewed proposal');
        if (!version.tenant || version.tenant !== consent.tenant || !version.candidateCode ||
            version.candidateCode !== consent.candidateCode || !this.coversEdition(consent, version.code, version.locale) ||
            (target.locale != null && target.locale !== version.locale))
            throw this.error('ERR_TESTIMONIAL_00003', 'consent does not cover this editorial version');
        if (version.mediaCodes != null && (!Array.isArray(version.mediaCodes) ||
            (version.mediaCodes.length && consent.mediaAllowed !== true)))
            throw this.error('ERR_TESTIMONIAL_00003', 'media use is not consented');
        return true;
    },
    /** Reject altered wording or attribution even when the version identifier is unchanged. */
    assertProjection: function (projection, version, consent, now) {
        this.assertEligible(version, consent, projection, now);
        if (projection.tenant !== version.tenant || projection.candidateCode !== version.candidateCode ||
            projection.versionCode !== version.code || projection.projectionVersion !== version.version ||
            projection.locale !== version.locale || projection.publicText !== version.sanitizedText ||
            !isDeepStrictEqual(projection.attribution, consent.attribution))
            throw this.error('ERR_TESTIMONIAL_00003', 'projection differs from the consented version');
        return true;
    },
    /** Finds an unambiguous current grant covering an already prepared projection. */
    currentConsent: function (projection, consents, now) {
        if (!projection?.candidateCode || !projection.tenant) return undefined;
        const records = consents.filter(item => item.tenant === projection.tenant && item.candidateCode === projection.candidateCode);
        const grants = records.filter(item => {
            try { this.assertConsent(item, projection, now); }
            catch (error) { if (error.code === 'ERR_TESTIMONIAL_00003') return false; throw error; }
            return this.coversEdition(item, projection.versionCode, projection.locale) &&
                isDeepStrictEqual(item.attribution, projection.attribution);
        });
        if (grants.length !== 1) return undefined;
        const grant = grants[0];
        // A retained, conflicting decision cannot be silently superseded by a previous projection.
        // A later explicit grant and a projection created after withdrawal can establish eligibility again.
        for (const item of records) {
            if (item.status !== 'WITHDRAWN' && item.status !== 'DENIED' && item.withdrawnAt == null) continue;
            // A declined proposal never authorizes that edition. It cannot revoke an unrelated edition.
            if (item.status === 'DENIED' && item.evidence?.digest && item.evidence.versionCode !== projection.versionCode) continue;
            const revoked = this.time(item.withdrawnAt);
            if (!(this.time(grant.validFrom) > revoked && this.time(projection.created) > revoked)) return undefined;
        }
        return grant;
    },
    /** Produces a bounded public projection without evidence or owner identifiers. */
    project: function (candidate, version, consent, target, now) {
        this.assertEligible(version, consent, target, now);
        if (version.proposal && !this.matchesProposal(candidate, version, consent))
            throw this.error('ERR_TESTIMONIAL_00003', 'reviewed quotation differs from consent');
        if (!this.ownsConsent(candidate, consent))
            throw this.error('ERR_TESTIMONIAL_00003', 'consent must belong to the candidate owner');
        return {
            tenant: candidate.tenant, candidateCode: candidate.code, versionCode: version.code, projectionVersion: version.version,
            publicText: version.sanitizedText, attribution: consent.attribution,
            disclosures: candidate.materialRelationship ? [candidate.materialRelationship] : [],
            channel: target.channel, region: target.region, locale: version.locale, wcmsPlacementCodes: target.wcmsPlacementCodes || [],
            status: target.scheduledAt ? 'SCHEDULED' : 'PREVIEW', scheduledAt: target.scheduledAt,
            expiresAt: target.expiresAt != null && (consent.expiresAt == null ||
                this.time(target.expiresAt) < this.time(consent.expiresAt)) ? target.expiresAt : consent.expiresAt,
            revision: 0, correlationId: target.correlationId || candidate.correlationId,
        };
    }
};
