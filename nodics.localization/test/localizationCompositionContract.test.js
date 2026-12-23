/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.localization/test/localizationCompositionContract.test
 * @description Checks component package boundaries and dependencies in the Localization composition.
 * @layer test
 * @owner nodics.localization
 * @override Extend the nodics.localization test fixtures and expectations when this owner contract changes.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const groupRoot = path.resolve(__dirname, '..');
const group = require('../package.json');
const core = require('../modules/localizationCore/package.json');
const api = require('../modules/localizationApi/package.json');

assert.strictEqual(group.nodics.kind, 'group');
assert.deepStrictEqual(group.nodics.extends, ['foundation']);
assert.deepStrictEqual(group.requiredModules, ['localizationCore', 'localizationApi']);
assert.strictEqual(require('../../nodics.foundation/modules/nConfig/src/utils/utils').getNodicsMetadata(group).functionalModule.identity, 'nodics.localization');
assert.strictEqual(group.nodics.functionalModule.protected, false,
    'Localization is optional; protected translation keys are a separate security boundary');
assert.strictEqual(core.index, '40.10');
assert.strictEqual(api.index, '40.20');
assert.strictEqual(fs.existsSync(path.join(groupRoot, 'src')), false);

console.log('localizationCompositionContract.test.js passed');
