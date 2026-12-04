/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const navigation = require('../src/service/quality/defaultDocumentationNavigationQualityService');

/**
 * @module nTooling/test/documentationNavigationQuality
 * @description Proves positive, negative, boundary, reachability, path-case, continuation, and exhaustive module-catalog documentation contracts.
 * @layer test
 * @owner nTooling
 * @override Projects may add navigation fixtures while preserving the framework quality-gate contract.
 */

function write(rootDir, relativePath, content) {
    const filePath = path.join(rootDir, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
}

function createFixture() {
    const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-doc-navigation-'));
    write(rootDir, 'README.md', '# Entry\n\n[Docs](publicDocs/README.md)\n');
    write(rootDir, 'publicDocs/README.md', '# Docs\n\n[Guide](guide.md)\n[Catalog](reference/standards/module-catalog.md)\n');
    write(rootDir, 'publicDocs/guide.md', '# Guide\n\n## Continue\n\n- [Home](README.md)\n');
    write(rootDir, 'publicDocs/reference/standards/module-catalog.md', '# Catalog\n\n- [sample](../../../sample/README.md)\n\n## Continue\n\n- [Home](../../README.md)\n');
    write(rootDir, 'sample/package.json', JSON.stringify({ name: 'sample' }));
    write(rootDir, 'sample/README.md', '# Sample\n');
    return rootDir;
}

const policy = {
    requiredEntryPoints: ['publicDocs/guide.md'],
    moduleCatalog: 'publicDocs/reference/standards/module-catalog.md'
};

const positiveRoot = createFixture();
const positiveReport = navigation.collectNavigationReport(positiveRoot, policy);
assert.strictEqual(navigation.hasFailures(positiveReport), false,
    'a fully linked public journey and exhaustive module catalog should pass');

const negativeRoot = createFixture();
write(negativeRoot, 'publicDocs/orphan.md', '# Orphan\n');
fs.appendFileSync(path.join(negativeRoot, 'publicDocs/guide.md'), '\n[Broken](missing.md)\n[Missing percent path](missing%file.md)\n');
fs.appendFileSync(path.join(negativeRoot, 'publicDocs/README.md'), '\n[Wrong case](Guide.md)\n');
write(negativeRoot, 'unlisted/package.json', JSON.stringify({ name: 'unlisted' }));
write(negativeRoot, 'unlisted/README.md', '# Unlisted\n');

const negativeReport = navigation.collectNavigationReport(negativeRoot, policy);
assert.ok(negativeReport.brokenLinks.some(item => item.target === 'missing.md'),
    'missing local link targets must fail');
assert.ok(negativeReport.brokenLinks.some(item => item.target === 'missing%file.md'));
assert.ok(negativeReport.caseMismatches.some(item => item.target === 'Guide.md') ||
    negativeReport.brokenLinks.some(item => item.target === 'Guide.md'),
    'wrong-case link targets must fail on both case-sensitive and case-insensitive filesystems');
assert.ok(negativeReport.unreachablePages.includes('publicDocs/orphan.md'),
    'orphan public pages must fail reachability');
assert.ok(negativeReport.deadEndPages.includes('publicDocs/orphan.md'),
    'public task pages without Continue navigation must fail');
assert.ok(negativeReport.missingModuleReadmes.includes('unlisted/README.md'),
    'every package-defined module README must appear in the catalog');
assert.strictEqual(navigation.hasFailures(negativeReport), true,
    'any navigation contract violation must fail the gate');

const gates = require('../src/service/quality/defaultDocumentationGatesQualityService');
const baseline = require('../config/properties').tooling.documentationGovernance;
assert.equal(gates.loadGovernance([], positiveRoot).governance.navigation.enabled, false);
const frameworkRoot = path.resolve(__dirname, '../../../..');
const tooling = require('../src/service/defaultToolingCommandService');
const scan = tooling.collectModules;
try {
    tooling.collectModules = () => { throw new Error('Framework governance must not scan customer modules'); };
    assert.strictEqual(gates.loadGovernance([], frameworkRoot).governance.navigation, baseline.navigation);
} finally {
    tooling.collectModules = scan;
}
write(positiveRoot, 'package.json', '{"name":"partner"}');
write(positiveRoot, 'modules/partnerTool/nodics.js', 'module.exports = {};');
write(positiveRoot, 'modules/partnerTool/package.json', '{"name":"partnerTool","index":"20","nodics":{"kind":"tooling"}}');
write(positiveRoot, 'modules/partnerTool/config/properties.js',
    'module.exports = {tooling:{documentationGovernance:{ navigation:{enabled:true, requiredEntryPoints:["owner.md"]}}}};');
write(positiveRoot, 'config/properties.js',
    'module.exports = {tooling:{documentationGovernance:{enforcedGates:[], navigation:{requiredEntryPoints:{$config:"replace", value:["publicDocs/guide.md"]}}}}};');
write(positiveRoot, 'envs/other/config/properties.js', 'throw new Error("unselected runtime configuration");');
const selected = gates.loadGovernance([], positiveRoot);
assert.deepEqual(selected.governance.enforcedGates, baseline.enforcedGates);
assert.deepEqual(selected.governance.navigation.requiredEntryPoints, ['publicDocs/guide.md']);
assert.equal(selected.governance.navigation.enabled, true);
assert.equal(selected.governance.navigation.publicRoot, baseline.navigation.publicRoot);
assert.deepEqual(navigation.collectNavigationReport(positiveRoot, selected.governance.navigation).missingRequiredEntryPoints, []);
assert.deepEqual(baseline.navigation.requiredEntryPoints, []);
write(positiveRoot, 'outside.json', '{"reportOnlyGates":[],"navigation":{"enabled":false}}');
assert.deepEqual(gates.loadGovernance(['--governance=outside.json'], positiveRoot).governance,
    {reportOnlyGates:[], navigation:{enabled:false}});

fs.rmSync(positiveRoot, { recursive: true, force: true });
fs.rmSync(negativeRoot, { recursive: true, force: true });

console.log('documentation navigation quality tests passed');
