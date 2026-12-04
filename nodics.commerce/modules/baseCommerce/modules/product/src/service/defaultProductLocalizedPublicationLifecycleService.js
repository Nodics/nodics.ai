/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require('node:crypto');

/**
 * @module product/service/defaultProductLocalizedPublicationLifecycleService
 * @description Owns preview, stage, online synchronization, and evidence-based rollback for localized Products.
 * @layer service
 * @owner product
 * @override Later modules may add approval policy while retaining immutable evidence and Product/nSearch boundaries.
 */
module.exports = {
    /** Builds a non-persisted bilingual preview and readiness report. */
    preview: function (request, input) {
        if (!input || !input.product || !input.storeCode) throw new Error('Product and Store are required for publication preview');
        let staged = SERVICE.DefaultProductPublicationPolicyService.stageLocalized(request, input.product, input.localizations);
        let locales = [...new Set(staged.localization.readyLocales)];
        let projections = locales.map(locale => SERVICE.DefaultProductLocalizedProjectionBuilderService.build(request,
            Object.assign({}, input, { locale: locale })));
        return Object.freeze({ publication: staged, projections: Object.freeze(projections),
            previews: Object.freeze(projections.map(projection => Object.freeze({ locale: projection.locale,
                direction: /^(ar|fa|he|ur)(-|$)/i.test(projection.locale) ? 'rtl' : 'ltr', payload: projection.payload }))) });
    },

    /** Resolves one persisted publication within the exact business identity and lifecycle state. */
    retained: async function (request, selection, scope, statuses) {
        if (!selection?.code || !selection.sourceHash || selection.tenant !== request.tenant || !scope?.productCode ||
            !scope.storeCode || !scope.catalogVersion || selection.productCode !== scope.productCode ||
            selection.catalogVersion !== scope.catalogVersion || selection.storeCode !== scope.storeCode ||
            !Number.isSafeInteger(selection.revision) || selection.revision < 1 || !statuses.includes(selection.status)) {
            throw new Error('Compatible retained Product publication evidence is required');
        }
        const query = { tenant: request.tenant, code: selection.code, productCode: scope.productCode,
            catalogVersion: scope.catalogVersion, storeCode: scope.storeCode, revision: selection.revision,
            sourceHash: selection.sourceHash, status: selection.status };
        const response = await SERVICE.DefaultProductPublicationService.get({ tenant: request.tenant, authData: request.authData,
            query, searchOptions: { pageSize: 2, pageNumber: 1 } });
        const rows = response?.result;
        if (response?.error || response?.failed === true || response?.success === false || response?.acknowledged === false ||
            (response?.errors !== undefined && (!Array.isArray(response.errors) || response.errors.length)) ||
            (response?.code !== undefined && response.code !== 'SUC_FIND_00000') ||
            (response?.count !== undefined && response.count !== 1) || !Array.isArray(rows) || rows.length !== 1 || !Object.entries(query).every(([key, value]) => rows[0]?.[key] === value)) {
            throw new Error('Exact retained Product publication evidence is unavailable');
        }
        return rows[0];
    },

    /** Captures the exact projection business values independently of mutable database and index timestamps. */
    projectionProof: function (projections) {
        const graph = SERVICE.DefaultProductPublicationGraphService;
        return Object.fromEntries(projections.map(row => [row.code, graph.hash({ tenant: row.tenant, productCode: row.productCode,
            enterpriseCode: row.enterpriseCode, storeCode: row.storeCode, locale: row.locale, payload: row.payload,
            requestedLocale: row.requestedLocale, fallbackUsed: row.fallbackUsed, sourceHash: row.sourceHash })]));
    },

    /** Requires both original locale membership and independently retained projection values before an automatic transition. */
    assertProjections: function (record, projections) {
        const proof = record.localizationEvidence?.projectionProof;
        const codes = record.projectionCodes;
        const actual = this.projectionProof(projections);
        if (!proof || typeof proof !== 'object' || Array.isArray(proof) || !Array.isArray(codes) || !codes.length ||
            new Set(codes).size !== codes.length || codes.length !== Object.keys(actual).length || Object.keys(proof).length !== codes.length ||
            codes.some(code => !Object.hasOwn(actual, code) || !Object.hasOwn(proof, code) || proof[code] !== actual[code])) {
            throw new Error('Product projections do not match the retained publication evidence');
        }
    },

    /** Persists immutable staged publication evidence without changing the online index. */
    stage: async function (request, input) {
        let preview = this.preview(request, input);
        let revision = Number(input.publicationRevision ?? input.product.revision ?? 1);
        if (!Number.isSafeInteger(revision) || revision < 1) throw new Error('A positive Product publication revision is required');
        let now = request.now || new Date().toISOString();
        let model = { code: [input.product.code, input.product.catalogVersion, input.storeCode, revision].join('|'),
            tenant: request.tenant, productCode: input.product.code, catalogVersion: input.product.catalogVersion,
            storeCode: input.storeCode, revision: revision, status: 'STAGED', sourceHash: preview.publication.sourceHash,
            localizationEvidence: { ...preview.publication.localization, projectionProof: this.projectionProof(preview.projections) },
            projectionCodes: preview.projections.map(item => item.code),
            previousPublicationCode: input.previousPublication && input.previousPublication.code,
            stagedAt: now, correlationId: request.correlationId };
        await SERVICE.DefaultProductPublicationService.save({ tenant: request.tenant, authData: request.authData, model: model });
        return Object.freeze({ model: Object.freeze(model), preview: preview });
    },

    /** Synchronizes one staged publication to locale-specific online search projections. */
    publish: async function (request, input) {
        const scope = { productCode: input.product?.code, catalogVersion: input.product?.catalogVersion, storeCode: input.storeCode };
        const revision = Number(input.publicationRevision ?? input.product?.revision ?? 1);
        const previous = input.previousPublication && await this.retained(request, input.previousPublication, scope, ['PUBLISHED']);
        if (previous && previous.revision >= revision) throw new Error('The prior Product publication must precede this revision');
        const selection = input.staged || await this.stage(request, input);
        const staged = await this.retained(request, selection.model, scope, ['STAGED']);
        const preview = this.preview({ ...request, correlationId: staged.correlationId }, input);
        if (staged.revision !== revision || staged.sourceHash !== preview.publication.sourceHash ||
            (staged.previousPublicationCode || undefined) !== previous?.code) {
            throw new Error('The Product publication differs from the selected stage');
        }
        this.assertProjections(staged, preview.projections);
        let online = await SERVICE.DefaultProductSearchPublicationService.publish(request, input);
        let publishedAt = request.now || new Date().toISOString();
        if (previous) {
            await SERVICE.DefaultProductPublicationService.update({ tenant: request.tenant, authData: request.authData,
                query: { code: previous.code, tenant: request.tenant, status: 'PUBLISHED', revision: previous.revision }, model: { status: 'SUPERSEDED' } });
        }
        const update = { status: 'PUBLISHED', publishedAt, projectionCodes: online.projections.map(item => item.code),
            localizationEvidence: { ...staged.localizationEvidence, projectionProof: this.projectionProof(online.projections) } };
        await SERVICE.DefaultProductPublicationService.update({ tenant: request.tenant, authData: request.authData,
            query: { code: staged.code, tenant: request.tenant, status: 'STAGED', revision }, model: update });
        return Object.freeze({ publication: Object.freeze({ ...staged, ...update }), projections: online.projections });
    },

    /** Restores a prior evidenced projection set and records an auditable rollback publication. */
    rollback: async function (request, input) {
        const current = await this.retained(request, input?.currentPublication, input?.currentPublication, ['PUBLISHED']);
        const target = await this.retained(request, input.targetPublication, current, ['SUPERSEDED', 'ROLLED_BACK']);
        if (target.code === current.code || target.revision >= current.revision || !Number.isSafeInteger(current.revision + 1)) {
            throw new Error('The rollback target must be an earlier Product publication');
        }
        const snapshots = SERVICE.DefaultProductSearchPublicationService.prepareRestore(request,
            { productCode: target.productCode, storeCode: target.storeCode, projections: input.targetProjections });
        this.assertProjections(target, snapshots);
        await SERVICE.DefaultProductSearchPublicationService.withdraw(request,
            { productCode: current.productCode, storeCode: current.storeCode });
        let projections = await SERVICE.DefaultProductSearchPublicationService.restore(request,
            { productCode: target.productCode, storeCode: target.storeCode, projections: snapshots });
        await SERVICE.DefaultProductPublicationService.update({ tenant: request.tenant, authData: request.authData,
            query: { code: current.code, tenant: request.tenant, revision: current.revision, status: current.status }, model: { status: 'ROLLED_BACK' } });
        let revision = Number(current.revision) + 1;
        let now = request.now || new Date().toISOString();
        let source = { tenant: request.tenant, productCode: target.productCode, storeCode: target.storeCode,
            rollbackOf: current.code, restoredFrom: target.code, targetSourceHash: target.sourceHash, revision: revision };
        let model = { code: [target.productCode, target.catalogVersion, target.storeCode, revision, 'rollback'].join('|'),
            tenant: request.tenant, productCode: target.productCode, catalogVersion: target.catalogVersion,
            storeCode: target.storeCode, revision: revision, status: 'PUBLISHED',
            sourceHash: crypto.createHash('sha256').update(JSON.stringify(source)).digest('hex'),
            localizationEvidence: { ...target.localizationEvidence, projectionProof: this.projectionProof(projections) }, projectionCodes: projections.map(item => item.code),
            previousPublicationCode: target.code, rollbackOf: current.code, stagedAt: now, publishedAt: now,
            correlationId: request.correlationId };
        await SERVICE.DefaultProductPublicationService.save({ tenant: request.tenant, authData: request.authData, model: model });
        return Object.freeze({ publication: Object.freeze(model), projections: Object.freeze(projections) });
    }
};
