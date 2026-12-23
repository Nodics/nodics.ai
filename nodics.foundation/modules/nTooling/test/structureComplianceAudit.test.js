/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/structureComplianceAudit
 * @description Verifies that the structure compliance audit reports Nodics structure-matrix gaps without mutating project files.
 * @layer test
 * @owner nTooling
 * @override Additional structure-matrix rules may extend this fixture while preserving report-only audit behavior and explicit fail-on-gap mode.
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const structureComplianceQualityService = require('../src/service/quality/defaultStructureComplianceQualityService');

function write(filePath, content) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content, 'utf8');
}

function packageJson(name, kind, owns, extra) {
    return JSON.stringify(Object.assign({
        name: name,
        version: '0.0.0',
        description: name + ' fixture module',
        index: '9000.0',
        main: 'nodics.js',
        nodics: {
            kind: kind,
            displayName: name + ' Fixture',
            runtimeModule: true,
            loadableByNodicsModuleLoader: true,
            owns: owns || ['configuration', 'llm'],
            runtime: {
                router: false,
                publish: false,
                web: false
            }
        }
    }, extra || {}), null, 2);
}

function createModule(rootPath, relativePath, name, kind, owns, extraPackage, propertiesSource) {
    const modulePath = path.join(rootPath, relativePath);
    write(path.join(modulePath, 'package.json'), packageJson(name, kind, owns, extraPackage));
    write(path.join(modulePath, 'nodics.js'), 'module.exports = {};\n');
    write(path.join(modulePath, 'AGENTS.md'), '# ' + name + ' Agents\n');
    write(path.join(modulePath, 'README.md'), '# ' + name + '\n');
    write(path.join(modulePath, 'llm/contracts/README.md'), '# Contracts\n');
    write(path.join(modulePath, 'llm/examples/README.md'), '# Examples\n');
    write(path.join(modulePath, 'config/properties.js'), propertiesSource || 'module.exports = {};\n');
    write(path.join(modulePath, 'config/prescripts.js'), 'module.exports = {};\n');
    write(path.join(modulePath, 'config/postscripts.js'), 'module.exports = {};\n');
    return modulePath;
}

function findingCodes(report) {
    return report.findings.map(finding => finding.code);
}

