/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @override Extend the owning command through its supported project inputs and preserve the documented output contract.
 * @module eWaste/acceptance/defaultCircaDigitalBundlePrerequisiteService
 * @description Selects governed Circa certificates and delegates realized lot checks to Waste Carbon.
 * @layer service
 * @owner eWaste
 */
import { selectedEnvironment, selectedPack } from "./defaultCircaAcceptanceContextService.mjs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const acceptanceName = "circaDigitalBundlePublication";

/** Selects Circa's declared opening assets; nTooling/nImport own contained source and checksum inspection. */
function certificateCodes(projectRoot, frameworkRoot) {
  const source = require(path.join(frameworkRoot, "nodics.foundation/modules/nTooling/src/service/project/defaultProjectDataManifestService"));
  const root = path.join(projectRoot, selectedPack(projectRoot).moduleRoot);
  const target = { destinationRole: "WASTE", owningDomain: "wasteCore",
    environmentClass: "LOCAL", installer: "WASTE_OPENING_ASSETS" };
  const sections = source.sampleSections(root, target);
  if (sections.length !== 1) throw new Error("CIRCA_CERTIFICATE_SOURCE_OWNER_REQUIRED");
  const snapshot = source.readReleasePayloads(root, sections[0], undefined, target);
  const records = new Set();
  const opening = require(path.join(frameworkRoot,
    "nodics.waste/modules/wasteCore/src/service/defaultWasteOpeningSampleContributionService"));
  const assetFile = opening.declaredSchemaFile(snapshot.release.declaredFiles, "wasteAsset");
  if (!assetFile || !Object.hasOwn(snapshot.records, assetFile))
    throw new Error("CIRCA_CERTIFICATE_SOURCE_OWNER_REQUIRED");
  for (const row of Object.values(snapshot.records[assetFile])) {
    if (!row?.code || records.has(row.code)) throw new Error("CIRCA_CERTIFICATE_SOURCE_OWNER_REQUIRED");
    if (row.active === true) records.add(row.code);
  }
  return records;
}

/** Source inspection alone can never attest realized Carbon. Only an approved execution may read private holdings. */
export async function inspectCircaDigitalBundlePublicationPrerequisite({ projectRoot, frameworkRoot, configuration },
  { execute = false, environment = process.env, fetch } = {}) {
  const { readProjectEnvironmentConfiguration, projectRuntimeAcceptanceContext, projectEndpointUrl } = await import(pathToFileURL(path.join(frameworkRoot,
    "nodics.foundation/modules/nTooling/src/service/project/defaultProjectEnvironmentConfigurationService.mjs")).href);
  const code = selectedEnvironment(projectRoot, environment, configuration?.environment);
  const deployment = configuration ?? readProjectEnvironmentConfiguration(projectRoot, code, environment);
  if (deployment.environment !== code) throw new Error("CIRCA_LOCAL_DEPLOYMENT_REQUIRED");
  const receiver = projectRuntimeAcceptanceContext(projectRoot, deployment, { role: "COMMERCE" }, environment, [acceptanceName]);
  const selection = receiver.acceptance[acceptanceName];
  const evidence = { acceptanceName, profilePresent: Boolean(selection), certificateRecordCount: 0, realizedCarbonRecordCount: 0 };
  const blocked = reasonCode => ({ ready: false, reasonCode, evidence });
  if (!selection) return blocked("CIRCA_DIGITAL_BUNDLE_PUBLICATION_PROFILE_REQUIRED");

  const digital = await import(pathToFileURL(path.join(frameworkRoot,
    "nodics.commerce/modules/digitalCommerce/modules/digitalCore/src/service/acceptance/defaultDigitalBundlePublicationAcceptanceService.mjs")).href);
  try {
    digital.validateDigitalBundlePublicationManifest({
      maximumComponents: receiver.properties.digitalCore?.bundles?.maximumComponents, selection,
    });
  } catch (error) {
    return blocked(error.code || "CIRCA_DIGITAL_BUNDLE_PUBLICATION_PROFILE_INVALID");
  }
  const certificates = selection.manifest.components.filter(row => row.kind === "CERTIFICATE");
  if (certificates.length) {
    const records = certificateCodes(projectRoot, frameworkRoot);
    evidence.certificateRecordCount = records.size;
    if (!certificates.every(component => records.has(component.reference.code))) return blocked("CIRCA_CERTIFICATE_OWNER_RECORD_REQUIRED");
  }
  const carbon = selection.manifest.components.filter(row => row.kind === "REALIZED_CARBON");
  if (carbon.length) {
    const token = environment.NODICS_DIGITAL_BUNDLE_PUBLICATION_PARTICIPANT_TOKEN;
    if (!execute || !token) return blocked("CIRCA_REALIZED_CARBON_OWNER_RECORD_REQUIRED");
    const { inspectRealizedHoldings } = await import(pathToFileURL(path.join(frameworkRoot,
      "nodics.waste/modules/wasteCarbon/src/service/acceptance/defaultWasteCarbonHttpAcceptanceService.mjs")).href);
    try {
      const { contractVersion, approvalReference, localDemo, isolatedPartition, tenant, runCode, owner } = selection;
      const current = await inspectRealizedHoldings({ execute, authorization: token.startsWith("Bearer ") ? token : "Bearer " + token,
        fetch, selection: { contractVersion, approvalReference, localDemo, isolatedPartition, tenant, runCode,
          environmentCode: deployment.environment, enterpriseCode: owner.enterpriseCode, ownerRef: owner.ownerRef,
          baseUrl: projectEndpointUrl(deployment, { module: "wasteCarbon" }, "backends", "secure"),
          lots: carbon.map(row => ({ lotCode: row.reference.code, revision: row.expectedRevision,
            unitOfMeasure: row.unitOfMeasure, quantity: row.quantity })) } });
      Object.assign(evidence, current);
    } catch {
      return blocked("CIRCA_REALIZED_CARBON_OWNER_RECORD_REQUIRED");
    }
  }
  return { ready: true, reasonCode: null, evidence };
}
