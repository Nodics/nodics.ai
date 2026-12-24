/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @override Extend the owning command through its supported project inputs and preserve the documented output contract.
 * @module eWaste/acceptance/defaultCircaAcceptanceService
 * @description Coordinates approved Circa owner acceptance suites for the selected local deployment without owning their assertions.
 * @layer service
 * @owner eWaste
 */
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { inspectCircaDigitalBundlePublicationPrerequisite } from "./defaultCircaDigitalBundlePrerequisiteService.mjs";
import { acceptanceNames as reminderProfiles, inspectCircaCouponReminderDeliveryPrerequisite } from "./defaultCircaReminderPrerequisiteService.mjs";

import { selectedEnvironment, selectedPack } from './defaultCircaAcceptanceContextService.mjs';
import { restartCircaCommunicationRuntime } from './defaultCircaCommunicationRestartService.mjs';
export { restartCircaCommunicationRuntime, inspectCircaDigitalBundlePublicationPrerequisite };
const require = createRequire(import.meta.url);
const runtimeStart = require("../../../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectRuntimeStartService");
import * as acceptance from '../../../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectAcceptanceService.mjs';
import * as bidding from '../../../../../../../../nodics.commerce/modules/bidding/src/service/acceptance/defaultBiddingRepublishAcceptanceService.mjs';
export const ACCEPTANCE_STATUSES = acceptance.ACCEPTANCE_STATUSES;
export const redactText = acceptance.redactAcceptanceText;
const restartAdapter = "restart-communication-topology";
const biddingSelection = "scripts/acceptance/fixtures/circa-bidding-auction.json";
const reminderPrerequisite = "circa-coupon-reminder-delivery";

function suite(owner, command, mutation, args, prerequisite, dependsOn = []) {
  return Object.freeze({ owner, command, mutation, arguments: Object.freeze(args), prerequisite, dependsOn: Object.freeze(dependsOn) });
}

