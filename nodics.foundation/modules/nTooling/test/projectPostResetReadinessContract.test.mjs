/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/projectPostResetReadinessContract
 * @description Guards post-reset readiness evidence generation without adding project-owned topology descriptors.
 * @layer test
 * @owner nTooling
 * @override Add project-specific cases in the contributing module’s test suite.
 */

import writeEnvironment from './helpers/environmentFixture.cjs';
import { localRecoverySnapshot } from '../src/service/project/defaultProjectLocalRecoveryReadinessService.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  buildPostResetReadinessReport,
  formatPostResetReadinessReport,
} from '../src/service/project/defaultProjectPostResetReadinessService.mjs';

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2) + '\n');
}

function writeProperties(root, value) {
  fs.mkdirSync(path.join(root, 'config'), { recursive: true });
  fs.writeFileSync(path.join(root, 'config', 'properties.js'), 'module.exports = ' + JSON.stringify(value) + ';\n');
}

test('post-reset readiness report derives recovery evidence from environment topology', async () => {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-post-reset-'));
  try {
    writeJson(path.join(projectRoot, 'package.json'), { name: 'acme.recovery', private: true });
    writeEnvironment(path.join(projectRoot, 'envs', 'recoveryLocal'), {
      acceptance: {
        browserValidation: { enabled: true },
        functionalJourney: { runtimes: { platform: { role: 'PLATFORM' } } },
        guidedInitialization: { publicationProfiles: ['circaewaste', 'nexusdocs'] },
      },
    });
    const platform = path.join(projectRoot, 'envs', 'recoveryLocal', 'platformServer');
    fs.mkdirSync(platform, { recursive: true });
    writeJson(path.join(platform, 'package.json'), {
      name: 'platformServer',
      index: '1000',
      nodics: { kind: 'server', runtimeModule: true, displayName: 'Platform Server' },
    });
    writeProperties(platform, {
      runtimeRole: { code: 'PLATFORM' },
      servers: { default: { endpoint: { httpHost: '::1', httpPort: 4310 } } },
    });

    const report = await buildPostResetReadinessReport(projectRoot, 'recoveryLocal');
    assert.equal(report.projectCode, 'acme.recovery');
    assert.equal(report.environment, 'recoveryLocal');
    assert.equal(report.live, false);
    assert.equal(report.sections.length, 15);
    assert(report.sections.some(section => section.id === 'bootstrap'));
    assert(report.sections.some(section => section.id === 'runtimeCommunication'));
    assert(report.sections.some(section => section.id === 'documentation'));
    assert(report.sections.some(section => section.id === 'assistant'));
    assert.equal(report.sections.find(section => section.id === 'browserValidation').state, 'NEEDS_ATTENTION');
    assert.equal(report.sections.find(section => section.id === 'runtimes').state, 'SKIPPED');
    const skipped = await buildPostResetReadinessReport(projectRoot, 'recoveryLocal', {
      browserValidationEvidence: { state: 'SKIPPED' },
    });
    assert.equal(skipped.sections.find(section => section.id === 'browserValidation').state, 'SKIPPED');
    const [runtime] = report.sections.find(section => section.id === 'runtimes').evidence.runtimes;
    assert.equal(runtime.server, 'platformServer');
    assert.equal(runtime.endpoint, 'http://[::1]:4310');
    assert.equal(report.sections.find(section => section.id === 'publishing').evidence.publicationProfiles[0], 'circaewaste');
    assert(report.commands.some(command => command.command === 'project:data-manifests'));
    assert.match(formatPostResetReadinessReport(report), /Post-reset readiness: acme\.recovery \/ recoveryLocal/);

    const unavailable = await buildPostResetReadinessReport(projectRoot, 'recoveryLocal', {
      live: true, accessToken: 'withheld-token', fetchImpl: () => assert.fail('Unexpected plaintext request'),
    });
    assert.equal(unavailable.exitCode, 4);
    assert.equal(unavailable.sections.find(section => section.id === 'bootstrap').state, 'NOT_CONFIGURED');

    const passedReport = await buildPostResetReadinessReport(projectRoot, 'recoveryLocal', {
      now: new Date('2026-09-24T00:10:00.000Z'),
      browserValidationEvidence: {
        state: 'PASSED',
        checkedAt: '2026-09-24T00:00:00.000Z',
        projectCode: report.projectCode, environment: report.environment, runId: 'browser-smoke-1',
        command: 'npm run acceptance:local',
        urls: ['http://localhost:3100/dashboard', 'http://localhost:3600'],
        message: 'Axis and Circa browser smoke passed.',
      },
    });
    const browserSection = passedReport.sections.find(section => section.id === 'browserValidation');
    assert.equal(browserSection.state, 'READY');
    assert.equal(browserSection.evidence.latestEvidence.state, 'PASSED');
    assert.equal(browserSection.evidence.latestEvidence.runId, 'browser-smoke-1');

    writeJson(path.join(projectRoot, 'envs', 'recoveryLocal', 'generated', 'acceptance', 'browser-validation-evidence.json'), {
      state: 'PASSED',
      checkedAt: '2026-09-24T00:00:00.000Z',
      projectCode: report.projectCode, environment: report.environment, runId: 'auto-discovered-browser-smoke',
      urls: ['http://localhost:3100/dashboard'],
    });
    const discoveredReport = await buildPostResetReadinessReport(projectRoot, 'recoveryLocal', {
      now: new Date('2026-09-24T00:10:00.000Z'),
    });
    const discoveredSection = discoveredReport.sections.find(section => section.id === 'browserValidation');
    assert.equal(discoveredSection.state, 'READY');
    assert.equal(discoveredSection.evidence.latestEvidence.runId, 'auto-discovered-browser-smoke');
    assert.match(discoveredSection.evidence.evidenceFile, /browser-validation-evidence\.json$/);

    for (const change of [{ projectCode: 'foreign' }, { environment: 'other' }, { fixture: true }, { dryRun: true },
      { runId: '' }, { checkedAt: '2026-09-24T01:00:00.000Z' }]) {
      const mismatched = await buildPostResetReadinessReport(projectRoot, 'recoveryLocal', {
        now: new Date('2026-09-24T00:10:00.000Z'),
        browserValidationEvidence: { state: 'PASSED', checkedAt: '2026-09-24T00:00:00.000Z', runId: 'run',
          projectCode: report.projectCode, environment: report.environment, ...change },
      });
      assert.equal(mismatched.sections.find(section => section.id === 'browserValidation').state, 'NOT_READY');
    }
    const staleReport = await buildPostResetReadinessReport(projectRoot, 'recoveryLocal', {
      now: new Date('2026-09-24T02:30:00.000Z'),
    });
    const staleSection = staleReport.sections.find(section => section.id === 'browserValidation');
    assert.equal(staleSection.state, 'NOT_READY');
    assert.equal(staleSection.evidence.latestEvidence.state, 'STALE');
    assert.equal(staleSection.evidence.latestEvidence.maxAgeSeconds, 3600);
  } finally {
    fs.rmSync(projectRoot, { recursive: true, force: true });
  }
});

