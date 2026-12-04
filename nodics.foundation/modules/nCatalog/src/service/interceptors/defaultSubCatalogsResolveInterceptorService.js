/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module nodics.foundation/modules/nCatalog/src/service/interceptors/defaultSubCatalogsResolveInterceptorService
 * @description Implements nCatalog default sub catalogs resolve interceptor service business behavior and extension logic.
 * @layer service
 * @owner catalog
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /**
     * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * This function is used to finalize entity loader process. If there is any functionalities, required to be executed after entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /** Resolves the catalog's governed active children after a confirmed parent read. */
    loadSubCatalogs: async function (request, response) {
        try {
            const parents = UTILS.confirmedGeneratedFindRows(response?.success);
            return await this.fatchSubCatalog(request, parents);
        } catch (error) {
            throw new CLASSES.NodicsError(error, 'while loading sub catalogs');
        }
    },

    /** Retains the original extension method and signature, updating parents only after all child reads succeed. */
    fatchSubCatalog: async function (request, models = [], counter = 0) {
        const selected = [];
        const projection = request.options?.projection;
        const options = { ...request.options, recursive: false, skipItemCache: true };
        // Include the owner fields used to verify each row even when the upstream presentation selected fewer.
        if (Array.isArray(projection)) options.projection = [...new Set([...projection, 'code', 'active', 'superCatalog'])];
        const read = (query, pageSize, maximum) => UTILS.readPartitionedGeneratedRows(SERVICE.DefaultCatalogService, {
            tenant: request.tenant, authData: request.authData, options, query,
        }, pageSize, maximum);
        for (const model of models.slice(counter)) {
            if (!model || (model.tenant !== undefined && model.tenant !== request.tenant))
                throw new Error('Catalog parent does not belong to the routed tenant');
            let children = [];
            if (model.subCatalogs !== undefined) {
                if (!Array.isArray(model.subCatalogs)) throw new Error('Catalog child references must be an array');
                const codes = model.subCatalogs.map(value => typeof value === 'string' ? value : value?.code);
                if (codes.some(code => typeof code !== 'string' || !code.trim()) || new Set(codes).size !== codes.length)
                    throw new Error('Catalog child references require distinct codes');
                for (const code of codes) children.push(...await read({ code, active: true }, 2, 1));
            } else if (request.schemaModel?.rawSchema?.definition?.superCatalog) {
                // A project may explicitly define inverse references in its own extended schema.
                if (typeof model.code !== 'string' || !model.code.trim()) throw new Error('Catalog code is required');
                children = await read({ superCatalog: model.code, active: true }, CONFIG.get('defaultPageSize', request.tenant));
            } else continue;
            selected.push([model, Array.isArray(projection) ? children.map(child => _.pick(child, projection)) : children]);
        }
        for (const [model, children] of selected) model.subCatalogs = children;
        return true;
    }
};
