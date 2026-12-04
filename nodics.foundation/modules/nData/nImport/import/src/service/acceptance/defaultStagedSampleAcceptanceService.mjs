/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module import/acceptance/defaultStagedSampleAcceptanceService @description Canonical sample release API acceptance with application-owned selections. @owner import @layer tooling
 * @override Supply project-owned release selections and the approved deployment endpoint when invoking the shared acceptance command.
 */
import { pathToFileURL } from 'node:url';
import probe from '../../../../../../nTooling/src/service/project/defaultProjectConfigurationProbeService.js';
import { projectRuntime } from '../../../../../../nTooling/src/service/project/defaultProjectEnvironmentConfigurationService.mjs';
import { createAcceptanceContext } from '../../../../../../nTooling/src/service/project/defaultProjectAcceptanceService.mjs';

/** Select active Staged Sample imports using the preparation step type. An omitted type denotes a data release. */
export function stagedSampleReleaseCodes(profiles, selectedModules, targetRole) {
  if (typeof targetRole !== 'string' || !/^[A-Z][A-Z0-9_]*_STAGED$/.test(targetRole)) throw new Error('Select a Staged runtime role');
  if (!Array.isArray(selectedModules) || !selectedModules.length || selectedModules.some(name => typeof name !== 'string' || !name))
    throw new Error('Select release modules explicitly');
  const codes = new Set();
  for (const profile of Object.values(profiles || {})) {
    if (profile.enabled === false) continue;
    for (const step of profile.dataPackages || []) {
      if (step.enabled === false || (step.type || 'DATA_RELEASE') !== 'DATA_RELEASE') continue;
      if (step.dataType !== 'sample' || step.targetRuntimeRole !== targetRole) continue;
      if (typeof step.code !== 'string' || !selectedModules.includes(step.code.split(':')[0])) continue;
      codes.add(step.code);
    }
  }
  if (!codes.size) throw new Error('No sample releases match the active application selection');
  return [...codes];
}

function releases(data) {
  return Array.isArray(data) ? data : Array.isArray(data?.releases) ? data.releases : [];
}

function selectedReleases(body, codes, targetRole, expected) {
  const available = releases(body);
  return codes.map(code => {
    const matches = available.filter(item => item.releaseCode === code);
    if (matches.length !== 1) throw new Error('Missing or ambiguous sample release: ' + code);
    const release = matches[0];
    if (release.dataType !== 'sample' || release.destinationRole !== targetRole ||
        typeof release.version !== 'string' || !release.version.trim() ||
        (expected && release.version !== expected[code])) throw new Error('Sample release identity/version mismatch: ' + code);
    return release;
  });
}

/** Validate via owner APIs; installation requires explicit intent. Runtime lifecycle remains in project topology tooling. */
export async function runStagedSampleAcceptance({
  projectRoot = process.env.NODICS_PROJECT_ROOT || process.cwd(), environment = process.env,
  configuration, profiles, selectedModules, targetRole, executeInstall = false,
  fetch: fetchRequest = globalThis.fetch, log = console.log,
} = {}) {
  const { configuration: config, request, authenticate } = await createAcceptanceContext({ projectRoot, environment, configuration, fetch: fetchRequest });
  const platform = projectRuntime(config, { role: 'PLATFORM' });
  const effective = profiles || probe.read({ projectRoot, environment: config.environment,
    server: platform.server, inheritEnvironment: true, includeApplicationProfiles: true }).applicationProfiles;
  const codes = stagedSampleReleaseCodes(effective, selectedModules, targetRole);
  const headers = await authenticate();
  const contract = await request(targetRole, '/nodics/system/v0/contract/openapi', { headers });
  const paths = contract?.paths || contract?.openapi?.paths || {};
  const catalogue = '/nodics/import/v0/sample';
  for (const [route, method] of [[catalogue, 'get'], [catalogue + '/validate', 'post'], [catalogue + '/install', 'post']]) {
    if (!paths[route]?.[method]) throw new Error('Staged sample import contract is missing: ' + route);
  }
  const available = selectedReleases(await request(targetRole, catalogue, { headers }), codes, targetRole);
  const versions = Object.fromEntries(available.map(release => [release.releaseCode, release.version]));
  const plan = { dataType: 'sample', releaseCodes: codes, expectedReleases: versions };
  const validated = await request(targetRole, catalogue + '/validate', { headers, method: 'POST', body: JSON.stringify(plan) });
  const validation = validated?.validation;
  if (validation?.validationOnly !== true || validation?.importExecuted !== false) throw new Error('Sample validation must remain preflight-only');
  selectedReleases(validated, codes, targetRole, versions);
  if (executeInstall) {
    for (const release of available) {
      if (release.status === 'CURRENT') continue;
      await request(targetRole, catalogue + '/install', { headers, method: 'POST', body: JSON.stringify({
        dataType: 'sample', releaseCodes: [release.releaseCode], expectedReleases: { [release.releaseCode]: release.version },
      }) });
    }
    const installed = selectedReleases(await request(targetRole, catalogue, { headers }), codes, targetRole, versions);
    if (installed.some(release => release.status !== 'CURRENT')) throw new Error('Sample installation did not become CURRENT');
  }
  const evidence = { releaseCodes: codes, expectedReleases: versions, destination: targetRole,
    mode: executeInstall ? 'INSTALL_VERIFIED' : 'VALIDATION_ONLY' };
  log(JSON.stringify(evidence));
  return evidence;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const argument = name => process.argv.find(value => value.startsWith('--' + name + '='))?.split('=').slice(1).join('=');
  if (process.argv.includes('--help')) console.log('acceptance:staged-sample-data --target-role=<ROLE_STAGED> --release-modules=<module,...> [--execute-install]. Preflight by default. Start selected runtimes through topology tooling first; this suite never starts or stops servers.');
  else await runStagedSampleAcceptance({ targetRole: argument('target-role'), selectedModules: argument('release-modules')?.split(','),
    executeInstall: process.argv.includes('--execute-install') });
}
