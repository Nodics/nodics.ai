/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/topologyPlanWorkflow
 * @description Verifies approval-first topology planning and applied topology generation against the structure compliance audit.
 * @layer test
 * @owner nTooling
 * @override Project topology workflows may extend these fixtures while preserving no-write-by-default planning and explicit apply behavior.
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const topologyPlanService = require('../src/service/generation/defaultTopologyPlanService');
const structureComplianceQualityService = require('../src/service/quality/defaultStructureComplianceQualityService');
const principleAudit = require('../src/service/quality/defaultDesignPrincipleAuditService');

const projectHome = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-topology-plan-'));
try {
    const planOnlyOptions = topologyPlanService.createOptions([
        '--name=acme',
        '--path=' + path.join(projectHome, 'acme'),
        '--groupName=acmeGroup',
        '--modules=acmeCore,acmeApi',
        '--providers=oracleProvider',
        '--envs=local',
        '--servers=apiServer',
        '--nodes=node0,node1'
    ]);
    const planOnly = topologyPlanService.createPlan(planOnlyOptions);
    assert.strictEqual(planOnly.apply, false, 'Topology planning must be no-write by default');
    assert.strictEqual(fs.existsSync(path.join(projectHome, 'acme')), false,
        'Plan-only topology command must not write project files');
    assert(planOnly.entries.some(entry => entry.kind === 'server' && entry.activeModules.includes('acmeCore')),
        'Topology plan must show server active module placement');
    assert.deepStrictEqual(planOnly.entries.find(entry => entry.kind === 'server').activeModules,
        ['acmeCore', 'acmeApi', 'oracleProvider'],
        'Selected topology must not be copied into additional capability selections');
    const secondPlan = topologyPlanService.createPlan(Object.assign({}, planOnlyOptions, {
        envs: ['preview', 'production'], servers: ['worker'], modules: [], providers: []
    }));
    for (const entry of secondPlan.entries.filter(entry => entry.kind === 'server')) {
        assert.deepStrictEqual(entry.activeModules, [],
            'Empty optional composition must stay empty for every generated environment');
    }
    assert(planOnly.validations.includes('npm run structure:audit -- --fail'),
        'Topology plan must include structure audit validation');

    const applyOptions = Object.assign({}, planOnlyOptions, { apply: true });
    const appliedPlan = topologyPlanService.createPlan(applyOptions);
    topologyPlanService.applyPlan(appliedPlan);

    const report = structureComplianceQualityService.collectReport({
        rootDir: projectHome,
        includeInfo: false
    });
    assert.strictEqual(report.errorCount, 0, 'Applied topology must not contain structure audit errors');
    assert.strictEqual(report.warningCount, 0, 'Applied topology must not contain structure audit warnings');

    const serverProperties = fs.readFileSync(path.join(projectHome,
        'acme/envs/local/apiServer/config/properties.js'), 'utf8');
    assert.strictEqual(serverProperties.match(/^ \* @owner (.+)$/m)?.[1], 'apiServer');
    const loader = require('../../nConfig/src/service/DefaultFrameworkInitializerService');
    const many = topologyPlanService.createPlan({ ...planOnlyOptions,
        modules: Array.from({ length: 12 }, (_, index) => 'feature' + index),
        servers: ['authoring', 'delivery'], nodes: ['first', 'second'] });
    const indexes = many.entries.map(entry => entry.index);
    assert.strictEqual(new Set(indexes).size, indexes.length);
    assert.deepStrictEqual(loader.sortModules(indexes.slice().reverse()), indexes);
    const server = path.join(projectHome, 'acme/envs/local/apiServer');
    const context = { roots: { project: path.join(projectHome, 'acme'), environment: path.dirname(server), server, node: path.join(server, 'node0') } };
    const selection = { groups: applyOptions.activeGroups, modules: ['acmeCore', 'acmeApi', 'oracleProvider'] };
    assert.deepStrictEqual(loader.readServerTopologyProperties(server), { activeModules: selection });
    assert.deepStrictEqual(loader.mergeDeploymentPropertyLayers(loader.deploymentPropertyLayers(context), context, {}),
        { activeModules: selection });
    assert(fs.existsSync(path.join(projectHome, 'acme/modules/oracleProvider/src/service/defaultOracleProviderSampleService.js')),
        'Applied topology must generate provider service scaffold');

    const generatedProperties = appliedPlan.entries.map(entry => {
        const file = path.join(entry.path, 'config', 'properties.js');
        assert.deepStrictEqual(Object.keys(principleAudit.readPropertySource(file, projectHome)),
            [], 'The structural selection must not be duplicated in any properties file');
        return file;
    });
    const nodeFile = path.join(context.roots.node, 'config/properties.js');
    fs.writeFileSync(nodeFile, 'module.exports = { activeModules: { modules: { $config: "replace", value: ["acmeApi"] } } };');
    delete require.cache[require.resolve(nodeFile)];
    assert.deepStrictEqual(loader.mergeDeploymentPropertyLayers(loader.deploymentPropertyLayers(context), context, {}),
        { activeModules: { groups: selection.groups, modules: ['acmeApi'] } });
    const partner = Object.create(topologyPlanService);
    partner.serverProperties = (name, groups, modules) => {
        assert.equal(name, 'apiServer');
        assert.deepStrictEqual({ groups, modules }, selection);
        return 'module.exports = { log: { level: "warn" } };';
    };
    const partnerRoot = path.join(projectHome, 'partner');
    const partnerPlan = partner.createPlan({ ...applyOptions, targetPath: partnerRoot });
    partner.applyPlan(partnerPlan);
    const partnerServer = path.join(partnerRoot, 'envs/local/apiServer');
    assert.deepStrictEqual(loader.readServerTopologyProperties(partnerServer), { activeModules: selection });
    assert.equal(require(path.join(partnerServer, 'config/properties.js')).log.level, 'warn');

    const authored = generatedProperties.map(file => fs.readFileSync(file, 'utf8'));
    assert.throws(() => topologyPlanService.applyPlan(appliedPlan), /Target path already exists/);
    assert.deepStrictEqual(generatedProperties.map(file => fs.readFileSync(file, 'utf8')), authored,
        'A repeated plan must preserve the existing properties');
} finally {
    fs.rmSync(projectHome, { recursive: true, force: true });
}

console.log('Nodics topology plan workflow validated');
