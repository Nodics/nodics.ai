# nRouter Agent Contract

Selected live tenant preparation follows secured route authentication and access
checks, before cache/controller dispatch. Delegate to nService's existing owner;
failure stops the pipeline. Public headers cannot select namespace preparation.
Keep `test/liveTenantPipelineContract.test.js` aligned with pipeline ordering.

Sensitive HTTP routes must follow the [request capture contract](llm/contracts/request-capture-privacy-contract.md).
Bind trusted `requestPrivacy: { sensitive: true }` before parsers; preserve exact
private admission on derived inputs, cache exclusion and generic failures.
Do not equate a deployment flag or APM send filter with pre-capture proof.

This file gives AI coding agents mandatory guidance for this Nodics module or package boundary.

## Inheritance

- Follow the repository AGENTS contract: `../../../AGENTS.md`. The nodics.foundation guidance is in `../../AGENTS.md`.
- Follow global AI/development guidance: `../nSetup/llm/ai-enablement-index.md`.
- If a deeper child module has its own `AGENTS.md`, follow that file for changes inside the child module.

## Module Work Rules

- Treat this directory as a layered Nodics module boundary when it contains `package.json`.
- Keep capabilities stable and make implementations replaceable through the module hierarchy.
- Do not hardcode project, environment, server, node, tenant, or customer behavior into reusable framework code.
- Put configurable behavior in layered configuration, schemas, routers, services, pipelines, data, and runtime governance.
- Update the concise `README.md`, canonical documentation content, `llm/contracts`, `llm/examples`, generated context, and tests whenever behavior or extension contracts change.
- Use `llm/contracts` for exact module-local AI/developer rules, `llm/examples` for approved patterns, and `llm/generated` for source-derived facts. Do not add a module-local llm README file; this `AGENTS.md` is the AI navigation and behavior entrypoint for the module.
- Generated files must be recreated from source definitions; do not hand-maintain generated artifacts as source of truth.
- Route permissions that projects may customize should use `permissionConfig`
  paths into layered properties instead of hardcoded permission literals.
- Preserve `apiExposure` alongside permission and token metadata in generated
  OpenAPI `x-nodics` operations. Different exposure declarations cannot be
  collapsed as equivalent duplicate routes. A documented route is not proof of
  runtime exposure, principal authorization, or schema mutation authority.
- Module route keys must be resource/capability paths relative to the generated
  `/<contextRoot>/<modulePrefix>/<apiVersion>` base URL. Do not encode human
  audience, client shell, or access channel prefixes such as `/customer`,
  `/employee`, `/operator`, or `/backoffice` in `route.key`; enforce those
  concerns through `secured`, `authTokenTypes`, `accessGroups`, `permission`,
  `permissionConfig`, `apiExposure`, and ownership checks.
- Preserve route registration precedence: explicit module-owned capability
  routes bind before schema-generated routes, and shared parameterized routes
  bind last as fallbacks. Do not repair a collision by renaming the owned API or
  copying a generic route into the customer layer.

- Reuse `selectDefaultRouterGroups` for runtime and OpenAPI projection. Preserve
  keyed disablement, invalid-group rejection and the `schemaGoverned` contract;
  schema selection must not enable an internal module's HTTP listener.

Owner schema tests reuse `test/helpers/schemaExposure.cjs` for the common
route-projection and fail-closed override matrix. Pass owner schemas and explicit
exposure expectations; do not copy the router harness into each domain suite.
The helper must be inert on import and restore globals/prototype helpers after
success and failure. It does not prove live authorization or persistence.

Register listener cleanup before opening ports. Await all bind results; a
sibling failure closes listeners that succeeded. Missing HTTP configuration
rejects startup through the normal lifecycle. Open HTTPS only when its port is
explicitly configured. Preserve the original bind error after cleanup.

Runtime-bound JWTs authorize only declared modules and their explicit route
permissions. Keep runtime base-route eligibility separate from group permission
expansion; preserve restricted-group and accepted-token-type boundaries.

Route authorization consumes authenticated permission claims and persisted hydrated
group ancestry only. Neither migration `groupTargets` nor router `groupPermissions`
may supplement principal authority. Configuration owns route requirements, not
role grants. Preserve explicit trusted system permissions and token boundaries;
an `isSystem` marker alone is not a grant.

The reserved human Platform full-access check excludes the service group from
nAuth's `identityGovernance.principalPolicy.serviceGroup`. Missing or invalid
principal policy fails closed; never hardcode a second service-group identity.

OpenAPI generation resolves the selected project environment and server through the
existing runtime metadata owner. It loads schema/router metadata without invoking
application service initialization hooks: static generation must not start runtime
resources or require operational API-key proof. Runtime startup retains all of its
credential checks. Persisted-schema reads remain an explicit generation option.

Route-category defaults belong to this capability; deployments supply only intentional overrides.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](llm/contracts/README.md#capability-owned-exposure-defaults).

OpenAPI options retain the canonical environment/server returned by nTooling runtime metadata resolution, including short aliases. Resolve before populating runtime E/S arguments; never pass an unresolved alias into nConfig. Invalid selected servers must fail rather than fall back to a different graph.

Outbound module URLs use the discovered package `prefix` and selected endpoint metadata. Secure URLs use the configured HTTPS host and port. Advertise a secure endpoint once its listener is bound. See [backend HTTPS listeners](llm/contracts/routing-governance-contracts.md#backend-https-listeners).

CORS header baselines remain framework-owned. Deployments use `allowedHeaderOverrides` and `exposedHeaderOverrides` boolean maps for additions/removals; header changes do not enable CORS or authorize origins. See the [HTTP boundary contract](llm/contracts/README.md#http-boundary-defaults).

Construct browser origins from explicit CORS security endpoints through nRouter's
`originDefaults`, `originEndpoints` and `originEndpointOverrides`; inherit HTTP
and localhost defaults and select sources through existing nConfig layering.
Keep frontend identity restrictions stable across address changes. See the
[origin construction contract](llm/contracts/README.md#configured-browser-origin-construction)
and [configuration examples](llm/examples/README.md#configure-browser-origins).

nRouter supplies the shared CORS policy. Application and accelerator packages
own their browser endpoints and the evidence that qualifies their receivers.
Resolve admissions from nConfig's declared application selection and local API
ownership, including publication. Axis uses the same routable module metadata
as BackOffice registration. Read endpoint values from the owner’s
`originEndpointDefaults`. Storefronts with one frontend package can declare
browser and optional Telegram endpoint roles under `storefrontCors.frontend`.
Use the same role declarations for launch and deep links while keeping receiver
admission independent. Use the receiving runtime's existing explicit endpoint or boolean override
for a deliberate exception. Denials follow the effective address.

For explicitly declared remote identities absent from the raw graph, static URL
prefixes use nConfig's existing installed-source descriptor. Do not activate the
owner, merge its configuration, introduce a registry, or guess a prefix after
lookup failure. Preserve endpoint/credential admission and cover absent/duplicate
source plus unchanged runtime state in declaredRemoteModulePrefix.test.js.
