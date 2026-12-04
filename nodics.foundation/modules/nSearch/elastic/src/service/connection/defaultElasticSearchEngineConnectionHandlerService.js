/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSearch/elastic/src/service/connection/defaultElasticSearchEngineConnectionHandlerService
 * @description Implements nSearch default elastic search engine connection handler service business behavior and extension logic.
 * @layer service
 * @owner elastic
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /**
     * Delegates explicit offline Local reset to the effective loader-visible owner.
     * @param {Object} request Environment, configuration, exact indices and exclusion attestations.
     * @returns {Promise<Object>} Held version-1 maintenance contract; caller closes in finally.
     */
    openLocalResetMaintenance: function (request) {
        return SERVICE.DefaultElasticLocalResetMaintenanceService.open(request);
    },

    /**
     * Reads the exact registered physical index identity through the existing Elastic connection.
     * @param {Object} model Tenant-owned search model.
     * @returns {Promise<Object>} Bounded physical index name and UUID.
     * @throws {Error} If the physical index is absent, aliased to another index, retired or unverified.
     */
    inspectLocalResetIndex: async function (model) {
        const index = model?.indexDef?.indexName?.toLowerCase();
        const engine = model?.searchEngine;
        const indices = engine?.getConnection()?.indices;
        if (!/^[a-z0-9][a-z0-9._-]{0,199}$/.test(index || "") ||
            model.indexDef.retirement || engine?.isActive() !== true || typeof indices?.get !== "function") {
            throw new Error("Local reset search index binding is unavailable");
        }
        const response = await indices.get({
            index, allow_no_indices: false, ignore_unavailable: false, expand_wildcards: "none", flat_settings: true,
        }, { maxRetries: 0 });
        const body = response?.body || response;
        const record = body?.[index];
        const uuid = record?.settings?.["index.uuid"];
        if (!record || Object.keys(body).length !== 1 || record.data_stream ||
            !/^[A-Za-z0-9_-]{10,128}$/.test(uuid || "") ||
            [true, "true"].includes(record.settings["index.blocks.write"])) {
            throw new Error("Local reset search index binding is unavailable");
        }
        return { index, uuid };
    },

    /**
     * Converts the Nodics search connection contract into the option names
     * accepted by the current Elasticsearch client. The framework continues to
     * accept the historic `hosts` property so layered project configuration is
     * not broken during client upgrades.
     * @param {Object} connection Nodics search connection configuration.
     * @param {number} requestTimeout Request timeout in milliseconds.
     * @returns {Object} Elasticsearch client options.
     */
    getClientOptions: function (connection, requestTimeout) {
        let clientOptions = Object.assign({}, connection || {});
        if (!clientOptions.node && !clientOptions.nodes && clientOptions.hosts) {
            clientOptions.nodes = clientOptions.hosts;
        }
        if (requestTimeout !== undefined && clientOptions.requestTimeout === undefined) {
            clientOptions.requestTimeout = requestTimeout;
        }
        delete clientOptions.hosts;
        delete clientOptions.log;
        delete clientOptions.deadTimeout;
        return clientOptions;
    },

    /**
     * Invokes an Elasticsearch client method using its promise contract while
     * retaining compatibility with callback-based project test adapters.
     * @param {Object} target Elasticsearch client or namespace.
     * @param {string} method Method name.
     * @param {Object} parameters Request parameters.
     * @returns {Promise<*>} Provider response.
     */
    invoke: function (target, method, parameters) {
        if (target[method].constructor.name === 'AsyncFunction') {
            try {
                return Promise.resolve(target[method](parameters));
            } catch (error) {
                return Promise.reject(error);
            }
        }
        return new Promise((resolve, reject) => {
            const result = target[method](parameters, (error, response) => {
                if (error) reject(error);
                else resolve(response);
            });
            if (result && typeof result.then === 'function') result.then(resolve, reject);
        });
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
            this.loadRawSearchModelDefinition();
            resolve(true);
        });
    },

    /**

     * Retrieves raw search model definition information.

     *

     * @returns {*} Method result.

     */

    loadRawSearchModelDefinition: function () {
        let modelDefinition = {};
        SERVICE.DefaultFilesLoaderService.loadFiles('/src/schemas/elasticSearchModel.js', modelDefinition);
        SERVICE.DefaultSearchConfigurationService.addRawSearchModelDefinition('elastic', modelDefinition);
    },

    /**

     * Updates search connection information.

     *

     * @param {*} searchOptions Method input.

     * @returns {*} Method result.

     */

    createSearchConnection: async function (searchOptions) {
        let client;
        let searchEngine;
        try {
            const tenant = searchOptions.tenant ?? searchOptions.tntCode;
            if (typeof tenant !== 'string' || !tenant ||
                (searchOptions.tntCode !== undefined && searchOptions.tntCode !== tenant))
                throw new Error('A single routed Search tenant is required');
            const config = CONFIG.get('search', tenant);
            searchEngine = new CLASSES.SearchEngine();
            searchEngine.setOptions(searchOptions.options);
            searchEngine.setConnectionOptions(searchOptions.connection);
            const { Client } = require('@elastic/elasticsearch');
            client = new Client(this.getClientOptions(searchOptions.connection, config.requestTimeout));
        } catch (error) {
            throw new CLASSES.SearchError(error, null, 'ERR_SRCH_00000');
        }
        try {
            await this.invoke(client, 'ping', {});
            searchEngine.setConnection(client);
            searchEngine.setIndexes(await this.getIndexes(searchEngine));
            searchEngine.setActive(true);
            return searchEngine;
        } catch (error) {
            try {
                await client.close();
            } catch {
                this.LOG.warn('Could not close an unregistered Elasticsearch client after startup failed');
            }
            throw new CLASSES.SearchError(error, null, 'ERR_SRCH_00009');
        }
    },

    /**

     * Retrieves indexes information.

     *

     * @param {*} searchEngine Method input.

     * @param {*} indexName Method input.

     * @returns {*} Method result.

     */

    getIndexes: function (searchEngine, indexName) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                _self.LOG.debug('Retrieving list of available indexes for');
                this.invoke(searchEngine.getConnection().cluster, 'state', {}).then(response => {
                    resolve(response.metadata && response.metadata.indices || {});
                }).catch(error => {
                    reject(new CLASSES.SearchError(error,
                        'While retrieving cluster state information', 'ERR_SRCH_00000'));
                });
            } catch (error) {
                reject(new CLASSES.SearchError(error, null, 'ERR_SRCH_00000'));
            }
        });
    },
};
