/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/service/applicationBuilder/defaultApplicationBuilderPlanningService
 * @description Validates Builder solution specifications against a source-backed catalogue, resolves dependencies, enforces backend/frontend/data symmetry, and emits immutable non-executable generation plans.
 * @layer service
 * @owner nTooling
 * @override Project tooling modules may add domain-specific semantic validation through mergeable methods, but must preserve fail-closed dependency, secret, path, ownership, approval, and exclusion invariants.
 */
const contractService = require("./defaultApplicationBuilderContractService");
const catalogueService = require("./defaultApplicationBuilderCatalogueService");
const configUtils = require("../../../../nConfig/src/utils/utils");

module.exports = {
  /**
   * Canonicalizes authored capability and data-pack selectors before planning or binding a digest.
   * @param {Object} solution Authored solution, whose other values remain unchanged.
   * @param {Object} catalogue The current source-backed capability and pack catalogue.
   * @returns {Object} Solution with exact registered codes in its selection lists.
   */
  canonicalizeSolution: function (solution, catalogue) {
    if (!solution?.capabilities || !solution?.data) return solution;

    const packs = [...(catalogue.frameworkDataPacks || []), ...(catalogue.customerDataPacks || [])];
    for (const entries of [catalogue.capabilities || [], packs]) {
      if (new Set(entries.map(item => item.code)).size !== entries.length)
        throw new Error("Ambiguous Builder catalogue identity");
    }
    const capabilityModules = Object.fromEntries((catalogue.capabilities || []).map(
      ({ code, kind, runtimeModule }) => [code, { metaData: { nodics: { kind, runtimeModule } } }],
    ));
    const packModules = Object.fromEntries(
      packs.map(({ code }) => [code, { metaData: { nodics: { kind: "content-pack" } } }]),
    );
    const resolve = (codes, modules, field) => {
      if (!Array.isArray(codes)) return codes;
      const names = codes.map(code => configUtils.resolveConfigurationModuleName(code, modules));
      if (new Set(names).size !== names.length) {
        throw new Error("Duplicate Builder selection in " + field);
      }
      return names;
    };

    const capabilities = {
      ...solution.capabilities,
      selected: resolve(solution.capabilities.selected, capabilityModules, "capabilities.selected"),
    };
    if (Object.hasOwn(capabilities, "excluded")) {
      capabilities.excluded = resolve(capabilities.excluded, capabilityModules, "capabilities.excluded");
    }
    const data = { ...solution.data, packs: resolve(solution.data.packs, packModules, "data.packs") };
    return { ...solution, capabilities, data };
  },

  /**
   * Returns the source-backed capability lookup for dependency resolution.
   * @param {Object} catalogue Builder capability catalogue.
   * @returns {Map<string,Object>} Capability lookup by code.
   */
  capabilityLookup: function (catalogue) {
    return new Map(
      (catalogue.capabilities || []).map((capability) => [
        capability.code,
        capability,
      ]),
    );
  },

  /**
   * Resolves selected capability dependencies through package metadata `extends` relationships.
   * @param {string[]} selected Explicit capability codes.
   * @param {Object} catalogue Builder catalogue.
   * @returns {{capabilities:Object[],edges:Object[],errors:string[]}} Resolution result.
   */
  resolveCapabilities: function (selected, catalogue) {
    const lookup = this.capabilityLookup(catalogue);
    const resolved = new Map();
    const edges = [];
    const errors = [];
    const visiting = new Set();
    const visit = (code) => {
      if (resolved.has(code)) {
        return;
      }
      if (visiting.has(code)) {
        errors.push("Capability dependency cycle detected at: " + code);
        return;
      }
      const capability = lookup.get(code);
      if (!capability) {
        errors.push(
          "Selected or required capability is not available: " + code,
        );
        return;
      }
      visiting.add(code);
      (capability.extends || []).forEach((parentCode) => {
        edges.push({ from: code, to: parentCode, relation: "EXTENDS" });
        visit(parentCode);
      });
      visiting.delete(code);
      resolved.set(code, capability);
    };
    selected.forEach(visit);
    return {
      capabilities: Array.from(resolved.values()).sort((left, right) =>
        left.code.localeCompare(right.code),
      ),
      edges: edges.sort((left, right) =>
        (left.from + left.to).localeCompare(right.from + right.to),
      ),
      errors: errors,
    };
  },

  /**
   * Applies cross-document semantic rules that JSON Schema cannot express alone.
   * @param {Object} solution Solution specification.
   * @param {Object} catalogue Source-backed catalogue.
   * @param {Object} resolution Resolved capability graph.
   * @returns {string[]} Semantic diagnostics.
   */
  validateSemantics: function (solution, catalogue, resolution) {
    const errors = resolution.errors.slice();
    const selected = new Set(solution.capabilities.selected || []);
    const resolved = new Set(
      resolution.capabilities.map((capability) => capability.code),
    );
    const excluded = new Set(solution.capabilities.excluded || []);
    const dataPacks = new Set(
      [...(catalogue.frameworkDataPacks || []), ...(catalogue.customerDataPacks || [])].map((dataPack) => dataPack.code),
    );
    const composition = (catalogue.frontendCompositions || []).find(
      (candidate) =>
        candidate.code === solution.experience.composition &&
        candidate.frontend === solution.experience.storefront,
    );
    if ((solution.decisions.unresolved || []).length > 0) {
      errors.push("Material solution decisions remain unresolved");
    }
    selected.forEach((code) => {
      if (excluded.has(code)) {
        errors.push("Capability cannot be both selected and excluded: " + code);
      }
    });
    resolved.forEach((code) => {
      if (excluded.has(code)) {
        errors.push(
          "Excluded capability is required by the resolved graph: " + code,
        );
      }
    });
    if (!resolved.has("nodics.commerce")) {
      errors.push("Commerce applications must resolve nodics.commerce");
    }
    if (!solution.topology.backendRuntimes.includes("COMMERCE")) {
      errors.push("Commerce capability requires the COMMERCE runtime role");
    }
    if (!solution.topology.frontends.includes(solution.experience.storefront)) {
      errors.push("Selected storefront must be present in frontend topology");
    }
    if (!composition) {
      errors.push(
        "Requested frontend composition is unavailable: " +
          solution.experience.composition,
      );
    } else {
      (solution.experience.rendererKeys || []).forEach((rendererKey) => {
        if (!(composition.rendererKeys || []).includes(rendererKey)) {
          errors.push(
            "Requested renderer is unavailable in the frontend composition: " +
              rendererKey,
          );
        }
      });
    }
    const domainCodes = (solution.capabilities.domains || []).map((domain) =>
      domain.toLowerCase(),
    );
    const domainGroups = new Map();
    for (const capability of catalogue.capabilities || []) {
      if (!resolved.has(capability.code)) continue;
      for (const domain of capability.domains || []) {
        if (domainGroups.has(domain) && domainGroups.get(domain) !== capability.code)
          errors.push("Conflicting backend groups for declared domain: " + domain);
        domainGroups.set(domain, capability.code);
      }
    }
    for (const pack of catalogue.customerDataPacks || []) {
      if (!pack.frameworkGroup) continue;
      if (!solution.data.packs.includes(pack.code)) continue;
      if (!Object.hasOwn(solution.data.packDomains || {}, pack.code)) continue;
      const domain = solution.data.packDomains[pack.code];
      const group = pack.frameworkGroup;
      if (domainGroups.has(domain) && domainGroups.get(domain) !== group) {
        errors.push("Conflicting backend groups for declared domain: " + domain);
      }
      domainGroups.set(domain, group);
    }
    domainCodes.forEach((domainCode) => {
      if (!resolved.has(domainGroups.get(domainCode) || domainCode)) {
        errors.push(
          "Selected domain is absent from the backend capability graph: " +
            domainCode,
        );
      }
    });
    if (composition) {
      const activeDomains = (composition.domains || []).slice().sort();
      const selectedDomains = domainCodes.slice().sort();
      if (JSON.stringify(activeDomains) !== JSON.stringify(selectedDomains)) {
        errors.push(
          "frontend composition active domains do not match selected domains",
        );
      }
    }
    (solution.data.packs || []).forEach((dataPack) => {
      if (!dataPacks.has(dataPack)) {
        errors.push("Selected customer data pack is unavailable: " + dataPack);
      }
    });
    const frontendLookup = new Map(
      (catalogue.frontendApps || []).map((app) => [app.code, app]),
    );
    solution.topology.frontends.forEach((code) => {
      if (!frontendLookup.has(code))
        errors.push("Selected frontend is unavailable: " + code);
    });
    const requiredPacks = new Set(
      solution.data.sampleData === false ? [] : [].concat(
        composition?.dataPacks || [],
        solution.topology.frontends.flatMap(
          (code) => frontendLookup.get(code)?.dataPacks || [],
        ),
      ),
    );
    requiredPacks.forEach((code) => {
      if (!solution.data.packs.includes(code))
        errors.push("Selected experience requires customer data pack: " + code);
    });
    solution.data.packs.forEach((code) => {
      if (!requiredPacks.has(code))
        errors.push(
          "Customer data pack is not required by the selected experience: " +
            code,
        );
    });
    Object.entries(solution.experience.rendererByDomain || {}).forEach(
      ([domain, renderer]) => {
        if (
          !domainCodes.includes(domain) ||
          !solution.experience.rendererKeys.includes(renderer)
        ) {
          errors.push(
            "Domain renderer must belong to the selected domain and renderer set: " +
              domain,
          );
        }
      },
    );
    return Array.from(new Set(errors)).sort();
  },

  /**
   * Validates a solution against structural and source-backed semantic contracts.
   * @param {Object} solution Candidate solution.
   * @param {Object} catalogue Source-backed catalogue.
   * @returns {{valid:boolean,errors:string[],resolution:Object}} Validation result.
   */
  validateSolution: function (candidate, catalogue) {
    const invalid = errors => ({
      valid: false,
      errors,
      resolution: { capabilities: [], edges: [], errors: [] },
    });
    const structural = contractService.validateDocument("solution", candidate);
    if (!structural.valid) return invalid(structural.errors);
    let solution;
    try {
      solution = this.canonicalizeSolution(candidate, catalogue);
    } catch (error) {
      return invalid([error.message]);
    }
    const canonical = contractService.validateDocument("solution", solution);
    if (!canonical.valid) return invalid(canonical.errors);
    const resolution = this.resolveCapabilities(
      solution.capabilities.selected,
      catalogue,
    );
    const errors = this.validateSemantics(solution, catalogue, resolution);
    return {
      valid: errors.length === 0,
      errors: errors,
      resolution: resolution,
    };
  },

  /**
   * Builds ordered non-mutating plan operations for the selected customer composition.
   * @param {Object} solution Validated solution specification.
   * @param {Object} resolution Resolved dependency graph.
   * @param {string} sourceDigest Catalogue-backed source digest.
   * @returns {Object[]} Ordered planned operations.
   */
  buildOperations: function (solution, resolution, sourceDigest) {
    const projectCode = solution.identity.projectCode;
    const operations = [];
    const add = (
      operation,
      targetRoot,
      targetPath,
      ownership,
      precondition,
    ) => {
      operations.push({
        sequence: operations.length + 1,
        operation: operation,
        targetRoot: targetRoot,
        targetPath: targetPath,
        ownership: ownership,
        precondition: precondition,
        sourceDigest: sourceDigest,
      });
    };
    add("CREATE_FILE", "EVIDENCE", "package.json", "GENERATED", "ABSENT");
    add("CREATE_FILE", "EVIDENCE", ".gitignore", "GENERATED", "ABSENT");
    add("CREATE_FILE", "EVIDENCE", "README.md", "GENERATED", "ABSENT");
    add(
      "CREATE_FILE",
      "EVIDENCE",
      "builder-handoff.json",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "EVIDENCE",
      "verify-generated.js",
      "GENERATED",
      "ABSENT",
    );
    add("CREATE_DIRECTORY", "EVIDENCE", "deployment", "GENERATED", "ABSENT");
    add("CREATE_DIRECTORY", "EVIDENCE", "docs", "GENERATED", "ABSENT");
    add("CREATE_DIRECTORY", "EVIDENCE", "integrations", "GENERATED", "ABSENT");
    add(
      "CREATE_DIRECTORY",
      "BACKEND",
      "backend/generated",
      "GENERATED",
      "ABSENT",
    );
    add("CREATE_DIRECTORY", "BACKEND", "backend/src", "GENERATED", "ABSENT");
    add("CREATE_DIRECTORY", "BACKEND", "backend/test", "GENERATED", "ABSENT");
    add(
      "CREATE_DIRECTORY",
      "BACKEND",
      "backend/customer",
      "CUSTOMER_OWNED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "BACKEND",
      "backend/package.json",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "BACKEND",
      "backend/src/customerHooks.js",
      "CUSTOMER_OWNED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "BACKEND",
      "backend/src/server.js",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "BACKEND",
      "backend/src/starterData.js",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "BACKEND",
      "backend/test/api-contract.test.js",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "BACKEND",
      "backend/test/runtime-contract.test.js",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "BACKEND",
      "backend/generated/" + projectCode + "-module-graph.json",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_DIRECTORY",
      "STOREFRONT",
      "storefront/generated",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_DIRECTORY",
      "STOREFRONT",
      "storefront/src",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_DIRECTORY",
      "STOREFRONT",
      "storefront/test",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_DIRECTORY",
      "STOREFRONT",
      "storefront/customer",
      "CUSTOMER_OWNED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "STOREFRONT",
      "storefront/package.json",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "STOREFRONT",
      "storefront/index.html",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "STOREFRONT",
      "storefront/src/pages.js",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "STOREFRONT",
      "storefront/src/renderers.js",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "STOREFRONT",
      "storefront/src/server.js",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "STOREFRONT",
      "storefront/test/domain-rendering-contract.test.js",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "STOREFRONT",
      "storefront/test/storefront-contract.test.js",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "STOREFRONT",
      "storefront/generated/frontend-composition.ts",
      "GENERATED",
      "ABSENT",
    );
    (solution.data.packs || [])
      .slice()
      .sort()
      .forEach((dataPack) => {
        add(
          "CREATE_DIRECTORY",
          "DATA",
          "data/" + dataPack,
          "CUSTOMER_OWNED",
          "ABSENT",
        );
        add(
          "CREATE_FILE",
          "DATA",
          "data/" + dataPack + "/manifest.json",
          "CUSTOMER_OWNED",
          "ABSENT",
        );
        add(
          "CREATE_FILE",
          "DATA",
          "data/" + dataPack + "/pages/home.json",
          "CUSTOMER_OWNED",
          "ABSENT",
        );
        add(
          "CREATE_FILE",
          "DATA",
          "data/" + dataPack + "/components/hero.json",
          "CUSTOMER_OWNED",
          "ABSENT",
        );
        add(
          "CREATE_FILE",
          "DATA",
          "data/" + dataPack + "/content/sections.json",
          "CUSTOMER_OWNED",
          "ABSENT",
        );
        add(
          "CREATE_FILE",
          "DATA",
          "data/" + dataPack + "/products/starter-products.json",
          "CUSTOMER_OWNED",
          "ABSENT",
        );
        add(
          "CREATE_FILE",
          "DATA",
          "data/" + dataPack + "/prices/starter-prices.json",
          "CUSTOMER_OWNED",
          "ABSENT",
        );
        add(
          "CREATE_FILE",
          "DATA",
          "data/" + dataPack + "/inventory/starter-inventory.json",
          "CUSTOMER_OWNED",
          "ABSENT",
        );
      });
    add(
      "CREATE_FILE",
      "EVIDENCE",
      "deployment/README.md",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "EVIDENCE",
      "deployment/local-compose.yaml",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "EVIDENCE",
      "llm/contracts/api-catalogue.md",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "EVIDENCE",
      "llm/examples/customization-map.md",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "EVIDENCE",
      "llm/examples/first-30-minutes.md",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "EVIDENCE",
      "llm/examples/frontend-guide.md",
      "GENERATED",
      "ABSENT",
    );
    add(
      "CREATE_FILE",
      "EVIDENCE",
      "integrations/frontend-wiring.json",
      "GENERATED",
      "ABSENT",
    );
    (solution.topology.frontends || [])
      .filter((code) => code !== solution.experience.storefront)
      .forEach((code) => {
        add(
          "CREATE_FILE",
          "EVIDENCE",
          "integrations/" + code.toLowerCase() + "-wiring.md",
          "GENERATED",
          "ABSENT",
        );
      });
    add("CREATE_FILE", "EVIDENCE", "solution.yaml", "CUSTOMER_OWNED", "ABSENT");
    add("CREATE_FILE", "EVIDENCE", "solution-lock.json", "GENERATED", "ABSENT");
    add("CREATE_FILE", "EVIDENCE", "verify-runtime.js", "GENERATED", "ABSENT");
    add(
      "CREATE_FILE",
      "EVIDENCE",
      "generation-and-validation-report.md",
      "GENERATED",
      "ABSENT",
    );
    resolution.capabilities.forEach((capability) => {
      add(
        "REGISTER_DEPENDENCY",
        "BACKEND",
        "backend/generated/dependencies/" + capability.code + ".json",
        "GENERATED",
        "ABSENT",
      );
    });
    return operations;
  },

  /**
   * Creates an immutable approval-required generation plan without writing application files.
   * @param {Object} solution Valid solution specification.
   * @param {Object} catalogue Source-backed capability catalogue.
   * @param {Object} options Planning options including an injectable clock.
   * @returns {Object} Structurally valid non-executable generation plan.
   */
  createPlan: function (candidate, catalogue, options = {}) {
    const validation = this.validateSolution(candidate, catalogue);
    if (!validation.valid) {
      throw new Error(
        "Application Builder solution is invalid:\n- " +
          validation.errors.join("\n- "),
      );
    }
    const solution = this.canonicalizeSolution(candidate, catalogue);
    const createdAt = options.createdAt || new Date().toISOString();
    const expiresAt =
      options.expiresAt ||
      new Date(Date.parse(createdAt) + 24 * 60 * 60 * 1000).toISOString();
    const solutionDigest = catalogueService.digest(solution);
    const planSeed = catalogueService.digest({
      solutionDigest: solutionDigest,
      catalogueDigest: catalogue.catalogueDigest,
    });
    const explicit = new Set(solution.capabilities.selected);
    const plan = {
      contractVersion: 1,
      planId:
        "builder-plan-" +
        planSeed.slice("sha256:".length, "sha256:".length + 32),
      createdAt: createdAt,
      expiresAt: expiresAt,
      solutionDigest: solutionDigest,
      catalogueDigest: catalogue.catalogueDigest,
      builderVersion: "0.1.0",
      approval: { required: true, state: "PENDING" },
      resolvedCapabilities: validation.resolution.capabilities.map(
        (capability) => ({
          code: capability.code,
          version: capability.version,
          descriptorDigest: capability.metadataDigest,
          selectionReason: explicit.has(capability.code)
            ? "EXPLICIT"
            : "EXTENDED",
        }),
      ),
      backendGraph: {
        nodes: validation.resolution.capabilities.map(
          (capability) => capability.code,
        ),
        edges: validation.resolution.edges,
      },
      frontendGraph: {
        nodes: [
          solution.experience.storefront.toLowerCase() +
            "." +
            solution.experience.composition,
        ]
          .concat(solution.experience.rendererKeys)
          .sort(),
        edges: solution.experience.rendererKeys.map((rendererKey) => ({
          from: rendererKey,
          to:
            solution.experience.storefront.toLowerCase() +
            "." +
            solution.experience.composition,
          relation: "CONTRIBUTES",
        })),
      },
      operations: this.buildOperations(
        solution,
        validation.resolution,
        catalogue.catalogueDigest,
      ),
      excludedCapabilityAssertions: (solution.capabilities.excluded || [])
        .slice()
        .sort(),
      qualification: {
        commands: [
          "npm test",
          "npm run verify:runtime",
          "npm run structure:audit -- --fail",
          "npm run llm:validate",
        ],
        expectedEvidence: [
          "backend.graph",
          "frontend.composition",
          "customer.ownership",
          "security.boundary",
          "generated.handoff",
          "generated.self-test",
          "generated.runtime",
        ],
      },
    };
    const structural = contractService.validateDocument("plan", plan);
    if (!structural.valid) {
      throw new Error(
        "Application Builder produced an invalid plan:\n- " +
          structural.errors.join("\n- "),
      );
    }
    return this.freezePlan(plan);
  },

  /** Detaches and freezes the reviewed operation graph without freezing the caller's catalogue. */
  freezePlan: function (plan) {
    const freeze = value => {
      if (value && typeof value === "object") {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
      }
      return value;
    };
    return freeze(structuredClone(plan));
  },
};
