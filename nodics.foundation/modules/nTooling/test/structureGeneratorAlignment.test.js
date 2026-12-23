/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/structureGeneratorAlignment
 * @description Verifies that contract-driven structure generation produces modules that pass the canonical structure compliance audit.
 * @layer test
 * @owner nTooling
 * @override New generator kinds may extend this fixture while preserving structure-matrix and audit compatibility.
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const structureGeneratorService = require('../src/service/generation/defaultStructureGeneratorService');
const structureComplianceQualityService = require('../src/service/quality/defaultStructureComplianceQualityService');

function generate(rootPath, args) {
    const previousCwd = process.cwd();
    process.chdir(rootPath);
    try {
        const result = structureGeneratorService.generate(structureGeneratorService.createOptions(args));
        const verify = boundary => {
            const metadata = JSON.parse(fs.readFileSync(path.join(boundary.path, 'package.json'), 'utf8'));
            assert.equal(boundary.name, metadata.name);
            const paths = fs.readdirSync(boundary.path, { recursive: true }).filter(relative =>
                fs.statSync(path.join(boundary.path, relative)).isFile() &&
                !(boundary.children || []).some(child => relative.startsWith(path.basename(child.path) + path.sep)));
            assert.deepStrictEqual([...boundary.files].sort(), paths.map(item => item.split(path.sep).join('/')).sort());
            for (const child of boundary.children || []) verify(child);
        };
        verify(result);
        return result;
    } finally {
        process.chdir(previousCwd);
    }
}

