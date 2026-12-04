/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module workflow/test/ManualReviewSample
 * @description Exercises Sample discovery, exact member qualification, human reviewer admission and original requester replay.
 * @layer test
 * @owner workflow
 * @override Extend the owner cases when changing the manual-review Sample contract.
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const owner = require('../src/service/definition/defaultProcessDefinitionContributionService');
const runtime = require('../src/service/operation/defaultProcessRuntimeLifecycleService');
const graph = require('../src/service/designer/defaultProcessGraphValidationService');
const release = require('../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService');

function fixture(dir = path.resolve(__dirname, '..')) {
    const settings = { dataReleases: { destinationEnforced: true, installers: { PROCESS_DEFINITION: 'DefaultProcessDefinitionContributionService' } } };
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    global.CONFIG = { get: key => ({ data: settings, process: {}, environment: { class: 'LOCAL' },
        runtimeRole: { code: 'PROCESS', publication: 'OPERATIONAL' } })[key] };
    global.NODICS = { getActiveModules: () => ['workflow'], getRawModule: key => key === 'workflow' ? { name: key, path: dir } : undefined,
        getSelectedEnvironmentName: () => 'isolated' };
    const service = { ...release, activeExecutions: new Map(), getInstallations: async () => [] };
    global.SERVICE = { DefaultDataReleaseService: service, DefaultProcessDefinitionContributionService: owner, DefaultProcessGraphValidationService: graph,
        DefaultProcessDefinitionLifecycleService: { findDefinition: async () => undefined } };
    const request = { tenant: 'tenantA', authData: { loginId: 'initiator', principalType: 'human', tokenType: 'access', entCode: 'A', tenant: 'tenantA' },
        releaseRequest: { dataType: 'sample', releaseCodes: ['workflow:manualWorkReview'], expectedReleases: { 'workflow:manualWorkReview': '0.0.0' } } };
    const target = service.discoverReleases('sample').find(row => row.releaseCode === 'workflow:manualWorkReview');
    return { target, request, service };
}

test('explicit native Sample catalogue preflights the one owner source, without scheduling or starting it', async () => {
    const { target, request, service } = fixture();
    assert.equal(target.selectionPolicy, 'EXPLICIT');
    assert.equal(target.destinationRole, 'PROCESS');
    assert.equal(target.version, '0.0.0');
    const merged = await owner.qualifyRelease(request);
    assert.equal(merged.checksum, target.checksum);
    const plan = await owner.planRelease(request);
    assert.deepEqual(plan.definitions.map(row => [row.code, row.action]), [['manualWorkReview', 'CREATE']]);
    assert.equal(service.isProcessDefinition({ dataType: 'sample' }), false);
    for (const change of [{ dataType: 'core' }, { modules: ['workflow'] }, { releaseCodes: [] }])
        await assert.rejects(owner.qualifyRelease({ ...request, releaseRequest: { ...request.releaseRequest, ...change } }));
    for (const change of [{ checksum: '0'.repeat(64) }, { selectionPolicy: 'DEFAULT' }, { sourceRoot: 'init-v001' },
        { destinationRole: 'PLATFORM' }, { declaredFiles: [...target.declaredFiles, 'sample-v001/records/process/other.json'] },
        { owningDomain: 'other' }, { moduleName: 'other' }, { installer: 'OTHER' }, { version: '9.9.9' }])
        assert.throws(() => owner.contributionDefinitions({ ...target, ...change }));
});

test('the declared member checksum, manual graph and reviewer identity are verified again by the owner', async t => {
    const modulePath = path.resolve(__dirname, '..'), temp = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-workflow-manual-'));
    t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
    const section = require('../data/manifest.json').sections.manualWorkReview;
    const member = Object.keys(section.files)[0];
    fs.mkdirSync(path.join(temp, 'data', path.dirname(member)), { recursive: true });
    fs.writeFileSync(path.join(temp, 'data', 'manifest.json'), JSON.stringify({ contractVersion: 2, module: 'workflow', sections: { manualWorkReview: section } }));
    const file = path.join(temp, 'data', member);
    fs.copyFileSync(path.join(modulePath, 'data', member), file);
    const { target } = fixture(temp);
    const source = owner.loadManualSample(target);
    for (const mutate of [
        item => { item.graph.nodes[1].type = 'ACTION'; },
        item => { item.graph.nodes[1].assignee = 'employee'; },
        item => { item.graph.nodes[1].dueAt = 'tomorrow'; },
        item => { item.graph.transitions[1].target = 'start'; },
        item => { item.policy.actorPolicy.permission = 'other.manage'; },
        item => { item.ownerModule = 'other'; },
        item => { item.trigger = 'automatic'; },
    ]) {
        const altered = structuredClone(source); mutate(altered.definitions[0]);
        assert.throws(() => owner.validateManualSample(altered));
    }
    fs.appendFileSync(file, '\n');
    assert.throws(() => owner.loadManualSample(target));
});

test('manual starts derive the employee and Enterprise and retain the existing permission and tenant checks at review', async () => {
    const { target, request } = fixture();
    const definition = owner.loadManualSample(target).definitions[0];
    const version = { ...definition, definitionCode: definition.code, version: 1, contributionOwner: 'workflow' };
    const input = { source: 'axis' };
    const context = runtime.manualReviewStartContext(request, version, input);
    assert.deepEqual(context, { source: 'axis', enterpriseCode: 'A', requestedBy: 'initiator' });
    assert.deepEqual(input, { source: 'axis' });
    for (const denied of [{ requestedBy: 'another' }, { enterpriseCode: 'B' }])
        assert.throws(() => runtime.manualReviewStartContext(request, version, denied));
    for (const auth of [{ tenant: 'other' }, { isSystem: true }, { tokenType: 'service' }, { principalType: 'service' }])
        assert.throws(() => runtime.manualReviewStartContext({ ...request, authData: { ...request.authData, ...auth } }, version, {}));
    assert.deepEqual(runtime.manualReviewStartContext(request, { contributionOwner: 'cms' }, input), input);
    const body = { definitionCode: version.definitionCode, context: input };
    const instance = { definitionCode: version.definitionCode, version: 1, startCompleted: true, context,
        startFingerprint: runtime.startFingerprint(request, body, version) };
    assert.equal((await runtime.replayStart(request, body, instance)).data.instance, instance);
    const another = { ...request, authData: { ...request.authData, loginId: 'otherEmployee' } };
    await assert.rejects(runtime.replayStart(another, body, instance));
    const permissions = { getGrantedPermissions: r => r.authData.permissions, getRouteActionAuthorizationConfig: () => ({}),
        isPermissionGranted: (code, granted) => granted.includes(code) };
    SERVICE.DefaultSecuredRequestPipelineService = permissions;
    const reviewer = { ...another, authData: { ...another.authData, permissions: ['process.task.complete'] } };
    assert.equal(runtime.taskReviewerEligibility(reviewer, instance, version.policy).eligible, true);
    for (const change of [{ permissions: [] }, { entCode: 'B' }, { tenant: 'other' }])
        assert.equal(runtime.taskReviewerEligibility({ ...reviewer, authData: { ...reviewer.authData, ...change } }, instance, version.policy).eligible, false);
});
