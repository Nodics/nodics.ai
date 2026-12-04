/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.platform/modules/profile/src/service/profile/defaultProfileService
 * @description Implements profile default profile service business behavior and extension logic.
 * @layer service
 * @owner profile
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const { confirmedGeneratedFindRows } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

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

     * Retrieves profile module name information.

     *

     * @returns {*} Method result.

     */

    getProfileModuleName: function () {
        return (typeof CONFIG !== 'undefined' && CONFIG.get && CONFIG.get('profileModuleName')) || 'profile';
    },

    /**

     * Retrieves default tenant information.

     *

     * @returns {*} Method result.

     */

    getDefaultTenant: function () {
        return (typeof CONFIG !== 'undefined' && CONFIG.get && CONFIG.get('defaultTenant')) || 'default';
    },

    /**
     * Resolves whether the configured bootstrap employee is available after a
     * local reset or partial initialization.
     *
     * @param {string} profileModuleName Profile module owning identity models.
     * @param {string} defaultTenant Tenant code used for bootstrap identity.
     * @returns {Promise<boolean>} Resolves true when the configured employee exists.
     */
    hasBootstrapEmployee: async function (profileModuleName, defaultTenant) {
        const logins = CONFIG.get('profileInitialization')?.requiredEmployeeLogins;
        if (!Array.isArray(logins) || !logins.length || logins.some(login => typeof login !== 'string' || !login.trim())) return false;
        const model = NODICS.getModels(profileModuleName, defaultTenant)?.EmployeeModel;
        if (typeof model?.getItems !== 'function') return false;
        const required = new Set(logins);
        const response = await model.getItems({
            tenant: defaultTenant,
            query: { loginId: { $in: [...required] } },
            searchOptions: { limit: required.size + 1, projection: { loginId: 1 } }
        });
        const employees = confirmedGeneratedFindRows(response);
        const found = new Set(employees.map(employee => employee?.loginId));
        if (found.size !== employees.length || [...found].some(login => !required.has(login)) ||
            (response.count !== undefined && response.count !== employees.length))
            throw new CLASSES.NodicsError('ERR_PRFL_00003', 'Bootstrap employee selection was not confirmed');
        return found.size === required.size;
    },

    /**

     * Validates init required rules.

     *

     * @returns {*} Method result.

     */

    isInitRequired: async function () {
        const moduleName = this.getProfileModuleName();
        const tenant = this.getDefaultTenant();
        const connection = SERVICE.DefaultDatabaseConfigurationService.getTenantDatabase(moduleName, tenant);
        if (!connection)
            throw new CLASSES.NodicsError('ERR_DBS_00001', 'Invalid database connection handler found for module: ' + moduleName + ', and tenant: ' + tenant);
        if (!connection.master.getCollectionList()?.length) {
            this.LOG.info('System requires initial data to be imported');
            return true;
        }
        const response = await NODICS.getModels(moduleName, tenant).EnterpriseModel.getItems({
            tenant, searchOptions: { limit: 1, projection: { code: 1 } }
        });
        const enterprises = confirmedGeneratedFindRows(response);
        if (enterprises.length > 1 || enterprises.some(row => typeof row?.code !== 'string' || !row.code) ||
            (response.count !== undefined && (!Number.isSafeInteger(response.count) || response.count < 0 ||
                Math.min(response.count, 1) !== enterprises.length)))
            throw new CLASSES.NodicsError('ERR_PRFL_00003', 'Bootstrap enterprise selection was not confirmed');
        if (!enterprises.length) return true;
        const hasEmployee = await this.hasBootstrapEmployee(moduleName, tenant);
        if (!hasEmployee) this.LOG.info('System requires initial data because bootstrap identity is missing');
        return !hasEmployee;
    }
};
