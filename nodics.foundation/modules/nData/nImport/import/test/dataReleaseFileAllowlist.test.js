/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/test/dataReleaseFileAllowlist.test
 * @description Checks that the release executor admits only declared source members in the selected modules.
 * @layer test
 * @owner import
 * @override Add project-specific cases in the contributing module’s test suite.
 */
/** Proves selected release sections cannot execute undeclared sibling import files. */
const assert = require('assert');
const path = require('path');
global.NODICS = {
    getRawModule: name => name === 'owner' ? ({ name: 'owner', path: '/trusted/owner' }) : undefined,
    getIndexedModules: () => new Map()
};
global.UTILS = {};
const utility = require('../src/service/import/defaultImportUtilityService');
const files = {
    declared: ['/trusted/owner/data/init-v001/records/declared.js'],
    sibling: ['/trusted/owner/data/init-v001/records/sibling.js']
};
const selected = utility.filterDeclaredReleaseFiles(files, [{
    moduleName: 'owner', dataType: 'init', declaredFiles: ['init-v001/records/declared.js', 'init-v001/headers/declaredHeader.js']
}], 'data');
assert.deepStrictEqual(selected, { declared: [path.resolve('/trusted/owner/data/init-v001/records/declared.js')] });
assert.deepStrictEqual(utility.filterDeclaredReleaseFiles(files, undefined, 'data'), files,
    'legacy non-release import callers retain established behavior');
assert.deepStrictEqual(utility.modulesForImport(['owner'], [{ moduleName: 'owner' }]).map(item => item.name), ['owner'],
    'a manifest-qualified inactive owner remains importable without runtime activation');
assert.throws(() => utility.modulesForImport(['missing'], [{ moduleName: 'missing' }]), /source owner is unavailable/,
    'an unavailable contribution owner must fail closed');
assert.throws(() => utility.filterDeclaredReleaseFiles(files, [{ moduleName: 'missing', declaredFiles: [] }], 'data'),
    /source owner is unavailable/, 'file filtering must not silently erase an unavailable selected source');
console.log('Data release execution file allowlist validated');
