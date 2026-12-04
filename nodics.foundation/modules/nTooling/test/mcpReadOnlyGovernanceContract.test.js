/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/mcpReadOnlyGovernanceContract
 * @description Verifies the first MCP governance slice remains read-only and reports workspace, module, AGENTS, generated-context, and change-impact guidance from existing Nodics contracts.
 * @layer test
 * @owner nTooling
 * @override Future MCP transport tests may extend these assertions, but must not weaken read-only source-of-truth boundaries.
 */
const assert = require('assert');
const path = require('path');

const readOnlyGovernanceService = require('../src/service/mcp/defaultMcpGovernanceService');
const validationService = require('../src/service/mcp/defaultMcpValidationService');
const runtimeContextService = require('../src/service/mcp/defaultMcpRuntimeContextService');
const mutationGuardService = require('../src/service/mcp/defaultMcpMutationGuardService');
const toolingCommandService = require('../src/service/defaultToolingCommandService');

const repositoryRoot = path.resolve(__dirname, '../../..');
const report = readOnlyGovernanceService.createReport({
    home: repositoryRoot,
    path: 'modules/nTooling/src/service/mcp/defaultMcpGovernanceService.js',
    changePaths: [
        'modules/nTooling/src/service/mcp/defaultMcpGovernanceService.js',
        'modules/nSetup/llm/standards/module-generation-guide.md'
    ]
});

assert.strictEqual(report.readOnly, true, 'MCP governance report must be read-only');
assert(report.forbidden.some(rule => rule.includes('Do not persist architecture or configuration inside MCP')),
    'MCP report must reject hidden architecture/configuration authority');
assert(report.workspace.moduleCount > 0, 'Workspace summary must include discovered modules');
assert(report.workspace.sourceOfTruthContracts.includes('modules/nSetup/llm/ai-enablement-index.md'),
    'Workspace summary must reference existing LLM source-of-truth contracts');
assert(report.modules.some(moduleObject => moduleObject.name === 'nTooling'),
    'Module discovery must include nTooling');
assert.strictEqual(report.lookup.owningModule, 'nTooling',
    'Path lookup must resolve the nearest owning module');
assert(report.lookup.nearestAgents.some(agent => agent.path === 'modules/nTooling/AGENTS.md'),
    'Nearest AGENTS lookup must include the module guidance file');
assert.strictEqual(report.lookup.generatedContext.contextPath, 'modules/nTooling/llm/generated/module-context.md',
    'Generated module context lookup must point at the owning module context');
assert(report.changeImpact[0].artifactTypes.includes('source or support file') ||
    report.changeImpact[0].artifactTypes.includes('service behavior'),
'Change-impact guidance must classify source paths');
assert(report.changeImpact[1].artifactTypes.includes('documentation and AI guidance'),
    'Change-impact guidance must classify LLM documentation paths');
assert.throws(() => {
    readOnlyGovernanceService.createReport({
        home: repositoryRoot,
        path: '../outside'
    });
}, /must stay inside the selected Nodics home/,
'MCP governance lookup must not read outside the selected home');

const frameworkHome = path.dirname(repositoryRoot);
const frameworkReport = readOnlyGovernanceService.createReport({ home: frameworkHome });
const groupReferences = report.workspace.sourceOfTruthContracts;
assert.strictEqual(groupReferences.length, 6);
assert.deepStrictEqual(frameworkReport.workspace.sourceOfTruthContracts,
    groupReferences.map(name => name === 'AGENTS.md' ? name : 'nodics.foundation/' + name));
