/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const { isAcknowledgedGeneratedFind, isCompleteGeneratedFind, readPartitionedGeneratedRows } = require('../../../../nDatabase/database/src/utils/utils');
const { ClassType } = require('../../utils/enums');

const copyrightHeader = '/*\n' +
    '    Nodics - Enterprice Micro-Services Management Framework\n' +
    '\n' +
    '    Copyright (c) 2026 Nodics All rights reserved.\n' +
    '\n' +
    '    This software is governed by the Nodics Source-Available Commercial License.\n' +
    '    You may use, copy, modify, deploy, or distribute it only as permitted by the\n' +
    '    root LICENSE file or a separate written agreement with Nodics.\n' +
    '\n' +
    ' */\n';


/**
 * @module nodics.foundation/modules/nDynamo/src/service/class/defaultClassConfigurationService
 * @description Implements nDynamo default class configuration service business behavior and extension logic.
 * @layer service
 * @owner dynamo
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
let exportedService;
module.exports = exportedService = {
    /** Accepts exactly the entity registries declared by the class configuration schema. */
    validateClassType: function (type) {
        if (!ClassType.definition.includes(type)) {
            throw new CLASSES.NodicsError('ERR_SYS_00001', 'Unsupported class configuration type');
        }
    },

    /** Checks the generated database response before any persisted definition is read or applied. */
    readClassRows: function (answer, tenant, requestedCodes, requireActive) {
        if (answer?.code !== 'SUC_FIND_00000' || !isAcknowledgedGeneratedFind(answer) ||
            !Array.isArray(answer.result) || Object.hasOwn(answer, 'data') ||
            (requestedCodes && !isCompleteGeneratedFind(answer, requestedCodes.length))) {
            throw new CLASSES.NodicsError('ERR_SYS_00001', 'Persisted class read was not confirmed');
        }
        const seen = new Set();
        for (const row of answer.result) {
            if (!row || (requireActive && row.active !== true) || typeof row.code !== 'string' || !row.code || seen.has(row.code) ||
                (row.tenant !== undefined && row.tenant !== tenant) ||
                (requestedCodes && !requestedCodes.includes(row.code))) {
                throw new CLASSES.NodicsError('ERR_SYS_00001', 'Persisted class read returned an invalid record');
            }
            (this.validateClassType || exportedService.validateClassType).call(this, row.type);
            seen.add(row.code);
        }
        return answer.result;
    },

    /** Implements getCopyrightHeader as an overrideable service operation. */
    getCopyrightHeader: function () {
        return typeof UTILS !== 'undefined' && UTILS.getCopywriteComment ? UTILS.getCopywriteComment() : copyrightHeader;
    },

    /** Implements createModuleBody as an overrideable service operation. */
    createModuleBody: function (body) {
        return (this.getCopyrightHeader || exportedService.getCopyrightHeader).call(this) + '\n' + 'module' + '.exports = ' + body + ';';
    },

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

    /**

     * Retrieves class information.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    getClass: function (request) {
        return new Promise((resolve, reject) => {
            let className = request.className;
            const tenant = CONFIG.get('defaultTenant') || 'default';
            SERVICE.DefaultClassConfigurationService.get({
                tenant, options: { skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: 2 },
                query: {
                    code: className
                }
            }).then(success => {
                let classDefinition = 'No data found for class: ' + className;
                const rows = (this.readClassRows || exportedService.readClassRows).call(this, success, tenant, [className]);
                if (rows.length > 0 && rows[0].body) {
                    classDefinition = rows[0].body.toString('utf8');
                }
                resolve(classDefinition);
            }).catch(error => {
                reject(error);
            });
        });
    },

    /**

     * Retrieves snapshot information.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    getSnapshot: function (request) {
        return new Promise((resolve, reject) => {
            let className = request.className;
            let type = request.type;
            (this.validateClassType || exportedService.validateClassType).call(this, type);
            if (!Object.hasOwn(global, type) || !global[type]) {
                reject(new CLASSES.NodicsError('ERR_SYS_00001', 'Invlid type: ' + type));
            } else if (typeof className !== 'string' || !className || !Object.hasOwn(global[type], className.toUpperCaseFirstChar())) {
                reject(new CLASSES.NodicsError('ERR_SYS_00001', 'Invlid className: ' + className));
            } else {
                var cache = [];
                let finalClassData = JSON.stringify(global[type][className.toUpperCaseFirstChar()], function (key, value) {
                    if (typeof value === 'object' && value !== null) {
                        if (cache.indexOf(value) !== -1) {
                            return;
                        }
                        cache.push(value);
                    }
                    if (typeof value === 'function') {
                        return value.toString();
                    } else if (typeof value === 'string') {
                        return '\'' + value + '\'';
                    } else {
                        return value;
                    }
                }, 4);
                resolve((this.createModuleBody || exportedService.createModuleBody).call(this, finalClassData.replace(/\\n/gm, '\n').replace(/\\t/gm, '').replaceAll("\"", "")));
            }
        });
    },

    /** Compatibility endpoint only. A class record is evidence and never executable authority. */
    updateClass: async function (request) {
        (this.validateClassType || exportedService.validateClassType).call(this, request?.type);
        return exportedService.finalizeClass();
    },

    /** Reject legacy direct preparation before reading, compiling or saving either body. */
    finalizeClass: async function () {
        throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Use a reviewed module implementation for class changes');
    },

    /** Refuse late notifications without changing any loader-owned object. */
    classUpdateEventHandler: function (request) {
        return new Promise((resolve, reject) => {
            const models = request?.event?.data?.models;
            if (!Array.isArray(models) || !models.length || models.some(code => typeof code !== 'string' || !code)) {
                return reject(new CLASSES.NodicsError('ERR_SYS_00001', 'ClassName can not be null or empty'));
            }
            const tenant = CONFIG.get('defaultTenant') || 'default';
            (this.get || exportedService.get).call(this, {
                tenant, options: { skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: models.length },
                query: {
                    active: true,
                    code: {
                        $in: models
                    }
                }
            }).then(success => {
                const rows = (this.readClassRows || exportedService.readClassRows).call(this, success, tenant, models, true);
                if (!rows.length) return reject(new CLASSES.NodicsError('ERR_SYS_00001', 'Class record unavailable'));
                reject(new CLASSES.NodicsError('ERR_AUTH_00003', 'Persisted class activation is retired'));
            }).catch(error => {
                reject(error);
            });
        });
    },

    /**

     * Retrieves persisted classes information.

     *

     * @returns {*} Method result.

     */

    loadPersistedClasses: function () {
        return new Promise((resolve, reject) => {
            if (typeof this.get !== 'function') {
                this.LOG.warn('Persisted class loading skipped; no class configuration model service is available');
                resolve(true);
                return;
            }
            const tenant = CONFIG.get('defaultTenant') || 'default';
            const pageSize = CONFIG.get('defaultPageSize', tenant);
            const store = { get: async input => {
                const page = await this.get(input);
                (this.readClassRows || exportedService.readClassRows).call(this, page, tenant, undefined, true);
                return page;
            } };
            readPartitionedGeneratedRows(store, { tenant, query: { active: true }, options: { skipItemCache: true } },
                pageSize).then(rows => {
                // Even a complete, active row is not evidence of a reviewed implementation.
                if (rows.length) this.LOG.warn('Ignored ' + rows.length + ' persisted class record(s). Module source remains authoritative.');
                resolve(true);
            }).catch(error => {
                reject(error);
            });
        });
    },

    /** The Framework has no owner-approved operation binding for generic class invocation. */
    executeClass: function () {
        return Promise.reject(new CLASSES.NodicsError('ERR_AUTH_00003',
            'No owner-approved dynamic class operation is available'));
    }
};
