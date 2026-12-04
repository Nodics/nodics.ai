/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module agoraCatalog/test/moduleActivationContract
 * @description Proves accelerator discovery, parent hierarchy, selective group expansion, metadata, and composition-only group boundaries.
 * @layer test
 * @owner agoraCatalog
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const repositoryRoot = path.resolve(__dirname, '../../../../../../');
const configUtils = require(path.join(repositoryRoot, 'nodics.foundation/modules/nConfig/src/utils/utils'));
const acceleratorsRoot = path.join(repositoryRoot, 'nodics.accelerators');

const modules = {};
const records = [];
configUtils.collectModuleRecords(acceleratorsRoot, records, null);
configUtils.indexModuleRecords(records, modules);

const group = modules.agora;
const children = ['agoraCatalog', 'agoraCore', 'agoraWeb'];
assert(group);
assert.equal(group.parent, 'nodics.accelerators');
assert.deepStrictEqual(group.modules.slice().sort(), children);
for (const name of children) {
    assert.equal(modules[name].parent, 'agora');
    assert.deepStrictEqual(configUtils.resolveModuleHierarchy(name, modules), [name, 'agora', 'nodics.accelerators']);
}
const previousNodics = global.NODICS;
global.NODICS = { getRawModule: name => modules[name] };
try {
    const active = [];
    configUtils.prepareActiveModuleList({}, 'agora', active);
    assert.deepStrictEqual(active.slice().sort(), ['agora', ...children]);
} finally {
    global.NODICS = previousNodics;
}

const umbrella = require(path.join(acceleratorsRoot, 'package.json'));
const packageFor = name => require(path.join(acceleratorsRoot, 'modules/agora/modules', name, 'package.json'));
const composition = require(path.join(acceleratorsRoot, 'modules/agora/package.json'));
assert.deepStrictEqual(umbrella.nodics.extends, ['foundation']);
assert.equal(umbrella.nodics.functionalModule, undefined);
assert.deepStrictEqual(composition.nodics.extends, ['commerce']);
assert.deepStrictEqual(composition.requiredModules.slice().sort(), children);
assert.equal(packageFor('agoraCatalog').nodics.authorityContextOwner, 'commerce');
assert.equal(packageFor('agoraCore').nodics.salesChannelSources[0].channelCode, 'WEB');
assert.deepStrictEqual(packageFor('agoraWeb').nodics.storefrontCors, {
    frontend: { packageName: 'nodics.agora.apparel', endpoints: { browser: 'agora' } },
    receiverOwner: 'domainCommerceCore'
});
for (const root of [acceleratorsRoot, path.join(acceleratorsRoot, 'modules/agora')]) {
    assert.equal(fs.existsSync(path.join(root, 'src')), false);
    assert.equal(fs.existsSync(path.join(root, 'data')), false);
}
console.log('Agora group discovery and activation validated');