test('both readiness CLIs reject credential arguments before reading or writing project state', () => {
  for (const name of ['defaultProjectPostResetReadinessService', 'defaultProjectLocalRecoveryReadinessService']) {
    const cli = fileURLToPath(new URL('../src/service/project/' + name + '.mjs', import.meta.url));
    for (const args of [['--access-token', 'private-fixture-marker'], ['--access-token=private-fixture-marker']]) {
      const result = spawnSync(process.execPath, [cli, ...args], {
        encoding: 'utf8', env: { ...process.env, NODICS_PROJECT_ROOT: path.join(os.tmpdir(), 'absent-readiness-project') },
      });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /Use --access-token-file or NODICS_BACKOFFICE_ACCESS_TOKEN/);
      assert.doesNotMatch(result.stderr + result.stdout, /private-fixture-marker/);
    }
  }
});

test('post-reset readiness report skips browser validation by framework default', async () => {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-post-reset-skip-'));
  try {
    writeJson(path.join(projectRoot, 'package.json'), { name: 'acme.skip', private: true });
    writeEnvironment(path.join(projectRoot, 'envs', 'skipLocal'), {});
    const server = path.join(projectRoot, 'envs', 'skipLocal', 'platformServer');
    fs.mkdirSync(server, { recursive: true });
    writeJson(path.join(server, 'package.json'), {
      name: 'platformServer',
      index: '1000',
      nodics: { kind: 'server', runtimeModule: true },
    });
    writeProperties(server, {
      runtimeRole: { code: 'PLATFORM' },
      servers: { default: { endpoint: { httpPort: 4311 } } },
    });
    const report = await buildPostResetReadinessReport(projectRoot, 'skipLocal');
    assert.equal(report.sections.find(section => section.id === 'browserValidation').state, 'SKIPPED');
    assert.equal(report.sections.find(section => section.id === 'browserValidation').evidence.enabled, false);
  } finally {
    fs.rmSync(projectRoot, { recursive: true, force: true });
  }
});

