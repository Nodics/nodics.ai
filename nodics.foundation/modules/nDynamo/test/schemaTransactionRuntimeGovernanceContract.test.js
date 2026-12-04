/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nDynamo/test/schemaTransactionRuntimeGovernanceContract
 * @description Verifies runtime schema configuration exposes and validates the nDatabase transaction contract.
 * @layer test
 * @owner dynamo
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the dynamo owner checks.
 */
const assert = require('assert');
global.ENUMS = {
    ClassType: {
        SERVICE: { key: 'SERVICE' },
        FACADE: { key: 'FACADE' },
        CONTROLLER: { key: 'CONTROLLER' },
        UTILS: { key: 'UTILS' }
    }
};
const schemas = require('../src/schemas/schemas');
const interceptors = require('../src/interceptors/interceptors');
const service = require('../src/service/interceptors/defaultSchemaConfigurationSaveInterceptorService');

assert(schemas.dynamo.schemaConfiguration.definition.cache);
assert(schemas.dynamo.schemaConfiguration.definition.transaction);
assert.strictEqual(
    interceptors.validateTransactionSchemaConfiguration.handler,
    'DefaultSchemaConfigurationSaveInterceptorService.validateTransactionConfiguration'
);

const saveDefaults = require('../../nDatabase/database/src/service/procs/save/defaultModelSaveInitializerService');
const pipeline = require('../../nDatabase/database/src/pipelines/pipelines').modelSaveInitializerPipeline;
assert.equal(pipeline.nodes.applyDefaultValues.success, 'removeVirtualProperties');
assert.equal(pipeline.nodes.removeVirtualProperties.success, 'applyPreInterceptors');
assert(Object.values(interceptors).every(interceptor => interceptor.active === true));
global.CLASSES = { NodicsError: class extends Error {
    constructor(code, message) { super(message); this.code = code; }
} };

let validated;
global.SERVICE = {
    DefaultDatabaseSchemaHandlerService: {
        validateTransactionConfiguration: input => {
            validated = input;
            return input.schema;
        }
    }
};

(async () => {
    const schema = schemas.dynamo.schemaConfiguration;
    const owner = { ...saveDefaults, LOG: { debug() {} } };
    const save = async (groups, options) => {
        const request = { tenant: 'dedicated', model: { accessGroups: groups }, schemaModel: {
            rawSchema: { ...schema, schemaOptions: { dedicated: options || {} } }
        } };
        owner.applyDefaultValues(request, {}, { nextSuccess() {}, error(req, res, error) { throw error; } });
        await service.assignDefaultAccessGroup(request);
        return request.model.accessGroups;
    };
    const defaults = await save(undefined);
    assert.deepStrictEqual(defaults, { employeeUserGroup: 2 });
    defaults.employeeUserGroup = 0;
    assert.deepStrictEqual(await save(undefined), { employeeUserGroup: 2 });
    const overrides = { defaultValues: { accessGroups: { reviewer: 1 } } };
    assert.deepStrictEqual(await save(undefined, overrides), { reviewer: 1 });
    const explicit = { supervisor: 2 };
    assert.strictEqual(await save(explicit, overrides), explicit);
    assert.deepStrictEqual(await save({}), {});
    for (const invalid of [[], false, 0, 'employeeUserGroup']) {
        await assert.rejects(save(invalid), error => error.code === 'ERR_SYS_00001');
    }
    await service.validateTransactionConfiguration({
        model: {
            moduleName: 'aiProviders',
            code: 'aiTokenBudget',
            transaction: { enabled: true, sideEffects: 'none' }
        }
    }, {});
    assert.strictEqual(validated.moduleName, 'aiProviders');
    assert.strictEqual(validated.schemaName, 'aiTokenBudget');
    console.log('Runtime schema transaction governance contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
