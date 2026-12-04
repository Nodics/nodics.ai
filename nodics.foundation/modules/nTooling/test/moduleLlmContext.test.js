/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/moduleLlmContext
 * @description Validates tool-neutral module context structure, generated inventories, source fingerprints, schema summaries, and documentation status contracts.
 * @layer test
 * @owner nTooling
 * @override New context contract versions should extend these assertions without weakening ownership or fingerprint validation.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const generator = require('../src/service/context/defaultGenerateModuleLlmContextService');

const {
    collectModuleOwnedFiles,
    createFilesFingerprint,
    isNSetupModule,
    scanModules
} = require('../src/service/context/defaultModuleLlmContextUtilsService');

// Package managers may link an ignored dependency directory at the module root or in a data tree.
const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-context-dependencies-'));
try {
    const moduleRoot = path.join(fixtureRoot, 'example');
    const dataRoot = path.join(moduleRoot, 'data');
    const sharedDependencies = path.join(fixtureRoot, 'shared-dependencies');
    fs.mkdirSync(dataRoot, { recursive: true });
    fs.mkdirSync(sharedDependencies);
    fs.writeFileSync(path.join(moduleRoot, 'nodics.js'), 'module.exports = {};\n');
    fs.writeFileSync(path.join(moduleRoot, 'package.json'), JSON.stringify({ name: 'example' }));
    fs.writeFileSync(path.join(dataRoot, 'records.json'), '[]\n');
    const [example] = scanModules(fixtureRoot);
    const expected = generator.collectModuleFiles(example);
    assert(expected.dataFiles.some(file => file.endsWith('/data/records.json')));
    fs.symlinkSync(sharedDependencies, path.join(moduleRoot, 'node_modules'), 'junction');
    fs.symlinkSync(sharedDependencies, path.join(dataRoot, 'node_modules'), 'junction');
    assert.deepStrictEqual(generator.collectModuleFiles(example), expected);
} finally {
    fs.rmSync(fixtureRoot, { recursive: true, force: true });
}

const modules = scanModules();
const globalContextPath = path.join(__dirname, '..', '..', '..', 'modules', 'nSetup', 'llm', 'ai-enablement-index.md');
const globalContext = fs.readFileSync(globalContextPath, 'utf8');
const fileInventoryRowPattern = /^\| `([^`]+)` \| `[^`]+` \| `[^`]+` \|/;

assert(globalContext.includes('tool-neutral'), 'Global context must explicitly remain tool-neutral');
assert(globalContext.includes('Do not make AI guidance specific to one AI vendor.'),
    'Global context must prohibit vendor-specific guidance');

assert(modules.length > 0, 'No Nodics modules were discovered');

let generatedContextModules = 0;

modules.forEach(module => {
    let llmDirectory = path.join(module.path, 'llm');
    let generatedDirectory = path.join(llmDirectory, 'generated');
    assert(fs.existsSync(llmDirectory), 'Missing llm folder for module: ' + module.relativePath);
    if (isNSetupModule(module)) {
        assert(!fs.existsSync(generatedDirectory), 'nSetup must not have generated LLM context: ' + module.relativePath);
        return;
    }
    generatedContextModules += 1;
    assert(fs.existsSync(generatedDirectory), 'Missing generated llm folder for module: ' + module.relativePath);
    ['module-context.md', 'schemas.md', 'tests.md', 'manifest.json'].forEach(fileName => {
        assert(fs.existsSync(path.join(generatedDirectory, fileName)), 'Missing generated LLM file ' + fileName + ' for module: ' + module.relativePath);
    });
    assert(!fs.existsSync(path.join(generatedDirectory, 'files.md')),
        'Legacy generated files.md must be consolidated into module-context.md: ' + module.relativePath);

    const manifest = JSON.parse(fs.readFileSync(path.join(generatedDirectory, 'manifest.json'), 'utf8'));
    const ownedFiles = collectModuleOwnedFiles(module.path);
    const testsContext = fs.readFileSync(path.join(generatedDirectory, 'tests.md'), 'utf8');
    const testSources = ownedFiles.filter(file => file.startsWith(module.relativePath + '/test/') && /\.(?:cjs|mjs|js)$/.test(file));
    const listedTestSources = [...testsContext.matchAll(/^- `([^`]+)`$/gm)].map(match => match[1]);
    assert.deepStrictEqual(listedTestSources, testSources, 'Test inventory must match the authored sources and fixtures at ' + module.relativePath);
    assert.strictEqual(manifest.testFiles, testSources.length, 'Test inventory count must match this module: ' + module.relativePath);
    assert(testsContext.includes('selected server build generates tests under its own `test/gen/<type>/<owning-module>/`'),
        'Generated test instructions must preserve server ownership: ' + module.relativePath);
    const currentFingerprint = createFilesFingerprint(ownedFiles);
    assert.strictEqual(manifest.contextVersion, 3, 'Unsupported context manifest version for module: ' + module.relativePath);
    assert.strictEqual(manifest.ownedFiles, ownedFiles.length, 'Incomplete owned-file inventory for module: ' + module.relativePath);
    assert.strictEqual(manifest.sourceFingerprint, currentFingerprint, 'Stale generated context for module: ' + module.relativePath);
    assert(manifest.documentation && Number.isInteger(manifest.documentation.documented),
        'Missing documentation summary for module: ' + module.relativePath);
    const allowedStatuses = new Set(['documented', 'partially-documented', 'undocumented', 'inventory-only']);
    const summaryTotal = Object.values(manifest.documentation).reduce((total, count) => total + count, 0);
    assert.strictEqual(summaryTotal, ownedFiles.length, 'Documentation summary does not cover every owned file: ' + module.relativePath);

    const filesContext = fs.readFileSync(path.join(generatedDirectory, 'module-context.md'), 'utf8');
    const generatedFileRows = filesContext.split('\n')
        .map(line => line.match(fileInventoryRowPattern))
        .filter(Boolean)
        .map(match => match[1])
        .sort();
    assert.deepStrictEqual(generatedFileRows, ownedFiles.slice().sort(),
        'Generated file inventory must exactly match existing module-owned files: ' + module.relativePath);
    ownedFiles.forEach(relativeFile => {
        const row = filesContext.split('\n').find(line => line.startsWith('| `' + relativeFile + '` |'));
        assert(row, 'Missing file context entry for ' + relativeFile);
        const status = Array.from(allowedStatuses).find(value => row.includes('| `' + value + '` |'));
        assert(status, 'Invalid documentation status for ' + relativeFile);
        if (status === 'partially-documented' || status === 'undocumented') {
            assert(row.includes('add @') || row.includes('add JSDoc'),
                'Incomplete file does not explain its documentation gaps: ' + relativeFile);
        }
    });
});

console.log('Module LLM context validated: ' + generatedContextModules + ' generated modules; nSetup global guidance excluded');
