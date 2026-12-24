# Nodics Principles Contract

## Complete Ownership Review

The default-ownership rule includes lifecycle hooks, AI profiles, protocol role
maps, data builders, documentation and tests, not just config/properties.js.
Reusable startup belongs to its capability; domain registrations belong to their
implementing owners, not the generic loader or a reference project. Pure builders
of optional demo records remain with those records. Projects retain genuine
deployment/market selections and explicit safety gates, never copied mechanics.
Apply the mandatory gate in customer-config-classification-contract.md to mixed
objects individually. Keep immutable history distinct from the active release;
source completion and generated context do not certify testing or live readiness.

## Module-Owned Email And SMS Presentation

The domain owns purpose, permitted values and default presentation.
Communication owns rendering, delivery policy and the frozen intent. Providers
deliver it. This division applies across channels. Selecting a template never
grants delivery authority. Protect private content and reconcile uncertainty
before resending. Follow the [Communication resource contract](../../../../../nodics.communication/modules/commsCore/llm/contracts/template-resources.md)
for authoring, extension, signed delegation and retry rules.

## Business Data Journeys

Use the normal owner command once. Let support read the original state
without changing it. After an uncertain response reconcile each independent
effect with its owner under the original identity and scope. A projection
cannot establish settlement. Add a journal or human confirmation only for a
specific failure the existing owner evidence cannot resolve.

- Business-facing creation and editing consume effective schema metadata and
  owning domain commands. Reuse `backoffice.form` on the existing schema; never
  introduce a second UI schema registry or a project-specific frontend loader.
- Present business labels, typed values, related records, validation and review.
  Keep schema inspection available separately from everyday record operations.
- Required inputs cannot be hidden merely for presentation. A domain-owned
  create command may explicitly manage system inputs, and generic create APIs
  must not bypass that command. Existing authorization and publication rules apply.
- Related drafts retain their hierarchy and runtime identity. Do not select the
  first of ambiguous runtime copies or silently write to Online.
- Ordered cross-module saves are not atomic. Preserve successful references on
  retry and disclose partial success. Cancelling a form does not delete records
  that have already been saved. Durable recovery requires an owning operation.
