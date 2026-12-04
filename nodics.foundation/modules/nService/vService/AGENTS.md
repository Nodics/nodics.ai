# vService Agent Contract

This file gives AI coding agents mandatory guidance for this Nodics module or package boundary.

## Inheritance

- Follow the repository AGENTS contract: `../../../../AGENTS.md`. The nodics.foundation guidance is in `../../../AGENTS.md`.
- Follow global AI/development guidance: `../../nSetup/llm/ai-enablement-index.md`.
- If a deeper child module has its own `AGENTS.md`, follow that file for changes inside the child module.

## Module Work Rules

- Save/update response adapters delegate to inherited `persistModel` and
  `persistUpdates`. Customize `resolveSaveMethod`/`resolveUpdateMethod` to select
  provider methods, never duplicate base private-write admission. Read selection
  invokes inherited `assertReadSafety` before version-mode selection. Private
  journals remain unversioned, insert-only on creation and exact-CAS on update
  even when vService is active. Run database insert-only/durable tests and the
  startup-composed mutation tests; unsupported private capabilities fail closed.

- Nonversioned managed save/update schemas must delegate to the effective
  `DefaultModelConcurrencyService`, including internal generated-service calls.
  Do not bypass it through `saveItems`/`updateItems` or calculate revisions in
  domain services. Preserve versioned persistence and unchanged-save effects.
  Qualify the merged base-plus-variant pipeline nodes, not the base alone.

- Schema-owned `versionedReadMode: 'CURRENT'` selects the provider's current
  authoring view through `resolveReadMethod`; preserve the base secured get
  pipeline, validation before cache lookup, and response envelope. Missing
  capability rejects. Explicit scalar versionId queries retain exact reads.
  Never infer Online activation from the highest stored version.

- Treat this directory as a layered Nodics module boundary when it contains `package.json`.
- Keep capabilities stable and make implementations replaceable through the module hierarchy.
- Do not hardcode project, environment, server, node, tenant, or customer behavior into reusable framework code.
- Put configurable behavior in layered configuration, schemas, routers, services, pipelines, data, and runtime governance.
- Update the concise `README.md`, canonical documentation content, `llm/contracts`, `llm/examples`, generated context, and tests whenever behavior or extension contracts change.
- Use `llm/contracts` for exact module-local AI/developer rules, `llm/examples` for approved patterns, and `llm/generated` for source-derived facts. Do not add a module-local llm README file; this `AGENTS.md` is the AI navigation and behavior entrypoint for the module.
- Generated files must be recreated from source definitions; do not hand-maintain generated artifacts as source of truth.