/** Standard operation inputs for each approved operation. The Framework owns command dispatch and validation. */
export const OWNER_OPERATIONS = Object.freeze({
  "enterprise-actor-owner": suite("Profile", "acceptance:enterprise-actor-owner", "OWNER_API_WRITE",
    ["--execute", "--selection=scripts/acceptance/fixtures/circa-enterprise-actor-owner.json"], "profile-selection"),
  "waste-backoffice-observation": suite("Waste", "acceptance:waste-backoffice", "READ_ONLY", []),
  "waste-management-journey": suite("Waste", "acceptance:waste-management", "OWNER_API_WRITE", ["--execute"]),
  "commerce-publication": suite("Product", "acceptance:commerce-publication", "OWNER_API_WRITE",
    ["--execute", "--approve-publications", "--acceptance=circaCommercePublication"], "staged-profile"),
  "loyalty-reward-checkout": suite("Loyalty Reward Provider", "acceptance:loyalty-reward-checkout", "OWNER_API_WRITE",
    ["--execute", "--acceptance=circaLoyaltyRewardCheckout"], "platform-profile"),
  "coupon-acquisition": suite("Checkout Core", "acceptance:coupon-acquisition", "OWNER_API_WRITE",
    ["--execute", "--acceptance=circaCouponAcquisition"], "commerce-profile"),
  "coupon-redemption": suite("Checkout Core", "acceptance:coupon-redemption", "OWNER_API_WRITE",
    ["--execute", "--acceptance=circaCouponRedemption"], "commerce-profile"),
  "loyalty-participant-transfer": suite("Loyalty Wallet", "acceptance:loyalty-participant-transfer", "OWNER_API_WRITE",
    ["--execute", "--selection=scripts/acceptance/fixtures/circa-loyalty-participant-transfer.json"], "loyalty-selection"),
  "digital-whole-bundle-gift": suite("Digital Core", "acceptance:digital-whole-bundle-gift", "OWNER_API_WRITE",
    ["--execute", "--acceptance=circaDigitalWholeBundleGift"], "commerce-profile"),
  "digital-fixed-bundle-sale": suite("Digital Core", "acceptance:digital-fixed-bundle-sale", "OWNER_API_WRITE",
    ["--execute", "--acceptance=circaDigitalFixedBundleSale"], "commerce-profile", ["loyalty-reward-checkout"]),
  "digital-bundle-publication": suite("Digital Core", "acceptance:digital-bundle-publication", "OWNER_API_WRITE",
    ["--execute", "--acceptance=circaDigitalBundlePublication"], "circa-digital-bundle-publication",
    ["waste-backoffice-observation", "waste-management-journey", "commerce-publication"]),
  "bidding-auction": suite("Bidding", "acceptance:bidding-auction", "OWNER_API_WRITE",
    ["--execute", "--selection=" + biddingSelection], "bidding-selection"),
  "commerce-search-ranking": suite("Commerce Search", "acceptance:commerce-search-ranking", "READ_ONLY",
    ["--execute", "--acceptance=circaCommerceSearchRanking"], "commerce-profile"),
  "digital-coupon-reminder-source": suite("Digital Core", "acceptance:digital-coupon-reminder-source", "READ_ONLY",
    ["--execute", `--acceptance=${reminderProfiles.digital}`], reminderPrerequisite),
  "coupon-reminder-cron-execution": suite("Cron", "acceptance:cronjob-execution", "OWNER_API_WRITE",
    ["--execute", `--acceptance=${reminderProfiles.cron}`], reminderPrerequisite, ["digital-coupon-reminder-source"]),
  "coupon-reminder-communication-exercise": suite("Communication", "acceptance:communication-source-delivery", "OWNER_API_WRITE",
    ["--execute", `--acceptance=${reminderProfiles.communication}`, "--phase=exercise"], reminderPrerequisite,
    ["coupon-reminder-cron-execution"]),
  "coupon-reminder-communication-restart": Object.freeze({
    owner: "nTooling topology", adapter: restartAdapter, mutation: "RUNTIME_RESTART", prerequisite: reminderPrerequisite,
    dependsOn: Object.freeze(["coupon-reminder-communication-exercise"]),
  }),
  "coupon-reminder-communication-inspect": suite("Communication", "acceptance:communication-source-delivery", "READ_ONLY",
    ["--execute", `--acceptance=${reminderProfiles.communication}`, "--phase=inspect"], reminderPrerequisite,
    ["coupon-reminder-communication-restart"]),
  "coupon-acquisition-report": suite("Promotion", "acceptance:coupon-acquisition-report", "OWNER_API_WRITE",
    ["--execute", "--acceptance=circaCouponAcquisitionReport"], "commerce-profile"),
  "coupon-offer-lifecycle": suite("Promotion", "acceptance:coupon-offer-lifecycle", "OWNER_API_WRITE",
    ["--execute", "--acceptance=circaCouponOfferLifecycle"], "commerce-profile"),
  "coupon-catalogue-availability": suite("Product", "acceptance:coupon-catalogue-availability", "READ_ONLY",
    ["--execute", "--acceptance=circaCouponCatalogueAvailability"], "commerce-profile"),
  "commercial-agreement": suite("Commercial Agreement", "acceptance:commercial-agreement", "READ_ONLY",
    ["--execute", "--acceptance=circaCommercialAgreement"], "commerce-profile"),
  "capability-registry": suite("BackOffice", "acceptance:capability-registry", "OWNER_API_WRITE", ["--execute"]),
  "functional-journey": suite("nTooling composition", "acceptance:functional", "OWNER_API_WRITE", ["--execute"]),
  "write-recovery-resilience": suite("nTooling composition", "acceptance:write-recovery-resilience", "OWNER_API_WRITE_AND_RUNTIME_RESTART",
    ["--execute", "--selection=scripts/acceptance/fixtures/circa-write-recovery-resilience.json", "--run-id={runId}"],
    "write-recovery-resilience", ["capability-registry", "functional-journey"]),
});

const scenario = (packets, operations, gap, externalBoundary = null) => Object.freeze({
  packets, operations: Object.freeze(operations), gap, externalBoundary,
});

