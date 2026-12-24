/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/acceptance/defaultMediaSeedAcceptanceService
 * @description Canonical Staged media preparation using application-owned manifests.
 * @layer service
 * @owner media
 * @override Extend the runner through its existing acceptance inputs and preserve the media receiver checks.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import commands from '../../../../../../nodics.foundation/modules/nTooling/src/service/defaultToolingCommandService.js';
import probe from '../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectConfigurationProbeService.js';
import { readProjectEnvironmentConfiguration, projectRuntimeAcceptance, projectRuntime, projectEndpointUrl } from '../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectEnvironmentConfigurationService.mjs';
import { createAcceptanceContext, parseAcceptanceResponse } from '../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectAcceptanceService.mjs';
import { uploadAcceptanceMedia } from '../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectAcceptanceMediaService.mjs';

const require = createRequire(import.meta.url);
const frameworkRoot = fileURLToPath(new URL('../../../../../../', import.meta.url));

function confined(root, relative) {
  if (typeof relative !== 'string' || !relative || path.isAbsolute(relative) || relative.split(/[\\/]/).includes('..'))
    throw new Error('Manifest paths must be module-relative');
  const base = fs.realpathSync(root);
  const target = fs.realpathSync(path.join(base, relative));
  const remainder = path.relative(base, target);
  if (!remainder || remainder.startsWith('..' + path.sep) || path.isAbsolute(remainder))
    throw new Error('Manifest path escapes its owner');
  return target;
}

/**
 * Resolve one explicitly requested installer application against its active Platform profile.
 * The website and Commerce selections are independent, even on a shared Staged receiver.
 */
export function mediaSeedSelection(profiles, scope, acceptance) {
  const website = scope === 'website';
  if (!website && scope !== 'commerce') throw new Error('Select website or commerce media');
  const owners = acceptance.commerceLive?.releaseModules;
  const bundles = acceptance.applicationBootstrap?.applicationBundles;
  const matches = Object.values(profiles || {}).filter(profile => profile.enabled !== false && profile.owner &&
    (website ? profile.type === 'WEBSITE_BUNDLE' && Array.isArray(bundles) &&
      bundles.some(item => item.profileCode === profile.code && item.deliveryProbe?.site === profile.siteCode)
      : profile.type === 'STOREFRONT_DOMAIN_BUNDLE' && Array.isArray(owners) && owners.length === 1 && owners[0] === profile.owner));
  if (matches.length !== 1) throw new Error('Select one active application for ' + scope + ' media');
  const [profile] = matches;
  const steps = (profile.dataPackages || []).filter(step => step.enabled !== false && step.type === 'MEDIA_ASSET_MANIFEST');
  if (!steps.length || steps.some(step => step.manifestModule !== profile.owner))
    throw new Error('Select an enabled Media manifest owned by the application');
  return { profiles: matches, selectedModules: [profile.owner] };
}

/** Resolve selected manifests from effective Platform profiles; inactive optional selections are ignored, but empty selection fails. */
export function mediaSeedAssets({ profiles, modules, selectedModules }) {
  if (!Array.isArray(selectedModules) || !selectedModules.length || selectedModules.some(name => typeof name !== 'string' || !name))
    throw new Error('Select manifest modules explicitly');
  const assets = new Map();
  for (const profile of Object.values(profiles || {})) {
    if (profile.enabled === false) continue;
    for (const step of profile.dataPackages || []) {
      if (step.enabled === false || step.type !== 'MEDIA_ASSET_MANIFEST' || !selectedModules.includes(step.manifestModule)) continue;
      if (step.targetRuntimeRole !== 'WCMS_STAGED') throw new Error('Media seeding requires a WCMS_STAGED manifest');
      const owners = modules.filter(module => module.name === step.manifestModule);
      if (owners.length !== 1) throw new Error('Select one manifest owner: ' + step.manifestModule);
      const manifest = confined(owners[0].path, step.manifestPath);
      if (!fs.statSync(manifest).isFile()) throw new Error('Manifest must be a file');
      const files = confined(path.dirname(manifest), 'files');
      const entries = require(manifest);
      if (!Array.isArray(entries) || !entries.length) throw new Error('Media asset manifest is empty');
      for (const asset of entries) {
        if (!asset || typeof asset.mediaCode !== 'string' || !asset.mediaCode.trim()) throw new Error('Media code is required');
        const file = confined(files, asset.fileName);
        if (!fs.statSync(file).isFile()) throw new Error('Asset must be a file');
        const businessPurpose = asset.businessPurpose || step.businessPurpose;
        if (!businessPurpose) throw new Error('Application business purpose is required');
        const buffer = fs.readFileSync(file);
        const checksum = crypto.createHash('sha256').update(buffer).digest('hex');
        const value = { asset, assetFilesRoot: files, businessPurpose, checksum, buffer };
        const previous = assets.get(asset.mediaCode);
        if (previous && (previous.checksum !== checksum || previous.businessPurpose !== businessPurpose ||
            JSON.stringify(previous.asset) !== JSON.stringify(asset))) throw new Error('Conflicting media code: ' + asset.mediaCode);
        assets.set(asset.mediaCode, value);
      }
    }
  }
  if (!assets.size) throw new Error('No media manifests match the active application selection');
  return [...assets.values()];
}