const projectHome = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-structure-generate-'));
try {
    assert.throws(() => generate(projectHome, [
        '--kind=group',
        '--name=missingIndex',
        '--path=missingIndex'
    ]), /unique ordered --index/, 'Generation must fail closed without an explicit module index');
    generate(projectHome, [
        '--kind=project',
        '--name=acme',
        '--path=acme',
        '--groupName=acmeGroup',
        '--index=9000.0'
    ]);
    const moduleRoot = path.join(projectHome, 'acme');
    const guidance = fs.readFileSync(path.join(moduleRoot, 'AGENTS.md'), 'utf8');
    assert(guidance.includes('Reuse module metadata or owner data'));
    assert(!guidance.includes('configuration-first'));
    assert.throws(() => generate(projectHome, [
        '--kind=group', '--name=conflict', '--path=acme/modules/conflict', '--index=9000.0.1'
    ]), /Duplicate module index 9000\.0\.1/);
    assert(!fs.existsSync(path.join(moduleRoot, 'modules/conflict')));
    const conflictingPlan = {
        ...structureGeneratorService,
        /** Exercise an override that would collide with the existing environments container. */
        containerIndex: function (index, position) {
            return position ? '9000.0.2' : structureGeneratorService.containerIndex(index, position);
        }
    };
    const proposed = conflictingPlan.createOptions(['--kind=project', '--name=duplicate', '--index=9200.0',
        '--groupName=other', '--path=' + path.join(moduleRoot, 'duplicate')]);
    assert.throws(() => conflictingPlan.generate(proposed), /Duplicate module index 9000\.0\.2/);
    assert(!fs.existsSync(proposed.targetPath), 'Resolve child collisions before writing the project');
    const guide = fs.readFileSync(path.join(moduleRoot, 'README.md'), 'utf8');
    for (const target of ['AGENTS.md', 'llm/contracts/README.md', 'llm/examples/README.md']) {
        assert(guide.includes('](' + target + ')'), 'Generated module guide must link to ' + target);
        assert(fs.existsSync(path.join(moduleRoot, target)));
    }
    for (const scope of ['contracts', 'examples']) {
        const index = path.join(projectHome, 'acme', 'llm', scope, 'README.md');
        const navigation = fs.readFileSync(index, 'utf8');
        for (const target of ['../../README.md', '../../AGENTS.md']) {
            assert(navigation.includes('](' + target + ')'));
            assert(fs.existsSync(path.resolve(path.dirname(index), target)));
        }
    }
    const moduleLoader = require('../../nConfig/src/utils/utils');
    for (const directory of ['modules', 'envs']) {
        const metadata = JSON.parse(fs.readFileSync(path.join(moduleRoot, directory, 'package.json')));
        assert.equal(metadata.nodics.kind, 'group');
        assert.equal(moduleLoader.isRuntimeModule(metadata), false);
        for (const folder of ['src', 'data', 'test']) {
            assert.equal(fs.existsSync(path.join(moduleRoot, directory, folder)), false);
        }
    }
    generate(projectHome, [
        '--kind=group',
        '--name=nodics.example',
        '--path=nodics.example',
        '--index=9000.99'
    ]);
    assert.strictEqual(
        JSON.parse(fs.readFileSync(path.join(projectHome, 'nodics.example/package.json'), 'utf8')).name,
        'nodics.example',
        'Framework group generation must preserve a dotted functional module identity'
    );
    generate(projectHome, [
        '--kind=capability',
        '--name=acmeCore',
        '--path=acme/modules/acmeCore',
        '--index=9000.11'
    ]);
    generate(projectHome, [
        '--kind=environment',
        '--name=local',
        '--path=acme/envs/local',
        '--index=9000.2'
    ]);
    generate(projectHome, [
        '--kind=server',
        '--name=apiServer',
        '--path=acme/envs/local/apiServer',
        '--index=9000.21'
    ]);
    generate(projectHome, [
        '--kind=node',
        '--name=node0',
        '--path=acme/envs/local/apiServer/node0',
        '--index=9000.211'
    ]);
    generate(projectHome, [
        '--kind=provider',
        '--name=oracleProvider',
        '--path=acme/modules/oracleProvider',
        '--index=9000.12'
    ]);

    const records = [];
    moduleLoader.collectModuleRecords(moduleRoot, records, null);
    assert(!records.some(row => row.name === 'acme.envs' || row.name === 'acme.modules'));
    assert.equal(records.find(row => row.name === 'local').physicalParent.name, 'acme');
    assert.equal(records.find(row => row.name === 'acmeCore').physicalParent.name, 'acme');
    assert.equal(records.find(row => row.name === 'apiServer').physicalParent.name, 'local');
    assert.equal(records.find(row => row.name === 'node0').physicalParent.name, 'apiServer');
    assert.equal(fs.existsSync(path.join(moduleRoot, 'envs/local/data')), false);
    assert(!require(path.join(moduleRoot, 'envs/local/package.json')).nodics.owns.includes('data'));

    generate(projectHome, ['--kind=environment', '--name=seeded', '--path=seeded', '--index=9000.22', '--with-data']);
    assert(require(path.join(projectHome, 'seeded/package.json')).nodics.owns.includes('data'));
    assert.deepEqual(require(path.join(projectHome, 'seeded/data/manifest.json')).sections, {});
    assert.throws(() => generate(projectHome, ['--kind=project', '--name=other', '--groupName=acmeGroup',
        '--path=other', '--index=9900.0', '--with-data']), /concrete owning module/);
    assert(!fs.existsSync(path.join(projectHome, 'other')));

    const boundaries = [
        'acme', 'nodics.example', 'acme/modules', 'acme/envs', 'acme/modules/acmeCore',
        'acme/modules/oracleProvider', 'acme/envs/local',
        'acme/envs/local/apiServer', 'acme/envs/local/apiServer/node0'
    ];
    const layers = {
        'nodics.js': 'module',
        'config/properties.js': 'config',
        'config/prescripts.js': 'config',
        'config/postscripts.js': 'config',
        'src/event/listeners.js': 'event',
        'src/pipelines/pipelines.js': 'pipeline',
        'src/router/routers.js': 'router',
        'src/router/appConfig.js': 'router',
        'src/schemas/schemas.js': 'schema',
        'src/search/indexes.js': 'config',
        'src/interceptors/interceptors.js': 'interceptor',
        'src/utils/utils.js': 'module',
        'src/utils/enums.js': 'config',
        'src/utils/statusDefinitions.js': 'config',
        'src/service/defaultAcmeCoreSampleService.js': 'service'
    };
    for (const boundary of boundaries) {
        const location = path.join(projectHome, boundary);
        const metadata = JSON.parse(fs.readFileSync(path.join(location, 'package.json'), 'utf8'));
        for (const [relative, expectedLayer] of Object.entries(layers)) {
            const source = path.join(location, relative);
            if (!fs.existsSync(source)) {
                assert.notStrictEqual(boundary, 'acme/modules/acmeCore', 'Missing capability artifact ' + relative);
                continue;
            }
            const header = fs.readFileSync(source, 'utf8').match(/\/\*\*[\s\S]*?\*\//)?.[0] || '';
            assert.strictEqual(header.match(/^ \* @owner (.+)$/m)?.[1], metadata.name, 'Incorrect owner for ' + source);
            assert.strictEqual(header.match(/^ \* @layer (.+)$/m)?.[1], expectedLayer, 'Incorrect layer for ' + source);
            if (relative === 'src/router/appConfig.js') {
                assert.deepStrictEqual(require(source), {}, 'Generated middleware must preserve all earlier owner hooks');
            }
            if (relative === 'config/prescripts.js' || relative === 'config/postscripts.js') {
                assert(header.includes('A later indexed module may contribute or replace named functions in this startup phase.'), source);
                const hooks = require(source);
                assert.deepStrictEqual(hooks, {}, 'Generated startup hooks must contribute no behavior');
                assert(Object.isExtensible(hooks), 'Generate plain startup exports for ' + source);
            }
            for (const field of ['module', 'description', 'override']) {
                assert(new RegExp('^ \\* @' + field + ' \\S+', 'm').test(header), 'Missing ' + field + ' for ' + source);
            }
        }
    }

    const report = structureComplianceQualityService.collectReport({
        rootDir: projectHome,
        includeInfo: false
    });
    assert.strictEqual(report.errorCount, 0, 'Generated structure must not contain audit errors');
    assert.strictEqual(report.warningCount, 0, 'Generated structure must not contain audit warnings');
    assert(fs.existsSync(path.join(projectHome, 'acme/modules/acmeCore/src/router/routers.js')),
        'Capability generation must use routers.js');
    assert(fs.existsSync(path.join(projectHome, 'acme/modules/acmeCore/src/pipelines/pipelines.js')),
        'Capability generation must use pipelines.js');
    assert(fs.existsSync(path.join(projectHome, 'acme/modules/acmeCore/src/search/indexes.js')),
        'Capability generation must include search indexes.js');
    assert(fs.existsSync(path.join(projectHome, 'acme/modules/acmeCore/src/utils/enums.js')),
        'Capability generation must include enums.js');
    assert(fs.existsSync(path.join(projectHome, 'acme/modules/acmeCore/src/utils/statusDefinitions.js')),
        'Capability generation must include statusDefinitions.js');
    assert(fs.existsSync(path.join(projectHome, 'acme/modules/acmeCore/src/service/defaultAcmeCoreSampleService.js')),
        'Capability generation must include defaultAcmeCoreSampleService.js');
    assert(!fs.existsSync(path.join(projectHome, 'acme/modules/acmeCore/llm', 'README.md')),
        'Capability generation must not create module-local llm README files');
    assert(fs.existsSync(path.join(projectHome, 'acme/modules/acmeCore/llm/contracts/README.md')),
        'Capability generation must include llm/contracts/README.md');
    assert(fs.existsSync(path.join(projectHome, 'acme/modules/acmeCore/llm/examples/README.md')),
        'Capability generation must include llm/examples/README.md');
    assert(!fs.existsSync(path.join(projectHome, 'acme/modules/acmeCore/src/router/router.js')),
        'Capability generation must not create retired router.js');
    assert(!fs.existsSync(path.join(projectHome, 'acme/modules/acmeCore/src/pipelines/pipelinesDefinition.js')),
        'Capability generation must not create retired pipelinesDefinition.js');
} finally {
    fs.rmSync(projectHome, { recursive: true, force: true });
}

console.log('Nodics structure generator alignment validated');
