/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const {
    isAcknowledgedGeneratedFind,
    isCompleteGeneratedFind,
    readPartitionedGeneratedRows,
} = require('../../../../nDatabase/database/src/utils/utils');
const { ClassType } = require('../../utils/enums');

const copyrightHeader =
    '/*\n' +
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
 * @description Inspects registered implementations and refuses class changes from unreviewed persisted source.
 * @layer service
 * @owner dynamo
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
let exportedService;
module.exports = exportedService = {
    /**
     * Accepts exactly the entity registries declared by the class configuration schema.
     * @param {*} type Class kind.
     * @returns {void}
     */
    validateClassType: function (type) {
        if (!ClassType.definition.includes(type)) {
            throw new CLASSES.NodicsError('ERR_SYS_00001', 'Unsupported class configuration type');
        }
    },

    /**
     * Checks the generated database response before any persisted definition is read or applied.
     * @param {*} answer Class lookup response.
     * @param {string} tenant Resolved tenant code.
     * @param {*} requestedCodes Class codes to verify.
     * @param {boolean} requireActive Enforce active status.
     * @returns {Array}
     */
    readClassRows: function (answer, tenant, requestedCodes, requireActive) {
        if (
            answer?.code !== 'SUC_FIND_00000' ||
            !isAcknowledgedGeneratedFind(answer) ||
            !Array.isArray(answer.result) ||
            Object.hasOwn(answer, 'data') ||
            (requestedCodes && !isCompleteGeneratedFind(answer, requestedCodes.length))
        ) {
            throw new CLASSES.NodicsError('ERR_SYS_00001', 'Persisted class read was not confirmed');
        }
        const seen = new Set();
        for (const row of answer.result) {
            if (
                !row ||
                (requireActive && row.active !== true) ||
                typeof row.code !== 'string' ||
                !row.code ||
                seen.has(row.code) ||
                (row.tenant !== undefined && row.tenant !== tenant) ||
                (requestedCodes && !requestedCodes.includes(row.code))
            ) {
                throw new CLASSES.NodicsError('ERR_SYS_00001', 'Persisted class read returned an invalid record');
            }
            (this.validateClassType || exportedService.validateClassType).call(this, row.type);
            seen.add(row.code);
        }
        return answer.result;
    },

    /**
     * Read the Framework source notice used for generated artifacts.
     * @returns {string}
     */
    getCopyrightHeader: function () {
        return typeof UTILS !== 'undefined' && UTILS.getCopywriteComment
            ? UTILS.getCopywriteComment()
            : copyrightHeader;
    },

    /**
     * Wrap the supplied generated body in a licensed CommonJS module.
     * @param {*} body Generated source body.
     * @returns {string}
     */
    createModuleBody: function (body) {
        return (
            (this.getCopyrightHeader || exportedService.getCopyrightHeader).call(this) +
            '\n' +
            'module' +
            '.exports = ' +
            body +
            ';'
        );
    },

    /**
     * Acknowledge discovery of the class registry.
     * @param {Object} options Loader context, unused by this hook.
     * @returns {Promise<boolean>} Resolves without starting external work.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Complete loader registration for the class registry.
     * @param {Object} options Loader context, unused by this hook.
     * @returns {Promise<boolean>} Resolves without starting external work.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Resolve the requested class from the selected entity registry.
     * @param {Object} request Class name and registry selection.
     * @returns {Promise} Class lookup result.
     */
    getClass: function (request) {
        return new Promise((resolve, reject) => {
            let className = request.className;
            const tenant = CONFIG.get('defaultTenant') || 'default';
            SERVICE.DefaultClassConfigurationService.get({
                tenant,
                options: { skipItemCache: true },
                searchOptions: { pageNumber: 1, pageSize: 2 },
                query: {
                    code: className,
                },
            })
                .then(success => {
                    let classDefinition = 'No data found for class: ' + className;
                    const rows = (this.readClassRows || exportedService.readClassRows).call(this, success, tenant, [
                        className,
                    ]);
                    if (rows.length > 0 && rows[0].body) {
                        classDefinition = rows[0].body.toString('utf8');
                    }
                    resolve(classDefinition);
                })
                .catch(error => {
                    reject(error);
                });
        });
    },

    /**
     * Serialize the selected class for inspection.
     * @param {Object} request Class name and registry selection.
     * @returns {Promise<string>} Snapshot text.
     */
    getSnapshot: function (request) {
        return new Promise((resolve, reject) => {
            let className = request.className;
            let type = request.type;
            (this.validateClassType || exportedService.validateClassType).call(this, type);
            if (!Object.hasOwn(global, type) || !global[type]) {
                reject(new CLASSES.NodicsError('ERR_SYS_00001', 'Invlid type: ' + type));
            } else if (
                typeof className !== 'string' ||
                !className ||
                !Object.hasOwn(global[type], className.toUpperCaseFirstChar())
            ) {
                reject(new CLASSES.NodicsError('ERR_SYS_00001', 'Invlid className: ' + className));
            } else {
                var cache = [];
                let finalClassData = JSON.stringify(
                    global[type][className.toUpperCaseFirstChar()],
                    function (key, value) {
                        if (typeof value === 'object' && value !== null) {
                            if (cache.indexOf(value) !== -1) {
                                return;
                            }
                            cache.push(value);
                        }
                        if (typeof value === 'function') {
                            return value.toString();
                        } else if (typeof value === 'string') {
                            return "'" + value + "'";
                        } else {
                            return value;
                        }
                    },
                    4
                );
                resolve(
                    (this.createModuleBody || exportedService.createModuleBody).call(
                        this,
                        finalClassData.replace(/\\n/gm, '\n').replace(/\\t/gm, '').replaceAll('"', '')
                    )
                );
            }
        });
    },

    /**
     * Compatibility endpoint only. A class record is evidence and never executable authority.
     * @param {Object} request operation request with the caller’s scope.
     * @returns {Promise<*>}
     */
    updateClass: async function (request) {
        (this.validateClassType || exportedService.validateClassType).call(this, request?.type);
        return exportedService.finalizeClass();
    },

    /**
     * Reject legacy direct preparation before reading, compiling or saving either body.
     * @returns {Promise<never>}
     */
    finalizeClass: async function () {
        throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Use a reviewed module implementation for class changes');
    },

    /**
     * Refuse late notifications without changing any loader-owned object.
     * @param {Object} request operation request with the caller’s scope.
     * @returns {Promise}
     */
    classUpdateEventHandler: function (request) {
        return new Promise((resolve, reject) => {
            const models = request?.event?.data?.models;
            if (!Array.isArray(models) || !models.length || models.some(code => typeof code !== 'string' || !code)) {
                return reject(new CLASSES.NodicsError('ERR_SYS_00001', 'ClassName can not be null or empty'));
            }
            const tenant = CONFIG.get('defaultTenant') || 'default';
            (this.get || exportedService.get)
                .call(this, {
                    tenant,
                    options: { skipItemCache: true },
                    searchOptions: { pageNumber: 1, pageSize: models.length },
                    query: {
                        active: true,
                        code: {
                            $in: models,
                        },
                    },
                })
                .then(success => {
                    const rows = (this.readClassRows || exportedService.readClassRows).call(
                        this,
                        success,
                        tenant,
                        models,
                        true
                    );
                    if (!rows.length)
                        return reject(new CLASSES.NodicsError('ERR_SYS_00001', 'Class record unavailable'));
                    reject(new CLASSES.NodicsError('ERR_AUTH_00003', 'Persisted class activation is retired'));
                })
                .catch(error => {
                    reject(error);
                });
        });
    },

    /**
     * Inspect active class records and report ignored definitions without executing stored code.
     * @returns {Promise} Completion of the bounded owner read.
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
            const store = {
                get: async input => {
                    const page = await this.get(input);
                    (this.readClassRows || exportedService.readClassRows).call(this, page, tenant, undefined, true);
                    return page;
                },
            };
            readPartitionedGeneratedRows(
                store,
                { tenant, query: { active: true }, options: { skipItemCache: true } },
                pageSize
            )
                .then(rows => {
                    // Even a complete, active row is not evidence of a reviewed implementation.
                    if (rows.length)
                        this.LOG.warn(
                            'Ignored ' +
                                rows.length +
                                ' persisted class record(s). Module source remains authoritative.'
                        );
                    resolve(true);
                })
                .catch(error => {
                    reject(error);
                });
        });
    },

    /**
     * The Framework has no owner-approved operation binding for generic class invocation.
     * @returns {Promise}
     */
    executeClass: function () {
        return Promise.reject(
            new CLASSES.NodicsError('ERR_AUTH_00003', 'No owner-approved dynamic class operation is available')
        );
    },
};
