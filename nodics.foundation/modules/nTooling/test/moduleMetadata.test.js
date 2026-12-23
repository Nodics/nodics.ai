/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/moduleMetadata
 * @description Validates canonical Nodics package kinds, runtime flags, loader eligibility, ownership, and topology metadata across the target project.
 * @layer test
 * @owner nTooling
 * @override New package kinds must add explicit validation rules, especially when they are excluded from runtime loading.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const configUtils = require('../../nConfig/src/utils/utils');

const {
    rootPath,
    scanModules,
    collectModuleOwnedFiles
} = require('../src/service/context/defaultModuleLlmContextUtilsService');

const normalizer = require('../src/service/context/defaultNormalizeModuleMetadataService');

const validKinds = new Set([
    'application',
    'capability',
    'content-pack',
    'environment',
    'framework',
    'group',
    'node',
    'project',
    'publish',
    'server',
    'setup',
    'template',
    'tooling',
    'web'
]);

const validRuntimeKeys = new Set([
    'ownership',
    'publish',
    'router',
    'web'
]);
const customerRuntimeKeys = new Set([
    'activeModules', 'runtimeRole', 'runtimeConfigurationContributions', 'runtimeAliases',
    'runtimeIdentity', 'runtimeTooling'
]);
const customerEnvironmentKeys = new Set(['deploymentClass', 'environmentClass', 'searchIndexNaming']);
const validNodicsKeys = new Set([
    'kind', 'displayName', 'runtimeModule', 'loadableByNodicsModuleLoader', 'owns', 'runtime',
    'entrypoints', 'dependencyGovernance', 'extends', 'functionalModule', 'runtimeModuleRoots', 'applicationBuilder',
    'salesChannelApplication', 'salesChannelSources',
    // The owning services validate these declarations when constructing their runtime policies.
    'storefrontCors',                       // nRouter browser endpoints and receiver admission
    'authorityContextOwner', 'authorityContextFamily', // nService registration claims
    'publicationDeliveryPolicy',            // nPublish Store delivery authority
    'orderReviewSelectorPredecessor',       // Order checks its active receiver and signed adoption
    'namespaceOwnerSuccession',             // Profile checks exact deployment pins and adopted owner history
    'initializationProfiles'                // nImport manifest discovery
]);

const rootPackage = JSON.parse(fs.readFileSync(path.join(rootPath, 'package.json'), 'utf8'));
const customerProject = ['application', 'project'].includes(rootPackage.nodics?.kind);
const modules = [{
    name: rootPackage.name,
    relativePath: '.',
    path: rootPath,
    packageJson: rootPackage
}].concat(scanModules());
const moduleRegistry = customerProject
    ? configUtils.readInstalledSourceIndex({ framework: path.resolve(__dirname, '../../../..'), project: rootPath }).modules
    : Object.fromEntries(modules.map(module => [module.name, { name: module.name, metaData: module.packageJson }]));

const modernizedDescriptions = {
    'nodics.platform/modules/backoffice': ['Backend registry', 'discovery', 'Nodics Axis'],
    'nodics.platform/modules/profile': ['Identity and profile module', 'tenants', 'authentication'],
    'nodics.process/modules/cronjob': ['Scheduler capability', 'node ownership', 'event-driven execution'],
    'nodics.foundation/modules/nData/nImport/import': ['Governed data import engine', 'diagnostics', 'rollback hooks'],
    'nodics.foundation/modules/nDynamo': ['Runtime control-plane module', 'activation', 'rollback'],
    'nodics.foundation/modules/nEms/emsClient': ['Event/message client capability', 'tenant-aware', 'EMS communication'],
    'nodics.foundation/modules/nTest': ['Nodics testing module', 'suite reporting', 'report ownership'],
    'nodics.foundation/modules/nTooling': ['Non-runtime Nodics development', 'quality', 'command tooling']
};

assert(modules.length > 0, 'No Nodics packages were discovered');

const compact = { name: 'example', nodics: { kind: 'group', runtimeModule: true,
    functionalModule: { displayName: 'Example', protected: true } } };
