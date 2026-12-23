# nConfig

nConfig owns Nodics configuration loading, precedence, runtime registry composition, startup scripts, and environment/server/node configuration boundaries.

## Responsibility

This module determines how framework defaults, project overrides, server properties, environment values, and runtime-governed records become effective application behavior.

## Minimal configuration

Inherit capability defaults and declare only intentional differences. An active
module contributes properties in index order; an inactive module contributes
none. A customer defaults module must precede the environment/server layers it
is intended to customize. Arrays merge by position, so a shorter array does not
necessarily replace an inherited array. See
[the inheritance contract](llm/contracts/configuration-inheritance-contract.md)
and [the smallest override example](llm/examples/minimal-configuration.md).

[Bootstrap composition](llm/contracts/configuration-inheritance-contract.md#group-owned-bootstrap-domains)
uses supported domains declared by the group. A change to a Builder template
or a customer plan leaves runtime placement unchanged.

Static server activation choices and publication context can use the existing
server package metadata. nConfig projects them under ordinary server and node
overrides for both startup and peer reads. Reuse inherited groups and required
dependencies. [Selected topology](llm/contracts/configuration-inheritance-contract.md#selected-server-topology-metadata)

nImport derives startup contributions and selections from owner data and deployed module metadata. An explicit selection can override that derivation. Source discovery grants no installation or approval authority. Retired role profiles are rejected; see the
[owner-default contract](llm/contracts/configuration-inheritance-contract.md#capability-owned-defaults).

Servers may also explicitly select an inactive owner's bounded ordinary
namespace as configuration defaults, without loading its services or widening
runtime grants. See the [deployment selector example](llm/contracts/configuration-inheritance-contract.md#explicit-inactive-owner-configuration).
To use one default at a consuming property, use a `ref` binding with its
module name and property path. Use an explicit lazy fallback when a value or
owner can legitimately be absent. [Property bindings](llm/contracts/configuration-inheritance-contract.md#declarative-property-bindings)

For explicit data prerequisites outside selected runtime roots, nConfig can return
one installed package descriptor without registration or activation. This is source
resolution, not permission to import or execute the owner. See the
[installed-source contract](llm/contracts/configuration-inheritance-contract.md#explicit-installed-source-descriptors).

## Developer Notes

- Runtime encryption inputs are mandatory logger-redaction keys. Use
  `CONFIG.getPublicProperties(tenant)` for authorized outward configuration
  diagnostics; internal getters retain usable values. Common error DTOs reuse
  the same sanitizer. See the [privacy contract](llm/contracts/README.md#runtime-encryption-input-privacy).
  These safeguards do not qualify installed third-party APM capture.

- Private request logging and exact-object entry proof are owned here; use the
  [capture contract](../nRouter/llm/contracts/request-capture-privacy-contract.md).
  Preserve pre-buffer suppression. nConfig reads the explicit launch attestation
  `NODICS_PRIVATE_CAPTURE_QUALIFIED` with a false fallback.

- Explicit offline maintenance may load effective services through
  `DefaultFrameworkInitializerService.loadMaintenanceServices` after configuration
  discovery, without invoking startup hooks or initializing providers. The
  maintenance owner remains responsible for scope, outage and durable recovery.
- Keep configuration ownership with the module that owns the behavior.
- Use pre-start and post-start scripts for controlled lifecycle extension.
- Preserve redaction for secrets and operational logs.
- Private `customerEligibilityDecision` metadata is appended to both log
  configuration defaults and the logger's mandatory baseline. Later layers may
  add keys but cannot remove this protection or disable the baseline. The
  [eligibility-redaction fixture](test/customerEligibilityRedactionContract.test.js) verifies this baseline against a later layer. Installed capture and transport qualification remains separate.
- Treat runtime-refreshable settings separately from startup-only settings.

## Documentation

Deep documentation lives in:

- `nodics.foundation/modules/nConfig/data/docs-v001/records/documentation/configDocumentationRelease003ComponentData.js`

## Verification

Run configuration and runtime-governance tests when behavior changes, then run:

```bash
npm --prefix nodics.docs test
npm run quality:docs
```

Generated output belongs to the selected server and loads before authored
module overrides. Pre/post scripts await completion and propagate failure. See
[server lifecycle ownership](llm/contracts/configuration-inheritance-contract.md#server-build-and-lifecycle-ownership).

Await startup completion and preserve the original failure after bounded cleanup.
Register acquired-resource cleanup with the existing runtime lifecycle owner;
see [failure ownership](llm/contracts/configuration-inheritance-contract.md#failed-startup-and-acquired-resources).

Explicit declarative property bindings resolve environment values, selected runtime
coordinates, shared property references and environment-owned composition inside
the existing nConfig load sequence. Coordinate bindings can append a literal
suffix to an existing deployment code. See [the binding contract](llm/contracts/configuration-inheritance-contract.md#declarative-property-bindings)
for operators, examples, rejection rules and customization.

Selected-server build and clean use a cross-process filesystem lock covering generators, hooks and completion metadata. Other servers remain independent. Startup rejects a locked or incomplete build; interrupted locks require explicit recovery after verifying the original process has stopped.

Generated build/clean paths must stay beneath the explicitly selected project and
server. Preflight every generated output before creating the build lock or changing
files; reject server/output symlinks, including dangling links. The explicitly
selected project root may be a symlinked checkout, but nested links cannot redirect
server generation or cleanup. Filesystem ownership still protects against hostile
concurrent directory replacement.

Effective artifacts carry ordered `xNodics.overrideTrace` and top-level
`memberOrigins`. These explain which layer supplied an inherited or replaced
method without exposing its source text. nDynamo governance reports consume the
same loader metadata. See the [diagnostics contract](llm/contracts/configuration-inheritance-contract.md#effective-behavior-diagnostics).

Use explicit collection replacement/keyed changes and preserve ordinary-array compatibility, reference timing and tenant isolation. See the configuration-inheritance contract.
Owner defaults load before deployment overrides. Explicit collection operations
apply through the ordinary binding flow; there is no deferred role projection.

Use existing layered properties and `runtime`/`ref` projections. Do not read or
regenerate an environment descriptor. Preserve contribution timing and bounded
metadata discovery; see [runtime projections](llm/contracts/configuration-inheritance-contract.md#runtime-and-property-projections).

The existing pre-start `readDeploymentConfiguration` entrypoint accepts optional
`inheritedProperties` from its owning tooling caller. Apply them before authored
project/environment/server/node contributions through the same binding and merge
sequence. This preserves explicit replacement/keyed semantics for framework-owned
tooling defaults; never merge defaults back into already-resolved collections.
This projection does not activate modules or alter runtime startup authority.

Activation and ordinary property bindings accept unique short package names.
For example, `rulesEngine` selects `nodics.rulesEngine` while `waste` selects
the separately registered Waste accelerator. To inherit the Waste functional
group, use `{ "functionalModule": "waste" }` in `nodics.extends`. The loader
keeps canonical names in the runtime graph. See [authored module selectors](llm/contracts/configuration-inheritance-contract.md#authored-module-selectors).

Missing active dependencies are resolved through canonical installed-source discovery
and admitted transactionally to the existing raw registry. Parent group metadata
does not implicitly activate its members. Inactive import source lookup stays
read-only; see the installed active dependency discovery contract.

The configuration guide in the development dataset covers runtime adoption and preserves source integrity, navigation metadata and stable routes. The owner’s historical fixtures retain earlier reviewed records. The current selection is `documentation@0.0.0` in the [module manifest](data/manifest.json).

The canonical offline deployment projection binds explicit environment/server
coordinates over ambient selector variables and clears inherited node selection.
Its direct `resolve` API is asynchronous; await its completed owner graph before
using global configuration or schema metadata. The isolated `read` adapter
remains synchronous. See the configuration inheritance contract and
`test/deploymentProjectionCoordinates.test.js`. No projection starts providers
or grants runtime or data mutation authority.


Existing bootstrap property projections accept unique declared deployment aliases and expose
canonical topology identity from the same metadata authority. This replaces
customer helper properties that merely duplicate target server/role facts.
Missing/ambiguous aliases and conflicting identity coordinates fail closed;
projection never supplies instance authority or starts a peer. See
[projection rules](llm/contracts/configuration-inheritance-contract.md#runtime-and-property-projections)
and `test/runtimePropertyProjectionContract.test.js`.


Early composition discovery loads Framework/module definitions below explicit
project, environment, server and node selections. A discovered default must not
overwrite the selected server's value or force a customer to copy definitions.
The existing binding owner and normal merge semantics remain the only authority;
`bootstrapCompositionDefaultOwnership` tests real file roots and discovered
module defaults, including a later node override.
Domain compositions can derive a unique project reference pack from its
declared Framework group. The same binding resolves during early activation
and when the effective properties are read by other owners.

Retain validated running build identity through the existing Infra service; never
recompute it from later disk edits. See the [inheritance contract](llm/contracts/configuration-inheritance-contract.md) and generated-artifact regression.

Runtime identity references project the selected environment/server/node property layers over server metadata. A node may supply its instance identifier and bounded remote selections; canonical project/environment/server/node coordinates still reject contradictions.


Object `ref` and `runtime` projections accept an explicit `overrides`
contribution using the normal merge. Share selected endpoint or authority facts
and declare only the consumer's intentional differences. Keep signed scope,
qualification and exposure separate; see the
[projection contract](llm/contracts/configuration-inheritance-contract.md#runtime-and-property-projections)
and [shared membership example](llm/examples/minimal-configuration.md).

The ownership service exposes functionalModulePlacements(moduleName) as a detached
view of the assignments already computed from the canonical deployment graph.
Runtime topology and enrollment projections retain their existing fields and
meaning. The assignment view creates no registry, module activation or grant;
consumers must still check actual runtime availability and operation admission.
Missing/invalid derivation exposes no stale assignment. See
[functional placement projection](llm/contracts/README.md#functional-placement-projection).

## Runtime storage

The server defaults to `runtimeData/`. Override `servers.default.storage.root`
only to relocate all relative directories. See [module defaults and path rules](llm/contracts/configuration-inheritance-contract.md#runtime-storage)
and [examples](llm/examples/README.md#runtime-directory-overrides).

## Application file logs

Enabled file logging uses [the server’s logs directory](llm/contracts/configuration-inheritance-contract.md#application-file-logs) after configuration resolves.
