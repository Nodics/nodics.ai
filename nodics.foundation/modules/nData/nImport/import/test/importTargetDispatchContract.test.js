/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');

/**
 * @module import/test/importTargetDispatchContract
 * @description Verifies model import target dispatch sends schema imports to
 * generated database services and search imports to search operation services
 * while accepting normal search result response shapes.
 * @layer test
 * @owner import
 * @override Project modules may add target-specific import dispatch tests while
 * preserving the database/search target routing contract.
 */

global.UTILS = {
    ...require('../../../../nSearch/search/src/utils/utils'),
    isArray: Array.isArray,
    createModelName: function (schemaName) {
        return schemaName + 'Model';
    }
};

global.CLASSES = {
    DataImportError: class DataImportError extends Error {
        constructor(error, message, code) {
            super(message || (error && error.message) || error || code);
            this.code = code || (error && error.code) || error;
            this.errors = [];
        }
        add(error) {
            this.errors.push(error);
        }
    }
};

const serviceDefinition = require('../src/service/process/model/defaultModelImportProcessService');

if (!String.prototype.toUpperCaseFirstChar) {
    Object.defineProperty(String.prototype, 'toUpperCaseFirstChar', {
        value: function () {
            return this.charAt(0).toUpperCase() + this.slice(1);
        }
    });
}

function createService() {
    return Object.assign({}, serviceDefinition, {
        LOG: {
            debug: function () {},
            warn: function () {}
        }
    });
}

async function insertModel(request) {
    const service = createService();
    const response = {};
    await new Promise((resolve, reject) => {
        service.insertModel(request, response, {
            nextSuccess: function () {
                resolve(true);
            },
            error: function (_request, _response, error) {
                reject(error);
            }
        });
    });
    return response.success;
}

