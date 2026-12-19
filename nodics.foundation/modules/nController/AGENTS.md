# nController Agent Contract

This file gives AI coding agents mandatory guidance for this Nodics module or package boundary.

## Inheritance

- Follow the repository AGENTS contract: `../../../AGENTS.md`. The nodics.foundation guidance is in `../../AGENTS.md`.
- Follow global AI/development guidance: `../nSetup/llm/ai-enablement-index.md`.
- If a deeper child module has its own `AGENTS.md`, follow that file for changes inside the child module.

## Module Work Rules

- Generated request bodies map through declared transport fields only. Never
  merge body-supplied auth, tenant, enterprise, module/schema, headers, trace or
  transaction context into the secured request. Resolve active aliases through
  the existing schema utility owner and apply explicit operation restrictions.
- Use shared nDatabase model normalization for generated HTTP create/update;
  preserve original counter input and validated idempotency headers. Internal
  service/import behavior stays in its existing owner. Keep promise and callback
  completion/rejection equivalent and fail closed on missing shared services.

- Generated mutation controllers must check shared schema authoring authority
  before merging body values, using the compiled schema identity and route module.
  Preserve rejection for Online publishable sources and read-only projections;
  no body flag or callback variant may bypass the guard.

- Treat this directory as a layered Nodics module boundary when it contains `package.json`.
- Keep capabilities stable and make implementations replaceable through the module hierarchy.
- Do not hardcode project, environment, server, node, tenant, or customer behavior into reusable framework code.
- Put configurable behavior in layered configuration, schemas, routers, services, pipelines, data, and runtime governance.
- Update the concise `README.md`, canonical documentation content, `llm/contracts`, `llm/examples`, generated context, and tests whenever behavior or extension contracts change.
- Use `llm/contracts` for exact module-local AI/developer rules, `llm/examples` for approved patterns, and `llm/generated` for source-derived facts. Do not add a module-local llm README file; this `AGENTS.md` is the AI navigation and behavior entrypoint for the module.
- Generated files must be recreated from source definitions; do not hand-maintain generated artifacts as source of truth.

Generated update normalization must receive the trusted update operation and preserve stored tenant/enterprise placement; only creation injects those defaults. Body input cannot choose the operation.

- [Diagnostic approval transport](llm/contracts/README.md#diagnostic-approval-transport). Pass the optional approvalReference to nService without accepting actor or approval authority from the body.
