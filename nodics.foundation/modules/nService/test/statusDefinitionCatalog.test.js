/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nService/test/statusDefinitionCatalog.test
 * @description Checks that status codes used across module sources have registered definitions.
 * @layer test
 * @owner nService
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '../../..');
const frameworkDir = path.dirname(rootDir);
const governance = require('../../nTooling/src/service/mcp/defaultMcpGovernanceService');
const statusService = require('../src/service/status/defaultStatusService');
const ignoredDirectories = new Set(['.git', 'node_modules', 'temp']);
const statusCodePattern = /['"]((?:SUC|ERR|RSN)_[A-Z0-9]+_\d{5})['"]/g;
const contentPackFiles = new Set();

function walk(directory, callback) {
    fs.readdirSync(directory, { withFileTypes: true }).forEach(entry => {
        if (ignoredDirectories.has(entry.name)) {
            return;
        }
        let currentPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            walk(currentPath, callback);
        } else if (entry.isFile()) {
            callback(currentPath);
        }
    });
}

function collectJavaScriptFiles() {
    let files = [];
    walk(rootDir, filePath => {
        // Content-pack examples are documentation, not runtime status-code usages.
        if (path.basename(filePath) === 'manifest.json' && path.basename(path.dirname(filePath)) === 'data') {
            const manifest = JSON.parse(fs.readFileSync(filePath, 'utf8'));
            Object.values(manifest.sections || {}).filter(section => section.kind === 'CONTENT_PACK').forEach(section => {
                Object.keys(section.generatedHashes || {}).forEach(relativeFile => {
                    contentPackFiles.add(path.resolve(path.dirname(filePath), relativeFile));
                });
            });
        }
        if (filePath.endsWith('.js')) {
            files.push(filePath);
        }
    });
    return files;
}

function collectStatusDefinitions() {
    const definitions = new Map();
    const registry = { ...statusService, statusMap: Object.create(null) };
    const modules = governance.discoverModules(frameworkDir, frameworkDir);
    for (const owner of modules) {
        if (!owner.runtimeModule || owner.relativePath.split('/').includes('test')) continue;
        const source = path.join(owner.path, 'src/utils/statusDefinitions.js');
        if (!fs.existsSync(source)) continue;
        for (const [code, entry] of Object.entries(require(source))) {
            assert.doesNotThrow(() => registry.updateStatus(code, entry), path.relative(frameworkDir, source) + ' ' + code);
            assert.equal(registry.get(code), entry);
            definitions.set(code, source);
        }
    }
    return definitions;
}

function collectUsedStatusCodes(javaScriptFiles) {
    let usages = {};
    javaScriptFiles.filter(filePath => filePath.indexOf(path.sep + 'test' + path.sep) === -1
        && !contentPackFiles.has(filePath)).forEach(filePath => {
        let contents = fs.readFileSync(filePath, 'utf8');
        let match;
        while ((match = statusCodePattern.exec(contents)) !== null) {
            usages[match[1]] = usages[match[1]] || [];
            usages[match[1]].push(path.relative(rootDir, filePath));
        }
    });
    return usages;
}

const javaScriptFiles = collectJavaScriptFiles();
const statusCatalog = collectStatusDefinitions();
const statusUsages = collectUsedStatusCodes(javaScriptFiles);
const missingDefinitions = Object.keys(statusUsages).filter(statusCode => !statusCatalog.has(statusCode)).map(statusCode => {
    return {
        statusCode: statusCode,
        files: Array.from(new Set(statusUsages[statusCode])).sort()
    };
});

assert.deepStrictEqual(missingDefinitions, [], 'Used status codes must be defined by module-owned statusDefinitions.js files');

// An unsuccessful reload must leave the last valid registry available to request handling.
const service = { ...statusService, statusMap: {} };
const status = { code: '200', message: 'Valid' };
let selected = { FIRST: status, RETIRED: status };
const prior = Object.getOwnPropertyDescriptor(global, 'SERVICE');
try {
    global.SERVICE = { DefaultFilesLoaderService: { loadFiles: () => selected } };
    service.loadStatusDefinitions();
    service.updateStatus('RUNTIME', status);
    selected = { FIRST: { code: '201', message: 'Updated' }, INVALID: { code: 'invalid', message: 'Invalid' } };
    assert.throws(() => service.loadStatusDefinitions(), /Invalid response code/);
    assert.equal(service.get('FIRST'), status);
    assert.equal(service.get('RETIRED'), status);
    assert.throws(() => service.updateStatus('RSN_INVALID', status), /Invalid reason type/);
    delete selected.INVALID;
    service.loadStatusDefinitions();
    assert.equal(service.get('FIRST').code, '201');
    assert.equal(service.get('RUNTIME'), status);
    assert.equal(Object.hasOwn(service.statusMap, 'RETIRED'), false);
} finally {
    if (prior) Object.defineProperty(global, 'SERVICE', prior);
    else delete global.SERVICE;
}

console.log(`Status definition catalog validated: ${statusCatalog.size} definitions`);
