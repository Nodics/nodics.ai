/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nPublish/service/DefaultPublicationRepositoryService
 * @description Persists publication requests with an atomic transition journal and projects audits through generated schema services.
 * @layer service
 * @owner publish
 * @override Projects may replace persistence while preserving tenant isolation, compare-and-set transitions, and immutable audit semantics.
 */
const { isDeepStrictEqual } = require('node:util');
const auditFields = Object.keys(require('../schemas/schemas').publish.publicationAudit.definition);

module.exports = {
    /** Initializes publication persistence. */
    init: function () { return Promise.resolve(true); },
    /** Completes publication persistence initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Resolves the tenant for a persistence request. */
    getTenant: function (request) {
        const signed = request?.authData?.tenant;
        const tenant = request?.tenant ?? signed ?? CONFIG.get('defaultTenant') ?? 'default';
        if (typeof tenant !== 'string' || !tenant.trim() || (signed !== undefined && tenant !== signed))
            throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication tenant could not be confirmed');
        return tenant;
    },
    /** Resolves generated publication request and audit services. */
    getServices: function () {
        let publication = SERVICE.DefaultPublicationRequestService;
        let audit = SERVICE.DefaultPublicationAuditService;
        if (!publication || !audit) throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication persistence services are unavailable');
        return { publication: publication, audit: audit };
    },
    /** Checks all provided counts and write acknowledgements, including nested legacy driver results. */
    getAffectedCount: function (response) {
        let confirmed = false, count;
        for (let receipt = response; receipt && typeof receipt === 'object'; receipt = receipt.result) {
            if (receipt.error || receipt.success === false || receipt.failed === true ||
                (receipt.acknowledged !== undefined && receipt.acknowledged !== true) ||
                (receipt.ok !== undefined && receipt.ok !== 1) ||
                (receipt.code !== undefined && receipt.code !== 'SUC_UPD_00000') ||
                receipt.writeConcernError || ['errors', 'writeErrors', 'writeConcernErrors'].some(field =>
                    receipt[field] !== undefined && (!Array.isArray(receipt[field]) || receipt[field].length))) return 0;
            for (const key of ['matchedCount', 'modifiedCount', 'nModified', 'n']) {
                if (receipt[key] === undefined) continue;
                if (!Number.isSafeInteger(receipt[key]) || receipt[key] < 0 ||
                    (count !== undefined && count !== receipt[key])) return 0;
                count = receipt[key];
                if (key !== 'matchedCount') confirmed = true;
            }
        }
        return confirmed ? count : 0;
    },
    /** Accepts only the routed partition and the exact supplied publication record identity. */
    matchesTenant: function (row, tenant) {
        return row && [row.tenant, row.tenantCode].every(value => value === undefined || value === tenant);
    },
    /** Reads an exact fresh record, including confirmed absence, before a durable decision. */
    readExact: async function (service, code, request) {
        const tenant = this.getTenant(request);
        if (typeof code !== 'string' || !code.trim())
            throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication record identity is required');
        const response = await service.get({ tenant, authData: request?.authData, query: { code },
            options: { recursive: false, skipItemCache: true }, searchOptions: { pageSize: 2, pageNumber: 1 } });
        if (!UTILS.isCompleteGeneratedFind(response, 1) ||
            response.result.some(row => row.code !== code || !this.matchesTenant(row, tenant)))
            throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication record read could not be confirmed');
        return response.result[0];
    },
    /** Loads one tenant-scoped publication request by code. */
    get: function (code, request) { return this.readExact(this.getServices().publication, code, request); },
    /** Lists one bounded tenant-scoped batch of active publication requests for projection reconciliation. */
    list: async function (request, limit) {
        const size = typeof limit === 'string' && limit.trim() ? Number(limit) : limit;
        if (!Number.isSafeInteger(size) || size < 1) throw new CLASSES.NodicsError('ERR_PUB_00001', 'Invalid publication page size');
        if (request?.publicationCode) {
            const row = await this.get(request.publicationCode, request);
            return row ? [row] : [];
        }
        const tenant = this.getTenant(request);
        const response = await this.getServices().publication.get({ tenant, authData: request?.authData,
            query: { active: true }, options: { recursive: false, skipItemCache: true },
            searchOptions: { pageNumber: 1, pageSize: size, sort: { code: 1 } } });
        if (response?.code !== 'SUC_FIND_00000' || !UTILS.isAcknowledgedGeneratedFind(response) ||
            !Array.isArray(response.result) || response.result.length > size ||
            new Set(response.result.map(row => row?.code)).size !== response.result.length ||
            response.result.some(row => typeof row?.code !== 'string' || !row.code ||
                row.active !== true || !this.matchesTenant(row, tenant)))
            throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication reconciliation read could not be confirmed');
        return response.result;
    },
    /** Defines immutable audit projection identity from the authoritative journal entry. */
    auditModel: function (entry) {
        if (typeof entry?.publicationCode !== 'string' || !entry.publicationCode ||
            !Number.isSafeInteger(entry.revision) || entry.revision < 0 ||
            typeof entry.toState !== 'string' || !entry.toState)
            throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication audit identity could not be confirmed');
        return { ...entry, active: true, code: entry.publicationCode + '_' + entry.revision + '_' + entry.toState };
    },
    /** Compares owner-defined audit evidence, excluding database-generated base fields. */
    sameAudit: function (stored, entry) {
        return stored?.code === entry.code && stored.active === true &&
            auditFields.every(field => isDeepStrictEqual(stored[field], entry[field]));
    },
    /** Reads every retained projection for the publication and verifies evidence against its original journal. */
    getAuditCodes: async function (publicationCode, request, entries, pageSize) {
        const tenant = this.getTenant(request);
        const page = pageSize ?? CONFIG.get('publish', tenant)?.reconciliation?.batchSize ??
            require('../../config/properties').publish.reconciliation.batchSize;
        const rows = await UTILS.readPartitionedGeneratedRows(this.getServices().audit, { tenant, authData: request?.authData,
            query: { publicationCode }, options: { recursive: false, skipItemCache: true } }, page);
        const expected = new Map();
        for (const entry of entries || []) {
            const model = this.auditModel(entry);
            if (model.publicationCode !== publicationCode || expected.has(model.code))
                throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication journal identity could not be confirmed');
            expected.set(model.code, model);
        }
        for (const row of rows) {
            if (this.auditModel(row).code !== row.code || !this.matchesTenant(row, tenant) ||
                (expected.has(row.code) && !this.sameAudit(row, expected.get(row.code))))
                throw new CLASSES.NodicsError('ERR_PUB_00004', 'Stored publication audit conflicts with its journal');
        }
        return new Set(rows.map(row => row.code));
    },
    /** A repeated request can omit optional scope but cannot replace an explicitly selected target. */
    sameCreateIdentity: function (existing, requested) {
        const required = ['code', 'domain', 'rootType', 'rootCode', 'sourceVersion'];
        const target = ['siteCode', 'catalogCode', 'profileCode', 'environmentCode', 'tenantCode', 'enterpriseCode'];
        return existing && required.every(field => existing[field] === requested[field]) &&
            target.every(field => requested[field] === undefined || requested[field] === existing[field]);
    },
    /** Creates a publication request idempotently for the same immutable identity. */
    create: async function (model, request) {
        const tenant = this.getTenant(request);
        if (!this.matchesTenant(model, tenant))
            throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication source tenant does not match');
        let existing = await this.get(model.code, request);
        if (existing) {
            if (this.sameCreateIdentity(existing, model)) return existing;
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication code already belongs to a different source or target. Inspect the existing request or create a new one.');
        }
        let failure;
        try {
            await this.getServices().publication.save({ tenant, authData: request?.authData, model, options: { insertOnly: true } });
        } catch (error) { failure = error; }
        existing = await this.get(model.code, request);
        if (this.sameCreateIdentity(existing, model)) return existing;
        if (existing)
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication code already belongs to a different source or target. Inspect the existing request or create a new one.');
        throw failure || new CLASSES.NodicsError('ERR_PUB_00001', 'Publication creation could not be confirmed');
    },
    /** Applies one compare-and-set publication state update. */
    transition: async function (publication, expectedRevision, patch, request) {
        const revision = Number(expectedRevision);
        if (!Number.isSafeInteger(revision) || revision < 0 || revision >= Number.MAX_SAFE_INTEGER ||
            ![revision, String(revision)].includes(expectedRevision) || publication.revision !== revision ||
            !this.matchesTenant(publication, this.getTenant(request)))
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication revision conflict');
        let next = Object.assign({}, patch, { revision: revision + 1 });
        // Optional typed fields use absence in storage; receipt/journal evidence retains explicit null lineage.
        const unset = {};
        for (const field of ['previousOnlineVersion', 'activationOperation']) {
            if (next[field] === null) {
                unset[field] = 1;
                delete next[field];
            }
        }
        const model = Object.keys(unset).length ? { $set: next, $unset: unset } : next;
        let response = await this.getServices().publication.update({ tenant: this.getTenant(request), authData: request && request.authData,
            query: { code: publication.code, revision }, options: { upsert: false }, model: model });
        if (this.getAffectedCount(response) !== 1) throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication revision conflict');
        const updated = Object.assign({}, publication, next);
        Object.keys(unset).forEach(field => { delete updated[field]; });
        return updated;
    },
    /** Atomically applies a state transition, revision, and authoritative immutable audit journal entry. */
    transitionWithAudit: async function (publication, expectedRevision, patch, audit, request) {
        let entry = Object.assign({}, audit, { revision: Number(publication.revision || 0) + 1 });
        let trail = [].concat(publication.auditTrail || [], [entry]);
        let updated = await this.transition(publication, expectedRevision,
            Object.assign({}, patch, { auditTrail: trail }), request);
        try {
            await this.appendAudit(entry, request);
        } catch (error) {
            if (this.LOG && this.LOG.warn) this.LOG.warn('Publication audit projection could not be confirmed');
        }
        return updated;
    },
    /** Appends one deterministic immutable transition audit entry. */
    appendAudit: async function (audit, request) {
        const model = this.auditModel(audit);
        const service = this.getServices().audit;
        let failure;
        try {
            await service.save({ tenant: this.getTenant(request), authData: request?.authData,
                model, options: { insertOnly: true } });
        } catch (error) { failure = error; }
        const stored = await this.readExact(service, model.code, request);
        if (this.sameAudit(stored, model)) return stored;
        if (stored) throw new CLASSES.NodicsError('ERR_PUB_00004', 'Stored publication audit conflicts with its journal');
        throw failure || new CLASSES.NodicsError('ERR_PUB_00001', 'Publication audit persistence could not be confirmed');
    }
};
