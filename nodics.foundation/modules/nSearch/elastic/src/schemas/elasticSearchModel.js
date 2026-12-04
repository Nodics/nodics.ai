/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const { searchProviderStatusConfirmed, isSearchReceiptAcknowledged } = require('../../../search/src/utils/utils');
const connectionOwner = require('../service/connection/defaultElasticSearchEngineConnectionHandlerService');


/**
 * @module nodics.foundation/modules/nSearch/elastic/src/schemas/elasticSearchModel
 * @description Defines nSearch schema metadata, model contracts, and generated capability settings.
 * @layer schema
 * @owner elastic
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    default: {
        /**
         * Attaches the selected provider definition's query and client hooks to this index.
         * @param {Object} searchModel Tenant and index scoped model under construction.
         */
        defineDefaultClientHelpers: function (searchModel) {
            searchModel.invokeClient = this.invokeClient;
            searchModel.normalizeQuery = this.normalizeQuery;
            searchModel.searchOptionsQuery = this.searchOptionsQuery;
            searchModel.documentChangeConfirmed = this.documentChangeConfirmed;
            searchModel.indexOperationConfirmed = this.indexOperationConfirmed;
        },
        /** Elastic create-index and mapping changes both return their own affirmative acknowledgement. */
        confirmedIndexMutation: function (receipt, index) {
            const body = receipt?.body ?? receipt;
            if (!isSearchReceiptAcknowledged(receipt) || !isSearchReceiptAcknowledged(body) ||
                !searchProviderStatusConfirmed(receipt.statusCode) || !searchProviderStatusConfirmed(body.status) ||
                body.acknowledged !== true || (body.index !== undefined && body.index !== index)) {
                throw new Error('Elastic did not confirm the selected index mutation');
            }
            return receipt;
        },
        /** Interprets Elastic document receipts without changing the response returned to the caller. */
        documentChangeConfirmed: function (operation, receipt, requireComplete, expectedId) {
            const body = receipt?.body ?? receipt;
            if (!body || body.error || body.acknowledged === false || body.success === false ||
                !searchProviderStatusConfirmed(receipt?.statusCode) || !searchProviderStatusConfirmed(body.status)) return false;
            if (requireComplete && body._shards?.failed !== undefined && body._shards.failed !== 0) return false;
            if (operation === 'save') return (expectedId === undefined || body._id === expectedId) &&
                (body.result === 'created' || body.result === 'updated');
            if (operation === 'remove') return body.result === 'deleted';
            if (operation !== 'removeByQuery' || !Number.isSafeInteger(body.deleted) || body.deleted < 1) return false;
            if (!requireComplete) return true;
            return (body.timed_out === undefined || body.timed_out === false) &&
                (body.version_conflicts === undefined || body.version_conflicts === 0) &&
                (body.failures === undefined || Array.isArray(body.failures) && body.failures.length === 0);
        },
        /** Confirms a refresh or a complete idempotent delete query independently of document-change events. */
        indexOperationConfirmed: function (operation, receipt) {
            const body = receipt?.body ?? receipt;
            if (!body || body.failed === true || body.error || body.success === false || body.acknowledged === false ||
                !searchProviderStatusConfirmed(receipt?.statusCode) || !searchProviderStatusConfirmed(body.status) || body._shards?.failed > 0) return false;
            if (operation === 'refresh') {
                const shards = body._shards;
                return Number.isSafeInteger(shards?.total) && Number.isSafeInteger(shards.successful) &&
                    shards.successful > 0 && shards.successful <= shards.total && shards.failed === 0;
            }
            return operation === 'removeByQuery' && Number.isSafeInteger(body.deleted) && body.deleted >= 0 &&
                body.timed_out === false && body.version_conflicts === 0 && Array.isArray(body.failures) && !body.failures.length;
        },
        /** Installs private provider-backed retirement; source owners retain policy and journal authority. */
        defineDefaultIndexRetirement: function (searchModel) {
            searchModel.inspectRetirement = function () { return SERVICE.DefaultElasticIndexRetirementService.inspect(this); };
            searchModel.retireIndex = function (input) { return SERVICE.DefaultElasticIndexRetirementService.retire(this, input); };
            searchModel.inspectErasure = function () { return SERVICE.DefaultElasticIndexRetirementService.inspect(this, true); };
            searchModel.inspectDecommissioning = function () { return SERVICE.DefaultElasticIndexRetirementService.decommissioned(this); };
            searchModel.eraseRetiredIndex = function (input) { return SERVICE.DefaultElasticIndexRetirementService.erase(this, input); };
        },
        /**
         * Invokes promise-based and callback-based search client operations.
         */
        invokeClient: function (target, method, parameters) {
            return connectionOwner.invoke(target, method, parameters);
        },

        /**
         * Converts Nodics plain field filters into Elasticsearch query DSL while
         * preserving callers that already provide DSL.
         */
        normalizeQuery: function (query) {
            if (!query || _.isEmpty(query)) return { match_all: {} };
            const dslKeys = ['bool', 'term', 'terms', 'match', 'multi_match', 'range', 'exists', 'ids', 'query_string', 'simple_query_string'];
            if (dslKeys.some(key => Object.prototype.hasOwnProperty.call(query, key))) return query;
            return {
                bool: {
                    filter: Object.keys(query).map(name => {
                        const value = query[name];
                        return Array.isArray(value) ? { terms: { [name]: value } } : { term: { [name]: value } };
                    })
                }
            };
        },

        /**
         * Installs the default index creation operation.
         */
        defineDefaultDoCreateIndex: function (searchModel) { //Required pipeline to process this request
            searchModel.doCreateIndex = function (input) {
                let _self = this;
                return new Promise((resolve, reject) => {
                    try {
                        let indexQuery = _.merge({}, _self.searchEngine.getOptions().createIndexOptions || {});
                        indexQuery = _.merge(indexQuery, input.options || {});
                        indexQuery = _.merge(indexQuery, {
                            index: _self.indexDef.indexName.toLowerCase()
                        });
                        _self.LOG.debug('Creating index for indexName: ' + _self.indexDef.indexName.toLowerCase());
                        (searchModel.invokeClient || module.exports.default.invokeClient)
                            .call(searchModel, _self.searchEngine.getConnection().indices, 'create', indexQuery)
                            .then(receipt => module.exports.default.confirmedIndexMutation(receipt, indexQuery.index))
                            .then(resolve).catch(error => {
                                let errorType = error && error.meta && error.meta.body && error.meta.body.error && error.meta.body.error.type;
                                const existingIndex = error?.meta?.body?.error?.index;
                                if (errorType === 'resource_already_exists_exception' &&
                                    (existingIndex === undefined || existingIndex === indexQuery.index)) {
                                    _self.LOG.warn('Search index already exists for indexName: ' + _self.indexDef.indexName.toLowerCase());
                                    resolve({ acknowledged: true, alreadyExists: true, index: _self.indexDef.indexName.toLowerCase() });
                                } else {
                                    reject(error);
                                }
                            });
                    } catch (error) {
                        reject(error);
                    }
                });
            };
        },

        /**
         * Installs the default index refresh operation.
         */
        defineDefaultDoRefresh: function (searchModel) { //Required pipeline to process this request
            searchModel.doRefresh = function (input) {
                let _self = this;
                return new Promise((resolve, reject) => {
                    try {
                        let refreshQuery = _.merge({}, _self.searchEngine.getOptions().refreshOptions || {});
                        refreshQuery = _.merge(refreshQuery, input.options || {});
                        refreshQuery = _.merge(refreshQuery, {
                            index: _self.indexDef.indexName.toLowerCase()
                        });
                        _self.LOG.debug('Executing refresh command with options:');
                        _self.LOG.debug(refreshQuery);
                        (searchModel.invokeClient || module.exports.default.invokeClient)
                            .call(searchModel, _self.searchEngine.getConnection().indices, 'refresh', refreshQuery)
                            .then(resolve).catch(reject);
                    } catch (error) {
                        reject(error);
                    }
                });
            };
        },

        /**
         * Installs the default index health operation.
         */
        defineDefaultDoCheckHealth: function (searchModel) {
            searchModel.doCheckHealth = function (input) {
                let _self = this;
                return new Promise((resolve, reject) => {
                    try {
                        let healthCheckQuery = _.merge({}, _self.searchEngine.getOptions().healthOptions || {});
                        healthCheckQuery = _.merge(healthCheckQuery, input.options || {});
                        healthCheckQuery = _.merge(healthCheckQuery, {
                            index: _self.indexDef.indexName.toLowerCase()
                        });
                        _self.LOG.debug('Executing health command with options');
                        _self.LOG.debug(healthCheckQuery);
                        (searchModel.invokeClient || module.exports.default.invokeClient)
                            .call(searchModel, _self.searchEngine.getConnection().cluster, 'health', healthCheckQuery)
                            .then(resolve).catch(reject);
                    } catch (error) {
                        reject(error);
                    }
                });
            };
        },

        /**
         * Installs the default document existence operation.
         */
        defineDefaultDoExists: function (searchModel) {
            searchModel.doExists = function (input) {
                let _self = this;
                return new Promise((resolve, reject) => {
                    try {
                        let existQuery = _.merge({}, _self.searchEngine.getOptions().existsOptions || {});
                        existQuery = _.merge(existQuery, input.options || {});
                        existQuery = _.merge(existQuery, {
                            index: _self.indexDef.indexName.toLowerCase(),
                            id: input.query.id
                        });
                        _self.LOG.debug('Executing health command with options');
                        _self.LOG.debug(existQuery);
                        (searchModel.invokeClient || module.exports.default.invokeClient)
                            .call(searchModel, _self.searchEngine.getConnection(), 'exists', existQuery)
                            .then(available => resolve({ available }), reject);
                    } catch (error) {
                        reject(error);
                    }
                });
            };
        },

        /**
         * Installs the default document retrieval operation.
         */
        defineDefaultDoGet: function (searchModel) {
            searchModel.doGet = function (input) { //Required pipeline to process this request
                let _self = this;
                return new Promise((resolve, reject) => {
                    try {
                        let getQuery = _.merge({}, _self.searchEngine.getOptions().getOptions || {});
                        getQuery = _.merge(getQuery, input.options || {});
                        getQuery = _.merge(getQuery, {
                            index: _self.indexDef.indexName.toLowerCase(),
                            id: input.query.id
                        });
                        _self.LOG.debug('Executing get command with options');
                        _self.LOG.debug(getQuery);
                        (searchModel.invokeClient || module.exports.default.invokeClient)
                            .call(searchModel, _self.searchEngine.getConnection(), 'get', getQuery)
                            .then(resolve, reject);
                    } catch (error) {
                        reject(error);
                    }
                });
            };
        },

        /**
         * Installs the default document search operation.
         */
        defineDefaultDoSearch: function (searchModel) { //Required pipeline to process this request
            searchModel.doSearch = function (input) {
                let _self = this;
                return new Promise((resolve, reject) => {
                    try {
                        let searchQuery = _.merge({}, _self.searchEngine.getOptions().searchOptions || {});
                        searchQuery = _.merge(searchQuery, (searchModel.searchOptionsQuery || module.exports.default.searchOptionsQuery)(input.searchOptions));
                        searchQuery = _.merge(searchQuery, input.options || {});
                        searchQuery = _.merge(searchQuery, {
                            index: _self.indexDef.indexName.toLowerCase()
                        });
                        if (input.normalizedSearchRequest) {
                            const normalized = input.normalizedSearchRequest;
                            const filters = Object.keys(normalized.filters).map(name => {
                                const value = normalized.filters[name];
                                return Array.isArray(value) ?
                                    { terms: { [name]: value } } :
                                    { term: { [name]: value } };
                            });
                            const lexicalQuery = {
                                bool: {
                                    must: [{
                                        multi_match: {
                                            query: normalized.text,
                                            fields: normalized.fields
                                        }
                                    }],
                                    filter: filters
                                }
                            };
                            searchQuery.size = normalized.size;
                            if (normalized.minimumScore !== undefined) {
                                searchQuery.min_score = normalized.minimumScore;
                            }
                            if (normalized.mode === 'LEXICAL' || normalized.mode === 'HYBRID') {
                                searchQuery.query = lexicalQuery;
                            }
                            if (normalized.mode === 'VECTOR' || normalized.mode === 'HYBRID') {
                                searchQuery.knn = {
                                    field: normalized.vectorField,
                                    query_vector: normalized.vector,
                                    k: normalized.size,
                                    num_candidates: Math.max(normalized.size * 10, 100),
                                    filter: filters
                                };
                            }
                        } else if (input.q) {
                            searchQuery.q = input.q;
                        } else {
                            searchQuery.body = {
                                query: (searchModel.normalizeQuery || module.exports.default.normalizeQuery)(input.query)
                            };
                        }
                        _self.LOG.debug('Executing search command with options');
                        _self.LOG.debug(searchQuery);
                        (searchModel.invokeClient || module.exports.default.invokeClient)
                            .call(searchModel, _self.searchEngine.getConnection(), 'search', searchQuery)
                            .then(resolve).catch(reject);
                    } catch (error) {
                        reject(error);
                    }
                });
            };
        },

        /**
         * Maps Nodics searchOptions pagination into Elastic search parameters.
         *
         * @param {Object} searchOptions Provider-neutral search options.
         * @returns {Object} Elastic pagination options.
         */
        searchOptionsQuery: function (searchOptions) {
            let options = searchOptions || {};
            let output = {};
            let size = Number(options.pageSize || options.limit || 0);
            let pageNumber = Number(options.pageNumber || options.page || 1);
            if (Number.isInteger(size) && size > 0) output.size = size;
            if (Number.isInteger(size) && size > 0 && Number.isInteger(pageNumber) && pageNumber > 1) {
                output.from = (pageNumber - 1) * size;
            }
            return output;
        },

        /**
         * Installs the default document save operation.
         */
        defineDefaultDoSave: function (searchModel) {
            searchModel.doSave = function (input) {
                let _self = this;
                return new Promise((resolve, reject) => {
                    try {
                        let putQuery = _.merge({}, _self.searchEngine.getOptions().saveOptions || {});
                        putQuery = _.merge(putQuery, input.options || {});
                        putQuery = _.merge(putQuery, {
                            index: _self.indexDef.indexName.toLowerCase(),
                            document: input.model
                        });
                        if (input.model[_self.indexDef.idPropertyName]) {
                            putQuery.id = input.model[_self.indexDef.idPropertyName];
                        }
                        _self.LOG.debug('Executing save command with options');
                        _self.LOG.debug(putQuery);
                        (searchModel.invokeClient || module.exports.default.invokeClient)
                            .call(searchModel, _self.searchEngine.getConnection(), 'index', putQuery)
                            .then(resolve).catch(reject);
                    } catch (error) {
                        reject(error);
                    }
                });
            };
        },

        /**
         * Installs the default bulk operation.
         */
        defineDefaultDoBulk: function (searchModel) { //Required pipeline to process this request
            searchModel.doBulk = function (input) {
                let _self = this;
                return new Promise((resolve, reject) => {
                    try {
                        const index = _self.indexDef.indexName.toLowerCase();
                        const operations = input.models;
                        if (!Array.isArray(operations) || !operations.length)
                            throw new Error('Elasticsearch bulk action metadata is required');
                        for (let i = 0; i < operations.length; i++) {
                            const action = operations[i];
                            const names = Object.keys(action || {});
                            const name = names[0], metadata = action?.[name];
                            if (names.length !== 1 || !['index', 'create', 'update', 'delete'].includes(name) ||
                                !metadata || typeof metadata !== 'object' || Array.isArray(metadata) ||
                                (Object.hasOwn(metadata, '_index') && metadata._index !== index))
                                throw new Error('Elasticsearch bulk action must target the selected index');
                            if (name !== 'delete' && ++i >= operations.length)
                                throw new Error('Elasticsearch bulk document is required');
                        }
                        const bulkQuery = _.merge({}, _self.searchEngine.getOptions().bulkOptions, input.options);
                        delete bulkQuery.op_type;
                        delete bulkQuery.operations;
                        bulkQuery.index = index;
                        bulkQuery.body = operations;
                        _self.LOG.debug('Executing bulk command with options');
                        _self.LOG.debug(bulkQuery);
                        (searchModel.invokeClient || module.exports.default.invokeClient)
                            .call(searchModel, _self.searchEngine.getConnection(), 'bulk', bulkQuery)
                            .then(resolve, reject);
                    } catch (error) {
                        reject(error);
                    }
                });
            };
        },

        /**
         * Installs the default document update operation.
         */
        defineDefaultDoUpdate: function (searchModel) {
            searchModel.doUpdate = function (input) {
                let _self = this;
                return new Promise((resolve, reject) => {
                    try {
                        const updateQuery = _.merge({}, _self.searchEngine.getOptions().updateOptions, input.options);
                        updateQuery.index = _self.indexDef.indexName.toLowerCase();
                        updateQuery.body = input.data;
                        _self.LOG.debug('Executing update with options');
                        _self.LOG.debug(updateQuery);
                        (searchModel.invokeClient || module.exports.default.invokeClient)
                            .call(searchModel, _self.searchEngine.getConnection(), 'update', updateQuery)
                            .then(resolve, reject);
                    } catch (error) {
                        reject(error);
                    }
                });
            };
        },

        /**
         * Installs the default document removal operation.
         */
        defineDefaultDoRemove: function (searchModel) { //Required pipeline to process this request
            searchModel.doRemove = function (input) {
                let _self = this;
                return new Promise((resolve, reject) => {
                    try {
                        let removeQuery = _.merge({}, _self.searchEngine.getOptions().removeOptions || {});
                        removeQuery = _.merge(removeQuery, input.options || {});
                        removeQuery = _.merge(removeQuery, {
                            index: _self.indexDef.indexName.toLowerCase(),
                            id: input.query.id
                        });
                        _self.LOG.debug('Executing remove command with options');
                        _self.LOG.debug(removeQuery);
                        (searchModel.invokeClient || module.exports.default.invokeClient)
                            .call(searchModel, _self.searchEngine.getConnection(), 'delete', removeQuery)
                            .then(resolve, reject);
                    } catch (error) {
                        reject(error);
                    }
                });
            };
        },

        /**
         * Installs the default query-based removal operation.
         */
        defineDefaultDoRemoveByQuery: function (searchModel) { //Required pipeline to process this request
            searchModel.doRemoveByQuery = function (input) {
                let _self = this;
                return new Promise((resolve, reject) => {
                    try {
                        let removeQuery = _.merge({}, _self.searchEngine.getOptions().removeOptions || {});
                        removeQuery = _.merge(removeQuery, input.options || {});
                        removeQuery = _.merge(removeQuery, {
                            conflicts: removeQuery.conflicts || 'proceed',
                            index: _self.indexDef.indexName.toLowerCase(),
                            body: {
                                query: (searchModel.normalizeQuery || module.exports.default.normalizeQuery)(input.query)
                            }
                        });
                        _self.LOG.debug('Executing remove command with options');
                        _self.LOG.debug(removeQuery);
                        (searchModel.invokeClient || module.exports.default.invokeClient)
                            .call(searchModel, _self.searchEngine.getConnection(), 'deleteByQuery', removeQuery)
                            .then(resolve).catch(reject);
                    } catch (error) {
                        reject(error);
                    }
                });
            };
        },

        /**
         * Installs the default mapping retrieval operation.
         */
        defineDefaultGetSchema: function (searchModel) {  //Required pipeline to process this request
            searchModel.doGetSchema = function (input) {
                let _self = this;
                return new Promise((resolve, reject) => {
                    try {
                        let schemaQuery = _.merge({}, _self.searchEngine.getOptions().schemaGetOptions || {});
                        schemaQuery = _.merge(schemaQuery, input.options || {});
                        schemaQuery = _.merge(schemaQuery, {
                            index: _self.indexDef.indexName.toLowerCase()
                        });
                        (searchModel.invokeClient || module.exports.default.invokeClient)
                            .call(searchModel, _self.searchEngine.getConnection().indices, 'getMapping', schemaQuery)
                            .then(resolve).catch(reject);
                    } catch (error) {
                        reject(error);
                    }
                });
            };
        },

        /**
         * Installs the default mapping update operation.
         */
        defineDefaultUpdateSchema: function (searchModel) { //Required pipeline to process this request
            searchModel.doUpdateSchema = function (input) {
                let _self = this;
                return new Promise((resolve, reject) => {
                    try {
                        let schemaQuery = _.merge({}, _self.searchEngine.getOptions().schemaPutOptions || {});
                        schemaQuery = _.merge(schemaQuery, input.options || {});
                        schemaQuery = _.merge(schemaQuery, {
                            index: _self.indexDef.indexName.toLowerCase(),
                            properties: input.searchSchema.properties
                        });
                        (searchModel.invokeClient || module.exports.default.invokeClient)
                            .call(searchModel, _self.searchEngine.getConnection().indices, 'putMapping', schemaQuery)
                            .then(receipt => module.exports.default.confirmedIndexMutation(receipt, schemaQuery.index))
                            .then(resolve).catch(reject);
                    } catch (error) {
                        reject(error);
                    }
                });
            };
        },

        /**
         * Installs the default index removal operation.
         */
        defineDefaultRemoveIndex: function (searchModel) {
            searchModel.doRemoveIndex = function (input) {
                let _self = this;
                return new Promise((resolve, reject) => {
                    try {
                        let deleteQuery = _.merge({}, _self.searchEngine.getOptions().removeIndexOptions || {});
                        deleteQuery = _.merge(deleteQuery, input.options || {});
                        deleteQuery = _.merge(deleteQuery, {
                            index: _self.indexDef.indexName.toLowerCase()
                        });
                        (searchModel.invokeClient || module.exports.default.invokeClient)
                            .call(searchModel, _self.searchEngine.getConnection().indices, 'delete', deleteQuery)
                            .then(resolve).catch(reject);
                    } catch (error) {
                        reject(error);
                    }
                });
            };
        }
    }
};
