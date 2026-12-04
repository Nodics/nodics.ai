/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/utils/cmsRuntimeSettings
 * @description Resolves CMS technical policy fields against the implementing owner's defaults.
 * @owner cms
 * @layer module
 * @override This helper is imported by its owner. Customize the calling capability through its supported extension point.
 */
const defaults = require('../../config/properties').cms;
const ownerSchemas = require('../schemas/schemas').cms;

module.exports = {
    defaults,
    /** Returns schema-supported values in the order selected by an optional deployment override. */
    schemaSelection: function (schemaName, field, selection) {
        const schemas = global.NODICS?.getModule?.('cms')?.rawSchema ?? ownerSchemas;
        const allowed = schemas[schemaName]?.definition?.[field]?.enum;
        if (!Array.isArray(allowed)) return [];
        if (selection === undefined) return allowed.slice();
        return Array.isArray(selection) ? selection.filter(value => allowed.includes(value)) : [];
    },
    // Designer reference and historical reads require one complete, tenant-bound result set.
    designerReferenceRowLimit: 100,
    /** Fails with the established CMS validation category before a malformed value reaches a bounded query or write. */
    integer: function (policy, base, field) {
        const raw = policy?.[field] === undefined ? base[field] : policy[field];
        const value = typeof raw === 'string' && raw.trim() ? Number(raw) : raw;
        if (!Number.isSafeInteger(value) || value < 1) {
            const message = 'Invalid CMS limit ' + field;
            const error = global.CLASSES?.NodicsError ? new CLASSES.NodicsError('ERR_CMS_00109', message) : new Error(message);
            error.code ||= 'ERR_CMS_00109';
            throw error;
        }
        return value;
    },
    /** Keeps empty or malformed transport/service selectors from redirecting a CMS operation. */
    text: function (policy, base, field) {
        const value = policy?.[field] === undefined ? base[field] : policy[field];
        if (typeof value !== 'string' || !value.trim()) {
            const message = 'Invalid CMS setting ' + field;
            const error = global.CLASSES?.NodicsError ? new CLASSES.NodicsError('ERR_CMS_00109', message) : new Error(message);
            error.code ||= 'ERR_CMS_00109';
            throw error;
        }
        return value;
    }
};
