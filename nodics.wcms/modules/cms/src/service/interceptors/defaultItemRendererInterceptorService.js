/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/service/interceptors/DefaultItemRendererInterceptorService
 * @description CMS post-load interceptor service that enriches pages and components with renderer names and contract versions from authoritative type-code mappings.
 * @layer interceptor
 * @owner cms
 * @override Project modules may replace this interceptor to resolve renderers from a different mapping source or rendering policy.
 * @property {Object} SERVICE.DefaultCmsTypeCode2RendererService Loads renderer mappings for CMS type codes.
 */
const { isCompleteGeneratedFind } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

module.exports = {
    /**
     * Initializes CMS renderer enrichment handlers during service registration.
     *
     * @param {Object} options Module loader options supplied during startup.
     * @returns {Promise<boolean>} Resolves when handler initialization is complete.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Finalizes CMS renderer enrichment startup after module artifacts are registered.
     *
     * @param {Object} options Module loader options supplied during startup.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Enriches loaded CMS models with renderer information.
     *
     * @param {Object} request Nodics request context.
     * @param {Object} response Schema post-get response containing result models.
     * @returns {Promise<boolean>} Resolves after all models have renderer metadata where mappings exist.
     * @throws Wraps renderer lookup errors in a Nodics error.
     */
    loadItemRenderer: function (request, response) {
        return new Promise((resolve, reject) => {
            this.fatchItemRenderer(request, response.success.result).then(success => {
                resolve(success);
            }).catch(error => {
                reject(new CLASSES.NodicsError(error, 'while loading component renderer'));
            });
        });
    },

    /**
     * Recursively resolves renderer values for CMS models that do not already carry one.
     *
     * @param {Object} request Nodics request context.
     * @param {Array<Object>} models CMS page or component models to enrich.
     * @param {number} [counter=0] Current recursive index.
     * @returns {Promise<boolean>} Resolves after renderer lookup completes for all models.
     * @sideEffects Mutates `model.renderer` and `model.rendererContractVersion` when a type-code mapping is found.
     */
    fatchItemRenderer: async function (request, models, counter = 0) {
        const tenant = request.tenant;
        for (const model of (models || []).slice(counter)) {
            const typeCode = UTILS.isObject(model.typeCode) ? model.typeCode.code : model.typeCode;
            if (!typeCode) continue;
            const response = await SERVICE.DefaultCmsTypeCode2RendererService.get({
                tenant,
                authData: request.authData,
                options: request.options,
                searchOptions: { pageNumber: 1, pageSize: 2 },
                query: { code: typeCode }
            });
            if (!isCompleteGeneratedFind(response, 1) || request.tenant !== tenant ||
                response.result.some(row => row.code !== typeCode || (row.tenant !== undefined && row.tenant !== tenant))) {
                throw new Error('CMS renderer mapping could not be verified');
            }
            const [mapping] = response.result;
            if (!mapping) continue;
            model.renderer = model.renderer || mapping.renderer;
            model.rendererContractVersion = mapping.contractVersion || 1;
            model.rendererChannels = mapping.channels || ['web'];
            model.rendererDeprecated = mapping.deprecated === true;
            if (mapping.replacementRenderer) model.rendererReplacement = mapping.replacementRenderer;
        }
        return true;
    }
};
