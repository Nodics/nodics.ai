/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module digitalCore/test/digitalCouponReminderSourceAcceptance.test
 * @description Checks reminder eligibility through the Digital owner and the evidence returned by its
 *   acceptance runner.
 * @layer test
 * @owner digitalCore
 * @override Extend the digitalCore test fixtures and expectations when this owner contract changes.
 */
import test from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process';
import properties from '../config/properties.js';
import { runDigitalCouponReminderSourceAcceptance, selectDigitalCouponReminderSourceAcceptance } from
  '../src/service/acceptance/defaultDigitalCouponReminderSourceAcceptanceService.mjs';
const occurrenceKey = 'COUPON_EXPIRY_' + 'a'.repeat(64);
const selection = { contractVersion: 1, approvalReference: 'reminder-review', tenant: 'default', runtimeEnterpriseCode: 'commerce-runtime',
  sources: [{ enterpriseCode: 'partner', entitlementCode: 'coupon-1', occurrenceKey, eligible: true }] };
const session = { authorization: 'Bearer service', enterpriseCode: 'commerce-runtime' };
function harness(fault = {}) { const calls = []; return { calls, options: { execute: true, baseUrl: 'https://localhost:4350', selection, session,
  fetch: async (url, input) => { const body = JSON.parse(input.body); calls.push({ url: String(url), input, body });
    return new Response(JSON.stringify({ data: { contractVersion: 1, tenant: 'default', sourceModule: 'digitalCore',
      sourceType: 'DIGITAL_COUPON_EXPIRING', source: body, eligible: fault.ineligible ? false : true,
      ...(fault.ineligible ? {} : { ownerRef: { type: 'CUSTOMER', code: 'owner' }, expiresAt: new Date(Date.now() + 86400000).toISOString() }) } }), { status: 200 }); } } }; }
test('runner proves exact Digital reminder source without claiming Communication delivery', async () => { const h = harness();
  const result = await runDigitalCouponReminderSourceAcceptance(h.options); assert.equal(result.state, 'PASSED');
  assert.equal(result.deliveryQualified, false); assert.equal(result.deliveryOwner, 'communication'); assert.equal(h.calls.length, 1);
  assert.equal(new URL(h.calls[0].url).pathname, '/nodics/digitalCore/v0/internal/coupons/reminder-source'); });
test('changed owner eligibility refuses rather than claiming an empty successful delivery', async () => {
  await assert.rejects(runDigitalCouponReminderSourceAcceptance(harness({ ineligible: true }).options), /REMINDER_SOURCE_UNCONFIRMED/); });
