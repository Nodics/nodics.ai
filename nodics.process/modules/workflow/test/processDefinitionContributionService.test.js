/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module workflow/test/ProcessDefinitionContributionService
 * @description Validates fresh install, idempotent replay, upgrade, ownership conflict, and same-version
 *   drift rejection.
 * @layer test
 * @owner workflow
 * @override Extend the workflow test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

class NodicsError extends Error { constructor(code, message) { super(message); this.code = code; } }
global.CLASSES = { NodicsError: NodicsError };
global.CONFIG = { get: key => key === 'process' ? { definitionContributions: { maximumDefinitionsPerContribution: 2 } } : undefined };
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-process-contribution-'));
const relative = 'init-v001/records/process/definition.js';
fs.mkdirSync(path.join(root, 'data', path.dirname(relative)), { recursive: true });
fs.writeFileSync(path.join(root, 'data', relative), `module.exports = { definitions: [{
  code: 'cmsPublicationApproval', name: 'CMS Publication Approval', ownerModule: 'cms',
  graph: { nodes: [{ code: 'start', type: 'START' }, { code: 'end', type: 'END' }],
    transitions: [{ code: 'done', source: 'start', target: 'end' }] }
}] };\n`);
global.NODICS = { getRawModule: name => name === 'cms' ? { path: root } : undefined };

const records = new Map();
let published = 0;
let prepared = 0;
global.SERVICE = {
    DefaultProcessGraphValidationService: { assertValidGraph: graph => ({ valid: Boolean(graph) }) },
    DefaultProcessDefinitionLifecycleService: {
        findDefinition: async (request, code) => records.get(code),
        createDefinition: async request => { records.set(request.processDefinition.code,
            Object.assign({}, request.processDefinition, { status: 'DRAFT', currentVersion: 0 })); },
        prepareNextDraft: async request => { prepared++; records.get(request.definitionCode).status = 'DRAFT'; },
        updateDraft: async request => { Object.assign(records.get(request.definitionCode), request.processDefinition); },
        publishDraft: async request => { let record = records.get(request.definitionCode); record.status = 'PUBLISHED';
            record.currentVersion++; published++; return { data: { code: record.code, version: record.currentVersion } }; }
    }
};
const service = require('../src/service/definition/defaultProcessDefinitionContributionService');
const contribution = version => ({ moduleName: 'cms', releaseCode: 'cms:cmsPublicationApproval', version: version,
    checksum: version === '1.0.0' ? 'a'.repeat(64) : 'b'.repeat(64), owningDomain: 'cms', destinationRole: 'PROCESS',
    installer: 'PROCESS_DEFINITION', declaredFiles: [relative] });

(async () => {
    const ownerDefault = require('../config/properties').process.definitionContributions.maximumDefinitionsPerContribution;
    const source = contribution('1.0.0');
    const sample = service.loadPayload(source).definitions[0];
    const verify = (policy, count) => service.validateContribution.call({ ...service, getPolicy: () => policy },
        source, { definitions: Array.from({ length: count }, (_, i) => ({ ...sample, code: 'review' + i })) });
    assert.equal(verify({}, ownerDefault).length, ownerDefault);
    assert.throws(() => verify({}, ownerDefault + 1), /payload is invalid/);
    assert.equal(verify({ maximumDefinitionsPerContribution: '2' }, 2).length, 2);
    assert.throws(() => verify({ maximumDefinitionsPerContribution: 1 }, 2), /payload is invalid/);
    for (const value of [null, false, 0, -1, 1.5, 'unbounded', Infinity]) {
        assert.throws(() => verify({ maximumDefinitionsPerContribution: value }, 1), /limit is invalid/);
    }
    let installed = await service.installContribution({ contribution: contribution('1.0.0'), tenant: 'default' });
    assert.strictEqual(installed.data.definitions[0].version, 1);
    assert.strictEqual(published, 1);
    let replay = await service.installContribution({ contribution: contribution('1.0.0'), tenant: 'default' });
    assert.strictEqual(replay.data.definitions[0].status, 'CURRENT');
    assert.strictEqual(published, 1);
    await service.installContribution({ contribution: contribution('1.1.0'), tenant: 'default' });
    assert.strictEqual(prepared, 1);
    assert.strictEqual(published, 2);
    let record = records.get('cmsPublicationApproval');
    record.contributionCode = 'other:definition';
    await assert.rejects(service.installContribution({ contribution: contribution('1.2.0') }), /owned by another contribution/);
    record.contributionCode = 'cms:cmsPublicationApproval';
    record.contributionVersion = '1.1.0';
    record.contributionChecksum = 'c'.repeat(64);
    await assert.rejects(service.installContribution({ contribution: contribution('1.1.0') }), /changed without a version change/);
    const workflows = require('../src/router/routers').workflow.processDefinitions;
    const routes = new Map(Object.entries(workflows).map(([key, route]) => [
        ('workflow_processDefinitions_' + key).toLowerCase(), { ...route, active: true, moduleName: 'workflow', method: route.method.toLowerCase() }
    ]));
    NODICS.getRouter = (name, module) => module === 'workflow' && routes.get(name);
    SERVICE.DefaultSecuredRequestPipelineService = {
        hasAcceptedTokenType: req => req.router.authTokenTypes.includes(req.authData.tokenType),
        hasAccessGroup: req => req.router.accessGroups.includes(req.authData.userGroups[0]),
        hasRoutePermission: req => req.authData.permissions.includes(req.router.permission),
    };
    SERVICE.DefaultRequestHandlerPipelineService = { getApiExposureCategory: route => route.apiExposure,
        isApiExposureEnabled: category => category === 'processManagement' };
    const employee = { router: { operation: 'executeInit' }, authData: { userGroups: ['runtimeConfigAdminUserGroup'],
        tokenType: 'access', permissions: ['process.definition.create'] } };
    records.clear();
    const writes = published;
    await assert.rejects(service.installContribution({ ...employee, contribution: source }), { code: 'ERR_AUTH_00003' });
    assert.equal(records.size, 0);
    employee.authData.permissions.push('process.definition.publish');
    await service.installContribution({ ...employee, contribution: source });
    assert.equal(published, writes + 1);
    employee.authData.permissions = [];
    await service.installContribution({ ...employee, contribution: source });
    assert.equal(published, writes + 1);
    employee.authData.permissions = ['process.definition.publish'];
    await assert.rejects(service.installContribution({ ...employee, contribution: contribution('1.1.0') }), { code: 'ERR_AUTH_00003' });
    assert.equal(records.get('cmsPublicationApproval').status, 'PUBLISHED');
    employee.authData.permissions.push('process.definition.update');
    await service.installContribution({ ...employee, contribution: contribution('1.1.0') });
    assert.equal(published, writes + 2);
    console.log('Process definition contribution installation validated');
})().finally(() => fs.rmSync(root, { recursive: true, force: true })).catch(error => { console.error(error); process.exit(1); });
