/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module agoraCatalog/service/defaultApparelProductSearchEnrichmentService
 * @description Contributes Apparel records to Product search publication.
 * @layer service
 * @owner agoraCatalog
 * @override A later active module can extend DefaultApparelProductSearchEnrichmentService through the service loader using the same artifact name.
 */
module.exports = {
    /** Initializes the Apparel product search enrichment provider. */
    init: function () { return Promise.resolve(true); },
    /** Completes Apparel product search enrichment provider startup. */
    postInit: function () { return Promise.resolve(true); },

    /** Reads accelerator-owned records through Product's tenant-scoped publication reader. */
    read: function (request, options) {
        return SERVICE.DefaultProductSearchEnrichmentService.readDomainRecords(request, options);
    },

    /** Captures only customer-visible Style sizes and colours from the active, scoped owner records. Incomplete or duplicate relationships cannot enter the signed Product root. */
    catalogueDisplay: async function (request, input) {
        const enterpriseCode = input.product?.enterpriseCode;
        if (typeof enterpriseCode !== 'string' || !enterpriseCode ||
            [request.enterpriseCode, request.entCode, request.authData?.enterpriseCode, request.authData?.entCode]
                .some(code => code !== undefined && code !== enterpriseCode))
            throw new Error('Apparel display requires the original Product Enterprise');
        const { apparel } = await this.enrich(request, input, enterpriseCode);
        if (!apparel) return undefined;
        const variants = new Set(input.variants.map(item => item.code));
        const byVariant = new Map(), byOption = new Set();
        const identifier = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value);
        for (const row of apparel.options) {
            if (!variants.has(row.variantCode) || byVariant.has(row.variantCode) ||
                ![row.variantCode, row.colourCode, row.sizeCode].every(identifier))
                throw new Error('Apparel display requires an exact active Product variant');
            const pair = JSON.stringify([row.colourCode, row.sizeCode]);
            if (byOption.has(pair)) throw new Error('Apparel colour and size must select one variant');
            byOption.add(pair);
            byVariant.set(row.variantCode, { variantCode: row.variantCode, colourCode: row.colourCode, sizeCode: row.sizeCode });
        }
        if (byVariant.size !== variants.size) throw new Error('Apparel display does not cover the published variants');
        return { options: [...byVariant.keys()].sort().map(code => byVariant.get(code)) };
    },

    /** Projects Apparel-specific attributes into the product search document. */
    enrich: async function (request, input, enterpriseCode) {
        const scope = enterpriseCode === undefined ? {} : { enterpriseCode };
        let styles = await this.read(request, {
            moduleName: 'agoraCatalog',
            schemaName: 'apparelStyle', unique: true,
            serviceName: 'DefaultApparelStyleService',
            query: { ...scope, productCode: input.product.code, status: 'ACTIVE' }
        });
        if (!styles[0]) return {};
        let profiles = await this.read(request, {
            moduleName: 'agoraCatalog',
            schemaName: 'apparelVariantProfile',
            serviceName: 'DefaultApparelVariantProfileService',
            query: { ...scope, productCode: input.product.code, status: 'ACTIVE' }
        });
        return SERVICE.DefaultApparelProductProjectionService.project(styles[0], profiles);
    }
};
