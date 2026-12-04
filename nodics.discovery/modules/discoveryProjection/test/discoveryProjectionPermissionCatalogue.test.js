/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';

/**
 * @module discoveryProjection/test/discoveryProjectionPermissionCatalogue
 * @description Checks the fixed service permissions and their reference-only import.
 * @layer test
 * @owner discoveryProjection
 * @override Extend coverage alongside authorized internal operations.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const routes = require('../src/router/routers').discoveryProjection;
const records = Object.values(require('../data/init-v001/records/identity/discoveryProjectionPermissionData'));

test('every fixed internal operation has an exact Projection-owned permission definition', () => {
    const operations = Object.values(routes).flatMap(group => Object.values(group));
    assert(operations.length > 0, 'The projection owner must register its fixed operation routes');
    for (const operation of operations) {
        assert.equal(typeof operation.permission, 'string');
        assert(operation.permission.length > 0);
        assert.equal(operation.secured, true);
        assert.deepEqual(operation.authTokenTypes, ['service']);
    }
    const required = [...new Set(operations.map(operation => operation.permission))].sort();
    assert.deepEqual(records.map(record => record.code).sort(), required);
    assert(records.every(record => record.active === true && record.ownerModule === 'discoveryProjection'));
});

test('permission import preserves governed records and does not grant runtime access', () => {
    const entry = require('../data/init-v001/headers/identity/discoveryProjectionPermissionHeader')
        .profile.discoveryProjectionPermission;
    assert.equal(entry.options.operation, 'ensureReferenceAll');
    assert.equal(entry.options.schemaName, 'permission');
    assert.deepEqual(entry.options.tenants, ['default']);
    assert(records.length > 0);
    for (const record of records) {
        assert.deepEqual(Object.keys(record).sort(), ['active', 'code', 'name', 'ownerModule']);
    }
});