/** Accelerator map from the approved E01-E17 plan to existing owner evidence. */
export const CIRCA_SCENARIOS = Object.freeze({
  E01: scenario("P01", ["enterprise-actor-owner"], null),
  E02: scenario("P02", ["loyalty-participant-transfer"], null),
  E03: scenario("P03-P04", ["waste-backoffice-observation", "waste-management-journey", "commerce-publication",
    "digital-bundle-publication"],
  "The Digital publication operation checks one selected listing. E03 requires separate certificate-only, carbon-only and mixed listings, plus rejection and reservation evidence."),
  E04: scenario("P03", ["digital-whole-bundle-gift"], null),
  E05: scenario("P05", ["loyalty-reward-checkout", "digital-fixed-bundle-sale"], null),
  E06: scenario("P06", ["bidding-auction"], null),
  E07: scenario("P07-P08", ["coupon-acquisition"], null),
  E08: scenario("P08-P10", ["coupon-offer-lifecycle", "coupon-catalogue-availability"], null),
  E09: scenario("P09", ["coupon-redemption"], null),
  E10: scenario("P10-P11", ["commerce-search-ranking"], null),
  E11: scenario("P12", [],
    "No installed Loyalty partner-conversion runner is qualified for this deployment.",
    "Real partner conversion requires a separately qualified external Enterprise adapter."),
  E12: scenario("P13", ["digital-coupon-reminder-source", "coupon-reminder-cron-execution",
    "coupon-reminder-communication-exercise", "coupon-reminder-communication-restart",
    "coupon-reminder-communication-inspect"], null),
  E13: scenario("P13", ["coupon-acquisition-report"], null),
  E14: scenario("P14", ["commercial-agreement"], null),
  E15: scenario("P15", ["waste-management-journey"],
    "The shared Waste journey cannot prove Carbon allocation, reservation or transfer. The separate Carbon simulation requires its own selection.",
    "Positive carbon issuance and allocation require separately qualified registry/provider evidence."),
  E16: scenario("P16", ["waste-management-journey"],
    "The shared Waste journey cannot prove payment evidence or contributor reward release. The separate Reward simulation requires its own selection.",
    "Positive material-value release requires qualified recycler-payment evidence."),
  E17: scenario("P17", ["capability-registry", "functional-journey", "write-recovery-resilience"],
    "The recovery operation checks its selected owner commands. E17 also requires coverage across all write journeys, session refresh, permission changes and notification privacy."),
});

const SCENARIO_CODES = Object.keys(CIRCA_SCENARIOS).filter(code => CIRCA_SCENARIOS[code].operations.length);
const OPERATION_CODES = Object.freeze(Object.keys(OWNER_OPERATIONS));

/** Returns CLI help without resolving configuration, credentials or runtimes. */
export function helpText() {
  return [
    "Circa local E01-E17 acceptance coordinator",
    "",
    "Dry run (default):",
    "  nodics project:run acceptance:circa-end-to-end [--scenario=E01,E02]",
    "",
    "Execute selected owner suites:",
    "  nodics project:run acceptance:circa-end-to-end --execute --run-id=<stable-id> \\",
    "    --scenario=E02 --approve=loyalty-participant-transfer",
    "",
    "Every owner operation requires its own --approve=<operation> value. Shared",
    "operations execute once per coordinator run. The coordinator never retries a",
    "failed or uncertain owner command and never imports or funds wallets. E12",
    "performs its separately approved topology restart only after Communication",
    "exercise succeeds. Reminder delivery requires all three owner profiles.",
    "E11 is report-only. No external partner conversion is executed.",
    "E03 shares Waste with E15/E16. A failed prerequisite blocks related writes.",
    "An approved E03 with Carbon components first reads the participant's current",
    "holdings. Missing or synthetic lots cannot establish registry qualification.",
    "E17 also requires the reviewed recovery selection, at least two owners,",
    "--approve-fault-injection, --approve-restarts and --approve-operation=<code>",
    "for every recovery operation. No fault or restart approval is inferred.",
    "",
    `Scenarios with owner operations: ${SCENARIO_CODES.join(", ")}`,
    `Operations: ${OPERATION_CODES.join(", ")}`,
  ].join("\n");
}

