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
    /** Verifies the version and consent are eligible for publication. */
    assertEligible: function (version, consent, target, now) { if (!version || version.status !== 'APPROVED') throw this.error('ERR_TESTIMONIAL_00004', 'approved editorial version is required'); this.assertConsent(consent, target, now); if ((version.mediaCodes || []).length && consent.mediaAllowed !== true) throw this.error('ERR_TESTIMONIAL_00003', 'media use is not consented'); return true; },
    /** Finds an unambiguous current grant covering an already prepared projection. */
    currentConsent: function (projection, consents, now) {
        if (!projection?.candidateCode || !projection.tenant) return undefined;
        const records = consents.filter(item => item.tenant === projection.tenant && item.candidateCode === projection.candidateCode);
        const grants = records.filter(item => {
            try { this.assertConsent(item, projection, now); }
            catch (error) { if (error.code === 'ERR_TESTIMONIAL_00003') return false; throw error; }
            return isDeepStrictEqual(item.attribution, projection.attribution);
        });
        if (grants.length !== 1) return undefined;
        const grant = grants[0];
        // A retained, conflicting decision cannot be silently superseded by a previous projection.
        // A later explicit grant and a projection created after withdrawal can establish eligibility again.
        for (const item of records) {
            if (item.status !== 'WITHDRAWN' && item.status !== 'DENIED' && item.withdrawnAt == null) continue;
            const revoked = this.time(item.withdrawnAt);
            if (!(this.time(grant.validFrom) > revoked && this.time(projection.created) > revoked)) return undefined;
        }
        return grant;
    },
    /** Produces a bounded public projection without evidence or owner identifiers. */
    project: function (candidate, version, consent, target, now) { this.assertEligible(version, consent, target, now); return { tenant: candidate.tenant, candidateCode: candidate.code, versionCode: version.code, projectionVersion: version.version, publicText: version.sanitizedText, attribution: consent.attribution, disclosures: candidate.materialRelationship ? [candidate.materialRelationship] : [], channel: target.channel, region: target.region, locale: version.locale, wcmsPlacementCodes: target.wcmsPlacementCodes || [], status: target.scheduledAt ? 'SCHEDULED' : 'PREVIEW', scheduledAt: target.scheduledAt, expiresAt: target.expiresAt != null && (consent.expiresAt == null || this.time(target.expiresAt) < this.time(consent.expiresAt)) ? target.expiresAt : consent.expiresAt, revision: 0, correlationId: target.correlationId || candidate.correlationId }; }
};
