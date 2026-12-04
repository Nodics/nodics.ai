/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');

/**
 * @module database/test/ModelSaveInitializerPipelineContractTest
 * @description Verifies the single-model save pipeline validates model shape,
 * handles tenant schema option gaps, stops after validator failures, and keeps
 * optional recursive response population safe for bulk-save delegation.
 * @layer test
 * @owner database
 * @override Project modules may add layer-specific single-save pipeline tests
 * while preserving the framework save lifecycle contracts validated here.
 */

global._ = require('lodash');
global.UTILS = {
    isArray: Array.isArray,
    isObject: function (value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    },
    isBlank: function (value) {
        return !value || Object.keys(value).length === 0;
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

const singleSaveService = require('../src/service/procs/save/defaultModelSaveInitializerService');

singleSaveService.LOG = {
    debug: function () {},
    error: function () {},
    warn: function () {}
};

function createRequest(model) {
    return {
        tenant: 'electronics',
        model: model,
        schemaModel: {
            rawSchema: {
                schemaOptions: {}
            }
        }
    };
}

function assertValidationError(model) {
    return new Promise((resolve, reject) => {
        singleSaveService.validateModel(createRequest(model), {}, {
            nextSuccess: function () {
                reject(new Error('Invalid single-save model should not continue'));
            },
            error: function (request, response, error) {
                try {
                    assert.strictEqual(error.code, 'ERR_SAVE_00003');
                    resolve(true);
                } catch (assertionError) {
                    reject(assertionError);
                }
            }
        });
    });
}

function assertNoTenantOptionsDoNotFail() {
    return new Promise((resolve, reject) => {
        let request = createRequest({ code: 'product-001' });
        singleSaveService.applyDefaultValues(request, {}, {
            nextSuccess: function () {
                try {
                    assert.deepStrictEqual(request.model, { code: 'product-001' });
                    resolve(true);
                } catch (error) {
                    reject(error);
                }
            },
            error: function (req, res, error) {
                reject(error);
            }
        });
    }).then(() => {
        return new Promise((resolve, reject) => {
            let request = createRequest({ code: 'product-002' });
            singleSaveService.applyValidators(request, {}, {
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

function assertRawSchemaDefaultsApplyBeforeSave() {
    let now = new Date('2026-09-07T00:00:00.000Z');
    global.SERVICE.DefaultPropertyInitialValueProviderService = {
        getCurrentTimestamp: function () {
            return now;
        }
    };
    let request = createRequest({ code: 'product-raw-defaults', active: false });
    request.schemaModel.rawSchema = {
        definition: {
            active: { type: 'bool', default: true },
            created: { type: 'date', default: 'DefaultPropertyInitialValueProviderService.getCurrentTimestamp' },
            updated: { type: 'date', default: 'DefaultPropertyInitialValueProviderService.getCurrentTimestamp' },
            revision: { type: 'int', default: 0 }
        },
        schemaOptions: {
            electronics: {
                defaultValues: {
                    revision: 1
                }
            }
        }
    };
    return new Promise((resolve, reject) => {
        singleSaveService.applyDefaultValues(request, {}, {
            nextSuccess: function () {
                try {
                    assert.strictEqual(request.model.active, false);
                    assert.strictEqual(request.model.created, now);
                    assert.strictEqual(request.model.updated, now);
                    assert.strictEqual(request.model.revision, 1);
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

async function assertSuppliedScalarValuesUseTheSchemaPolicy() {
    const observed = [];
    global.SERVICE.DefaultScalarValidatorService = { validate: value => observed.push(value) };
    const request = createRequest({ enabled: false, count: 0, title: '', optional: null });
    const properties = ['enabled', 'count', 'title', 'optional', 'missing'];
    request.schemaModel.rawSchema.schemaOptions[request.tenant] = {
        validators: Object.fromEntries(properties.map(key => [key, 'DefaultScalarValidatorService.validate']))
    };
    let completed = 0;
    await singleSaveService.applyValidators(request, {}, {
        nextSuccess: () => { completed++; },
        error: (_req, _res, error) => { throw error; }
    });
    assert.strictEqual(completed, 1);
    assert.deepStrictEqual(observed, [false, 0, '']);
}

async function assertPendingValidatorSettlesBeforeTheNextField() {
    let finish;
    const result = new Promise(resolve => { finish = resolve; });
    const calls = [];
    global.SERVICE.DefaultAsyncValidatorService = {
        first: () => { calls.push('first'); return result; },
        second: async () => { calls.push('second'); throw new Error('Value rejected'); }
    };
    const request = createRequest({ first: 0, second: false });
    request.schemaModel.rawSchema.schemaOptions[request.tenant] = { validators: {
        first: 'DefaultAsyncValidatorService.first', second: 'DefaultAsyncValidatorService.second'
    } };
    const completion = singleSaveService.applyValidators(request, {}, {
        nextSuccess: () => calls.push('continued'),
        error: (_req, _res, error) => calls.push(error.code)
    });
    assert.deepStrictEqual(calls, ['first']);
    finish(true);
    await completion;
    assert.deepStrictEqual(calls, ['first', 'second', 'ERR_SAVE_00011']);
}

function assertVirtualFieldsFollowPopulatedReferences() {
    const owner = require('../src/service/virtual/defaultSchemaVirtualPropertiesHandlerService');
    const calls = [];
    const before = SERVICE.TestDisplayService;
    SERVICE.TestDisplayService = { label(row) { calls.push(row.code); return row.code; } };
    try {
        const records = [{ code: 'one' }, 'unpopulated', null, { code: 'two' }];
        const parent = { related: records, reference: 'identifier' };
        const nested = { label: 'TestDisplayService.label' };
        owner.populateVirtualProperties({ related: nested, reference: nested }, parent);
        assert.deepStrictEqual(calls, ['one', 'two']);
        assert.deepStrictEqual(records, [{ code: 'one', label: 'one' }, 'unpopulated', null, { code: 'two', label: 'two' }]);
        assert.strictEqual(parent.reference, 'identifier');
        assert.strictEqual(Object.hasOwn(records, 'label'), false);
    } finally {
        if (before === undefined) delete SERVICE.TestDisplayService;
        else SERVICE.TestDisplayService = before;
    }
}

function assertVirtualValuesAreAlwaysRemovedBeforeStorage() {
    const request = createRequest({ enabled: false, count: 0, title: '', optional: null,
        children: [null, { calculated: false, persisted: 0 }], keep: false });
    request.schemaModel.rawSchema.virtualProperties = {
        enabled: 'Display.flag', count: 'Display.count', title: 'Display.title', optional: 'Display.optional',
        missing: 'Display.missing', children: { calculated: 'Display.flag' }
    };
    let completed = 0;
    singleSaveService.removeVirtualProperties(request, {}, { nextSuccess: () => { completed++; } });
    assert.strictEqual(completed, 1);
    assert.deepStrictEqual(request.model, { children: [null, { persisted: 0 }], keep: false });
}

function assertValidatorFailureStopsPipeline() {
    let nextSuccessCalled = false;
    global.SERVICE.DefaultSkuValidatorService = {
        validate: function () {
            throw new Error('Invalid SKU');
        }
    };
    let request = {
        tenant: 'electronics',
        model: {
            sku: 'BAD-SKU'
        },
        schemaModel: {
            rawSchema: {
                schemaOptions: {
                    electronics: {
                        validators: {
                            sku: 'DefaultSkuValidatorService.validate'
                        }
                    }
                }
            }
        }
    };
    return new Promise((resolve, reject) => {
        singleSaveService.applyValidators(request, {}, {
            nextSuccess: function () {
                nextSuccessCalled = true;
            },
            error: function (req, res, error) {
                try {
                    assert.strictEqual(error.code, 'ERR_SAVE_00011');
                    assert.strictEqual(nextSuccessCalled, false);
                    resolve(true);
                } catch (assertionError) {
                    reject(assertionError);
                }
            }
        });
        setTimeout(() => {
            if (nextSuccessCalled) {
                reject(new Error('Validator failure must not continue pipeline'));
            }
        }, 0);
    });
}

function assertPopulateSubModelsAllowsMissingOptions() {
    return new Promise((resolve, reject) => {
        let request = createRequest({ code: 'product-003' });
        let response = {
            success: {
                result: {
                    code: 'product-003'
                }
            }
        };
        singleSaveService.populateSubModels(request, response, {
            nextSuccess: function () {
                resolve(true);
            },
            error: function (req, res, error) {
                reject(error);
            }
        });
    });
}

function assertCacheInvalidationCompletesBeforeSaveContinues() {
    let invalidationResolved = false;
    global.SERVICE.DefaultCacheService = {
        invalidateResource: function () {
            return new Promise(resolve => {
                setTimeout(() => {
                    invalidationResolved = true;
                    resolve(true);
                }, 5);
            });
        }
    };
    let request = createRequest({ code: 'product-004' });
    request.schemaModel.moduleName = 'catalog';
    request.schemaModel.schemaName = 'product';
    request.schemaModel.cache = { enabled: true };
    let response = { success: { result: request.model } };
    return new Promise((resolve, reject) => {
        singleSaveService.invalidateRouterCache(request, response, {
            nextSuccess: function () {
                try {
                    assert.strictEqual(invalidationResolved, true);
                    resolve(true);
                } catch (error) {
                    reject(error);
                }
            }
        });
    }).then(() => {
        invalidationResolved = false;
        return new Promise((resolve, reject) => {
            singleSaveService.invalidateItemCache(request, response, {
                nextSuccess: function () {
                    try {
                        assert.strictEqual(invalidationResolved, true);
                        resolve(true);
                    } catch (error) {
                        reject(error);
                    }
                }
            });
        });
    });
}

assertValidationError(undefined).then(() => {
    return assertValidationError([]);
}).then(() => {
    return assertNoTenantOptionsDoNotFail();
}).then(() => {
    return assertRawSchemaDefaultsApplyBeforeSave();
}).then(() => {
    return assertSuppliedScalarValuesUseTheSchemaPolicy();
}).then(() => {
    return assertPendingValidatorSettlesBeforeTheNextField();
}).then(() => {
    assertVirtualValuesAreAlwaysRemovedBeforeStorage();
    assertVirtualFieldsFollowPopulatedReferences();
    return assertValidatorFailureStopsPipeline();
}).then(() => {
    return assertPopulateSubModelsAllowsMissingOptions();
}).then(() => {
    return assertCacheInvalidationCompletesBeforeSaveContinues();
}).then(() => {
    console.log('Model save initializer pipeline contract validated');
}).catch(error => {
    console.error(error);
    process.exit(1);
});

// The owner still verifies the row's actual code, partition and business fields.
require('node:test')('single insert results distinguish an original affirmative row from uncertain operation evidence', () => {
    const { confirmedGeneratedInsertRow } = require('../src/utils/utils');
    const assert = require('node:assert/strict');
    const row = { code: 'one', tenant: 'retail' };
    assert.equal(confirmedGeneratedInsertRow({ code: 'SUC_SAVE_00000', result: row }), row);
    for (const value of [
        { code: 'SUC_UPD_00000', result: row }, { code: 'SUC_SAVE_00000', result: [row] },
        { code: 'SUC_SAVE_00000', data: {}, result: row }, { code: 'SUC_SAVE_00000', failed: true, result: row },
        { code: 'SUC_SAVE_00000', result: { ...row, writeConcernError: {} } },
        { code: 'SUC_SAVE_00000', result: { ...row, acknowledged: false } },
        { code: 'SUC_SAVE_00000', result: { ...row, writeErrors: [1] } }
    ]) assert.equal(confirmedGeneratedInsertRow(value), undefined);
});
