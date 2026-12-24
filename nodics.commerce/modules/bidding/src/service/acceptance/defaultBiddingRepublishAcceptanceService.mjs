/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @override Extend the owning command through its supported project inputs and preserve the documented output contract.
 * @module bidding/acceptance/defaultBiddingRepublishAcceptanceService
 * @description Delegates the reviewed cancellation/republication acceptance step to Product.
 * @layer service
 * @owner bidding
 * @remarks This adapter supplies only existing project selectors and runtime transport. Product
 * owns immutable graph preparation, held-bundle proof, Pricing evidence, publication and Online receipt.
 */

import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { selectEnvironmentConfiguration } from "../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectContainerConfigurationService.mjs";
import config from "../../../../../../nodics.foundation/modules/nConfig/src/utils/utils.js";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const runtimeStart = require("../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectRuntimeStartService");
// This path accepts only records from the explicitly selected project module.
/** Match the reviewed cancellation listing to one Store, Enterprise and publication. */
export async function resolveRepublishPlacement({ projectRoot, frameworkRoot, moduleName, selectionPath,
  environment = process.env, environmentCode }, evidence) {
  const selected = selectEnvironmentConfiguration(projectRoot,
    environmentCode || environment.NODICS_ENVIRONMENT || environment.ENV || "", false, {}, environment);
  const environmentClass = selected.properties.environment?.class;
  if (environmentClass !== "LOCAL") throw new Error("BIDDING_LOCAL_DEPLOYMENT_REQUIRED");
  const { readAcceptanceSelection } = await import(pathToFileURL(path.join(frameworkRoot,
    "nodics.foundation/modules/nTooling/src/service/project/defaultProjectAcceptanceService.mjs")).href);
  const { validateBiddingAuctionSelection } = await import('./defaultBiddingAuctionAcceptanceService.mjs');
  const selection = validateBiddingAuctionSelection(readAcceptanceSelection(projectRoot, selectionPath));
  const { tenant, storeCode, cases: { cancellationRepublish: { listing, replacementPublicationCode } } } = selection;
  if (evidence && (evidence.productCode !== listing.productCode ||
      evidence.previousPublicationCode !== listing.publicationCode ||
      evidence.replacementPublicationCode !== replacementPublicationCode)) {
    throw new Error("BIDDING_REPUBLISH_CASE_REQUIRED");
  }

  const source = require(path.join(frameworkRoot, "nodics.foundation/modules/nTooling/src/service/project/defaultProjectDataManifestService"));
  const packs = source.shippingPackages(projectRoot).filter(item => item.name === moduleName);
  if (packs.length !== 1 || !config.isRuntimeModule(packs[0]) || packs[0].nodics.retired === true)
    throw new Error("BIDDING_RELEASE_PLACEMENT_REQUIRED");
  const root = path.join(projectRoot, packs[0].moduleRoot);
  const find = (destinationRole, owningDomain, requested) => {
    const target = { destinationRole, owningDomain, environmentClass };
    const sections = source.sampleSections(root, target);
    const results = [];
    for (const section of sections) {
      const { release, headers, records } = source.readReleasePayloads(root, section, Object.keys(requested), target);
      if (release.releaseCode !== moduleName + ':' + section) throw new Error("BIDDING_RELEASE_PLACEMENT_REQUIRED");
      const rows = {};
      for (const [schema, code] of Object.entries(requested)) {
        const sources = headers.filter(header => header.schemaName === schema);
        if (!sources.length) continue;
        const files = Object.keys(records).filter(file => path.parse(file).name === sources[0].dataFilePrefix);
        if (sources.length !== 1 || files.length !== 1) throw new Error("BIDDING_EXACT_PLACEMENT_REQUIRED");
        const matches = Object.values(records[files[0]]).filter(row => row.tenant === tenant && row.code === code);
        if (matches.length > 1) throw new Error("BIDDING_EXACT_PLACEMENT_REQUIRED");
        if (matches.length) rows[schema] = matches[0];
      }
      if (Object.keys(rows).length) results.push(rows);
    }
    if (results.length !== 1 || Object.keys(requested).some(schema => results[0][schema]?.active !== true))
      throw new Error("BIDDING_EXACT_PLACEMENT_REQUIRED");
    return results[0];
  };
  const { product, productVariant: variant } = find("COMMERCE_STAGED", moduleName,
    { product: listing.productCode, productVariant: listing.variantCode });
  const { store } = find("COMMERCE", "store", { store: storeCode });
  const { enterpriseCode, enterpriseRef } = store;
  if (variant.productCode !== product.code || product.enterpriseCode !== enterpriseCode || variant.enterpriseCode !== enterpriseCode ||
      [store, product, variant].some(row => row.status !== "ACTIVE") ||
      enterpriseRef?.moduleName !== "profile" || enterpriseRef.schemaName !== "enterprise" || enterpriseRef.code !== enterpriseCode) {
    throw new Error("BIDDING_EXACT_PLACEMENT_REQUIRED");
  }
  find("PLATFORM", moduleName, { enterprise: enterpriseCode });
  return { selection, placement: { tenant, enterpriseCode, storeCode } };
}

/** Verify the selected deployment and release placement before Bidding makes its first write. */
export async function prepareRepublish(selection, inputs) {
  const { environment, moduleName, selectionPath } = inputs;
  const projectRoot = path.resolve(environment.NODICS_PROJECT_ROOT || process.cwd());
  const frameworkRoot = runtimeStart.resolveFrameworkRoot(projectRoot, environment);
  const original = await resolveRepublishPlacement({ projectRoot, frameworkRoot, environment, moduleName, selectionPath });
  if (!isDeepStrictEqual(selection, original.selection)) throw new Error("BIDDING_REPUBLISH_CASE_REQUIRED");
  return evidence => advanceRepublish(evidence, { ...inputs, original });
}

/** Delegate the confirmed case to Product. Product independently checks the input and exact Online Store receipt. */
export async function advanceRepublish(evidence, dependencies = {}) {
  const environment = dependencies.environment || process.env;
  const projectRoot = path.resolve(environment.NODICS_PROJECT_ROOT || process.cwd());
  const frameworkRoot = runtimeStart.resolveFrameworkRoot(projectRoot, environment);
  const { advanceBundleRepublish } = await import(pathToFileURL(path.join(frameworkRoot,
    "nodics.commerce/modules/baseCommerce/modules/product/src/service/acceptance/defaultCommercePublicationAcceptanceService.mjs")).href);
  const current = await resolveRepublishPlacement({ projectRoot, frameworkRoot, environment,
    moduleName: dependencies.moduleName, selectionPath: dependencies.selectionPath }, evidence);
  if (dependencies.original && !isDeepStrictEqual(dependencies.original, current))
    throw new Error("BIDDING_EXACT_PLACEMENT_REQUIRED");
  return advanceBundleRepublish(evidence, current.placement, dependencies);
}