for (const home of [frameworkHome, repositoryRoot]) {
    const plan = mutationGuardService.createPlan({ home, action: 'documentation-update' });
    const guide = plan.sourceOfTruth.find(source => source.endsWith('/documentation-impact-contract.md'));
    assert(require('fs').statSync(path.resolve(home, guide)).isFile());
    assert.strictEqual(plan.requiresExplicitApproval, true);
}
for (const [example, category] of [
    ['config/properties.js', 'layered properties'], ['config/postscripts.js', 'startup extension script'],
    ['src/schemas/schemas.js', 'schema definition'], ['src/router/routers.js', 'router definition'],
    ['src/service/payment.js', 'service behavior'], ['src/controller/contact.js', 'API layer'],
    ['src/pipelines/pipelines.js', 'pipeline or event extension'], ['data/manifest.json', 'module-owned data'],
    ['test/contract.test.js', 'test coverage'], ['gen/model.js', 'generated artifact']
]) {
    const rootCategories = readOnlyGovernanceService.classifyArtifact(example);
    assert(rootCategories.includes(category), example);
    assert.deepStrictEqual(rootCategories, readOnlyGovernanceService.classifyArtifact('module/' + example));
}
const moduleHome = path.join(repositoryRoot, 'modules/nTooling');
assert.deepStrictEqual(readOnlyGovernanceService.createReport({ home: moduleHome }).workspace.sourceOfTruthContracts, ['AGENTS.md']);
const documentationPlan = {
    home: repositoryRoot, action: 'documentation-update', inputs: { owningModule: 'nTooling' }
};
assert(mutationGuardService.createPlan(documentationPlan).missingInputs.includes('targetPath'));
for (const selector of [{ targetPath: 'modules/nTooling' }, { target: 'modules/nTooling' },
    { inputs: { owningModule: 'nTooling', targetPath: 'modules/nTooling' } }]) {
    const plan = mutationGuardService.createPlan({ ...documentationPlan, ...selector });
    assert.strictEqual(plan.target.owningModule, 'nTooling');
    assert.strictEqual(plan.target.path, 'modules/nTooling');
    assert.strictEqual(plan.ready, true);
    assert.strictEqual(plan.executableByDefault, false);
}
assert.throws(() => mutationGuardService.createPlan({
    ...documentationPlan, target: 'modules/nTooling', inputs: { owningModule: 'nTooling', targetPath: 'modules/nSetup' }
}), /target paths must match/);
const externalGuide = mutationGuardService.createPlan({ home: moduleHome }).sourceOfTruth[0];
assert(externalGuide.startsWith('Framework repository: nodics.foundation/'));
assert.throws(() => mutationGuardService.createPlan({ home: moduleHome, action: 'constructor' }), /Unsupported MCP mutation action/);

const registry = toolingCommandService.loadCommands(repositoryRoot);
assert.strictEqual(registry['mcp:governance'].sourceModule, 'nTooling',
    'nTooling must own the default read-only MCP governance command');
assert.strictEqual(registry['mcp:governance'].handler, '@nTooling/mcp-governance',
    'MCP governance command must use the read-only command adapter');
assert.strictEqual(registry['mcp:validate'].handler, '@nTooling/mcp-validate',
    'MCP validation command must use the approved validation adapter');
assert.strictEqual(registry['mcp:validate'].service, 'defaultMcpValidationService',
    'MCP validation command must point at a standard mergeable service name');
assert.strictEqual(registry['mcp:runtime-context'].handler, '@nTooling/mcp-runtime-context',
    'MCP runtime context command must use the source-backed runtime adapter');
assert.strictEqual(registry['mcp:mutation-plan'].handler, '@nTooling/mcp-mutation-plan',
    'MCP mutation planning command must use the guarded planning adapter');
assert.strictEqual(registry['mcp:mutation-plan'].service, 'defaultMcpMutationGuardService',
    'MCP mutation planning command must point at a standard mergeable service name');

const approvedChecks = validationService.getApprovedChecks();
assert(approvedChecks['ai:validate'], 'MCP validation catalog must include ai:validate');
assert.throws(() => validationService.resolveChecks(['npm:unsafe']), /Unsupported MCP validation check/,
    'MCP validation must reject commands outside the approved catalog');

assert.strictEqual(approvedChecks['test:tooling'].command, 'nodics test:suite --suite=tooling');
assert.strictEqual(approvedChecks['test:config'].scope, 'framework');
assert.strictEqual(approvedChecks['llm:validate'].scope, 'target');
assert.throws(() => validationService.resolveChecks(['constructor']), /Unsupported MCP validation check/);
assert.throws(() => validationService.runCheck(repositoryRoot, 'unlisted'), /Unsupported MCP validation check/);

