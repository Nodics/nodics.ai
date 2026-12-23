/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/backofficeModuleBoundaryContract
 * @description Verifies the nodics.platform group and BackOffice capability metadata preserve the approved backend-only experience boundary and composition contract.
 * @layer test
 * @owner backoffice
 * @override Later project modules may activate or extend BackOffice, but must preserve the published runtime identity and backend-only boundary.
 */
const assert = require('assert');
const path = require('path');

const groupMetadata = require(path.resolve(__dirname, '../../../package.json'));
const moduleMetadata = require(path.resolve(__dirname, '../package.json'));

assert.strictEqual(groupMetadata.name, 'nodics.platform');
assert.strictEqual(groupMetadata.nodics.kind, 'group');
assert(groupMetadata.requiredModules.includes('backoffice'),
    'nodics.platform must compose the BackOffice capability');
assert.strictEqual(require('../../../../nodics.foundation/modules/nConfig/src/utils/utils').getNodicsMetadata(groupMetadata).runtime.web, false,
    'nodics.platform must remain backend/API-only');

assert.strictEqual(moduleMetadata.name, 'backoffice');
assert.strictEqual(moduleMetadata.nodics.kind, 'capability');
assert.strictEqual(moduleMetadata.nodics.runtime.router, true,
    'BackOffice must support backend API routes');
assert.strictEqual(require('../../../../nodics.foundation/modules/nConfig/src/utils/utils').getNodicsMetadata(moduleMetadata).runtime.web, false,
    'BackOffice must not become an in-core frontend/web module');
assert(moduleMetadata.nodics.owns.includes('service'));
assert(moduleMetadata.nodics.owns.includes('router'));
assert(moduleMetadata.nodics.owns.includes('schema'));
assert(moduleMetadata.nodics.owns.includes('test'));

console.log('BackOffice module boundary contract validated');
