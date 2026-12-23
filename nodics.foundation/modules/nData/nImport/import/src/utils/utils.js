/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nData/nImport/import/src/utils/utils
 * @description Resolves the tenant for nImport from trusted request context or an explicitly permitted internal bootstrap lookup.
 * @layer module
 * @owner import
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const importDefaults = require('../../config/properties').data;
const sizeOf = require('object-sizeof');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { resolveRuntimeDirectory, resolveServerDirectory } = require('../../../../../nConfig/src/utils/utils');
const bootstrapDefaults = require('../../../../../nConfig/config/properties');
module.exports = {
    /**
     * Resolves the import owner's physical directory from deployment configuration.
     * Internal children stay beneath it even for a separately mounted import volume.
     * @param {...string} children Owner-selected subdirectories.
     * @returns {string} Absolute path without allocating a run.
     */
    importWorkspacePath: function (...children) {
        const directory = global.CONFIG?.get?.('data')?.import?.directory;
        const root = resolveRuntimeDirectory(directory === undefined ? importDefaults.import.directory : directory);
        return children.reduce((parent, child) => resolveServerDirectory(parent, child), root);
    },
    /** Selects a private output namespace for a single initializer invocation, including validation and same-tenant overlaps. */
    createImportOutputRoot: function (dataType) {
        if (!['init', 'core', 'sample', 'local'].includes(dataType)) throw new Error('Unknown initializer output type');
        return module.exports.importWorkspacePath(dataType, randomUUID());
    },
    /** Resolves only the original initializer output; the processor never rediscovers a shared location. */
    finalizedImportInput: function (output, dataType) {
        if (!output?.rootPath) throw new Error('Import initializer did not return its output workspace');
        return { rootPath: output.rootPath, dataType, postFix: 'data',
            dataPath: output.dataPath || path.join(output.rootPath, 'data'),
            successPath: output.successPath || path.join(output.rootPath, 'success'),
            errorPath: output.errorPath || path.join(output.rootPath, 'error') };
    },
    /** Pin each work phase to its routed tenant and retained run; only detached startup may use the bootstrap tenant. */
    importWorkTenant: function (request) {
        return module.exports.resolveImportTenant(request,
            () => global.CONFIG?.get?.('defaultTenant') ?? bootstrapDefaults.defaultTenant, request?.importRun?.tenant);
    },

    /** Exactly the release request held by Profile directory admission may use its recorded target tenant. */
    importReleaseWorkTenant: function (request) {
        const tenant = global.SERVICE?.DefaultDataReleaseService?.tenantAccessTarget?.(request);
        return tenant === undefined ? module.exports.importWorkTenant(request) :
            module.exports.resolveImportTenant({ tenant }, undefined, request.importRun?.tenant);
    },

    /**
     * Applies caller groups to this import's private header instance. Only an
     * internal run without a caller or HTTP request inherits the authored groups.
     * @param {Object} request Import request and authenticated caller context.
     * @param {Object} options Cloned options for the current header.
     */
    applyImportCallerGroups: function (request, options) {
        if (request.authData || request.httpRequest) {
            const groups = request.authData?.userGroups;
            options.userGroups = Array.isArray(groups) ? [...groups] : [];
        }
    },


    /** Streams a parsed source through acknowledged, ordered and bounded owner batches. */
    importParsedRows: async function (request, fileIndex, rows) {
        const raw = CONFIG.get('data', request.tenant)?.readBufferSize;
        const selected = raw === undefined ? importDefaults.readBufferSize : raw;
        const limit = typeof selected === 'string' && selected.trim() ? Number(selected) : selected;
        if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('Invalid data.readBufferSize');
        let batch = [], bytes = 0, version = 0;
        async function flush() {
            request.models = batch;
            SERVICE.DefaultImportDiagnosticsService?.increment(request, 'recordsRead', batch.length);
            request.outputPath.version = fileIndex + '_' + version++;
            await SERVICE.DefaultPipelineService.start(request.header.options.dataHandler, request, {});
            batch = []; bytes = 0;
        }
        for await (const row of rows) {
            const size = sizeOf(row);
            if (batch.length && bytes + size > limit) await flush();
            batch.push(row);
            bytes += size;
        }
        if (batch.length) await flush();
    },

    /**
     * Returns the routed tenant and checks its authenticated and retained coordinates.
     * Only internal callers can supply a fallback for an entirely absent tenant.
     * @param {Object} request Routed or internal nImport request.
     * @param {Function} [bootstrapTenant] Existing internal tenant source.
     * @param {string} [expectedTenant] Optional retained or explicitly filtered tenant.
     * @returns {string} The verified tenant code.
     */
    resolveImportTenant: function (request, bootstrapTenant, expectedTenant) {
        let tenant = request?.tenant;
        if (tenant === undefined && !request?.httpRequest && !request?.authData && bootstrapTenant) {
            tenant = bootstrapTenant();
        }
        if (typeof tenant !== 'string' || !tenant.trim() || tenant !== tenant.trim() ||
            (request?.authData?.tenant !== undefined && request.authData.tenant !== tenant) ||
            (expectedTenant !== undefined && expectedTenant !== tenant)) {
            const message = 'Import operation requires a matching tenant context';
            if (typeof CLASSES !== 'undefined' && CLASSES.DataImportError) {
                throw new CLASSES.DataImportError('ERR_AUTH_00002', message);
            }
            throw Object.assign(new Error(message), { code: 'ERR_AUTH_00002' });
        }
        return tenant;
    }
};
