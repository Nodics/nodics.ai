/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/syntaxCheckQualityService
 * @description Verifies the non-runtime JavaScript syntax gate that backs the framework `check:syntax` script and basic test suite.
 * @layer test
 * @owner nTooling
 * @override Tooling modules may add more fixture coverage without weakening the default requirement that invalid JavaScript syntax fails before runtime tests run.
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const syntaxCheckQualityService = require('../src/service/quality/defaultSyntaxCheckQualityService');

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-syntax-check-'));

/**
 * Writes a syntax-check fixture file below the temporary project home.
 * @param {string} relativePath Fixture path.
 * @param {string} content Fixture source content.
 * @returns {string} Absolute fixture path.
 */
function writeFixture(relativePath, content) {
    const filePath = path.join(tempRoot, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
    return filePath;
}

try {
    writeFixture('.nodics/qualification/never-read.mjs', 'function () {');
    const validFile = writeFixture('src/valid.js', 'module.exports = { ok: true };\n');
    writeFixture('dist/ignored.js', 'function () {\n');
    writeFixture('src/readme.md', '# ignored\n');

    let files = syntaxCheckQualityService.collectFiles(tempRoot, []);
    assert.deepStrictEqual(files, [validFile],
        'Syntax checking must include JavaScript files while skipping ignored folders and non-JS files');

    let result = syntaxCheckQualityService.checkHome(tempRoot);
    assert.strictEqual(result.checked, 1, 'Only the valid source fixture should be checked');
    assert.deepStrictEqual(result.failures, [], 'Valid JavaScript must pass the syntax gate');

    const invalidFile = writeFixture('src/invalid.mjs', 'export const broken = ;\n');
    files = syntaxCheckQualityService.collectFiles(tempRoot, []);
    assert(files.includes(invalidFile), 'MJS files must participate in syntax validation');

    result = syntaxCheckQualityService.checkHome(tempRoot);
    assert.strictEqual(result.checked, 2, 'Valid and invalid JavaScript-family files should be checked');
    assert.strictEqual(result.failures.length, 1, 'Invalid JavaScript syntax must fail the gate');
    assert.strictEqual(result.failures[0].filePath, invalidFile,
        'Failure output must identify the invalid source file');
    const server = 'envs/local/example';
    writeFixture(server + '/package.json', JSON.stringify({ name: 'example', nodics: { kind: 'server' } }));
    writeFixture('envs/local/config/properties.js', 'module.exports = ' + JSON.stringify({
        servers: { default: { storage: { root: 'jobs' } } },
        media: { storage: { providers: { partner: { basePath: path.join(tempRoot, 'asset-volume') } } } }
    }) + ';');
    writeFixture(server + '/config/properties.js', "module.exports = { data: { import: { directory: { $config: 'path', base: 'project', relative: 'private-incoming' } } } };");
    const privateFiles = [
        writeFixture('asset-volume/private.mjs', 'invalid'),
        writeFixture(server + '/jobs/output.js', 'invalid'),
        writeFixture('private-incoming/hidden.js', 'invalid'),
        writeFixture('envs/local/generated/local-runtime/preview.mjs', 'invalid'),
        writeFixture('nodics.foundation/modules/nTooling/generated/repository-build/config/properties.js', 'invalid')
    ];
    for (const file of privateFiles.slice(-2)) assert.deepStrictEqual(syntaxCheckQualityService.collectFiles(path.dirname(file)), []);
    const build = writeFixture(server + '/generated/contract.js', 'module.exports = {};');
    const ordinary = writeFixture('src/jobs/code.js', 'module.exports = {};');
    files = syntaxCheckQualityService.collectFiles(tempRoot);
    assert.ok(files.includes(build) && files.includes(ordinary));
    assert.ok(privateFiles.every(file => !files.includes(file)));
    const headers = require('../src/service/quality/defaultCopyrightHeaderQualityService');
    const coverage = require('../src/service/quality/defaultDocumentationCoverageQualityService');
    const ownership = require('../src/service/quality/defaultOwnershipLanguageQualityService');
    for (const directory of [tempRoot, ...privateFiles.slice(-2).map(file => path.dirname(file))]) {
        const sources = [[], [], []];
        headers.walk(directory, sources[0], tempRoot);
        coverage.walk(directory, sources[1], true, true, tempRoot);
        ownership.walk(directory, tempRoot, sources[2]);
        for (const list of sources) {
            assert.ok(privateFiles.slice(-2).every(file => !list.includes(file)));
            if (directory !== tempRoot) assert.deepStrictEqual(list, []);
        }
        if (directory === tempRoot) assert.ok(sources[0].includes(build));
    }
} finally {
    fs.rmSync(tempRoot, { force: true, recursive: true });
}

console.log('nTooling syntax check quality service validated');