/** Upload only to the selected Staged runtime using employee authority; publication is deliberately outside this command. */
export async function runMediaSeedAcceptance({
  projectRoot = process.env.NODICS_PROJECT_ROOT || process.cwd(), environment = process.env,
  selectedModules, scope, execute = false, configuration, profiles, modules,
  fetch: fetchRequest = globalThis.fetch, log = console.log,
} = {}) {
  if (!execute) throw new Error('Explicit --execute is required for media seeding');
  if (scope !== undefined && selectedModules !== undefined) throw new Error('Select one Media source');
  const config = configuration || readProjectEnvironmentConfiguration(projectRoot, environment.NODICS_ENVIRONMENT || environment.ENV || '', environment);
  const platform = projectRuntime(config, { role: 'PLATFORM' });
  projectEndpointUrl(config, { role: 'WCMS_STAGED' }, 'backends', 'secure');
  const resolvedProfiles = profiles || probe.read({ projectRoot, frameworkRoot, environment: config.environment,
    server: platform.server, variables: environment, includeApplicationProfiles: true }).applicationProfiles;
  const available = modules || commands.collectModules(projectRoot, commands.collectModules(frameworkRoot, []));
  // Validate every local asset before authentication or the first mutation.
  const selection = scope === undefined ? { profiles: resolvedProfiles, selectedModules }
    : mediaSeedSelection(resolvedProfiles, scope, projectRuntimeAcceptance(projectRoot, config, { role: 'PLATFORM' },
      environment, [scope === 'website' ? 'applicationBootstrap' : 'commerceLive']));
  const assets = mediaSeedAssets({ ...selection, modules: available });
  const context = await createAcceptanceContext({ projectRoot, configuration: config, fetch: fetchRequest,
    environment: { ...environment,
      NODICS_ACCEPTANCE_ORIGIN: environment.AXIS_ORIGIN || environment.NODICS_ACCEPTANCE_ORIGIN,
      NODICS_ENTERPRISE_CODE: environment.AXIS_ENTERPRISE || environment.NODICS_ENTERPRISE_CODE,
    },
  });
  const auth = await context.authenticate();
  for (const entry of assets) {
    const response = await uploadAcceptanceMedia({ ...entry,
      url: '/nodics/media/v0/storage/upload', headers: auth,
      fetchImpl: (route, options) => context.raw('WCMS_STAGED', route, options),
    });
    const stored = await parseAcceptanceResponse(response, { unwrap: body => body?.result ?? body?.data ?? body });
    if (stored?.code !== entry.asset.mediaCode || stored?.checksumAlgorithm !== 'sha256' || stored?.checksum !== entry.checksum)
      throw new Error('Media upload integrity verification failed: ' + entry.asset.mediaCode);
  }
  const evidence = { uploaded: assets.length, destination: 'WCMS_STAGED', publication: 'NOT_REQUESTED' };
  log(JSON.stringify(evidence));
  return evidence;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (process.argv.includes('--help')) console.log('acceptance:media-seed (--manifest-modules=<module,...> | --scope=website | --scope=commerce) --execute. Uses active application manifests and employee-authorized Staged uploads only; publish through the normal approval lifecycle.');
  else if (process.argv.filter(arg => /^(--scope|--manifest-modules)(=|$)/.test(arg)).length !== 1)
    throw new Error('Select one Media source');
  else await runMediaSeedAcceptance({ execute: process.argv.includes('--execute'),
    scope: process.argv.find(arg => arg.startsWith('--scope='))?.slice('--scope='.length),
    selectedModules: process.argv.find(arg => arg.startsWith('--manifest-modules='))?.split('=').slice(1).join('=').split(',') });
}
