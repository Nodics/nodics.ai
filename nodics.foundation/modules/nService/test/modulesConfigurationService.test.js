/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');

/**
 * @module nService/test/modulesConfigurationService
 * @description Verifies singleton topology preparation, atomic replacement,
 * mutation isolation, registry lifecycle, and later-layer method overrides.
 * @layer test
 * @owner nService
 * @override Add project-specific cases in the contributing module’s test suite.
 */

const servers = {
    options: { contextRoot: '/api' },
    default: {
        endpoint: { httpHost: 'localhost', httpPort: 3000 },
        nodes: {}
    }
};

global.CONFIG = {
    get: function (key) {
        return key === 'servers' ? servers : undefined;
    }
};
global.UTILS = {
    isBlank: function (value) {
        return !value || Object.keys(value).length === 0;
    }
};
global.CLASSES = {
    ModuleConfiguration: function (moduleName) {
        this.moduleName = moduleName;
        this.addEndpoint = endpoint => { this.endpoint = endpoint; };
        this.addOptions = options => { this.options = options; };
        this.addAbstractEndpoint = endpoint => { this.abstractEndpoint = endpoint; };
        this.addNode = (nodeName, node) => {
            this.nodes = this.nodes || {};
            this.nodes[nodeName] = node;
        };
    }
};

const service = require('../src/service/module/defaultModulesConfigurationService');
service.LOG = { debug: function () {} };

let prepared = service.prepareModulesConfiguration();
assert.strictEqual(prepared, service.getModules());
assert.strictEqual(service.isAvailableModuleConfig('default'), true);
assert.strictEqual(service.isAvailableModuleConfig('toString'), false);
assert.throws(() => service.getModule('toString'), /Invalid module name/);
assert.strictEqual(service.removeModule('toString'), false);
assert.strictEqual(service.getModule('default').options.contextRoot, '/api');
assert.deepStrictEqual(service.getModule('default').nodes.node0, servers.default.endpoint);
assert.strictEqual(servers.default.abstractEndpoint, undefined, 'layered CONFIG must not be mutated');
assert.deepStrictEqual(servers.default.nodes, {}, 'layered CONFIG nodes must not be mutated');

service.addModule('process', {
    endpoint: { httpHost: 'localhost', httpPort: 3010 }
});
assert.strictEqual(service.getModule('process').moduleName, 'process');
assert.strictEqual(service.removeModule('process'), true);
assert.strictEqual(service.removeModule('process'), false);
assert.throws(() => service.getModule('process'), /Invalid module name/);

const previousModules = service.getModules();
servers.invalid = {};
assert.throws(() => service.prepareModulesConfiguration(), /Invalid endpoint configuration/);
assert.strictEqual(service.getModules(), previousModules, 'failed preparation must retain the active registry');
delete servers.invalid;

const customizedService = Object.assign({}, service, {
    modules: {},
    createModuleConfiguration: function (moduleName) {
        return { customized: true, moduleName: moduleName };
    }
});
customizedService.prepareModulesConfiguration();
assert.deepStrictEqual(customizedService.getModule('default'), {
    customized: true,
    moduleName: 'default'
});

console.log('Modules configuration service contract validated');

// Exercise the production node descriptors as well as the overridable registry above.
CLASSES.ModuleConfiguration = require('../src/lib/moduleConfiguration');
CLASSES.NodeConfiguration = require('../src/lib/nodeConfiguration');
const logger = { debug() {} };
for (const [protocol, port, otherPort] of [['HTTP', 'httpPort', 'httpsPort'], ['HTTPS', 'httpsPort', 'httpPort']]) {
    const topology = { endpoint: { [port]: 3100 }, nodes: { primary: {}, secondary: { [port]: 3101 } } };
    const descriptor = service.createModuleConfiguration('two-node', topology, {}, logger);
    const readPort = protocol === 'HTTP' ? 'getHttpPort' : 'getHttpsPort';
    assert.equal(descriptor.getNode('primary')[readPort](), 3100);
    assert.equal(descriptor.getNode('secondary')[readPort](), 3101);
    assert.throws(() => service.createModuleConfiguration('duplicate', {
        endpoint: { [port]: 3100 }, nodes: { primary: {}, secondary: {} },
    }, {}, logger), /Invalid node configuration/);
    assert.throws(() => service.createModuleConfiguration('duplicate-second-protocol', {
        endpoint: { [port]: 3100, [otherPort]: 3200 }, nodes: { primary: {}, secondary: { [port]: 3101 } },
    }, {}, logger), /Invalid node configuration/);
}