const projectHome = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-structure-audit-'));
try {
    createModule(projectHome, 'acme', 'acme', 'project', ['composition', 'configuration', 'llm'], {
        groupName: 'acmeGroup'
    });
    createModule(projectHome, 'acme/envs', 'envs', 'group', ['composition', 'configuration', 'llm']);
    createModule(projectHome, 'acme/envs/local', 'local', 'group', ['composition', 'configuration', 'llm']);
    createModule(projectHome, 'acme/envs/local/apiServer', 'apiServer', 'server',
        ['composition', 'configuration', 'router', 'service', 'utility', 'llm'],
        {},
        'module.exports = { activeModules: { groups: [], modules: ["apiServer"] } };\n');
    fs.writeFileSync(path.join(projectHome, 'acme/envs/local/apiServer/config/properties.js'), [
        'const helper = require("../config/runtime-properties");',
        'const modules = ["apiServer"].map(value => value);',
        'module.exports = helper ? { activeModules: { groups: [], modules } } : {};',
        ''
    ].join('\n'));
    write(path.join(projectHome, 'acme/envs/local/apiServer/src/router/routers.js'), 'module.exports = {};\n');
    write(path.join(projectHome, 'acme/envs/local/apiServer/src/router/appConfig.js'), 'module.exports = {};\n');
    write(path.join(projectHome, 'acme/envs/local/apiServer/src/service/defaultSampleService.js'), [
        'module.exports = {',
        '  init: function () { return Promise.resolve(true); },',
        '  postInit: function () { return Promise.resolve(true); }',
        '};',
        ''
    ].join('\n'));
    write(path.join(projectHome, 'acme/envs/local/apiServer/src/utils/utils.js'), 'module.exports = {};\n');
    write(path.join(projectHome, 'acme/envs/local/apiServer/src/utils/enums.js'), 'module.exports = {};\n');
    write(path.join(projectHome, 'acme/envs/local/apiServer/src/utils/statusDefinitions.js'), 'module.exports = {};\n');
    createModule(projectHome, 'acme/envs/local/apiServer/node0', 'node0', 'node',
        ['configuration', 'llm'],
        {},
        'module.exports = { nodeId: "node0" };\n');

    const topologyLogicReport = structureComplianceQualityService.collectReport({ rootDir: projectHome, includeInfo: false });
    assert(topologyLogicReport.findings.some(item => item.module.endsWith('apiServer') && item.code === 'properties-executable-logic'));
    write(path.join(projectHome, 'acme/envs/local/apiServer/config/properties.js'), 'module.exports = { activeModules: { groups: [], modules: ["apiServer"] } };');
    const cleanReport = structureComplianceQualityService.collectReport({
        rootDir: projectHome,
        includeInfo: false
    });
    assert.strictEqual(cleanReport.errorCount, 0, 'Compliant fixture must not report structure errors');
    assert.strictEqual(cleanReport.warningCount, 0, 'Compliant fixture must not report structure warnings');

    for (const kind of ['project', 'application']) {
        const name = kind + 'Root';
        const root = createModule(projectHome, name, name, kind, ['composition', 'configuration', 'data', 'documentation', 'llm'],
            kind === 'project' ? { groupName: 'company' } : {});
        const manifest = path.join(root, 'data/manifest.json');
        const section = { kind: 'CONTENT_PACK', version: '0.0.0', contentPath: 'docs-v001' };
        const writeManifest = () => write(manifest, JSON.stringify({
            contractVersion: 2, module: name, sections: { documentation: section }
        }));
        const audit = () => structureComplianceQualityService.collectReport({ rootDir: root, includeRoot: true });
        write(path.join(root, 'data/.DS_Store'), 'desktop metadata');
        assert.deepStrictEqual(audit().findings, []);
        write(path.join(root, 'data/docs-v001/records/documentation/article.js'), 'module.exports = {};');
        writeManifest();
        assert.deepStrictEqual(audit().findings, [], 'Project documentation is an allowed root contribution');
        section.contentPath = 'docs-v002';
        writeManifest();
        assert(findingCodes(audit()).includes('project-data-ownership'));
        section.contentPath = 'docs-v001';
        section.kind = 'DATA_RELEASE';
        writeManifest();
        assert(findingCodes(audit()).includes('project-data-ownership'));
        write(path.join(root, 'data/sample-v001/records/item.js'), 'module.exports = {};');
        write(path.join(root, 'src/service/defaultUnexpectedService.js'), 'module.exports = {};');
        assert.strictEqual(findingCodes(audit()).filter(code => code === 'project-runtime-folder').length, 2);
    }

    const badModule = createModule(projectHome, 'badProject', 'badProject', 'project', ['configuration', 'llm'], {}, [
        'module.exports = {',
        '  activeModules: { groups: [], modules: [] }',
        '};',
        ''
    ].join('\n'));
    fs.mkdirSync(path.join(badModule, 'src/router'), { recursive: true });
    write(path.join(badModule, 'src/router/router.js'), 'module.exports = {};\n');

    const gapReport = structureComplianceQualityService.collectReport({
        rootDir: projectHome,
        includeInfo: false
    });
    const codes = findingCodes(gapReport);
    assert(codes.includes('missing-project-group-name'),
        'Audit must report project metadata without groupName');
    assert(codes.includes('active-modules-outside-server'),
        'Audit must report activeModules outside server configuration');
    assert(codes.includes('retired-router-file'),
        'Audit must report retired router.js files');
    createModule(projectHome, 'logicConfig', 'logicConfig', 'capability', ['configuration', 'llm'], {}, [
        'module.exports = {',
        '  sample: { values: [1, 2, 3].map(value => value * 2) }',
        '};',
        ''
    ].join('\n'));
    const logicGapReport = structureComplianceQualityService.collectReport({
        rootDir: projectHome,
        includeInfo: false
    });
    assert(findingCodes(logicGapReport).includes('properties-executable-logic'),
        'Audit must report executable logic inside properties.js');
    write(path.join(badModule, 'docs/README.md'), '# Duplicate documentation entry\n');
    const docsGapReport = structureComplianceQualityService.collectReport({
        rootDir: projectHome,
        includeInfo: false
    });
    assert(findingCodes(docsGapReport).includes('parallel-module-docs'),
        'Audit must reject parallel module docs directories');
    createModule(projectHome, 'documentationOwner', 'documentationOwner', 'capability', ['configuration', 'documentation', 'llm']);
    write(path.join(projectHome, 'documentationOwner/docs/catalogue.json'), '{"documents":[]}\n');
    const documentationOwnerReport = structureComplianceQualityService.collectReport({
        rootDir: projectHome,
        includeInfo: false
    });
    assert(documentationOwnerReport.findings.some(finding => finding.module === 'documentationOwner'
        && finding.code === 'parallel-module-docs'),
    'Documentation ownership must not permit a second docs authoring source');
    const dataOwner = createModule(projectHome, 'dataOwner', 'dataOwner', 'capability', ['configuration', 'data', 'llm']);
    write(path.join(dataOwner, 'data/manifest.json'), JSON.stringify({
        contractVersion: 2,
        module: 'dataOwner',
        sections: {
            sample: {
                kind: 'DATA_RELEASE',
                dataType: 'sample',
                version: '0.0.0',
                files: {}
            }
        }
    }));
    write(path.join(dataOwner, 'data/sample-v001/release.descriptor.json'), JSON.stringify({
        sections: {
            sample: {
                capability: {
                    code: 'data.owner',
                    displayName: 'Data Owner',
                    type: 'FOUNDATION_DATA',
                    group: 'FOUNDATION_DATA',
                    businessOutcome: 'Prepare governed fixture data.'
                }
            }
        }
    }));
    const descriptorReport = structureComplianceQualityService.collectReport({
        rootDir: projectHome,
        includeInfo: false
    });
    assert(!descriptorReport.findings.some(finding => finding.module === 'dataOwner'
        && finding.code.startsWith('invalid-release-descriptor')),
    'Audit must permit bounded release descriptor capability metadata');
    write(path.join(dataOwner, 'data/sample-v001/release.descriptor.json'), JSON.stringify({
        sections: {
            sample: {
                capability: {
                    code: 'bad code',
                    token: 'secret'
                }
            }
        }
    }));
    const badDescriptorReport = structureComplianceQualityService.collectReport({
        rootDir: projectHome,
        includeInfo: false
    });
    assert(findingCodes(badDescriptorReport).includes('invalid-release-descriptor-capability-field'),
        'Audit must reject unsupported release descriptor capability fields');
    assert(findingCodes(badDescriptorReport).includes('invalid-release-descriptor-capability-code'),
        'Audit must reject invalid release descriptor capability codes');
    // Shared schema source must never silently opt into an independent database scope.
    for (const [name, roles] of [
        ['sharedRecords', ['schemaContribution']], ['unclassified', []],
        ['conflicting', ['schema', 'schemaContribution']], ['missingSource', ['schemaContribution']]
    ]) {
        const dir = createModule(projectHome, name, name, 'capability', ['configuration', 'llm', ...roles]);
        if (name !== 'missingSource') write(path.join(dir, 'src/schemas/schemas.js'),
            'module.exports = { ' + name + ': { record: { model: true } } };');
    }
    const missingManifest = createModule(projectHome, 'unsealed', 'unsealed', 'capability', ['configuration', 'llm', 'data']);
    write(path.join(missingManifest, 'data/backoffice/labels.json'), '{}');
    const generatedOnly = createModule(projectHome, 'generatedOnly', 'generatedOnly', 'server', ['configuration', 'llm']);
    write(path.join(generatedOnly, 'src/controller/gen/defaultItemController.js'), 'module.exports = {};');
    const composition = createModule(projectHome, 'composition', 'composition', 'capability', ['configuration', 'llm'], {},
      'module.exports = { activeModules: { compositions: { example: { modules: ["optional"] } } } };');
    const dependencyRoot = path.join(projectHome, 'acme');
    createModule(dependencyRoot, 'modules/child', 'child', 'capability', ['configuration'], { dependencies: {}, devDependencies: { example: '1' } });
    const dependencyReport = structureComplianceQualityService.collectReport({ rootDir: dependencyRoot, includeRoot: true });
    assert.strictEqual(dependencyReport.findings.filter(item => item.code === 'child-dependency-manifest').length, 2);
    fs.rmSync(path.join(dependencyRoot, 'modules/child'), { recursive: true, force: true });

    const runtimeDirectory = require('../../nConfig/config/properties').servers.default.storage.root;
    write(path.join(generatedOnly, runtimeDirectory, 'import/untrusted/package.json'), '{invalid');
    write(path.join(generatedOnly, runtimeDirectory, 'import/untrusted/nodics.js'), 'invalid');
    const supported = structureComplianceQualityService.collectReport({ rootDir: projectHome, includeInfo: false });
    assert(!supported.findings.some(item => item.module === 'generatedOnly' && item.code === 'owns-missing-source'));
    assert(!supported.findings.some(item => item.module === 'composition' && item.code === 'active-modules-outside-server'));
    const reported = (name, code) => supported.findings.some(item => item.module === name && item.code === code);
    assert(!supported.findings.some(item => item.module === 'sharedRecords'));
    assert(reported('unclassified', 'owns-missing-source'));
    assert(reported('conflicting', 'invalid-schema-contribution'));
    assert(reported('missingSource', 'invalid-schema-contribution'));
    assert(reported('unsealed', 'missing-data-manifest'));
    assert(structureComplianceQualityService.hasComplianceGaps(gapReport),
        'Audit must expose gaps for fail-on-gap mode');
} finally {
    fs.rmSync(projectHome, { recursive: true, force: true });
}

console.log('Nodics structure compliance audit validated');
