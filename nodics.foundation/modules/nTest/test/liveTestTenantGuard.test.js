/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTest/test/liveTestTenantGuard
 * @description Verifies default and configured protected-tenant resolution plus explicit live-test override behavior.
 * @layer test
 * @owner nTest
 * @override Projects may add protected-tenant scenarios without weakening the default guard.
 */
const assert = require('assert');
const {
    collectTenantGuardFailures,
    getProtectedTenants
} = require('../src/service/tooling/defaultLiveTestTenantGuardService');

// @nodics-capability-behavior @nodics-area testing
assert.deepStrictEqual(getProtectedTenants({}), ['default']);
assert.deepStrictEqual(getProtectedTenants({
    NODICS_TEST_PROTECTED_TENANTS: 'default, master, production '
}), ['default', 'master', 'production']);

assert(collectTenantGuardFailures({
    tenant: undefined,
    env: {}
}).includes('NODICS_TEST_TENANT'));

assert.strictEqual(collectTenantGuardFailures({
    tenant: 'nodicsTest',
    env: {}
}).length, 0);

assert(collectTenantGuardFailures({
    tenant: 'default',
    env: {}
}).some(failure => failure.includes('dedicated test tenant')));

assert.strictEqual(collectTenantGuardFailures({
    tenant: 'default',
    env: {
        NODICS_TEST_ALLOW_PROTECTED_TENANT: 'true'
    }
}).length, 0);

// Run only the guard in a child so test arguments and settings cannot leak into other suites.
const { spawnSync } = require('node:child_process');
const runner = require.resolve('../src/service/tooling/defaultGeneratedAccessPolicyLiveTestRunnerService');
const guard = args => spawnSync(process.execPath, ['-e', 'require(process.argv[1]).validateGuard()', runner, ...args], {
    encoding: 'utf8',
    env: {
        NODICS_TEST_ENABLE_ACCESS_POLICY_LIVE: 'true', NODICS_TEST_TENANT: 'isolated',
        NODICS_TEST_ENTERPRISE: 'exercise', NODICS_TEST_POLICY_TENANT: 'isolated',
        NODICS_TEST_BASE_URL: 'https://invalid.example', NODICS_TEST_TOKEN: 'fixture'
    }
});
const scoped = guard(['--module=owner', '--schema=item']);
assert.equal(scoped.status, 0, scoped.stderr);
const incomplete = guard(['--module=owner']);
assert.equal(incomplete.status, 1);
assert.match(incomplete.stderr, /--module=<moduleName> and --schema=<schemaName>/);

console.log('Live generated test tenant guard validated');
