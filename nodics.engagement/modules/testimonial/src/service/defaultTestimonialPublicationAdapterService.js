/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module testimonial/src/service/defaultTestimonialPublicationAdapterService @description Bridges eligible testimonial projections to nPublish while keeping generic publication state in nPublish. @layer service @owner testimonial @override Projects may replace reference resolution but must preserve immutable versions and synchronous hide semantics. */
module.exports = {
    /** Returns one immutable testimonial projection to nPublish. */
    getVersion: function (publication, request) { return SERVICE.DefaultTestimonialRepositoryService.get('testimonialProjection', request.tenant, publication.sourceVersion, request.authData).then(value => { if (!value) { let error = new Error('testimonial projection not found'); error.code = 'ERR_TESTIMONIAL_00001'; throw error; } return Object.assign({ version: value.code }, value); }); },
    /** Checks the selected immutable placement without treating another visible placement as its predecessor. */
    getOnlineVersion: async function (publication, request) {
        const projection = await this.getVersion(publication, request);
        return projection.status === 'PUBLISHED' && projection.candidateCode === publication.rootCode &&
            projection.publicationRequestCode === publication.code && publication.code
            ? { version: projection.code, revision: projection.revision } : { version: null };
    },
    /** Captures the eligible revision for nPublish's committed transition journal. This step leaves visibility unchanged. */
    activate: async function (publication, request) {
        const projection = await this.getVersion(publication, request);
        if (!(await this.validate(publication, projection, request)).valid)
            throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00003', 'publication consent is no longer active');
        if (publication.domain !== 'testimonial' || publication.state !== 'ACTIVATING' || !publication.code ||
            !publication.activationOperation?.key || !Number.isSafeInteger(projection.revision) ||
            projection.revision < 0 || projection.revision >= Number.MAX_SAFE_INTEGER)
            throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00007', 'publication activation evidence is incomplete');
        return { version: projection.code, channel: projection.channel, region: projection.region, locale: projection.locale,
            activationKey: publication.activationOperation.key, tenant: request.tenant,
            candidateCode: projection.candidateCode, versionCode: projection.versionCode, projectionVersion: projection.projectionVersion,
            projectionRevision: projection.revision };
    },
    /** Completes only an exact journaled Online activation while the approved projection is still eligible. */
    reconcile: async function (selected, request) {
        const repo = SERVICE.DefaultTestimonialRepositoryService;
        repo.assertTenant(request.tenant, request.authData);
        if (!request.authData) throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00008', 'publication actor required');
        if (selected.state !== 'ONLINE' || selected.domain !== 'testimonial' || !selected.code ||
            (request.publicationCode !== undefined && selected.code !== request.publicationCode))
            return { status: 'SKIPPED', repaired: false };
        const current = await SERVICE.DefaultPublicationLifecycleService.getRepository().list(
            { ...request, publicationCode: selected.code }, 2);
        const publication = current.length === 1 && current[0];
        if (!publication || publication.state !== 'ONLINE' || publication.domain !== 'testimonial' ||
            publication.code !== selected.code || publication.revision !== selected.revision ||
            !publication.sourceVersion || publication.targetVersion !== publication.sourceVersion)
            return { status: 'PUBLICATION_CHANGED', repaired: false };
        const commit = Array.isArray(publication.auditTrail) && publication.auditTrail.at(-1);
        const evidence = commit?.details;
        if (commit?.fromState !== 'ACTIVATING' || commit.toState !== 'ONLINE' || commit.revision !== publication.revision ||
            commit.publicationCode !== publication.code || !publication.activationOperation?.key ||
            evidence?.activationKey !== publication.activationOperation.key || evidence.tenant !== request.tenant ||
            evidence.version !== publication.targetVersion || evidence.candidateCode !== publication.rootCode ||
            !Number.isSafeInteger(evidence.projectionRevision) || evidence.projectionRevision < 0)
            return { status: 'ACTIVATION_EVIDENCE_UNAVAILABLE', repaired: false };
        const projection = await this.getVersion(publication, request);
        if (projection.candidateCode !== evidence.candidateCode || projection.versionCode !== evidence.versionCode ||
            projection.projectionVersion !== evidence.projectionVersion || projection.channel !== evidence.channel ||
            projection.region !== evidence.region || projection.locale !== evidence.locale)
            return { status: 'PROJECTION_CHANGED', repaired: false };
        if (projection.status === 'PUBLISHED' && projection.publicationRequestCode === publication.code)
            return { status: 'PUBLISHED', repaired: false };
        if (projection.revision !== evidence.projectionRevision ||
            !(await this.validate(publication, projection, request)).valid)
            return { status: 'PROJECTION_INELIGIBLE', repaired: false };
        const now = new Date();
        if (projection.status === 'SCHEDULED' && !(SERVICE.DefaultTestimonialPolicyService.time(projection.scheduledAt) <= now.getTime()))
            return { status: 'SCHEDULE_PENDING', repaired: false };
        const next = SERVICE.DefaultTestimonialLifecycleService.publish(projection, publication, now);
        await repo.publishProjection(request, projection, next);
        return { status: 'PUBLISHED', repaired: true };
    },
    /** Resolves external-owned WCMS and Media references without loading their records. */
    resolveDependencies: function (publication, version) { return [].concat(version.wcmsPlacementCodes || []).map(code => ({ type: 'WCMS_PLACEMENT', code: code })); },
    /** Validates that only an eligible non-public terminal projection enters nPublish. */
    validate: async function (publication, projection, request) {
        let valid = false;
        if (['PREVIEW', 'SCHEDULED'].includes(projection.status) && projection.tenant === request.tenant &&
            projection.candidateCode === publication.rootCode && projection.code === publication.sourceVersion && projection.versionCode) {
            const repo = SERVICE.DefaultTestimonialRepositoryService, policy = SERVICE.DefaultTestimonialPolicyService;
            const version = await repo.get('testimonialVersion', request.tenant, projection.versionCode, request.authData);
            const consents = await repo.consentsFor(request.tenant, projection.candidateCode, request.authData);
            const now = new Date(), grant = policy.currentConsent(projection, consents, now);
            valid = Boolean(grant && version?.tenant === request.tenant && version.code === projection.versionCode &&
                version.candidateCode === projection.candidateCode && version.version === projection.projectionVersion &&
                version.status === 'APPROVED' && (!(version.mediaCodes || []).length || grant.mediaAllowed === true));
        }
        return { valid, projectionVersion: projection.projectionVersion };
    },
    /** Records no duplicate generic lifecycle state after activation. */
    afterActivate: function () { return Promise.resolve(true); },
    /** Records no duplicate generic lifecycle state after rollback. */
    afterRollback: function () { return Promise.resolve(true); }
};
