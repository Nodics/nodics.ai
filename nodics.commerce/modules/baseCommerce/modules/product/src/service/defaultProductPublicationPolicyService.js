/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
const crypto = require('node:crypto');
/**
 * @module product/src/service/defaultProductPublicationPolicyService
 * @description Produces staged immutable Product publication evidence.
 * @layer service
 * @owner product
 * @override A later active module can extend DefaultProductPublicationPolicyService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Create a staged publication snapshot for a Product in the same tenant.
     * @param {Object} request Caller context with tenant, correlationId.
     * @param {Object} product Candidate Product revision.
     * @returns {Object} Frozen stage evidence including the source hash.
     * @throws {Error} Tenant-scoped product is required or Only active products can be staged.
     */
    stage: function (request, product) {
        if (!request || !product || request.tenant !== product.tenant)
            throw new Error('Tenant-scoped product is required');
        if (product.status !== 'ACTIVE') throw new Error('Only active products can be staged');
        const source = {
            tenant: request.tenant,
            productCode: product.code,
            catalogVersion: product.catalogVersion,
            revision: product.revision,
        };
        return Object.freeze(
            Object.assign(source, {
                status: 'STAGED',
                sourceHash: crypto.createHash('sha256').update(JSON.stringify(source)).digest('hex'),
                correlationId: request.correlationId,
            })
        );
    },
    /**
     * Stages Product publication only after every configured mandatory locale is READY.
     * @param {Object} request Commerce request with the caller’s scope.
     * @param {*} product Candidate Product revision.
     * @param {*} localizations Candidate locale rows.
     * @returns {Object}
     */
    stageLocalized: function (request, product, localizations) {
        const policy = SERVICE.DefaultProductLocalizationPolicyService;
        let evidence = policy.completeness(request, policy.productRows(request, product, localizations), 'product');
        let staged = this.stage(request, product);
        let source = Object.assign({}, staged, { localization: evidence });
        return Object.freeze(
            Object.assign(source, {
                sourceHash: crypto.createHash('sha256').update(JSON.stringify(source)).digest('hex'),
            })
        );
    },
};
