/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.location/test/locationSchemaBoundaryContract.test
 * @description Verifies the registered Location schemas and their individual namespace boundaries.
 * @layer test
 * @owner nodics.location
 * @override Extend the nodics.location test fixtures and expectations when this owner contract changes.
 */

'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');

const locationRoot = path.resolve(__dirname, '..');
const moduleNames = [
    'locationCore',
    'locationType',
    'locationMap',
    'locationSearch',
    'locationDraft',
    'locationApproval',
    'locationProjection'
];

function loadNamespace(moduleName) {
    return require(path.join(locationRoot, 'modules', moduleName, 'src/schemas/schemas.js'))[moduleName];
}

function schemas() {
    return moduleNames.flatMap(moduleName => Object.entries(loadNamespace(moduleName)).map(([schemaName, schema]) => ({
        moduleName,
        schemaName,
        schema
    })));
}

function assertNoDomainTenantField(definition, label) {
    if (label === 'locationMap.locationMapUsage') {
        assert.strictEqual(definition.tenant?.type, 'string');
        assert.strictEqual(definition.tenant.required, false);
        assert.strictEqual(definition.publicApplicationSurfaceCodes.type, 'array');
    } else {
        assert.strictEqual(definition.tenant, undefined, `${label} must not use tenant as a business field`);
    }
    assert.strictEqual(definition.tenantCode, undefined, `${label} must not use tenantCode as a business field`);
}

function assertNoCoordinateArray(definition, label) {
    assert.strictEqual(definition.coordinates, undefined, `${label} must not store unlabeled coordinate arrays`);
    if (definition.latitude || definition.longitude) {
        assert(definition.latitude, `${label} latitude must be paired with longitude`);
        assert(definition.longitude, `${label} longitude must be paired with latitude`);
        assert.strictEqual(definition.latitude.type, 'number', `${label} latitude must be numeric`);
        assert.strictEqual(definition.longitude.type, 'number', `${label} longitude must be numeric`);
    }
}

function assertReference(schema, fieldName, targetModule, targetSchema, type = 'one') {
    assert.deepStrictEqual(schema.refSchema[fieldName], {
        enabled: true,
        moduleName: targetModule,
        schemaName: targetSchema,
        type,
        propertyName: 'code'
    });
}

schemas().forEach(item => {
    const label = `${item.moduleName}.${item.schemaName}`;
    assert.notStrictEqual(item.schemaName, 'locationAddress', 'Location must not create a duplicate address schema while Profile address owns reusable address fields');
    assert(item.schema.model, `${label} must be a persistent contract schema`);
    assertNoDomainTenantField(item.schema.definition, label);
    assertNoCoordinateArray(item.schema.definition, label);
});

const location = loadNamespace('locationCore').location.definition;
const locationSchema = loadNamespace('locationCore').location;
assert.strictEqual(location.latitude.required, true);
assert.strictEqual(location.longitude.required, true);
assert.strictEqual(location.addressRef.required, true);
assert.strictEqual(location.enterpriseRef.required, false);
assert.strictEqual(location.sourceRef.required, true);
assertReference(locationSchema, 'addressRef', 'profile', 'address');
assertReference(locationSchema, 'contactRefs', 'profile', 'contact', 'many');
assertReference(locationSchema, 'enterpriseRef', 'profile', 'enterprise');
assertReference(locationSchema, 'operatorEnterpriseRef', 'profile', 'enterprise');
assertReference(locationSchema, 'mediaRefs', 'media', 'media', 'many');

[
    'flatNo',
    'building',
    'street',
    'addressLine1',
    'addressLine2',
    'locality',
    'city',
    'state',
    'postalCode',
    'countryCode',
    'landmarkHint',
    'accessNotes',
    'verificationStatus',
    'displayPolicy'
].forEach(field => assert.strictEqual(location[field], undefined, `Location must not duplicate Profile address field ${field}`));

console.log('location schema boundary contract passed');
