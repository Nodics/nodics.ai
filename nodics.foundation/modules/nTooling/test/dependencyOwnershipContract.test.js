/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/DependencyOwnershipContract
 * @description Verifies package dependency ownership so external providers,
 * runtime frameworks, and shared utilities remain installed only by the root
 * package while root dependency governance records the owning Nodics modules.
 * @layer test
 * @owner nTooling
 * @override Projects may add project-owned dependencies only at the root, but
 * must classify ownership and keep provider SDKs out of unrelated modules.
 */

const assert = require('assert');
const acorn = require('acorn');
const fs = require('fs');
const path = require('path');

const repositoryRoot = path.resolve(__dirname, '../../../..');
const rootPackage = require(path.join(repositoryRoot, 'package.json'));
const rootDependencies = rootPackage.dependencies || {};
const rootDevDependencies = rootPackage.devDependencies || {};
const rootOptionalDependencies = rootPackage.optionalDependencies || {};
const rootInstallDependencies = Object.assign({}, rootDependencies, rootDevDependencies, rootOptionalDependencies);
const dependencyGovernance = rootPackage.nodics && rootPackage.nodics.dependencyGovernance;
const ownedDependencies = dependencyGovernance && dependencyGovernance.ownedDependencies;
const expectedDevDependencies = ['mocha'];
const expectedOptionalProviderDependencies = [
    '@elastic/elasticsearch',
    'hazelcast-client',
    'kafkajs',
    'node-cache',
    'redis',
    'stompit',
    'winston-elasticsearch'
];

function normalizePath(filePath) {
    return filePath.split(path.sep).join('/');
}

function walk(directory, files) {
    fs.readdirSync(directory, { withFileTypes: true }).forEach(entry => {
        if (['.git', 'node_modules', 'docs'].includes(entry.name)) return;
        const entryPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            walk(entryPath, files);
        } else if (entry.isFile() && /\.[cm]?js$/.test(entry.name)) {
            files.push(entryPath);
        }
    });
}

function walkPackageFiles(directory, files) {
    fs.readdirSync(directory, { withFileTypes: true }).forEach(entry => {
        if (['.git', 'node_modules', 'docs'].includes(entry.name)) return;
        const entryPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            walkPackageFiles(entryPath, files);
        } else if (entry.name === 'package.json') {
            files.push(entryPath);
        }
    });
}

// Include root packages and package subpaths, with scoped names kept whole.
function collectPackageImports(source, sourceType) {
    const packages = new Set();
    const options = { ecmaVersion: 'latest', allowReturnOutsideFunction: true };
    let syntax;
    if (sourceType === 'auto') {
        // A .js owner can select CommonJS or ESM through its package boundary.
        try {
            syntax = acorn.parse(source, { ...options, sourceType: 'script' });
        } catch {
            syntax = acorn.parse(source, { ...options, sourceType: 'module' });
        }
    } else {
        syntax = acorn.parse(source, { ...options, sourceType });
    }
    function visit(node) {
        let specifier;
        if (['ImportDeclaration', 'ImportExpression', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(node.type)) {
            specifier = node.source;
        } else if (node.type === 'CallExpression') {
            const callee = node.callee;
            if (callee.type === 'Identifier' && callee.name === 'require' ||
                callee.type === 'MemberExpression' && !callee.computed && (
                    callee.object.name === 'require' && callee.property.name === 'resolve' ||
                    callee.object.name === 'module' && callee.property.name === 'require')) {
                specifier = node.arguments[0];
            }
        }
        if (typeof specifier?.value === 'string') {
            const parts = specifier.value.split('/');
            packages.add(specifier.value.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]);
        }
        for (const value of Object.values(node)) {
            if (Array.isArray(value)) value.forEach(child => { if (child?.type) visit(child); });
            else if (value && typeof value.type === 'string') visit(value);
        }
    }
    visit(syntax);
    return packages;
}

