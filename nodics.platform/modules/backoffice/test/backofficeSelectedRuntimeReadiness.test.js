/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
/**
 * @module backoffice/test/backofficeSelectedRuntimeReadiness
 * @description Checks deregistration, foreign identities and recovery against the selected deployment.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/service/operations/defaultBackofficeOperationalReadinessService');
const placements = [
  {projectCode:'test', environmentCode:'local', serverCode:'platform', instanceCode:'platform-1', modules:['backoffice']},
  {projectCode:'test', environmentCode:'local', serverCode:'process', instanceCode:'process-1', modules:['workflow']}
];
const platform = {moduleName:'backoffice', environment:'local', server:'platform', instanceId:'platform-1', state:'UP'};
const processOwner = {moduleName:'workflow', environment:'local', server:'process', instanceId:'process-1', state:'UP'};
const approved = {statuses:[{capability:{approvalDiagnostic:{status:'APPROVED'}}}], errors:[]};
const available = {backoffice:{state:'UP'}, workflow:{state:'UP'}};
test('graceful deregistration cannot disappear from readiness or reuse a retained approval as current readiness', () => {
  global.SERVICE = {DefaultDeploymentModuleOwnershipService:{runtimePlacements:()=>structuredClone(placements)}};
  const runtime = service.moduleRuntimeSection({backoffice:[platform]}, {backoffice:{state:'UP'}});
  assert.equal(runtime.businessStatus,'NOT_READY');
  assert.equal(runtime.summary.expectedRuntimeCount,2);
  assert.equal(runtime.summary.missingRuntimeCount,1);
  assert(runtime.blockers.some(item=>item.code==='RUNTIME_SELECTED_OWNER_MISSING' && item.message.includes('process-1')));
  assert.equal(runtime.summary.communicationChecks.find(item=>item.code==='RUNTIME_API_KEY_GRANT_READY').state,'NEEDS_ATTENTION');
  const approval = service.approvalSection(approved,{backoffice:[platform]},{});
  assert.equal(approval.businessStatus,'NOT_READY');
  assert(approval.blockers.some(item=>item.code==='PROCESS_OWNER_UNAVAILABLE'));
});
test('an unselected instance or another environment cannot satisfy the missing owner',()=>{
  for (const substitute of [{...processOwner,instanceId:'other-process'}, {...processOwner,environment:'foreign'}]) {
    const modules={backoffice:[platform],workflow:[substitute]};
    assert.equal(service.moduleRuntimeSection(modules,available).businessStatus,'NOT_READY');
    assert.equal(service.approvalSection(approved,modules,available).businessStatus,'NOT_READY');
  }
});
test('restored selected owner clears the dependency without altering the retained approval',()=>{
  const modules={backoffice:[platform],workflow:[processOwner]};
  assert.equal(service.moduleRuntimeSection(modules,available).businessStatus,'READY');
  assert.equal(service.approvalSection(approved,modules,available).businessStatus,'READY');
  assert.equal(approved.statuses[0].capability.approvalDiagnostic.status,'APPROVED');
  assert.equal(service.approvalSection(approved,modules,{workflow:{state:'DOWN'}}).businessStatus,'NOT_READY');
});
test('unavailable deployment graph cannot certify observed runtimes',()=>{
  global.SERVICE.DefaultDeploymentModuleOwnershipService.runtimePlacements=()=>{throw new Error('graph unavailable')};
  const result=service.moduleRuntimeSection({backoffice:[platform],workflow:[processOwner]},available);
  assert.equal(result.businessStatus,'NOT_READY');
  assert(result.blockers.some(item=>item.code==='RUNTIME_TOPOLOGY_UNAVAILABLE'));
});

test('all selected nodes must independently acknowledge the same logical-server revisions', () => {
  const now = Date.now(), digest = 'a'.repeat(64);
  const targets = ['one', 'two', 'other'].map((instanceCode, index) => ({
    projectCode: 'project', environmentCode: 'env', serverCode: index < 2 ? 'shared' : 'receiver',
    nodeCode: instanceCode, instanceCode, modules: ['system', 'catalogue'], remoteModules: index < 2 ? ['catalogue'] : [],
  }));
  const leases = targets.map(item => ({ moduleName: 'system', state: 'UP', instanceId: item.instanceCode,
    projectCode: item.projectCode, environment: item.environmentCode, server: item.serverCode, node: item.nodeCode,
    registeredAt: new Date(now - 5000).toISOString(), lastSeenAt: new Date(now).toISOString(), expiresAt: now + 30000,
    configurationObservation: { state: 'CURRENT', applied: digest, expected: digest, checkedAt: now - 100 } }));
  const other = 'c'.repeat(64);
  Object.assign(leases[2].configurationObservation, { expected: other, applied: other });
  let revoked;
  global.SERVICE = {
    DefaultBackofficeContractService: require('../src/service/contract/defaultBackofficeContractService'),
    DefaultBackofficeAvailabilityService: { getInstanceAvailability: id => ({
      state: id === revoked ? 'UNAVAILABLE' : 'UP', freshness: 'FRESH' }) },
    DefaultDeploymentModuleOwnershipService: { runtimeTopology: () => targets },
  };
  const report = (items = leases) => service.configurationPropagation(items);
  assert.equal(report().state, 'CURRENT');
  assert.equal(report().acknowledgedCount, 3);
  assert.equal(report(leases.slice(1)).state, 'PARTIAL');
  assert.equal(report().connections.length, 2);
  assert.equal(report().connections[0].state, 'UNOBSERVED');
  const edge = { instanceId: 'other', moduleName: 'catalogue', outcome: 'DENIED', checkedAt: now - 200 };
  leases[0].peerObservations = [edge];
  assert.equal(report().connections[0].state, 'DENIED');
  edge.outcome = 'RESPONDED';
  assert.equal(report().connections[0].state, 'RESPONDED');
  edge.checkedAt = now - 6000;
  assert.equal(report().connections[0].state, 'UNOBSERVED');
  revoked = 'two';
  assert.equal(report().state, 'PARTIAL');
  assert.equal(report().clusterAcknowledged, false);
  revoked = undefined;
  const receipt = leases[1].configurationObservation;
  for (const change of [{ checkedAt: now - 45000 }, { state: 'RESTART_REQUIRED' }, { applied: other },
      { state: 'CURRENT', applied: other, expected: other }]) {
    leases[1].configurationObservation = { ...receipt, ...change };
    assert.equal(report().clusterAcknowledged, false);
  }
  leases[1].configurationObservation = receipt;
  assert.equal(report().clusterAcknowledged, true);
  assert.equal(JSON.stringify(report()).includes(digest), false);
  for (const change of [{ projectCode: 'foreign' }, { node: 'one' }, { expiresAt: now - 1 }])
    assert.equal(report([leases[0], { ...leases[1], ...change }, leases[2]]).state, 'PARTIAL');
});