test('post-reset readiness report parses authenticated BackOffice bootstrap evidence', async () => {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-post-reset-live-'));
  try {
    writeJson(path.join(projectRoot, 'package.json'), { name: 'acme.live', private: true });
    writeEnvironment(path.join(projectRoot, 'envs', 'liveLocal'), {
      acceptance: {
        functionalJourney: { runtimes: { platform: { role: 'PLATFORM' } } },
      },
    });
    const platform = path.join(projectRoot, 'envs', 'liveLocal', 'platformServer');
    fs.mkdirSync(platform, { recursive: true });
    writeJson(path.join(platform, 'package.json'), {
      name: 'platformServer',
      index: '1000',
      nodics: { kind: 'server', runtimeModule: true, displayName: 'Platform Server' },
    });
    writeProperties(platform, {
      runtimeRole: { code: 'PLATFORM' },
      servers: { default: { endpoint: { httpPort: 4312, httpsPort: 8312 } } },
    });
    const previousTrust = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
    try {
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
      const untrusted = await buildPostResetReadinessReport(projectRoot, 'liveLocal', {
        live: true, accessToken: 'withheld-token', fetchImpl: () => assert.fail('Unexpected request'),
      });
      assert.equal(untrusted.sections.find(section => section.id === 'bootstrap').state, 'NOT_CONFIGURED');
    } finally {
      if (previousTrust === undefined) delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
      else process.env.NODE_TLS_REJECT_UNAUTHORIZED = previousTrust;
    }
    const privatePath = path.join(projectRoot, 'private.fixture');
    fs.writeFileSync(privatePath, 'local-secret-token', { mode: 0o600 });
    let requestedUrl = '';
    let authorization = '';
    const report = await buildPostResetReadinessReport(projectRoot, 'liveLocal', {
      live: true,
      accessTokenFile: privatePath,
      fetchImpl: async (url, request) => {
        requestedUrl = String(url);
        authorization = request.headers.Authorization;
        assert.equal(request.redirect, 'error');
        return Response.json({
              code: 'SUC_BOF_00004',
              responseCode: 200,
              data: {
                startupValidation: {
                  state: 'READY',
                  checkedAt: '2026-09-23T00:00:00.000Z',
                  source: 'backoffice.startupValidation',
                  summary: { total: 1, errors: 0, warnings: 0, info: 0, dismissible: 0, acknowledged: 0 },
                  bootstrapChecks: { total: 1, ready: 1, missing: 0, needsAttention: 0, checks: [] },
                  findings: [],
                },
                modules: {
                  backoffice: [{ instanceId: 'platformServer:backoffice', server: 'platformServer', state: 'UP' }],
                  process: [{ instanceId: 'processServer:process', server: 'processServer', state: 'ACTIVE' }],
                },
                applicationInitializationProfiles: [
                  { code: 'circaewaste', title: 'Circa eWaste', requiredServers: ['platformServer'] },
                ],
                documentationSources: [
                  { id: 'framework.docs', label: 'Framework docs', type: 'CMS', route: '/docs/framework', readiness: 'READY' },
                ],
                importReadiness: { state: 'READY' },
                publicationReadiness: { state: 'READY' },
                approvalReadiness: { state: 'READY' },
                mediaReadiness: { state: 'READY' },
                searchReadiness: { state: 'READY' },
                assistantReadiness: { state: 'READY' },
                operationalReadiness: {
                  contractVersion: 1,
                  state: 'NEEDS_ATTENTION',
                  checkedAt: '2026-09-23T00:00:00.000Z',
                  source: 'backoffice.operationalReadiness',
                  summary: { total: 2, blockers: 1, READY: 1, NOT_EXPOSED: 1 },
                  sections: [
                    {
                      key: 'imports',
                      title: 'Data import releases',
                      businessStatus: 'NOT_EXPOSED',
                      ownerModule: 'import',
                      source: 'NIMPORT_RELEASE_READINESS',
                      route: '/operations/imports-exports',
                      summary: { exposed: false },
                      blockers: [{
                        blockerCode: 'IMPORTS_READINESS_NOT_EXPOSED',
                        code: 'IMPORTS_READINESS_NOT_EXPOSED',
                        suggestedAction: 'Open Data Releases',
                      }],
                      nextAction: 'Open Data Releases',
                    },
                    {
                      key: 'applications',
                      title: 'Customer application readiness',
                      businessStatus: 'READY',
                      ownerModule: 'backoffice',
                      source: 'BACKOFFICE_APPLICATION_INITIALIZATION',
                      route: '/publishing',
                      summary: { profileCount: 1 },
                      blockers: [],
                      nextAction: 'Application profiles are available.',
                    },
                  ],
                },
              },
        });
      },
    });

    assert.equal(requestedUrl, 'https://localhost:8312/nodics/backoffice/v0/bootstrap');
    assert.equal(authorization, 'Bearer local-secret-token');
    assert.equal(report.sections.find(section => section.id === 'runtimes').state, 'READY');
    assert.equal(report.contractVersion, 2);
    assert.equal(report.exitCode, 1);
    assert.equal(report.sections.find(section => section.id === 'bootstrap').state, 'READY');
    assert.equal(report.sections.find(section => section.id === 'moduleRegistry').state, 'READY');
    assert.equal(report.sections.find(section => section.id === 'imports').state, 'NOT_READY');
    assert.equal(report.sections.find(section => section.id === 'imports').evidence.readiness.source, 'NIMPORT_RELEASE_READINESS');
    const snapshot = localRecoverySnapshot(report, 'private-recovery.json');
    assert.equal(snapshot.blockerCount, 1);
    assert.equal(snapshot.sections.find(section => section.id === 'imports').blockerCount, 1);
    assert.equal(snapshot.blockers[0].code, 'IMPORTS_READINESS_NOT_EXPOSED');
    assert.equal(snapshot.blockers[0].action, 'Open Data Releases');
    assert.equal(report.sections.find(section => section.id === 'applications').evidence.applications.total, 1);
    assert.equal(report.sections.find(section => section.id === 'applications').title, 'Customer application readiness');
    assert.equal(report.sections.find(section => section.id === 'documentation').evidence.documentation.total, 1);
    assert.doesNotMatch(JSON.stringify(report), /local-secret-token/);

    const check = fetchImpl => buildPostResetReadinessReport(projectRoot, 'liveLocal', {
      live: true, accessTokenFile: privatePath, fetchImpl,
    });
    const data = {
      startupValidation: { state: 'READY' },
      modules: { backoffice: [{ server: 'otherServer', state: 'UP' }] },
      applicationInitializationProfiles: [{ code: 'configured' }],
      documentationSources: [{ id: 'unknown' }],
    };
    const state = (report, section) => report.sections.find(entry => entry.id === section).state;
    const partial = await check(() => Response.json({ code: 'SUC_BOF_00004', data }));
    assert.equal(state(partial, 'runtimes'), 'NOT_READY');
    assert.equal(state(partial, 'documentation'), 'NEEDS_ATTENTION');
    assert.equal(state(partial, 'applications'), 'NEEDS_ATTENTION');
    data.modules.backoffice = [null];
    const malformed = await check(() => Response.json({ code: 'SUC_BOF_00004', data }));
    assert.equal(state(malformed, 'moduleRegistry'), 'NOT_READY');
    for (const response of [
      new Response('private diagnostic fragment'), new Response(null, { status: 302 }),
      Response.json({ code: 'SUC_FIND_00000', data }),
      Response.json({ code: 'SUC_BOF_00004', responseCode: 403, data }),
      Response.json({ code: 'SUC_BOF_00004', failed: true, data }),
      Response.json({ code: 'SUC_BOF_00004', data, result: data }),
    ]) {
      const rejected = await check(() => response);
      assert.equal(state(rejected, 'bootstrap'), 'NOT_READY');
      assert.doesNotMatch(JSON.stringify(rejected), /private diagnostic fragment/);
    }
    const unreachable = await check(() => { throw new Error('private transport fragment'); });
    assert.equal(state(unreachable, 'bootstrap'), 'UNREACHABLE');
    assert.doesNotMatch(JSON.stringify(unreachable), /private transport fragment/);
  } finally {
    fs.rmSync(projectRoot, { recursive: true, force: true });
  }
});

