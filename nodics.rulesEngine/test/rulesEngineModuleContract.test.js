/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.rulesEngine/test/rulesEngineModuleContract.test
 * @description Checks the registered Rules Engine modules and their dependency structure.
 * @layer test
 * @owner nodics.rulesEngine
 * @override Extend the nodics.rulesEngine test fixtures and expectations when this owner contract changes.
 */

'use strict';

const assert = require('assert');
const path = require('path');

const root = path.resolve(__dirname, '..');
const group = require(path.join(root, 'package.json'));

assert.strictEqual(group.name, 'nodics.rulesEngine');
assert.strictEqual(group.nodics.kind, 'group');
assert.strictEqual(require('../../nodics.foundation/modules/nConfig/src/utils/utils').getNodicsMetadata(group).functionalModule.identity, 'nodics.rulesEngine');
assert.deepStrictEqual(group.requiredModules, ['rulesCore','rulesDefinition','rulesEvaluation','rulesApi']);
assert.strictEqual(require('../../nodics.foundation/modules/nConfig/src/utils/utils').getNodicsMetadata(group).runtime.router, false);

const expected = {
    rulesCore: false,
    rulesDefinition: false,
    rulesEvaluation: false,
    rulesApi: true
};
Object.entries(expected).forEach(([name, router]) => {
    const pkg = require(path.join(root, 'modules', name, 'package.json'));
    assert.strictEqual(pkg.nodics.kind, 'capability', name + ' must be a capability');
    assert.strictEqual(require('../../nodics.foundation/modules/nConfig/src/utils/utils').getNodicsMetadata(pkg).runtime.router, router, name + ' router ownership mismatch');
});
console.log('Rules Engine functional module composition contract validated');
