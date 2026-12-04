/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/test/guidedInitializationAcceptance.test
 * @description Exercises the guided-initialization runner’s independent execution and publication approval
 *   requirements.
 * @layer test
 * @owner cms
 * @override Extend the cms test fixtures and expectations when this owner contract changes.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import cmsDefaults from '../config/properties.js';
import { runGuidedInitializationAcceptance } from '../src/service/acceptance/defaultGuidedInitializationAcceptanceService.mjs';

function fixture({ denyApproval = false, onlineImportAllowed = false, badNoOp = false,
  withMediaDependency = false, baselineAlreadyOnline = false, omitMediaPublicationCode = false } = {}) {
  const calls = [];
  let installs = 0, approved = baselineAlreadyOnline, mediaApproved = false;
  const profile = () => ({ profileCode: 'partnerFoundation', publicationContext: 'STAGED', status: installs ? 'CURRENT' : 'AVAILABLE',
    steps: ['init', 'core'].map(dataType => ({ dataType, releases: [{ status: 'CURRENT' }] })) });
  const options = {
    execute: true, approvePublications: true, log() {},
    environment: { NODICS_PLATFORM_URL: 'https://platform.invalid', NODICS_PROCESS_URL: 'https://process.invalid', AXIS_ORIGIN: 'https://partner.invalid', AXIS_PASSWORD: 'fixture-only' },
    configuration: { environment: 'partnerLocal', topology: { groups: { backends: [
      { server: 'authoring', role: 'WCMS_STAGED', initializationProfiles: [{ code: 'partnerFoundation', template: 'foundation' }] },
    ] } } },
    acceptance: { runtime: { role: 'WCMS_STAGED' }, profileTemplate: 'foundation', publicationProfiles: ['partnerSite'],
      deliveryProbe: { site: 'partnerSite', path: '/home', locale: 'fr', channel: 'web' } },
    fetch: async (input, request = {}) => {
      const url = new URL(input), route = url.pathname;
      calls.push({ url, request });
      if (route.endsWith('/authenticate')) return Response.json({ authToken: 'fixture' });
      if (route.endsWith('/bootstrap')) return Response.json({ modules: { import: [
        { server: 'another-author', endpoint: 'https://unselected.invalid/nodics/import', runtimeRole: { publication: 'STAGED' } },
        { server: 'authoring', endpoint: 'https://staged.invalid/nodics/import', runtimeRole: { code: 'WCMS_STAGED', publication: 'STAGED' } },
        { endpoint: 'https://online.invalid/nodics/import', runtimeRole: { code: 'WCMS_ONLINE', publication: 'ONLINE' } },
      ] } });
      if (url.hostname === 'online.invalid' && route.endsWith('/initialization-profiles'))
        return Response.json({ message: 'dataImport disabled' }, { status: onlineImportAllowed ? 200 : 403 });
      if (route.endsWith('/initialization-profiles')) return Response.json([profile()]);
      if (route.endsWith('/partnerFoundation/validate')) return Response.json({ mode: 'VALIDATE' });
      if (route.endsWith('/partnerFoundation/install')) {
        installs++;
        return Response.json({ mode: 'INSTALL', profile: profile(), results: [{ skipped: installs > 1 && !badNoOp }] });
      }
      if (route.endsWith('/run/history')) return Response.json([{ dataType: 'core' }]);
      if (route.endsWith('/init')) return Response.json([{ releaseCode: 'cms:cmsPublicationApproval', version: '1.0.0', status: 'CURRENT' }]);
      if (route.endsWith('/partnerSite/initialization')) return Response.json(approved ? {
        readiness: withMediaDependency && !mediaApproved ? 'UNAVAILABLE' : 'READY',
        publication: { code: 'publication', state: 'ONLINE' },
        lineage: { publication: { transitions: [{ toState: 'PENDING_APPROVAL' }] } },
        mediaDependencies: withMediaDependency && !mediaApproved ? { qualified: false, dependencies: [{
          mediaCode: 'partnerHero', versionId: 2, checksum: 'a'.repeat(64),
          ...(omitMediaPublicationCode ? {} : { publicationCode: 'media-partner-hero' }),
          status: 'NOT_ACTIVATED', qualified: false,
        }] } : { qualified: true, dependencies: [] },
      } : { readiness: 'NOT_READY' });
      if (route.endsWith('/initialization/prepare')) return Response.json({
        ...(baselineAlreadyOnline ? {
          readiness: withMediaDependency && !mediaApproved ? 'UNAVAILABLE' : 'READY',
          publication: { code: 'publication', state: 'ONLINE' },
          lineage: { publication: { transitions: [{ toState: 'PENDING_APPROVAL' }] } },
          mediaDependencies: withMediaDependency && !mediaApproved ? { qualified: false, dependencies: [{
            mediaCode: 'partnerHero', versionId: 2, checksum: 'a'.repeat(64),
            ...(omitMediaPublicationCode ? {} : { publicationCode: 'media-partner-hero' }),
            status: 'NOT_ACTIVATED', qualified: false,
          }] } : { qualified: true, dependencies: [] },
        } : { readiness: 'NOT_IMPORTED' }),
        preparation: { status: 'CURRENT' },
        preparationOperation: { operation: 'applicationInitialization.prepareCapability',
          attempted: true, changed: true, stepCount: 2 },
      });
      if (route.endsWith('/initialization/initiate')) return Response.json({ publication: { code: 'publication', state: 'PENDING_APPROVAL' } });
      if (route.endsWith('/publication/requests')) {
        const body = JSON.parse(request.body);
        assert.equal(body.mediaCode, 'partnerHero');
        assert.equal(body.versionId, 2);
        assert.equal(body.expectedChecksum, 'a'.repeat(64));
        if (omitMediaPublicationCode) assert.match(body.publicationCode, /^media-[a-f0-9]{64}$/);
        else assert.equal(body.publicationCode, 'media-partner-hero');
        return Response.json({ publicationCode: body.publicationCode, state: 'PENDING_APPROVAL' });
      }
      if (route.endsWith('/instances')) {
        const media = approved && withMediaDependency && !mediaApproved;
        const expectedPublicationCode = omitMediaPublicationCode
          ? calls.find(call => call.url.pathname.endsWith('/publication/requests')) &&
            JSON.parse(calls.find(call => call.url.pathname.endsWith('/publication/requests')).request.body).publicationCode
          : 'media-partner-hero';
        return Response.json({ items: [{ code: media ? 'media-instance' : 'instance',
          definitionCode: media ? 'mediaPublicationApproval' : 'cmsPublicationApproval',
          context: { publicationCode: media ? expectedPublicationCode : 'publication' }, status: 'WAITING' }] });
      }
      if (route.endsWith('/tasks')) {
        const media = url.searchParams.get('instanceCode') === 'media-instance';
        return Response.json({ items: [{ code: media ? 'media-task' : 'task', instanceCode: media ? 'media-instance' : 'instance',
          nodeCode: media ? 'mediaReview' : 'publicationReview', status: 'OPEN' }] });
      }
      if (route.endsWith('/claim')) return Response.json({});
      if (route.endsWith('/complete')) {
        const { decision } = JSON.parse(request.body);
        assert.equal(decision.emergencyOverride, undefined);
        assert.deepEqual(Object.keys(decision).sort(), ['approved', 'reason']);
        assert.equal(decision.approved, true);
        assert.equal(typeof decision.reason, 'string');
        if (denyApproval) return Response.json({ message: 'approval denied' }, { status: 403 });
        if (route.includes('media-task')) mediaApproved = true;
        else approved = true;
        return Response.json({ instance: { status: 'COMPLETED' } });
      }
      if (route.endsWith('/delivery/pages/resolve')) {
        assert.equal(url.searchParams.get('site'), 'partnerSite');
        assert.equal(url.searchParams.get('locale'), 'fr');
        return Response.json({ page: { code: 'partnerHome' } });
      }
      assert.fail('Unexpected API request ' + route);
    },
  };
  return { options, calls };
}

