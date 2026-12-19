/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/applicationBuilderPlanningContract
 * @description Verifies explicit-root capability discovery, Apparel dependency resolution, frontend/data symmetry, deterministic planning, safe target ownership, and read-only Builder command registration.
 * @layer test
 * @owner nTooling
 * @override Customer tooling may add descriptors and validation rules, but must preserve deterministic resolution, explicit roots, approval-required plans, and non-execution.
 */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const catalogueService = require("../src/service/applicationBuilder/defaultApplicationBuilderCatalogueService");
const planningService = require("../src/service/applicationBuilder/defaultApplicationBuilderPlanningService");
const toolingCommandService = require("../src/service/defaultToolingCommandService");

const frameworkRoot = path.resolve(__dirname, "../../../..");
const sourceWorkspace = require("./helpers/applicationBuilderWorkspace")();
const workspaceRoot = sourceWorkspace.root;
const expRoot = sourceWorkspace.experience;
const agoraRoot = sourceWorkspace.frontend;
const kickoffRoot = sourceWorkspace.customer;
const fixtureRoot = path.join(
  __dirname,
  "fixtures",
  "applicationBuilder",
  "valid",
);
const catalogue = catalogueService.discover({
  framework: frameworkRoot,
  exp: expRoot,
  customer: kickoffRoot,
});
const expCatalogue = catalogueService.discover({
  framework: frameworkRoot,
  exp: expRoot,
  customer: kickoffRoot,
});

assert.strictEqual(
  catalogue.readOnly,
  true,
  "Builder discovery must be read-only",
);
assert(
  catalogue.capabilities.some(
    (capability) => capability.code === "nodics.commerce",
  ),
  "Catalogue must discover Commerce",
);
assert(
  catalogue.capabilities.some((capability) => capability.code === "agora"),
  "Catalogue must discover Apparel",
);
assert(
  catalogue.frontendCompositions.some(
    (composition) => composition.code === "apparel",
  ),
  "Catalogue must discover the Apparel composition",
);
assert(
  catalogue.customerDataPacks.some(
    (dataPack) => dataPack.code === "agora.apparel",
  ),
  "Catalogue must discover the customer-owned Apparel data-pack boundary",
);
assert(
  /^sha256:[a-f0-9]{64}$/.test(catalogue.catalogueDigest),
  "Catalogue must carry a deterministic integrity digest",
);
const portableCatalogue = Object.assign({}, catalogue, {
  repositories: catalogue.repositories.map((repository) => ({
    code: repository.code,
  })),
});
delete portableCatalogue.catalogueDigest;
assert.strictEqual(
  catalogue.catalogueDigest,
  catalogueService.digest(portableCatalogue),
  "Catalogue digest must exclude machine-specific absolute repository roots",
);
assert(
  expCatalogue.repositories.some(
    (repository) => repository.code === "experience",
  ),
);
assert(expCatalogue.frontendApps.some((app) => app.code === "AGORA"));
assert.deepStrictEqual(
  expCatalogue.capabilities,
  catalogue.capabilities,
  "Using nodics.exp to resolve the same Agora app must keep backend capability semantics",
);
const expCompositionByCode = new Map(
  expCatalogue.frontendCompositions.map((composition) => [
    composition.code,
    composition,
  ]),
);
["apparel", "commerce"].forEach((code) => {
  assert(
    expCompositionByCode.has(code),
    "Using nodics.exp must expose the " + code + " Agora composition semantics",
  );
});
assert.deepStrictEqual(
  expCompositionByCode.get("apparel").domains,
  ["apparel"],
  "Split nodics.exp apps must preserve Apparel domain planning semantics",
);
assert.deepStrictEqual(
  expCompositionByCode.get("apparel").rendererKeys,
  catalogue.frontendCompositions.find(
    (composition) => composition.code === "apparel",
  ).rendererKeys,
  "Split nodics.exp apps must preserve Apparel renderer availability",
);
assert(
  expCatalogue.frontendCompositions.every(
    (composition) => composition.evidence === "DECLARED_CUSTOMER_COMPOSITION",
  ),
  "Customer composition declarations must not be represented as live frontend verification",
);
assert.deepStrictEqual(
  expCatalogue.customerDataPacks,
  catalogue.customerDataPacks,
  "Using nodics.exp to resolve the same Agora app must keep Kickoff data-pack semantics",
);