/** Parses only coordinator controls; business policy remains capability-owned. */
export function parseArguments(argv = []) {
  const isRecoveryControl = arg => arg === "--approve-fault-injection" || arg === "--approve-restarts" ||
    arg.startsWith("--approve-operation=");
  const parsed = acceptance.parseAcceptanceScenarioArguments(argv.filter(arg => !isRecoveryControl(arg)), scenarioSelection);
  const controls = argv.filter(isRecoveryControl);
  if (controls.length && (!parsed.execute || !parsed.scenarios.includes("E17") ||
      !parsed.approvals.includes("write-recovery-resilience"))) {
    throw new Error("Recovery approvals require explicit E17 execution and --approve=write-recovery-resilience");
  }
  return { ...parsed, recoveryControls: controls };
}

/** Resolves only roots already supplied by the nTooling project executor. */
export function resolveExecutionRoots(environment = process.env) {
  const projectRoot = path.resolve(environment.NODICS_PROJECT_ROOT || process.cwd());
  const frameworkRoot = runtimeStart.resolveFrameworkRoot(projectRoot, environment);
  return { projectRoot, frameworkRoot };
}

/** Runs one existing owner command exactly once; no retry or owner assertion is added here. */
export function executeOwnerOperation(operation, context, spawn) {
  if (operation.command === "acceptance:bidding-auction") {
    const moduleName = selectedPack(context.projectRoot).name;
    operation = { ...operation, arguments: [...operation.arguments, "--republish-adapter=product:" + moduleName] };
  }
  return acceptance.executeAcceptanceOwnerOperation(operation, context, spawn);
}

/** Runs either a framework owner command or the explicit deployment runtime boundary step. */
export async function executeCoordinatorOperation(operation, context) {
  if (operation.adapter) {
    if (operation.adapter !== restartAdapter) throw new Error("UNAPPROVED_CIRCA_ACCEPTANCE_ADAPTER");
    return restartCircaCommunicationRuntime(context);
  }
  return executeOwnerOperation(operation, context);
}

const scenarioSelection = Object.freeze({ scenarios: CIRCA_SCENARIOS, operations: OWNER_OPERATIONS,
  label: "Circa E2E", ownerLabel: "Circa", reportLabel: "Circa E01-E17", operationNamespace: "circa-e2e" });

function ownerSelection(moduleFile, validator) {
  return async ({ projectRoot, frameworkRoot }, operation) => {
    const owner = await import(pathToFileURL(path.join(frameworkRoot, moduleFile)).href);
    const selectionPath = operation.arguments.find(arg => arg.startsWith("--selection=")).slice("--selection=".length);
    try {
      owner[validator](acceptance.readAcceptanceSelection(projectRoot, selectionPath));
      return { ready: true };
    } catch (error) {
      return { ready: false, reasonCode: error.code === "ENOENT" ? "OWNER_SELECTION_REQUIRED" : "OWNER_SELECTION_INVALID",
        evidence: { selectionPath } };
    }
  };
}

async function inspectBidding(roots, operation) {
  try {
    if (!operation.arguments.includes("--selection=" + biddingSelection)) return { ready: false, reasonCode: "CIRCA_BIDDING_SELECTION_MISMATCH" };
    const { selection } = await bidding.resolveRepublishPlacement({ ...roots, moduleName: selectedPack(roots.projectRoot).name, selectionPath: biddingSelection });
    const { inspectBiddingAuctionWindow } = await import(pathToFileURL(path.join(roots.frameworkRoot,
      "nodics.commerce/modules/bidding/src/service/acceptance/defaultBiddingAuctionAcceptanceService.mjs")).href);
    const { projectRuntimeAcceptanceContext } = await import(pathToFileURL(path.join(roots.frameworkRoot,
      "nodics.foundation/modules/nTooling/src/service/project/defaultProjectEnvironmentConfigurationService.mjs")).href);
    const receiver = projectRuntimeAcceptanceContext(roots.projectRoot, roots.configuration, { role: "COMMERCE" }, process.env, []);
    return inspectBiddingAuctionWindow(selection, receiver.properties.bidding);
  } catch {
    return { ready: false, reasonCode: "CIRCA_BIDDING_SELECTION_OR_PLACEMENT_REQUIRED" };
  }
}

