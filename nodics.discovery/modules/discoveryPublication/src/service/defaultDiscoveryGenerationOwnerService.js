/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const { isDeepStrictEqual } = require('node:util');
/**
 * @module discoveryPublication/service/defaultDiscoveryGenerationOwnerService
 * @description Owns exact manifest reads, canonical initialization and validated revision CAS through generated persistence.
 * @layer service
 * @owner discoveryPublication
 * @override A later active module can extend DefaultDiscoveryGenerationOwnerService through the service loader using the same artifact name.
 */
module.exports = {
    /** Admits trusted tenant/context and reconstructs the immutable scope; never accepts caller code or persistence options.
     * @param {Object} request Authenticated capability request.
     * @returns {Object} Canonical persistence request and domain scope.
     * @throws {Error} Nonowner execution, invalid identity or scope.
     */
    context: function (request) {
        const dms = SERVICE.DefaultModuleService;
        if (!dms.isLocalModuleActive('discoveryPublication') || !dms.isCurrentRuntimeAuthority(SERVICE.DefaultDiscoveryGenerationTransportService.targetAuthority(request.tenant))) throw new Error('Discovery generation owner unavailable');
        if (!request.authData || !request.scope || Object.keys(request.scope).some(key => !['indexName', 'indexConfigurationCode', 'ownerType', 'ownerCode'].includes(key))) throw new Error('Invalid Discovery generation context');
        const domain = {...request.scope, tenant: request.tenant, guardedWrites: request.guardedWrites === true};
        const scope = SERVICE.DefaultDiscoveryGenerationPublicationService.scope(domain);
        return {domain, scope, persistence: {tenant: request.tenant, authData: request.authData,
            ...(domain.guardedWrites ? {internalPersistence: 'DURABLE_JOURNAL'} : {})}};
    },
    /** Reads one exact scope with bounded result count and no cache fallback.
     * @param {Object} request Owner request.
     * @returns {Promise<Object>} Generated read envelope.
     * @throws {Error} Admission or persistence failure.
     */
    read: function (request) {
        const {scope, persistence} = this.context(request);
        return SERVICE.DefaultDiscoveryGenerationService.get({...persistence, query: scope, options: {skipItemCache: true}, searchOptions: {pageSize: 2, pageNumber: 1}});
    },
    /** Initializes only a canonical empty manifest; the unique index arbitrates concurrent initialization.
     * @param {Object} request Owner request.
     * @returns {Promise<Object>} Insert acknowledgement.
     * @throws {Error} Admission, duplicate or persistence failure.
     */
    initialize: function (request) {
        const {scope, persistence} = this.context(request);
        return SERVICE.DefaultDiscoveryGenerationService.save({...persistence, options: {insertOnly: true}, model: {
            ...scope, active: true, revision: 0, currentGeneration: null, pendingGeneration: null,
            obsoleteGenerations: [], publishedObsoleteGenerations: [], updatedAt: new Date()
        }});
    },
    /** Compare a writer or activation with the persisted claim before the existing revision CAS.
     * @param {Object} current Verified scope and original manifest.
     * @param {Object} model Bounded transition patch.
     * @returns {void} Returns only for an unchanged generation identity and an admissible writer transition.
     * @throws {Error} An unsealed, substituted or incomplete generation cannot become current.
     */
    verifyClaim: function (current, model) {
        const pending = current.pendingGeneration;
        if (Object.hasOwn(model, 'currentGeneration')) {
            const retired = current.currentGeneration ? [current.currentGeneration.token] : [];
            if (!pending || (pending.writer && pending.writer.state !== 'SEALED') ||
                !isDeepStrictEqual(model.currentGeneration, pending) || model.pendingGeneration !== null ||
                !isDeepStrictEqual(model.obsoleteGenerations, [...current.obsoleteGenerations, ...retired]) ||
                !isDeepStrictEqual(model.publishedObsoleteGenerations, [...(current.publishedObsoleteGenerations || []), ...retired]) ||
                Object.hasOwn(model, 'retiredWriters')) throw new Error('DISCOVERY_GENERATION_WRITE_REFUSED');
            return;
        }
        if (!model.pendingGeneration) return;
        const next = model.pendingGeneration.writer;
        if (!pending) {
            if (next && (next.state !== 'IDLE' || next.completed !== 0)) throw new Error('DISCOVERY_GENERATION_WRITE_REFUSED');
            return;
        }
        const prior = pending.writer;
        if (!prior || !next || !isDeepStrictEqual(model.pendingGeneration, {...pending, writer: next}))
            throw new Error('DISCOVERY_GENERATION_WRITE_REFUSED');
        // validateWriter already bounds count, state, and the in-flight claim.
        const dispatch = prior.state === 'IDLE' && next.state === 'WRITING' && next.completed === prior.completed;
        const complete = prior.state === 'WRITING' && next.state === 'IDLE' && next.completed === prior.completed + 1;
        const seal = prior.state === 'IDLE' && next.state === 'SEALED' && prior.completed === pending.count;
        if (!dispatch && !complete && !seal) throw new Error('DISCOVERY_GENERATION_WRITE_REFUSED');
    },
    /** Rereads current evidence and applies a bounded, validated patch under exact revision CAS.
     * @param {Object} request Expected revision and domain-produced transition.
     * @returns {Promise<Object>} Original CAS acknowledgement.
     * @throws {Error} Stale revision, invalid evidence, protocol downgrade or persistence failure.
     */
    advance: async function (request) {
        const {scope, persistence, domain} = this.context(request);
        const validator = SERVICE.DefaultDiscoveryGenerationPublicationService;
        const patch = request.patch;
        const keys = ['currentGeneration', 'pendingGeneration', 'obsoleteGenerations', 'publishedObsoleteGenerations', 'retiredWriters', 'revision', 'updatedAt'];
        if (!Number.isSafeInteger(request.expectedRevision) || request.expectedRevision < 0 || !patch ||
            Object.keys(patch).some(key => !keys.includes(key)) || patch.revision !== request.expectedRevision + 1) throw new Error('Invalid Discovery generation transition');
        const response = await this.read(request);
        if (!UTILS.isCompleteGeneratedFind(response, 1) || response.result.length !== 1) throw new Error('DISCOVERY_GENERATION_READ_UNCONFIRMED');
        const current = validator.validate(response.result[0], scope);
        if (current.revision !== request.expectedRevision) throw new Error('DISCOVERY_GENERATION_REVIEW_STALE');
        validator.assertGuarded(domain, current);
        const model = {...patch, updatedAt: new Date()};
        const next = validator.validate({...current, ...model}, scope);
        validator.assertGuarded(domain, next);
        this.verifyClaim(current, model);
        return SERVICE.DefaultDiscoveryGenerationService.update({...persistence, query: {...scope, revision: request.expectedRevision}, model, options: {upsert: false}});
    }
};