const effective = configUtils.getNodicsMetadata(compact);
assert.deepStrictEqual(effective.runtime, { router: false, publish: false, web: false });
assert.deepStrictEqual(effective.functionalModule, {
    identity: 'example', type: 'STANDARD', displayName: 'Example', protected: true
});
assert.strictEqual(compact.nodics.runtime, undefined);
assert.strictEqual(compact.nodics.functionalModule.identity, undefined);
assert.strictEqual(configUtils.isRuntimeModule({ nodics: { ...compact.nodics, loadableByNodicsModuleLoader: false } }), false);
assert.throws(() => configUtils.getNodicsMetadata({ nodics: { runtime: [] } }), /Invalid nodics.runtime/);
assert.strictEqual(configUtils.getNodicsMetadata({ nodics: { runtime: { publish: true } } }).functionalModule, undefined);

const generated = require('../src/service/generation/defaultStructureGeneratorService')
    .createPackageJson({ name: 'example', kind: 'capability', owns: ['configuration'], index: '42.90' });
assert.strictEqual(generated.nodics.kind, 'capability');
assert.strictEqual(generated.nodics.runtimeModule, true);
assert.strictEqual(generated.nodics.runtime, undefined);
assert.strictEqual(generated.nodics.loadableByNodicsModuleLoader, undefined);
assert.strictEqual(generated.scripts, undefined);

const sampleRoot = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'nodics-package-format-'));
try {
    const file = path.join(sampleRoot, 'package.json');
    fs.mkdirSync(path.join(sampleRoot, 'src/service/gen'), { recursive: true });
    fs.writeFileSync(path.join(sampleRoot, 'src/service/gen/derived.js'), 'module.exports = {};');
    assert(!normalizer.inferOwns({ path: sampleRoot, relativePath: 'modules/example', packageJson: compact }, 'capability')
        .includes('service'));
    for (const type of ['module', 'commonjs']) {
        for (const flag of ['runtimeModule', 'loadableByNodicsModuleLoader']) {
            const original = { name: 'sampleFeature', type, nodics: { kind: 'capability', [flag]: false } };
            fs.writeFileSync(file, JSON.stringify(original));
            normalizer.normalizeModule({ path: sampleRoot, relativePath: 'modules/sampleFeature', packageJson: original });
            const normalized = JSON.parse(fs.readFileSync(file, 'utf8'));
            assert.strictEqual(normalized.type, type);
            assert.strictEqual(normalized.nodics.runtimeModule, false);
            assert.strictEqual(normalized.nodics.loadableByNodicsModuleLoader, undefined);
            assert.strictEqual(normalized.nodics.runtime, undefined);
            assert.strictEqual(configUtils.isRuntimeModule(normalized), false);
        }
    }
} finally {
    fs.rmSync(sampleRoot, { recursive: true, force: true });
}

