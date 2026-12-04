/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');
const path = require('path');
const _ = require('lodash');

/**
 * @module import/test/initDataActivationEnvironmentGovernance
 * @description Checks the nImport defaults and environment admission of a sealed Local release,
 * then verifies that Profile bootstrap identity records require an admitted credential source.
 * @layer test
 * @owner import
 * @override A project can contribute a release with its own environment scope. The selected
 * destination and Profile bootstrap credentials remain subject to their owner checks.
 */

const repositoryRoot = path.resolve(__dirname, '../../../../../../');
const importProperties = require('../config/properties');
const authDefaults = require('../../../../nAuth/config/properties').authSecurity;
const profileAuthDefaults = require('../../../../../../nodics.platform/modules/profile/config/properties').authSecurity;
const createReleasePorts = require('./helpers/releaseExecution');
const releaseRoot = path.join(__dirname, 'fixtures/incrementalAcceptance');
const releaseManifest = require('./fixtures/incrementalAcceptance/data/manifest.json');
const sourceOwner = { name: releaseManifest.module, path: releaseRoot };
const targetOwner = { name: 'import', path: path.resolve(__dirname, '..'), rawSchema: require('../src/schemas/schemas').import };
const testCredentials = {
    source: 'test',
    adminPassword: 'test-admin-password-12345',
    servicePassword: 'test-service-password-12345',
    serviceApiKey: 'test-service-api-key-value-12345678901234567890'
};
const profileEmployeeDataPath = path.join(repositoryRoot, 'nodics.platform/modules/profile/data/init-v001/records/user/defaultEmployeeData.js');

function config(values) {
    // Bootstrap identity policy belongs to Profile; exercise the normal layered
    // owner configuration rather than expecting Foundation to define it.
    const effective = _.merge({ authSecurity: _.merge({}, authDefaults, profileAuthDefaults) }, values || {});
    return {
        /**
         * Resolves one fixture-backed configuration value.
         *
         * @param {string} key Configuration key.
         * @returns {*} Configured value.
         */
        get: function (key) {
            return effective[key];
        }
    };
}

function loadProfileBootstrapEmployees(activeConfig) {
    delete require.cache[profileEmployeeDataPath];
    global.CONFIG = activeConfig;
    try {
        const services = path.join(path.dirname(profileEmployeeDataPath), '../identityBootstrap/preservedServiceEmployeeData.js');
        delete require.cache[require.resolve(services)];
        return { ...require(profileEmployeeDataPath), ...require(services) };
    } finally {
        delete require.cache[profileEmployeeDataPath];
        delete global.CONFIG;
    }
}

const defaultReleasePolicy = importProperties.data.dataReleases;

assert.deepStrictEqual(defaultReleasePolicy.allowedContractVersions, [1, 2]);
assert.strictEqual(defaultReleasePolicy.types.init.enabled, true);
assert.strictEqual(defaultReleasePolicy.types.init.operatorExecution, true);
assert.strictEqual(defaultReleasePolicy.types.core.enabled, true);
assert.strictEqual(defaultReleasePolicy.types.core.operatorExecution, true);
assert.strictEqual(defaultReleasePolicy.types.sample.enabled, true);
assert.strictEqual(defaultReleasePolicy.types.sample.operatorExecution, true);

// Exercise the registered release, its real model target and its declared environment scope.
for (const environmentClass of ['LOCAL', 'DEVELOPMENT', 'QA', 'PREPROD', 'PRODUCTION']) {
    const ports = createReleasePorts({ modules: { [sourceOwner.name]: sourceOwner, import: targetOwner }, environmentClass });
    const release = ports.service.discoverManifestRelease({ moduleName: sourceOwner.name, sectionCode: 'incrementalAcceptance' }, 'sample');
    assert.strictEqual(release.selectionPolicy, 'EXPLICIT');
    assert.deepStrictEqual(release.environmentScope, ['LOCAL']);
    assert.strictEqual(release.invalidManifest, undefined);
    if (environmentClass === 'LOCAL') {
        assert.strictEqual(ports.service.validateDestination(release), true);
    } else {
        assert.throws(() => ports.service.validateDestination(release), {
            code: 'ERR_IMP_00004',
            message: 'Data release is not permitted for environment ' + environmentClass
        });
    }
    assert.strictEqual(ports.imports.length, 0);
    assert.strictEqual(ports.installations.length, 0);
}

assert.throws(() => loadProfileBootstrapEmployees(config({})), /Bootstrap identity source/,
    'Mandatory profile bootstrap employees must not materialize without governed bootstrap identity');

assert.throws(() => loadProfileBootstrapEmployees(config({
    bootstrapIdentity: testCredentials
})), /Local bootstrap identity sources are disabled/,
'Local bootstrap identity must not be usable with protected auth defaults');

const employees = loadProfileBootstrapEmployees(config({
    authSecurity: {
        compatibility: {
            allowLocalBootstrapIdentity: true
        }
    },
    bootstrapIdentity: testCredentials
}));
assert.strictEqual(employees.record0.code, 'admin');
assert.strictEqual(employees.record0.password.password, 'test-admin-password-12345');
assert.strictEqual(employees.record1.code, 'apiAdmin');
assert.strictEqual(employees.record1.apiKey, 'test-service-api-key-value-12345678901234567890');

console.log('Init-data activation and environment governance validated');
