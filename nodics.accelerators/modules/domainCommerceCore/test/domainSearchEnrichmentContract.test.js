/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module domainCommerceCore/test/domainSearchEnrichmentContract.test
 * @description Covers the case “Apparel contributes customer-safe Product projection fields”.
 * @layer test
 * @owner domainCommerceCore
 * @override Add project-specific cases in the contributing module’s test suite.
 */
'use strict';
const assert = require('node:assert/strict'); const test = require('node:test');
const apparel = require('../../agora/modules/agoraCatalog/src/service/defaultApparelProductSearchEnrichmentService'); const apparelProjection = require('../../agora/modules/agoraCatalog/src/service/defaultApparelProductProjectionService');
const productReader = require('../../../../nodics.commerce/modules/baseCommerce/modules/product/src/service/defaultProductSearchEnrichmentService');

test('Apparel contributes customer-safe Product projection fields', async t => {
  const previous = { SERVICE: global.SERVICE, CONFIG: global.CONFIG };
  t.after(() => Object.assign(global, previous));
  const request = { tenant: 'default', authData: { tenant: 'default' } };
  const reader = rows => ({ get: async ({tenant, authData, query}) => {
    assert.equal(tenant, request.tenant);
    assert.equal(authData, request.authData);
    const result = rows.filter(row => Object.entries(query).every(([key, value]) => row[key] === value));
    return { code: 'SUC_FIND_00000', count: result.length, result };
  } });
  const active = { tenant: request.tenant, status: 'ACTIVE' };
  global.CONFIG = { get: key => key === 'defaultPageSize' ? 20 : undefined };
  global.SERVICE = {
    DefaultProductSearchEnrichmentService: productReader,
    DefaultApparelStyleService: reader([{ ...active, code: 'style', productCode: 'dress', sizeSystemCode: 'ALPHA' }]),
    DefaultApparelVariantProfileService: reader([{ ...active, code: 'variant', productCode: 'dress', variantCode: 'dress-s', sizeCode: 'S', colourCode: 'red' }]),
    DefaultApparelProductProjectionService: apparelProjection,
  };
  assert.equal((await apparel.enrich(request, { product: { code: 'dress' } })).apparel.options[0].sizeCode, 'S');
});