const runtimeContext = runtimeContextService.createRuntimeContext({
    home: repositoryRoot,
    path: 'modules/nTooling'
});
assert.strictEqual(runtimeContext.runtimeBootstrap, false,
    'MCP runtime context must not bootstrap the runtime');
assert.strictEqual(runtimeContext.selectedServer.name, 'nTooling',
    'MCP runtime context must resolve the selected source-backed module');
assert.strictEqual(runtimeContext.selectedServer.path, 'modules/nTooling',
    'MCP runtime context must report the current module path');
assert.strictEqual(runtimeContext.activeModuleDeclaration.source, null,
    'An ordinary capability with unrelated groups or modules has no activation declaration');
const fs = require('node:fs'), os = require('node:os');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-mcp-activation-'));
try {
    fs.writeFileSync(path.join(scratch, 'package.json'), JSON.stringify({ name:'sampleProject', index:'1001.0',
        nodics:{ kind:'application', runtimeModule:true } }));
    const environment = path.join(scratch,'envs','dev');
    fs.mkdirSync(environment,{recursive:true});
    fs.writeFileSync(path.join(environment,'package.json'),JSON.stringify({name:'dev',nodics:{kind:'group',runtimeModule:true}}));
    fs.writeFileSync(path.join(environment,'nodics.js'),'module.exports = {};');
    const server = path.join(environment,'testServer');
    fs.mkdirSync(path.join(server,'config'),{recursive:true});
    fs.writeFileSync(path.join(server,'nodics.js'),'module.exports = {};');
    fs.writeFileSync(path.join(server,'package.json'),JSON.stringify({ name:'testServer', index:'1002.0',
        nodics:{ kind:'server', runtimeModule:true, activeModules:{
            groups:[{ $config:'composition', name:'sample', field:'frameworkGroups', spread:true }],
            modules:['profile'],
        } } }));
    fs.writeFileSync(path.join(server,'config','properties.js'), "module.exports = { other:{modules:['display-only']}, activeModules:{ modules:['search'] } };");
    const result = runtimeContextService.createRuntimeContext({ home:scratch, framework:frameworkHome, server:'testServer' });
    assert.equal(result.runtimeBootstrap,false);
    assert.equal(result.environment.name,'dev');
    assert.deepEqual(result.activeModuleDeclaration.modules,['profile','search']);
    assert.deepEqual(result.activeModuleDeclaration.unresolvedModules,[]);
    assert.deepEqual(result.activeModuleDeclaration.declarations.map(layer=>layer.source),
        ['envs/dev/testServer/package.json','envs/dev/testServer/config/properties.js']);
    assert.deepEqual(result.activeModuleDeclaration.declarations[0].bindings,
        [{field:'groups', operator:'composition', name:'sample', selection:'frameworkGroups'}]);
} finally { fs.rmSync(scratch,{recursive:true,force:true}); }

const mutationPlan = mutationGuardService.createPlan({
    home: repositoryRoot,
    action: 'module-skeleton',
    targetPath: 'customerProject/modules',
    inputs: {
        moduleName: 'customerFeature',
        kind: 'capability'
    }
});
assert.strictEqual(mutationPlan.executableByDefault, false,
    'MCP mutation plans must not execute by default');
assert.strictEqual(mutationPlan.requiresExplicitApproval, true,
    'MCP mutation plans must require explicit approval');
assert(mutationPlan.missingInputs.includes('approvedHierarchy'),
    'Module skeleton planning must require approved hierarchy evidence');

assert.strictEqual(mutationPlan.validationDirectories['nodics module:metadata:validate'], repositoryRoot);
assert.strictEqual(mutationPlan.validationDirectories['nodics test:suite --suite=tooling'], frameworkHome);
assert(mutationPlan.validation.every(command => command.startsWith('nodics ')));

console.log('MCP read-only governance contract validated');
