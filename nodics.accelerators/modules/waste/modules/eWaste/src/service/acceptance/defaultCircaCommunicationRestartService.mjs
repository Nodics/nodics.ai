/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @override Extend the owning command through its supported project inputs and preserve the documented output contract.
 * @module eWaste/acceptance/defaultCircaCommunicationRestartService
 * @description Restarts the selected local topology between Communication exercise and persisted inspection.
 * @layer service
 * @owner eWaste
 */
import { selectedEnvironment } from "./defaultCircaAcceptanceContextService.mjs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** Selects the Local scenario; nTooling owns lifecycle, startup failure and bounded readiness. */
export async function restartCircaCommunicationRuntime(context, dependencies = {}) {
  const projectServices = path.join(context.frameworkRoot, "nodics.foundation/modules/nTooling/src/service/project");
  const { projectRuntime, readProjectEnvironmentConfiguration } = await import(pathToFileURL(
    path.join(projectServices, "defaultProjectEnvironmentConfigurationService.mjs")).href);
  const { restartAcceptanceTopology } = await import(pathToFileURL(
    path.join(projectServices, "defaultProjectAcceptanceService.mjs")).href);
  const code = selectedEnvironment(context.projectRoot, process.env, context.environmentCode || context.configuration?.environment);
  const environment = { ...process.env, NODICS_PROJECT_ROOT: context.projectRoot, NODICS_FRAMEWORK_ROOT: context.frameworkRoot,
    NODICS_ENVIRONMENT: code, ENV: code, NODICS_ACCEPTANCE_COORDINATOR_RUN_ID: context.runId,
    NODICS_ACCEPTANCE_COORDINATOR_OPERATION_KEY: context.operationKey };
  const configuration = context.configuration || readProjectEnvironmentConfiguration(context.projectRoot, code);
  const readinessRoles = [...new Set([projectRuntime(configuration, { role: "PLATFORM" }).code,
    projectRuntime(configuration, { module: "commsApi" }).code])];
  const { supervisorPid } = await restartAcceptanceTopology(readinessRoles, { ...context, environment }, dependencies);
  return { exitCode: 0, stdout: JSON.stringify({ contractVersion: 1, state: "PASSED", environment: code,
    restartScope: code + "-topology", readinessRoles, supervisorStarted: Number.isInteger(supervisorPid) }), stderr: "" };
}
