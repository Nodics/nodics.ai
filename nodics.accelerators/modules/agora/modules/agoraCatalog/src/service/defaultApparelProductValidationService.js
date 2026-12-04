/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module agoraCatalog/service/defaultApparelProductValidationService
 * @description Validates reusable Apparel style and variant invariants.
 * @layer service
 * @owner agoraCatalog
 * @override A later active module can extend DefaultApparelProductValidationService through the service loader using the same artifact name.
 */
const ownerDefaults = require('../../config/properties').agoraCatalog;
const ownerSchemas = require('../schemas/schemas').agoraCatalog;

module.exports = {
    /**
     * Executes `init` as a loader-visible operation owned by this module.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    init: function () { return Promise.resolve(true); },
    /**
     * Executes `postInit` as a loader-visible operation owned by this module.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    postInit: function () { return Promise.resolve(true); },
    /**
     * Executes `policy` as a loader-visible operation owned by this module.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    policy: function (tenant) {
        const settings = global.CONFIG?.get('agoraCatalog', tenant);
        const definition = global.NODICS?.getModule?.('agoraCatalog')?.rawSchema?.apparelSizeSystem || ownerSchemas.apparelSizeSystem;
        return { ...ownerDefaults, sizeSystems: definition.definition?.systemType?.enum, ...settings };
    },
    /**
     * Executes `validateStyle` as a loader-visible operation owned by this module.
     * @param {*} style Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    validateStyle: function (style, sizeSystem, tenant) {
        const policy = this.policy(tenant);
        let errors = [];
        if (!style || !style.productCode) errors.push('APPAREL_PRODUCT_REQUIRED');
        const systemCode = style?.sizeSystemCode;
        const systemType = sizeSystem ? sizeSystem.systemType : systemCode;
        if (!systemCode || !Array.isArray(policy.sizeSystems) || !policy.sizeSystems.includes(systemType) ||
            sizeSystem && (sizeSystem.code !== systemCode || sizeSystem.status !== 'ACTIVE' ||
                tenant !== undefined && sizeSystem.tenant !== tenant || style.tenant !== undefined && sizeSystem.tenant !== style.tenant))
            errors.push('APPAREL_SIZE_SYSTEM_INVALID');
        const composition = style?.materialComposition;
        if (composition !== undefined && (!Array.isArray(composition) || composition.length)) {
            const numeric = value => typeof value === 'string' && value.trim() ? Number(value) : value;
            const target = numeric(policy.compositionTotal);
            const values = Array.isArray(composition) ? composition.map(item => numeric(item?.percentage)) : [];
            if (!Array.isArray(composition) || !Number.isFinite(target) || target <= 0 ||
                values.some(value => !Number.isFinite(value) || value < 0 || value > target) ||
                Math.abs(values.reduce((sum, value) => sum + value, 0) - target) > 0.001)
                errors.push('APPAREL_COMPOSITION_TOTAL_INVALID');
        }
        return { valid: errors.length === 0, errors: errors };
    },
    /**
     * Executes `validateVariant` as a loader-visible operation owned by this module.
     * @param {*} variant Value defined by the owning module contract.
     * @param {*} style Value defined by the owning module contract.
     * @param {*} sizeSystem Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    validateVariant: function (variant, style, sizeSystem) {
        let errors = [];
        if (!variant || !variant.variantCode || !variant.colourCode || !variant.sizeCode) errors.push('APPAREL_VARIANT_DIMENSIONS_REQUIRED');
        if (variant && style && variant.productCode !== style.productCode) errors.push('APPAREL_PRODUCT_MISMATCH');
        if (variant && style && variant.sizeSystemCode !== style.sizeSystemCode) errors.push('APPAREL_SIZE_SYSTEM_MISMATCH');
        if (variant && sizeSystem && (!Array.isArray(sizeSystem.sizeCodes) || !sizeSystem.sizeCodes.includes(variant.sizeCode)))
            errors.push('APPAREL_SIZE_NOT_ALLOWED');
        return { valid: errors.length === 0, errors: errors };
    }
};