(async function () {
    let calls = [];
    global.NODICS = {
        isModuleActive: function () {
            return true;
        }
    };
    global.SERVICE = {
        DefaultCatalogService: {
            saveAll: function (request) {
                calls.push({
                    target: 'schema',
                    request: request
                });
                return Promise.resolve({
                    result: request.models.map(model => Object.assign({ persisted: true }, model))
                });
            }
        },
        DefaultSearchService: {
            doSave: function (request) {
                calls.push({
                    target: 'search',
                    request: request
                });
                return Promise.resolve({
                    code: 'SUC_SRCH_00000',
                    result: request.models.map(model => ({
                        code: model.code,
                        indexed: true
                    }))
                });
            }
        }
    };

    let schemaResult = await insertModel({
        tenant: 'electronics',
        options: { validate: true },
        searchOptions: { projection: { _id: 0 } },
        header: {
            query: { catalog: 'electronics' },
            options: {
                moduleName: 'catalog',
                schemaName: 'catalog',
                operation: 'saveAll',
                userGroups: ['catalogImporterUserGroup']
            }
        },
        dataModel: [
            { code: 'catalog-001' },
            { code: 'catalog-002' }
        ]
    });

    assert.deepStrictEqual(schemaResult.map(model => model.code), ['catalog-001', 'catalog-002']);
    assert.strictEqual(calls[0].target, 'schema');
    assert.strictEqual(calls[0].request.tenant, 'electronics');
    assert.deepStrictEqual(calls[0].request.authData.userGroups, ['catalogImporterUserGroup']);
    assert.deepStrictEqual(calls[0].request.query, { catalog: 'electronics' });
    assert.deepStrictEqual(calls[0].request.models.map(model => model.code), ['catalog-001', 'catalog-002']);

    delete global.SERVICE.DefaultCustomerService;
    let guardedCalls = [];
    let guardedImporter = createService();
    guardedImporter.ensureLocalSchemaService = function () {
        return Promise.resolve({
            saveAll: function (request) {
                guardedCalls.push(request);
                return Promise.resolve({ result: request.models });
            }
        });
    };
    guardedImporter.reconcileContentPackVersions = function (_request, schemaService, models) {
        assert(schemaService, 'Importer must pass the resolved schema service into reconciliation');
        return Promise.resolve(models);
    };
    let guardedResponse = {};
    await new Promise((resolve, reject) => {
        guardedImporter.insertModel({
            tenant: 'default',
            header: {
                query: { code: '$code' },
                options: {
                    moduleName: 'profile',
                    schemaName: 'customer',
                    operation: 'saveAll',
                    userGroups: ['adminGroup']
                }
            },
            dataModel: { code: 'guest' }
        }, guardedResponse, {
            nextSuccess: function () {
                resolve(true);
            },
            error: function (_request, _response, error) {
                reject(error);
            }
        });
    });
    assert.strictEqual(guardedResponse.success[0].code, 'guest');
    assert.strictEqual(guardedCalls[0].tenant, 'default');
    assert.deepStrictEqual(guardedCalls[0].authData.userGroups, ['adminGroup']);

    let profileModule = {
        rawSchema: {
            customer: {
                refSchema: {
                    password: {
                        enabled: true,
                        schemaName: 'password',
                        type: 'one'
                    }
                }
            },
            employee: {
                refSchema: {}
            },
            password: {
                refSchema: {}
            }
        },
        models: {
            default: {}
        }
    };
    global.NODICS = {
        getModule: function (moduleName) {
            return moduleName === 'profile' ? profileModule : undefined;
        },
        getModules: function () {
            return { profile: profileModule };
        },
        getModels: function (moduleName, tenant) {
            if (moduleName !== 'profile') return {};
            return profileModule.models[tenant] || {};
        }
    };
    global.SERVICE = {
        DefaultPipelineService: {
            start: function () {
                return Promise.resolve({ result: [] });
            }
        },
        DefaultDatabaseModelHandlerService: {
            buildModel: function (request) {
                profileModule.models[request.tntCode][UTILS.createModelName(request.schemaName)] = {
                    schemaName: request.schemaName,
                    rawSchema: profileModule.rawSchema[request.schemaName]
                };
                return Promise.resolve(true);
            }
        },
        DefaultDatabaseConfigurationService: {
            getTenantDatabase: function () {
                return {};
            }
        }
    };
    let runtimeImporter = createService();
    await runtimeImporter.ensureLocalSchemaService({
        tenant: 'default',
        header: {
            rawSchema: profileModule.rawSchema.customer,
            options: {
                moduleName: 'profile',
                schemaName: 'customer',
                operation: 'saveAll'
            }
        }
    });
    assert.strictEqual(typeof global.SERVICE.DefaultCustomerService.saveAll, 'function');
    assert.strictEqual(typeof global.SERVICE.DefaultPasswordService.saveAll, 'function');

    global.SERVICE.DefaultEmployeeService = {
        findByAPIKey: function () {
            return Promise.resolve({ code: 'apiAdmin' });
        }
    };
    await runtimeImporter.ensureLocalSchemaService({
        tenant: 'default',
        header: {
            rawSchema: profileModule.rawSchema.employee,
            options: {
                moduleName: 'profile',
                schemaName: 'employee',
                operation: 'saveAll'
            }
        }
    });
    assert.strictEqual(typeof global.SERVICE.DefaultEmployeeService.saveAll, 'function');
    assert.strictEqual(typeof global.SERVICE.DefaultEmployeeService.findByAPIKey, 'function');

    let locationModule = {
        rawSchema: {
            location: {
                refSchema: {
                    addressRef: {
                        enabled: true,
                        moduleName: 'profile',
                        schemaName: 'address',
                        type: 'one',
                        propertyName: 'code'
                    },
                    operatorEnterpriseRef: {
                        enabled: true,
                        moduleName: 'profile',
                        schemaName: 'enterprise',
                        type: 'one',
                        propertyName: 'code'
                    },
                    mediaRefs: {
                        enabled: true,
                        moduleName: 'media',
                        schemaName: 'media',
                        type: 'many',
                        propertyName: 'code'
                    }
                }
            }
        },
        models: {
            default: {}
        }
    };
    global.NODICS = {
        getModule: function (moduleName) {
            return moduleName === 'locationCore' ? locationModule : undefined;
        },
        getModules: function () {
            return { locationCore: locationModule };
        },
        getModels: function (moduleName, tenant) {
            return this.getModule(moduleName).models[tenant] || {};
        }
    };
    global.SERVICE.DefaultDatabaseModelHandlerService.buildModel = function (request) {
        locationModule.models[request.tntCode][UTILS.createModelName(request.schemaName)] = {
            schemaName: request.schemaName,
            rawSchema: locationModule.rawSchema[request.schemaName]
        };
        return Promise.resolve(true);
    };
    await runtimeImporter.ensureLocalSchemaService({
        tenant: 'default',
        dataModel: {
            code: 'LOC_SAMPLE_COLLECTION_CENTRE_YOU_AND_CO',
            addressRef: { moduleName: 'profile', schemaName: 'address', code: 'ADDR_SAMPLE_COLLECTION_CENTRE_YOU_AND_CO' },
            operatorEnterpriseRef: { moduleName: 'profile', schemaName: 'enterprise', code: 'NODICS_WASTE_MANAGEMENT_CO' },
            mediaRefs: []
        },
        header: {
            rawSchema: locationModule.rawSchema.location,
            options: {
                moduleName: 'locationCore',
                schemaName: 'location',
                operation: 'saveAll'
            }
        }
    });
    assert.strictEqual(typeof global.SERVICE.DefaultLocationService.saveAll, 'function');
    assert.strictEqual(global.SERVICE.DefaultAddressService, undefined);
    assert.strictEqual(global.SERVICE.DefaultMediaService, undefined);

    global.NODICS = {
        isModuleActive: function () {
            return true;
        }
    };
    global.SERVICE = {
        DefaultSearchService: {
            doSave: function (request) {
                calls.push({
                    target: 'search',
                    request: request
                });
                return Promise.resolve({
                    code: 'SUC_SRCH_00000',
                    result: request.models.map(model => ({
                        code: model.code,
                        indexed: true
                    }))
                });
            }
        }
    };

    let searchResult = await insertModel({
        tenant: 'electronics',
        moduleName: 'catalog',
        header: {
            options: {
                moduleName: 'catalog',
                indexName: 'product',
                operation: 'doSave',
                userGroups: ['searchImporterUserGroup']
            }
        },
        dataModel: [
            { code: 'product-001' },
            { code: 'product-002' }
        ]
    });

    assert.deepStrictEqual(searchResult, [
        { code: 'product-001', indexed: true },
        { code: 'product-002', indexed: true }
    ]);
    assert.strictEqual(calls[1].target, 'search');
    assert.strictEqual(calls[1].request.tenant, 'electronics');
    assert.strictEqual(calls[1].request.indexName, 'product');
    assert.strictEqual(calls[1].request.moduleName, 'catalog');
    assert.deepStrictEqual(calls[1].request.authData.userGroups, ['searchImporterUserGroup']);
    assert.deepStrictEqual(calls[1].request.model, { code: 'product-001' });
    assert.deepStrictEqual(calls[1].request.models, [
        { code: 'product-001' },
        { code: 'product-002' }
    ]);

    global.SERVICE.DefaultSearchService.doSave = function () {
        return Promise.resolve({
            errors: [
                { code: 'ERR_SRCH_00000', message: 'Search import failed' }
            ]
        });
    };

    try {
        await insertModel({
            tenant: 'electronics',
            header: {
                options: {
                    moduleName: 'catalog',
                    indexName: 'product',
                    operation: 'doSave',
                    userGroups: ['searchImporterUserGroup']
                }
            },
        dataModel: [
            { code: 'product-001' },
            { code: 'product-002' }
        ]
    });
        assert.fail('Expected search import errors to reject');
    } catch (error) {
        assert.strictEqual(error.code, 'ERR_SRCH_00000');
    }

    const request = { tenant: 'test-tenant', header: { options: {
        moduleName: 'catalog', indexName: 'product', operation: 'doSave', userGroups: ['searchImporterUserGroup']
    } }, dataModel: [{ code: 'example' }] };
    const valid = { code: 'SUC_SRCH_00000', result: [{ indexed: true }] };
    for (const invalid of [{ ...valid, success: false }, { ...valid, code: 'SUC_SRCH_00001' },
        { ...valid, result: [] }, { ...valid, result: [{ acknowledged: false }] },
        { ...valid, result: [{ body: { error: true } }] }]) {
        global.SERVICE.DefaultSearchService.doSave = async () => invalid;
        await assert.rejects(insertModel(request), { code: 'ERR_IMP_00001' });
    }
    global.SERVICE.DefaultSearchService.doSave = async () => valid;
    const stopped = new Error('completed observer');
    let second = 0;
    await assert.rejects(createService().insertModel(request, {}, {
        nextSuccess() { throw stopped; }, error() { second++; }
    }), error => error === stopped);
    assert.strictEqual(second, 0);

    console.log('Import target dispatch contract validated for schema and search targets');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
