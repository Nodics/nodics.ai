/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module discoveryMapping/service/defaultDiscoveryFieldPolicyService
 * @description Applies generic field allow/deny policy to Discovery documents.
 * @layer service
 * @owner discoveryMapping
 * @override A later active module can extend DefaultDiscoveryFieldPolicyService through the service loader using the same artifact name.
 */
module.exports = {
    /** Returns true when a field is allowed by display policy and not sensitive. @param {Object} mapping Mapping record. @param {string} field Field path. @returns {boolean} Allow decision. */
    allowsDisplayField: function (mapping, field) {
        if (mapping != null && (typeof mapping !== 'object' || Array.isArray(mapping))) return false;
        const sensitive = mapping?.sensitiveFields ?? [];
        const display = mapping?.displayFields ?? [];
        for (const fields of [sensitive, display]) {
            if (!Array.isArray(fields)) return false;
            for (const name of fields) {
                if (typeof name !== 'string' || !name.trim()) return false;
            }
        }
        return !sensitive.includes(field) && (display.length === 0 || display.includes(field));
    },

    /** Filters a flat document by display and sensitive-field policy. @param {Object} mapping Mapping record. @param {Object} document Candidate document. @returns {Object} Filtered document. */
    filterDisplayDocument: function (mapping, document) {
        let result = {};
        Object.keys(document || {}).forEach(key => {
            if (this.allowsDisplayField(mapping, key)) result[key] = document[key];
        });
        return result;
    }
};
