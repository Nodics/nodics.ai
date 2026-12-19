# Customer Configuration Classification Contract

## Principle: inherit defaults; declare intentional differences

Apply ownership to lifecycle hooks, data helpers and documentation as well as
property leaves. Reusable startup dispatch belongs to the capability lifecycle;
customer hooks must not be required to run a standard optional capability.
Activation, qualified sources, exact destinations and failure policy remain
independent configuration/governance selections. A default profile or protocol
role mapping does not authorize or activate a feature.

Generic composition metadata selects modules and project packs. Domain owners
register their own adapters/enrichment through the normal configuration merge;
do not add a domain-specific mirror catalogue to nConfig or a customer project.
Pure builders for optional fictional sample records may remain with those packs,
but must not implement service behavior, make calls or supply framework access
definitions. Preserve sealed historical bytes and follow the
[unreleased owner baseline](data-manifest-contract.md#unreleased-owner-baseline)
for current source. A pinned release changes only through coordinated owner
approval and verification. Source review does not establish runtime qualification.

A customer must not maintain a copy of Nodics configuration to use Nodics.
Every configurable property has one authoritative framework-module owner for
its definition, validation and full default. Environment, server and node
`config/properties.js` files are value-override layers only: they may override
framework-defined properties but may not define properties, supply defaults,
or repeat inherited values. Runtime topology and composition remain with their
existing authorities. Use the existing server package metadata for a static
runtime role and literal module selections. Keep binding-driven composition
with its existing selector. Compare the complete active graph and signed
authority before changing how either is supplied.

This rule covers the entire authored dependency chain. Replacing a large
`properties.js` with an import of an equally large environment helper does not
satisfy it. Do not optimize line count by hiding values, adding a parallel
loader, or weakening validation. A small file is an outcome of correct ownership.

Every configurable property's reusable definition, validation and complete
default belong to its implementing framework capability. A customer project may
override a property only when it intentionally changes the inherited value;
application identity, business selections and composition belong to their
established data and metadata authorities. Derive structural facts from
existing module metadata and validated file/manifest contracts instead of
making each partner repeat them. Preserve explicit activation, authorization
and publication choices; folder presence never grants execution authority.

### Declarative customer overrides

Customer `config/properties.js` files declare overrides directly in a
mergeable `module.exports` object. Use literal values for intentional
differences and nConfig's declarative bindings for supported references.
File-local constants, variables and imported helpers for assembling the
export are prohibited. Resolve deployment facts through the existing loader or
owner and read business selections and approvals from their governed records.
The configuration-source audit applies this rule to project, environment, server,
node and customer module properties.

## Deployment and database configuration

Apply [deployment independence](nodics-principles.md#deployment-independence-of-functional-owners).
A supported module relocation or consolidation is a customer topology/configuration
change, requiring zero framework source edits. Infer required module dependencies
from selected entry modules and canonical metadata; do not ask customers to mirror
the selection in redundant role/profile inventories. This inference supplies
composition, not business activation, permissions or publication consent.
Select one logical owning runtime per `(module, publication context)` pair.
Staged, Online and Operational each permit only one owner for a given module;
a module may separately run in Staged and Online. Different runtime-role labels
must not disguise competing owners within the same publication context. Replicas
share their logical runtime's ownership. Shared infrastructure code loading does
not declare another functional owner.
Runtime-local health/configuration/token/import-history mechanics retain their
runtime scope. Foundation membership alone is no exemption from functional
ownership. Product, Wallet and Discovery state must retain their unique
module/publication owner; local mechanics may not become competing functional
stores or authorities. Express deployment differences through existing module
and runtime context, without additional role/profile registries.

Database defaults and provider definitions belong to the implementing framework
owners. Resolve each module's effective configuration by deep inheritance, retaining
inherited sibling options when a customer overrides a destination leaf. A module
admitted to local persistence inherits the effective runtime default for its
tenant and overrides only its selected destination fields. Once a distinct
destination is explicitly selected, missing or invalid configuration or connection
failure must fail closed, not redirect to the runtime default, another schema,
another provider or another functional owner. Do not flatten all cohosted modules
onto one database merely because they share a process.

Schemas remain owned by their defining modules. Preserve their selected destinations
across relocation unless a separate destination change is explicitly requested.
Changing configuration does not migrate existing records, alter installed receipts,
reset schemas or authorize imports. Validate effective per-module destinations and
provider selections independently of process count; source configuration alone is
not evidence that existing data has moved.

### Database inheritance example

The Database module defines provider selection and resolves effective
destinations. The MongoDB provider supplies the local URI, master and test
database names, and driver and handler settings.
If a deployment shares a different URI across runtimes, declare that URI in
`envs/<environment>/config/properties.js`. A URI particular to one runtime
belongs in that runtime's server properties.

For a Platform server that only needs a separate database name,
`envs/local/platformServer/config/properties.js` contributes just this leaf.

```js
module.exports = {
  database: {
    default: {
      mongodb: {
        master: {
          databaseName: "partnerLocalPlatform"
        }
      }
    }
  }
};
```

The runtime inherits the URI and connection options from the earlier layers.
Within that runtime, nDatabase resolves `database.default` for the applicable
tenant and deep-merges the exact module override over it. When an intentional
group destination should also apply to its own modules, set
`inheritToMembers: true` on the group database entry. Use a unique short group
selector such as `database.loyalty`, derived from the last segment of the
discovered group name. If an exact package already uses the short name, use the
full group name. nDatabase derives admitted members from physical package
parentage and declared dependencies, then applies the group fragment before
individual module overrides. Group selectors preserve canonical module identities
and tenant bindings. If one hosted module needs a separate database on the same
endpoint, set only `database.<module>.mongodb.master.databaseName` in that
server's properties. Modules with no selected override inherit the runtime default.

## Selecting a module in a customer override

Use the same metadata-based selector for module activation, ordinary configuration
bindings and package dependencies. An unambiguous final package-name segment is
sufficient. Resolve it inside the implementing reader before applying the normal
layering or ownership checks. A customer project needs no prefix setting or alias
map. If inheritance targets a functional owner, use the existing registration
through `nodics.extends`, for example `[{ "functionalModule": "wcms" }]`.
Use an ordinary string for a package dependency. Author explicit authority
enrollment with the owning family's code, for example
`authorityContextOwner: { "family": "wcms" }`. Keep a qualified functional
identity when two functional owners share a short name. Keep physical paths,
persisted records and signed scope identifiers exact.
See the [authored module selector contract](../../../nConfig/llm/contracts/configuration-inheritance-contract.md#authored-module-selectors).

## Adapter defaults and runtime overrides

The provider-neutral capability owns shared policy, the adapter interface and
the contract for selecting providers. The implementing adapter owns its
reusable defaults in its own `config/properties.js` and defines how they are
validated. Keep its standard handler wiring, capabilities and provider-specific
connection, driver or model options in that module.

Choose the adapter module through the existing runtime composition. In
runtime properties, set only the enablement, adapter selection and individual
settings that intentionally differ from the inherited values. An endpoint or
credential reference supplies a deployment input. Enablement, consumer
assignment and provider qualification have their own checks.

### Cache adapter example

The `cache` module owns shared cache policy and channel selection. Keep
Redis-specific handler and connection defaults with `redisCache`. Use the
existing engine path `cache.default.engines.redis` for the inherited settings
and runtime overrides. Redis auth-namespace cleanup limits belong alongside
the engine options under `cache.default.engines.redis.authNamespaceCleanup`.
The maintenance owner reads the resolved auth engine. The cleanup command
checks deployment class separately.

A server with cache enabled and `redisCache` selected can enable Redis on its
inherited endpoint and select it for the schema channel with these two changes.

```js
module.exports = {
  cache: {
    default: {
      engines: { redis: { enabled: true } },
      channels: { schema: { engine: "redis" } }
    }
  }
};
```

If the server only needs to enable Redis, leave the inherited channel mappings
in place. Change a connection field only when the deployment differs. Every
channel keeps its own capability requirements, including the distributed cache
requirement for strict authentication.

### Copilot adapter example

The [Copilot provider](../../../../../nodics.copilot/modules/copilotProviders/modules/copilotProvider/llm/contracts/README.md#selection-by-purpose) resolves the employee adapter
from eligible active modules. Inherit the implementing adapter's loopback
settings, model and bounds. Employee API admission preserves explicit
denial and requires independent permission and budget checks. The following
is an intentional employee API override only.

```js
module.exports = {
  copilot: { api: { enabled: true } }
};
```

Use `copilot.providers.default.adapter` when the employee capability
deliberately chooses an adapter. Use the implementing owner's existing
operation selector for other work, such as Waste Submission's
`metadataSuggestion.adapter`. Override an adapter field only when the
deployment requires a different value. Supply credentials through the
existing governed reference.

### Payment adapter example

Payment Core defines `commerce.payment.providerSelection` and the binding
contract at `commerce.payment.providerBindings`. Each active provider module
contributes its own binding. An isolated Operational Commerce deployment can
select the simulator by overriding only this leaf.

```js
module.exports = {
  commerce: {
    payment: { providerSelection: { CARD: "stripe-sandbox" } }
  }
};
```

Payment Core resolves the selected binding. The adapter checks the runtime's
deployment class and publication context before admitting fresh Card
authorization and supplies the offline mode. The functional path preserves the
`paymentCore` module identity and its schema, data and permission ownership.

Retain the exact provider, mode and scope in the original payment evidence.
Capture, void, refund and recovery resolve that original provider. A new
selection must preserve the operation's original financial identity.
Checkout derives the customer-facing choices from the same admission used
at placement. Add a Store-owned policy only where Store or market choices
genuinely vary after deployment selection and readiness are checked.

### Provider bindings by operation

| Purpose | Use the existing selector |
| --- | --- |
| Cache channel | [Cache example](#cache-adapter-example). Enabling an engine leaves channel assignment separate. |
| Employee assistance | [Copilot example](#copilot-adapter-example). Inherit an unambiguous supported default. |
| Photo analysis | [Waste Submission](../../../../../nodics.waste/modules/wasteSubmission/llm/contracts/README.md#advisory-photo-recognition) checks application consent, the image adapter and its own profile. |
| Environmental assessment | [Waste Impact](../../../../../nodics.waste/modules/wasteImpact/llm/contracts/README.md#environmental-assessment-disclosure) validates the stored purpose and any approved fallback chain. |
| Payment | [Payment example](#payment-adapter-example). Select by payment method for new work. Resume with original evidence. |

Derive a choice only where the existing owner supports it. Reject ambiguous
or unqualified selection before dispatch. A project never needs a duplicate
list of installed adapters.

When capabilities share an adapter, the implementing owner resolves a
provider for each distinct operation. Derive admission from that capability's
existing selection. Resolve eligible providers and profiles before dispatch.
Bind data and tools, limits, credentials, accounting, readiness and fallback
to the operation. Loading or enabling a remote adapter for one operation must
preserve every other operation's selection and allowed input. Shared transport
availability grants no authority to submit data. Keep direct consumer opt-ins
where the existing shared contract still governs their execution.

## Mandatory Default Ownership Gate

Every configurable Nodics property has one implementing framework or
accelerator owner. That owner defines the property, its validation and its
complete reusable default in the module's `config/properties.js` and owner
contracts. Human developers, AI tools, generators and reviewers must apply
this gate to every property namespace in frontend and backend code.

Place the property in the established functional hierarchy for its behavior.
The implementing module still owns the definition, validation and defaults.
A shared namespace does not move those responsibilities to a group package or
change registered module identities, schemas, routes or data-release scopes.

Use the [decision order below](#startup-necessity-and-operational-ownership) before choosing a namespace or adding a value.

### Startup necessity and operational ownership

Apply this order to new and existing inputs in Framework, accelerator and
customer code. Include nested values, bindings, hooks, generated templates
and later overrides. Stop when the owner and supported path are clear.

1. **Find the reader.** Trace the effective value to its use and earliest
   required phase. Check indirect readers, recovery and external contracts.
   Retire dead, shadowed or duplicate inputs through the [retirement checks](#retiring-a-property-and-verifying-reruns).
   Keep test and command inputs with their actual consumers.
2. **Resolve an existing fact.** Reuse active ownership, module metadata,
   the selected deployment endpoint, effective settings or the exact owner
   manifest. Preserve intentional overrides, scope, ordering, explicit denials
   and missing-value behavior. Discovery cannot authorize an operation.
3. **Use owner data.** Manage mutable business facts, approvals and operating
   decisions through existing owner records and APIs after startup. Preserve
   tenant isolation, Enterprise access, revocations and history. Verify adoption
   before removing any working fallback.
4. **Define a necessary input once.** If a listener, storage connection, module
   graph or pre-access boundary needs a choice before its owner data is available,
   the implementing module supplies validation and a safe default. Keep stable
   protocol rules and mandatory security checks in code. A secret stays private.
5. **Extend only a difference.** Use the relevant customer capability, project,
   environment, server or node layer according to the actual consumers. Compare
   the effective result with and without that delta. Inherit equal values.

Configuration placement evidence names the reader, first required phase,
canonical authority, and proven replacement or reason to retain the value.
A matching property name or an owner's default alone cannot establish this
decision. Startup eligibility, operational activation and authorization
keep their separate checks.

Customer-module and project/environment/server/node runtime configuration may
contain only an explicit value that overrides a property already defined by
its framework owner. Such a value must intentionally differ from the inherited
baseline and be placed at the narrowest correct scope. These layers must never
define a property, supply a missing default, or repeat an inherited value. If
an owner definition or baseline is missing, add it to the implementing
framework module. Do not work around the gap in customer configuration, a
helper, generator, or another module.

Choose the contribution scope by its intended consumers. Use an active
customer capability module for an override specific to that capability in the
project. Use the project layer for an intentional project-wide override where
the owner contract permits it. Environment, server and node layers carry the
differences shared by that environment, specific to that runtime or specific
to that instance, respectively. Compare each leaf to the value that the
consumer actually inherits at that layer, including earlier customer
overrides. Keep unchanged sibling fields inherited.

Resolve the consumer's effective value before adding a declaration. Reuse the
owner's default, earlier contributions and values available through existing
bindings, composition, metadata and registries. A new property is justified
only for a distinct input or policy the existing contract cannot express. Its
implementing owner supplies the definition, validation and safe default. Apply
this rule at every layer and to every property namespace.

This property rule does not relocate governed business records, identity and
permission assignments, data-release selections, or runtime topology metadata.
Those remain with their existing authorities and contracts. Use bounded runtime
alias or package projections for explicit target references. Derive target sets
that follow runtime composition through the existing runtime authority. See
[structural facts and repeated deployment values](#structural-facts-and-repeated-deployment-values).
Deployment inputs such as endpoints or credential references populate
framework-defined properties at their established runtime scope.

Every reusable property definition, validation contract and default has an
implementing framework owner. Customer configuration is an override, not a
required copy of framework setup. A customer-only declaration is a defect when
it supplies standard framework mechanics, even if no matching default exists
yet. Do not limit ownership review to equal-value or duplicate-line detection.

For every declaration, record the property path, source location, actual
consumer, implementing owner, inherited baseline, reason for the override and
activation/merge boundary. Classify each leaf of mixed objects separately:

- Standard adapters, version providers, observer services, protocol paths and
  schema/versioning mechanics belong to their implementing modules. nConfig
  merges contributions; it must not become their default catalogue. nPublish
  owns shared orchestration, not a hardcoded inventory of every business domain.
- A property requiring deployment input still has an owner-defined contract
  and a safe unconfigured state, such as null, empty selection or disabled.
  Required inputs must fail clearly at the owner boundary; never invent a
  customer identity or destination to make a default executable.
- The project selects composition, business references and release identities
  through their established metadata/data authorities. Where deployment values
  are represented as properties, the framework owner defines the property and
  baseline; project/environment/server/node layers provide only actual
  overrides. Standard capability behavior belongs to its implementing owner;
  topology derives required dependencies from selected entry modules. Existing
  owner-contributed profiles must not require customers to repeat that inferred
  composition. Explicit business activation retains its existing authority.
- Business records, permission/role assignments, approval definitions and
  demo offers remain governed owner data. Moving a sample setting into a
  framework default does not make its ownership correct.

Registration is not activation or authorization. Correcting a missing category declaration must preserve its prior effective exposure, including explicit unknown-category denial; use the existing nRouter neutral-inheritance contract rather than an enabling customer workaround. Selecting a publishable schema
declares eligibility, not approval, destination authority, source qualification,
asset release or import permission. Standard provider registration may be
framework-owned while capability enablement and owner checks remain explicit.
Retain selected/unselected role isolation and all simulation safeguards. Never
replace an absent adapter with a guessed provider or a workflow bypass.

Publication review must cover domain adapters, version/workflow providers,
transport defaults, setup observers and role-dependent schema policies together.
Retain deployment connections, exact release/root selections and approval
decisions with their existing authorities. Derive repeated manifest metadata
only from the explicitly selected immutable release; never substitute latest
for an approved version or rewrite installed receipts. Same-release assets
remain part of the coordinated operation with CMS and Media owner approvals.

The gate fails when an ordinary customer must name standard implementation
classes, duplicate role mechanics, copy schema definitions, or maintain technical
inventories merely to use a selected framework capability. An advanced provider
replacement is allowed only as an intentional override of an owner-defined
contract. Equal-value copies are not overrides and must not be retained as
safety pins; enforce mandatory security invariants in their framework owner.
An entire object cannot be exempted as a deployment choice.

Apply the gate to source fallbacks, templates, generators, frontend consumers,
tests and documentation as well as properties files. Frontends retain their own
presentation/deployment settings; they do not own backend business authority.
Record uncertain findings separately from confirmed violations. Static scanning
is inventory evidence, not effective-inheritance proof. When testing is explicitly
on hold, author the regression changes but leave validation and refactor closure
pending until the complete batch can be checked.

### Retiring a property and verifying reruns

Record each retirement in the existing action record with the old path, its
actual readers and writers, the canonical source of the effective value, and
any intentional override that remains supported. Update procedures, generators,
repair commands, fixtures and owner guidance that would recreate the old
configuration. Mark historical instructions superseded and keep their evidence
for traceability.

Use the existing project validation, ownership audit and owner lifecycle tests.
Cover the retired input and the supported replacement or override. When a
generator or release is affected, check first and repeated execution on an
isolated fixture. Verify that current releases keep their receipts and that
the workflow preserves approval, tenant and publication boundaries. A replay
or restore must resolve through the current owner and preserve historical
records for audit. When retired properties can be restored through durable
overrides, reject new writes at the existing authoring boundary and keep retired
entries out of the effective projection without rewriting the stored audit.
Apply that restriction to retired paths only. Keep supported owner-defined
overrides available to customer deployments.

Check declarative bindings with both configured and unconfigured inputs before
classifying equal values as duplicates. If the configured input changes the
result, retain the intentional deployment binding. Scope a reusable provider
profile to runtimes that execute its consumer, and verify both selected and
unselected runtimes before removing copied wiring.

## Strict boundary across every framework layer

Apply the [existing layers and project independence principle](nodics-principles.md#existing-layers-and-project-independence).
No framework or accelerator layer may contain project-specific configuration.
This includes executable fallbacks, helpers, templates, generators, service or
router metadata and non-runtime tooling, as well as `config/properties.js`.
An overridable project-specific default still violates the boundary.

Use existing customer and deployment configuration owners for actual store,
site, catalogue, profile, package, endpoint and environment choices. Framework
commands consume project/environment/server/node parameters and authoritative
metadata without embedding a sample project or imposing its application names.
Synthetic test fixtures and clearly labelled documentation examples must remain
isolated from shipped runtime defaults and universal tooling decisions.

Do not invent another configuration layer, wrapper authority or registry to
relocate these values. Reuse the established owner and contribution contracts.
Required operation context must be validated; a placeholder store identity is
not a valid substitute for missing context. Framework-neutral technical and
domain defaults remain with their existing owners.

## Classification

| Class | Owner and placement | Examples |
| --- | --- | --- |
| Reusable capability default | Owning framework capability `config/properties.js` | Cookie names, catalogue limits, provider-independent operational defaults |
| Domain default | Owning reusable accelerator module | Domain vocabulary and reusable domain policy |
| Customer/application policy | Governed customer/business records or established composition metadata; a property value may override only a framework-defined default | Chosen application profiles, customer store identity, project data-package selections |
| Shared project administration policy | Explicitly selected customer administration module | Cross-application installation descriptors consumed by the administrative runtime |
| Environment difference | `envs/<environment>/config/properties.js` | Deployment endpoints, shared CORS policy, secret references, environment logging |
| Server difference | Server package `nodics` metadata for topology and identity; server `config/properties.js` for actual deployment overrides | Selected modules, role/publication and deployment identity in metadata; listening port, isolated database name or an intentional peer endpoint difference in properties |
| Node difference | Selected node `config/properties.js` | Instance port or operational difference; inherit the server's functionality |
| Runtime state | Existing tenant/persisted configuration authority or generated runtime directories | Governed runtime changes, logs, temporary output; never copied into authored defaults |

Customer sample identifiers, credentials, local paths, hostnames and business
policy must not become framework defaults. Equality with an existing framework
value is not proof of correct ownership: correct a misplaced sample default and
preserve the customer's explicit setting during migration.

## Effective inheritance, activation and ordering

nConfig remains the sole runtime configuration-loading authority. It loads its
base configuration, then active module properties in module index order, then
configured external properties. Tenant and persisted runtime configuration use
the existing later mechanisms. The selected topology chain is project,
environment, server, then optional node; concrete indexes must preserve that
order.

Auth, channel, provider and integration settings must use environment-neutral
property names. The environment layer supplies different values; property names
must not encode `LOCAL`, `QA`, `PROD` or another deployment class. `.env` files
are process injection only and are not canonical Nodics project configuration,
sample structure or generated output. Use environment-neutral names for other
reusable properties as well. Name the affected resource or capability, use
deployment metadata for eligibility, and preserve publication and transport
selectors that describe actual roles. Secrets and runtime credentials must be
referenced by logical credential references and resolved by the owning runtime
configuration authority; source properties may declare the schema/reference but
must not carry live credential values.

For each default moved to a module, prove that the owner is active on every
intended server and that its index precedes every intended override. A
configuration module does not get special precedence because its name contains
"defaults" or because it lives under `modules/`. Do not activate unrelated
capabilities to make their defaults available. A shared administration module
must remain scoped to the administrative runtime that selects it.

Configuration presence does not grant authority, install data, activate a
functional module, or enable reset. Those decisions retain their existing
contracts and explicit gates.

Permission vocabulary, assignable business roles, group-permission mappings,
API-key scopes and runtime deployment grants are Profile-governed data, seeded
from the implementing module's pinned data releases. Axis manages subsequent
changes through Profile's authorised owners and invalidation hooks. They are
not properties overrides. Startup validates persisted authority; it must not
restore removed scopes, deleted assignments, passwords or lockouts. Identity
coordinates, transport topology and independent capability enablement remain
configuration, while required route permissions remain enforcement contracts.
Fresh initialization imports pinned prerequisite definitions before dependent
groups and identities. Existing installations require explicit migration;
restart and import retry never substitute for a business access decision.

## Foundation tooling and parameterization

Use Foundation's existing non-runtime nTooling boundary for reusable project
commands, templates and parameterized preparation/validation behavior. Use
nSetup for the corresponding principles and contracts. Pass project root,
environment, server and optional node through the established command context;
resolve canonical identities from their existing metadata owners.

A non-runtime package does not contribute properties to nConfig merely because
Foundation is extended. Tooling configuration is consumed by its explicit
entrypoint; runtime defaults remain with active capabilities. Do not introduce a
new Foundation module, registry or runtime loader when nTooling/nConfig already
own the capability. Customer application choices remain customer-owned even
when generic tooling resolves or validates them.

## Minimal configuration requirements

Apply the [decision order](#startup-necessity-and-operational-ownership)
first. For an actual configuration change, preserve these constraints.

1. Keep deliberate activation, destination choices and credential references
   in the appropriate composition or deployment layer. Profile owns grants.
   Derive target membership from existing composition where the capability
   defines eligibility. Keep Local opt-ins, reset allowlists and model
   inventories scoped to their approved deployments and capabilities.
2. Keep application data descriptors with their existing application or
   contribution owner. Cross-application administrative composition may own a
   shared descriptor only when activating the content/application module would
   otherwise load unrelated runtime capabilities. It must not copy application
   service code, data records or orchestration.
3. Use the standard `config/properties.js` and established contribution
   contracts. Do not introduce a sibling default/configuration registry or
   executable builder solely to shrink an entry file.
4. Ordinary arrays retain positional merge compatibility. An omitted key is
   inherited, not deleted. Use nConfig `replace` for complete object/array
   selections and `keyed` for identity-based changes and explicit removals.
   Verify nested, empty, shortened and reordered collections through the
   actual consumer. Never silently change every array's semantics.
5. Defaults must remain customer-neutral. Do not silently opt users into a
   provider, feature, network destination, data import or destructive operation
   while simplifying configuration.

## Structural facts and repeated deployment values

Resolve each fact from its canonical owner. For targets that follow runtime
composition, derive the set when the operation needs it from the selected
deployment, its eligible runtimes and their effective active modules. Reuse the
existing topology and registration contracts. Apply the capability's own
eligibility and authorization rules and carry the exact target authority into
dispatch.

Apply the same deployment derivation to sender and receiver. Pricing publication
resolves the same unique peer for HTTPS dispatch and inbound caller validation.
The signed tenant, principal, assignment, instance and approved business
scope still come from their authorization owners. Require the appropriate
scope for each operation, including read, write, approval and callback. Before
retiring an authored scope, give the owner data path the same exact dimensions,
independent approval and revocation. Reuse the existing retired-property rule
when a governed owner fully replaces a property.

- Do not add the selected environment, server or node to
  `activeModules.modules`; nConfig activates these from the selected topology.
  Additional capabilities, application modules, providers and functional groups
  remain explicit selections. Folder presence never activates an unrelated peer.
- Inherit an unchanged environment connection in server properties. Keep the
  server's isolated database name or actual connection exception. Module database
  entries may select participation; do not delete them merely because they are
  empty or inherit the default connection.
- Declare each deployment endpoint once in the owning server properties.
  Aliases reference the canonical value through nConfig bindings and retain their
  own `remoteOnly`, advertised endpoint and protocol restrictions. Never infer
  hosts, ports, credentials, authority or publication policy from a module name.
- Keep reusable media delivery paths with the owning CMS/Product/media
  capability. Do not repeat `mediaDeliveryBaseUrl` in runtime server
  properties merely to add the local host and port; browser or acceptance
  consumers can compose a relative delivery route with the selected public WCMS
  endpoint. Actual media storage roots remain deployment facts and may stay with
  the runtime/server/container layer that owns the filesystem path.
- Keep Commerce business policy with the most reusable owner. Generic catalogue
  mechanics, dimensions and strict Product enrichment defaults belong to the
  Commerce framework modules. Application market choices such as default
  currency, jurisdiction, shipping and return methods belong to the owning
  genuine customer application module. For data-only Circa/Agora references,
  sample-market records remain demo data, reusable policy belongs to the domain
  owner, and explicit deployment selections remain in the environment/runtime
  layer. Root customer-project config should carry only true project overrides or composition
  choices. Server package metadata selects Commerce modules. Server properties
  carry isolated database or endpoint differences and genuine authority overrides.
- For an explicitly reviewed deployment value shared by multiple consumers,
  resolve it from its existing authority. Reuse bounded property or runtime
  bindings for deployment inputs and the governed record for business scopes.
  Keep each consumer’s enablement, signed permissions and qualification checks.
  Purchase history uses verified Store evidence. A channel or Order code prefix
  supplies no purchase authority.
- Inherit unchanged capability defaults. Enforce mandatory authentication,
  API exposure, provider qualification and compatibility requirements through
  their existing owner contracts. Verify any explicit deployment binding with
  both configured and unconfigured inputs.
- Generation and review must follow the same rule. Correct the existing
  generator/template when it recreates redundancy; do not add a second loader,
  registry or universal string-based rejection of legitimate explicit policy.

References resolve at their contribution boundary. A later node/tenant override
changes the actual consumer key; editing an earlier binding's source after
resolution does not retroactively refresh aliases. Test both the canonical
server change before resolution and the later consumer override.

### BackOffice reset example

BackOffice derives its expected Local reset roster from nConfig's selected
deployment and each locally callable system owner's effective nSystem policy.
Each participating system registration carries its bounded policy digest under
the authenticated lease. Match the whole expected roster to current leases
and require exact read-only owner preflight before the first mutation. A missing
expected owner blocks the operation even if others are available. [Runtime-local registration](../../../nService/llm/contracts/module-topology-and-transport-contract.md#runtime-local-mechanics-and-functional-owners) · [Local reset inventories](../../../nSystem/llm/contracts/local-reset.md#capability-owned-inventories)

Derive the exact server, publication and applicable node from that evidence.
Dispatch through the pinned live owner endpoint. Treat replicas as one scope
only when their independently checked inventory and storage identity agree.
Retain exact acknowledgements and unresolved participants when coordination fails.
[BackOffice reset discovery](../../../../../nodics.platform/modules/backoffice/llm/contracts/backoffice-governance-contracts.md#local-reset-discovery)

Framework BackOffice owns the disabled default, human authorization,
confirmation, limits and audit. A customer project supplies only an
intentional Local opt-in or permitted scope override at the narrowest
applicable layer.

### Setup observation example

nPublish owns automatic native admission, explicit disablement and the separate
opt-in for custom caller maps. Derive native eligibility from the signed
BackOffice placement, the active owner in nConfig's topology and the selected
preparation recipe. The profile owner binds that recipe to the exact plan once.
A reusable profile belongs to its accelerator. A reviewed plan lives with its
profile owner under existing test/evidence scope, with only its exact
moduleName/path/checksum/revision reference in plan properties. Use nPublish's
module-confined reader and preserve sealed bytes on a path-only move. Profile's
signed permission, nPublish's approved revision and checksum, and the exact
receiver target are independent of the evidence location.
[Setup observation contract](../../../nPublish/llm/contracts/setup-observation.md)

## Required implementation evidence

Use the [change assessment](../playbooks/daily-change-checklist.md#one-change-assessment)
for the owner, consumers, activation order, keys, boundaries and safe baseline.
For a change to effective configuration or its readers:

- compare effective configurations with and without the proposed override
  across affected environments, servers and relevant optional compositions.
  Verify that the intended consumers receive the changed leaves and that other
  consumers and inherited fields retain their expected values;
- account explicitly for intentional module-graph changes;
- test a later override, an unselected runtime, safety gates and relevant array
  behavior;
- run focused capability, topology and project acceptance checks;
- follow the [impact decision](documentation-impact-contract.md#impact-decision) for documentation and generated context,
- document migration, rollback, exact commands and the difference between
  preparation checks and live acceptance.

Review must reject copied defaults, keys that lack an owner definition and
overrides at a broader layer than their consumers require. Review must also
reject customer or deployment choices embedded in the framework, parallel
authority and consumer-specific duplicate APIs. Verify at least two
unrelated application contexts where the change affects context resolution,
plus missing/invalid context and authorization rejection. Existing violations
must be recorded for correction, never copied as an implementation pattern.

A snapshot of authored files alone is insufficient evidence of runtime
inheritance. A line-count reduction alone is insufficient evidence of a lighter
customer project. Preserve existing unrelated changes, and report pre-existing
validation failures separately.

## Documentation and future generation

Explain the user outcome before the ownership table, then the smallest working
example, supported customization, operational consequences, failure/recovery
and verification. Distinguish required inputs, inherited defaults and optional
advanced overrides. New module/environment/server/node implementations and
code review must apply this contract together with
`module-structure-contract.md` and `../standards/module-generation-guide.md`.

Use Foundation's installed `nodics` command for generic start/build/clean targets.
Customers declare a compatible dependency and optional npm conveniences, not a
copied `.env`/framework-resolution/spawn dispatcher. Existing nTooling owns the
bridge, command registry and project/environment/server/node resolution. See
[the command contract](../../../nTooling/llm/contracts/README.md#installed-project-command).

Use nConfig's explicit [declarative property bindings](../../../nConfig/llm/contracts/configuration-inheritance-contract.md#declarative-property-bindings)
for environment values, selected-runtime paths and conditional composition. Keep
shared deployment values at their existing environment layer and reference them
from server deltas. Validate resolved settings through nConfig; direct `require`
returns the declaration and does not establish runtime behavior.

## Consumer defaults and collection acceptance

A capability owns its explicit route-category default, technical target/profile mechanics and inert model inventory. Environment owners supply shared endpoints/provider policy; servers select participants, authority contexts and real exceptions. Remove proven repeated values only after comparing actual consumer resolution, including selected modules, database/search configurations and reset scope. Keep module entries that act as activation selections.

Use the existing nConfig `replace`/`keyed` vocabulary for ordered or scoped collections; do not silently change all arrays. Test shorter, reordered and empty selections, nested replacement, identity removal, node/tenant overrides and failed-update atomicity. Source-shaped tests that expect copied declarations are not evidence of effective inheritance.

Reuse existing manifests, registry descriptors, profile templates and connection aliases. An unavailable metadata owner must not produce invented package facts; framework defaults must not introduce local-only profile execution or customer commercial offers. Each correction updates the nearest owner contract, example, regression and public documentation before completion.

Before closing a configuration correction, pass the
[mandatory ownership, placement and scope review](ai-coding-and-customization-contract.md#mandatory-ownership-placement-and-scope-review).
Record the complete scoped configuration inventory, reasons for overrides,
effective consumer checks and exclusions. Resolving an enumerated issue list
must not be reported as proof that every repository file is correctly placed.


## Completion requires property ownership, not only equality

A configuration refactor must classify every declaration in its agreed inventory:
reusable capability default, intentional customer/application data choice,
environment override, server selection/exception, or explicit property override.
Include consumer-level
inheritance: default database/search connection merging and capability-specific
collection extensions can eliminate copied values that a raw property comparison
misses. Use the owning capability's extension contract for collection differences;
for example nRouter's CORS header override maps preserve its baseline.

A value being different from today's framework default does not make it a new
framework default: local security relaxations, sample execution, provider choices,
authority, databases and endpoints remain deployment policy. Equal-to-default
property values are inherited, not repeated as pins. Put mandatory security
invariants in the owning framework contract or enforcement logic. Check
inactive-owner declarations and remove inert leftovers instead of activating a
capability solely to justify its configuration.

Before completion, report both the complete declared scope and the consumer
results; identical snapshots or touching every file alone do not establish correct
ownership. Distinguish raw representation changes from effective behavior and
record any remaining finding in the existing checklist.


Browser-origin construction and shared CORS defaults belong to nRouter. A
modular application or accelerator owns its endpoint defaults and declares
its browser API receiver relationships in module metadata. nRouter derives
standard admissions from nConfig’s declared deployment and functional owner
graph. A split receiver can reference an exact owner endpoint for an
intentional override in `httpHardening.cors.originEndpoints`. Use
[nConfig’s existing hierarchy](../../../nConfig/llm/contracts/configuration-inheritance-contract.md#declarative-property-bindings)
and keep deliberate receiver exceptions at the consuming customer layer. Frontend
commands, repository paths, process readiness and UI tests are prohibited in
backend properties. A security origin is an API trust decision, never a frontend
lifecycle dependency. Preserve denials when a permitted address changes.

## Framework coding restrictions for configuration ownership

These are mandatory implementation and review rules across framework, accelerator,
customer, environment, server and node configuration, including generators.

- Local infrastructure baselines belong to their framework providers. Elasticsearch
  owns `http://localhost:9200`; a Local customer inherits it. Another environment
  supplies an address only when it differs. Apply the same ownership test to
  database, cache, HTTP, logging and search defaults. MongoDB owns `masterLocal`
  and `testLocal`. Retain server and tenant isolation overrides. redisCache owns
  the Redis prefix and derives its default from nConfig’s canonical environment
  code. Keep intentional deployment namespace overrides for existing keyspaces
  and custom isolation. A Local environment name
  never justifies copying framework defaults into a customer file.
- Do not create, require or regenerate `nodics.environment.json`. Existing module
  `package.json` metadata and layered `config/properties.js` remain authoritative.
  Tooling may project launch/acceptance/container inputs from those contributions;
  it must not persist another topology or configuration descriptor.
- Declare ports in their owning server endpoint. Use nConfig `runtime` bindings
  for selected peers and `ref` for ordinary property reuse. Do not maintain
  `configurationValues.remoteEndpoints` or a duplicate authentication-policy map.
  Module/server identity and package versions come from existing metadata.
- Keep each server's capability choices and publication context in its existing
  `package.json` metadata. Select existing composition fields in the ordered
  activation list. Reuse `extends` and `requiredModules` for inherited groups
  and mandatory dependencies. The server's ordinary properties hold its endpoint,
  isolated databases and intentional overrides.
  Derive peer endpoints and aliases from the selected topology and owner
  endpoints. Keep genuine peer policy such as `remoteOnly`, a protocol
  restriction or an advertised-host override in the consuming layer.
- Browser-facing endpoint overrides belong on the owning runtime server, for
  example `servers.default.browserEndpoint`, and are projected by nConfig for
  aliases. Do not keep a central BackOffice `clientEndpoints` compatibility map
  for runtime topology; remove the old structure instead of supporting both.
- Runtime identity belongs to runtime package metadata and is projected into
  effective configuration by nConfig. Do not author `runtimeIdentity` in server
  `config/properties.js`.
- Runtime launch metadata belongs to runtime package metadata. Use
  `package.json` `nodics.runtimeTooling` for command code, package script,
  dependency order and launch-only environment values. Do not author
  `tooling.runtime` in server `config/properties.js`; those files are reserved
  for effective runtime behavior and server-specific overrides.
- Search participation definitions and defaults belong to each implementing
  module in `search.<module>.options`. nSearch owns provider mechanics and safe
  global defaults. Customer/runtime layers contain only actual enablement or
  connection overrides. Readiness consumes the effective merged configuration;
  a physical runtime name never selects another search-policy catalogue.
- Data-release availability and guided initialization are derived from the
  selected module graph, manifests, destination metadata and module-owned keyed
  contributions. Do not maintain role-keyed release inventories. Curated project
  selections remain legitimate for business wording or explicitly selected data;
  contribution availability never authorizes import or changes installed history.
- Runtime publication context is explicit: STAGED, ONLINE or OPERATIONAL.
  Reusable publication defaults belong to the capability and may use bounded
  nConfig publication-context bindings. Activation and ownership derive from the
  selected module graph and explicit context, not physical server names or a
  second role-profile membership list. Existing derived `publishEnabled` remains
  a projection, never a customer-authored independent authority.
- Provider modules own their reusable defaults. Payment adapters contribute
  their bindings to `commerce.payment.providerBindings`. Payment Core selects
  each method through `commerce.payment.providerSelection` and the adapter
  applies its own qualification. Keep genuine deployment selection overrides at
  their consuming scope.
- Runtime service-auth defaults belong to nAuth and governed runtime credential
  layers. nAuth owns the `defaultAuthDetail.apiKey` deployment binding; server
  files must not repeat the same binding. Deliberate credential replacement uses
  the existing governed external, tenant or persisted runtime configuration.
- nRouter owns reusable HTTP hardening defaults. Each modular application or
  accelerator owns its browser endpoint definitions. nRouter derives receiver
  admissions from that metadata and the selected graph. The customer can override
  an address or declare an explicit exception or denial at its actual receiver.
- Capability inventories, API exposure definitions, Copilot mechanics and reset
  contributions belong to implementing modules. Derive available capabilities
  from the selected module graph. Availability is separate from authorization,
  qualification and operator selection. Do not copy inventories into server files
  or add role-profile catalogues to make composition work.
- Reusable Product, Cart, Fulfillment and other business behavior belongs to
  ordinary owner-module defaults. Application modules override actual market or
  domain choices only. Customer roots must not collect missing framework defaults
  simply to shorten server files. `runtimeRoleProfiles` and `runtimeRole.roles`
  are retired structures, not supported configuration extension mechanisms.
- Generic release contributions, installers and destination policies belong to
  implementing modules. Environment setup selections remain environment-owned;
  runtime files retain only true deployment overrides. Resolve destination
  ownership by module and publication context, with explicit server selection
  where required. For target deployment facts use bounded nConfig `runtime`
  projection, not an early `ref` freezing a default before its override applies.
- External identity mechanics and runtime configuration schemas belong to their
  implementing framework provider or reusable accelerator/channel module.
  Profile owns provider mechanics and assertion policy; eWaste owns its reusable
  channel behavior. Actual application enrollment, credential references and
  channel enablement are explicit deployment selections, not reference-demo
  behavior or universal framework defaults. Circa/Agora demo modules must not own
  runtime-update schemas. Reusing provider field definitions requires proof
  that the schema consumer can resolve the owner on its actual runtime; do not
  activate unrelated providers or add an unused template registry just to shorten
  application configuration. Resolve reusable enterprise scope through
  `defaultEnterprise` or a later customer override instead of hardcoding
  `"default"` in channel/application configuration.
- Profile owns browser-session cookie policy and inherits `sameSite: "Strict"`
  and `secure: true`. nRouter admits the customer and employee session categories
  on each selected receiver and preserves explicit denials. Inherit this
  admission. A real cookie-policy difference belongs at its narrowest consuming
  scope. The optional HTTP loopback exception is disabled by default and
  HTTPS uses Secure cookies.
- Optional application composition belongs in `activeModules.compositions` and
  is read only by an explicit composition selection. A cron-only or website-only
  project does not need an Agora declaration. Provider activation remains an
  explicit runtime selection; a connection URL does not activate an adapter.
- nConfig projects effective `environment.class` from selected environment
  module metadata for deployment classification. Do not author it in environment
  properties, infer it from a name/hostname/request, or repeat it under each
  capability's policy.
- nRouter builds trusted browser origins from declared accelerator receiver
  metadata and explicit `httpHardening.cors` security policy. Retain server-specific denials,
  explicit disablement and genuine deployment overrides. CORS never grants API
  permission, changes tenant authority or permits wildcard credentialed origins.
- Profile owns the `bootstrapIdentity` bindings for its initial identity data. nAuth owns the runtime API-key binding and validates the effective bootstrap credentials. Customer projects may provide an
  explicit value for the framework-defined `bootstrapIdentity.adminPassword`
  through existing project/environment/server/
  node layers only as a governed deployment input or future runtime credential
  value; authored source must not carry live literal credentials. nAuth still
  enforces password strength and distinct admin/service credentials. Framework
  defaults, JWT secrets, API-key peppers, service passwords/keys and predictable
  binding fallbacks must use nConfig secret inputs. Do not publish
  credential-bearing customer files. Credential-map value/token literals and nonempty binding fallbacks are equally prohibited; migrate through private deployment inputs or secured runtime APIs without rotating or overwriting an existing governed value. Bootstrap provisioning and current runtime
  proof have distinct lifecycles; runtime proof never falls back to the admin.
- A cleanup must preserve credential rotation/revocation, strict distributed auth
  state, runtime grants, import authorization, destination checks and immutable
  release receipts. It must not weaken a security policy to remove configuration.
- `project:validate` and `ai:principle-audit` reject retired descriptors/bindings,
  duplicate endpoint/authentication catalogues and literal authentication secrets,
  including customer-authored administrator bootstrap literals. Static gates do
  not replace effective-configuration and ownership review.

Framework baselines now include info logging, remote event publishing disabled,
search database fallback disabled, secured service-registry exposure, and
operator-available Sample releases. Only Init can execute automatically at
startup. Deployments may intentionally disable Sample operations; authorization,
release scope and receipt checks remain mandatory for every manual invocation.

## Acceptance and accelerator source ownership

Reusable acceptance defaults belong in each owning capability's `tooling.acceptance`
and are read by the existing non-runtime nTooling entrypoint. Do not place a shared
acceptance catalogue in every environment. Select runtime descriptors from declared
roles/metadata; keep customer journey choices and real deployment deltas local.
Only reference content explicitly owned by an accelerator belongs in that owner;
customer applications remain customer-owned even when described as reference apps.
Nodics authorship, data-only packaging and reuse of an accelerator do not change
ownership. Apply the application mapping in customer-project-mode-contract.md;
Agora and Circa demo data and inert composition selections stay in Kickoff;
their reusable defaults, behavior and access definitions belong to implementing
framework owners. Deployment bindings remain in the existing environment/server
hierarchy, not the demo pack. Moving an immutable pack
preserves its module/release identities, versions, payloads and checksums, and
updates explicit source consumers without keeping a second copy or adding another
importer. A framework group must never acquire a dependency on an accelerator.

Optional reference packs stay separate from domain requiredModules. Their property
indexes precede customer layers, and media descriptors use manifestModule with
module-relative manifestPath. Moving a pack also updates explicit runtime discovery
roots and source consumers; it does not activate the domain on an administration
runtime. Keep destination routing overrides and bounded reset selections in the
deployment/project owner when the reusable package facts already come from manifests.

## Cleanup verification boundary

Classify the whole customer project, not only the current industry application:
shared functional mechanics, accelerator composition, customer policy/content,
deployment bindings and intentional extension templates have different owners.
Record retained items and migration blockers in the project's canonical checklist.
Do not count moving a file as success until effective configuration, module
activation, reset scope and caller behavior remain valid under the existing loader.

nTooling's existing design principle audit owns source-level customer placement
checks. Projects consume that gate instead of maintaining competing validators.
Static tooling discovery must handle normal quoted/unquoted property syntax
without executing surrounding source. For acceptance, overlay the explicitly
selected runtime's effective nConfig graph so customer module contributions are
not lost. Discovery metadata alone never enables a runtime, channel or operation.

Inert provider/transport defaults belong to their functional owner. Actual
connections, credential references, channel selection and approval decisions
remain explicit later-layer policy. Preserve installed contribution provenance
and immutable release receipts; use a supported migration or a new release when
ownership/content changes cannot be represented safely by a source-only move.

## Concrete Ownership Resolutions

- Standard domain publication adapters, version/workflow providers, transports,
  target observers and schema policy profiles are declared by the implementing
  capability. Select a semantic runtime role; do not copy implementation names
  into every deployment. Qualification, endpoint selection, signed callers and
  Process decisions remain independent. Apply intentional deployment differences
  through ordinary owner leaves in the existing layered override sequence.
- Optional cross-owner integrations use the existing explicit
  runtimeConfigurationContributions selector. The integration owner defines
  its module/API identity; the generic consumer defines transport bounds and
  stays disabled/unqualified without a selected endpoint and approved admission.
  Do not shadow selected owner identity with null placeholders in a later
  generic consumer. Discovery/selection never activates the remote owner.
- Functional groups retain composition only. Remove dead properties instead of
  relocating them; concrete consumers own retry, validation and operation limits.
- UI workspace data is module-owned declarative data. Properties carry sparse
  presentation differences, never a mandatory copy of the workspace definition.
- Runtime credential fields select one logical credentialReference. nSystem
  derives its wrapped value path; identity and delivery selections stay separate.
- CMS may derive a missing site root only from a single-site, qualified, exact
  pinned content-pack release. Versions and source versions remain explicit;
  multi-root packs require explicit selection. No latest-version inference.
- Destructive residual-model lists and required-service assertions are deployment
  scope, not duplicate owner inventories. Preserve them unless an exact scope
  comparison proves redundancy. Never expand reset from automatic discovery.
- Installer backend setup delegates to framework tooling, using a transient
  framework-root bootstrap input when needed. It writes no backend .env or
  frontend-root catalogue. Frontend environment files remain frontend-owned.

## Acceptance data is not runtime configuration

Keep reference test scenarios, expected catalogues and deployment receipt evidence
in the project's existing testing scope. Reuse metadata for structural facts and
omit redundant optional inputs; capability owners retain reusable defaults and
validation. CLI adoption uses nTooling's existing
[acceptance input boundary](../../../nTooling/llm/contracts/tooling-governance-contracts.md#acceptance-only-project-inputs),
not an application-specific Framework branch or copied loader. Evidence never
authorizes execution, approval, activation or tenant access.
