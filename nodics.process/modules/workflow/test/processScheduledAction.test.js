/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module workflow/test/processScheduledAction
 * @description Verifies real owner graph declarations and the boundary between an actual reviewed firing and an ordinary start.
 * @layer test
 * @owner workflow
 * @override Preserve authority, expiry, receiver and original-instance assertions for each scheduled graph.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/service/operation/defaultProcessScheduledActionService');
const editorial = require('../../../../nodics.wcms/modules/editorial/config/properties').process.actionAdapters.definitions;
const digital = require('../../../../nodics.commerce/modules/digitalCommerce/modules/digitalCore/config/properties').process.actionAdapters.definitions;
const editorialGraph = require('../../../../nodics.wcms/modules/editorial/data/init-v001/records/process/editorialWorkflowDefinitionData').definitions[1];
const digitalGraph = require('../../../../nodics.commerce/modules/digitalCommerce/modules/digitalCore/data/init-v001/records/process/digitalCouponExpiryReminderDefinitionData').definitions[0];

for (const graph of [editorialGraph, digitalGraph]) test(graph.code + ' requires an actual firing, exact receiver and live original activation on retry', async () => {
  const ownerRegistry = require('../src/service/operation/defaultProcessActionAdapterRegistryService');
  const selected = Object.fromEntries(Object.entries({ ...editorial, ...digital }).map(([key, action]) =>
    [key, ownerRegistry.selectedAction(key, key.split('.')[0], action)]));
  global.CLASSES = { NodicsError: class extends Error {} };
  global.CONFIG = { get: () => ({}) };
  global.NODICS = { getEnvironmentName: () => 'project', getSelectedEnvironmentName: () => 'env', getServerName: () => 'process' };
  const registry = { declaredOwnerAction: key => selected[key], actionKey: a => a.moduleName + '.' + a.operation,
    resolveRemoteTarget: d => ({ targetAuthority: { ...d.targetAuthority, server: 'receiver', environment: 'env' } }) };
  const source = graph.ownerModule;
  const version = { definitionCode: graph.code, graph: graph.graph, version: 3, contributionOwner: source,
    checksum: 'a'.repeat(64), contributionChecksum: 'b'.repeat(64) };
  const trigger = { scheduledRelationshipId: 'original', code: 'trigger', cronJobCode: 'job', ownerModule: source, triggerType: 'CRON', definitionCode: graph.code, version: 3 };
  const cron = { revision: 2, digest: 'c'.repeat(64), actor: 'operator', expression: '0 0 * * * *', context: {} };
  const authData = { entCode: 'enterprise', tenant: 't', principalType: 'service', runtimeInstanceId: 'process0',
    runtimeScope: { projectCode: 'project', environmentCode: 'env', serverCode: 'process' } };
  const life = { resolveStartVersion: async () => version, inspectScheduleTrigger: async () => ({
    triggerCode: trigger.code, cronJobCode: trigger.cronJobCode, version: version.version, scheduledAction: service.declaration(trigger, version) }) };
  global.SERVICE = { DefaultProcessActionAdapterRegistryService: registry, DefaultProcessRuntimeLifecycleService: life,
    DefaultCronJobScheduleLifecycleService: { currentScheduledAction: async () => cron },
    DefaultServiceTokenService: { requireRuntimePrincipal: r => r.authData },
    DefaultModuleRegistrationAgentService: { getInstanceId: () => 'process0' },
    DefaultCronJobRuntimeService: { ownsFiring: job => job === actual },
    DefaultSecuredRequestPipelineService: { isPermissionGranted: (p, grants) => grants.includes(p), getGrantedPermissions: r => r.authData.permissions || [] } };
  const domainAction = graph.graph.nodes.find(node => node.type === 'ACTION');
  const declaration = selected[registry.actionKey(domainAction.action)];
  if (source === 'editorial') {
    trigger.schedule = { runAt: '2026-11-15T10:00:00Z', subject: { articleCode: 'news', articleRevision: 4, reviewInstanceCode: 'review', enterpriseCode: 'enterprise' } };
    const employee = { tenant: 't', authData: { tenant: 't', entCode: 'enterprise', loginId: 'editor', tokenType: 'access', principalType: 'human', permissions: [] } };
    await assert.rejects(service.bindSubject(employee, trigger, { contributionOwner: source }));
    employee.authData.permissions.push('editorial.publish.schedule');
    await service.bindSubject(employee, trigger, { contributionOwner: source });
    const before = trigger.schedule.subject.articleRevision;
    trigger.schedule.subject.articleRevision++;
    assert.throws(() => service.declaration(trigger, version));
    trigger.schedule.subject.articleRevision = before;
  }
  const actual = { getDefinition: () => ({ jobDetail: { scheduleLifecycle: { scheduledActionAuthority: true } } }) };
  const request = { tenant: 't', authData, job: actual };
  const firedAt = '2026-11-15T10:00:01.000Z';
  const body = { correlationId: 'cron:job:trigger:' + firedAt, context: {
    source: 'cronjob', cronJobCode: 'job', cronJobTenant: 't', scheduledExpression: cron.expression, firedAt } };
  const firing = await service.capture(request, trigger, body);
  assert.deepEqual(await service.capture(request, trigger, body), firing);
  assert.equal(firing.enterprise, 'enterprise'); assert.equal(firing.action.owner, source);
  assert.equal(firing.action.receiver.server, 'receiver');
  const instance = { code: firing.instanceCode, status: 'RUNNING', context: firing.context, scheduledFiring: firing,
    definitionCode: graph.code, version: 3 };
  life.requireInstance = async () => instance;
  const exec = { instance, node: domainAction };
  assert.equal((await service.current(request, exec, declaration)).actor, 'operator');
  await assert.rejects(service.capture({ ...request, job: { ...actual } }, trigger, body));
  await assert.rejects(service.capture(request, trigger, { ...body, context: { ...body.context, enterpriseCode: 'foreign' } }));
  await assert.rejects(service.current({ ...request, authData: { entCode: 'foreign' } }, exec, declaration));
  const scheduler = SERVICE.DefaultCronJobScheduleLifecycleService;
  const readCron = scheduler.currentScheduledAction;
  try {
    scheduler.currentScheduledAction = async () => { authData.entCode = 'changed'; return cron; };
    await assert.rejects(service.capture(request, trigger, body));
    authData.entCode = 'enterprise';
    await assert.rejects(service.current(request, exec, declaration));
    authData.entCode = 'enterprise';
    scheduler.currentScheduledAction = async () => { instance.version++; return cron; };
    await assert.rejects(service.current(request, exec, declaration));
    instance.version--;
    scheduler.currentScheduledAction = async (req, selected) => { selected.triggerCode = 'other'; return cron; };
    await assert.rejects(service.current(request, exec, declaration));
  } finally { scheduler.currentScheduledAction = readCron; authData.entCode = 'enterprise'; }
  trigger.scheduledRelationshipId = 'reactivated';
  await assert.rejects(service.current(request, exec, declaration));
  trigger.scheduledRelationshipId = 'original';
  cron.revision++;
  await assert.rejects(service.current(request, exec, declaration));
  cron.revision--;
  instance.context = { ...instance.context, extra: true };
  await assert.rejects(service.current(request, exec, declaration));
  instance.context = firing.context;
  instance.scheduledFiring = undefined;
  await assert.rejects(service.current(request, exec, declaration));
  assert.throws(() => service.protectTriggerSubject({ model: { $set: { 'scheduledSubjectApproval.actor': 'another' } } }));
});


