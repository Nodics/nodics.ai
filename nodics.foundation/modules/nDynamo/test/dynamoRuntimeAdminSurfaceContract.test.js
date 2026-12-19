/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nDynamo/test/dynamoRuntimeAdminSurfaceContract
 * @description Verifies nDynamo exposes only the intended runtime administration API surfaces and keeps activation request/log governance records internal to services.
 * @layer test
 * @owner dynamo
 * @override Projects may add custom runtime governance APIs in later modules, but the base nDynamo surface must keep dynamic class routes secured and canonical schema operations separate from explicit activation commands.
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

const routerConfig = require('../src/router/routers');
const schemas = require('../src/schemas/schemas').dynamo;

const classRoutes = routerConfig.dynamo.classOperations;
Object.keys(classRoutes).forEach(routeCode => {
    assert.strictEqual(classRoutes[routeCode].secured, true, routeCode + ' must be secured');
    assert.deepStrictEqual(classRoutes[routeCode].accessGroups, ['userGroup'], routeCode + ' must keep the base access group');
    assert.strictEqual(classRoutes[routeCode].controller, 'DefaultClassConfigurationController');
});

assert.strictEqual(schemas.classConfiguration.router.enabled, false, 'historical bodies are outside generic CRUD');
assert.strictEqual(classRoutes.updateClass.active, false);
assert.strictEqual(classRoutes.executeClass.active, false);
assert.strictEqual(schemas.routerConfiguration.router.enabled, true, 'routerConfiguration is a generated runtime admin API');
assert.strictEqual(schemas.schemaConfiguration.router.enabled, true, 'schemaConfiguration is a generated runtime admin API');
assert.strictEqual(schemas.pipeline.router.enabled, true, 'pipeline is a generated runtime admin API');
assert.strictEqual(schemas.schemaAccessPolicy.router.enabled, true, 'schemaAccessPolicy is a generated runtime admin API');
assert.strictEqual(schemas.configurationActivationRequest.router.enabled, false, 'activation intent and claims must use the governed lifecycle, never generic CRUD');
assert.strictEqual(schemas.configurationActivationRequest.cache.enabled, false);
assert.strictEqual(schemas.configurationActivationRequest.indexes.individual.activationRequestIdentity.options.unique, true);
for (const name of ['configurationActivationLog']) {
    assert.strictEqual(schemas[name].router.enabled, true, name + ' participates in secured canonical schema operations');
    assert.deepStrictEqual(schemas[name].router.groups, { schemaOperations: true }, name + ' excludes unrelated generated route groups');
}

[
    'routerConfiguration',
    'schemaConfiguration',
    'pipeline',
    'schemaAccessPolicy',
    'configurationActivationRequest',
    'configurationActivationLog'
].forEach(schemaName => {
    assert.deepStrictEqual(schemas[schemaName].tenants, ['default'], schemaName + ' must stay tenant-scoped to the control-plane tenant by default');
});

assert(schemas.configurationActivationRequest.definition.configurationDigest, 'activation request must preserve property-payload integrity binding');
assert(schemas.configurationActivationLog.definition.previousSnapshot, 'activation log must preserve rollback previous snapshot');
assert(schemas.configurationActivationLog.definition.nextSnapshot, 'activation log must preserve activation next snapshot');

console.log('Dynamo runtime admin surface contract validated');
