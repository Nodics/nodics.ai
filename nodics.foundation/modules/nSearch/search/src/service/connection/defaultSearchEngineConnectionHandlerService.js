/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSearch/search/src/service/connection/defaultSearchEngineConnectionHandlerService
 * @description Implements nSearch default search engine connection handler service business behavior and extension logic.
 * @layer service
 * @owner search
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

     * Updates search connections information.

     *

     * @returns {*} Method result.

     */

    createSearchConnections: function () {
        let _self = this;
        return new Promise((resolve, reject) => {
            this.createTenantsSearchEngines(NODICS.getActiveTenants()).then(success => {
                _self.LOG.debug('Search connections has been established successfully');
                resolve(true);
            }).catch(error => {
                _self.LOG.error('Failed establishing connections with search engine');
                reject(error);
            });
        });
    },

    /**

     * Updates tenants search engines information.

     *

     * @param {*} tntCodes Method input.

     * @returns {*} Method result.

     */

    createTenantsSearchEngines: async function (tntCodes) {
        for (const tenant of tntCodes || []) {
            const modules = SERVICE.DefaultSearchConfigurationService.getSearchActiveModules(tenant);
            await this.createModulesSearchEngines(modules, tenant);
        }
        return true;
    },

    /**

     * Updates modules search engines information.

     *

     * @param {*} modules Method input.

     * @param {*} tntCode Method input.

     * @returns {*} Method result.

     */

    createModulesSearchEngines: async function (modules, tenant) {
        for (const name of modules || []) await this.createModuleSearchEngines(name, tenant);
        return true;
    },

    /**

     * Updates module search engines information.

     *

     * @param {*} moduleName Method input.

     * @param {*} tntCode Method input.

     * @returns {*} Method result.

     */

    createModuleSearchEngines: async function (moduleName, tenant) {
        const owner = SERVICE.DefaultSearchConfigurationService;
        let selected;
        try {
            selected = owner.getSearchConfiguration(moduleName, tenant);
        } catch (error) {
            this.LOG.error('Facing issue to connect with search cluster');
            this.LOG.error(error);
            throw new CLASSES.SearchError(error);
        }
        if (!selected?.options?.enabled) {
            if (selected?.options?.enabled === false) this.LOG.debug('Search is not enabled for module: ' + moduleName);
            else this.LOG.warn('Search is not enabled for module: ' + moduleName);
            return true;
        }
        const provider = SERVICE[selected.options.connectionHandler];
        if (typeof provider?.createSearchConnection !== 'function')
            throw new CLASSES.SearchError('ERR_SRCH_00000', 'Invalid connection handler configuration for : ' + moduleName + ', tenant: ' + tenant);
        return owner.openTenantSearchEngine(moduleName, tenant, () => {
            try {
                return provider.createSearchConnection({ ...selected, moduleName, tenant });
            } catch (error) {
                this.LOG.error(error);
                throw new CLASSES.SearchError(error);
            }
        });
    },
};