test('suite import is inert and both execution and publication approval require intent', async () => {
  for (const flags of [{}, { execute: true }, { approvePublications: true }])
    await assert.rejects(runGuidedInitializationAcceptance({ ...flags, fetch: () => assert.fail('no request') }), /Explicit/);
});

test('CMS-owned timeout policy rejects unsafe project overrides before any request', async () => {
  for (const acceptance of [{ requestTimeoutMs: 999 }, { initializationTimeoutMs: 600001 }])
    await assert.rejects(runGuidedInitializationAcceptance({
      execute: true, approvePublications: true, acceptance,
      configuration: {}, fetch: () => assert.fail('no request'),
    }), /between 1000 and 600000 milliseconds/);
});

test('partial guided presets inherit each CMS deadline independently', async t => {
  const original = AbortSignal.timeout.bind(AbortSignal);
  const durations = [];
  t.mock.method(AbortSignal, 'timeout', value => { durations.push(value); return original(value); });
  const defaults = cmsDefaults.tooling.acceptance.guidedInitialization;
  for (const delta of [{}, { requestTimeoutMs: 1200 }, { initializationTimeoutMs: 1800 }]) {
    const f = fixture();
    Object.assign(f.options.acceptance, delta);
    durations.length = 0;
    await runGuidedInitializationAcceptance(f.options);
    assert.deepEqual(new Set(durations), new Set([
      delta.requestTimeoutMs ?? defaults.requestTimeoutMs,
      delta.initializationTimeoutMs ?? defaults.initializationTimeoutMs,
    ]));
  }
});