async function inspectRecovery({ projectRoot, frameworkRoot, environmentCode }, operation, parsed) {
  const owner = await import(pathToFileURL(path.join(frameworkRoot,
    "nodics.foundation/modules/nTooling/src/service/project/defaultWriteRecoveryResilienceAcceptanceService.mjs")).href);
  const controls = owner.parseWriteRecoveryArguments(operation.arguments);
  const result = owner.inspectWriteRecoverySelection({ projectRoot, ...controls, runId: parsed.runId,
    environment: environmentCode });
  if (result.ready && (!controls.approveFaultInjection || !controls.approveRestarts)) {
    return { ...result, ready: false, reasonCode: "WRITE_RECOVERY_EXPLICIT_APPROVALS_REQUIRED" };
  }
  return result;
}

/** Coordinates selected scenarios and returns redacted, bounded evidence. */
export async function runCircaEndToEndAcceptance(parsed, dependencies = {}) {
  const roots = dependencies.roots || resolveExecutionRoots(dependencies.environment);
  const environmentCode = roots.environmentCode || roots.configuration?.environment ||
    selectedEnvironment(roots.projectRoot, dependencies.environment);
  const recovery = OWNER_OPERATIONS["write-recovery-resilience"];
  const operations = { ...OWNER_OPERATIONS, "write-recovery-resilience": {
    ...recovery, arguments: [...recovery.arguments, ...(parsed.recoveryControls || [])],
  } };
  let reminder, deployment;
  const configured = async roots => {
    if (roots.configuration) return roots;
    if (!deployment) {
      const { readProjectEnvironmentConfiguration } = await import(pathToFileURL(path.join(roots.frameworkRoot,
        "nodics.foundation/modules/nTooling/src/service/project/defaultProjectEnvironmentConfigurationService.mjs")).href);
      deployment = readProjectEnvironmentConfiguration(roots.projectRoot, environmentCode, dependencies.environment);
    }
    return { ...roots, configuration: deployment };
  };
  const profile = role => async (roots, operation) =>
    acceptance.inspectAcceptanceProfile(await configured(roots), operation, environmentCode, role);
  return acceptance.runAcceptanceScenarios(parsed, { ...scenarioSelection, operations, environment: environmentCode }, { ...dependencies,
    roots: { ...roots, environmentCode },
    prerequisites: {
      "profile-selection": ownerSelection(
        "nodics.platform/modules/profile/src/service/acceptance/defaultEnterpriseActorOwnerAcceptanceService.mjs",
        "validateEnterpriseActorOwnerAcceptanceSelection"),
      "loyalty-selection": ownerSelection(
        "nodics.loyalty/modules/loyaltyWallet/src/service/acceptance/defaultLoyaltyParticipantTransferAcceptanceService.mjs",
        "validateLoyaltyParticipantTransferAcceptanceSelection"),
      "bidding-selection": async (roots, operation) => inspectBidding(await configured(roots), operation),
      "commerce-profile": profile("COMMERCE"),
      "staged-profile": profile("COMMERCE_STAGED"),
      "platform-profile": profile("PLATFORM"),
      "circa-digital-bundle-publication": async roots => inspectCircaDigitalBundlePublicationPrerequisite(await configured(roots), {
        execute: parsed.execute && CIRCA_SCENARIOS.E03.operations.every(code => parsed.approvals.includes(code)),
        environment: dependencies.environment, fetch: dependencies.fetch,
      }),
      [reminderPrerequisite]: async roots => reminder ??= inspectCircaCouponReminderDeliveryPrerequisite(await configured(roots)),
      "write-recovery-resilience": inspectRecovery,
    },
    executeOperation: dependencies.executeOperation || executeCoordinatorOperation });
}

/** CLI entrypoint used by nTooling owner command discovery. */
export async function main(argv = process.argv.slice(2), dependencies = {}) {
  const parsed = parseArguments(argv);
  if (parsed.help) return { help: helpText(), exitCode: 0 };
  const report = await runCircaEndToEndAcceptance(parsed, dependencies);
  const exitCode = report.summary[ACCEPTANCE_STATUSES.FAIL] > 0 ? 1 :
    report.summary[ACCEPTANCE_STATUSES.BLOCKED] > 0 && parsed.execute ? 2 : 0;
  return { report, exitCode };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await main();
    console.log(result.help || JSON.stringify(result.report, null, 2));
    process.exitCode = result.exitCode;
  } catch (error) {
    console.error(redactText(error?.message || error));
    process.exitCode = 1;
  }
}
