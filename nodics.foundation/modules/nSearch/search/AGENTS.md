# search Agent Contract

This file gives AI coding agents mandatory guidance for this Nodics module or package boundary.

## Inheritance

- Follow the repository AGENTS contract: `../../../../AGENTS.md`. The nodics.foundation guidance is in `../../../AGENTS.md`.
- Follow global AI/development guidance: `../../nSetup/llm/ai-enablement-index.md`.
- If a deeper child module has its own `AGENTS.md`, follow that file for changes inside the child module.

## Module Work Rules

- Treat this directory as a layered Nodics module boundary when it contains `package.json`.
- Keep capabilities stable and make implementations replaceable through the module hierarchy.
- Do not hardcode project, environment, server, node, tenant, or customer behavior into reusable framework code.
- Put configurable behavior in layered configuration, schemas, routers, services, pipelines, data, and runtime governance.
- Update the concise `README.md`, canonical documentation content, `llm/contracts`, `llm/examples`, generated context, and tests whenever behavior or extension contracts change.
- Use `llm/contracts` for exact module-local AI/developer rules, `llm/examples` for approved patterns, and `llm/generated` for source-derived facts. Do not add a module-local llm README file; this `AGENTS.md` is the AI navigation and behavior entrypoint for the module.
- Generated files must be recreated from source definitions; do not hand-maintain generated artifacts as source of truth.

This capability declares an inert model-service inventory for [governed Local reset](../../nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Database fallback defaults to false. A caller/deployment may intentionally select fallback through the existing search options. Search activation and provider selection remain explicit.

Readiness must resolve module/provider settings through the existing Search
configuration owner. Do not reconstruct role presets in Search consumers or
BackOffice. Cover effective overrides with `test/searchEffectivePolicyContract.test.js`;
readiness counts are not functional ownership evidence.

Offline native Local maintenance resolves authored schema/index bindings through
`DefaultSearchConfigurationService.readLocalResetBindings`, never engine startup
or persisted-index expansion. This selects configuration, not exclusivity proof.
nTooling retains exact-scope/outage admission; engine owners retain UUID/absence
and deletion. Default-tenant, environment-prefixed names and process-local caches
are the admitted boundary. Shared names, retirement and registered-tenant physical
reset remain unqualified.

A declared `indexDef.retirement` is a historical binding, not startup provisioning
authority. Register its model for original inspection without creating an index,
updating mappings or replacing an active schema's search pointer, even when the
retirement declaration is malformed. The retirement owner validates eligibility;
startup must never recreate erased data targets. Run
`test/retirementBindingStartup.test.js` and logical/physical binding regressions.

## Runtime ownership

The canonical package declares `nodics.runtime.ownership: "runtimeLocal"`.
Search engine execution, local index/indexer configuration and indexer logs support the selected runtime schemas. Discovery business configuration/projection modules remain functional owners.
Registration retains callable endpoints and schema/service claims. The shared
nService ownership key includes the logical server for this explicit scope; no
Foundation-wide exemption or caller-supplied classification is permitted.


Readiness is configuration and connection evidence only. It never establishes index or projection freshness from an active client, promises database fallback from the fallback flag, or enables a repair command merely by naming it. Generic search repair entries remain unavailable until an owning command exists; use the application owner refresh/rebuild contract. Missing provider activity evidence is not healthy. Source and query visibility must be verified against the selected published revision.
