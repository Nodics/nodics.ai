# nConfig Agent Contract

Isolated deployment projection flushes its one private result and terminates
the child despite module-level handles. Library projection must not terminate its
caller. Child-process failures may carry resolved secrets in private stdout. Replace them
with bounded coordinate/error-code diagnostics before they reach tooling logs.

Runtime-local operation discovery reads the same selected topology as
functional placement. Keep node and instance identity in the projection and
the effective policy in its own module. Active services do not run from
configuration projections.

Composition selects framework groups, shared modules and project packs only.
Runtime domain codes come from composition entries or the registered group
for `domainPacks`. Never read Builder presets during bootstrap or pack routing.
Implementing owners contribute domain adapters through ordinary properties;
do not restore a Product search-contributor mirror or another domain registry
inside this loader. Activation and contribution ownership remain distinct.

Apply the [sensitive request capture contract](../nRouter/llm/contracts/request-capture-privacy-contract.md)
to logger or request-context changes. Preserve synchronous pre-buffer suppression,
exact-object admission, disabled-capture qualification and bounded redaction.
Ambient suppression, serialized flags and an APM send filter are not entry proof.
The owner binding reads `NODICS_PRIVATE_CAPTURE_QUALIFIED` with a false fallback.
The operator supplies the explicit value through the deployment’s launch input.

Offline maintenance reuses `DefaultFrameworkInitializerService.loadMaintenanceServices`
after effective configuration discovery. It loads utilities/classes/services in
module order without lifecycle hooks, deployment scripts, generated runtime
startup or provider initialization. Only the maintenance owner may then connect
explicitly scoped providers; loading services does not grant mutation authority.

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
- Resolve runtime hierarchy from `package.json.nodics.kind`, parent relationships, configured active modules, required modules, runtime flags, and module index order. Never infer behavior from names ending in `Env`, `Server`, `Node`, or from a project prefix.
- Derive server and node parentage and canonical topology identity from discovered physical ancestry. Do not duplicate that authority in `package.json`.
- Permit same-name server and node packages only under validated topology parents. Resolve a server inside the selected environment and a node inside the selected server; never select by filesystem scan order.
- Interactive startup may ask for an environment when a short server name is ambiguous. Non-interactive startup must fail with bounded candidates and require `ENV`; it must never wait for input.
- Preserve the selected project, environment (server root), server and optional node as the deployment property layers. Discovery traverses structural containers without loading them as runtime layers. Validate the parent and index order of each selected pair.
- Keep local module activation separate from remote endpoint coordinates: `activeModules` loads modules into the current process, while `servers.*` only describes how to reach local or remote module endpoints.
- Put deployment-wide defaults in environment modules, process composition in server modules, and instance-specific overrides in node modules. Validate the `nodics.kind` and parent relationship instead of relying on names.
- Update the concise `README.md`, canonical documentation content, `llm/contracts`, `llm/examples`, generated context, and tests whenever behavior or extension contracts change.
- Use `llm/contracts` for exact module-local AI/developer rules, `llm/examples` for approved patterns, and `llm/generated` for source-derived facts. Do not add a module-local llm README file; this `AGENTS.md` is the AI navigation and behavior entrypoint for the module.
- Generated files must be recreated from source definitions; do not hand-maintain generated artifacts as source of truth.

Apply [minimal configuration and effective inheritance](llm/contracts/configuration-inheritance-contract.md) before adding or relocating defaults. Validate the active owner and index order, and preserve array merge semantics and explicit operational gates.

Project static activation choices and explicit publication context from the
selected server manifest. Keep inherited groups and required dependencies
in their canonical metadata. Later ordinary overrides win. Use the same
projection for startup, peer reads and offline tooling.

Use ordinary owner namespaces for defaults and ordinary layered deployment
values for intentional overrides. Reject retired `runtimeRoleProfiles` and
`runtimeRole.roles`; do not restore role-derived activation or initialization.

