# nSystem Agent Contract

Purpose encryption follows [secret protection](llm/contracts/secret-protection.md):
no storage, access authority, credential generation or runtime-configuration key reuse.

This file gives AI coding agents mandatory guidance for this Nodics module or package boundary.

## Inheritance

- Follow the repository AGENTS contract: `../../../AGENTS.md`. The nodics.foundation guidance is in `../../AGENTS.md`.
- Follow global AI/development guidance: `../nSetup/llm/ai-enablement-index.md`.
- If a deeper child module has its own `AGENTS.md`, follow that file for changes inside the child module.

## Module Work Rules

- Module postInit restores tenant-default schema configuration after governed
  properties. Use the generated value service, exact active-tenant/schema/owner
  bindings, and the declared decryption path. Fail readiness on ambiguous records,
  scope mismatch or decryption errors; never log secrets or synthesize credentials.

- Treat this directory as a layered Nodics module boundary when it contains `package.json`.
- Keep capabilities stable and make implementations replaceable through the module hierarchy.
- Do not hardcode project, environment, server, node, tenant, or customer behavior into reusable framework code.
- Put configurable behavior in layered configuration, schemas, routers, services, pipelines, data, and runtime governance.
- Update the concise `README.md`, canonical documentation content, `llm/contracts`, `llm/examples`, generated context, and tests whenever behavior or extension contracts change.
- Use `llm/contracts` for exact module-local AI/developer rules, `llm/examples` for approved patterns, and `llm/generated` for source-derived facts. Do not add a module-local llm README file; this `AGENTS.md` is the AI navigation and behavior entrypoint for the module.
- Generated files must be recreated from source definitions; do not hand-maintain generated artifacts as source of truth.

This capability declares an inert model-service inventory for [governed Local reset](llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Advertise only a bounded policy digest through the authenticated system lease.
Require the exact enrolled target, verified tenant and current model/index
proof at preflight and before reset. See [Local reset](llm/contracts/local-reset.md).

The existing Local reset provider accepts inert capability-owned inventories and
explicit server module selection. Preserve final-scope validation before mutation;
see [Local reset](llm/contracts/local-reset.md#capability-owned-inventories).

nRouter supplies the shared categories `moduleInternal`, `schemaMaintenance`, `serviceRegistry`.
This module also contributes category policy through its own `config/properties.js`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

Secured service-registry API exposure defaults to enabled for runtime registration/contract retrieval. Exposure never bypasses service-token, grant or route permissions. Standalone deployments can explicitly disable the category.

## Runtime ownership

The canonical package declares `nodics.runtime.ownership: "runtimeLocal"`.
Process health/readiness, local configuration activation, event listeners and interceptors describe the selected runtime; they are not a shared business owner.
Registration retains callable endpoints and schema/service claims. The shared
nService ownership key includes the logical server for this explicit scope; no
Foundation-wide exemption or caller-supplied classification is permitted.

Preserve [node configuration evidence](llm/contracts/README.md#node-configuration-evidence). Keep schema acknowledgement read-only in the secured summary.

- [Diagnostic request review](llm/contracts/README.md#diagnostic-request-review). Keep logManagement closed by default and preserve system.log.level.update for both employees.
