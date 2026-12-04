/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module nodics.foundation/modules/nSearch/elastic/src/service/schema/defaultElasticSearchSchemaHandlerService
 * @description Implements nSearch default elastic search schema handler service business behavior and extension logic.
 * @layer service
 * @owner elastic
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

     * Runs pre-processing logic for pare from schema.

     *

     * @param {*} moduleName Method input.

     * @param {*} schemaName Method input.

     * @param {*} isSubSchema Method input.

     * @param {*} processed Method input.

     * @returns {*} Method result.

     */

    prepareFromSchema: function (moduleName, schemaName, isSubSchema, processed = [], tenant) {
        let _self = this;
        let searchSchema = {};
        try {
            let moduleObject = NODICS.getModule(moduleName);
            let searchConfig = CONFIG.get('search', tenant);
            if (moduleObject && moduleObject.rawSchema && moduleObject.rawSchema[schemaName]) {
                let rawSchema = moduleObject.rawSchema[schemaName];
                if (rawSchema.tenants != null && (!Array.isArray(rawSchema.tenants) || !rawSchema.tenants.includes(tenant))) return searchSchema;
                const ancestors = processed.concat(schemaName);
                if (isSubSchema || (rawSchema.search && rawSchema.search.enabled && !UTILS.isBlank(rawSchema.definition))) {
                    _self.LOG.debug('  Collecting data from schema: ' + schemaName);
                    searchSchema = _.merge({}, rawSchema.search || {});
                    searchSchema.indexName = searchSchema.indexName || schemaName;
                    searchSchema.typeName = searchSchema.typeName || searchSchema.indexName;
                    searchSchema.idPropertyName = searchSchema.idPropertyName || 'code';
                    searchSchema.moduleName = moduleName;
                    searchSchema.schemaName = schemaName;
                    searchSchema.properties = {};
                    Object.keys(rawSchema.definition).forEach(name => {
                        let propDef = rawSchema.definition[name];
                        if (propDef.searchOptions && !UTILS.isBlank(propDef.searchOptions) && propDef.searchOptions.enabled) {
                            let propName = propDef.searchOptions.name || name;
                            searchSchema.properties[propName] = _.cloneDeep(propDef.searchOptions);
                            searchSchema.properties[propName].name = searchSchema.properties[propName].name || name;
                            searchSchema.properties[propName].index ??= 'not_analyzed';
                            searchSchema.properties[propName].weight ??= searchConfig.defaultPropertyWeight;
                            searchSchema.properties[propName].sequence ??= searchConfig.defaultPropertySequence;
                            const reference = rawSchema.refSchema?.[name];
                            const property = searchSchema.properties[propName];
                            property.type ||= searchConfig.dataTypeMap[propDef.type] || searchConfig.dataTypeMap.default;
                            if (reference?.searchEnabled === true && reference.enabled !== false &&
                                (!reference.moduleName || reference.moduleName === moduleName) && !ancestors.includes(reference.schemaName)) {
                                const nested = _self.prepareFromSchema(moduleName, reference.schemaName, true, ancestors, tenant);
                                if (nested.properties && !UTILS.isBlank(nested.properties)) {
                                    property.type = 'nested';
                                    property.properties = nested.properties;
                                }
                            }
                        }
                    });
                }
            } else {
                _self.LOG.warn('Configuration is not proper for module: ' + moduleName + ' and schema: ' + schemaName);
            }
        } catch (error) {
            throw new CLASSES.SearchError(error, 'While collecting properties from module: ' + moduleName + ' and schema: ' + schemaName);
        }
        return searchSchema;
    },

    /**

     * Runs pre-processing logic for pare from definitions.

     *

     * @param {*} moduleName Method input.

     * @param {*} tntCode Method input.

     * @param {*} source Method input.

     * @param {*} target Method input.

     * @param {*} typeName Method input.

     * @returns {*} Method result.

     */

    prepareFromDefinitions: function (moduleName, tntCode, source, target, typeName) {
        let _self = this;
        try {
            return _self.mergeIndexMetaData(moduleName, tntCode, source, target, typeName);
        } catch (error) {
            throw new CLASSES.SearchError(error, 'Failed while loading search schema from schema definitions');
        }
    },

    /**

     * Retrieves search schema from database information.

     *

     * @param {*} moduleName Method input.

     * @param {*} tntCode Method input.

     * @param {*} source Method input.

     * @param {*} target Method input.

     * @param {*} typeName Method input.

     * @returns {*} Method result.

     */

    loadSearchSchemaFromDatabase: function (moduleName, tntCode, source, target, typeName) {
        let _self = this;
        try {
            return _self.mergeIndexMetaData(moduleName, tntCode, source, target, typeName);
        } catch (error) {
            throw new CLASSES.SearchError(error, 'Failed while loading search schema from schema definitions from database');
        }
    },

    /**

     * Executes merge index meta data behavior.

     *

     * @param {*} moduleName Method input.

     * @param {*} tntCode Method input.

     * @param {*} source Method input.

     * @param {*} target Method input.

     * @param {*} typeName Method input.

     * @returns {*} Method result.

     */

    mergeIndexMetaData: function (moduleName, tntCode, source, target, typeName) {
        const searchConfig = CONFIG.get('search', tntCode);
        const definition = _.merge({}, target, source);
        definition.indexName = definition.indexName || typeName;
        definition.typeName = definition.typeName || typeName || definition.indexName;
        definition.idPropertyName = definition.idPropertyName || 'code';
        if (moduleName || definition.moduleName) {
            definition.moduleName = definition.moduleName || moduleName;
        }
        if (definition.properties && !UTILS.isBlank(definition.properties)) {
            Object.entries(definition.properties).forEach(([propName, property]) => {
                property.enabled ??= false;
                property.name = property.name || propName;
                property.type = property.type || 'text';
                property.index ??= 'not_analyzed';
                property.weight ??= searchConfig.defaultPropertyWeight;
                property.sequence ??= searchConfig.defaultPropertySequence;
            });
        }
        return definition;
    },

    /**

     * Runs pre-processing logic for pare type schema.

     *

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    prepareTypeSchema: function (options) {
        return new Promise((resolve, reject) => {
            let schemaDef = {
                properties: {}
            };
            let toMapping = function (propObj) {
                let mapping = { type: propObj.type || 'text' };
                ['dynamic', 'fields', 'properties', 'analyzer', 'search_analyzer', 'normalizer', 'format'].forEach(key => {
                    if (propObj[key] !== undefined) mapping[key] = propObj[key];
                });
                if (propObj.enabled !== undefined && mapping.type === 'object') mapping.enabled = propObj.enabled;
                if (typeof propObj.index === 'boolean' && !['object', 'nested'].includes(mapping.type)) mapping.index = propObj.index;
                if (mapping.properties && !UTILS.isBlank(mapping.properties)) {
                    mapping.properties = Object.fromEntries(
                        Object.entries(mapping.properties).map(([name, property]) => [name, toMapping(property)])
                    );
                }
                return mapping;
            };
            let properties = Object.keys(options.indexDef.properties);
            if (options.indexDef.properties && properties.length > 0) {
                for (let count = 0; count < properties.length; count++) {
                    let propName = properties[count];
                    let propObj = options.indexDef.properties[propName];
                    schemaDef.properties[propName] = toMapping(propObj);
                }
            }
            resolve(schemaDef);
        });
    }
};