function readJson(filePath) {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function collectPackageFiles() {
    let files = [];
    walkPackageFiles(repositoryRoot, files);
    return files;
}

function assertOwnerPackageExists(ownerPath) {
    const packagePath = path.join(repositoryRoot, ownerPath, 'package.json');
    assert(fs.existsSync(packagePath), 'Dependency owner package is missing: ' + ownerPath);
}

assert(ownedDependencies, 'Root package.json must declare nodics.dependencyGovernance.ownedDependencies');

Object.keys(rootInstallDependencies).forEach(packageName => {
    assert(ownedDependencies[packageName], 'Root dependency must declare owner metadata: ' + packageName);
    assert(Array.isArray(ownedDependencies[packageName].owners) && ownedDependencies[packageName].owners.length > 0,
        'Dependency must declare at least one owner module: ' + packageName);
    assert(ownedDependencies[packageName].type, 'Dependency must declare type: ' + packageName);
    assert(ownedDependencies[packageName].reason, 'Dependency must declare ownership reason: ' + packageName);
});

Object.keys(ownedDependencies).forEach(packageName => {
    assert(rootInstallDependencies[packageName], 'Owned dependency is not installed by the root package: ' + packageName);
    ownedDependencies[packageName].owners.forEach(ownerPath => {
        assertOwnerPackageExists(ownerPath);
    });
});

expectedDevDependencies.forEach(packageName => {
    assert(rootDevDependencies[packageName], 'Test/tooling dependency must be declared as devDependency: ' + packageName);
    assert(!rootDependencies[packageName], 'Test/tooling dependency must not be a runtime dependency: ' + packageName);
    assert.strictEqual(ownedDependencies[packageName].type, 'test-framework',
        'Dev dependency must remain classified as test-framework: ' + packageName);
});

expectedOptionalProviderDependencies.forEach(packageName => {
    assert(rootOptionalDependencies[packageName], 'Provider dependency must be declared as optionalDependency: ' + packageName);
    assert(!rootDependencies[packageName], 'Provider adapter must not be mandatory core runtime dependency: ' + packageName);
    assert(ownedDependencies[packageName].type.includes('provider'),
        'Optional dependency must remain classified as a provider adapter: ' + packageName);
});

collectPackageFiles().filter(packagePath => packagePath !== path.join(repositoryRoot, 'package.json')).forEach(packagePath => {
    const modulePackage = readJson(packagePath);
    assert.deepStrictEqual(modulePackage.dependencies || {}, {},
        'Module package.json must not declare dependencies; root package.json is the only install authority: ' +
        normalizePath(path.relative(repositoryRoot, packagePath)));
    assert.deepStrictEqual(modulePackage.optionalDependencies || {}, {},
        'Only the root package may install optional dependencies: ' + normalizePath(path.relative(repositoryRoot, packagePath)));
    assert.deepStrictEqual(modulePackage.devDependencies || {}, {},
        'Module package.json must not declare devDependencies; root package.json is the only install authority: ' +
        normalizePath(path.relative(repositoryRoot, packagePath)));
});

// Import-like examples in comments or documentation strings do not install a package.
assert.deepStrictEqual([...collectPackageImports([
    "import '@example/first/feature'; export * from 'second/subpath';",
    "import('third'); require('fourth-client'); module.require('fifth'); require.resolve('sixth');",
    "// require('phantom');",
    `"require('text-only')";`
].join('\n'), 'module')], ['@example/first', 'second', 'third', 'fourth-client', 'fifth', 'sixth']);

const sourceFiles = [];
walk(repositoryRoot, sourceFiles);

const importsByPackage = new Map(Object.keys(rootInstallDependencies).map(name => [name, []]));
for (const file of sourceFiles) {
    const sourceType = { '.js': 'auto', '.mjs': 'module', '.cjs': 'script' }[path.extname(file)];
    let imported;
    try {
        imported = collectPackageImports(fs.readFileSync(file, 'utf8'), sourceType);
    } catch (error) {
        throw new Error('Cannot inspect dependency imports in ' + path.relative(repositoryRoot, file), { cause: error });
    }
    for (const name of imported) importsByPackage.get(name)?.push(file);
}

for (const [name, files] of importsByPackage) {
    assert(files.length > 0, 'Root dependency is declared but not imported by repository source: ' + name);
}

Object.keys(ownedDependencies).forEach(packageName => {
    const ownership = ownedDependencies[packageName];
    if (ownership.restricted !== true) return;

    const allowedRoots = [].concat(ownership.owners || [], ownership.allowedConsumers || []);
    for (const ownerPath of allowedRoots) {
        assert(fs.statSync(path.join(repositoryRoot, ownerPath), { throwIfNoEntry: false })?.isDirectory(),
            'Registered dependency owner or consumer directory is unavailable: ' + packageName + ' / ' + ownerPath);
    }
    const hits = importsByPackage.get(packageName);
    hits.forEach(filePath => {
        const relativePath = normalizePath(path.relative(repositoryRoot, filePath));
        assert(
            allowedRoots.some(ownerPath => relativePath === ownerPath || relativePath.startsWith(ownerPath + '/')),
            'Restricted dependency `' + packageName + '` is imported outside owner boundaries: ' + relativePath
        );
    });
});

console.log('Dependency ownership contract validated');