Explicit inactive-owner configuration uses selected-server metadata and the
existing discovery/merge boundary, never arbitrary paths or module activation.
Resolve only the selected ordinary namespace and preserve later collection replacement. Keep
offline projection independent of global runtime state. See
[the selector contract](llm/contracts/configuration-inheritance-contract.md#explicit-inactive-owner-configuration).
Selected inactive-owner defaults follow ordinary framework properties in the
live loader and precede customer contributions. Offline caller-supplied
`inheritedProperties` remain explicit input above those defaults, including nulls
and collection operators. Test both contracts; customer copies do not repair them.

Explicit prerequisite source lookup uses `UTILS.resolveInstalledSourceDescriptor`
only when an exact owner is absent from selected runtime discovery. It reuses
package descriptor and duplicate checks under the current trusted framework and
project roots. Never register the result, activate its modules, load its properties,
or widen `MODULE_ROOTS`. nImport retains manifest, version, checksum, execution
capability and tenant admission. Missing, ambiguous or escaping sources fail
closed; do not fall back to working-directory, network or arbitrary path discovery.

Use the existing module-qualified ordinary-property reader when a selected
content pack supplies an inert recipe. Preserve the installed identity and
canonical-file checks and keep activation and topology reads separate.

Apply [server build and lifecycle ownership](llm/contracts/configuration-inheritance-contract.md#server-build-and-lifecycle-ownership).
Keep generation, loading, cleanup and test discovery on the same selected server;
prove authored override order, independent-server preservation and failure paths.

Await startup completion and preserve the original failure after bounded cleanup.
Register acquired-resource cleanup with the existing runtime lifecycle owner;
see [failure ownership](llm/contracts/configuration-inheritance-contract.md#failed-startup-and-acquired-resources).

Keep dynamic configuration declarative using [property bindings](llm/contracts/configuration-inheritance-contract.md#declarative-property-bindings).
Select owner-defined environment and effective-property binding definitions through nConfig.
Do not move composition algorithms into project configuration helpers. Tests that
assert runtime behavior must resolve contributions through nConfig, including
earlier-layer references and the selected runtime contributions. When a
consumer needs one default from an inactive owner, name that module and exact
path in a `ref` binding. Use the existing installed-source resolver. An
explicit fallback may handle an absent value or an absent optional owner.
Invalid declarations, unsafe sources and ambiguous owners still fail. Reserve
runtime configuration selectors for owner defaults that need to merge under
their original namespace before the deployment layers.

Build and clean lifecycle writers acquire the selected server filesystem lock before any generated-output mutation and release it after hooks and manifest publication. A competing writer or startup rejects a held lock. Interrupted locks require operator verification and removal; never steal by timeout.

Generated build/clean paths must stay beneath the explicitly selected project and
server. Preflight every generated output before creating the build lock or changing
files; reject server/output symlinks, including dangling links. The explicitly
selected project root may be a symlinked checkout, but nested links cannot redirect
server generation or cleanup. Filesystem ownership still protects against hostile
concurrent directory replacement.

Keep method origins on the existing loader's `xNodics` trace. Reports must use
actual generated-before-authored load order, preserve unchanged method origins,
and distinguish contributing server paths from canonical capability ownership.
See the configuration-inheritance contract's effective behavior diagnostics.

Use explicit collection replacement/keyed changes and preserve ordinary-array compatibility, reference timing and tenant isolation. See the configuration-inheritance contract.
Collection operations apply through ordinary contribution layering. Load owner
defaults before intentional runtime overrides; no deferred role fold exists.

Do not repeat the selected environment/server/node in additional capability activation lists. Inherit unchanged defaults and environment connections; preserve explicit policy pins and reference timing. Apply the [customer configuration rule](../nSetup/llm/contracts/customer-config-classification-contract.md#structural-facts-and-repeated-deployment-values) to generators, examples and review.

Use existing layered properties and `runtime`/`ref` projections. Do not read or
regenerate an environment descriptor. Preserve contribution timing and bounded
metadata discovery; see [runtime projections](llm/contracts/configuration-inheritance-contract.md#runtime-and-property-projections).

The existing pre-start `readDeploymentConfiguration` entrypoint accepts optional
`inheritedProperties` from its owning tooling caller. Apply them before authored
project/environment/server/node contributions through the same binding and merge
sequence. This preserves explicit replacement/keyed semantics for framework-owned
tooling defaults; never merge defaults back into already-resolved collections.
This projection does not activate modules or alter runtime startup authority.
Projection fixtures must supply the selected owners' ordinary property contributions
before testing effective configuration. Declared module roots contribute release selectors,
not missing domain installer defaults; never restore those defaults in nConfig.

Reusable isolated composed-graph projection belongs to
`DefaultDeploymentConfigurationProjectionService` here; nTooling's historical
configuration probe delegates to it. Runtime owners must not depend on the
non-runtime tooling package or copy the canonical loader. Treat returned
properties as private deployment input, not public metadata or approval proof.

Retain validated running build identity through the existing Infra service; never
recompute it from later disk edits. See the [inheritance contract](llm/contracts/configuration-inheritance-contract.md) and generated-artifact regression.


Reuse an explicitly selected object through ordinary `ref`/`runtime`
projections and their bounded `overrides` contribution. Preserve source
immutability, normal merge timing and the consumer's distinct module/schema
exceptions. Authority membership is explicit; active modules alone do not enroll
members. Do not copy peer grants, qualification or API exposure with membership.

The ownership service exposes functionalModulePlacements(moduleName) as a detached
view of the assignments already computed from the canonical deployment graph.
Runtime topology and enrollment projections retain their existing fields and
meaning. The assignment view creates no registry, module activation or grant;
consumers must still check actual runtime availability and operation admission.
Missing/invalid derivation exposes no stale assignment. See
[functional placement projection](llm/contracts/README.md#functional-placement-projection).
