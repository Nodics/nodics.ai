/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const assert = require('node:assert/strict');

/**
 * @module profile/test/local
 * @description Exercises the registered Profile tenant guard through layered test discovery.
 * @owner profile
 * @layer test
 * @override Place a project-specific fixture in the project test tree and import it from the tests that require it.
 */
module.exports = {
    profileTestSuite: {
        options: {
            description: 'Profile tenant authority',
            type: 'ntest'
        },
        tenantAccess: {
            options: { description: 'Protect tenant lifecycle authority' },
            protectedFilters: {
                description: 'denies an ordinary request for private namespace authority',
                /** Rejects an unprivileged filter on the private database namespace. */
                test: function () {
                    const request = { query: { 'properties.database.tenantNamespace': { $exists: true } } };
                    assert.throws(() => SERVICE.DefaultTenantProvisioningGuardService.protectRead(request),
                        error => error.code === 'ERR_PROFILE_TENANT_PROVISIONING_HELD');
                }
            }
        }
    }
};
