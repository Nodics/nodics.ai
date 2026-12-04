/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nTest/test/schemaTestGeneratorEffectiveSchema
 * @description Builds and executes tests from the selected receiver's effective schema, including inherited model fields.
 * @owner nTest
 * @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('node:child_process');
const buildUtils = require('../../nConfig/src/utils/utils');

// @nodics-capability-behavior @nodics-area testing
if (!String.prototype.toUpperCaseEachWord) {
    String.prototype.toUpperCaseEachWord = function () {
        return String(this).replace(/(^|_)([a-z])/g, function (match, prefix, character) {
            return character.toUpperCase();
        });
    };
}

global.UTILS = {
    /** Omits the license banner from generated test-only fixtures. */
    getCopywriteComment: function () {
        return '';
    },
    /** Matches empty schema values accepted by the generator. */
    isBlank: function (value) {
        return value === undefined || value === null || value === '' ||
            (Array.isArray(value) && value.length === 0) ||
            (typeof value === 'object' && Object.keys(value).length === 0);
    },
    /** Removes a generated fixture subtree under the temporary receiver. */
    removeDir: function (dirPath) {
        fs.rmSync(dirPath, { recursive: true, force: true });
    }
};

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-generated-schema-test-'));
const profileModulePath = path.join(tempRoot, 'profile');
const projectModulePath = path.join(tempRoot, 'projectLocal');
fs.mkdirSync(profileModulePath, { recursive: true });
fs.mkdirSync(projectModulePath, { recursive: true });

let materialized;
global.NODICS = {
    getGeneratedArtifactPath: type => type === 'test' ? path.join(projectModulePath, 'test', 'gen') :
        path.join(projectModulePath, 'src', type, 'gen'),
    /** Returns the selected Profile or project definition for this fixture. */
    getModule: function (moduleName) {
        if (moduleName === 'profile') {
            return {
                path: profileModulePath,
                rawSchema: materialized,
                metaData: {
                    name: 'profile',
                    prefix: 'profile'
                }
            };
        }
        if (moduleName === 'projectLocal') {
            return {
                path: projectModulePath,
                metaData: {
                    name: 'projectLocal',
                    prefix: 'projectLocal'
                }
            };
        }
        return undefined;
    }
};

global.SERVICE = {
    DefaultDatabaseConfigurationService: {
        /** Returns the two owner schema fragments passed to the materializer. */
        getRawSchema: function () {
            return {
                profile: {
                    tenant: {
                        model: true,
                        service: {
                            enabled: true
                        },
                        router: {
                            enabled: false
                        },
                        properties: {
                            projectSpecificProperty: {
                                type: 'string'
                            }
                        }
                    }
                }
            };
        }
    }
};

const generator = require('../src/service/generator/defaultSchemaTestGeneratorService');

generator.buildGeneratedTests().then(async () => {
    const generatedProfileTest = path.join(projectModulePath, 'test', 'gen', 'schema', 'profile', 'tenantSchemaContract.test.js');
    const generatedProjectTest = path.join(projectModulePath, 'test', 'gen', 'schema', 'tenantSchemaContract.test.js');

    assert(fs.existsSync(generatedProfileTest), 'Effective profile.tenant schema test should be generated under the selected server and logical owner');
    assert(!fs.existsSync(generatedProjectTest), 'Logical profile schema test should not be generated under the physical project module');

    const generatedContent = fs.readFileSync(generatedProfileTest, 'utf8');
    for (const tag of ['@generated', '@module generated/test/profile/tenantSchemaContract', '@description ', '@layer test', '@owner profile', '@schema tenant', '@override '])
        assert(generatedContent.includes(tag), tag);

    assert(generatedContent.includes('"moduleName": "profile"'));
    assert(generatedContent.includes('"schemaName": "tenant"'));

    const run = () => spawnSync(process.execPath, [generatedProfileTest], { encoding: 'utf8' });
    assert.notEqual(run().status, 0, 'A generated assertion must fail until the compiled services exist');
    const artifacts = [];
    for (const type of ['service', 'facade', 'controller']) {
        const directory = NODICS.getGeneratedArtifactPath(type);
        const postfix = type[0].toUpperCase() + type.slice(1);
        const file = path.join(directory, 'DefaultTenant' + postfix + '.js');
        fs.mkdirSync(directory, { recursive: true });
        const source = buildUtils.getGeneratedDocumentation({
            postFix: postfix, moduleName: 'profile', schemaName: 'tenant', modelName: 'Tenant',
        }, 'Tenant' + postfix) + 'module.exports = {};\n';
        fs.writeFileSync(file, source);
        artifacts.push(file);
    }
    assert.equal(run().status, 0);
    const facade = fs.readFileSync(artifacts[1], 'utf8');
    fs.writeFileSync(artifacts[1], facade.replace('@owner profile', '@owner other'));
    assert.notEqual(run().status, 0, 'Another owner cannot satisfy a generated model expectation');
    fs.writeFileSync(artifacts[1], facade);
    materialized = { tenant: { model: true, service: { enabled: false }, router: { enabled: false } } };
    await generator.buildGeneratedTests();
    assert.notEqual(run().status, 0, 'A later disabling layer must detect stale generated model services');
    for (const file of artifacts) fs.unlinkSync(file);
    assert.equal(run().status, 0);

    const ownerRouters = require('../../nRouter/src/router/routers');
    SERVICE.DefaultFilesLoaderService = { loadRouterFiles: () => ownerRouters };
    materialized = { tenant: { model: true, service: { enabled: true }, router: { enabled: true, alias: 'TenantAlias' } } };
    await generator.buildGeneratedTests();
    const generated = (type, suffix) => path.join(projectModulePath, 'test', 'gen', type, 'profile', 'tenant' + suffix + '.test.js');
    const api = generated('api', 'ApiContract'), reads = generated('apiScenario', 'ApiScenario'), crud = generated('crud', 'CrudScenario');
    const spec = file => JSON.parse(fs.readFileSync(file, 'utf8').match(/const expected = ([\s\S]*?);\n\nassert/)[1]);
    assert.equal(spec(api).alias, 'tenantalias');
    assert(fs.existsSync(crud));
    assert(spec(reads).scenarios.every(scenario => scenario.route.operation !== 'bulk'));
    assert.notEqual(spawnSync(process.execPath, [api]).status, 0, 'API contract must detect absent compiled model artifacts');
    materialized.tenant.router.groups = { schemaOperations: true };
    await generator.buildGeneratedTests();
    const { schemaRouteDefinitions } = require('../../nRouter/test/routerContractTestUtils');
    const actual = schemaRouteDefinitions('profile', 'tenant', materialized.tenant, ownerRouters);
    assert.deepEqual(spec(api).routes.map(route => [route.key, route.method, route.operation]),
        actual.map(route => [route.key, route.method, route.operation]));
    assert(!fs.existsSync(crud), 'A receiver with no verification read cannot run a destructive lifecycle');
    materialized.tenant.router.target = 'missingPeer';
    await generator.buildGeneratedTests();
    for (const file of [api, reads, crud]) assert(!fs.existsSync(file), 'Retired receiver route artifact: ' + file);
    fs.rmSync(tempRoot, { recursive: true, force: true });
    console.log('Schema test generator effective schema ownership validated');
}).catch(error => {
    fs.rmSync(tempRoot, { recursive: true, force: true });
    throw error;
});
