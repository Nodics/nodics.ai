/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module agoraCatalog/test/apparelProductContract.test
 * @description Covers the scenarios “Apparel owns separate records linked to Commerce Product” and “Apparel validates size-system, composition, and variant compatibility”.
 * @layer test
 * @owner agoraCatalog
 * @override Add project-specific cases in the contributing module’s test suite.
 */
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const schemas = require('../src/schemas/schemas').agoraCatalog;
const properties = require('../config/properties');
const validation = require('../src/service/defaultApparelProductValidationService');
const projection = require('../src/service/defaultApparelProductProjectionService');

test.beforeEach(() => { global.CONFIG = { get: key => properties[key] }; });

test('Apparel owns separate records linked to Commerce Product', () => {
    assert.deepEqual(Object.keys(schemas), ['apparelStyle', 'apparelVariantProfile', 'apparelSizeSystem', 'apparelFitProfile']);
    assert.equal(schemas.apparelStyle.definition.productCode.required, true);
    assert.equal(schemas.apparelVariantProfile.definition.variantCode.required, true);
    assert.equal(schemas.apparelStyle.schemaPolicies[0], 'tenantOwned');
});

test('Apparel validates size-system, composition, and variant compatibility', () => {
    const style = { productCode: 'dress', sizeSystemCode: 'ALPHA', materialComposition: [{ percentage: 70 }, { percentage: 30 }] };
    assert.deepEqual(validation.validateStyle(style), { valid: true, errors: [] });
    assert.equal(validation.validateStyle({ productCode: 'dress', sizeSystemCode: 'UNKNOWN' }).valid, false);
    assert.equal(validation.validateVariant({ productCode: 'dress', variantCode: 'dress-red-s', colourCode: 'red', sizeCode: 'S', sizeSystemCode: 'ALPHA' }, style, { sizeCodes: ['S', 'M'] }).valid, true);
    assert.deepEqual(validation.validateVariant({ productCode: 'dress', variantCode: 'bad', colourCode: 'red', sizeCode: 'XL', sizeSystemCode: 'EU' }, style, { sizeCodes: ['S'] }).errors,
        ['APPAREL_SIZE_SYSTEM_MISMATCH', 'APPAREL_SIZE_NOT_ALLOWED']);
});

test('Variant sizes require exact membership in the size-system list', () => {
    const variant = { productCode: 'coat', variantCode: 'coat-s', colourCode: 'blue', sizeCode: 'S', sizeSystemCode: 'ALPHA' };
    for (const sizeCodes of ['XS', { size: 'S' }, undefined, ['XS']]) {
        assert.deepEqual(validation.validateVariant(variant, undefined, { sizeCodes }).errors, ['APPAREL_SIZE_NOT_ALLOWED']);
    }
    assert.deepEqual(validation.validateVariant(variant, undefined, { sizeCodes: ['XS', 'S'] }).errors, []);
});

test('Apparel projection enriches Product without internal identities', () => {
    const result = projection.project({ status: 'ACTIVE', tenant: 'default', code: 'styleRecord', productCode: 'dress', brandCode: 'brand', sizeSystemCode: 'ALPHA' },
        [{ status: 'ACTIVE', code: 'profileRecord', variantCode: 'dress-red-s', colourCode: 'red', sizeCode: 'S' }]);
    assert.equal(result.apparel.brandCode, 'brand');
    assert.equal(result.apparel.options[0].variantCode, 'dress-red-s');
    assert.equal(result.apparel.tenant, undefined);
    assert.equal(result.apparel.options[0].code, undefined);
});

test('size-system records and verified composition use the accelerator owner', () => {
    assert.equal(properties.agoraCatalog.sizeSystems, undefined);
    assert.equal(properties.agoraCatalog.requireActiveStyleForProjection, undefined);
    const style = { tenant: 'dedicated', productCode: 'coat', sizeSystemCode: 'storeSizes' };
    const system = { tenant: 'dedicated', code: 'storeSizes', systemType: 'EU', status: 'ACTIVE' };
    assert.equal(validation.validateStyle(style, system, 'dedicated').valid, true);
    for (const invalid of [{ ...system, tenant: 'other' }, { ...system, status: 'DRAFT' }, { ...system, code: 'foreign' }])
        assert.equal(validation.validateStyle(style, invalid, 'dedicated').valid, false);
    for (const materialComposition of [false, [{}], [null], [{ percentage: -20 }, { percentage: 120 }]])
        assert.equal(validation.validateStyle({ ...style, materialComposition }, system, 'dedicated').valid, false);
    global.CONFIG = { get: (_key, tenant) => tenant === 'dedicated' ? { sizeSystems: ['UK'] } : {} };
    assert.equal(validation.validateStyle(style, system, 'dedicated').valid, false);
});


test('sealed Apparel display keeps only options that select every active published variant exactly once', async () => {
    const hook = require('../src/service/defaultApparelProductSearchEnrichmentService').catalogueDisplay;
    const input = { product: { enterpriseCode: 'shop' }, variants: [{ code: 'ivoryS' }, { code: 'blackL' }] };
    const rows = [{ variantCode: 'ivoryS', colourCode: 'ivory', sizeCode: 'S', privateField: 'omit' },
        { variantCode: 'blackL', colourCode: 'black', sizeCode: 'L' }];
    const read = values => hook.call({ enrich: async () => ({ apparel: { options: values } }) }, {}, input);
    await assert.rejects(hook.call({}, { enterpriseCode: 'other' }, input), /original Product Enterprise/);
    assert.deepEqual(await read(rows), { options: [rows[1], { variantCode: 'ivoryS', colourCode: 'ivory', sizeCode: 'S' }] });
    await assert.rejects(read(rows.slice(0,1)), /cover/);
    await assert.rejects(read([rows[0], { ...rows[1], variantCode: 'different' }]), /exact/);
    await assert.rejects(read([rows[0], { ...rows[0], variantCode: 'blackL' }]), /one variant/);
    assert.equal(await hook.call({ enrich: async () => ({}) }, {}, input), undefined);
});
