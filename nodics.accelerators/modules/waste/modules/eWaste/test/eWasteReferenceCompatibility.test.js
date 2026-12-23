/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/** @module eWaste/test/eWasteReferenceCompatibility @description Checks the neutral Core taxonomy and project overrides without importing or rewriting installed data. @owner eWaste @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const reference = {
    profiles: Object.values(require('../data/core-v001/records/waste/eWasteImpactProfileData')),
    categories: Object.values(require('../data/core-v001/records/waste/eWasteCategoryData')),
    itemTypes: Object.values(require('../data/core-v001/records/waste/eWasteItemTypeData'))
};
const policy = require('../../../../../../nodics.waste/modules/wasteCore/src/service/defaultWasteDataContributionPolicyService');
const dataRoot = path.resolve(__dirname, '../data');
test('eWaste Core reference members match their manifest', () => {
    const section = require('../data/manifest.json').sections['core-reference'];
    for (const [file, hash] of Object.entries(section.files)) {
        assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(dataRoot, file))).digest('hex'), hash, file);
    }
});

test('Core reference data is application-independent and keeps advisory semantics', () => {
    assert.doesNotMatch(JSON.stringify(reference), /CIRCA|Circa|sample/);
    const estimates = [...reference.categories, ...reference.itemTypes]
        .filter(record => record.impactProfileCode === 'EWASTE_ENVIRONMENTAL_ESTIMATE');
    assert.equal(estimates.length, 20);
    assert.equal(reference.categories.length, 10);
    assert.equal(reference.itemTypes.length, 14);
    assert.equal(reference.profiles.length, 4);
    const neutral = reference.profiles.find(record => record.code === 'EWASTE_ENVIRONMENTAL_ESTIMATE');
    assert.equal(neutral.formulaType, 'EXTERNAL_PROVIDER');
    assert.deepEqual(neutral.metadata, { publicClaimAllowed: false, assessmentUse: 'ADVISORY_SUBMISSION_GATE' });
    Object.values(reference).flat().forEach(record => policy.validateRecord(record, 'SCENARIO_ACCELERATOR'));
});

test('Core reference data has closed profile and taxonomy references; missing profile fails qualification', () => {
    const profileCodes = new Set(reference.profiles.map(record => record.code));
    const categoryCodes = new Set(reference.categories.map(record => record.code));
    const itemCodes = new Set(reference.itemTypes.map(record => record.code));
    for (const record of [...reference.categories, ...reference.itemTypes]) assert(profileCodes.has(record.impactProfileCode));
    for (const record of reference.categories) record.itemTypeCodes.forEach(code => assert(itemCodes.has(code)));
    for (const record of reference.itemTypes) assert(categoryCodes.has(record.categoryCode));
    profileCodes.delete('EWASTE_ENVIRONMENTAL_ESTIMATE');
    assert.throws(() => reference.itemTypes.forEach(record => assert(profileCodes.has(record.impactProfileCode))), assert.AssertionError);
});

test('later independent customer overrides use the existing resolver and do not mutate defaults', () => {
    const before = structuredClone(reference);
    const custom = { ...reference.categories[0], name: { en: 'Partner mobile devices' }, revision: 2 };
    const effective = policy.resolveByCode([
        { moduleName: 'independentCustomer', layerKind: 'PROJECT', records: [custom] },
        { moduleName: 'eWaste', layerKind: 'SCENARIO_ACCELERATOR', records: reference.categories }
    ]);
    assert.equal(effective[custom.code].name.en, 'Partner mobile devices');
    assert.equal(effective[custom.code]._contributionModule, 'independentCustomer');
    assert.equal(effective[custom.code].impactProfileCode, 'EWASTE_ENVIRONMENTAL_ESTIMATE');
    assert.deepEqual(reference, before);
});
