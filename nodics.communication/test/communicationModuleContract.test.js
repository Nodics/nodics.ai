/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.communication/test/communicationModuleContract.test
 * @description Checks dependencies and module identities across the Communication package tree.
 * @layer test
 * @owner nodics.communication
 * @override Extend the nodics.communication test fixtures and expectations when this owner contract changes.
 */
'use strict';
const assert = require('assert'); const pkg = require('../package.json');
assert.strictEqual(pkg.name, 'nodics.communication'); assert.strictEqual(pkg.index, '89.99'); assert.deepStrictEqual(pkg.requiredModules, ['commsSchema', 'commsCore', 'commsVerification', 'localCommsProvider', 'smtpCommsProvider', 'smsCommsProvider', 'commsApi']); assert(!pkg.requiredModules.includes('engagementComms'));
console.log('Communication module composition contract validated');
