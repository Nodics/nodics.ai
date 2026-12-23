/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nTooling/test/RepositoryBuildCompositionContract @description Validates the isolated framework release-build topology. @layer test @owner nTooling
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const compositionService = require('../src/service/command/defaultRepositoryBuildCompositionService');
const lifecycleService = require('../src/service/command/defaultNodicsLifecycleCommandService');

const repositoryRoot = path.resolve(__dirname, '../../../..');
const originalRepositoryBuildTmpDir = process.env.NODICS_REPOSITORY_BUILD_TMPDIR;
const originalToolingTmpDir = process.env.NODICS_TOOLING_TMPDIR;
const originalProjectRoot = process.env.NODICS_PROJECT_ROOT;
const serverApprovedTmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-repository-build-contract-'));
process.env.NODICS_REPOSITORY_BUILD_TMPDIR = path.join(serverApprovedTmpRoot, 'scratch');
delete process.env.NODICS_TOOLING_TMPDIR;
const composition = compositionService.create();
try {
    const owner = { ...compositionService, persistentCoordinates: () => composition };
    const file = path.join(composition.environmentRoot, 'config', 'properties.js');
    const read = () => { delete require.cache[require.resolve(file)]; return require(file); };
    const original = read(), previous = original.authSecurity;
    // A retained build may have been written before generated source documentation was introduced.
    fs.writeFileSync(file, 'module.exports = ' + JSON.stringify(original) + ';\n');
    for (let pass = 0; pass < 2; pass++) {
        owner.create(repositoryRoot, { persistent: true });
        const current = read().authSecurity;
        assert(current.apiKey.pepper === previous.apiKey.pepper && current.jwt.secret === previous.jwt.secret,
            'Regenerating documented build properties must retain the existing private launch material');
    }
    for (const folder of [composition.root, composition.environmentRoot, composition.serverRoot]) {
        const moduleName = JSON.parse(fs.readFileSync(path.join(folder, 'package.json'), 'utf8')).name;
        for (const relative of ['nodics.js', 'config/properties.js', 'config/prescripts.js', 'config/postscripts.js']) {
            const header = fs.readFileSync(path.join(folder, relative), 'utf8').split('module.exports')[0];
            for (const tag of ['@module ', '@description ', '@layer ', '@owner ' + moduleName, '@override ']) assert(header.includes(tag), relative);
        }
    }

    assert(compositionService.runtimeGroups().includes('nodics.localization'),
        'Repository builds must regenerate Localization schema artifacts after clean');
    assert(compositionService.runtimeGroups().includes('nodics.discovery'),
        'Repository builds must regenerate Discovery schema artifacts after clean');
    assert(composition.root.startsWith(path.join(serverApprovedTmpRoot, 'scratch') + path.sep),
        'Composition must honor the configured server-approved scratch root');
    const serverProperties = require(path.join(composition.serverRoot, 'config', 'properties.js'));
    assert.equal(require(path.join(composition.environmentRoot, 'package.json')).nodics.kind, 'group');
    assert.equal(serverProperties.runtimeRole.publication, 'OPERATIONAL');
    assert.equal(Object.hasOwn(serverProperties, 'activeModules'), false);
    const { activeModules } = require('../../nConfig/src/service/DefaultFrameworkInitializerService')
        .readServerTopologyProperties(composition.serverRoot);
    assert(activeModules.modules.includes('nTest'),
        'Repository builds must activate nTest to generate module-owned test artifacts');
    assert(!activeModules.modules.includes(composition.environmentName) &&
        !activeModules.modules.includes(composition.serverName),
        'Repository builds inherit selected topology activation from nConfig');
    assert.strictEqual(compositionService.validate(composition), true);
    assert(compositionService.runtimeGroups().includes('nodics.location'));
    assert(compositionService.runtimeGroups().includes('nodics.copilot'));
    const metadataRoot = path.join(serverApprovedTmpRoot, 'metadata');
    fs.mkdirSync(path.join(metadataRoot, 'future-capability'), { recursive: true });
    fs.mkdirSync(path.join(metadataRoot, 'documentation'), { recursive: true });
    fs.writeFileSync(path.join(metadataRoot, 'package.json'), JSON.stringify({ workspaces: ['future-capability', 'documentation'] }));
    fs.writeFileSync(path.join(metadataRoot, 'future-capability/package.json'), JSON.stringify({
        name: 'future.runtime', nodics: { kind: 'group', runtimeModule: true, loadableByNodicsModuleLoader: true }
    }));
    fs.writeFileSync(path.join(metadataRoot, 'documentation/package.json'), JSON.stringify({
        name: 'documentation', nodics: { kind: 'documentation', runtimeModule: false, loadableByNodicsModuleLoader: false }
    }));
    const expected = path.join(metadataRoot, 'nodics.foundation/modules/nTooling/generated/repository-build');
    const retired = path.join(metadataRoot, '.nodics/tmp/repository-build');
    fs.mkdirSync(retired, { recursive: true });
    assert.throws(() => compositionService.create(metadataRoot, { persistent: true }), /Preserve its private configuration/);
    assert(!fs.existsSync(expected));
    fs.rmdirSync(retired);
    fs.rmdirSync(path.dirname(retired));
    fs.rmdirSync(path.join(metadataRoot, '.nodics'));
    fs.mkdirSync(path.dirname(path.dirname(expected)), { recursive: true });
    fs.symlinkSync(serverApprovedTmpRoot, path.dirname(expected), 'junction');
    assert.throws(() => compositionService.persistentCoordinates(metadataRoot), /Linked repository/);
    fs.unlinkSync(path.dirname(expected));
    const retained = compositionService.create(metadataRoot, { persistent: true });
    assert.strictEqual(retained.root, expected);
    assert.strictEqual(fs.statSync(expected).mode & 0o777, 0o700);
    assert(!fs.existsSync(path.join(metadataRoot, '.nodics')));
    const retainedProperties = path.join(retained.environmentRoot, 'config/properties.js');
    const firstProperties = fs.readFileSync(retainedProperties, 'utf8');
    compositionService.create(metadataRoot, { persistent: true });
    assert.equal(fs.readFileSync(retainedProperties, 'utf8'), firstProperties,
        'Reusing a retained build must preserve its generated configuration and input fingerprint');
    assert.equal(fs.statSync(retained.root).mode & 0o777, 0o700);
    assert.equal(fs.statSync(retainedProperties).mode & 0o777, 0o600);
    const futureComposition = compositionService.create(metadataRoot);
    try {
        assert.deepStrictEqual(require(path.join(futureComposition.serverRoot, 'package.json')).nodics.extends, ['future.runtime']);
        // A newly declared group must invalidate an older composition without editing a second list.
        const futurePackage = JSON.parse(fs.readFileSync(path.join(metadataRoot, 'documentation/package.json')));
        futurePackage.nodics = { kind: 'group', runtimeModule: true, loadableByNodicsModuleLoader: true };
        fs.writeFileSync(path.join(metadataRoot, 'documentation/package.json'), JSON.stringify(futurePackage));
        assert.throws(() => compositionService.validate(futureComposition), /every and only standard runtime group/);
    } finally { compositionService.remove(futureComposition); }

    const serverPackagePath = path.join(composition.serverRoot, 'package.json');
    const serverPackage = JSON.parse(fs.readFileSync(serverPackagePath, 'utf8'));
    serverPackage.nodics.extends.pop();
    fs.writeFileSync(serverPackagePath, JSON.stringify(serverPackage, null, 2), 'utf8');
    assert.throws(() => compositionService.validate(composition), /every and only standard runtime group/);
    assert.throws(() => compositionService.validateMethod('start'), /Unsupported repository lifecycle method/);
    assert.strictEqual(lifecycleService.isFrameworkRepository({ home: repositoryRoot }), true);
    const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-project-scratch-contract-'));
    delete process.env.NODICS_REPOSITORY_BUILD_TMPDIR;
    process.env.NODICS_PROJECT_ROOT = projectRoot;
    assert.strictEqual(compositionService.tempRoot(), path.resolve(os.tmpdir()));
    process.env.NODICS_TOOLING_TMPDIR = path.join(serverApprovedTmpRoot, 'tooling');
    const projectComposition = compositionService.create();
    try {
        assert(
            projectComposition.root.startsWith(process.env.NODICS_TOOLING_TMPDIR + path.sep) && !fs.existsSync(path.join(projectRoot, '.nodics')),
            'Temporary compositions must use tooling scratch without creating project state'
        );
    } finally {
        fs.rmSync(projectComposition.root, { recursive: true, force: true });
        fs.rmSync(projectRoot, { recursive: true, force: true });
    }
} finally {
    fs.rmSync(composition.root, { recursive: true, force: true });
    fs.rmSync(serverApprovedTmpRoot, { recursive: true, force: true });
    if (originalRepositoryBuildTmpDir === undefined) {
        delete process.env.NODICS_REPOSITORY_BUILD_TMPDIR;
    } else {
        process.env.NODICS_REPOSITORY_BUILD_TMPDIR = originalRepositoryBuildTmpDir;
    }
    if (originalToolingTmpDir === undefined) {
        delete process.env.NODICS_TOOLING_TMPDIR;
    } else {
        process.env.NODICS_TOOLING_TMPDIR = originalToolingTmpDir;
    }
    if (originalProjectRoot === undefined) {
        delete process.env.NODICS_PROJECT_ROOT;
    } else {
        process.env.NODICS_PROJECT_ROOT = originalProjectRoot;
    }
}
console.log('Repository build composition contract validated');