modules.forEach(module => {
    const meta = module.packageJson;
    const nodics = configUtils.getNodicsMetadata(meta);
    assert.strictEqual(typeof nodics.runtimeModule, 'boolean', module.relativePath);
    if (Object.hasOwn(nodics, 'loadableByNodicsModuleLoader')) {
        assert.strictEqual(typeof nodics.loadableByNodicsModuleLoader, 'boolean', module.relativePath);
    }
    assert(meta.type === undefined || ['module', 'commonjs'].includes(meta.type),
        'Only Node.js package format belongs in package.json type: ' + module.relativePath);
    assert.strictEqual(meta.runtimeModule, undefined, 'Use package.json.nodics.runtimeModule: ' + module.relativePath);
    assert.strictEqual(meta.tmpGroup, undefined, 'Obsolete tmpGroup metadata is forbidden: ' + module.relativePath);
    const runtimePackage = ['server', 'node'].includes(nodics.kind);
    const environmentPackage = module.relativePath.startsWith('envs/') &&
        !runtimePackage && ['group', 'environment'].includes(nodics.kind);
    for (const key of Object.keys(nodics)) {
        const customerKey = customerProject && (
            (runtimePackage && customerRuntimeKeys.has(key)) ||
            (environmentPackage && customerEnvironmentKeys.has(key)) ||
            (key === 'referenceDemo' && typeof nodics.referenceDemo === 'boolean')
        );
        assert(validNodicsKeys.has(key) || customerKey, 'Invalid Nodics key ' + key + ' in ' + module.relativePath);
    }
    if (nodics.salesChannelApplication !== undefined) {
        const application = nodics.salesChannelApplication;
        assert(['application', 'content-pack'].includes(nodics.kind) && nodics.runtimeModule === true,
            'Sales Channel application reference requires an installed application or content pack: ' + module.relativePath);
        assert(application && Object.getPrototypeOf(application) === Object.prototype);
        const fields = ['applicationCodePath', 'applicationProfilePath'].filter(key => Object.hasOwn(application, key));
        assert(fields.length <= 1 && Object.keys(application).length === fields.length + 1 &&
            typeof application.sourceModule === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(application.sourceModule) &&
            (fields.length === 0 || typeof application[fields[0]] === 'string' && application[fields[0]].length <= 192 &&
            /^[A-Za-z][A-Za-z0-9_-]*(?:\.[A-Za-z][A-Za-z0-9_-]*)+$/.test(application[fields[0]])),
            'Sales Channel application requires an owner recipe or a single identity path: ' + module.relativePath);
        const source = configUtils.resolveConfigurationModuleName(application.sourceModule, moduleRegistry);
        assert(moduleRegistry[source]?.metaData?.nodics?.salesChannelSources?.length,
            'Sales Channel application requires an installed source declaration: ' + module.relativePath);
        assert(nodics.extends === undefined || Array.isArray(nodics.extends) &&
            nodics.extends.map(name => configUtils.resolveModuleExtension(name, moduleRegistry)).includes(source),
            'Sales Channel application must identify its declared source owner: ' + module.relativePath);
    }
    if (nodics.salesChannelSources !== undefined) {
        const sources = nodics.salesChannelSources;
        assert(['application', 'capability', 'group'].includes(nodics.kind) && nodics.runtimeModule === true &&
            Array.isArray(sources) && sources.length > 0 && sources.length <= 32,
            'Sales Channel sources require a bounded runtime owner: ' + module.relativePath);
        for (const source of sources) {
            const id = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value);
            assert(source && Object.getPrototypeOf(source) === Object.prototype &&
                Object.keys(source).every(key => ['code', 'channelCode', 'displayName', 'channelType', 'verification'].includes(key)) &&
                id(source.code) && id(source.channelCode) && typeof source.displayName === 'string' &&
                source.displayName.trim().length > 0 && source.displayName.length <= 120,
                'Sales Channel source must declare separate ingress and semantic channel codes: ' + module.relativePath);
            if (Object.hasOwn(source, 'verification')) {
                const verifier = source.verification;
                assert(verifier && Object.getPrototypeOf(verifier) === Object.prototype &&
                    Object.keys(verifier).sort().join(',') === 'header,operationName,path,serviceName' &&
                    Object.values(verifier).every(value => typeof value === 'string' && value.length > 0),
                    'Sales Channel source verification requires an owner operation and proof transport: ' + module.relativePath);
            }
        }
        for (const field of ['code', 'channelCode'])
            assert.strictEqual(new Set(sources.map(source => source[field])).size, sources.length,
                'Sales Channel source identities must be unambiguous: ' + module.relativePath);
    }
    if (nodics.applicationBuilder !== undefined && customerProject && module.relativePath === '.') {
        const catalogue = require('../src/service/applicationBuilder/defaultApplicationBuilderCatalogueService');
        const framework = path.resolve(__dirname, '../../../..');
        const packages = Object.values(moduleRegistry).filter(record => record.path.startsWith(framework + path.sep))
            .map(record => ({ ...record.metaData, moduleRoot: path.relative(framework, record.path) }));
        const groups = catalogue.builderGroups(packages, group => catalogue.readOwnerComposition(group, framework));
        catalogue.readBuilderMetadata(rootPath, groups, selector => configUtils.resolveConfigurationModuleName(selector, moduleRegistry));
    } else if (!customerProject && nodics.kind === 'group' && nodics.applicationBuilder !== undefined) {
        const catalogue = require('../src/service/applicationBuilder/defaultApplicationBuilderCatalogueService');
        assert(Object.keys(nodics.applicationBuilder).every(key => ['presets', 'defaultPreset', 'frontends'].includes(key)));
        const [group] = catalogue.builderGroups([{ ...meta, moduleRoot: module.relativePath }],
            owner => catalogue.readOwnerComposition(owner, rootPath));
        assert(group && (!group.defaultPreset || Object.hasOwn(group.presets, group.defaultPreset)));
        for (const preset of Object.values(group.presets)) {
            assert(Array.isArray(preset.domains) && Array.isArray(preset.renderers));
            assert(Array.isArray(preset.selected) && preset.selected.some(selector =>
                configUtils.resolveConfigurationModuleName(selector, moduleRegistry) === module.name));
            assert(!Object.hasOwn(preset, 'packs') && !Object.hasOwn(preset, 'market'));
        }
        for (const frontend of group.frontends || []) {
            assert(!Object.hasOwn(frontend, 'dataPacks') && !Object.hasOwn(frontend, 'corsOrigins'));
        }
    } else if (nodics.applicationBuilder !== undefined) {
        assert.strictEqual(nodics.kind, 'content-pack', 'Framework Builder pack opt-in requires a content-pack owner: ' + module.relativePath);
        assert(nodics.applicationBuilder && typeof nodics.applicationBuilder === 'object' && !Array.isArray(nodics.applicationBuilder));
        assert.deepStrictEqual(Object.keys(nodics.applicationBuilder), ['dataPack'], 'Framework Builder metadata allows only the dataPack opt-in');
        assert.strictEqual(typeof nodics.applicationBuilder.dataPack, 'boolean');
        assert(nodics.owns.includes('data'), 'Framework content pack must own its data');
        assert(fs.existsSync(path.join(module.path, 'data/manifest.json')), 'Framework content pack requires its owned release manifest');
    }
    assert(nodics.kind, 'Missing nodics.kind for package: ' + module.relativePath);
    assert(typeof nodics.displayName === 'string' && nodics.displayName.trim() && nodics.displayName.length <= 160,
        'Missing or invalid nodics.displayName for package: ' + module.relativePath);
    assert(validKinds.has(nodics.kind), 'Invalid nodics.kind `' + nodics.kind + '` for package: ' + module.relativePath);
    assert.strictEqual(nodics.moduleType, undefined, 'Do not use nodics.moduleType; use nodics.kind and nodics.runtime: ' + module.relativePath);
    assert(Array.isArray(nodics.owns), 'nodics.owns must be an array for package: ' + module.relativePath);
    assert(nodics.runtime && typeof nodics.runtime === 'object' && !Array.isArray(nodics.runtime),
        'nodics.runtime must be an object for package: ' + module.relativePath);
    Object.keys(nodics.runtime).forEach(runtimeKey => {
        assert(validRuntimeKeys.has(runtimeKey), 'Invalid nodics.runtime key `' + runtimeKey + '` for package: ' + module.relativePath);
        if (runtimeKey === 'ownership') {
            assert(['functional', 'runtimeLocal', 'sourceOnly'].includes(nodics.runtime.ownership),
                'Invalid runtime ownership for package: ' + module.relativePath);
            return;
        }
        assert.strictEqual(typeof nodics.runtime[runtimeKey], 'boolean',
            'nodics.runtime flags must be boolean for package: ' + module.relativePath);
    });

    if (['framework', 'setup', 'tooling'].includes(nodics.kind)) {
        assert.strictEqual(nodics.runtimeModule, false, nodics.kind + ' package must not be runtime loadable: ' + module.relativePath);
        assert.strictEqual(configUtils.isRuntimeModule(meta), false, nodics.kind + ' package must not be module-loader loadable: ' + module.relativePath);
        assert.strictEqual(nodics.runtime.router, false, nodics.kind + ' package must not expose routers: ' + module.relativePath);
        assert.strictEqual(nodics.runtime.publish, false, nodics.kind + ' package must not be publish gated: ' + module.relativePath);
        assert.strictEqual(nodics.runtime.web, false, nodics.kind + ' package must not be web gated: ' + module.relativePath);
    }

    if (['modules', 'envs'].includes(module.relativePath)) {
        assert.strictEqual(nodics.runtimeModule, false, 'structural group must not be runtime loadable: ' + module.relativePath);
        assert(!nodics.owns.includes('configuration'), 'Structural groups cannot own runtime configuration: ' + module.relativePath);
        assert(!normalizer.inferOwns(module, nodics.kind).includes('configuration'),
            'The standard config directory must not give a structural group configuration ownership: ' + module.relativePath);
        assert.strictEqual(configUtils.isRuntimeModule(meta), false, 'structural group must not be module-loader loadable: ' + module.relativePath);
    }

    if (nodics.kind === 'publish') {
        assert.strictEqual(nodics.runtime.publish, true, 'publish package must declare nodics.runtime.publish: ' + module.relativePath);
    }

    if (nodics.kind === 'web') {
        assert.strictEqual(nodics.runtime.web, true, 'web package must declare nodics.runtime.web: ' + module.relativePath);
    }

    if (nodics.kind === 'group') {
        assert(nodics.owns.includes('composition'), 'group packages must own composition: ' + module.relativePath);
    }

    if (['environment', 'server', 'node'].includes(nodics.kind)) {
        assert(nodics.owns.includes('configuration') || nodics.owns.includes('llm'), 'environment/server/node packages must document configuration/topology ownership: ' + module.relativePath);
    }

    if (nodics.kind === 'project') {
        assert(meta.groupName, 'project packages must define package.json groupName: ' + module.relativePath);
        assert(fs.existsSync(path.join(module.path, 'modules')),
            'project packages must contain standard modules/ directory: ' + module.relativePath);
        assert(fs.existsSync(path.join(module.path, 'envs')),
            'project packages must contain standard envs/ directory: ' + module.relativePath);
    }

    if (fs.existsSync(path.join(module.path, 'docs'))) {
        assert(nodics.owns.includes('documentation'),
            'packages with governed docs source must preserve documentation ownership: ' + module.relativePath);
    }

    if (module.relativePath !== '.') {
        const normalized = normalizer.inferOwns(module, nodics.kind);
        for (const kind of ['data', 'test', 'composition', 'schema', 'schemaContribution', 'utility', 'interceptor']) {
            assert.strictEqual(normalized.includes(kind), nodics.owns.includes(kind),
                'Re-normalization must preserve verified ' + kind + ' ownership: ' + module.relativePath);
        }
        const authoredTests = collectModuleOwnedFiles(path.join(module.path, 'test'));
        assert.strictEqual(nodics.owns.includes('test'), authoredTests.length > 0,
            'Test ownership must match actual module-owned test source: ' + module.relativePath);
        if (fs.existsSync(path.join(module.path, 'data', 'manifest.json'))) {
            assert(nodics.owns.includes('data'), 'The release manifest belongs to its package: ' + module.relativePath);
        }
    }

    assert(typeof meta.description === 'string' && meta.description.trim(), 'Package needs an owner description: ' + module.relativePath);
    assert(!/Nodics applicaion module|This module hold all configuration/i.test(meta.description),
        'Replace the legacy generic package description with its actual responsibility: ' + module.relativePath);
    if (modernizedDescriptions[module.relativePath]) {
        modernizedDescriptions[module.relativePath].forEach(fragment => {
            assert(meta.description.includes(fragment),
                'Modernized package description for ' + module.relativePath + ' must include `' + fragment + '`');
        });
    }
});

console.log('Nodics module metadata validated: ' + modules.length + ' packages');
