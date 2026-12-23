/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/service/applicationBuilder/defaultApplicationBuilderCatalogueService
 * @description Discovers a deterministic, read-only Application Builder capability catalogue from explicit repository roots, optional nodics.exp app catalogue, owner templates, explicit customer choices and data-pack boundaries.
 * @layer service
 * @owner nTooling
 * @override Project tooling modules may enrich descriptor facts through the standard merged-service path, but must preserve explicit repository roots and source-backed provenance.
 */
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const contractService = require("./defaultApplicationBuilderContractService");
const configUtils = require("../../../../nConfig/src/utils/utils");
const bindings = require("../../../../nConfig/src/service/defaultConfigurationBindingService");

module.exports = {
  /**
   * Produces stable JSON text by recursively sorting object keys.
   * @param {*} value Serializable value.
   * @returns {string} Canonical JSON text.
   */
  stableStringify: function (value) {
    return contractService.stableStringify.call(this, value);
  },

  /**
   * Computes a prefixed SHA-256 digest for a serializable Builder artifact.
   * @param {*} value Serializable value.
   * @returns {string} `sha256:` digest.
   */
  digest: function (value) {
    return (
      "sha256:" +
      crypto
        .createHash("sha256")
        .update(this.stableStringify(value))
        .digest("hex")
    );
  },

  /**
   * Validates and resolves an explicitly supplied repository root.
   * @param {string} repositoryPath Candidate root.
   * @param {string} label Repository label.
   * @returns {string} Absolute existing directory.
   */
  resolveRepositoryRoot: function (repositoryPath, label) {
    if (!repositoryPath) {
      throw new Error(
        "Application Builder discovery requires explicit repository root: " +
          label,
      );
    }
    const resolved = path.resolve(repositoryPath);
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      throw new Error(
        "Application Builder repository root is unavailable: " +
          label +
          " -> " +
          resolved,
      );
    }
    return fs.realpathSync(resolved);
  },

  /**
   * Reads a nodics.exp frontend application catalogue when supplied.
   * @param {string} expRoot Candidate nodics.exp root.
   * @returns {Object|null} Parsed experience catalogue or null.
   */
  loadExperienceCatalogue: function (expRoot) {
    if (!expRoot) {
      return null;
    }
    const resolved = this.resolveRepositoryRoot(expRoot, "experience");
    if (!resolved) {
      return null;
    }
    const cataloguePath = path.join(resolved, "apps.json");
    if (!fs.existsSync(cataloguePath) || !fs.statSync(cataloguePath).isFile()) {
      throw new Error(
        "nodics.exp apps catalogue is unavailable: " + cataloguePath,
      );
    }
    const catalogue = JSON.parse(fs.readFileSync(cataloguePath, "utf8"));
    if (![0, 1].includes(catalogue.contractVersion) || !catalogue.apps) {
      throw new Error("Invalid nodics.exp apps catalogue: " + cataloguePath);
    }
    return { root: resolved, catalogue: catalogue };
  },

  /**
   * Resolves one frontend app repository from nodics.exp, preferring nested apps and allowing transitional sibling fallback.
   * @param {Object} experienceInfo Loaded experience catalogue info.
   * @param {string} appCode Frontend app code.
   * @returns {Object} App root resolution.
   */
  resolveExperienceAppRoot: function (experienceInfo, appCode) {
    const app = experienceInfo?.catalogue?.apps?.[appCode];
    if (!app) {
      throw new Error("nodics.exp does not declare frontend app: " + appCode);
    }
    if (app.packageName && app.packageName !== app.name) {
      throw new Error("nodics.exp app package identity mismatch: " + appCode);
    }
    const candidates = [
      {
        location: "nested",
        root: path.resolve(experienceInfo.root, app.folder || ""),
      },
    ];
    if (app.siblingFallback) {
      candidates.push({
        location: "sibling",
        root: path.resolve(experienceInfo.root, app.siblingFallback),
      });
    }
    const found = candidates.find((candidate) =>
      fs.existsSync(path.join(candidate.root, "package.json")),
    );
    if (!found) {
      throw new Error(
        "Frontend app `" +
          appCode +
          "` is not available from nodics.exp. Run `npm run apps:fetch -- --app=" +
          appCode +
          "` in " +
          experienceInfo.root +
          ".",
      );
    }
    const packageJson = JSON.parse(
      fs.readFileSync(path.join(found.root, "package.json"), "utf8"),
    );
    if (packageJson.name !== app.packageName) {
      throw new Error(
        "Frontend app `" +
          appCode +
          "` package name mismatch: expected " +
          app.packageName +
          ", received " +
          packageJson.name,
      );
    }
    return {
      code: appCode,
      name: app.name,
      type: app.type,
      root: found.root,
      location: found.location,
      packageName: packageJson.name,
      verifyScript: app.verifyScript,
    };
  },

  /**
   * Resolves Builder repository roots from direct coordinates or nodics.exp.
   * @param {Object} input Discovery input.
   * @returns {Object} Resolved roots and optional experience app provenance.
   */
  resolveRepositoryCoordinates: function (input) {
    const experienceInfo = this.loadExperienceCatalogue(
      input.experience || input.exp,
    );
    const experienceApps = experienceInfo
      ? Object.keys(experienceInfo.catalogue.apps)
          .sort()
          .map((code) => this.resolveExperienceAppRoot(experienceInfo, code))
      : [];
    const direct = input.frontend;
    const storefronts = experienceApps.filter(
      (app) => app.type === "storefront",
    );
    if (!direct && storefronts.length !== 1 && !input.frontendCode) {
      throw new Error(
        "Select an explicit frontend root or frontendCode when the experience has multiple storefronts",
      );
    }
    const selected = input.frontendCode
      ? experienceApps.find((app) => app.code === input.frontendCode)
      : storefronts[0];
    return {
      roots: {
        framework: this.resolveRepositoryRoot(input.framework, "framework"),
        frontend: this.resolveRepositoryRoot(
          direct || selected?.root,
          "frontend",
        ),
        customer: this.resolveRepositoryRoot(
          input.customer,
          "customer",
        ),
        experience: experienceInfo?.root || null,
      },
      experienceApps: experienceApps,
    };
  },

  /**
   * Recursively discovers package metadata while excluding dependency, generated, VCS, and temporary directories.
   * @param {string} directory Directory to inspect.
   * @param {string} repositoryRoot Owning repository root.
   * @param {Object[]} packages Mutable package collection.
   * @returns {Object[]} Discovered packages.
   */
  collectPackages: function (directory, repositoryRoot, packages = [], parent) {
    const ignored = new Set([
      "node_modules",
      ".git",
      "generated",
      "dist",
      "coverage",
      ".nodics", "temp",
      require("../../../../nConfig/config/properties").servers.default.storage.root,
      "archive",
    ]);
    if (!fs.existsSync(directory)) {
      return packages;
    }
    const packagePath = path.join(directory, "package.json");
    if (fs.existsSync(packagePath)) {
      const packageJson = JSON.parse(fs.readFileSync(packagePath, "utf8"));
      if (packageJson.nodics) {
        packages.push({
          name: packageJson.name,
          parent,
          requiredModules: packageJson.requiredModules,
          version: packageJson.version,
          index: packageJson.index || "0",
          moduleRoot:
            path
              .relative(repositoryRoot, directory)
              .split(path.sep)
              .join("/") || ".",
          metadataDigest: this.digest(packageJson),
          ...(packageJson.nodics.applicationBuilder?.dataPack === true &&
              fs.existsSync(path.join(directory, "data/manifest.json"))
            ? { manifestDigest: this.digest(JSON.parse(fs.readFileSync(path.join(directory, "data/manifest.json"), "utf8"))) }
            : {}),
          nodics: packageJson.nodics,
        });
        parent = packageJson.name;
      }
    }
    fs.readdirSync(directory, { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isDirectory() &&
          !entry.name.startsWith(".") &&
          !ignored.has(entry.name),
      )
      .sort((left, right) => left.name.localeCompare(right.name))
      .forEach((entry) =>
        this.collectPackages(
          path.join(directory, entry.name),
          repositoryRoot,
          packages,
          parent,
        ),
      );
    return packages;
  },

  /** Reads the owner's declared support without running project sources or applying deployment selections. */
  readOwnerComposition: function (group, frameworkRoot, initializer) {
    const root = path.resolve(frameworkRoot, group.moduleRoot);
    const source = path.join(root, "config", "properties.js");
    if (!configUtils.isUnlinkedOwnedPath(frameworkRoot, source))
      throw new Error("Builder composition must stay within the Framework source");
    // Installed planning has the loader's trusted property source. CLI discovery parses the selected checkout.
    if (initializer) return initializer.modulePropertySource(source)?.activeModules?.compositions?.[group.name];
    const parser = require("../quality/defaultDesignPrincipleAuditService");
    return parser.readPropertySource(source, root, new Set(), ["activeModules", "compositions", group.name]);
  },

  /** Resolves each group preset against its own supported domain, independent of active receivers. */
  builderGroups: function (packages, readComposition) {
    const groups = [];
    for (const item of packages) {
      const declaration = item.nodics?.applicationBuilder;
      if (item.nodics?.kind !== "group" || !declaration?.presets) continue;
      const builder = structuredClone(declaration);
      let supported;
      for (const [code, preset] of Object.entries(builder.presets)) {
        if (preset.domains !== undefined) continue;
        if (!supported) {
          const composition = readComposition(item);
          const { domains } = bindings.resolveDomainComposition(composition, "all", {});
          supported = domains.filter(domain => composition.domains.some(entry =>
            entry.code === domain && entry.frameworkGroup === item.name));
        }
        if (!supported.includes(code)) throw new Error("Unsupported Builder preset domain: " + code);
        preset.domains = [code.toUpperCase()];
      }
      groups.push({ ...builder, name: item.name, moduleRoot: item.moduleRoot });
    }
    return groups;
  },

  /** Supplies standard templates only in the absence of a project selection. Never widens an explicit list. */
  resolveBuilderPresets: function (declaration, groups, resolveSelector = name => name) {
    const standard = declaration === undefined;
    const metadata = standard ? {
      presets: Object.fromEntries(groups.flatMap(group => Object.keys(group.presets).map(code => [code, {}]))),
      frontends: groups.flatMap(group => structuredClone(group.frontends || [])),
      compositions: [],
    } : structuredClone(declaration);
    if (!metadata?.presets || Array.isArray(metadata.presets) || typeof metadata.presets !== "object" ||
        !Array.isArray(metadata.compositions)) {
      throw new Error("Invalid nodics.applicationBuilder presets or compositions");
    }
    // Project choices shared by one storefront never cross over to another frontend.
    const defaults = new Map();
    for (const frontend of metadata.frontends || []) {
      const settings = {};
      for (const key of ["stores", "backendRuntimes", "corsOrigins", "market", "frontends"]) {
        if (!Object.hasOwn(frontend, key)) continue;
        settings[key] = frontend[key];
        delete frontend[key];
      }
      defaults.set(frontend.code, settings);
    }
    const owners = new Map();
    const templatePaths = new Map();
    for (const [code, preset] of Object.entries(metadata.presets)) {
      if (!preset || typeof preset !== "object" || Array.isArray(preset))
        throw new Error("Invalid Builder preset: " + code);
      const matches = groups.filter(group => Object.hasOwn(group.presets, code) &&
        (preset.selected === undefined || (Array.isArray(preset.selected) &&
          preset.selected.some(selector => resolveSelector(selector) === group.name))));
      if (matches.length > 1) throw new Error("Ambiguous Builder preset owner: " + code);
      const group = matches[0];
      const template = group && structuredClone(group.presets[code]);
      const storefront = preset.storefront ?? template?.storefront;
      const effective = { composition: code, ...template, ...structuredClone(defaults.get(storefront)), ...preset };
      if (standard) {
        templatePaths.set(effective.composition, group.moduleRoot + "/package.json#nodics.applicationBuilder.presets." + code);
        metadata.compositions.push({
          code: effective.composition,
          frontend: effective.storefront,
          domains: effective.domains.map(domain => domain.toLowerCase()),
          rendererKeys: [...effective.renderers],
          dataPacks: [],
        });
      }
      const composition = metadata.compositions.find(item =>
        item.code === effective.composition && item.frontend === effective.storefront);
      metadata.presets[code] = { packs: composition?.dataPacks || [], ...effective };
      if (!group) continue;
      owners.set(code, group);
      if (composition && composition.domains === undefined)
        composition.domains = template.domains.map(domain => domain.toLowerCase());
      if (declaration?.defaultPreset === undefined && group.defaultPreset === code) {
        if (metadata.defaultPreset) throw new Error("Ambiguous Builder default preset");
        metadata.defaultPreset = code;
      }
    }
    return { metadata, owners, standard, templatePaths };
  },

  /** Validates the resolved frontend identities and composition keys before catalogue discovery. */
  readBuilderMetadata: function (customerRoot, groups = [], resolveSelector) {
    const file = path.join(customerRoot, "package.json");
    const declaration = JSON.parse(fs.readFileSync(file, "utf8")).nodics?.applicationBuilder;
    const { metadata, standard, templatePaths } = this.resolveBuilderPresets(declaration, groups, resolveSelector);
    if (!Array.isArray(metadata.frontends) || (standard && !Object.keys(metadata.presets).length))
      throw new Error("Builder requires frontend declarations and available owner templates");
    if (metadata.defaultPreset !== undefined && !Object.hasOwn(metadata.presets, metadata.defaultPreset))
      throw new Error("Unavailable Builder default preset: " + metadata.defaultPreset);
    const frontends = new Set();
    metadata.frontends.forEach((frontend) => {
      if (
        !/^[A-Za-z][A-Za-z0-9._-]{1,127}$/.test(frontend.code) ||
        frontends.has(frontend.code.toLowerCase())
      ) {
        throw new Error("Invalid or ambiguous frontend code: " + frontend.code);
      }
      frontends.add(frontend.code.toLowerCase());
    });
    const codes = new Set();
    metadata.compositions.forEach((composition) => {
      const key = composition.frontend + ":" + composition.code;
      if (
        !frontends.has(String(composition.frontend).toLowerCase()) ||
        !composition.code ||
        codes.has(key) ||
        !Array.isArray(composition.domains) ||
        !Array.isArray(composition.rendererKeys)
      ) {
        throw new Error(
          "Invalid or duplicate declared frontend composition: " + key,
        );
      }
      codes.add(key);
    });
    return { ...metadata, templatePaths };
  },

  /** Discovers explicit data packs and projects their canonical dependency names.
   * @param {Object[]} packages Discovered Framework or customer-owned packages.
   * @param {Object} [modules] Canonical index for ordinary package selectors.
   * @param {Object[]|Object} [records] Original source records for functional group ownership.
   * @returns {Object[]} Data pack descriptors with source provenance.
   */
  discoverDataPacks: function (packages, modules = {}, records = modules) {
    return packages
      .filter((item) => item.nodics.applicationBuilder?.dataPack === true)
      .map((item) => {
        const extensions = [].concat(item.nodics.extends || []).map(selector =>
          configUtils.resolveModuleExtension(selector, typeof selector === "string" ? modules : records));
        return {
          code: item.name,
          moduleRoot: item.moduleRoot,
          extends: extensions,
          frameworkGroup: configUtils.referencePackGroup(extensions, modules),
          ...(item.manifestDigest ? { manifestDigest: item.manifestDigest } : {}),
          metadataDigest: item.metadataDigest,
        };
      })
      .sort((left, right) => left.code.localeCompare(right.code));
  },

  /**
   * Returns repository verification commands without executing package scripts.
   * @param {string} repositoryRoot Explicit repository root.
   * @returns {Object<string,string>} Verification-related scripts.
   */
  discoverQualificationCommands: function (repositoryRoot) {
    const packagePath = path.join(repositoryRoot, "package.json");
    if (!fs.existsSync(packagePath)) {
      return {};
    }
    const scripts =
      JSON.parse(fs.readFileSync(packagePath, "utf8")).scripts || {};
    return Object.keys(scripts)
      .filter((name) =>
        /^(?:verify|test|acceptance:|qualification:)/.test(name),
      )
      .sort()
      .reduce((result, name) => {
        result[name] = scripts[name];
        return result;
      }, {});
  },

  /**
   * Creates a deterministic read-only capability catalogue from explicit repository coordinates.
   * @param {Object} input Discovery input.
   * @param {string} input.framework Framework repository root.
   * @param {string} input.frontend Explicit frontend source root.
   * @param {string} input.customer Customer source root with optional Builder selections.
   * @param {string} input.experience Optional experience workspace using apps.json.
   * @returns {Object} Capability catalogue with provenance and digest.
   */
  discover: function (input) {
    const coordinates = this.resolveRepositoryCoordinates(input);
    const roots = coordinates.roots;
    const frameworkPackages = this.collectPackages(
      roots.framework,
      roots.framework,
      [],
    ).sort((left, right) => left.name.localeCompare(right.name));
    const customerPackages = roots.customer
      ? this.collectPackages(
          path.join(roots.customer, "modules"),
          roots.customer,
          [],
        ).sort((left, right) => left.name.localeCompare(right.name))
      : [];
    const records = [...customerPackages, ...frameworkPackages].map(item => ({
      name: item.name, parent: item.parent, metaData: { name: item.name, nodics: item.nodics, requiredModules: item.requiredModules },
    }));
    const modules = Object.fromEntries(records.map(item => [item.name, item]));
    const frameworkDataPacks = this.discoverDataPacks(frameworkPackages, modules, records);
    const customerDataPacks = this.discoverDataPacks(customerPackages, modules, records);
    const packOwners = new Set();
    for (const pack of [...frameworkDataPacks, ...customerDataPacks]) {
      if (packOwners.has(pack.code)) throw new Error("Data pack has multiple source owners: " + pack.code);
      packOwners.add(pack.code);
    }
    const groups = this.builderGroups(frameworkPackages, group => this.readOwnerComposition(group, roots.framework));
    const domainsByGroup = new Map(groups.map(group => [group.name, Object.values(group.presets)
      .flatMap(preset => preset.domains).map(domain => domain.toLowerCase())]));
    const capabilities = frameworkPackages.map((packageObject) => ({
      code: packageObject.name,
      version: packageObject.version,
      kind: packageObject.nodics.kind || "capability",
      displayName: packageObject.nodics.displayName || packageObject.name,
      moduleRoot: packageObject.moduleRoot,
      runtimeModule: packageObject.nodics.runtimeModule === true && packageObject.nodics.loadableByNodicsModuleLoader !== false,
      ...(domainsByGroup.has(packageObject.name) ? { domains: domainsByGroup.get(packageObject.name) } : {}),
      extends: [].concat(packageObject.nodics.extends || [])
        .map(selector => configUtils.resolveModuleExtension(selector, typeof selector === "string" ? modules : records)).sort(),
      owns: [].concat(packageObject.nodics.owns || []).sort(),
      metadataDigest: packageObject.metadataDigest,
    }));
    const metadata = this.readBuilderMetadata(roots.customer, groups,
      selector => configUtils.resolveConfigurationModuleName(selector, modules));
    const catalogue = {
      contractVersion: 1,
      readOnly: true,
      repositories: Object.keys(roots)
        .filter((code) => roots[code])
        .sort()
        .map((code) => ({ code: code, root: roots[code] })),
      sourcePackages: ["framework", "frontend", "customer"].map((code) => {
        const info = JSON.parse(
          fs.readFileSync(path.join(roots[code], "package.json"), "utf8"),
        );
        return {
          code: code,
          name: info.name,
          version: info.version || null,
          metadataDigest: this.digest(info),
        };
      }),
      frontendApps: metadata.frontends,
      presets: metadata.presets,
      defaultPreset: metadata.defaultPreset || null,
      capabilities: capabilities,
      frontendCompositions: metadata.compositions.map((item) =>
        Object.assign({}, item, {
          path: metadata.templatePaths.get(item.code) || "package.json#nodics.applicationBuilder.compositions",
          sourceDigest: this.digest(item),
          evidence: metadata.templatePaths.has(item.code) ? "DECLARED_FRAMEWORK_COMPOSITION" : "DECLARED_CUSTOMER_COMPOSITION",
        }),
      ),
      customerDataPacks,
      frameworkDataPacks,
      qualificationCommands: {
        framework: this.discoverQualificationCommands(roots.framework),
        frontend: this.discoverQualificationCommands(roots.frontend),
        customer: this.discoverQualificationCommands(roots.customer),
      },
    };
    const portableCatalogue = Object.assign({}, catalogue, {
      repositories: catalogue.repositories.map((repository) => ({
        code: repository.code,
      })),
    });
    catalogue.catalogueDigest = this.digest(portableCatalogue);
    return catalogue;
  },
};
