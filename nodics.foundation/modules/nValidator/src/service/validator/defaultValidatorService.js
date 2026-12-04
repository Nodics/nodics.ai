/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const { isAcknowledgedGeneratedFind } = require('../../../../nDatabase/database/src/utils/utils');
const ownerName = require('../../../package.json').name;

/**
 * @module nodics.foundation/modules/nValidator/src/service/validator/defaultValidatorService
 * @description Implements nValidator default validator service business behavior and extension logic.
 * @layer service
 * @owner validator
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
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


     * Retrieves tenant validators information.


     *


     * @param {*} tenants Method input.


     * @param {*} validators Method input.


     * @returns {*} Method result.


     */


    loadTenantValidators: async function (tenants, validators = {}) {
        for (const tenant of tenants || []) {
            validators[tenant] = await this.readStartupDefinitions(this, tenant, true);
        }
        return validators;
    },

    /** Reads every registered handler using the generated reader's normal tenant, page size and sort.
     * Existing script records retain the original first-page selection until the evaluator is qualified. */
    readStartupDefinitions: async function (modelService, tenant, retainLegacyScripts = false) {
        const size = CONFIG.get('defaultPageSize');
        if (typeof tenant !== 'string' || !tenant.trim() || !Number.isSafeInteger(size) || size < 1) {
            throw new CLASSES.NodicsError('ERR_SYS_00001', 'Definition loading requires the configured tenant and page size');
        }
        const check = result => {
            if (!isAcknowledgedGeneratedFind(result) || !Array.isArray(result?.result) || result.result.length > size) {
                throw new CLASSES.NodicsError('ERR_SYS_00001', 'Definition owner returned an incomplete page');
            }
            return result.result;
        };
        const validateIdentity = row => {
            if (!row || typeof row.code !== 'string' || !row.code || Object.hasOwn(Object.prototype, row.code) ||
                row.code === 'prototype' || (row.tenant !== undefined && row.tenant !== tenant)) {
                throw new CLASSES.NodicsError('ERR_SYS_00001', 'Definition owner returned an invalid identity');
            }
        };
        const selected = new Map();
        if (retainLegacyScripts) {
            // Keep the original generated query, including its implicit ordering.
            const first = check(await modelService.get({ tenant, options: { skipItemCache: true } }));
            for (const row of first) {
                validateIdentity(row);
                if (row.active !== false && !row.handler && row.script) {
                    if (selected.has(row.code)) throw new CLASSES.NodicsError('ERR_SYS_00001', 'Duplicate definition identity');
                    selected.set(row.code, row);
                }
            }
        }
        const seen = new Set();
        let expectedCount;
        for (let pageNumber = 1; ; pageNumber++) {
            const page = await modelService.get({ tenant, options: { recursive: false, skipItemCache: true },
                query: { handler: { $type: 'string', $ne: '' } },
                searchOptions: { pageSize: size, pageNumber, sort: { code: 1, _id: 1 } } });
            const rows = check(page);
            const count = page.count ?? page.total ?? page.totalCount;
            if (pageNumber === 1) expectedCount = count;
            const consumed = seen.size + rows.length;
            if ([page.count, page.total, page.totalCount].some(value => value !== undefined && value !== count) ||
                count !== expectedCount || (count !== undefined && (!Number.isSafeInteger(count) ||
                    consumed > count || (consumed < count && rows.length < size)))) {
                throw new CLASSES.NodicsError('ERR_SYS_00001', 'Definition owner returned inconsistent inventory counts');
            }
            for (const row of rows) {
                validateIdentity(row);
                if (seen.has(row.code) || selected.has(row.code)) {
                    throw new CLASSES.NodicsError('ERR_SYS_00001', 'Duplicate definition identity');
                }
                seen.add(row.code);
                if (row.active === false) continue;
                const [service, method, ...extra] = typeof row.handler === 'string' ? row.handler.split('.') : [];
                if (!service || !method || extra.length || !Object.hasOwn(SERVICE, service) ||
                    Object.hasOwn(Object.prototype, method) || typeof SERVICE[service]?.[method] !== 'function') {
                    throw new CLASSES.NodicsError('ERR_SYS_00001', 'Definition handler is unavailable on this runtime');
                }
                selected.set(row.code, row);
            }
            if (rows.length < size || seen.size === expectedCount) break;
        }
        return [...selected.values()];
    },

    /**

     * Retrieves validators information.

     *

     * @returns {*} Method result.

     */

    loadValidators: function () {
        return new Promise((resolve, reject) => {
            try {
                if (typeof this.get !== 'function') {
                    this.LOG.warn('Persisted validator loading skipped; no validator model service is available');
                    resolve(true);
                    return;
                }
                this.loadTenantValidators(NODICS.getActiveTenants()).then(validators => {
                    this.loadRawValidators(validators);
                    resolve(true);
                }).catch(error => {
                    reject(error);
                });
            } catch (error) {
                reject(error);
            }
        });
    },

    /**

     * Retrieves raw validators information.

     *

     * @param {*} validatorItems Method input.

     * @returns {*} Method result.

     */

    loadRawValidators: function (validatorItems) {
        let validators = {};
        Object.keys(validatorItems).forEach(tenant => {
            let tenantValidators = validatorItems[tenant];
            if (!validators[tenant]) validators[tenant] = {};
            tenantValidators.forEach(validator => {
                if (!validator.type || !ENUMS.ValidatorType.isDefined(validator.type)) {
                    this.LOG.error('Type within validator definition is invalid for : ' + validator.code);
                    throw new CLASSES.NodicsError('ERR_SYS_00000', 'Type within validator definition is invalid for : ' + validator.code);
                } else if (!validator.trigger) {
                    this.LOG.error('trigger within validator definition can not be null or empty: ' + validator.code);
                    throw new CLASSES.NodicsError('ERR_SYS_00000', 'trigger within validator definition can not be null or empty: ' + validator.code);
                } else {
                    if (!validator.item) {
                        validator.item = 'default';
                    }
                    if (!validators[tenant][validator.type]) {
                        validators[tenant][validator.type] = {};
                    }
                    if (!validators[tenant][validator.type][validator.item]) {
                        validators[tenant][validator.type][validator.item] = {};
                    }
                    if (!validators[tenant][validator.type][validator.item][validator.code]) {
                        validators[tenant][validator.type][validator.item][validator.code] = validator;
                    } else {
                        _.merge(validators[tenant][validator.type][validator.item][validator.code], validator);
                    }
                }
            });
        });
        SERVICE.DefaultValidatorConfigurationService.setRawValidators(_.merge(
            SERVICE.DefaultValidatorConfigurationService.getRawValidators(),
            validators
        ));
    },

    /**

     * Processes validator change event behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    handleValidatorChangeEvent: async function (request) {
        const owner = this.validatorChangeModel(request);
        SERVICE.DefaultDatabaseConfigurationService.modelChangeIdentifiers(request, owner);
        await SERVICE.DefaultPipelineService.start('validatorUpdatedPipeline', {
            authData: request.authData, tenant: request.tenant, moduleName: owner.moduleName,
            event: request.event, data: request.event.data
        }, {});
        return 'Validator updated successfully';
    },

    /** Resolves the tenant's actual generated model without using a notification-supplied owner. */
    validatorChangeModel: function (request) {
        if (!NODICS.getActiveTenants().includes(request?.tenant)) {
            throw new CLASSES.NodicsError('ERR_SYS_00001', 'Validator tenant is unavailable');
        }
        return NODICS.getModels(ownerName, request.tenant)?.ValidatorModel;
    },

    /**

     * Processes validators behavior.

     *

     * @param {*} validatorList Method input.

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @returns {*} Method result.

     */

    executeValidators: async function (validatorList, request, response) {
        for (const validator of validatorList || []) {
            if (validator.handler) {
                const separator = validator.handler.indexOf('.');
                const service = validator.handler.substring(0, separator);
                const method = validator.handler.substring(separator + 1);
                await SERVICE[service][method](request, response);
            } else {
                const evaluator = SERVICE.DefaultValidatorScriptExecutionService;
                if (typeof evaluator?.evaluateScript !== 'function') {
                    throw new CLASSES.NodicsError('ERR_SYS_00001', 'Validator expression evaluator is unavailable');
                }
                if (await evaluator.evaluateScript(request, response, validator.script) !== true) {
                    return Promise.reject(false);
                }
            }
        }
        return true;
    },
};