test('partner-specific inputs consume canonical initialization, denial and publication assertions', async () => {
  const f = fixture({ withMediaDependency: true });
  const evidence = await runGuidedInitializationAcceptance(f.options);
  assert.equal(evidence.profileCode, 'partnerFoundation');
  assert.equal(evidence.repeatedInstall, 'SKIPPED_CURRENT');
  assert.equal(evidence.onlineDataImport, 'DISABLED');
  assert.equal(evidence.publicationContext, 'STAGED');
  assert(!f.calls.some(({url}) => url.hostname === 'unselected.invalid'));
  assert.equal(evidence.onlineDelivery, 'AVAILABLE');
  assert.deepEqual(evidence.mediaPublicationEvidence, [{ applicationCode: 'partnerSite', mediaCode: 'partnerHero',
    publicationCode: 'media-partner-hero', sourceVersion: 2 }]);
  assert.deepEqual(evidence.capabilityPreparationEvidence,
    [{ code: 'partnerSite', attempted: true, changed: true, stepCount: 2 }]);
  assert(f.calls.findIndex(c => c.url.pathname.endsWith('/initialization/prepare')) <
    f.calls.findIndex(c => c.url.pathname.endsWith('/initialization/initiate')));
  assert.equal(f.calls.filter(c => c.url.pathname.endsWith('/authenticate')).length, 2);
});

test('an existing Online baseline proceeds directly to exact Media approval', async () => {
  const f = fixture({ withMediaDependency: true, baselineAlreadyOnline: true, omitMediaPublicationCode: true });
  const evidence = await runGuidedInitializationAcceptance(f.options);
  assert.equal(evidence.onlineDelivery, 'AVAILABLE');
  assert(!f.calls.some(c => c.url.pathname.endsWith('/initialization/initiate')));
  assert.equal(f.calls.filter(c => c.url.pathname.endsWith('/publication/requests')).length, 1);
  assert.match(evidence.mediaPublicationEvidence[0].publicationCode, /^media-[a-f0-9]{64}$/);
});

test('normal approval rejection propagates without emergency retry or delivery', async () => {
  const f = fixture({ denyApproval: true });
  await assert.rejects(runGuidedInitializationAcceptance(f.options), /403/);
  assert.equal(f.calls.filter(c => c.url.pathname.endsWith('/complete')).length, 1);
  assert(!f.calls.some(c => c.url.pathname.endsWith('/delivery/pages/resolve')));
});

test('Online import exposure and non-idempotent initialization cannot pass qualification', async () => {
  for (const defect of [{ onlineImportAllowed: true }, { badNoOp: true }]) {
    const f = fixture(defect);
    await assert.rejects(runGuidedInitializationAcceptance(f.options), /Online runtime must reject|idempotent no-op/);
    assert(!f.calls.some(c => c.url.pathname.endsWith('/initialization/initiate')));
  }
});
