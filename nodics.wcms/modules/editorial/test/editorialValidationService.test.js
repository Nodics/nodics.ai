/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/test/editorialValidationService.test
 * @description Checks validation errors and readiness evaluation before an Editorial article can progress.
 * @layer test
 * @owner editorial
 * @override Extend the editorial test fixtures and expectations when this owner contract changes.
 */

const assert = require('assert');
global.SERVICE = {
        ...require('./helpers/editorialOwnerServices.js'),};
SERVICE.DefaultEditorialValidationService = require('../src/service/defaultEditorialValidationService');
SERVICE.DefaultEditorialReadinessService = require('../src/service/defaultEditorialReadinessService');
let article = { code: 'welcome', contentTypeCode: 'NEWS', internalName: 'Welcome', slug: 'welcome', siteCodes: ['main'], authorCodes: ['editor'], publishFrom: '2026-01-01', publishUntil: '2026-02-01' };
let localization = { articleCode: 'welcome', localeCode: 'en', title: 'Welcome', slug: 'welcome', body: { blocks: [{ type: 'paragraph', text: 'Welcome story.' }] }, status: 'READY' };
assert.equal(SERVICE.DefaultEditorialValidationService.validate(article, [localization], { requiredLocaleCodes: ['en'] }).valid, true);
assert.equal(SERVICE.DefaultEditorialReadinessService.evaluate(article, [localization], { requiredLocaleCodes: ['en'] }).status, 'READY');
assert.equal(SERVICE.DefaultEditorialReadinessService.evaluate(Object.assign({}, article, { authorCodes: [] }), [localization], {}).status, 'BLOCKED');
assert.equal(SERVICE.DefaultEditorialValidationService.validate(Object.assign({}, article, { publishUntil: '2025-01-01' }), [localization], {}).valid, false);
assert.equal(SERVICE.DefaultEditorialValidationService.validate(article, [{ ...localization, body: { blocks: [] } }], {}).valid, false);
assert.equal(SERVICE.DefaultEditorialValidationService.validate(article, [localization, { articleCode: 'welcome', localeCode: 'ar', status: 'DRAFT' }], { requiredLocaleCodes: ['en'] }).valid, true);
assert.equal(SERVICE.DefaultEditorialValidationService.validate(article, [localization, { articleCode: 'welcome', localeCode: 'ar', status: 'DRAFT' }], { requiredLocaleCodes: ['en', 'ar'] }).valid, false);

for (const field of ['publishFrom', 'publishUntil']) {
    const window = { ...article, publishFrom: null, publishUntil: null, [field]: 'unusable-date' };
    assert.equal(SERVICE.DefaultEditorialReadinessService.evaluate(window, [localization], {}).status, 'BLOCKED');
}
const foreign = { ...localization, articleCode: 'other' };
const result = SERVICE.DefaultEditorialValidationService.validate(article, [localization, foreign], {});
assert.equal(result.valid, false);
assert.ok(result.errors.some(error => error.field === 'localizations[1].articleCode'));
assert.equal(SERVICE.DefaultEditorialReadinessService.evaluate(article, [foreign], { requiredLocaleCodes: ['en'] }).status, 'BLOCKED');
