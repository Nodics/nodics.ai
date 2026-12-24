/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @override Extend the owning command through its supported project inputs and preserve the documented output contract.
 * @module eWaste/acceptance/defaultCircaReminderPrerequisiteService
 * @description Verifies that Circa E12 selections are backed by a real inactive reminder job and configured Digital/Profile/Communication source bindings.
 * @layer service
 * @owner eWaste
 */
import { selectedEnvironment } from "./defaultCircaAcceptanceContextService.mjs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
export const acceptanceNames = Object.freeze({
  digital: "circaDigitalCouponReminderSource",
  cron: "circaCouponExpiryReminderCron",
  communication: "circaCouponExpiryReminderCommunication",
});

/** Chooses exact Circa Sample sources and passes receiver-qualified source evidence to Digital. */
export async function inspectCircaCouponReminderDeliveryPrerequisite({ projectRoot, frameworkRoot, configuration }) {
  const owner = await import(pathToFileURL(path.join(frameworkRoot,
    "nodics.commerce/modules/digitalCommerce/modules/digitalCore/src/service/acceptance/defaultDigitalCouponReminderSourceAcceptanceService.mjs")).href);
  const probe = require(path.join(frameworkRoot, "nodics.foundation/modules/nConfig/src/service/defaultDeploymentConfigurationProjectionService"));
  const { readProjectEnvironmentConfiguration, projectRuntime, readProjectAcceptanceInputs } = await import(pathToFileURL(path.join(frameworkRoot,
    "nodics.foundation/modules/nTooling/src/service/project/defaultProjectEnvironmentConfigurationService.mjs")).href);
  const code = selectedEnvironment(projectRoot, globalThis.process.env, configuration?.environment);
  const deployment = configuration ?? readProjectEnvironmentConfiguration(projectRoot, code);
  if (deployment.environment !== code) throw new Error("CIRCA_LOCAL_DEPLOYMENT_REQUIRED");
  const projectRole = (role, dataReleaseSources) => probe.read({
    projectRoot, frameworkRoot, environment: deployment.environment, server: projectRuntime(deployment, { role }).server,
    inheritEnvironment: true, dataReleaseSources,
  });
  const platform = projectRole("PLATFORM");
  const commerce = projectRole("COMMERCE");
  const process = projectRole("PROCESS", owner.reminderJobReleases);
  if (projectRuntime(deployment, { module: "commsApi" }).server !== process.ownershipEvidence.server) {
    return { ready: false, reasonCode: "CIRCA_REMINDER_COMMUNICATION_RECEIVER_REQUIRED" };
  }
  const readInputs = (runtime, names) => readProjectAcceptanceInputs(projectRoot, deployment,
    { server: runtime.ownershipEvidence.server }, runtime.properties.tooling?.acceptance || {}, runtime.properties,
    undefined, names);
  const commerceInputs = readInputs(commerce, [acceptanceNames.digital]);
  const processInputs = readInputs(process, [acceptanceNames.cron, acceptanceNames.communication]);
  const profiles = { [acceptanceNames.digital]: commerceInputs[acceptanceNames.digital],
    [acceptanceNames.cron]: processInputs[acceptanceNames.cron], [acceptanceNames.communication]: processInputs[acceptanceNames.communication] };
  return owner.inspectCouponReminderPrerequisite({ process, commerce, platform, profiles, acceptanceNames,
    sources: {} });
}
