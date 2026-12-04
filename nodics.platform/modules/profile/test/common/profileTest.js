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
 * @module profile/test/common
 * @description Exercises the registered Profile tenant guard through layered test discovery.
 * @owner profile
 * @layer test
 * @override Place a project-specific fixture in the project test tree and import it from the tests that require it.
 */
module.exports = {
    profileTestSuite: {
        options: {
            description: 'Profile tenant authority',
            type: 'utest'
        },
        tenantAccess: {
            options: { description: 'Protect tenant lifecycle authority' },
            publicFilters: {
                description: 'allows an ordinary tenant code filter',
                /** Accepts a public tenant code filter during a normal Profile search. */
                test: function () {
                    assert.equal(SERVICE.DefaultTenantProvisioningGuardService.protectRead({ query: { code: 'example' } }), true);
                }
            }
        }
    }
};
