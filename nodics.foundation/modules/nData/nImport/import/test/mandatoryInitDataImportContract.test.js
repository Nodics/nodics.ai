/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const _ = require('lodash');
const authDefaults = require('../../../../nAuth/config/properties').authSecurity;
const profileSecurity = require('../../../../../../nodics.platform/modules/profile/config/properties').authSecurity;

/**
 * @module import/test/mandatoryInitDataImportContract
 * @description Verifies mandatory profile bootstrap records and proves that init imports preserve selected modules, tenant scope, init type, and diagnostics through processing.
 * @layer test
 * @owner import
 * @override Projects may extend mandatory bootstrap catalogs through module-owned init headers and data while preserving tenant-scoped lifecycle behavior.
 */

global.CONFIG = {
    get: function (key) {
        if (key === 'defaultTenant') return 'default';
        if (key === 'data') return { dataDirName: 'temp' };
        if (key === 'bootstrapIdentity') return {
            source: 'test',
            adminPassword: 'test-admin-password-12345',
            servicePassword: 'test-service-password-12345',
            serviceApiKey: 'test-service-api-key-value-12345678901234567890'
        };
        if (key === 'authSecurity') return _.merge({}, authDefaults, profileSecurity, {
            compatibility: { allowLocalBootstrapIdentity: true }
        });
        return undefined;
    }
};
global.NODICS = {
    getServerPath: function () { return '/tmp/nodics-server'; }
};

const repoRoot = path.resolve(__dirname, '../../../../../../');
const enterpriseHeader = require(path.join(repoRoot, 'nodics.platform/modules/profile/data/init-v001/headers/identityBootstrap/preservedEnterpriseHeader'));
const groupHeader = require(path.join(repoRoot, 'nodics.platform/modules/profile/data/init-v001/headers/identity/profileUserGroupHeader'));
const userHeader = require(path.join(repoRoot, 'nodics.platform/modules/profile/data/init-v001/headers/identityBootstrap/preservedUsersHeader'));
const enterpriseData = require(path.join(repoRoot, 'nodics.platform/modules/profile/data/init-v001/records/enterprise/defaultEnterpriseData'));
const tenantData = require(path.join(repoRoot, 'nodics.platform/modules/profile/data/init-v001/records/enterprise/defaultTenantsData'));
const groupData = require(path.join(repoRoot, 'nodics.platform/modules/profile/data/init-v001/records/identity/profileUserGroupData'));
const userData = {
    ...require(path.join(repoRoot, 'nodics.platform/modules/profile/data/init-v001/records/user/defaultEmployeeData')),
    ...require(path.join(repoRoot, 'nodics.platform/modules/profile/data/init-v001/records/identityBootstrap/preservedServiceEmployeeData'))
};
const importService = require('../src/service/import/defaultImportService');
const diagnostics = require('../src/service/diagnostics/defaultImportDiagnosticsService');

assert.strictEqual(enterpriseHeader.profile.defaultEnterprise.options.enabled, true);
assert.deepStrictEqual(enterpriseHeader.profile.defaultEnterprise.options.tenants, ['default']);
assert.strictEqual(enterpriseHeader.profile.defaultTenants.options.schemaName, 'tenant');
assert.deepStrictEqual(enterpriseHeader.profile.defaultTenants.options.tenants, ['default']);
assert.strictEqual(groupHeader.profile.profileUserGroup.options.schemaName, 'userGroup');
assert.strictEqual(groupHeader.profile.profileUserGroup.options.operation, 'ensureReferenceAll');
assert.strictEqual(userHeader.profile.defaultEmployee.options.schemaName, 'employee');
assert.strictEqual(userHeader.profile.defaultEmployee.options.operation, 'ensureBootstrapAll');
assert.strictEqual(enterpriseHeader.profile.defaultEnterprise.options.operation, 'ensureBootstrapAll');
assert.strictEqual(enterpriseData.record0.code, 'default');
assert.strictEqual(tenantData.record0.code, 'default');
assert.deepStrictEqual(
    fs.readdirSync(path.join(repoRoot, 'nodics.platform/modules/profile/data/init-v001/records/enterprise'))
        .filter(fileName => fileName.startsWith('defaultTenantsData'))
        .sort(),
    ['defaultTenantsData.js'],
    'Default tenant init data must have one authoritative source file'
);
assert(Object.values(groupData).some(group => group.code === 'serviceAccountUserGroup'));
assert(Object.values(userData).some(user => user.code === 'apiAdmin' && user.principalType === 'service'));

let initializedRequest;
let processedRequest;
global.SERVICE = {
    DefaultImportDiagnosticsService: diagnostics,
    DefaultPipelineService: {
        start: function (pipelineName, request) {
            if (pipelineName === 'systemDataImportInitializerPipeline') {
                request.outputPath = { rootPath: '/private-fixture/original-output' };
                initializedRequest = request;
                request.importRun = {
                    runId: 'mandatory_init_run',
                    startedAt: new Date().toISOString(),
                    dataType: request.dataType,
                    tenant: request.tenant,
                    modules: [].concat(request.modules),
                    summary: {}, failures: [], validationErrors: []
                };
                return Promise.resolve({ code: 'SUC_IMP_READY' });
            }
            if (pipelineName === 'processDataImportPipeline') {
                processedRequest = request;
                return Promise.resolve({ processed: true });
            }
            return Promise.reject(new Error('Unexpected pipeline: ' + pipelineName));
        }
    }
};

(async function () {
    const result = await importService.importInitData({
        tenant: 'nodicsTest',
        modules: ['profile', 'BlueBoundary']
    });
    assert.strictEqual(initializedRequest.dataType, 'init');
    assert.deepStrictEqual(initializedRequest.modules, ['profile', 'BlueBoundary']);
    assert.strictEqual(processedRequest.tenant, 'nodicsTest');
    assert.strictEqual(processedRequest.inputPath.dataType, 'init');
    assert.strictEqual(processedRequest.importRun.runId, 'mandatory_init_run');
    assert.strictEqual(result.importRun.status, 'COMPLETED');
    console.log('Mandatory init-data import contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