- Separate detaching a reference, retiring a business object and disposing of
  stored files. Each operation needs its owner's current authorization. A record
  flag, an expired reference or access to a generic editor cannot grant deletion.
  Check active, published, rollback and shared uses before disposal. If ownership
  or usage cannot be verified, keep the file. Follow the
  [Media lifecycle](../../../../../nodics.wcms/modules/media/llm/contracts/media-lifecycle-contracts.md#object-retirement-and-storage-cleanup).
- Keep mutable runtime output under the selected server's
  [runtime storage root](../../../nConfig/README.md#runtime-storage) by default.
  Each writer owns its directory and validation. Reuse the runtime resolver,
  keep paths out of source control and override only deployment differences.
  Changing a path never authorizes deletion of data in the previous location.

This contract defines the base principles that every Nodics developer, AI
assistant, module, project, and generated artifact must follow.

Nodics is an enterprise application platform and application factory. It is not
a lightweight API folder, a one-off service scaffold, or a place where each
feature invents its own architecture.

## Token Optimisation And Proportionate Execution

This principle is mandatory for every Nodics framework maintainer, accelerator,
customer project, implementation partner and AI coding tool. It applies to
analysis, implementation, validation and release; it is not a personal or
project-specific preference. Reduce redundant work and context, never required
correctness, security, ownership or release evidence.

- Establish the authorized scope and smallest owning boundary once. Batch
  independent repository inventories, targeted searches and reads. Expand only
  when evidence reveals a relevant dependency, failure or unresolved question.
- Use progressive disclosure. Read required guidance once per unchanged version
  in the active task; reuse reliable context instead of loading entire packs,
  broad source trees or historical conversations repeatedly. Refresh when the
  scope, files or applicable instructions change or retained evidence is missing.
- Reuse successful validation only when the covered source, dependencies,
  configuration and relevant environment are unchanged. Keep a compact record
  of the command, covered revision/content, environment and result. Rerun affected
  checks after changes and all checks explicitly required by release policy.
  Do not infer a clean install from existing node_modules or a live deployment
  from local tests. Do not regenerate unchanged artifacts without a required gate
  or identified drift.
- Keep verbose logs in task-local artifacts; inspect targeted failure excerpts.
  Show summaries rather than full successful output. Exclude secrets and customer
  data from diagnostics. Do not create a second persistent evidence authority.
- During an authorized release, inventory and commit the scoped repositories,
  fetch before publication, respect protected branches and synchronize requested
  branches without force. Verify clean state and local/remote commit equality
  once after publication. Repeat only after mutation, rejection, remote drift
  or another concrete concern. Branch names and final checkout follow the
  project's release policy and user instructions, not a hardcoded framework rule.
- Preserve required isolated clean-install checks and execute actual workflow
  gates; a printed plan is not a passed gate. Customer-project work runs its
  project checks against the consumed framework version, not an unsolicited
  framework-wide requalification.
- Verify required CI for the exact published commits and branches, including
  matrix jobs. Prefer completion events or supported waits. When polling is
  necessary, use expected workflow duration and backoff within tool wait limits;
  do not repeatedly fetch unchanged jobs or successful logs. Missing, pending,
  failed or inaccessible CI must remain explicit, never reported as passed.
- Keep progress concise and proportional, respecting communication requirements.
  Report changed findings, blockers and decisions instead of repeating unchanged
  status. Finish with outcome, validation, residual issues and an evidence link
  where useful. Do not expand into unrelated cleanup, upgrades or audits.

Examples: an unchanged successful focused test can be reused at commit time;
changing its dependency or effective configuration invalidates that evidence.
A documentation correction needs relevant documentation/link/governance checks,
not a fresh application acceptance campaign unless a required gate demands it.
A failed install requires dependency/lockfile diagnosis and a new clean install;
token savings never justify bypassing it. A queued CI run should be awaited with
backoff, not treated as success or queried continuously.

Project guidance must reference this canonical principle rather than maintain
forked copies. Projects may specify stricter required gates and evidence retention,
but cannot use token optimisation to waive authorization or required validation.

## Existing Layers And Project Independence

### Application ownership survives accelerator reuse

Consuming or extending an accelerator expresses a dependency, not a transfer of
ownership. Real partner/customer projects remain extensible through supported
module, configuration, provider, service and schema contributions. This does not
permit a Nodics reference extension to retain reusable framework behavior merely
because that behavior was first implemented for a demonstration.

The Agora group owns its Apparel capabilities through `agoraCore`,
`agoraCatalog` and `agoraWeb`. The Waste accelerator owns eWaste. Their
reference applications `agora.apparel` and `circa.ewaste` belong
in Kickoff as demo data/composition ONLY. They own reference identities, branding,
catalogues, sample records and explicit composition selections. Reusable behavior,
defaults, access definitions and permission contributions belong to the existing
implementing framework module or domain accelerator. Reference extensions must
not own reusable adapters, policy engines or access mechanics. Extract those into
their actual owners; do not move the demo application wholesale into the framework
or introduce a catch-all module. Apply the customer-project-mode contract.

### Deployment independence of functional owners

Supported customer deployment changes, including moving or cohosting modules,
must require zero framework source edits. Customers select entry modules and
intentional deployment overrides; the framework derives required dependencies
from canonical module metadata. Do not require redundant role lists, profiles
or copied dependency inventories merely to describe the same selection. Optional
business activation, permissions and publication approvals remain explicit.
A supported relocation that requires domain code changes exposes a framework
contract defect; correct that defect in maintainer scope, not customer wiring.

Functional ownership follows the module's canonical code and capability, not its
server name, port or primary runtime role. Domain admission must retain independent
permissions, tenant/Enterprise scope, authority and lifecycle checks without
using a physical deployment label as business authority. Each module has one
logical owning runtime for each `(module, publication context)` pair, including
Staged, Online and Operational. A module may have a Staged owner and an Online
owner, but never two competing Staged owners, two Online owners or two Operational
owners. Different runtime-role labels do not create new publication contexts or
permit duplicate owners. Neither context authorizes access to another. Replicas of
the same logical owning runtime are not second competing owners. Reject competing
runtime owners for the same module and publication context; relocation does not
authorize duplicate ownership. Loading shared infrastructure implementation is
distinct from functional service ownership and grants no additional owner.
Runtime-local health, effective configuration, token mechanics and import history
remain scoped to the runtime they describe or serve. This is not a blanket
Foundation exemption: classify each capability by its state and authority,
not its package group. Product, Wallet and Discovery functional state retains
one owner per module/publication context, even when infrastructure code loads
in multiple runtimes. Local token mechanics do not duplicate identity or grant
authority; local import history does not duplicate the imported module's state.
Use existing module and runtime context, not an extra role/profile registry.
Use the local service when it owns the requested authority and satisfies the
operation’s admission contract. For operations requiring verified HTTPS,
the calling capability enforces the requirement and nService resolves the
selected owner’s secure endpoint. Deployment layers supply real connection
choices and TLS infrastructure through existing inputs.
[Verified module transport](../../../nService/llm/contracts/module-topology-and-transport-contract.md#verified-module-transport)

A stateful functional module without HTTP routes declares
`nodics.runtime.ownership: "functional"` in its own package metadata so source-only
planning can recognize its ownership without enabling a router. Verify actual
owner schema declarations before adding this classification; a `nodics.owns`
entry naming `schema`, or an empty schema scaffold, is not evidence of state.
Existing explicit runtime-local scopes remain separate. Materialized registration
and schema authority evidence remains the final ownership gate; metadata does
not replace it or introduce another owner inventory.

Use `DefaultModuleService` as the canonical intermodule communication boundary.
It resolves the selected owner and local/remote dispatch while preserving the
operation's authentication, authorization and publication contracts. Domain
callers must not infer ownership from cohosting, bypass those contracts with
raw cross-module calls, or implement their own routing/fallback mechanism.
A missing, ambiguous or failing explicitly selected destination must fail;
never silently substitute another owner or a local implementation.

Module schema ownership survives relocation. Database configuration uses
module-aware deep inheritance from framework-owned defaults, so a deployment
can override only the required destination leaves while inheriting provider
mechanics. Co-hosting neither merges schemas nor moves data. Configuration
changes do not migrate, copy, reset or reconcile existing data; any such operation
requires its own explicit scope and migration/import process.

See [deployment and database configuration](customer-config-classification-contract.md#deployment-and-database-configuration)
for the customer override boundary.

### Lightweight customer modules and runtimes

Classify individual behavior and configuration, not whole files or application
names. Domain primitives shared within or across domains belong to their existing
functional owner. Reusable solution orchestration over those primitives belongs
to an accelerator. Only application-specific policy, identity, presentation,
content, selections and genuine custom adaptations belong to a real customer
module. Circa and Agora reference extensions are limited to demo data/composition.
Runtime servers assemble and deploy capabilities; they do not own business algorithms.

Separate a reusable mechanism from the customer's decision to use it. For
example, a configurable valuation provider can be accelerator-owned while its
rates, programme identifiers and opt-in remain customer-owned. Moving the
mechanism must not promote those values into framework defaults. Configuration
follows the same semantic owner as behavior, through existing layered properties.

Use the deployment graph to resolve where an operation runs. Require the
implementing owner's consent, approval and signed scope to decide whether it
may run. Business decisions such as review assignment and approval of a
particular schedule target belong to mutable owner records with the relevant
checks. Keep the technical defaults and genuinely independent deployment gates
with the owning modules.

Before adding customer implementation, check the owning capability and its
extension points. During maintainer refactoring, replace duplicate implementations
with the canonical owner, remove proven redundant defaults, and retain explicit
security constraints. The authorized reference/access refactor has no backwards
compatibility path: migrate current consumers and remove superseded adapters,
aliases and access definitions. Apply this to scripts, generators, tests and
administrative descriptors as well as runtime services. A smaller customer file that merely
relocates a project-specific implementation is not a successful extraction.

Prove extracted behavior with an unrelated customer policy, rejected inputs,
unchanged authorization and lifecycle outcomes, and affected runtime composition.
Never activate an extra domain merely to load its configuration, infer reset or
import permission from discovery, or introduce a parallel registry to shorten
configuration. Preserve one implementation and one authority for each capability.

Use the established Nodics layers and their canonical owners. Do not invent an
additional architectural layer, proxy, configuration authority, registry,
loader, or consumer-specific API family to implement a feature or refactor.
Extend the existing owning capability through its supported mechanisms. A new
function or service inside an existing owner is not a new layer, but it must
not duplicate an existing responsibility or become a parallel authority.

Project-specific configuration is prohibited in every framework and accelerator
layer, including Foundation, shared helpers, services, controllers, facades,
routers, schemas, pipelines, tooling, templates and generated definitions.
Customer identities, store/site/catalogue selections, deployment coordinates,
application profiles and project data-package choices belong to the existing
customer or deployment owner. Parameterized framework tools may consume those
inputs; they must not embed, infer or silently substitute a reference project.
Moving a value into another framework file or making it overridable does not
correct misplaced ownership.

APIs belong to capabilities. A Workbench, frontend, store or customer must use
the same authorized owner operations; a new consumer does not justify duplicate
routes. Required business context must be resolved and validated through the
existing owner, never fabricated as a sample identity or a literal default
store. Preserve token, permission, tenant, enterprise, ownership and lifecycle
enforcement for every caller.

Logical tenant identity alone does not establish physical storage isolation.
The database owner must admit effective tenant destinations before connections,
models or initialization writes; Profile remains the authority for tenant
provisioning and protected continuation evidence. Retain established destination
bindings across restart rather than silently deriving a replacement. Later-layer
customization must preserve those boundaries, not bypass them. Provisional runtime
addressability is not readiness, and failed admission must not prevent cleanup of
already acquired resources. See the database owner's
[Tenant Physical Namespace contract](../../../nDatabase/database/llm/contracts/tenant-physical-namespace.md).

Business setup recovery must remain available after navigation or session loss
without reconstructing authorized intent from current policy or automatically
repeating uncertain mutations. Preserve original owner-held intent, inspect fresh
evidence, and refuse ambiguous recovery. Neither a failed import nor a new
idempotency key proves that no earlier writes committed. Source checks, a repaired
retry and a clean browser journey remain distinct evidence.

Implementation and review must identify the existing owner, prove no parallel
authority or customer dependency was introduced, and verify unrelated customer
contexts through the same implementation. Existing violations are remediation
work, not exceptions or precedents. A rename, smaller wrapper file, or passing
legacy test does not prove compliance. Apply
[Customer Configuration Classification](customer-config-classification-contract.md)
and [AI Coding And Customization](ai-coding-and-customization-contract.md).

## Mandatory Ownership, Placement And Scope Review

Every coherent change must pass a final ownership, artifact-placement and
semantic-scope review before being called complete or advancing to live
acceptance, deployment, merge or release. This applies to human and AI work.
Passing tests, syntax checks, generators or a limited finding list cannot
substitute for the review.

Account for every added, modified, renamed and deleted file against the agreed
scope and starting state, including pre-existing work, supporting changes,
formatting and generated artifacts. Verify each responsibility and configurable
value against its existing capability, customer, environment, server or node
owner. Inspect the effective inheritance and consumers where behavior depends
on layering. Reject misplaced policy, customer assumptions in framework code,
parallel authorities and unagreed functionality.

A claim of a full repository audit requires a complete scoped file inventory
and explicit coverage of configuration sources; sampling must be labelled as
sampling. Record findings and a PASS or FAIL decision in the existing canonical
checklist. Unresolved required findings keep the gate open. Do not infer a
waiver from silence or a previous completion statement. Fixes within authorized
scope continue under that authority; the review does not create a new approval
ritual for routine work.

The binding procedure and evidence are in
[AI Coding And Customization](ai-coding-and-customization-contract.md#mandatory-ownership-placement-and-scope-review).

## Capability APIs And Safe Consolidation

Shared schema metadata belongs to the existing schema owner. Generated APIs,
domain commands, administration screens and automation consume that same
implementation; a domain must not depend on a screen-specific service to learn
its own effective schema. Preserve domain-owned provisioning, confirmation,
validation and recovery rather than replacing a business command with CRUD.

Installed code, an active module, a generated service, a registered HTTP route,
an OpenAPI operation and an authorized mutation are different facts. Prove the
selected runtime's actual route before migrating a consumer. Preserve module
ownership, schema aliases, API versions, token types, permissions, exposure,
schema access, authoring stage, tenant/record scope and request/response behavior.
OpenAPI must retain declared security/exposure metadata; its presence does not
grant access. Disabled generated HTTP is not permission to enable broad CRUD.

Consumers may receive inert operation routes derived from the prepared backend
router; such projections must not become a second registry. Preserve disabled
routes explicitly. Once a canonical operation is published, its failure must not
trigger fallback to another interface. Validate relative paths and versions before
attaching credentials, and keep transport migration separate from grant migration.

Consolidate complete shared discovery entry points as well as field builders.
Collection/detail adapters and generated capabilities must call the same effective
owner, so an operation override cannot diverge between transports. Preserve the
trusted request object; route-selected metadata identifiers are separate inputs.
A canonical discovery failure must remain visible rather than selecting a legacy
interface or another runtime as an authorization/authoring fallback.

Remove a duplicated interface only after every supported consumer has a proven
canonical replacement. Keep unique discovery, bounded bulk and domain lifecycle
behavior with the existing owners. Do not merely rename an adapter, introduce
another operation registry, weaken a gate or fabricate context to make a
migration pass. The authorized Circa/Agora reference and access refactor must not
retain compatibility delegates, aliases, legacy role mappings or fallback routes.
Preserve historical release and audit evidence separately from executable contracts.

For an unreleased framework, do not invent compatibility obligations for old
routes or exported adapters. Replace the interface and update current repository
consumers together, then remove superseded entry points. Retain compatibility
only when an actual released contract or explicitly identified external consumer
requires it outside this explicitly no-backwards-compatibility refactor. Needed,
unmigrated capabilities remain implementation work; they are not a reason to
maintain obsolete routes after their replacement is complete.

Selective schema APIs reuse the existing router template groups and generated
persistence pipeline. They do not require a consumer-labelled service, grants or
configuration namespace. Keep discovery/read/write policy with the shared owner,
retain per-schema access and authoring, and validate the selected identity before
mutation. A declared domain command resolves to its existing prepared owner API;
never introduce a universal aggregate dispatcher. Unsupported provider guarantees
must fail closed and remain absent from advertised capabilities.

For a single-record editing contract, counts and acknowledgements are not a
persisted record. Require the returned identity and usable original/next revision
as defined by the owning concurrency contract. An invalid success response can
follow an applied write: preserve recoverable client state and inspect the owning
data before retrying. Never invent a record or revision, silently retry a mutation,
or mistake idempotency-key forwarding for durable replay protection. Count-based
and bulk APIs retain their own explicit outcome contracts.

Exact route projection rules remain in
[nRouter contracts](../../../nRouter/llm/contracts/README.md); schema/mutation
rules remain in [database contracts](../../../nDatabase/database/llm/contracts/README.md).

## Framework, Accelerator And Partner Ownership

This principle applies to every domain, implementation partner, human developer
and AI tool. Classify functionality and data by business meaning and stable
assumptions, not by the first customer that uses them.

- Framework functional modules own generic capabilities, schemas, lifecycle
  invariants and standard reference data.
- Domain accelerators own reusable domain-specific orchestration, presets and
  reference data composed over those capabilities.
- Customer project modules own application identity, customer-specific behavior,
  policies, integrations, branding and data contributions. Customer frontends
  own presentation and interaction against backend contracts.
- Circa and Agora reference extensions are demo data/composition ONLY. This
  restriction does not outlaw genuine partner customization. Reusable reference
  behavior and access definitions must move to their implementing owners.
- Dependencies flow from customer project to domain accelerator to framework
  capabilities; projects may also consume framework capabilities directly.
  Lower layers must never depend on customer identity or implementation.
- Schema ownership remains with the owning capability even when an accelerator
  or project contributes records or supported schema extensions. Preserve one
  canonical authority and each neighboring capability's lifecycle and storage.
- Define defaults once, apply intentional later-layer overrides, and preserve
  authorization, isolation, approval, lifecycle, idempotency and audit invariants.

Partners write only to customer-owned repositories. Nodics owns framework and
accelerator changes through a separate contribution/request channel, review and
release. Potential reuse does not authorize a partner to edit or copy framework
source. Nodics decides promotion and moves implementation, tests, documentation
and data ownership together; partners adopt and validate the released change.

The binding implementation scope, extension path, contribution process and
reference example are in
[customer-project-mode-contract.md](customer-project-mode-contract.md).

## AI Role And Responsibility Boundary

Use the [review perspectives](ai-role-and-responsibility-contract.md) in the
[one change assessment](../playbooks/daily-change-checklist.md#one-change-assessment). Keep the evidence proportionate to the impact.
State material risk, conflicting evidence and unverified outcomes explicitly.

AI role language never authorizes scope expansion. A request to explain,
discover, plan, or review does not authorize implementation, deployment,
publishing, destructive action, external communication, runtime/data mutation,
or residual-risk acceptance. AI tools may not self-approve residual business,
architecture, security, quality, data, UX, release, or operational risks that
require a human or named owner.

## Zero Direct Database Operations

No developer, AI tool, test helper, migration, repair utility, import/export
tool, operational procedure, or application feature may inspect or mutate a
Nodics database directly. All data access must pass through the owning Nodics
API or loader-visible service and, below that boundary, the generated
service/DAO and configured database provider.

This is a strict platform invariant, not a preference or temporary shortcut.
It applies to diagnosis and verification as well as writes: use governed APIs,
services, receipts, audit projections, and bounded diagnostics instead of a
database shell, driver command, raw collection operation, or ad hoc script.
Provider/DAO implementations may use their governed database adapter internally;
business modules, clients, contributors, and tools must not bypass them.

## Pre-Implementation Framework Study Gate

Before implementation, human developers and AI tools must build context from
Nodics itself. A non-trivial change is not ready for code until the implementer
has studied the applicable:

- root and module README/AGENTS chain from root to the owning module;
- module `llm/contracts`, `llm/examples`, and generated context;
- source code, tests, schemas, routers, controllers, facades, services,
  providers, interceptors, pipelines, configuration, metadata, data files,
  topology, and generated-artifact definitions;
- class-level and function-level comments/JSDoc in the affected capability and
  direct dependencies;
- sibling and related module patterns;
- nTooling generators, validators, and command contracts;
- online/offline Nodics documentation in the documentation project when available.

Record only the relevant sources, ownership, design and validation route
in the [one change assessment](../playbooks/daily-change-checklist.md#one-change-assessment). Include direct dependencies and affected
generators. Resolve stale guidance and report unresolved risk.

Current repository contracts, source definitions, tests, and governed runtime
behavior resolve conflicts. Generated context, examples, comments, external
documentation, temporary plans, and private chat memory are useful inputs, but
they do not override authored repository authority or current implementation.

Module identity and load order are runtime contracts. Every generated module
or group must receive an explicitly approved, repository-unique ordered index;
generators must fail closed when it is omitted. File-structure validation does
not replace a runtime topology test, because only effective startup proves that
indexes, required modules, and composition order can execute together.

## Regulated compliance capability principle

A deployment that needs regulated verification must use a distinct decision
owner. Keep evidence private, scoped and auditable. Share only the eligibility
the caller may use. No module acquires a verification dependency by default.
Follow the [integration rules](integration-governance-contract.md#regulated-verification)
when implementing this capability. A mock result never qualifies a live provider.

## Capability preservation

The core rule is:

```text
Capabilities are sacred; implementations are negotiable.
```

In governance checks and implementation reviews, this is enforced as:
capabilities are sacred, implementations are negotiable.

A capability is something the platform can do: expose APIs, define schemas,
persist data, validate requests, run jobs, publish events, index search data,
import/export records, apply permissions, isolate tenants, generate artifacts,
or govern runtime behavior. The capability contract remains stable even
when a project, provider, environment, server, node, tenant, or customer changes
how that capability is implemented.

## Tenant Placement Principle

Follow the [employee access and receiver selection path](../../../../../nodics.platform/modules/profile/llm/contracts/identity-access-lifecycle.md#employee-access-and-receiver-selection).
Keep business ownership on the Enterprise. Resolve its placement through Profile.

Tenant is the data-placement, isolation, and runtime-governance boundary. It is
not only a customer label.

A business may use the shared `default` tenant when shared platform
infrastructure is acceptable. A business may use a dedicated tenant when data
privacy, residency, regulatory, operational, or customer policy requires private
database, search, cache, storage, import/export, audit, diagnostics, or runtime
configuration.

Every tenant-sensitive implementation must preserve tenant context before
touching persistence, search, cache, imports, exports, files, events, jobs,
permissions, audit, diagnostics, or runtime governance. Do not hardcode tenant
placement details in feature code.

Tenant is not business ownership. Domain schemas must not use direct `tenant`
fields to model the business owner, operator, seller, issuer, venue, collection
centre, branch, partner, or visibility owner. When business ownership or scoped
business visibility is required, use the owning domain's enterprise association,
such as `enterpriseRef`, `operatorEnterpriseRef`, `sellerEnterpriseRef`,
`issuerEnterpriseRef`, or a more precise domain-owned enterprise reference.

Direct tenant fields are allowed only for framework tenant records,
runtime-governance records, import/export envelopes, audit/security envelopes,
generated persistence keys, or documented isolation indexes where enterprise
association is insufficient. Every exception must name the owning schema policy,
service, or persistence contract and prove tenant isolation with focused tests.

## Layered Ownership

Every feature must respect the layered module hierarchy.

Framework modules provide default capabilities and behavior. Project,
environment, server, node, tenant, and customer layers may override schemas,
services, routers, pipelines, interceptors, data, tests, configuration, provider
selection, and runtime behavior without changing out-of-the-box Nodics code.

Classify the existing owner first. For a customer-specific requirement,
choose the smallest supported customization scope:

1. Customer or project module.
2. Environment, server, or node module.
3. Tenant-aware runtime configuration.
4. Domain or core capability module.
5. Framework module.

Framework code changes only when the framework capability itself is
missing, incorrect, insecure, ungoverned, or impossible to extend cleanly.

## Backend Data Ownership

Any record that is imported into a Nodics backend database must be owned by a
backend module, backend functional module group, customer backend module, or
backend content repository. Frontend repositories must not own importable
catalog, Site, page, component, route, renderer-mapping, documentation, schema,
configuration, permission, or initialization data.

Axis and other frontends may own executable renderers, typed clients,
interaction behavior, accessibility, static recovery screens, and
non-authoritative browser state. They consume CMS and BackOffice contracts; they
do not package CMS records for persistence.

Documentation content that must become CMS records belongs to `nodics.docs` or
the owning backend/customer documentation-content package. WCMS owns the CMS
engine and default runtime content. Axis owns only the browser renderers that
display CMS-delivered documentation and presentation contracts.

Every concrete boundary that publishes system data owns one aggregate
`data/manifest.json`. Init, core, sample, generated content-pack, and governed
source contributions are independently versioned sections of that manifest.
Manifests must remain inside the data boundary they describe; repository-root
manifest collections and per-data-type manifest files are not Nodics-owned
authoring patterns. Apply `data-manifest-contract.md` for integrity,
compatibility, generation, and compliance rules.

Within a functional module group, shared/common reference data belongs to the
functional module's business anchor module, normally the `*Core` child module.
Leaf capability modules own only data that is local to their specific
capability. If the common record is persisted by another authority, the anchor
module still owns the contributing data files and import header, and the header
must target the authority schema explicitly.

## Module-Centric Runtime Principle

Modules are the unit of capability ownership, lifecycle contribution,
registration, discovery, and customization. A runtime instance is a process
hosting an effective active-module set. Environment, server, and node modules
compose processes, coordinates, and instance policy; they do not become
alternate capability owners.

Every runtime-capable module must be designed for both consolidated deployment
and standalone micro-service runtime. A module may run in the same process as
its collaborators, or in its own server process with required local dependencies
active and other collaborators reached through declared APIs, events, providers,
or internal service contracts. Module code must not depend on incidental
co-location from a local consolidated topology.

Cross-module behavior must preserve request, tenant, enterprise, permission,
correlation, idempotency, audit, diagnostics, and failure/retry context across
process boundaries.

Registries identify `module + runtime instance`, including modules without HTTP
routers. Callable endpoints are conditional metadata, not proof that a module
exists. Client discovery filters the observed module registry to effective,
authorized, client-callable capabilities while target modules retain final
authorization.

Client catalogue metadata is optional module-owned metadata. Aggregators may
validate and filter it but must not duplicate it as configuration or use it to
replace the target module's API authorization.

### Optional Module Independence

Optional modules are plug-and-play capabilities: absence, deactivation, or
failure of one module must affect only operations that require its capability.
Do not disable an entire unrelated functional module because one integration
uses that optional module. This applies to every framework and domain group.

The standard protected functional roots are Foundation (runtime substrate),
Platform, WCMS, and Process. Localization is an optional functional group; an
operation that requires an authoritative translation bundle must still reject
safely when its authority is unavailable. Optionality never means bypassing
security, validation, required references, or approval.

Use existing authorities only:

- package `requiredModules` and `nodics.extends` express genuine local
  implementation composition, not remote reachability or presentation policy;
- `activeModules` selects local ownership; configured endpoints do not activate
  remote modules locally;
- authenticated runtime leases and readiness observations describe availability;
- functional registration/activation and permissions govern Axis eligibility;
- module-owned workbench targets, action owners, providers, schemas and APIs
  describe which functionality actually needs another capability.

Do not introduce another dependency catalogue, configuration layer, availability
scheduler, loader, or browser-owned module list. Scope optional integration
behavior in its owning service/provider and project its existing capability
contract. A required call fails with a bounded error before an invalid mutation;
optional enrichment may return explicitly partial results only when its owning
contract permits that behavior. Never swallow a failed mutation as success.

Core activation data must be valid for the module's independent baseline use
case. Do not turn an optional integration into a whole-module prerequisite by
requiring its reference on every general-purpose record. For example, an online
Commerce point of service needs no physical Location; physical-place operations
must still enforce their genuine Location requirements. Projects strengthening
the effective schema must supply matching activation data through existing
schema and data layers, never fabricated references or disabled validators.

Preserve durable registration and business records across runtime loss and
recovery. Recompute availability from current observations rather than saving
temporary unavailability into provider defaults. Registration is still an
explicit administrative action, not an automatic consequence of installation.

Verification must cover absence, availability, loss, recovery, authorization,
later-layer customization and multi-instance behavior. Local supervision must
not turn a post-start runtime exit into a shutdown of unrelated processes;
startup validation and explicit operator shutdown remain separate contracts.

### Backend-Driven Axis Capability Visibility

Axis is a renderer, not a module catalogue. Left navigation, grouped menu
placement, workbench targets, backend workspaces, lifecycle actions, route
ownership, presentation hints, permissions, and capability content areas must
come from module-owned backend capability data.

A capability becomes visible in Axis only after the owning functional module is
registered, activated, live in an observed runtime, and authorized for the
employee. A frontend route may exist before activation as implementation
support, but it must not expose business functionality without the matching
authenticated backend capability item.

Functional modules own their capability metadata and their activation data.
Required startup/default records must be imported from module-owned
`data/manifest.json` `init` or `core` `DATA_RELEASE` sections during module
activation. For a functional module group, shared reference data belongs to the
business anchor module, normally the `*Core` child module. Leaf modules own only
their capability-local data.

Deployment configuration may disable a module-owned capability provider for a
runtime. It must not create navigation, workspaces, actions, or content-area
definitions. Axis must not implement fallback catalogues, local business
navigation constants, keyword grouping, or route/category inference to make
inactive capabilities visible.

BackOffice capability discovery consumes the effective contracts already owned
by target modules and Nodics System. Normalized hashes and snapshots are
observations, not editable authority; breaking candidates must not displace the
last safe active observation. Durable history must use ordinary Nodics-owned
persistence contracts. A revision-protected active-observation pointer, not a
process cache or editable catalogue, governs concurrent approval and rollback.

Runtime module claims must be bound to authenticated workload identity and a
specific runtime instance. Identity validation must not treat Profile's local
active-module list as authority for another runtime's module composition.

Deployment-specific BackOffice settings belong in the established `envs`
module-group hierarchy. Framework and capability modules must remain neutral to
named environments.

BackOffice availability is a freshness-bounded observation of target-owned
public readiness, not a second health authority. Missing or stale evidence is
unknown; aggregation must preserve multi-instance partial availability without
exposing raw target diagnostics.

Operational availability events must publish through the existing Nodics event
capability, only on normalized state changes, with low-disclosure runtime
coordinates and stable reason codes. Initial and unchanged results must be
governed to prevent restart or polling storms, and publication failure must not
block registration or module traffic.

BackOffice registry administration must read the owning lease store, bound all
filters and pagination, expose only client-safe projections, use distinct view
and refresh permissions, and invoke existing observers instead of creating a
parallel inventory or refresh mechanism.

Distributed lease cleanup must compare the scanned expiry coordinate inside an
atomic provider operation. Cache reconciliation may remove only ephemeral state
absent from active leases and must not weaken durable active or pending contract
retention.

BackOffice human administration and module self-registration are separate
identity domains. Administrative services must reject service tokens, require a
stable principal, enforce tenant consistency, retain action-specific route
permissions, and bound refresh throttling and idempotency state.

BackOffice probe pressure must be bounded independently of hosted module count.
Core performance evidence should enforce deterministic path and operation
budgets with sanitized timings, while deployment layers own environment-sized
distributed load thresholds.

BackOffice operational readiness may classify existing authoritative
diagnostics but must not become a second health, metrics, or topology authority.
Reusable defaults remain environment-neutral; deployment layers own distributed
store requirements, alert thresholds, secrets, and production load evidence.

## Source Of Truth

Behavior must come from Nodics source-of-truth artifacts:

- active module metadata and hierarchy;
- layered `config/properties.js`;
- tenant and request context;
- schema, route, search, interceptor, pipeline, event, job, import, and export
  definitions;
- loader-visible services, controllers, facades, and utilities;
- runtime governance records;
- tests and generated governance evidence.

Generated LLM context, documentation, and examples help developers understand
the platform, but they do not replace source definitions, configuration, tests,
and runtime governance as authority.

The root `package.json` is the only npm dependency installation authority.
Module `package.json` files are module metadata only and must not declare
`dependencies` or `devDependencies`. Dependency ownership, approved consumers,
and restricted imports are governed by root dependency-governance metadata and
focused tests, not duplicated package-version declarations in module manifests.

## Extension First

During partner work all supplied Framework, accelerator, tooling and frontend
sources are read-only. Partners can create modules and extend supported behavior
in their own repositories. A missing extension point is a requirement for the
Nodics owner. It never gives a partner permission to patch a dependency.

Apply this to commands, scripts, hooks, generators and tests as well as runtime
code and data. If a second project could use the supplied capability unchanged,
its execution belongs to the implementing owner. Keep only the project-specific
difference in the consuming project. Follow the
[partner extension and script contract](customer-project-mode-contract.md#partner-extension-and-script-ownership).

Use the standard extension surfaces first:

- `package.json.nodics` metadata for ownership and classification;
- `config/properties.js` for configurable values and policy defaults;
- schemas, routers, search indexes, interceptors, pipelines, events, jobs,
  import/export definitions, services, facades, and controllers for behavior;
- provider modules for databases, cache engines, search engines, messaging
  systems, storage, email, payment, AI, or infrastructure integrations;
- tests, module README files, AGENTS files, LLM contracts, and examples for
  proof and guidance.

If no extension point can safely express the requirement, document the missing
extension point and treat the work as framework-maintainer work.

## Strict Nodics Coding Principles

Implementation must follow these platform coding principles:

1. Understand before editing: identify the business outcome, actors, owning
   capability, owning module, module kind, public contracts, current
   implementation, configuration, consumers, extension points, tests, generated
   artifacts, and relevant documentation before writing code.
2. Capability ownership is mandatory: every behavior, rule, schema, data set,
   API, event, job, integration, and runtime decision has one authoritative
   owner. Consumers invoke or compose the owner's public contract; they do not
   duplicate logic or manipulate owned persistence directly.
3. Reuse, extend, then create: reuse existing capabilities first, customize or
   override through the layered hierarchy second, and create a new authority
   only after repository-backed evidence shows the existing owner cannot
   satisfy the requirement.
4. Classify variation at the [actual consumer](customer-config-classification-contract.md#startup-necessity-and-operational-ownership).
   Reuse existing authority before adding a configurable input. Preserve
   stable protocols, schema contracts and security invariants in code.
   Configuration keys remain environment-neutral; layers and runtime records
   change values for Local, QA, PROD and customer deployments. Do not introduce
   `.env` files as authored project configuration, and do not encode deployment
   classes such as `LOCAL` in property names. Credential-bearing values use
   logical credential references and the owning runtime configuration authority.
5. Keep layer responsibilities separate: routers declare transport and access
   metadata; controllers map requests; facades orchestrate policy boundaries;
   services own business behavior and provider-neutral abstractions; providers
   translate external protocols; pipelines/interceptors own ordered runtime
   steps; utilities stay stateless and non-authoritative.
6. Stay loader-visible: runtime services, controllers, facades, routers,
   schemas, pipelines, interceptors, events, jobs, data, and tests must live in
   the established Nodics paths and use the expected suffixes and registries.
7. Export runtime behavior as mergeable CommonJS object members, normally
   `module.exports = { methodName: function (...) {} }`, so later modules can
   override the smallest supported function without copying a whole file. Do
   not hide named behavioral helpers in top-level function declarations or
   top-level function/arrow variables; export and document them, and resolve
   internal calls through the effective object so member overrides remain
   active. Established `src/lib` constructor/class artifacts require a separate
   compatibility review before conversion.
8. Source definitions are authoritative for generated artifacts. Change
   schemas, routers, generation templates, metadata, or source definitions and
   regenerate; do not hand-edit generated output as source truth.
9. Root `package.json` is the only npm dependency installation authority.
   Module manifests retain their own package identity and version. Installed npm
   dependency versions belong to the root manifest and its lockfile.
10. Security, tenant isolation, privacy, auditability, data integrity,
    idempotency, observability, failure handling, rollback/recovery,
    compatibility, and release impact are design inputs, not afterthoughts.
11. Tests prove contracts and risk: include successful, rejected, boundary,
    failure/recovery, security/access, tenant isolation, idempotency,
    concurrency, integration, generated-artifact, and later-layer
    customization tests as applicable.
12. Documentation changes with behavior: update README guidance, AGENTS
    invariants, LLM contracts/examples, canonical documentation, and generated
    context when ownership, behavior, configuration, extension, security,
    operations, or validation changes.
13. Keep changes scoped, reviewable, and recoverable. Do not combine unrelated
    cleanup, formatting, generation, and behavior changes unless the governing
    change gate approves that scope.
14. Completion is evidence-based: report what changed, why it belongs there,
    how it is customized, what was tested, what was not tested, generated/docs
    impact, and residual risks.

## Loader Visibility

Runtime behavior must live where Nodics can discover, merge, and override it.

Keep runtime artifacts inside Nodics loader radar.

Services belong under `src/service/**/*Service.js`. Controllers belong under
`src/controller/**/*Controller.js`. Facades belong under
`src/facade/**/*Facade.js`. Routes belong in `src/router/routers.js`. Pipeline
definitions belong in `src/pipelines/pipelines.js`.

Runtime services, controllers, facades, and pipeline-support files must export
mergeable object members, normally:

```js
module.exports = {
    methodName: function (options) {
        return true;
    }
};
```

Do not hide overridable behavior in private closures, standalone exports, or
custom source folders when a later module must be able to replace one function.

Export runtime behavior as mergeable object members so a later-loaded customer
project module can override the smallest necessary function without modifying
out-of-the-box Nodics code.

## Runtime Knowledge Is Framework-Owned

Copilot Knowledge owns approved sources, fields and builds. Discover eligible
models through active module metadata. Domain access rules still apply.
Search owns separate indexes and queries. Follow the [Knowledge contract](../../../../../nodics.copilot/modules/copilotKnowledge/llm/contracts/runtime-knowledge-configuration-contract.md)
for empty first use, Axis administration and preservation of existing selections.

## Configuration Ownership

### Framework defaults, customer deltas

Every configurable Nodics property has one owner. The implementing framework
or accelerator module defines the property, its validation and its complete
reusable default in the module's `config/properties.js` and owner contracts.
This rule is mandatory for human developers, AI tools, and the templates and
generators they use.

Apply the [startup necessity and operational ownership check](customer-config-classification-contract.md#startup-necessity-and-operational-ownership)
before adding, retaining, or relocating a property. Derive reusable facts from
their existing source. Keep startup inputs and pre-access boundaries with the
framework owners. Manage post-start business choices through governed owner
records and APIs.

A retirement must stay retired across fresh setup, regeneration, reruns and
restore. Review the supported authoring and replay paths that can recreate
the value, and verify stale-input and repeat-run behavior through their
existing gates. Preserve approved records, immutable receipts and genuine
overrides. Record the current decision and supersede earlier instructions
to add the value. Apply the
[configuration retirement contract](customer-config-classification-contract.md#retiring-a-property-and-verifying-reruns).

Customer modules, environments, servers and nodes are override layers. Extend
the owner's property at the narrowest layer that needs a different value.
Place a capability-specific project override
in the active customer capability module, a shared deployment override in
the environment, a runtime-specific override in the server, and an
instance-specific override in the node. A project-wide value belongs in the
project layer where the owner contract permits it. Declare only the changed
leaves and inherit the rest. A missing owner default is a framework defect
to correct in the implementing module.

Keep customer properties declarative. Declare the override in the exported
object and use existing bindings when a value must reference another authority.
Resolve repeated topology and placement through the loader and capability
owners. Govern business approvals through their owner records. Apply the
[override authoring rule](customer-config-classification-contract.md#declarative-customer-overrides)
to file-local declarations and imported helpers.

The [database inheritance example](customer-config-classification-contract.md#database-inheritance-example)
shows the general pattern. The MongoDB module supplies reusable connection
defaults. A server with a separate database supplies only its database name
and any connection settings specific to that server. Modules admitted to
local persistence inherit the runtime default and can override their own
destination where required.

Apply this rule to every adapter. The provider-neutral capability owns
shared policy and the selection contract. Each implementing adapter defines
and validates its own reusable defaults, including handler wiring and
provider-specific settings, in its module. A runtime overrides only the
enablement, adapter selection or individual settings it intends to change.
Keep module availability, enablement and assignment to a consumer separate.
Inherit defaults through the active module hierarchy. When a split runtime
needs one setting from an inactive owner, bind the exact owner property through
nConfig at the consuming setting. For example, a browser API receiver can
select an accelerator’s storefront endpoint in its existing CORS policy.

Use [provider bindings by operation](customer-config-classification-contract.md#provider-bindings-by-operation)
for Cache, Copilot, Payment and other adapters. A shared transport cannot
choose another operation's provider or grant access to its data.
Prefer the established functional namespace such as `commerce.payment`.
Contributing modules keep their own registered identities.

Required deployment inputs retain owner-defined validation and a safe
unconfigured state. Keep credentials, customer identities, business
selections, governed records and runtime topology with their existing
authorities. Registration is not activation or authorization.

Apply the [mandatory default ownership gate](customer-config-classification-contract.md#mandatory-default-ownership-gate)
to every declaration, source fallback, generator and consumer. A publishable
schema identifies capability; framework owners supply its standard mechanics,
while deployment selection, governed approvals and exact-version checks remain
mandatory. A functional group or common helper must not become a catch-all owner.

`config/properties.js` is a runtime-property contribution, not a business
definition registry. It must not contain functions, navigation catalogues,
BackOffice capability definitions, localization messages, workflow
definitions, schemas, routes, or executable transformation logic. These belong
to their concrete owning services, schemas, routers, pipelines, or governed
data lifecycle. Runtime properties may select, enable, disable, limit, or tune
those authorities without reproducing their definitions.

Use clear namespaces for policy defaults, tooling command declarations,
discovery rules, provider settings, thresholds and governance gate data.

Before authoring a frontend or backend property, check whether the module
hierarchy, deployment metadata, or an existing resolved property already
supplies the behavior. Record that decision in the ownership review. Keep
one property path per policy and name it for the behavior or resource.

At every layer, resolve what the consumer already inherits before authoring
a value. Reuse those values and derive deployment facts through the existing
topology, module composition, bindings and registries. Use the environment,
server and node identities selected by nConfig. Declare a shared connection
once and reference it through existing property bindings. Add a new property
only when the existing owner contract cannot express a distinct input or
policy. The implementing owner defines it. Enforce security, authority and
qualification through their existing owner contracts. Verify the effective
settings with and without a deployment input, including later overrides.

Use selected server package metadata for static topology decisions and ordinary
properties for deployment overrides. Reuse an explicitly selected setup profile
to derive a capability's declared prerequisites. An eligible placement,
module manifest or inherited recipe can establish what is available. The
capability's own admission, qualification and authorization still decide use.

The [BackOffice reset example](customer-config-classification-contract.md#backoffice-reset-example)
applies this rule to changing target sets. BackOffice must derive reset targets
from eligible runtimes and their locally active modules. Use the selected
topology for completeness and authenticated leases for current availability.
nSystem's effective policy supplies eligibility and the approved model and
index scope. Revalidate the exact owner scope before dispatch.
Framework BackOffice owns the disabled default and operator authorization.
The customer contributes only an intentional Local opt-in or scope override.

The [setup observation example](customer-config-classification-contract.md#setup-observation-example)
applies the same rule to accelerator participation. Derive the calling
placement and active plan owner from the signed runtime scope and existing
topology. Reuse the approved plan bound to the selected preparation recipe
and preserve independent permission and exact-plan verification.

Completion requires classifying every remaining declaration in the agreed scope,
including consumer defaults and collection extensions. A preserved runtime snapshot
or an edit to every file does not prove property ownership. Never retain copied
defaults under a blanket policy-pin exception.

Every module must keep tooling command declarations, discovery rules, and governance gate data in module-owned `config/properties.js` so runtime, generator, and AI governance behavior can be discovered from the same module-owned source.

This layering rule applies to every property namespace. Do not treat
`apiExposure`, import/export, media management, provider settings, permission
names, limits, discovery flags, or tooling gates as special cases that may be
copied into server config by default. If a value is generally true for an
owning module, put it in that module. If a later layer changes it for a project
or runtime, put only that changed subtree in the later layer.

Do not introduce parallel config files such as `config/tooling.js`, standalone governance JSON, command registries, or hidden policy files when a
property subtree can own the data. A separate configuration artifact is valid
only when it has a distinct loader, schema, generator, or external override
contract, and that exception must be documented and tested.

## Generated Artifacts

Generated artifacts must be recreated from source definitions during build and
cleaned safely during clean.

Do not hand-maintain generated models, services, facades, controllers, routers,
OpenAPI output, tests, governance reports, or generated LLM context as source
of truth. If generated output is wrong, fix the source definition, regenerate,
and validate.

Every generated artifact should have a source definition, a regeneration path,
a clean path, and validation that detects stale or inconsistent output when
practical.

## Principal authority across local and remote calls

Grant permissions to authenticated people and service principals, directly or
through governed roles, groups and scope assignments. A token carries bounded
proof of that authority. Check its validity and current restrictions. A module
owns an operation and its permission vocabulary. Its presence, origin, network
location and ability to reach an endpoint confer no business rights.

Choose permissions by the effect of the command. Check the signed principal,
owner operation and exact resource on every path. Reserve
`profile.enterpriseAccess.assign` for offering, changing, restoring or
withdrawing a person's Enterprise rights. Check an administrator's identity
independently. A budget, delivery method, sender, service grant or recovery
status does not assign employee access.

The owner may return a scoped summary to an authorized reader. Protect exact
proposal inputs, confirmation and withdrawal with the same management checks.
For a standing service delegation, verify the human's authority to administer
the receiving runtime as well as the owner action. Never derive a service grant
from visibility, retry rights, module activation or the operator's membership
rights. Recheck the actor, Enterprise, receiver, subject, revision, revocation
and owner evidence at the write. A denial must survive recovery and replay.

Reserve `runtime.config.update` for a write through the runtime configuration
schema. Selecting an approved sender, authorizing an owner action or suspending
a capability changes an owner record. Start with the signed user, their
effective owner permissions and the exact business target. A receiver is a
deployment fact. Do not create a group to administer receivers. Reuse current
verified Platform authority within its partition for shared trust decisions
where a resource permission cannot cover the effect. Never confer full access
or configuration editing to unlock one task. Add a named owner permission
only for an independently delegable action missing from existing rights.
Use the same authority for routed and local writes. Axis must honor the owner's
read-only result and the owner must authorize each command again.

An Enterprise administrator may pause or resume an already approved activity
only within the active Enterprise and the owner's verified scope. Keep that
choice separate from appointing a service. Verify the service grant and the
business choice at use, including retries and deferred claims. A pause narrows
access. Resuming can never restore a withdrawn grant or change a caller,
Store owner, permission, phase or destination. Keep unrelated effects intact.

Reserve Sample import permission for the installer and its release checks.
Review the route, direct call, shared helpers, signed execution, owner data,
presentation and tests as one change. Check every caller of a shared guard
before replacing a permission. A shared guard must preserve domain ownership.

For the same principal, operation, record, Enterprise, tenant, publication,
business state and effective policy, require the same business authorization
locally and remotely. A deployment change may require different transport
evidence. Missing proof must stop the call without changing actor or trying a
more permissive path. Ownership, exposure, workload admission and record access
are separate checks.

1. **Person acting directly or through another module.** Keep the authenticated
   subject and effective scope through the owner decision. Use a credential
   accepted for that audience or verified, narrower delegation. An internal
   token alone cannot exercise the person's rights. A customer changing their
   own name cannot select someone else's record. An authorized administrator
   uses the appropriate scoped management operation, regardless of the caller.
2. **System performing an independent duty.** Check its own bounded authority
   and the business condition for that effect. A customer may submit an asset,
   a reviewer may approve it and an authorized settlement service may credit the
   beneficiary. Each act has its own authority. The reviewer gains no wallet
   permission and approval alone cannot replace settlement evidence.
3. **Continuation and recovery.** Bind the original decision, subject, target,
   version, beneficiary and effect identifier where applicable. Validate current
   authority for each new effect. Reconcile an existing result without repeating
   it. Preserve attribution to initiator, reviewer and executor without retaining
   credentials. A retry cannot restore withdrawn access.

For new or changed operations, trace a permitted and a denied case through both
supported placements. Include another subject, cross-Enterprise access, expired
or withdrawn authority and a missing actor. For work crossing a system boundary,
show the exact point where authority changes and the evidence required there.
A receiver that requires independent admission keeps that check even when
cohosted. Do not introduce parallel grants in deployment configuration, module
dependencies or Sample data.

### Service operations and the first assignment

Use the request the active client actually sends. Resolve the method, receiver,
publication and effective route from deployment metadata. Scope a shared API
to the requested operation or projection. Suppress a disabled consumer. Sort
copies of the resulting service module and permission lists by exact code
before signing or comparing scopes. Keep ranks out of owner declarations
and preserve module loading and Workflow execution order. Use the same pure
request builder at startup and at the call site. Keep activation and technical scope
separate from lifecycle hooks. Do not duplicate
a route list in a project, use a module name as an employee permission or
create a second permissions map for navigation.

A discovered request is a candidate for first use only. Profile owns current
assignments, revocation and issuance. Changing code or activating a module
cannot re-enroll a principal. Keep read, review, execution and recovery
distinct. A completed review may support one matching callback through the
owner's existing claim mechanism. It confers no general management right.

## Security And Governance

Security, access control, validation, audit, rollback, diagnostics, and test
coverage are platform contracts, not optional enhancements.

Profile owns standard bootstrap users, identity, access mechanics and runtime
assignments. Each implementing module owns its permission contributions and the
business-area access definitions for its capability; contribute them through the
existing Profile contracts. Profile is not a catch-all owner for every domain's
permission catalogue. Standard bootstrap/access must work without Circa, Agora or
any optional Kickoff demo identities, accounts or assignments.

Axis presents access as **business area + No access / View / Edit / Full control +
Scope**. Profile resolves effective assignments and scope, and the implementing
backend owner enforces every operation. Axis neither invents permissions nor
becomes an alternative assignment authority. Scope bounds the permitted records
and business context; an access level cannot widen tenant or enterprise authority.
Full control remains subject to explicit approval permissions and workflow,
ledger/financial command rules, simulation enablement and qualification, tenant
isolation, lifecycle and audit. It never grants an approval, ledger, simulation or
tenant bypass. Exact business-level mappings and runtime assignment contracts
belong to Profile and the contributing owners, not reference role packs.

Verify ordinary levels through actual owner commands, not only catalogue or
assignment tests. Business screens must use capability-owned, scoped operations
through the existing Workbench contracts; do not solve inaccessible screens by
adding generic schema administration or broad operator memberships. Scope must
bind privileged persistence reads and writes, including analytics and provider
readback. View never inherits a legacy write route. Full control must name the
additional supported business operations, not pretend immutable records allow
deletion or grant unrelated publishing/financial authority.

Demo identities/accounts/assignments are optional, explicitly selected Kickoff
data. Selecting a complete demo may require its declared fixtures, but those are
not prerequisites for framework bootstrap, access administration or documentation.
Documentation and business releases remain independently selected and governed;
neither documentation publication nor demo composition alone grants access or
activates business data. Preserve historical evidence without treating it as current grants
or permission to replay imports or mutate a live installation.

Approval authority follows effective access rights. A user with the required
submission and approval permissions may perform both actions, including on the
same request. Do not infer a separation-of-users restriction from requester
metadata. Administrators use their granted rights, not a hardcoded login-name
exception. Preserve authenticated tenant/enterprise scope, lifecycle validation,
native requester and decision-actor provenance, and audit for every operation.

For every data owner, an authenticated employee's effective permission for the
requested import or publication, within the selected Enterprise and receiver,
supplies the human authority for that operation. A customer project must never
have to import a second policy that repeats that permission. Use the item's
existing lifecycle for submission, review and publication. A workflow continuing
a human decision must bind the exact item, revision, Enterprise and decision
to the verified actor. A runtime acting independently or across Enterprises
requires its own scoped authority. Importing a record that posts funds or
changes access must satisfy the existing permission for that distinct effect.

Every meaningful behavior change must consider:

- authentication and authorization;
- tenant and customer isolation;
- route permissions and schema access policies;
- validation and error behavior;
- audit, diagnostics, correlation, and sanitized observability;
- rollback or recovery where applicable;
- default behavior and later-layer override behavior;
- generated artifact lifecycle;
- documentation and LLM context impact.

New code must preserve multi-tenancy, modular deployment, runtime
configurability, traceability, and customization through the hierarchy.
Compatibility must be treated as a governed release concern. During the current
pre-production modernization phase, choose clean best-principle implementations
over compatibility shims unless the owner explicitly asks for a compatibility
path.

## Human And AI Equality

Human developers and AI tools follow the same principles. AI tools do not get a
shortcut around Nodics structure, and human developers do not get a shortcut
around AI-facing contracts.

Both must identify the owning capability, choose the correct layer, use
loader-visible source paths, keep configuration layered, preserve generated
artifact ownership, update documentation, and prove behavior through focused
tests.

Documentation changes follow the same source-versus-generated discipline as
runtime code. Every implemented backend module, customer backend, frontend
application, and reusable project updates granular canonical documentation
records in the owning module’s CMS content pack. Its manifest and checksum
evidence are derived through the existing tooling. The CMS records are authored
source, as specified in the [documentation impact contract](documentation-impact-contract.md#project-documentation-content-pack-contract). Legacy
README/docs guidance is retired only after a migration register and automated
detail-preservation gates prove that its substantive knowledge is available
through the canonical rendered documentation.

The documentation thumb rule is customization without framework modification.
Every implemented functionality must teach partners, developers, and AI tools
how to use the supported later-loaded extension point, provide the smallest
working project-owned example, identify preserved contracts and prohibited
bypasses, and name the tests that prove the customization. Documentation that
describes behavior without its safe customization path is incomplete.

## Change Acceptance Contract

This contract applies to every modification and every new source file. A change
is not complete merely because its default implementation works.

Use `contracts/developer-implementation-contract.md` when deciding where a
feature belongs, which extension point should own it, and how human developers
or AI tools should guide implementation without bypassing Nodics module,
generated-layer, tenant, data, security, runtime-governance, release, or
documentation contracts.

Every change must:

- follow established Nodics module, loader, registry, schema, service, facade,
  controller, router, pipeline, interceptor, validator, data, configuration,
  and runtime-governance patterns;
- avoid parallel mechanisms when an existing extension mechanism owns the
  capability;
- resolve implementation choices from the effective active module hierarchy,
  layered configuration, tenant/request context, source definitions, and
  governed runtime state;
- keep runtime artifacts inside Nodics loader radar and use mergeable CommonJS
  object-member exports for overridable behavior;
- derive generated artifacts from source definitions and regenerate them
  through the governed build/generation path;
- document purpose, owner, layer, extension path, inputs/outputs, side effects,
  failure behavior, and exported methods for every new source file;
- apply the [documentation impact decision](documentation-impact-contract.md#impact-decision)
  to all affected audiences, source definitions, help and generated outputs.
  Preserve the full documentation requirements for capability acceptance.

- include positive, negative, security/access, tenant, data, failure/recovery,
  and traceability tests as applicable;
- include an override/customization test for every new or changed extension
  point, proving that a later-loaded customer project module can change the
  behavior without modifying out-of-the-box Nodics code;
- record any uncovered risks or missing evidence in the same change assessment.

Code review must reject a change whose customization path is absent, undocumented, or untested.

## Verification before push and promotion

Human contributors and AI tools must follow the [testing and release contract](testing-and-release-contract.md#git-verification-and-promotion) for every repository they change.

1. Change implementation, consumers, fixtures, generated contracts and documentation together. A change is incomplete while any affected consumer still expects the previous behavior.
2. Trace the affected owners and dependents before editing. Include moved and removed configuration, generated route exposure, access checks, records, failure paths and cross-repository pins. Verify effective behavior through the owner.
3. Keep dependency decisions with the consuming package. Review manifest and lock changes, production audits and affected APIs on supported Node versions. Tools with no dependencies stay dependency-free until a lock and audit are provided.
4. Use the same verification commands locally and in CI. A plan, selected tests or a working directory with existing dependencies cannot certify the candidate commit.
5. Install the nTooling pre-push check in each contributing checkout. Block a push on failure. Fix the cause and run again.
6. Promote only the exact remote development commit after successful GitHub verification. Missing, unrelated, failed, skipped or superseded evidence cannot authorize promotion. Never push development and master together.
7. Audit locked production dependencies on a schedule even when no code changed. The dependency owner must investigate new advisories and verify the resolution.
8. Preserve guardrails. Never expose private operations, restore redundant customer settings, relax identity checks, omit required tests, suppress advisories or bypass Git hooks to make a check green.

## Publication-Aware Authoring

Classify publication at the effective schema boundary, not by a module name,
server name, `revision`, or `versionId`. The existing
`backoffice.mutationPolicy.publishRequired`/`lifecycle: 'PUBLISHABLE'` declares
source authoring intent. The existing runtime `runtimeRole.publication` determines
whether that source is Staged. Missing authority must not enable authoring.

Axis lists publishable source schemas from Staged by default. Generic Workbench
and generated HTTP CRUD must reject mutations on other runtimes, including bulk
and nested requests. Publication-owned projections, pointers, receipts, and
outboxes are read-only to generic authoring; their owning services retain writes.
Operational schemas in the same module retain their declared authority. nPublish
and its domain owners remain responsible for approval, activation, withdrawal,
and rollback. A raw Online source collection is not a Published view: that view
must read the owning domain's active publication projection.

Do not add an Axis-only schema classification registry or another configuration
layer. Project extensions use effective schema fragments and existing runtime
role contributions, retaining backend enforcement and tenant/access checks.

## Technical Concurrency Ownership

Technical edit counters are not business versions, publication revisions, or
release versions. For explicitly managed schemas, generated nDatabase CRUD owns
counter initialization and atomic increments. Callers retain the original read
token; they never calculate the next counter. Missing/stale tokens must not
be replaced by a fresh read followed by an unconditional overwrite. No-op writes
must not advance managed counters or emit mutation effects.

Use the existing effective `backoffice.concurrency` schema contract with
`managed: true`; do not add a separate revision configuration layer. Audit every
domain writer before opting in. Domain-owned counters and versioned providers
retain their existing authority. nImport prepares original tokens for managed
`saveAll` imports, so module data files omit technical counters, while immutable
release checks, authorization, tenant scope, and nPublish remain unchanged.

## Module-Owned UI Contributions

Keep business ownership with the contributor. Follow the
[module-owned UI contribution contract](module-owned-ui-contribution-contract.md)
for visual placement and the authenticated BackOffice registry for availability.
Axis renders the resulting workspace. The owner authorizes every operation.

## Completion Rule

A change is complete only when behavior, configuration, generated artifacts,
tests, public documentation, module README guidance, AGENTS guidance, LLM
contracts/examples, and generated LLM context are consistent for the affected
capability.

Every corrective batch must apply
[Corrective Changes And Recurrence Prevention](ai-coding-and-customization-contract.md#corrective-changes-and-recurrence-prevention).
Update the relevant principle or contract and its discoverable owner guidance
alongside the correction; do not defer durable lessons until the entire refactor
finishes. Existing unresolved violations remain explicitly open.

## Server Generation And Lifecycle Completion

The selected server owns generated services, facades, controllers and tests.
Build its effective framework-plus-project schema and template composition; its
nodes share that generated set. Load generated definitions before authored module
contributions, once, and exclude generated folders from authored scans. Clean and
failed-build cleanup affect only that server's generated output. Do not recreate
missing generated services through a second runtime implementation; require a
rebuild. Framework repository validation uses its own tooling composition derived
from workspace runtime metadata, independent from customer build selection.

Await each required pre-script, post-script and module lifecycle hook. Preserve
contribution order and the original error; stop dependent work after failure.
A returned promise is part of the lifecycle contract, not background work.

## Source Identity And Activation Evidence

Merge data definitions by stable exported key within the corresponding dataset
and owning target. Business fields such as `code` do not choose source identity;
import headers retain database operation/query authority. Later arrays replace
source arrays. Release checksums and immutable deltas remain governed by nImport.
Use keyed selection for independently overridable provider collections; keep
explicit false removals and valid zero/false values meaningful.

Required activation data is complete only after the owning importer confirms it.
A running import, empty response or non-executable plan is not completion. Block
activation until every required release is confirmed current and the existing
runtime/readiness and catalogue-revision checks still pass.

Startup returns its completion promise. A required initialization failure keeps
readiness closed and invokes the existing lifecycle owner to drain and close
acquired resources before propagating the original error. Cleanup failures are
reported separately and must not replace that error. Resource owners register
cleanup before opening resources. Await tenant search and job initialization;
Cron owns recurring scheduling. Do not leave startup retry loops or untracked
periodic work running after startup has failed.

Versioned JS data composition uses current lower sources for matching dataset
and target definitions, then selects only keys authored by the executing delta.
Source inheritance is not permission to replay other previously installed rows.
Apply each version directory in module-index order before the next version.
Evaluate Init deltas on every startup; skip completed releases and reject edited
same-version startup content, including mutable development baselines.

Capability-owned initialization and maintenance declarations remain with their
owning modules. Select categories and destinations through the existing nImport
release policy; select reset inventories through nSystem's existing configuration.
An inventory is not authorization, enablement or permission to discover and reset
all runtime data. Deployment policy retains explicit scope and confirmation.

Reusable tooling reads application names, documentation publication identities,
frontend choices and deployment targets from owning metadata. Application-specific
acceptance journeys, sample media seeding and release qualification compositions
belong to the application and use the existing project-script command contract.
Do not place those application policies in framework-wide default aliases.


nRouter owns browser-origin construction and the CORS admission policy. Each
application or accelerator owns its endpoint defaults and declares the intended
browser API receivers once.
Derive their exact admission from the installed application selection and
declared deployment graph. Deployments declare only intentional differences
through `httpHardening.cors`. Frontend
commands, paths, readiness and UI tests belong to their independent applications.
A permitted origin is an API security policy, not a frontend lifecycle dependency.
Preserve denials when configured addresses change; never trust request hosts.

Apply the mandatory configuration ownership restrictions in
`nodics.foundation/modules/nSetup/llm/contracts/customer-config-classification-contract.md`.
Local provider defaults and property contracts are framework-owned; customer
layers declare only explicit values overriding those framework-defined defaults.
No customer property definition, copied default, environment descriptor,
copied secret, or duplicate endpoint/authentication authority may be introduced
by code or generators.


Backend startup, readiness and API acceptance must work without any frontend
repository or running frontend server. Do not declare frontend launch commands,
paths, lifecycle or UI tests in backend properties or backend acceptance runners.
Frontend applications own their servers, outage/retry presentation, and frontend
tests. Backend CORS and browser-session contracts are tested through APIs using
explicit security policy; they do not confer frontend lifecycle ownership.

Before retrying any uncertain preparation step, ask the owner for the
original outcome under the initiating identity and exact version. Follow
[Media’s upload checks](../../../../../nodics.wcms/modules/media/llm/contracts/media-lifecycle-contracts.md#application-preparation-retries)
for assets. An inspection grants no new authority.
