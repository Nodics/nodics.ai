/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
const productPolicy = require('../utils/utils');
/**
 * @module product/service/defaultProductGovernedPublicationService
 * @description Seals catalogue membership through versioned Product save and submits existing nPublish
 * governance; validates target intent against stored lifecycle state.
 * @layer service
 * @owner product
 * @remarks Governed Product publication retains sealed-root identity and the existing publisher
 * lifecycle. Extensions may customize effective members but cannot fabricate human approval or bypass
 * source sealing.
 * Inputs and outputs are specified on each exported member below.
 * Effects and failures remain in the existing owner flow; missing evidence is never synthetic success.
 * Exported members: create, assertSubmission, authorizeTarget.
 * @override Customize through the existing loader-visible module members, preserving private
 * authority.
 */
module.exports = {
    /**
     * Captures and saves one successor root using the original version; retries reuse the publication's
     * sealed root.
     * @param {Object} request Original owner request with tenant, authData and operation selectors;
     * payload is not authority.
     * @param {Object} input Operation input/selectors validated by this owner; supplied identities do not
     * grant authority.
     * @returns {Promise<Object>} Retained publication with its original sealed successor root.
     * @remarks Effects: Persists through existing Product/version/publication owners; retries reuse the
     * same root.
     * Failure behavior: Rejects scope/version/source drift and propagates unresolved owner write failure.
     * @override Override through the effective module member; retain the original owner, scope and
     * evidence checks described above.
     */
    create: async function (request, input) {
        request = { ...request, authData: structuredClone(request.authData || {}) };
        input = structuredClone(input);
        SERVICE.DefaultProductPublicationVersionProviderService.assertStaged();
        if (!input || !['publicationCode', 'productCode', 'storeCode'].every(key => typeof input[key] === 'string' && input[key].trim()) ||
            !Number.isSafeInteger(input.versionId) || input.versionId < 0) throw new Error('Exact Product authoring identity is required');
        const lifecycle = SERVICE.DefaultPublicationLifecycleService;
        if (!lifecycle || typeof lifecycle.getRepository !== 'function' ||
            ['create', 'validate', 'requestApproval'].some(operation => typeof lifecycle[operation] !== 'function')) {
            throw new Error('Product governed publication requires the publish module active on the Staged runtime');
        }
        const automatic = SERVICE.DefaultProductBundlePublicationService?.admission(request);
        let publication = await lifecycle.getRepository().get(input.publicationCode, request);
        const graph = SERVICE.DefaultProductPublicationGraphService;
        let enterpriseCode;
        if (publication) {
            this.assertSubmission(publication, input, request, enterpriseCode);
            const manifest = await graph.resolve(publication, request);
            enterpriseCode = manifest.root.enterpriseCode;
            const selection = manifest.root.publicationReferences;
            if (manifest.scope.storeCode !== input.storeCode || selection.capturedFromVersion !== input.versionId ||
                selection.publicationCode !== input.publicationCode)
                throw new Error('Product publication retry identity conflict');
        } else {
            const root = await graph.read(request, { schema: 'product', code: input.productCode, versionId: input.versionId });
            const current = await graph.current(request, 'product', { code: input.productCode });
            let saved = current[0], references = saved && saved.publicationReferences;
            if (current.length !== 1) throw new Error('Current Product root is ambiguous');
            const replay = saved.versionId === input.versionId + 1 && references && references.publicationCode === input.publicationCode &&
                references.capturedFromVersion === input.versionId && references.storeCode === input.storeCode;
            if (!replay) {
                if (saved.versionId !== input.versionId) throw new Error('Product root version conflict');
                references = await graph.captureReferences(request, input.productCode, input.storeCode);
                references.capturedFromVersion = input.versionId;
                references.publicationCode = input.publicationCode;
                // The existing versioned update rejects a stale selection and preserves root business fields.
                await automatic?.assertAutomaticCurrent();
                await graph.sealRoot(request, input.productCode, input.versionId, references);
                saved = await graph.read(request, { schema: 'product', code: input.productCode, versionId: input.versionId + 1 });
            }
            if (graph.hash(saved.publicationReferences) !== graph.hash(references) || saved.catalogVersion !== root.catalogVersion) {
                throw new Error('Product root save needs reconciliation');
            }
            const owner = graph.publisherScope(request);
            if (saved.tenant !== request.tenant || saved.enterpriseCode !== root.enterpriseCode ||
                (owner && saved.enterpriseCode !== owner.enterpriseCode)) throw new Error('Product publication source owner mismatch');
            await automatic?.assertAutomaticCurrent();
            enterpriseCode = saved.enterpriseCode;
            publication = await lifecycle.create({ ...request, publication: { code: input.publicationCode, domain: 'product',
                tenantCode: saved.tenant, enterpriseCode: saved.enterpriseCode,
                rootType: 'product', rootCode: input.productCode, sourceVersion: String(saved.versionId) } });
        }
        this.assertSubmission(publication, input, request, enterpriseCode);
        if (publication.state === 'STAGED' || publication.state === 'VALIDATING') {
            await automatic?.assertAutomaticCurrent();
            publication = await lifecycle.validate({ ...request, publicationCode: publication.code, expectedRevision: publication.revision });
            this.assertSubmission(publication, input, request, enterpriseCode);
        }
        if (automatic) {
            await automatic.assertAutomaticCurrent();
            return publication;
        }
        // Process deduplicates the recorded instance if the earlier start acknowledgement was lost.
        if (publication.state === 'VALIDATED' || (publication.state === 'PENDING_APPROVAL' && publication.workflowRef)) {
            const original = publication.workflowRef;
            publication = await lifecycle.requestApproval({ ...request, publicationCode: publication.code, expectedRevision: publication.revision });
            this.assertSubmission(publication, input, request, enterpriseCode);
            if (original && publication.workflowRef !== original) throw new Error('Product approval identity changed');
        }
        return publication;
    },
    /** Bind each lifecycle result to this submission and its single sealed root revision before continuing. */
    assertSubmission: function (publication, input, request, enterpriseCode) {
        if (!productPolicy.productPublicationResponseConfirmed(publication) ||
            publication.code !== input.publicationCode || publication.domain !== 'product' ||
            publication.rootType !== 'product' || publication.rootCode !== input.productCode ||
            publication.sourceVersion !== String(input.versionId + 1) ||
            (enterpriseCode !== undefined && publication.enterpriseCode !== undefined && publication.enterpriseCode !== enterpriseCode) ||
            (publication.tenantCode !== undefined && publication.tenantCode !== request.tenant))
            throw new Error('Product publication retry identity conflict');
    },
    /** Checks stored nPublish intent, source identity, target digest and immutable operation key independently of the transport caller. */
    authorizeTarget: async function (request, input) {
        SERVICE.DefaultProductPublicationVersionProviderService.assertStaged();
        SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, 'product');
        if (!input || !['deploy', 'rollback', 'withdraw'].includes(input.operation) ||
            typeof input.publicationCode !== 'string' || !input.publicationCode) throw new Error('Product source operation is invalid');
        SERVICE.DefaultProductPublicationTargetService.scopeCode(input.scope, request);
        const local = Object.assign({}, request, { authData: Object.assign({}, request.authData,
            SERVICE.DefaultIdentityGovernanceService.getSystemAuthData()) });
        const publication = await SERVICE.DefaultPublicationLifecycleService.get({ ...local, publicationCode: input.publicationCode });
        if (!productPolicy.productPublicationResponseConfirmed(publication) || publication.code !== input.publicationCode ||
            publication.domain !== 'product' || publication.sourceVersion !== input.sourceVersion ||
            (publication.tenantCode !== undefined && publication.tenantCode !== request.tenant)) throw new Error('Product source intent mismatch');
        const provider = SERVICE.DefaultProductPublicationVersionProviderService;
        const manifest = await provider.getVersion(publication, local);
        const graph = SERVICE.DefaultProductPublicationGraphService;
        if (graph.hash(manifest.scope) !== graph.hash(input.scope)) throw new Error('Product target scope mismatch');
        const expected = input.operation === 'deploy' ? { state: 'ACTIVATING', key: publication.activationOperation && publication.activationOperation.key,
            version: manifest.version, previous: publication.activationOperation && publication.activationOperation.previousOnlineVersion } :
            input.operation === 'rollback' ? { state: 'ROLLING_BACK', key: provider.operationKey(publication, 'rollback', publication.previousOnlineVersion),
                version: publication.previousOnlineVersion, previous: publication.targetVersion } :
                input.operation === 'withdraw' ? { state: 'WITHDRAWING', key: provider.operationKey(publication, 'withdraw', publication.targetVersion),
                    version: '', previous: publication.targetVersion } : null;
        if (!expected || publication.state !== expected.state || !expected.key || input.operationKey !== expected.key ||
            input.version !== expected.version || input.expectedVersion !== expected.previous) throw new Error('Product target operation is not currently authorized');
        return { authorized: true, fingerprint: graph.hash(input) };
    }
};
