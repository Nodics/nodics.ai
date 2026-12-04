/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module discoveryPublication/service/defaultDiscoveryPublicationPlannerService
 * @description Creates generic Discovery publication plans from index configuration and publication policy.
 * @layer service
 * @owner discoveryPublication
 * @override A later active module can extend DefaultDiscoveryPublicationPlannerService through the service loader using the same artifact name.
 */
const ownerDefaults = require('../../config/properties').discovery.publication;

module.exports = {
    /** Builds a generic publication plan. @param {Object} request Publication request. @returns {Object} Plan. */
    plan: function (request) {
        const defaults = { ...ownerDefaults, ...CONFIG.get('discovery', request.tenant)?.publication };
        const policy = request.publicationPolicy || {};
        const configured = policy.batchSize === undefined ? defaults.defaultBatchSize : policy.batchSize;
        const batchSize = typeof configured === 'string' && configured.trim() ? Number(configured) : configured;
        const aliasSwitch = policy.aliasSwitch === undefined ? defaults.aliasSwitchEnabled : policy.aliasSwitch;
        const rollbackEnabled = policy.rollbackEnabled === undefined ? defaults.rollbackEnabled : policy.rollbackEnabled;
        if (!Number.isSafeInteger(batchSize) || batchSize < 1 || typeof aliasSwitch !== 'boolean' || typeof rollbackEnabled !== 'boolean')
            throw new Error('Invalid Discovery publication plan policy');
        return {
            tenant: request.tenant,
            ownerType: request.ownerType,
            indexConfigurationCode: request.indexConfiguration && request.indexConfiguration.code,
            indexName: request.indexConfiguration && request.indexConfiguration.indexName,
            batchSize, aliasSwitch, rollbackEnabled
        };
    }
};