const solution = JSON.parse(
  fs.readFileSync(path.join(fixtureRoot, "solution-apparel-nexus.json"), "utf8"),
);
const originalSolution = JSON.stringify(solution);
for (const field of ["capabilities", "frameworkDataPacks"]) {
  const duplicated = { ...catalogue, [field]: [...catalogue[field], catalogue[field][0]] };
  assert(planningService.validateSolution(solution, duplicated).errors.includes("Ambiguous Builder catalogue identity"));
}
const validation = planningService.validateSolution(solution, catalogue);
assert.strictEqual(validation.valid, true, validation.errors.join("\n"));
assert(
  validation.resolution.capabilities.some(
    (capability) => capability.code === "agora",
  ),
  "The Apparel storefront with Nexus must resolve its Apparel capability",
);
assert(
  validation.resolution.edges.some(
    (edge) => edge.from === "agora" && edge.to === "nodics.commerce",
  ),
  "Apparel must resolve its Commerce dependency",
);

const planningClock = {
  createdAt: "2026-08-16T08:00:00.000Z",
  expiresAt: "2026-08-17T08:00:00.000Z",
};
const firstPlan = planningService.createPlan(
  solution,
  catalogue,
  planningClock,
);
assert(Object.isFrozen(firstPlan.backendGraph.nodes));
assert(Object.isFrozen(firstPlan.approval));
const generation = require("../src/service/applicationBuilder/defaultApplicationBuilderGenerationService");
const reviewed = generation.approvePlan(firstPlan, "review-1", planningClock.createdAt);
assert(Object.isFrozen(reviewed.approval));
assert.throws(() => reviewed.backendGraph.nodes.push("forged"));
const beforeCreation = "2026-08-16T07:59:59.000Z";
assert.throws(() => generation.approvePlan(firstPlan, "review-1", beforeCreation), /creation/);
assert.throws(() => generation.approvePlan(firstPlan, "review-1", planningClock.expiresAt), /expired/);
assert(generation.validateApprovedPlan(reviewed, solution, catalogue, planningClock.createdAt).valid);
assert(!generation.validateApprovedPlan(reviewed, solution, catalogue, beforeCreation).valid);
assert.throws(() => firstPlan.backendGraph.nodes.push("forged"));
const secondPlan = planningService.createPlan(
  solution,
  catalogue,
  planningClock,
);
assert.deepStrictEqual(
  firstPlan,
  secondPlan,
  "Same inputs and clock must produce the same plan",
);
assert.strictEqual(
  JSON.stringify(solution),
  originalSolution,
  "Planning must not mutate the solution document",
);
assert.strictEqual(
  firstPlan.approval.state,
  "PENDING",
  "Plans must start pending approval",
);
assert.strictEqual(
  firstPlan.approval.required,
  true,
  "Plans must require explicit approval",
);
assert(
  firstPlan.operations.every(
    (operation) =>
      !path.isAbsolute(operation.targetPath) &&
      !operation.targetPath.split("/").includes(".."),
  ),
  "Every planned target must remain relative and traversal-free",
);
assert(
  firstPlan.operations.some(
    (operation) => operation.ownership === "CUSTOMER_OWNED",
  ),
  "Plan must distinguish customer-owned extension paths",
);
assert(
  firstPlan.excludedCapabilityAssertions.length === 0,
  "The Apparel storefront with Nexus must preserve its empty exclusion list",
);

const canonicalSelectors = structuredClone(solution);
canonicalSelectors.capabilities.excluded = ["nodics.location"];
const missingOwner = structuredClone(solution);
missingOwner.capabilities.selected = missingOwner.capabilities.selected.filter(code => code !== "agora");
assert(planningService.validateSolution(missingOwner, catalogue).errors.includes(
  "Selected domain is absent from the backend capability graph: apparel",
));
const shortSelectors = structuredClone(canonicalSelectors);
shortSelectors.capabilities.selected[0] = "commerce";
shortSelectors.capabilities.excluded[0] = "location";
shortSelectors.data.packs = ["apparel", "web"];
const authoredSelectors = structuredClone(shortSelectors);
const canonicalPlan = planningService.createPlan(canonicalSelectors, catalogue, planningClock);
assert.deepStrictEqual(planningService.createPlan(shortSelectors, catalogue, planningClock), canonicalPlan);
assert.deepStrictEqual(shortSelectors, authoredSelectors);
assert.deepStrictEqual(canonicalPlan.excludedCapabilityAssertions, ["nodics.location"]);
assert.strictEqual(canonicalPlan.resolvedCapabilities.find(item => item.code === "nodics.commerce").selectionReason, "EXPLICIT");

