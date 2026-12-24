/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module eWaste/acceptance/defaultCircaAcceptanceContextService
 * @description Selects the unique local deployment and declared eWaste application pack for owner checks.
 * @owner eWaste
 * @layer service
 * @override Projects supply their own module and environment metadata.
 */
import { selectEnvironmentConfiguration } from '../../../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectContainerConfigurationService.mjs';
import config from '../../../../../../../../nodics.foundation/modules/nConfig/src/utils/utils.js';
import releases from '../../../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectDataManifestService.js';

/** Refuse remote or ambiguous deployments before starting any owner operation. */
export function selectedEnvironment(projectRoot, environment = process.env, requested) {
  const selected = selectEnvironmentConfiguration(projectRoot, requested || environment.NODICS_ENVIRONMENT || environment.ENV || '', false, {}, environment);
  if (selected.properties.environment?.class !== 'LOCAL') throw new Error('CIRCA_LOCAL_DEPLOYMENT_REQUIRED');
  return selected.code;
}

/** Avoid choosing the first Sample when multiple applications have been installed. */
export function selectedPack(projectRoot) {
  const matches = releases.shippingPackages(projectRoot).filter(item =>
    config.isRuntimeModule(item) && item.nodics.retired !== true &&
    item.nodics.kind === 'content-pack' && item.nodics.salesChannelApplication?.sourceModule === 'eWaste');
  if (matches.length !== 1) throw new Error('CIRCA_APPLICATION_PACK_REQUIRED');
  return matches[0];
}
