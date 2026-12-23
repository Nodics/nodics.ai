/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';

const ownerDefaults = require('../../config/properties').copilot.capability;

/** @module copilotCapability/src/service/defaultCopilotCapabilityService @description Filters and invokes Nodics-owned tools, and renders bounded exports without direct database access. @layer service @owner copilotCapability @override Domain adapters may contribute capability descriptors and handlers. */
module.exports = {
    /** Resolves the effective policy service when this call is using a normalized channel/security context. */
    policyService: function (options) {
        return (options && options.policyService) || (typeof SERVICE !== 'undefined' && SERVICE.DefaultCopilotPolicyService) || null;
    },
    /** Require a classified capability and the channel policy for discovery and dispatch. */
    policyDecision: function (tool, context, options) {
        const policy = this.policyService(options);
        if (typeof policy?.decideCapabilityAccess !== 'function') throw new Error('COPILOT_CAPABILITY_POLICY_REQUIRED');
        return policy.decideCapabilityAccess(tool, context);
    },
    /** Neutralizes values that spreadsheet applications could execute as formulas. */
    exportValue: function (value) {
        const text = String(value == null ? '' : value);
        return /^[=+\-@\t\r]/u.test(text) ? "'" + text : text;
    },
    /** Returns tools visible to an actor. @param {Object[]} tools Registered tools. @param {Object} context Actor context. @returns {Object[]} Allowed tools. */
    listAllowed: function (tools, context, options) {
        return (tools || []).filter(tool => {
            const decision = this.policyDecision(tool, context || {}, options || {});
            return decision?.allowed === true;
        }).map(tool => Object.assign({}, tool, { handler: undefined }));
    },
    /** Invokes a permissioned tool. @param {Object} tool Tool descriptor. @param {Object} input Tool input. @param {Object} context Actor context. @returns {Promise<*>} Handler result. */
    invoke: async function (tool, input, context, options) {
        if (!tool || typeof tool.handler !== 'function') throw new Error('COPILOT_CAPABILITY_UNAVAILABLE');
        const decision = this.policyDecision(tool, context || {}, options || {});
        if (decision?.allowed !== true) throw new Error('COPILOT_CAPABILITY_FORBIDDEN');
        if (tool.mutates === true || decision.context?.mutating === true) throw new Error('COPILOT_MUTATION_REQUIRES_GOVERNED_EXECUTION');
        return tool.handler(input, context);
    },
    /** Renders rows as CSV or text; XLSX is delegated to nExport. @param {Object[]} rows Result rows. @param {string} format Format. @param {Object} options Limits. @returns {Object} Export payload. */
    renderExport: function (rows, format, options) {
        const limit = Number(options?.maximumRows ?? ownerDefaults.maximumRows);
        if (!Number.isSafeInteger(limit) || limit < 1) throw new Error('COPILOT_EXPORT_LIMIT_EXCEEDED');
        if (!Array.isArray(rows) || rows.length > limit) throw new Error('COPILOT_EXPORT_LIMIT_EXCEEDED');
        const supported = ownerDefaults.allowedExportFormats;
        const allowed = options?.allowedExportFormats === undefined ? supported : options.allowedExportFormats;
        if (!Array.isArray(allowed) || !allowed.includes(format) || allowed.some(value => !supported.includes(value)))
            throw new Error('COPILOT_EXPORT_FORMAT_UNSUPPORTED');
        if (format === 'xlsx') return { format: 'xlsx', delegate: 'nExport/excelExport', rows: rows };
        const headers = rows.length ? Object.keys(rows[0]) : [];
        if (format === 'text') return { format: 'text', content: rows.map(row => headers.map(key => this.exportValue(row[key])).join('\t')).join('\n') };
        if (format !== 'csv') throw new Error('COPILOT_EXPORT_FORMAT_UNSUPPORTED');
        const quote = value => '"' + this.exportValue(value).replace(/"/g, '""') + '"';
        return { format: 'csv', content: [headers.map(quote).join(',')].concat(rows.map(row => headers.map(key => quote(row[key])).join(','))).join('\n') };
    },
    /** Produces a browser-safe export artifact while delegating XLSX rendering to nExport. */
    renderExportArtifact: async function (rows, format, options) {
        const rendered = this.renderExport(rows, format, options || {}), stamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
        if (format === 'xlsx') {
            if (!SERVICE.DefaultExcelExportRenderService || typeof SERVICE.DefaultExcelExportRenderService.render !== 'function') throw new Error('COPILOT_XLSX_EXPORT_NOT_COMPOSED');
            const buffer = await SERVICE.DefaultExcelExportRenderService.render(rows, { maximumRows: options?.maximumRows ?? ownerDefaults.maximumRows, sheetName: options?.sheetName || 'Nodics modules' });
            return { format: 'xlsx', fileName: 'nodics-modules-' + stamp + '.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', encoding: 'base64', content: buffer.toString('base64') };
        }
        return { format: format, fileName: 'nodics-modules-' + stamp + (format === 'csv' ? '.csv' : '.txt'),
            mimeType: format === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8', encoding: 'utf8', content: rendered.content };
    }
};
