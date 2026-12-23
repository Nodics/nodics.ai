/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/documentationCoverageScopeContract
 * @description Prevents scoped documentation gates from silently inspecting zero files in nested framework layouts.
 * @layer test
 * @owner nTooling
 * @override Add project package layouts while preserving nearest-owner selection and missing-documentation failures.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const coverage = require('../src/service/quality/defaultDocumentationCoverageQualityService');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-doc-scope-'));
/** Create a disposable source package; its npm alias deliberately differs from its folder name. */
function packageAt(relative, alias) {
    const directory = path.join(root, relative);
    fs.mkdirSync(path.join(directory, 'src/service'), { recursive: true });
    fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({ name: alias }));
    fs.writeFileSync(path.join(directory, 'src/service/example.js'), 'module.exports = {\n    execute: function () { return true; }\n};\n');
    return path.join(directory, 'src/service/example.js');
}
try {
    const fields = {
        module: 'example/service/example',
        description: 'Provides the example service.',
        owner: 'example',
        override: 'Extend the named service through a later active module.',
        layer: 'service'
    };
    const header = values => '/** ' + Object.entries(values).map(([key, value]) => '@' + key + ' ' + value).join(' ') + ' */';
    const source = 'module.exports = {};';
    const standard = fs.readFileSync(path.resolve(__dirname, '../../nSetup/llm/standards/code-documentation-standard.md'), 'utf8');
    const layerRule = standard.split('\n').find(line => line.startsWith('- `@layer` one of '));
    assert(layerRule);
    for (const layer of [...layerRule.matchAll(/`([a-z]+)`/g)].map(match => match[1])) {
        assert(coverage.hasModuleDocumentation(header({ ...fields, layer }) + '\n' + source), layer);
    }
    for (const key of Object.keys(fields)) {
        const incomplete = { ...fields };
        delete incomplete[key];
        assert.equal(coverage.hasModuleDocumentation(header(incomplete) + '\n' + source), false, key);
        assert.equal(coverage.hasModuleDocumentation(header({ ...fields, [key]: '' }) + '\n' + source), false, key);
    }
    assert.equal(coverage.hasModuleDocumentation(header({ ...fields, layer: 'definition' }) + '\n' + source), false);
    assert.equal(coverage.hasModuleDocumentation(header({ owner: 'example' }) + '\n' + header({ ...fields, owner: '' }) + '\n' + source), false);
    assert.equal(coverage.hasModuleDocumentation(source + '\n' + header(fields)), false);
    assert.equal(coverage.hasModuleDocumentation('const text = ' + JSON.stringify(header(fields)) + ';\n' + source), false);
    assert.equal(coverage.hasModuleDocumentation('// module.exports in an explanatory comment\n' + header(fields) + '\n' + source), true);
    assert.equal(coverage.hasModuleDocumentation('const existing = sandbox.module.exports;'), false, 'A script without an export still requires inline documentation');
    assert.equal(coverage.hasModuleDocumentation(header(fields) + '\nconst existing = sandbox?.module.exports;'), true);
    assert.equal(coverage.hasModuleDocumentation('export const result = true;\n' + header(fields)), false);
    assert.equal(coverage.hasModuleDocumentation(header(fields) + '\nexport const result = true;'), true);
    const scripts = path.join(root, 'applicationScripts');
    fs.mkdirSync(scripts);
    fs.writeFileSync(path.join(scripts, 'script.cjs'), 'void 0;');
    fs.writeFileSync(path.join(scripts, 'service.mjs'), 'export const result = true;');
    const jsReport = coverage.collectCoverage(coverage.createOptions(['--home=' + scripts, '--scope=all']));
    assert.equal(jsReport.filesChecked, 2);
    assert.deepEqual(jsReport.filesMissingModuleDocs.sort(), ['script.cjs', 'service.mjs']);
    const template = header({ ...fields, layer: 'template', sourceTemplate: '/src/facade/common.js' }) + '\n' + source;
    assert.equal(coverage.hasModuleDocumentation(template, '/framework/nFacade/src/facade/common.js'), true);
    assert.equal(coverage.hasModuleDocumentation(template, '/framework/nFacade/src/service/ordinary.js'), false);
    const tooling = header({ ...fields, layer: 'tooling' }) + '\n' + source;
    assert.equal(coverage.hasModuleDocumentation(tooling, '/framework/nTooling/src/service/quality/defaultCoverageService.js'), true);
    assert.equal(coverage.hasModuleDocumentation(tooling, '/framework/commerce/config/properties.js'), false);
    const file = packageAt('nodics.foundation/modules/nConfig', 'config');
    const child = packageAt('nodics.foundation/modules/nData/nExport/excelExport', 'excelExport');
    packageAt('nodics.waste/modules/wasteCore', 'wasteCore');
    assert.equal(coverage.getModuleName(file, root), 'nConfig');
    assert.equal(coverage.getModuleName(child, root), 'excelExport');
    assert.equal(coverage.getModuleName('/outside/src/service.js', root), '');
    const report = coverage.collectCoverage(coverage.createOptions(['--home=' + root, '--scope=all', '--module=nConfig']));
    assert.equal(report.filesChecked, 1, 'scoped gate must inspect the actual owning package');
    assert.equal(report.methodsChecked, 1);
    assert.equal(coverage.hasMissingDocumentation(report), true);
    assert.equal(report.methodsMissingDocs.length, 1);
    const group = path.join(root, 'databaseFamily');
    packageAt('databaseFamily/adapter', 'driver');
    fs.writeFileSync(path.join(group, 'package.json'), JSON.stringify({ nodics: { kind: 'group' } }));
    const groupReport = coverage.collectCoverage(coverage.createOptions(['--home=' + root, '--scope=runtime', '--module=databaseFamily']));
    assert.equal(groupReport.filesChecked, 1);
    const gates = require('../src/service/quality/defaultDocumentationGatesQualityService');
    assert.equal(gates.runGate('ENFORCED', { name: 'Empty scope', module: 'missing' }, true, root), true);
    assert.equal(gates.runGate('REPORT ONLY', { name: 'Optional scope', module: 'missing' }, false, root), false);
    const packageRootReport = coverage.collectCoverage(coverage.createOptions(['--home=' + path.dirname(path.dirname(path.dirname(file))), '--scope=all', '--module=nConfig']));
    assert.equal(packageRootReport.filesChecked, 1, 'package-root execution must preserve ownership');
} finally {
    fs.rmSync(root, { recursive: true, force: true });
}
console.log('Documentation coverage scope contract validated');

const compact = [
    'const text = "fake: function () {}";',
    'module.exports = service = { /** Counts visible records. */ count: function () { return 0; }, read: function () {},',
    '/** Implements save as an overrideable service operation. */ save: async function () {},',
    '/** Handles list within the module-owned contract. */ list: function () {} };'
].join('\n');
const discovered = coverage.findExportedMethods(compact);
assert.deepEqual(discovered.map(item => item.name), ['count', 'read', 'save', 'list']);
assert.deepEqual(discovered.map(item => coverage.hasMethodDocumentation(compact, item.index)), [true, false, false, false]);
assert.deepEqual(coverage.findExportedMethods("const value = { 'find': function () {} }; module.exports = value;").map(item => item.name), ['find']);
