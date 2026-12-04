/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');

/**
 * @module database/test/ModelsRemoveUpdateInitializerPipelineContractTest
 * @description Verifies generated remove and update pipelines validate mutation
 * targets safely, understand current database affected-count result shapes, and
 * keep optional recursive/deep behavior guarded.
 * @layer test
 * @owner database
 * @override Project modules may add layer-specific remove/update pipeline tests
 * while preserving the framework mutation lifecycle contracts validated here.
 */

global.UTILS = {
    isBlank: function (value) {
        return !value || Object.keys(value).length === 0;
    },
    isObject: function (value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    }
};
global.CLASSES = {
    NodicsError: class NodicsError extends Error {
        constructor(error, message, code) {
            super(message || (error && error.message) || error || code);
            this.code = code || error;
        }
    }
};
global.SERVICE = {};

const removeService = require('../src/service/procs/remove/defaultModelsRemoveInitializerService');
const updateService = require('../src/service/procs/update/defaultModelsUpdateInitializerService');

function attachLog(service) {
    service.LOG = {
        debug: function () {},
        warn: function () {},
        error: function () {}
    };
}

attachLog(removeService);
attachLog(updateService);

function createRequest() {
    return {
        tenant: 'electronics',
        authData: {},
        schemaModel: {
            moduleName: 'catalog',
            schemaName: 'product',
            rawSchema: {
                cache: {
                    enabled: true
                }
            }
        }
    };
}

function assertRemoveValidationError(requestPatch) {
    return new Promise((resolve, reject) => {
        removeService.validateRequest(Object.assign(createRequest(), requestPatch), {}, {
            nextSuccess: function () {
                reject(new Error('Invalid remove request should not continue'));
            },
            error: function (request, response, error) {
                try {
                    assert.strictEqual(error.code, 'ERR_DEL_00003');
                    resolve(true);
                } catch (assertionError) {
                    reject(assertionError);
                }
            }
        });
    });
}

function assertUpdateValidationError(requestPatch) {
    return new Promise((resolve, reject) => {
        updateService.validateRequest(Object.assign(createRequest(), requestPatch), {}, {
            nextSuccess: function () {
                reject(new Error('Invalid update request should not continue'));
            },
            error: function (request, response, error) {
                try {
                    assert.strictEqual(error.code, 'ERR_UPD_00003');
                    resolve(true);
                } catch (assertionError) {
                    reject(assertionError);
                }
            }
        });
    });
}

function assertRemoveBuildQueryFromIds() {
    let request = Object.assign(createRequest(), {
        ids: ['64ef00000000000000000001']
    });
    global.SERVICE.DefaultDatabaseConfigurationService = {
        toObjectId: function (schemaModel, id) {
            return 'object:' + id;
        }
    };
    return new Promise((resolve, reject) => {
        removeService.buildQuery(request, {}, {
            nextSuccess: function () {
                try {
                    assert.deepStrictEqual(request.query, {
                        _id: {
                            $in: ['object:64ef00000000000000000001']
                        }
                    });
                    resolve(true);
                } catch (error) {
                    reject(error);
                }
            },
            error: function (req, res, error) {
                reject(error);
            }
        });
    });
}

// A passive pipeline extension preserves resolved work, while an active cascade is stopped before any write.
for (const deepRemove of [true, { children:true }]) {
    const request = Object.assign(createRequest(),{options:{deepRemove},query:{code:'fixture'}});
    const errors=[];
    const process = {nextSuccess:assert.fail,error:(_request,_response,error)=>errors.push(error.code)};
    removeService.validateRequest(request,{},process);
    removeService.executeQuery(request,{},process);
    assert.deepEqual(errors,['ERR_DEL_00003','ERR_DEL_00003']);
}
for (const deepRemove of [undefined,false,{}, {children:false}]) {
    let advanced=0;
    removeService.validateRequest(Object.assign(createRequest(),{options:{deepRemove},query:{code:'fixture'}}),{},
        {nextSuccess:()=>advanced++,error:assert.fail});
    assert.equal(advanced,1);
}

function assertModernAffectedCountsTriggerCacheInvalidation() {
    let calls = [];
    global.SERVICE.DefaultCacheService = {
        invalidateResource: function (options) {
            calls.push(options);
            return Promise.resolve(true);
        }
    };
    let removeResponse = {
        success: {
            result: {
                deletedCount: 2
            }
        }
    };
    let updateResponse = {
        success: {
            result: {
                modifiedCount: 1
            }
        }
    };
    return new Promise((resolve, reject) => {
        removeService.invalidateRouterCache(createRequest(), removeResponse, {
            nextSuccess: function () {
                resolve(true);
            },
            error: function (req, res, error) {
                reject(error);
            }
        });
    }).then(() => {
        return new Promise((resolve, reject) => {
            removeService.invalidateItemCache(createRequest(), removeResponse, {
                nextSuccess: function () {
                    resolve(true);
                },
                error: function (req, res, error) {
                    reject(error);
                }
            });
        });
    }).then(() => {
        return new Promise((resolve, reject) => {
            updateService.invalidateRouterCache(createRequest(), updateResponse, {
                nextSuccess: function () {
                    resolve(true);
                },
                error: function (req, res, error) {
                    reject(error);
                }
            });
        });
    }).then(() => {
        return new Promise((resolve, reject) => {
            updateService.invalidateItemCache(createRequest(), updateResponse, {
                nextSuccess: function () {
                    resolve(true);
                },
                error: function (req, res, error) {
                    reject(error);
                }
            });
        });
    }).then(() => {
        assert.deepStrictEqual(calls.map(call => call.cacheType), ['router', 'schema', 'router', 'schema']);
    });
}

