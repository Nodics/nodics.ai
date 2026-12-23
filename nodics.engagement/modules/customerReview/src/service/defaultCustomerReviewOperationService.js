/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module customerReview/src/service/defaultCustomerReviewOperationService @description Implements bounded customer and operator review use cases without exposing generated schema CRUD. @layer service @owner customerReview @override Later modules may extend actions through secured gateway contracts. */

const engagement = require('../../../engagementCore/src/utils/utils');

module.exports = {

    /** Enforces the domain owner's rollout decision independently of operation authorization. */
    assertEnabled: async function (request, publicOperation) {
        const activation = SERVICE.DefaultEngagementCapabilityActivationService;
        const deploymentSelection = CONFIG.get('engagement')?.capabilities?.customerReview;
        const scopedSelection = CONFIG.get('engagement', request.tenant)?.capabilities?.customerReview;
        const selected = scopedSelection === false ? false : deploymentSelection;
        const enabled = activation
            ? await activation.enabled(request, "customerReview", publicOperation, selected)
            : typeof NODICS === 'undefined' && selected === true;
        const publicSelection = publicOperation === undefined ? undefined : CONFIG.get('customerReview', request.tenant)?.publicExperience?.enabled;
        if (!enabled || (publicSelection !== undefined && publicSelection !== true))
            throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00012', 'customer review is disabled');
    },
    /** Resolves the authenticated principal. */
    principal: function (request) {
        const actor = request.authData?.principalType === 'human'
            ? engagement.resolvePrincipalId(request) : engagement.customerOwnerId(request);
        if (!actor) throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00001', 'review actor required');
        return actor;
    },
    /** Accept customer content only. Identity, state, purchase evidence and the review key belong to their owners. */
    customerSubmission: function (request) {
        const ownerId = engagement.customerOwnerId(request);
        const data = request.payload || {};
        const allowed = ['targetType', 'targetCode', 'overallRating', 'dimensionRatings', 'title', 'body',
            'advantages', 'disadvantages', 'recommendation', 'mediaCodes', 'site', 'locale', 'channel'];
        if (!ownerId || Object.keys(data).some(key => !allowed.includes(key)) ||
            ['targetType', 'targetCode', 'site', 'locale', 'channel'].some(key => typeof data[key] !== 'string' || !data[key].trim()))
            throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00002', 'invalid customer review');
        return { ...data, tenant: request.tenant, enterpriseCode: engagement.enterpriseCode(request), ownerId, status: 'DRAFT', correlationId: request.correlationId || request.requestId };
    },
    /** Submits one customer-owned review and immutable first version. */
    submit: async function (request) { await this.assertEnabled(request); let repository = SERVICE.DefaultCustomerReviewRepositoryService; const input = this.customerSubmission(request); let review = SERVICE.DefaultCustomerReviewGovernanceService.validateSubmission(input); review = (await repository.save('customerReview', request.tenant, review, request.authData)); review = Array.isArray(review) ? review[0] : review; let version = SERVICE.DefaultCustomerReviewLifecycleService.version(review, [], 'INITIAL_SUBMISSION'); await repository.save('customerReviewVersion', request.tenant, version, request.authData); let command = { action: 'SUBMIT', expectedRevision: review.revision, reviewVersion: 1, actorId: this.principal(request), correlationId: review.correlationId }; let result = SERVICE.DefaultCustomerReviewLifecycleService.moderate(review, command, CONFIG.get('customerReview', request.tenant) || {}); await repository.save('customerReviewModeration', request.tenant, result.moderation, request.authData); return repository.save('customerReview', request.tenant, result.review, request.authData); },
    /** Lists reviews owned by the authenticated customer. */
    /** Removes transport pagination controls before persistence filtering. */ filters: function (query) { let value = Object.assign({}, query || {}); ['limit', 'offset', 'page', 'pageSize', 'sort'].forEach(key => delete value[key]); return value; },
    /** Lists reviews owned by the authenticated customer with transport controls removed from persistence filters. */
    listOwn: async function (request) { await this.assertEnabled(request); return SERVICE.DefaultCustomerReviewRepositoryService.list('customerReview', request.tenant, Object.assign(this.filters(request.query), { ownerId: this.principal(request) }), request.authData, request.query && request.query.limit); },
    /** Gets one customer-owned review. */
    getOwn: async function (request) { await this.assertEnabled(request); let review = await SERVICE.DefaultCustomerReviewRepositoryService.get('customerReview', request.tenant, request.reviewCode, request.authData); return review && review.ownerId === this.principal(request) ? review : undefined; },
    /** Withdraws one customer-owned review. */
    withdrawOwn: async function (request) { let review = await this.getOwn(request); if (!review) throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00001', 'review not found'); let result = SERVICE.DefaultCustomerReviewLifecycleService.moderate(review, { action: 'WITHDRAW', expectedRevision: request.payload.expectedRevision, actorId: this.principal(request), correlationId: review.correlationId }, CONFIG.get('customerReview', request.tenant) || {}); await SERVICE.DefaultCustomerReviewRepositoryService.save('customerReviewModeration', request.tenant, result.moderation, request.authData); let saved = await SERVICE.DefaultCustomerReviewRepositoryService.save('customerReview', request.tenant, result.review, request.authData); saved = Array.isArray(saved) ? saved[0] : saved; await SERVICE.DefaultCustomerReviewPublicExperienceService.reconcile(saved); return saved; },
    /** Reports abuse against one review with duplicate-open-report protection. */
    reportAbuse: async function (request) { await this.assertEnabled(request); let repository = SERVICE.DefaultCustomerReviewRepositoryService; let review = await repository.get('customerReview', request.tenant, request.reviewCode, request.authData); if (!review) throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00001', 'review not found'); let existing = await repository.list('customerReviewAbuseReport', request.tenant, { reviewCode: review.code, reporterId: this.principal(request) }, request.authData, 100); let report = SERVICE.DefaultCustomerReviewLifecycleService.abuseReport(review, existing, Object.assign({}, request.payload, { reporterId: this.principal(request) })); return repository.save('customerReviewAbuseReport', request.tenant, report, request.authData); },
    /** Executes one governed operator moderation action. */
    moderate: async function (request) {
        await this.assertEnabled(request);
        const repository = SERVICE.DefaultCustomerReviewRepositoryService;
        const experience = SERVICE.DefaultCustomerReviewPublicExperienceService;
        const review = await repository.get('customerReview', request.tenant, request.reviewCode, request.authData);
        if (!review) throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00001', 'review not found');
        const command = { ...request.payload, action: request.actionCode, actorId: this.principal(request),
            correlationId: review.correlationId };
        const result = SERVICE.DefaultCustomerReviewLifecycleService.moderate(review, command,
            CONFIG.get('customerReview', request.tenant) || {});
        let selection;
        if (result.review.status === 'APPROVED') {
            const current = await experience.currentVersion(review, command.reviewVersion);
            result.moderation.reviewVersion = current.version;
            selection = { reviewVersion: current.version, reviewHash: current.contentHash };
        }
        await repository.save('customerReviewModeration', request.tenant, result.moderation, request.authData);
        const response = await repository.save('customerReview', request.tenant, result.review, request.authData);
        const saved = Array.isArray(response) ? response[0] : response;
        await experience.reconcile(saved, selection);
        return saved;
    },
    /** Maps one supplied legacy CRES record in dry-run mode for operator review. */
    previewMigration: async function (request) { await this.assertEnabled(request); return Promise.resolve(SERVICE.DefaultCresMigrationService.mapReview(request.payload.legacyRecord, { tenant: request.tenant, dryRun: true, targetCode: request.payload.targetCode, correlationId: request.correlationId || request.requestId, configuration: CONFIG.get('customerReview', request.tenant) || {} })); }
    , /** Lists sanitized published projections through bounded review policy. */
    listPublished: async function (request) {
        await this.assertEnabled(request, 'listReviews');
        const policy = CONFIG.get('customerReview', request.tenant)?.publicExperience || {};
        const { filters, order, limit, offset, sort, appliedFilters } =
            SERVICE.DefaultCustomerReviewProjectionService.pageSelection(request.query || {}, policy);
        const repository = SERVICE.DefaultCustomerReviewRepositoryService;
        filters.enterpriseCode = engagement.enterpriseCode(request);
        const pageNumber = Math.floor(offset / limit) + 1;
        const within = offset % limit;
        const page = await repository.readPage('customerReviewProjection', request.tenant, filters, pageNumber, limit, order);
        const items = page.rows.slice(within);
        if (within && items.length < limit && offset + items.length < page.count) {
            const next = await repository.readPage('customerReviewProjection', request.tenant, filters, pageNumber + 1, limit, order);
            const seen = new Set(page.rows.map(row => row.code));
            if (next.count !== page.count || next.rows.some(row => seen.has(row.code)))
                throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00001', 'review page changed');
            items.push(...next.rows.slice(0, limit - items.length));
        }
        return { items, total: page.count, offset, limit, sort, appliedFilters };
    }
    , /** Gets one uniquely selected aggregate in the routed tenant, target and requested dimensions. */
    getAggregate: async function (request) {
        await this.assertEnabled(request, 'getReviewAggregate');
        const query = { enterpriseCode: engagement.enterpriseCode(request), targetType: request.targetType, targetCode: request.targetCode, status: 'CURRENT' };
        for (const key of ['targetType', 'targetCode']) {
            if (typeof query[key] !== 'string' || !query[key]) throw new TypeError('Invalid review target');
        }
        for (const key of ['variantCode', 'site', 'locale']) {
            const value = request.query?.[key];
            if (!value) continue;
            if (typeof value !== 'string') throw new TypeError('Invalid review filter ' + key);
            query[key] = value;
        }
        const page = await SERVICE.DefaultCustomerReviewRepositoryService.readPage('customerReviewAggregate',
            request.tenant, query, 1, 1, { code: 1 });
        if (page.count > 1) throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00001', 'ambiguous review aggregate');
        return page.rows[0];
    }
    , /** Creates or replaces one customer-owned helpfulness vote. */
    voteHelpfulness: async function (request) { await this.assertEnabled(request); let repository = SERVICE.DefaultCustomerReviewRepositoryService; let projection = await repository.list('customerReviewProjection', request.tenant, { reviewCode: request.reviewCode, status: 'PUBLISHED' }, request.authData, 1); if (!projection[0]) throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00001', 'published review not found'); let ownerId = this.principal(request); let existing = await repository.list('customerReviewHelpfulness', request.tenant, { reviewCode: request.reviewCode, ownerId: ownerId }, request.authData, 1); let current = existing[0]; let vote = { tenant: request.tenant, reviewCode: request.reviewCode, ownerId: ownerId, helpful: request.payload.helpful === true, status: 'ACTIVE', revision: current ? Number(current.revision || 0) + 1 : 0, correlationId: request.correlationId || request.requestId }; if (current) vote.code = current.code; return repository.save('customerReviewHelpfulness', request.tenant, vote, request.authData); }
    , /** Creates one idempotent request from a service-authenticated completed interaction. */
    createRequest: async function (request) { await this.assertEnabled(request); let policy = (CONFIG.get('customerReview', request.tenant) || {}).solicitation || {}; if (policy.enabled !== true) throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00012', 'review solicitation is disabled'); let repository = SERVICE.DefaultCustomerReviewRepositoryService; let existing = await repository.list('customerReviewRequest', request.tenant, { idempotencyKey: request.idempotencyKey }, request.authData, 1); if (existing[0]) return existing[0]; let value = SERVICE.DefaultCustomerReviewSolicitationService.request(request.payload.interaction, Object.assign({}, request.payload, { tenant: request.tenant, idempotencyKey: request.idempotencyKey, correlationId: request.correlationId || request.requestId }), policy); return repository.save('customerReviewRequest', request.tenant, value, request.authData); }
    , /** Gets one solicitation request owned by the authenticated customer. */
    getOwnRequest: async function (request) { await this.assertEnabled(request); let value = await SERVICE.DefaultCustomerReviewRepositoryService.get('customerReviewRequest', request.tenant, request.requestCode, request.authData); return value && value.ownerId === this.principal(request) ? value : undefined; }
    , /** Starts one bounded customer-owned multi-target session. */
    startSession: async function (request) { let value = await this.getOwnRequest(request); if (!value) throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00001', 'review request not found'); let session = SERVICE.DefaultCustomerReviewSolicitationService.session(value); return SERVICE.DefaultCustomerReviewRepositoryService.save('customerReviewSession', request.tenant, session, request.authData); }
    , /** Receives one licensed provider review into quarantine without affecting public aggregates. */
    importSyndicated: async function (request) { await this.assertEnabled(request); let policy = (CONFIG.get('customerReview', request.tenant) || {}).syndication || {}; if (policy.enabled !== true) throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00012', 'review syndication is disabled'); let incoming = SERVICE.DefaultCustomerReviewSyndicationService.receive(request.payload.review, { tenant: request.tenant, providerCode: request.providerCode, targetType: request.payload.targetType, targetCode: request.payload.targetCode, correlationId: request.correlationId || request.requestId }, policy); let repository = SERVICE.DefaultCustomerReviewRepositoryService; let existing = await repository.list('customerReviewSyndication', request.tenant, { providerCode: request.providerCode, externalReviewId: incoming.externalReviewId }, request.authData, 1); let replay = SERVICE.DefaultCustomerReviewSyndicationService.replay(existing[0], incoming); if (replay.action === 'SKIP') return replay.record; if (existing[0]) incoming.code = existing[0].code; return repository.save('customerReviewSyndication', request.tenant, incoming, request.authData); }
    , /** Performs an exact operation against the original customer record and legal-hold decision. */
    privacy: async function (request) {
        const repository = SERVICE.DefaultCustomerReviewRepositoryService;
        const record = await repository.get('customerReview', request.tenant, request.domainCode, request.authData);
        if (!record || record.enterpriseCode !== engagement.enterpriseCode(request)) throw Object.assign(new Error('customerReview not found'), { code: 'ERR_REVIEW_00001' });
        return SERVICE.DefaultEngagementPrivacyService.applyToOwner(request, record, {
            exportFields: ['code', 'targetType', 'targetCode', 'overallRating', 'title', 'body', 'advantages', 'disadvantages', 'recommendation', 'status', 'submittedAt', 'withdrawnAt'],
            redactFields: ['title', 'body'], clearArrayFields: ['advantages', 'disadvantages', 'mediaCodes'], removeFields: ['structuredAnswers'],
        }, change => repository.updatePrivacy(change), 'ERR_REVIEW_00006');
    }
};
