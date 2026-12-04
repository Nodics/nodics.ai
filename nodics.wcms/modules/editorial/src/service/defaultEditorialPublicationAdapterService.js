/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/service/DefaultEditorialPublicationAdapterService
 * @description Implements Editorial dependency resolution and validation for nPublish.
 * @layer service
 * @owner editorial
 * @override A later active module can extend DefaultEditorialPublicationAdapterService through the service loader using the same artifact name.
 */
const { isCompleteGeneratedFind } = require('../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const publicationDefaults = require('../../config/properties').editorial.publication;

module.exports = {
    /** Resolves the bounded immutable Editorial dependency set. */
    resolveDependencies: async function (publication, article, request) {
        const { maximumDependencies = publicationDefaults.maximumDependencies } = CONFIG.get('editorial', request.tenant)?.publication || {};
        const max = typeof maximumDependencies === 'string' && maximumDependencies.trim() ? Number(maximumDependencies) : maximumDependencies;
        if (!Number.isSafeInteger(max) || max < 1) throw new CLASSES.NodicsError('ERR_EDT_00001', 'Invalid Editorial dependency limit');
        const result = [{ schema: 'editorialArticle', code: article.code, version: String(article.revision) }];
        const response = await SERVICE.DefaultEditorialArticleLocalizationService.get({ tenant: request.tenant,
            authData: request.authData, query: { articleCode: article.code, revision: article.revision, status: 'READY' },
            searchOptions: { pageNumber: 1, pageSize: max } });
        if (!isCompleteGeneratedFind(response, max - 1)) {
            throw new CLASSES.NodicsError('ERR_EDT_00008', 'Editorial publication localizations could not be verified');
        }
        const locales = response.result;
        const seen = new Set();
        for (const item of locales) {
            if (typeof item?.code !== 'string' || !item.code.trim() || seen.has(item.code) || item.articleCode !== article.code ||
                item.revision !== article.revision || item.status !== 'READY' ||
                (item.tenant !== undefined && item.tenant !== request.tenant)) {
                throw new CLASSES.NodicsError('ERR_EDT_00008', 'Editorial publication localization does not match the selected revision');
            }
            seen.add(item.code);
        }
        locales.forEach(item => result.push({ schema: 'editorialArticleLocalization', code: item.code, version: String(item.revision) }));
        (article.authorCodes || []).forEach(code => result.push({ schema: 'editorialAuthor', code: code, version: 'current' }));
        (article.taxonomyTermCodes || []).forEach(code => result.push({ schema: 'editorialTaxonomyTerm', code: code, version: 'current' }));
        if (article.seriesCode) result.push({ schema: 'editorialSeries', code: article.seriesCode, version: 'current' });
        if (article.featuredMediaCode) result.push({ schema: 'media', code: article.featuredMediaCode, version: 'current' });
        if (result.length > max) throw new CLASSES.NodicsError('ERR_EDT_00001', 'Editorial publication dependency boundary exceeded');
        return result;
    },
    /** Validates approval, revision identity, localization and route-safe slug before activation. */
    validate: async function (publication, article, request, dependencies) {
        const featuredMedia = await SERVICE.DefaultEditorialFeaturedMediaService.evaluate(request, article);
        let valid = article.status === 'APPROVED' && Number(article.revision) === Number(publication.sourceVersion) && Boolean(article.slug) && Array.isArray(dependencies) && dependencies.length > 1 && featuredMedia.ready;
        return { valid, articleRevision: article.revision, dependencyCount: dependencies.length, featuredMedia };
    },
    /** Emits post-activation projection hooks only after nPublish activation succeeds. */
    afterActivate: async function (publication, activation, request) {
        if (SERVICE.DefaultEditorialSearchProjectionService) await SERVICE.DefaultEditorialSearchProjectionService.projectActivation(publication, activation, request);
        if (SERVICE.DefaultEditorialSyndicationService) await SERVICE.DefaultEditorialSyndicationService.invalidate(publication, request);
        return true;
    },
    /** Invalidates derived projections after rollback. */
    afterRollback: function (publication, activation, request) { return this.afterActivate(publication, activation, request); },
    /** Invalidates derived projections after withdrawal. */ afterWithdraw: function (publication, activation, request) { return this.afterActivate(publication, activation, request); }
};