test('a repeated tick for a completed one-time schedule reads its own original occurrence', async () => {
    const lifecycle = require('../src/service/operation/defaultProcessRuntimeLifecycleService');
    global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
    const request = { tenant: 't', authData: { tenant: 't', entCode: 'e' } };
    const body = { definitionCode: 'publication', version: 2, instanceCode: 'original',
        context: { firedAt: '2026-11-01T12:00:00Z', correlationId: 'tick-one', articleCode: 'article' } };
    const firing = { instanceCode: body.instanceCode, context: body.context, actor: 'scheduler',
        action: { schedule: { runAt: body.context.firedAt } }, activationRevision: 2 };
    const saved = { code: body.instanceCode, definitionCode: body.definitionCode, version: 2, startCompleted: true,
        scheduledFiring: firing, startFingerprint: lifecycle.startFingerprint(request, body, body) };
    const retry = structuredClone(firing);
    Object.assign(retry.context, { firedAt: '2026-11-01T12:01:00Z', correlationId: 'tick-two' });
    assert.equal((await lifecycle.replayStart(request, { ...body, context: retry.context }, saved, retry)).data.instance, saved);
    await assert.rejects(lifecycle.replayStart(request, body, saved), { code: 'ERR_PROCESS_00026' });
    await assert.rejects(lifecycle.replayStart(request, body, { ...saved, scheduledFiring: undefined }, firing), { code: 'ERR_PROCESS_00026' });
    await assert.rejects(lifecycle.replayStart(request, body, saved, { ...firing, activationRevision: 3 }), { code: 'ERR_PROCESS_00026' });
    await assert.rejects(lifecycle.replayStart(request, body, { ...saved, startCompleted: false }, firing), { code: 'ERR_PROCESS_00027' });
});