const conflictingSelectors = structuredClone(shortSelectors);
conflictingSelectors.capabilities.excluded.push("commerce");
assert(planningService.validateSolution(conflictingSelectors, catalogue).errors.includes(
  "Capability cannot be both selected and excluded: nodics.commerce",
));
const duplicateSelectors = structuredClone(shortSelectors);
duplicateSelectors.capabilities.selected.push("nodics.commerce");
assert(planningService.validateSolution(duplicateSelectors, catalogue).errors.includes(
  "Duplicate Builder selection in capabilities.selected",
));
const commerceSource = catalogue.capabilities.find(item => item.code === "nodics.commerce");
const ambiguousCapabilities = [...catalogue.capabilities, { ...commerceSource, code: "vendor.commerce" }];
assert(planningService.validateSolution(shortSelectors, {
  ...catalogue, capabilities: ambiguousCapabilities,
}).errors.includes("Ambiguous configuration module name: commerce"));
const exactCapability = planningService.validateSolution(shortSelectors, {
  ...catalogue,
  capabilities: [...ambiguousCapabilities, { ...commerceSource, code: "commerce", extends: ["nodics.commerce"] }],
});
assert.strictEqual(exactCapability.valid, true, exactCapability.errors.join("\n"));
assert(exactCapability.resolution.capabilities.some(item => item.code === "commerce"));

const apparelPack = catalogue.customerDataPacks.find(item => item.code === "agora.apparel");
assert(planningService.validateSolution(shortSelectors, {
  ...catalogue, customerDataPacks: [...catalogue.customerDataPacks, { ...apparelPack, code: "vendor.apparel" }],
}).errors.includes("Ambiguous configuration module name: apparel"));

const invalidSolution = JSON.parse(JSON.stringify(solution));
invalidSolution.capabilities.excluded = ["nodics.foundation"];
const invalidResult = planningService.validateSolution(
  invalidSolution,
  catalogue,
);
assert.strictEqual(
  invalidResult.valid,
  false,
  "Required excluded dependencies must fail validation",
);
assert(
  invalidResult.errors.some((error) => error.includes("Excluded capability")),
  "Dependency exclusion failure must be actionable",
);

const unresolvedSolution = JSON.parse(JSON.stringify(solution));
unresolvedSolution.decisions.unresolved = [
  "Choose the production identity provider",
];
assert.strictEqual(
  planningService.validateSolution(unresolvedSolution, catalogue).valid,
  false,
  "Material unresolved decisions must prevent planning",
);

assert.throws(
  () =>
    catalogueService.discover({
      framework: frameworkRoot,
      frontend: "",
      customer: kickoffRoot,
    }),
  /explicit frontend root/,
  "Discovery must not infer a missing parallel repository without nodics.exp",
);
assert.throws(
  () =>
    catalogueService.discover({
      framework: frameworkRoot,
      exp: path.join(workspaceRoot, "missing-exp"),
      customer: kickoffRoot,
    }),
  /repository root is unavailable: experience/,
  "Discovery must give a corrective error for unavailable nodics.exp",
);

const commands = toolingCommandService.loadCommands(frameworkRoot);
[
  "builder:discover",
  "builder:guide",
  "builder:validate",
  "builder:plan",
  "builder:qualify",
].forEach((commandName) => {
  assert(commands[commandName], "Tooling must register " + commandName);
  assert.strictEqual(
    commands[commandName].handler,
    "@nTooling/application-builder",
    commandName + " must use the governed Builder adapter",
  );
});
assert.strictEqual(
  commands["builder:plan"].operation,
  "plan",
  "Builder plan must remain a planning operation",
);
assert.strictEqual(
  commands["builder:guide"].operation,
  "guide",
  "WP-B7 must expose beginner guided creation",
);
assert.strictEqual(
  commands["builder:approve"].operation,
  "approve",
  "WP-B4 must expose explicit approval",
);
assert.strictEqual(
  commands["builder:generate"].operation,
  "generate",
  "WP-B4 must expose guarded generation",
);
assert.strictEqual(
  commands["builder:qualify"].operation,
  "qualify",
  "WP-B6 must expose governed qualification",
);

const builderContract = fs.readFileSync(
  path.join(__dirname, "../llm/contracts/application-builder.md"),
  "utf8",
);
[
  "Beginner guided experience",
  "business choices",
  "domain presets",
  "one clear next command",
  "corrective instructions",
  "guided wrapper",
].forEach((clause) => {
  assert(
    builderContract.includes(clause),
    "Application Builder contract must preserve beginner guidance: " + clause,
  );
});

console.log("Application Builder discovery and planning contract validated");