test('selection and framework command stay owner-local and explicit', async () => {
  await assert.rejects(runDigitalCouponReminderSourceAcceptance({}), /EXPLICIT_EXECUTION/);
  assert.throws(() => selectDigitalCouponReminderSourceAcceptance(Object.create({ digitalCouponReminderSource: selection })), /UNAVAILABLE/);
  assert.deepEqual(properties.tooling.commands['acceptance:digital-coupon-reminder-source'].policy, { requestTimeoutMs: 30000, maximumSources: 100 });
  assert.equal(properties.tooling.commands['acceptance:digital-coupon-reminder-source'].script,
    'src/service/acceptance/defaultDigitalCouponReminderSourceAcceptanceService.mjs');
  const script = new URL('../src/service/acceptance/defaultDigitalCouponReminderSourceAcceptanceService.mjs', import.meta.url).pathname;
  const result = spawnSync(process.execPath, [script, '--help'], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
});

test('source prerequisites use the owner release, exact receiver grants and native protected-category admission', async t => {
  const { selectedCouponReminderJobs, inspectCouponReminderPrerequisite, reminderJobReleases } =
    await import('../src/service/acceptance/defaultDigitalCouponReminderSourceAcceptanceService.mjs');
  const manifest = (await import('../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectDataManifestService.js')).default;
  const approvals = (await import('../../../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultRuntimeReceiverApprovalService.js')).default;
  const tokens = (await import('../../../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService.js')).default;
  const communication = structuredClone((await import('../../../../../../nodics.communication/modules/commsCore/config/properties.js')).default.communication);
  const { fileURLToPath } = await import('node:url'), moduleRoot = fileURLToPath(new URL('../', import.meta.url));
  const jobSources = reminderJobReleases.map(selection => ({ ...manifest.readReleasePayloads(moduleRoot, selection.sectionCode).release, moduleRoot }));
  const jobs = selectedCouponReminderJobs(jobSources);
  assert.equal(jobs.length, 1);
  assert.deepEqual(selectedCouponReminderJobs(jobSources.slice(1)), []);
  const tenant = 'tenant-one', enterprise = 'outlet', category = { receiverSelectable: true, receiverSelected: true };
  const receiver = (name, moduleName) => ({ ownershipEvidence: { registrations: [{ moduleName, clientCallable: true }] }, properties: {
    defaultTenant: tenant, runtimeIdentity: { projectCode: 'partner', environmentCode: 'qa', serverCode: name, instanceCode: name + '-1' },
    runtimeRole: { publication: 'OPERATIONAL' } } });
  const process = receiver('jobs', 'commsApi'), commerce = receiver('shop', 'digitalCore'), platform = receiver('people', 'profile');
  process.dataReleaseSources = jobSources; commerce.properties.digitalCore = properties.digitalCore;
  process.properties.communication = { ...communication, dispatchEligibilityOwners: properties.communication.dispatchEligibilityOwners };
  platform.properties.apiExposure = { categories: { profileInternal: category } };
  platform.properties.profileCouponNotifications = { permission: 'profile.commerce.notification.recipient.resolve' };
  const grant = r => ({ ...r.properties.runtimeIdentity, tenant, enterpriseCode: enterprise, principalEnterpriseCode: 'operator',
    serviceId: r === platform ? 'profileRuntime' : 'jobsRuntime', assignmentCode: tokens.runtimeDeploymentGrantCode('qa', r.properties.runtimeIdentity.serverCode) });
  const policy = (moduleName, scopeCode, entries) => ({ moduleName, scopeCode, action: 'ADOPT', entries, digest: approvals.digest(entries) });
  const approval = (r, policies) => ({ selectionPolicy: 'EXPLICIT', dataType: 'sample', payload: { contractVersion: 1, tenant,
    receiver: { project: 'partner', environment: 'qa', server: r.properties.runtimeIdentity.serverCode }, policies } });
  const digital = approval(commerce, ['sourceCallers', 'sweepCallers', 'dispatchCallers'].map(scope =>
    policy('digitalCore', scope, [grant(scope === 'sourceCallers' ? platform : process)])));
  const comm = approval(process, [policy('commsSchema', 'intentSources', ['digitalCore'])]);
  const templateCode = 'DIGITAL_COUPON_EXPIRING_IN_APP', templateSelection = { moduleRoot: 'partner-template-source', selectionPolicy: 'EXPLICIT',
    version: '0.0.0', checksum: 'a'.repeat(64), sectionCode: 'templates' };
  const template = { tenant, code: templateCode, status: 'ACTIVE', active: true, currentVersion: 1,
    channels: ['IN_APP'], purpose: 'DIGITAL_COUPON_EXPIRING', sourceModules: ['digitalCore'] };
  const version = { tenant, templateCode, version: 1, locale: 'en', channel: 'IN_APP', resourceCode: templateCode,
    active: true, status: 'ACTIVE', checksum: '270021cc444d95875abfc516ec3cab75a2eac9cc3f79e2fdaa6c56d2abe21657' };
  const original = manifest.readReleasePayloads;
  t.mock.method(manifest, 'readReleasePayloads', (root, section) => root === templateSelection.moduleRoot ?
    { release: templateSelection, records: { parent: { record0: template }, version: { record0: version } } } : original.call(manifest, root, section));
  const command = { sourceType: 'DIGITAL_COUPON_EXPIRING', purpose: 'DIGITAL_COUPON_EXPIRING', templateCode, channel: 'IN_APP', requiresSourceEligibility: true };
  const selection = { runtimeEnterpriseCode: 'operator', tenant, sources: [{ enterpriseCode: enterprise }] };
  const input = { process, commerce, platform, sources: { digital, communication: comm, templates: templateSelection },
    acceptanceNames: { digital: 'partnerSource', cron: 'partnerSchedule', communication: 'partnerDelivery' },
    profiles: { partnerSource: selection, partnerSchedule: { jobCode: jobs[0].code, expectedExpression: jobs[0].trigger.expression },
      partnerDelivery: { sourceModule: 'digitalCore', scenarios: Object.fromEntries(['eligible', 'revoked', 'foreign'].map(code => [code, { command }])) } } };
  const inspect = () => inspectCouponReminderPrerequisite(input);
  assert.equal(inspect().ready, true);
  assert.equal(inspect().evidence.receiverAdoptionVerified, false);
  category.enabled = false;
  assert.equal(inspect().reasonCode, 'COUPON_REMINDER_PROFILE_BINDING_REQUIRED'); delete category.enabled;
  version.checksum = 'c'.repeat(64); assert.equal(inspect().reasonCode, 'COUPON_REMINDER_COMMUNICATION_BINDING_REQUIRED');
  version.checksum = '270021cc444d95875abfc516ec3cab75a2eac9cc3f79e2fdaa6c56d2abe21657';
  comm.payload.foreign = true; assert.equal(inspect().reasonCode, 'COUPON_REMINDER_COMMUNICATION_BINDING_REQUIRED'); delete comm.payload.foreign;
  comm.payload.contractVersion = 2; delete comm.payload.tenant; comm.payload.tenants = [tenant];
  assert.equal(inspect().ready, true);
  comm.payload.tenants = ['foreign'];
  assert.equal(inspect().reasonCode, 'COUPON_REMINDER_COMMUNICATION_BINDING_REQUIRED'); comm.payload.tenants = [tenant];
  comm.payload.policies[0].action = 'REVOKE';
  assert.equal(inspect().reasonCode, 'COUPON_REMINDER_COMMUNICATION_BINDING_REQUIRED'); comm.payload.policies[0].action = 'ADOPT';
  comm.payload.contractVersion = 3;
  delete comm.payload.receiver;
  assert.equal(inspect().reasonCode, 'COUPON_REMINDER_COMMUNICATION_BINDING_REQUIRED');
  comm.reviewedReceiver = { project: 'partner', environment: 'qa', server: process.properties.runtimeIdentity.serverCode,
    payloadDigest: approvals.digest(comm.payload) };
  assert.equal(inspect().ready, true);
  comm.reviewedReceiver.server = 'wrong';
  assert.equal(inspect().reasonCode, 'COUPON_REMINDER_COMMUNICATION_BINDING_REQUIRED');
  comm.reviewedReceiver.server = process.properties.runtimeIdentity.serverCode;
  selection.sources[0].enterpriseCode = 'foreign';
  assert.equal(inspect().reasonCode, 'COUPON_REMINDER_DIGITAL_BINDING_REQUIRED'); selection.sources[0].enterpriseCode = enterprise;
  digital.payload.policies[1].entries[0].instanceCode = 'wrong';
  assert.equal(inspect().reasonCode, 'COUPON_REMINDER_DIGITAL_BINDING_REQUIRED');
  digital.payload.policies[1].digest = approvals.digest(digital.payload.policies[1].entries);
  assert.equal(inspect().reasonCode, 'COUPON_REMINDER_DIGITAL_BINDING_REQUIRED');
  digital.payload.policies[1] = policy('digitalCore', 'sweepCallers', [grant(process)]);
  input.profiles.partnerSchedule.expectedExpression = 'invalid';
  assert.equal(inspect().reasonCode, 'COUPON_REMINDER_ACCEPTANCE_PROFILE_MISMATCH');
  delete input.profiles.partnerSource;
  assert.equal(inspect().reasonCode, 'COUPON_REMINDER_ACCEPTANCE_PROFILES_REQUIRED');
});