test('post-reset readiness report classifies unauthorized live bootstrap without leaking token', async () => {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-post-reset-unauthorized-'));
  try {
    writeJson(path.join(projectRoot, 'package.json'), { name: 'acme.unauthorized', private: true });
    writeEnvironment(path.join(projectRoot, 'envs', 'unauthorizedLocal'), {
      acceptance: {
        functionalJourney: { runtimes: { platform: { role: 'PLATFORM' } } },
      },
    });
    const platform = path.join(projectRoot, 'envs', 'unauthorizedLocal', 'platformServer');
    fs.mkdirSync(platform, { recursive: true });
    writeJson(path.join(platform, 'package.json'), {
      name: 'platformServer',
      index: '1000',
      nodics: { kind: 'server', runtimeModule: true },
    });
    writeProperties(platform, {
      runtimeRole: { code: 'PLATFORM' },
      servers: { default: { endpoint: { httpPort: 4313, httpsPort: 8313 } } },
    });
    const report = await buildPostResetReadinessReport(projectRoot, 'unauthorizedLocal', {
      live: true,
      accessToken: 'denied-token',
      fetchImpl: async () => ({ ok: false, status: 403, async json() { return {}; } }),
    });

    assert.equal(report.exitCode, 2);
    assert.equal(report.sections.find(section => section.id === 'bootstrap').state, 'UNAUTHORIZED');
    assert.equal(report.summary.UNAUTHORIZED > 0, true);
    assert.doesNotMatch(JSON.stringify(report), /denied-token/);
  } finally {
    fs.rmSync(projectRoot, { recursive: true, force: true });
  }
});
