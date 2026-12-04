/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const crypto = require('crypto');
const { resolveImportTenant } = require('../../utils/utils');

/**
 * @module import/service/history/DefaultImportRunHistoryService
 * @description Persists and queries import run summaries through the generated
 * importRun model service without making import execution dependent on history
 * storage availability.
 * @layer service
 * @owner import
 * @override Project modules may override this service to redact sensitive
 * failures, change retention rules, publish audit events, or store import run
 * history in a dedicated observability platform without changing Nodics foundation.
 */
const ownerDefaults = require('../../../config/properties');
const database = require('../../../../../../nDatabase/database/src/utils/utils');

module.exports = {
    /**
     * Initializes the import run history service.
     *
     * @param {Object} options Startup options.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return Promise.resolve(true);
    },

    /**
     * Finalizes the import run history service after startup.
     *
     * @param {Object} options Startup options.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return Promise.resolve(true);
    },

    /**
     * Records an import run and never rejects the caller.
     *
     * @param {Object} request Import request context.
     * @param {Object} request.importRun Finalized import run summary.
     * @returns {Promise<Object>} Persistence result or skipped status.
     */
    recordRun: async function (request) {
        if (this.isMigrationRecord(request?.importRun)) return { skipped: true, reason: 'RESERVED_MIGRATION_HISTORY' };
        const entry = this.prepareImportRunRecord(request || {});
        if (!entry) return { skipped: true, reason: 'MISSING_IMPORT_RUN' };
        const store = this.getImportRunService();
        if (typeof store?.save !== 'function') {
            this.warn('Import run history skipped; DefaultImportRunService is not available');
            return { skipped: true, entry };
        }
        try {
            const duplicate = await this.findDuplicateRun(entry, store);
            if (duplicate) return { skipped: true, reason: 'DUPLICATE_IMPORT_RUN', duplicate: {
                runId: duplicate.runId, code: duplicate.code, status: duplicate.status, fingerprint: duplicate.fingerprint
            }, entry };
            const receipt = await store.save({ tenant: entry.tenant, model: entry });
            const row = database.confirmedGeneratedInsertRow(receipt);
            if (!row || ['code', 'runId', 'status', 'fingerprint', 'tenant'].some(field => row[field] !== entry[field]))
                throw this.createUnavailableError('Import history save was not confirmed');
            return receipt;
        } catch (error) {
            this.error('Import run history persistence failed', error);
            return { skipped: true, error, entry };
        }
    },

    /** Strict maintenance records use the private journal, including records restored from older installs. */
    isMigrationRecord: function (row) {
        return Boolean(row && (row.dataType === 'INSTALLED_MIGRATION' ||
            ['code', 'runId'].some(field => typeof row[field] === 'string' && /^installedMigration_/i.test(row[field])) ||
            ['migration', 'migrationRevision', 'migrationAttempt'].some(field => Object.hasOwn(row, field))));
    },

    /** Scope ordinary history at the owner before storage projection and pagination. */
    ordinaryHistoryQuery: function (query) {
        return { $and: [query, { dataType: { $ne: 'INSTALLED_MIGRATION' },
            code: { $not: /^installedMigration_/i }, runId: { $not: /^installedMigration_/i },
            migration: { $exists: false }, migrationRevision: { $exists: false }, migrationAttempt: { $exists: false } }] };
    },

    /** Confirms a generated page in its original routed partition before projecting ordinary history. */
    historyPage: function (receipt, tenant, maximum) {
        const rows = receipt?.result;
        if (receipt?.code !== 'SUC_FIND_00000' || !database.isAcknowledgedGeneratedFind(receipt) ||
            !Array.isArray(rows) || rows.length > maximum ||
            [receipt.count, receipt.total].some(value => value !== undefined &&
                (!Number.isSafeInteger(value) || value < rows.length)) ||
            rows.some(row => !row || typeof row !== 'object' || Array.isArray(row) ||
                (row.tenant !== undefined && row.tenant !== tenant) || this.isMigrationRecord(row)))
            throw this.createUnavailableError('Import history did not return a confirmed exact result');
        return rows;
    },

    /**
     * Returns import run history using query filters from body, query string, or request filters.
     *
     * @param {Object} request Nodics request context.
     * @returns {Promise<Object>} Import run history response.
     */
    getImportRunHistory: function (request) {
        return new Promise((resolve, reject) => {
            let importRunService = this.getImportRunService();
            if (!importRunService || typeof importRunService.get !== 'function') {
                reject(this.createUnavailableError('Import run history service is not available'));
                return;
            }
            const tenant = this.resolveTenant(request);
            let query = this.prepareImportRunHistoryQuery(request || {});
            let searchOptions = Object.assign({}, this.prepareImportRunHistorySearchOptions(request || {}), request.searchOptions);
            const filters = this.getImportRunHistoryFilters(request || {});
            const pageSize = Number(searchOptions.pageSize || CONFIG.get('defaultPageSize'));
            const pageOffset = request.searchOptions?.pageNumber !== undefined ? 0 : (Number(filters.skip) || 0) % pageSize;
            const readPage = async options => this.historyPage(await importRunService.get({
                tenant, query: this.ordinaryHistoryQuery(query), searchOptions: options
            }), tenant, pageSize);
            readPage(searchOptions).then(async first => {
                let records = first;
                if (pageOffset && records.length === pageSize) {
                    records = records.concat(await readPage({ ...searchOptions, pageNumber: searchOptions.pageNumber + 1 }));
                }
                if (pageOffset) records = records.slice(pageOffset, pageOffset + pageSize);
                resolve({
                    code: 'SUC_IMP_00000',
                    message: 'Import run history fetched successfully',
                    data: records,
                    metadata: {
                        query: query,
                        count: records.length,
                        tenant: tenant
                    }
                });
            }).catch(error => {
                reject(error);
            });
        });
    },

    /**
     * Returns one import run by run id.
     *
     * @param {Object} request Nodics request context.
     * @returns {Promise<Object>} Import run detail response.
     */
    getImportRun: async function (request) {
        const tenant = this.resolveTenant(request);
        const runId = request.httpRequest ? request.httpRequest.params?.runId : request.runId;
        if (typeof runId !== 'string' || !runId.trim() || runId !== runId.trim()) {
            throw this.createUnavailableError('An exact import run identifier is required');
        }
        const owner = this.getImportRunService();
        if (!owner || typeof owner.get !== 'function') {
            throw this.createUnavailableError('Import run history service is not available');
        }
        const query = { runId };
        const receipt = await owner.get({ tenant, query: this.ordinaryHistoryQuery(query), searchOptions: { pageSize: 2, pageNumber: 1 } });
        const rows = this.historyPage(receipt, tenant, 1);
        if ([receipt.count, receipt.total].some(value => value !== undefined && value !== rows.length) ||
            rows.some(row => row.runId !== runId)) {
            throw this.createUnavailableError('Import run history did not return one exact result');
        }
        return {
            code: 'SUC_IMP_00000',
            message: 'Import run fetched successfully',
            data: rows[0] || null,
            metadata: { query, count: rows.length, tenant }
        };
    },

    /**
     * Builds a persistence-ready import run model.
     *
     * @param {Object} request Import request context.
     * @returns {Object|undefined} Import run record.
     */
    prepareImportRunRecord: function (request) {
        if (!request.importRun) {
            return undefined;
        }
        let importRun = _.cloneDeep(request.importRun);
        importRun.code = importRun.code || importRun.runId || this.createImportRunCode(importRun);
        importRun.runId = importRun.runId || importRun.code;
        importRun.active = importRun.active !== undefined ? importRun.active : true;
        const groupTenant = global.SERVICE?.DefaultDataReleaseService?.tenantAccessTarget?.(request);
        importRun.tenant = resolveImportTenant(groupTenant === undefined ? request : { tenant: groupTenant },
            () => importRun.tenant ?? this.getDefaultTenant(), importRun.tenant);
        importRun.dataType = importRun.dataType || request.dataType;
        importRun.modules = importRun.modules || request.modules || [];
        importRun.requestedBy = importRun.requestedBy || this.resolveRequestedBy(request);
        importRun.correlationId = importRun.correlationId || this.resolveCorrelationId(request);
        importRun.checksum = importRun.checksum || this.createImportRunChecksum(importRun);
        importRun.fingerprint = importRun.fingerprint || this.createImportRunFingerprint(importRun);
        importRun.retry = this.prepareRetryMetadata(request, importRun);
        importRun.rollback = importRun.rollback || this.prepareRollbackMetadata(request);
        return importRun;
    },

    /**
     * Finds an already-completed run with the same deterministic fingerprint.
     *
     * @param {Object} importRun Import run record.
     * @param {Object} importRunService Generated import run service.
     * @returns {Promise<Object|undefined>} Matching duplicate run when found.
     */
    findDuplicateRun: function (importRun, importRunService) {
        let governance = this.getImportGovernanceConfig(importRun.tenant);
        if (governance.duplicateProtection === false || !importRun.fingerprint || !importRunService || typeof importRunService.get !== 'function') {
            return Promise.resolve(undefined);
        }
        return importRunService.get({
            tenant: importRun.tenant,
            query: {
                fingerprint: importRun.fingerprint,
                runId: { $ne: importRun.runId },
                status: {
                    $in: governance.duplicateStatuses ?? ownerDefaults.data.importGovernance.duplicateStatuses
                }
            },
            searchOptions: {
                pageSize: 1,
                pageNumber: 1
            }
        }).then(result => {
            const [match] = this.historyPage(result, importRun.tenant, 1);
            if (match && (typeof match.runId !== 'string' || !match.runId || match.runId === importRun.runId ||
                match.fingerprint !== importRun.fingerprint ||
                !(governance.duplicateStatuses ?? ownerDefaults.data.importGovernance.duplicateStatuses).includes(match.status)))
                throw this.createUnavailableError('Import duplicate history was not confirmed');
            return match;
        });
    },

    /**
     * Creates a stable import run checksum from discovered file checksums when available.
     *
     * @param {Object} importRun Import run record.
     * @returns {string|undefined} SHA-256 checksum.
     */
    createImportRunChecksum: function (importRun) {
        let fileEntries = importRun && importRun.dataFiles && importRun.dataFiles.discovered || [];
        let checksums = fileEntries.map(entry => {
            if (typeof entry === 'string') return undefined;
            return entry.checksum || entry.sha256 || entry.hash;
        }).filter(Boolean).sort();
        if (checksums.length === 0) {
            return undefined;
        }
        return this.sha256(checksums.join('|'));
    },

    /**
     * Creates a deterministic fingerprint used for duplicate import detection.
     *
     * @param {Object} importRun Import run record.
     * @returns {string} SHA-256 fingerprint.
     */
    createImportRunFingerprint: function (importRun) {
        return this.sha256(JSON.stringify({
            tenant: importRun.tenant,
            dataType: importRun.dataType,
            modules: (importRun.modules || []).slice().sort(),
            checksum: importRun.checksum,
            source: importRun.sourceName || importRun.remoteSource,
            contentPackCode: importRun.contentPackCode,
            contentPackVersion: importRun.contentPackVersion,
            contentPackChecksum: importRun.contentPackChecksum,
            dataReleases: (importRun.dataReleases || []).map(release => ({
                moduleName: release.moduleName, dataType: release.dataType,
                version: release.version, checksum: release.checksum
            })).sort((first, second) => first.moduleName.localeCompare(second.moduleName)),
            validationOnly: !!importRun.validationOnly
        }));
    },

    /**
     * Resolves retry metadata for the run without performing retries itself.
     *
     * @param {Object} request Import request context.
     * @param {Object} importRun Import run record.
     * @returns {Object} Retry metadata.
     */
    prepareRetryMetadata: function (request, importRun) {
        let governance = this.getImportGovernanceConfig(importRun.tenant);
        let retry = _.merge({}, governance.retry || {}, request.retry || {}, importRun.retry || {});
        const count = (value, field) => {
            const parsed = typeof value === 'string' && value.trim() ? Number(value) : value;
            if (!Number.isSafeInteger(parsed) || parsed < 0)
                throw new CLASSES.DataImportError('ERR_IMP_00003', 'Invalid import retry ' + field);
            return parsed;
        };
        retry.attempt = count(importRun.retry?.attempt ?? request.retry?.attempt ?? request.retryAttempt ?? importRun.retryAttempt ?? 0, 'attempt');
        retry.maxAttempts = count(importRun.retry?.maxAttempts ?? importRun.retry?.max ??
            request.retry?.maxAttempts ?? request.retry?.max ?? governance.retry?.maxAttempts ??
            governance.retry?.max ?? ownerDefaults.data.importGovernance.retry.maxAttempts, 'maxAttempts');
        retry.retryable = retry.maxAttempts > 0 && retry.attempt < retry.maxAttempts;
        return retry;
    },

    /**
     * Captures rollback metadata for run history.
     *
     * @param {Object} request Import request context.
     * @returns {Object} Rollback metadata.
     */
    prepareRollbackMetadata: function (request) {
        let hooks = request.rollbackHooks || [];
        return {
            enabled: hooks.length > 0,
            hookCount: hooks.length,
            status: hooks.length > 0 ? 'PENDING' : 'NOT_CONFIGURED'
        };
    },

    /**
     * Returns import governance configuration.
     *
     * @returns {Object} Governance configuration.
     */
    getImportGovernanceConfig: function (tenant) {
        let data = typeof CONFIG !== 'undefined' && CONFIG.get ? CONFIG.get('data', tenant) || {} : {};
        return data.importGovernance || {};
    },

    /**
     * Creates a SHA-256 digest.
     *
     * @param {string} value Value to hash.
     * @returns {string} Hex digest.
     */
    sha256: function (value) {
        return crypto.createHash('sha256').update(String(value)).digest('hex');
    },

    /**
     * Builds the import run history query from request filters.
     *
     * @param {Object} request Nodics request context.
     * @returns {Object} Query object.
     */
    prepareImportRunHistoryQuery: function (request) {
        let filters = this.getImportRunHistoryFilters(request);
        let query = {};
        [
            'code',
            'runId',
            'status',
            'dataType',
            'tenant',
            'requestedBy',
            'correlationId',
            'contentPackCode',
            'contentPackVersion',
            'contentPackChecksum'
        ].forEach(property => {
            if (filters[property]) {
                query[property] = filters[property];
            }
        });
        if (filters.moduleName) {
            query.modules = filters.moduleName;
        }
        if (filters.mediaCode) {
            query.sourceName = 'media:' + this.safeMediaCode(filters.mediaCode);
        }
        return query;
    },

    /**
     * Normalizes a media code for import-history lookup without exposing media
     * storage authority to nImport.
     *
     * @param {string} value Media code.
     * @returns {string} Safe media code.
     */
    safeMediaCode: function (value) {
        let code = String(value || '').trim();
        if (!/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(code)) {
            throw this.createUnavailableError('Import run history media code is invalid');
        }
        return code;
    },

    /**
     * Builds search options for import run history.
     *
     * @param {Object} request Nodics request context.
     * @returns {Object} Search options.
     */
    prepareImportRunHistorySearchOptions: function (request) {
        let filters = this.getImportRunHistoryFilters(request);
        let options = {};
        if (filters.limit) {
            options.pageSize = Number(filters.limit);
        }
        if (filters.skip) {
            options.pageNumber = 1 + Math.floor(Number(filters.skip) / (options.pageSize || CONFIG.get('defaultPageSize')));
        }
        if (filters.projection) {
            options.projection = filters.projection;
        }
        options.sort = filters.sort || {
            created: -1,
            code: -1
        };
        return options;
    },

    /**
     * Returns merged filters from direct request fields, query string, and body.
     *
     * @param {Object} request Nodics request context.
     * @returns {Object} Filter map.
     */
    getImportRunHistoryFilters: function (request) {
        let body = request.httpRequest && request.httpRequest.body ? request.httpRequest.body : {};
        let query = request.httpRequest && request.httpRequest.query ? request.httpRequest.query : {};
        return _.merge({}, request.filters || {}, query, body);
    },

    /**
     * Resolves the tenant used for history persistence or lookup.
     *
     * @param {Object} request Nodics request context.
     * @returns {string} Tenant code.
     */
    resolveTenant: function (request) {
        const filters = this.getImportRunHistoryFilters(request || {});
        return resolveImportTenant(request, undefined, filters.tenant);
    },

    /**
     * Returns the generated import run persistence service when available.
     *
     * @returns {Object|undefined} Generated import run service.
     */
    getImportRunService: function () {
        return typeof SERVICE !== 'undefined' ? SERVICE.DefaultImportRunService : undefined;
    },

    /**
     * Returns the bootstrap tenant configured by nConfig for an internal history record.
     *
     * @returns {string} Default tenant code.
     */
    getDefaultTenant: function () {
        return typeof CONFIG !== 'undefined' ? CONFIG.get('defaultTenant') : undefined;
    },

    /**
     * Creates an import run code when a run id is unavailable.
     *
     * @param {Object} importRun Import run record.
     * @returns {string} Generated import run code.
     */
    createImportRunCode: function (importRun) {
        return [
            'importRun',
            importRun.dataType || 'unknown',
            Date.now()
        ].join('_');
    },

    /**
     * Extracts the user/process that requested the import.
     *
     * @param {Object} request Nodics request context.
     * @returns {string|undefined} Requesting user or process.
     */
    resolveRequestedBy: function (request) {
        let authData = request && (request.authData || request.autData);
        if (!authData) {
            return request && request.requestedBy;
        }
        return authData.loginId || authData.serviceId || authData.sub || authData.code || authData.userId || authData.uid || authData.email;
    },

    /**
     * Extracts a correlation id from the request.
     *
     * @param {Object} request Nodics request context.
     * @returns {string|undefined} Correlation id.
     */
    resolveCorrelationId: function (request) {
        return request && (request.correlationId || request.requestId || (request.event && request.event.id));
    },

    /**
     * Creates a platform error for unavailable history storage.
     *
     * @param {string} message Error message.
     * @returns {Error} Nodics error when available.
     */
    createUnavailableError: function (message) {
        if (typeof CLASSES !== 'undefined' && CLASSES.DataImportError) {
            return new CLASSES.DataImportError('ERR_IMP_00002', message);
        }
        if (typeof CLASSES !== 'undefined' && CLASSES.NodicsError) {
            return new CLASSES.NodicsError('ERR_IMP_00002', message);
        }
        let error = new Error(message);
        error.code = 'ERR_IMP_00002';
        return error;
    },

    /**

     * Executes warn behavior.

     *

     * @param {*} message Method input.

     * @returns {*} Method result.

     */

    warn: function (message) {
        if (this.LOG && typeof this.LOG.warn === 'function') {
            this.LOG.warn(message);
        }
    },

    /**

     * Executes error behavior.

     *

     * @param {*} message Method input.

     * @param {*} error Method input.

     * @returns {*} Method result.

     */

    error: function (message, error) {
        if (this.LOG && typeof this.LOG.error === 'function') {
            this.LOG.error(message);
            if (error) {
                this.LOG.error(error);
            }
        }
    }
};