async function assertWorkflowMutationReply() {
    const db = require('../src/service/schema/defaultSchemaUtilityService');
    const pipelines = require('../src/pipelines/pipelines');
    const workflow = require('../../../nbpm/src/service/interceptors/defaultWorkflowActivityInterceptorService');
    const association = require('../../../nbpm/src/service/interceptors/defaultSaveWorkflow2SchemaInterceptorService');
    const terminal = require('../../../nPipeline/src/service/pipeline/defaultPipelineService');
    attachLog(terminal);
    global.SERVICE.DefaultPipelineService = terminal;
    const stages = [
        ['modelsRemoveInitializerPipeline', removeService, workflow.createWorkflowCode],
        ['modelsUpdateInitializerPipeline', updateService, association.returnModifiedItems],
    ];
    for (const [name, start, collectImages] of stages) {
        assert.equal(pipelines[name].nodes.successEnd.handler, 'DefaultSchemaUtilityService.finishMutation');
        assert.equal(pipelines[name].nodes.handleError.handler, 'DefaultSchemaUtilityService.finishMutationError');
        for (const supplied of [false, true, undefined]) {
            const options = supplied === undefined ? undefined : Object.freeze({returnModified: supplied});
            const request = {...createRequest(), options, query: {code: 'record'}, model: {active:false}};
            request.schemaModel.workflows = {review: {}};
            const response = {};
            start.validateRequest(request, response, {nextSuccess() {}, error: assert.fail});
            await collectImages(request, response);
            assert.equal(request.options.returnModified, true);
            Object.freeze(request.options);
            const internal = { modifiedCount: 1, models: [{workflow: {refId: 'private-record'}}] };
            response.success = { code: 'SUCCESS', result: internal };
            const publicReply = await new Promise(resolve => db.finishMutation(request, response, {
                resolve, getPipelineName: () => name, getPipelineId: () => 'test',
            }));
            assert.equal(Object.hasOwn(publicReply.result, 'models'), supplied !== false);
            assert.equal(publicReply.result.modifiedCount, 1);
            assert.equal(internal.models[0].workflow.refId, 'private-record');
            if (supplied === false) {
                assert.equal(request.options.returnModified, false);
                await collectImages(request, response);
                Object.freeze(request.options);
                const cause = new Error('original owner refusal');
                response.error = cause;
                let refused;
                global.CLASSES.NodicsError.enrich = error => error;
                db.finishMutationError(request, response, { getPipelineName: () => name, getPipelineId: () => 'test',
                    reject: error => { refused = error; } });
                assert.equal(refused, cause);
                assert.equal(request.options.returnModified, false);
            }
        }
    }
    const ignored = {...createRequest(), ignoreWorkflowEvent:true, options:{returnModified:false}};
    ignored.schemaModel.workflows = {review: {}};
    await workflow.createWorkflowCode(ignored, {});
    assert.equal(ignored.options.returnModified, false);
}

function assertOptionalFlagsAreGuarded() {
    let removeResponse = {
        success: {
            result: {
                deletedCount: 1,
                models: [{ code: 'product-001' }]
            }
        }
    };
    let updateResponse = {
        success: {
            result: {
                modifiedCount: 1,
                models: [{ code: 'product-001' }]
            }
        }
    };
    return new Promise((resolve, reject) => {
        removeService.populateSubModels(createRequest(), removeResponse, {
            nextSuccess: function () {
                resolve(true);
            },
            error: function (req, res, error) {
                reject(error);
            }
        });
    }).then(() => {
        return new Promise((resolve, reject) => {
            removeService.handleDeepRemove(createRequest(), removeResponse, {
                nextSuccess: function () {
                    resolve(true);
                },
                error: function (req, res, error) {
                    reject(error);
                }
            });
        });
    }).then(() => {
        return new Promise((resolve, reject) => {
            updateService.populateSubModels(createRequest(), updateResponse, {
                nextSuccess: function () {
                    resolve(true);
                },
                error: function (req, res, error) {
                    reject(error);
                }
            });
        });
    });
}

assertRemoveValidationError({ query: {} }).then(() => {
    return assertRemoveValidationError({ ids: 'not-array' });
}).then(() => {
    return assertUpdateValidationError({ query: {}, model: { code: 'product-001' } });
}).then(() => {
    return assertUpdateValidationError({ query: { code: 'product-001' }, model: [] });
}).then(() => {
    return assertRemoveBuildQueryFromIds();
}).then(() => {
    assert.strictEqual(removeService.getAffectedCount({ deletedCount: 2 }), 2);
    assert.strictEqual(updateService.getAffectedCount({ modifiedCount: 3 }), 3);
    assert.strictEqual(updateService.getAffectedCount({ result: { nModified: 4 } }), 4);
    return assertModernAffectedCountsTriggerCacheInvalidation();
}).then(() => {
    return assertOptionalFlagsAreGuarded();
}).then(() => {
    return assertWorkflowMutationReply();
}).then(() => {
    console.log('Models remove and update initializer pipeline contracts validated');
}).catch(error => {
    console.error(error);
    process.exit(1);
});
