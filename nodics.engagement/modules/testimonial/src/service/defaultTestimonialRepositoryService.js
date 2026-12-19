/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const crypto = require('crypto');
const engagement = require('../../../engagementCore/src/utils/utils');
const receipts = require('../../../engagementCore/src/utils/engagementReceipts');
/** @module testimonial/src/service/defaultTestimonialRepositoryService @description Adapts generated testimonial persistence with mandatory tenant filters and internal service identity. @layer service @owner testimonial @override Storage adapters may replace this service without weakening tenant or immutable-version boundaries. */
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');
module.exports = {
    /** Conditionally updates this owner's existing privacy record using the original actor and routed tenant. */
    updatePrivacy: function (change) { return this.service('testimonialCandidate').update(change); },
    /** Returns the internal generated-service access identity. */
    internalAccess: function () { return { userGroups: ['serviceAccountUserGroup'] }; },
    /** Resolves one generated schema service by testimonial record type. */
    service: function (type) { let name = 'Default' + type.charAt(0).toUpperCase() + type.slice(1) + 'Service'; if (!SERVICE[name]) { let error = new Error('testimonial persistence service unavailable: ' + name); error.code = 'ERR_TESTIMONIAL_00001'; throw error; } return SERVICE[name]; },
    /** Normalizes base persistence fields and date values. */
    model: function (value) { let now = new Date(); return Object.assign({ active: true, code: crypto.randomUUID(), created: now, updated: now }, value); },
    /** Requires the supplied principal and persistence routing to agree. */
    assertTenant: function (tenant, authData) {
        if (!tenant || (authData?.tenant !== undefined && authData.tenant !== tenant))
            throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00008', 'tenant mismatch');
    },
    /** Checks an owner response before using any attached rows or update counts. */
    acknowledged: function (response, code) {
        return engagement.acknowledged(response, code);
    },
    /**
     * Inserts a key-bearing anonymous intake once for its routed Enterprise, or returns the original receipt.
     * @param {Object} value Normalized private candidate with its original text and provenance.
     * @param {Object} request Current routed request and optional signed subject.
     * @returns {Promise<Object>} Original candidate after independent, durable evidence readback.
     */
    savePublicIntake: async function (value, request) {
        const { tenant, authData, idempotencyKey } = request;
        this.assertTenant(tenant, authData);
        const enterprise = typeof request.enterprise === 'string' ? request.enterprise : request.enterprise?.code;
        const signed = authData?.enterpriseCode || authData?.entCode;
        const scope = enterprise || signed;
        if (value.tenant !== tenant || typeof scope !== 'string' || !scope.trim() ||
            (enterprise && signed && enterprise !== signed) || typeof idempotencyKey !== 'string' ||
            !idempotencyKey.trim() || idempotencyKey.length > 512) throw receipts.unverified();
        const subject = engagement.customerOwnerId(request) || 'anonymous';
        const code = receipts.receiptCode('testimonial', [tenant, scope, subject, idempotencyKey]);
        const intakeDigest = receipts.receiptCode('intake', [value.originalText, value.provenance, value.materialRelationship]);
        const service = this.service('testimonialCandidate'), actor = authData || this.internalAccess();
        const read = () => receipts.readReceipt(service, actor, { tenant, code });
        let row = await read();
        if (!row) {
            const model = this.model({ ...value, code, provenance: { ...value.provenance, intakeDigest } });
            try {
                row = await receipts.insertReceipt(service, actor, model);
            } catch (error) {
                row = await read();
                if (!row) throw error;
            }
        }
        if (row.tenant !== tenant || row.code !== code || row.sourceRecordType !== value.sourceRecordType ||
            row.provenance?.intakeDigest !== intakeDigest) throw receipts.unverified();
        return row;
    },
    /** Bound private selection by signed Enterprise and cursor. Never expose anonymous provenance. */
    reviewPage: async function (request, enterpriseCode) {
        const query = { tenant: request.tenant, enterpriseCode, active: true, sourceRecordType: 'CUSTOMER_TESTIMONIAL', status: 'CANDIDATE' };
        const after = request.query.after;
        if (after !== undefined) {
            if (typeof after !== 'string' || !/^testimonial-[a-f0-9]{64}$/.test(after)) throw receipts.unverified();
            query.code = { $gt: after };
        }
        const pageSize = Math.min(request.query.limit, SERVICE.DefaultTestimonialPolicyService.batchSize(request.tenant));
        const result = await this.service('testimonialCandidate').get({ tenant: request.tenant, query, authData: request.authData,
            options: { skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize, sort: { code: 1 } } });
        const { code, ...scope } = query;
        const rows = engagement.readRecords(result, scope, pageSize, 'ERR_TESTIMONIAL_00001');
        let prior = after || '';
        for (const row of rows) {
            if (!/^testimonial-[a-f0-9]{64}$/.test(row.code) || row.code <= prior) throw receipts.unverified();
            prior = row.code;
        }
        return rows.filter(row => !row.anonymizedAt);
    },
    /** Read the last numbered slot and reject any competing head. */
    latestEdition: async function (candidate, authData) {
        const query = { tenant: candidate.tenant, candidateCode: candidate.code, enterpriseCode: candidate.enterpriseCode };
        const response = await this.service('testimonialVersion').get({ tenant: candidate.tenant, query, authData,
            internalPersistence: 'DURABLE_JOURNAL', options: { recursive: false, skipItemCache: true },
            searchOptions: { pageSize: 2, pageNumber: 1, sort: { version: -1 } } });
        const [head, previous] = engagement.readRecords(response, query, 2, 'ERR_TESTIMONIAL_00001');
        if (head && (!Number.isSafeInteger(head.version) || head.version < 1 ||
            head.code !== receipts.receiptCode('quote', [candidate.tenant, candidate.code, head.version]) ||
            (previous ? previous.version !== head.version - 1 : head.version !== 1))) throw receipts.unverified();
        return head;
    },
    /** Insert a unique slot once, then require the caller to check the exact original business evidence. */
    insertEvidence: async function (type, value, authData) {
        this.assertTenant(value.tenant, authData);
        const service = this.service(type);
        const { tenant, code, enterpriseCode, candidateCode } = value;
        const read = () => receipts.readReceipt(service, authData, { tenant, code, enterpriseCode, candidateCode });
        let row = await read();
        if (!row) {
            try { row = await receipts.insertReceipt(service, authData, this.model(value)); }
            catch (error) {
                row = await read();
                if (!row) throw error;
            }
        }
        if (row.enterpriseCode !== enterpriseCode || row.candidateCode !== candidateCode || row.active !== true)
            throw receipts.unverified();
        return row;
    },
    /** Change status and decision stamps only, with a conditional update and independent readback. */
    transitionEdition: async function (version, next, authData) {
        const { code, tenant, enterpriseCode, candidateCode, status } = version;
        const query = { code, tenant, enterpriseCode, candidateCode, status, 'proposal.digest': version.proposal.digest };
        const changes = { status: next.status };
        if (next.status === 'CUSTOMER_CONFIRMED') changes.customerConfirmedAt = next.customerConfirmedAt;
        else if (next.status === 'APPROVED') Object.assign(changes, { approvedBy: next.approvedBy, approvedAt: next.approvedAt });
        else if (next.status !== 'REJECTED') throw receipts.unverified();
        const response = await this.service('testimonialVersion').update({ tenant, authData, query,
            model: { $set: changes }, options: { upsert: false, returnModified: true } });
        engagement.updatedRecord(response, 'ERR_TESTIMONIAL_00005', { code, tenant, status: next.status });
        const stored = await this.get('testimonialVersion', tenant, code, authData);
        if (stored?.status !== next.status || stored.proposal?.digest !== version.proposal.digest ||
            stored.candidateCode !== candidateCode || stored.enterpriseCode !== enterpriseCode ||
            stored.approvedBy !== next.approvedBy || stored.sanitizedText !== version.sanitizedText ||
            ['customerConfirmedAt', 'approvedAt'].some(field => next[field] &&
                new Date(stored[field]).getTime() !== new Date(next[field]).getTime())) throw receipts.unverified();
        return stored;
    },
    /** Saves only a record owned by the routed tenant. */
    save: async function (type, tenant, value, authData) {
        this.assertTenant(tenant, authData);
        if (value.tenant !== tenant) throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00008', 'tenant mismatch');
        const model = this.model(value);
        const response = await this.service(type).save({ tenant, authData: authData || this.internalAccess(), model });
        const wrapped = response && Object.hasOwn(response, 'result');
        const record = wrapped ? response.result : response;
        const matches = item => item?.tenant === tenant && item.code === model.code &&
            ['ownerId', 'candidateCode', 'versionCode', 'projectionVersion', 'revision', 'status'].every(
                key => model[key] === undefined || model[key] === item[key]) &&
            ['withdrawnAt', 'hiddenAt'].every(key => model[key] == null ||
                SERVICE.DefaultTestimonialPolicyService.time(model[key]) === SERVICE.DefaultTestimonialPolicyService.time(item[key]));
        if (!this.acknowledged(response, wrapped ? 'SUC_SAVE_00000' : undefined) || !matches(record))
            throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00001', 'testimonial save could not be confirmed');
        if (['WITHDRAWN', 'HIDDEN', 'EXPIRED'].includes(model.status) && !matches(await this.get(type, tenant, model.code, authData)))
            throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00001', 'testimonial visibility change could not be confirmed');
        return record;
    },
    /** Resolve private evidence once per candidate and edition within one routed read. */
    permitsProjection: async function (projection, authData, candidates = new Map()) {
        const { tenant, candidateCode, versionCode } = projection;
        const policy = SERVICE.DefaultTestimonialPolicyService;
        if (typeof versionCode !== 'string' || !versionCode.trim()) return false;
        if (!candidates.has(candidateCode)) candidates.set(candidateCode, {
            consents: await this.consentsFor(tenant, candidateCode, authData),
            versions: new Map(),
        });
        const evidence = candidates.get(candidateCode);
        const consent = policy.currentConsent(projection, evidence.consents, new Date());
        if (!consent) return false;
        if (!Object.hasOwn(evidence, 'candidate'))
            evidence.candidate = await this.get('testimonialCandidate', tenant, candidateCode, authData);
        if (!policy.ownsConsent(evidence.candidate, consent)) return false;
        if (!evidence.versions.has(versionCode))
            evidence.versions.set(versionCode, await this.get('testimonialVersion', tenant, versionCode, authData));
        try {
            const version = evidence.versions.get(versionCode);
            if (version?.proposal || evidence.candidate.enterpriseCode || consent.evidence?.digest) {
                if (!policy.matchesProposal(evidence.candidate, version, consent) ||
                    projection.enterpriseCode !== evidence.candidate.enterpriseCode ||
                    !version.approvedBy || version.approvedBy === version.proposal.editor ||
                    !require('node:util').isDeepStrictEqual(projection.disclosures,
                        evidence.candidate.materialRelationship ? [evidence.candidate.materialRelationship] : [])) return false;
            }
            return policy.assertProjection(projection, version, consent, new Date());
        } catch (error) {
            if (['ERR_TESTIMONIAL_00003', 'ERR_TESTIMONIAL_00004'].includes(error.code)) return false;
            throw error;
        }
    },
    /** Gets one exact tenant-scoped record. */
    get: async function (type, tenant, code, authData) {
        this.assertTenant(tenant, authData);
        if (typeof code !== 'string' || !code.trim())
            throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00001', 'testimonial record code required');
        const response = await this.service(type).get({ tenant, authData: authData || this.internalAccess(),
            query: { tenant, code }, options: { skipItemCache: true }, searchOptions: { pageSize: 2, pageNumber: 1 } });
        const rows = response?.result;
        if (!Array.isArray(rows) || rows.length > 1 || (response.count !== undefined && response.count !== rows.length) ||
            !this.acknowledged(response, 'SUC_FIND_00000') ||
            rows.some(row => row?.code !== code || row.tenant !== tenant))
            throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00001', 'invalid testimonial record evidence');
        return rows[0];
    },
    /** Publishes just the originally reviewed revision and confirms the stored placement and journal binding. */
    publishProjection: async function (request, previous, next) {
        this.assertTenant(request.tenant, request.authData);
        const query = { tenant: request.tenant, code: previous.code, candidateCode: previous.candidateCode,
            status: previous.status, versionCode: previous.versionCode, projectionVersion: previous.projectionVersion,
            revision: previous.revision };
        const changes = { status: next.status, revision: next.revision, publicationRequestCode: next.publicationRequestCode,
            publishedAt: next.publishedAt };
        const response = await this.service('testimonialProjection').update({ tenant: request.tenant, authData: request.authData,
            query: { ...query, channel: previous.channel, region: previous.region, locale: previous.locale }, model: { $set: changes }, options: { upsert: false, returnModified: true } });
        if (!this.acknowledged(response, 'SUC_UPD_00000') || !this.acknowledged(response?.result ?? response))
            throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00005', 'testimonial projection write unconfirmed');
        const saved = engagement.updatedRecord(response, 'ERR_TESTIMONIAL_00005');
        const stored = await this.get('testimonialProjection', request.tenant, previous.code, request.authData);
        for (const record of [saved, stored]) {
            if (record?.tenant !== request.tenant || record.code !== previous.code || record.candidateCode !== previous.candidateCode ||
                record.versionCode !== previous.versionCode || record.projectionVersion !== previous.projectionVersion ||
                record.publicationRequestCode !== next.publicationRequestCode || record.status !== next.status || record.revision !== next.revision)
                throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00005', 'testimonial projection write unconfirmed');
        }
    },
    /** Walks one candidate's immutable codes while changes to projection status are being saved. */
    candidatePages: async function* (type, tenant, candidateCode, authData) {
        this.assertTenant(tenant, authData);
        if (!['testimonialProjection', 'testimonialConsent'].includes(type) ||
            typeof candidateCode !== 'string' || !candidateCode.trim())
            throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00001', 'testimonial candidate required');
        const pageSize = SERVICE.DefaultTestimonialPolicyService.batchSize(tenant);
        let after;
        for (;;) {
            const query = { tenant, candidateCode };
            if (after !== undefined) query.code = { $gt: after };
            const response = await this.service(type).get({
                tenant, authData: authData || this.internalAccess(), query, options: { skipItemCache: true },
                searchOptions: { pageSize, pageNumber: 1, sort: { code: 1 } },
            });
            const items = response?.result;
            if (!Array.isArray(items) || items.length > pageSize || !this.acknowledged(response, 'SUC_FIND_00000') ||
                (response.count !== undefined && (!Number.isSafeInteger(response.count) || response.count < 0 ||
                    items.length !== Math.min(pageSize, response.count))))
                throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00001', 'invalid testimonial evidence page');
            for (const item of items) {
                if (item?.tenant !== tenant || item.candidateCode !== candidateCode || typeof item.code !== 'string' ||
                    !item.code || (after !== undefined && Buffer.compare(Buffer.from(item.code), Buffer.from(after)) <= 0))
                    throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00001', 'inconsistent testimonial evidence page');
                after = item.code;
            }
            if (items.length) yield items;
            if (items.length < pageSize) return;
        }
    },
    /** Loads all consent evidence for an exact routed tenant and candidate. */
    consentsFor: async function (tenant, candidateCode, authData) {
        const consents = [];
        for await (const page of this.candidatePages('testimonialConsent', tenant, candidateCode, authData)) consents.push(...page);
        return consents;
    },
    /** Lists one bounded tenant-scoped record set. */
    list: async function (type, tenant, query, authData, limit) {
        this.assertTenant(tenant, authData);
        const pageSize = Math.min(policyValues.integer(limit, 25, 'limit'), 100);
        const criteria = { ...query, tenant };
        const response = await this.service(type).get({ tenant, authData: authData || this.internalAccess(),
            query: criteria, searchOptions: { pageSize, pageNumber: 1 } });
        if (!this.acknowledged(response, 'SUC_FIND_00000'))
            throw SERVICE.DefaultTestimonialPolicyService.error('ERR_TESTIMONIAL_00001', 'invalid testimonial result');
        return engagement.readRecords(response, criteria, pageSize, 'ERR_TESTIMONIAL_00001');
    }
};
