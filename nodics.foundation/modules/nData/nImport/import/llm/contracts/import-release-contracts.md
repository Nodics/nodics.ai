# import AI Contracts

Import headers may supply groups for the internal bootstrap path. System, local and remote header preparation use the authenticated caller’s exact groups whenever caller context is present. An HTTP request or authenticated identity without a group list receives an empty group list. Each prepared header receives its own copy.

## Tenant startup receipts

`dataInstallation` and `importRun` models are prepared in every active tenant,
including tenants created after startup. Release planning, fenced installation
claims and history use the original request tenant and its own database models;
never fall back to the default tenant to conceal a missing model. The
`importDefinition` catalogue retains its explicit default-tenant restriction.
This model availability neither grants import permission nor broadens header
tenant selection. Enterprise preparation must await model construction before
Init planning and retain existing receipts on partial preparation failures.

## Sample Import Operator setup

The secured Platform commands `POST /init/sample-operator/validate` and
`POST /init/sample-operator/install` accept only `enterpriseCode` and
`expectedVersion`. Require the normal validate or Init install permission and
fresh Profile catalogue administrator authority in the original authority
partition. Resolve the selected active business enterprise through Profile and
require its live runtime readiness. The validated tenant becomes the release
destination while the initiating principal and signed context remain intact.

The only selectable root is the owner-defined `import:specialAccessGroups`
Init release. The normal release owner resolves and checks its pinned dependency
graph and receipts. The command does not install authority-partition role or
permission definitions, assign any employee, accept a tenant override, replay a
CURRENT release, or activate sample import itself. Existing tenant-bound release
commands continue to use the signed caller tenant.

The sibling Platform commands `POST /init/tenant-groups/validate` and
`POST /init/tenant-groups/install` also accept the exact `releaseCode`. The same
Profile authority resolves the active enterprise. The explicit Init plan may
write only insert-only `profile.userGroup` reference records in that tenant.
Default prerequisites must already have matching receipts. Profile separately
governs employee assignments, and unavailable tenant groups are excluded from
the employee's business access choices.

For a read-only Staged source schema, its owner may select
`dataRelease.stagedSourceWriterGroups` alongside `stagedSourceOperation: "saveAll"`.
Admission requires the complete source seal, a claimed installation, exact
in-memory run and header, the canonical generated service, and the group in
both the authorized operator and the finalized model request. Generated write
checks may use that authority only for the matching tenant and schema while
the selected operation is awaited. It grants no generic schema access.

## Custom installer preflight

The existing secured `/init/validate` controller/facade path calls
`DefaultDataReleaseService.preflight`. For every selected custom release,
including CURRENT receipts, `preflightContributions` resolves the installer from
`data.dataReleases.installers` and calls its read-only `preflightContribution`
with the nImport-qualified descriptor and original authorized principal/tenant.
Missing hooks or malformed results fail closed. Neither request bodies nor
HTTP clients select a provider or supply trusted contribution provenance.
The hook must never install, write receipts, acquire elevated auth or change
configuration. Normal release discovery, destination and checksum guards run first.

An installer that requires proof of a claimed release may check
`isContributionExecution(request, installer)`. The check applies to the exact
awaited installer request, its original authenticated context and the claimed
tenant. Direct dispatch, copied requests and completed calls confer no claim.
The contribution owner still verifies its own actor, target and effect authority.

Results appear in `data.contributionPlans`; `data.validation.ready` is true only
when every selected custom installer returns `ready: true`. Standard releases
retain their existing metadata/composition preflight. Release-level dry-run counts
and CURRENT receipts do not override a blocked owner plan. Process supplies
verified immutable evidence before transition approval, with a blocker instead
of an authorized plan; exact transition configuration remains its only authority.
Corrupt evidence and unexpected read failures reject preflight. Installation
continues through the existing `/init/install` authority and rechecks owner policy.
No new endpoint, acceptance installer or runtime service dispatcher is introduced.
`test/dataReleaseContributionPreflight.test.js` exercises the actual controller,
facade, release discovery and Process planner with isolated generated read ports;
it does not claim live HTTP authorization or installation acceptance.

## Custom contribution payloads

`await DefaultDataReleaseService.readContributionPayload(contribution,
installerCode, payloadName)` returns fresh detached JSON for one explicitly
declared payload in a custom DATA_RELEASE. The owning installer supplies fixed
installer and `.json` basename arguments. HTTP request paths and file lists
never establish authority. The contribution must exactly match the currently
discovered release code, module, section, type, source root, version, checksum,
installer, destination, environment scope, lifecycle, selection policy and owning
domain. Existing discovery selectors,
type policy, lifecycle validation and destination APIs remain authoritative.

The reader checks canonical owner/data/source containment before discovery,
rejects symlinks, nonregular files, traversal, missing declarations and ambiguous
payload basenames, then rechecks selected file membership, manifest bytes and every
declared file's aggregate SHA-256 checksum before JSON parsing. Parser and
filesystem failures return bounded `ERR_IMP_00003` text without paths or payload
fragments. The JSON payload is never required as executable code. No importer,
receipt or registry is created. Owner services retain instruction limits and all
business validation.

An owner may accept a version 1 payload with one `tenant` or a version 2
payload with a bounded, explicit `tenants` list. `matchesContributionTenant`
checks a single tenant already established by the original signed operator.
The list never schedules work in another tenant. Each tenant independently
selects the exact release and retains its own receipt. Scope entries, receiver
placement and the required permissions remain subject to the installer.

`data.dataReleases.maximumContributionPayloadBytes` defaults to 1048576 bytes
per selected file, including metadata; `maximumContributionBytes` defaults to
8388608 bytes for the selected declared files plus their identity manifest.
Unrelated source-root files and assets are not snapshotted or charged to either
limit. Later layers may change these positive integer bounds. Planning, source
inspection and contribution reads reject explicitly malformed bounds before
dispatch. Detached reads inherit the numeric limits from nImport. Startup
receipt review requires its loaded module-count limit. File count uses
the existing `maximumFilesPerRelease`; selected paths have bounded depth.
Independent partner coverage lives in `test/dataReleaseContributionPayload.test.js`,
including a 200 KB payload, forged metadata, changed non-payload bytes, symlinks,
drift, malformed JSON and tightened/extended limits. These are offline source
tests, not live import or provider acceptance.

## Strict installed migration evidence

The [installed migration journal contract](installed-migration-journal.md)
defines the internal fail-closed `importRun` extension, immutable aggregate plans,
atomic checkpoint API, stopped-worker recovery and offline provider binding.
Ordinary `recordRun` remains best-effort and cannot write the reserved namespace.

## Retained source roots

Fresh setup selects active sections. No historical directory, receipt
conversion or header reconstruction is required. When retained evidence
is declared, discovery must still validate it and exclude it from ordinary
selection. See [operator recovery](#historical-source-verification) for the
exact checks. Pre-release authoring conventions do not affect eligibility.

## Explicit release selection

### From an owner manifest to execution

Discover ordinary releases from the selected modules and their manifests.
Missing optional modules contribute nothing. Keep explicit prerequisites,
receiver admission and required members of a selected recipe mandatory.
Catalogue discovery needs no reviewed run, test history or acceptance fixture.

1. Discover the selected owner's manifest section and exact prerequisites.
   Use its identity, data type, version, checksum and selection policy. Keep
   independent content-pack and contribution contracts intact.
2. Direct selection names the release. A guided recipe selects owner references
   and supplies intentional order, presentation and trigger choices. Expand
   selected blocks before planning. A profile cannot define a second release,
   alter its pins or silently opt a user into an EXPLICIT Sample.
3. Resolve the destination from the admitted module or schema owner and
   publication context. Where a role constraint applies, verify it on that
   receiver. A role label alone cannot choose the destination. Keep publishable
   sources on Staged and preserve the Online import denial.
4. On either path use the same nImport planning and execution checks for the
   same selection. Verify the signed actor, Enterprise and tenant, type-specific
   permissions, receiver, dependencies and expected release evidence again at
   execution. A missing prerequisite, changed pin or wrong destination blocks
   the affected operation. Keep the original receipt for continuation.
5. An import establishes only its recorded effects. Assignment, Workflow review,
   activation and publication follow the existing owner commands when required.
   Keep application choices in their owners' recipes.

### Process definition selection

On the operational Process receiver an employee may select an exact deployed
owner's Init Workflow definition through the typed Init validate or install
route. nImport verifies the original employee bearer, Enterprise, tenant,
effective route and selected codes. Before writing it rechecks the install
permission, live bearer, owner, release version, checksum and destination.
Workflow checks its effective lifecycle permissions for the actual change:
creating a definition needs create and publish, and revising one needs update
and publish. An already-current definition has no lifecycle write. The
definition's graph and existing ownership-transition checks still apply.

For an explicitly selected inactive Init schedule, the signed employee also
needs the owner's draft creation rights. Recheck the same release, actor,
destination, effective action scope and owner review at the insert boundary.
Only that run may pass the reviewed rows to the original insert-only operation.
The normal import acknowledgement must confirm all rows. The
[Cron draft contract](../../../../../../../nodics.process/modules/cronjob/llm/contracts/inactive-schedule-drafts.md#recheck-the-owner-trigger)
defines the receipt and separate activation. No actor comes from the manifest.

Remote action execution has independent authority. Importing a definition
creates no action grant, scheduler, trigger or employee permission. Implicit
startup selections, Cron/trigger contributions, recovery and exact remote
owner definitions outside the deployed catalogue keep their existing owner
admission. Privileged installers use their own signed paths. An explicit
selection remains explicit on every destination, including operator retries.
The controller route contract exercises the actual CMS definition with the
Workflow graph and nRouter rights. Workflow's definition-contribution tests
cover denied creation and updates, successful publication and current replay.

Owner readiness callers with an exact aggregate module/section pin may use
`discoverManifestRelease(reference, dataType)`. It admits only active owners or
explicitly selected contribution sections and reuses fresh aggregate validation
and the normal source inspector on every invocation. It does not scan unrelated
owners, enable optional modules, retain authority results, or execute an import.
Destination, exact version/checksum and receipt checks remain with the caller's
existing owner contract. Full catalogue discovery remains unchanged.

Optional operational Init releases may declare `selectionPolicy: "EXPLICIT"`
in their DATA_RELEASE section. nImport validates this metadata independently of
publication policy; only `DEFAULT` and `EXPLICIT` are accepted. Omission retains
the existing default installation behavior. Non-publishable releases still use
`initialPublicationPolicy: "NONE"`; do not substitute publication semantics for
installation selection.

An EXPLICIT release remains discoverable and its selection policy is included
in the catalogue. It is excluded from ordinary startup root selection, implicit
initialization profile steps, unqualified plans and legacy module-wide selection.
Operators must name its exact `releaseCodes` entry, directly or in a selected
initialization profile, unless a selected release pins it as a prerequisite below.
That selection still requires the existing destination-owner, environment, tenant,
permission, checksum, version and lifecycle checks. Discovery or selection does
not confer contribution migration authority.

An owner can declare `nodics.initializationProfiles: true` in its package
metadata and define profiles in its aggregate data manifest.
`initializationProfiles` contains named adoptions and display overrides.
`initializationProfileTemplates` contains the label, description, completion
message and ordered release steps. A declaration names either its own template
or an exact `moduleName:templateCode` from one installed owner. Use this metadata
for a data recipe with no new payload files. Keep release operands and
prerequisite sections intact when moving an existing selection.

Declarations without a receiver use the current canonical Operational Profile
receiver. Only an active capability on that receiver can declare
`startup: true` or `includeAccessDefinitions: true`. The startup plan derives applicability from
the deployed Init release owners, including the prerequisites in the recipe.
Startup still validates exact release codes, versions, checksums, destination,
tenant and installed receipts using nImport. A declared startup root that cannot
be discovered or admitted fails explicitly. A Sample can supply guided wording
and select a template for an authorized operator. It cannot select startup or
peer catalogue discovery.

For an operator-only profile, the manifest may name an exact
`receiver: { moduleName, publication }` resolved from the deployment graph.
The implementing module must be active at that unique receiver. An inactive
source can offer its guided recipe there only when its own exact release roots
are already included in the receiver's release contribution. Discovery, release
validation, tenant scope and operator permissions still use the ordinary nImport
path. Use `stepDefaults: "foundation"` to inherit the existing Init/Core
catalogue steps. An active Sample can append one operator-only step through
`sampleReleases` containing its own exact `EXPLICIT` Sample sections.
The application owner selects that recipe outside the executor.

An existing nonempty `data.dataReleases.types.init.startupProfileSelections`
list remains an explicit override with an exact `environmentCode`, `serverCode`
and non-empty `profileCodes` list. Coordinates must be unique. nImport accepts
only Init steps at startup. Use `initializationProfiles.<code>.enabled: false`
to disable an inherited manifest-owned plan. Keep these execution controls with
nImport and retain existing narrowed, inactive or revoked records under their
owning release operation.

Exact startup-profile selection also admits an already-discovered inactive data
contribution; it does not require that capability's executable code to be active
on the destination. Its declared headers must still resolve admitted active
module/schema owners through the normal destination and planning checks. Only
the exact selected release is eligible: neighboring inactive releases are not
automatic roots, and source discovery allowlists remain authoritative. This
supports tenant-local reference definitions owned by another capability without
runtime activation, caller tenant selectors or a separate initializer.

An Init header may invoke Profile's `adoptRuntimeServiceScopesAll` only for the
authority-partition Employee schema and only while the privately bound release
operation is active. This is not general Employee import authority: the Profile
owner validates exact expected and desired permission lists and performs the
generated credential update. Customer projects own only their reviewed release
records and exact startup-profile selection.

nService projects EXPLICIT releases as `required: false`, `trigger: "USER"`.
Other required Init/Core packages keep their existing activation contract. The
metadata does not reroute an optional package to another runtime: use the
destination owner's explicit nImport selection. `test/dataReleaseSelectionPolicy.test.js`
covers these contracts using isolated persistence ports and the actual discovery,
plan, startup and profile builders, including explicit runtime startup selection.
It performs no installed-data mutation.

## Exact release prerequisites

Operation responses include a content-free `selection` contract (version 1)
from the validated prepared plan: canonical `requestedReleaseCodes` plus
same-tenant prerequisite identities (`releaseCode`, `moduleName`, `dataType`,
`version`, `checksum`). Caller-supplied membership is never echoed or trusted.
The snapshot survives executable-plan filtering: validation returns the complete
plan, while installation may return only completed releases after CURRENT skips.
This metadata changes neither response release status nor execution scope; it
is correlation evidence, not an execution grant or installed qualification.
Foreign-partition receipt-only references remain outside executable membership.
Clients match the exact original selected roots and their immutable identities,
accept additional returned releases only against these owner-defined identities,
and refuse duplicates, changed scope, missing roots or undeclared extras. They
must not discover or order prerequisites. Without this versioned metadata,
legacy responses still require the exact selected release set.


The existing `DefaultDataReleaseService` owns dependency planning and execution;
there is no identity loader, startup script, direct persistence adapter or second
receipt journal. An aggregate DATA_RELEASE section may declare `prerequisites`.
The following example illustrates a **future** dependency after release.
Use the version and checksum from the selected owner section, including
version zero when declared. Never infer a version from a source directory.

```json
{
  "prerequisites": [{
    "moduleName": "exampleCapability",
    "sectionCode": "permissionCatalogue",
    "version": "0.0.1",
    "checksum": "<exact 64-character lowercase SHA-256 from release discovery>"
  }]
}
```

Each edge has these four required fields and optionally `partition: "DEFAULT"`.
Each prerequisite requires an exact numeric version and SHA-256. The same checks apply to version zero and later versions. Only the declared partition is eligible. Missing owners/sections, malformed references, duplicate
edges, conflicting pins, cycles, changed sources, incompatible destinations and
graphs exceeding `maximumModulesPerRun` reject before any receipt or row write.
Dependencies must have the same data type as the parent. Thus Init can never
pull Core, Sample or documentation into startup. HTTP bodies cannot declare
dependencies. Existing route permissions and owner-side row authorization apply.

An exact reference resolves the installed module descriptor through
`NODICS.getRawModule`, falling back when absent to nConfig's synchronous
`UTILS.resolveInstalledSourceDescriptor(moduleName)`, then the existing aggregate
manifest inspector. The fallback applies only to explicit prerequisite edges,
not catalogue-wide discovery or caller-provided paths. It supports restricted
runtime roots without expanding the active or raw module registries. Missing,
ambiguous or malformed installed metadata fails closed through nConfig.

An absent owner's exact version/checksum-qualified release receives a private
source binding. nImport preserves that binding through planned releases,
source-only composition and import request projections, rechecking canonical
metadata and bytes before target validation, headers, file filtering and dispatch.
Copies or serialized descriptors cannot recover source authority, and unavailable
governed sources fail rather than silently dropping files. This binding is not
installation authority: existing destination, partition, receipt, target admission
and row-operation checks still apply. Lower source-only composition supplies
inherited fields but only selected delta keys reach persistence. No caller path,
configuration or schema activation is accepted by this resolution path.

Only the named section is selected. Runtime code is not activated and sibling
sections are not selected. Inactive custom installers
retain their existing explicit contribution qualification; dependencies do not
grant custom installer authority. Standard headers may target the active
authority owner, such as Profile, while their data remains capability-owned.

The prerequisite list is normalized in field order `moduleName`, `sectionCode`,
`version`, `checksum`, and `partition` last when present, preserving list order. Nonempty lists extend the existing
file-map checksum input with `|prerequisites:` plus that canonical JSON. Releases
without dependencies retain their original checksum algorithm and receipt keys.
Manifest generation must resolve leaves before parents; do not hand-edit hashes
or change installed release bytes. Changed dependency graphs need successors.

Planning topologically orders dependencies before dependents, deduplicating shared
dependencies by resolved partition plus release identity. Preflight validates the full graph, header target admission and
source composition without calling row import operations. In particular, Profile
permission/group/role reference validation belongs to its row operations, after
the prerequisite rows have persisted, not to a preflight fallback that permits
unknown permissions. The Profile bootstrap graph pins all 57 current bootstrap
permission catalogues and five additional permission-definition releases in the
default partition. Only `profile:accessGroups` and `config:accessGroups` are
bootstrap group prerequisites. Select additional owner groups and enterprise
roles explicitly in the capability setup plan. Their exact prerequisites order
permission and parent-group installation before dependent definitions.

An omitted partition inherits the dependent node's partition. `DEFAULT` resolves
only through the effective framework `defaultTenant`. When this is the requested
tenant, ordinary ordered installation remains unchanged. Otherwise the dependency
and its transitive closure are read-only references: every node requires an exact
CURRENT receipt in its resolved partition and the current environment. No foreign
import, receipt claim, copied receipt, zero-work success or repair is permitted.
Its unqualified group dependencies therefore reference default-partition groups;
the same group release may independently execute for the business tenant through
an inherited edge. Both nodes count toward the bounded graph limit.

Preflight and every subsequent dependent claim check the entire foreign receipt
closure. Missing, RUNNING, FAILED, version-drifted or checksum-drifted receipts
stop execution. An operator must separately complete the default-partition graph;
`forceCurrent` cannot execute a reference. Existing default receipts remain
unchanged. Canonical source/pin validation covers both executable and reference
nodes, while target admission and import composition apply only to executable
nodes. Responses expose foreign nodes separately as `referenceReleases` with
`tenant`, `referenceOnly: true` and `status: "CURRENT"`; these are not installations
performed by the operation. Public request fields cannot select partitions or
declare dependencies. Adding partition metadata changes the parent's checksum
and must follow existing immutable successor rules.

Startup's existing awaited `installStartupReleases` path selects default Init
roots and resolves their exact dependencies. Only a fresh owner installation may
bootstrap a new graph automatically. An existing Init receipt for a dependent
owner with a changed parent or unmet dependency fails closed for operator-selected
migration. It does not rewrite old receipts, infer that deleted authority needs
repair, or recreate missing assignments. A CURRENT graph skips execution. A new
parent does not force replay of CURRENT dependencies, even with `forceCurrent`.
For every manifest version, a completed receipt pins the source checksum. An
ordinary import rejects different bytes at that version. The existing explicit
recovery path checks its owner evidence, tenant, source and receipt revision
before claiming an unchanged release for replay.

A destination-admitted custom installer may expose `startupTenant()` for a
single-tenant Init root. It resolves applicability and the exact owner tenant
before startup loads receipts or builds a plan for the root. A valid tenant
includes the root only in that tenant. An explicit `null` from a resolved,
non-applicable receiving composition excludes the root from startup selection.
A missing hook preserves the usual rules for installers. Read errors,
`undefined` and invalid tenant results fail startup. This hook grants no installation,
prerequisite, or manual operation authority. The installer still validates
the operation under its existing ownership and authorization rules.

### Retained startup source review

Startup classifies durable receipts before entering the strict executable import
planner. A valid CURRENT receipt for the exact tenant, environment, owner and Init
release, with a different source version or a changed frozen checksum, holds the
selected startup batch without writes and returns `INIT_SOURCE_REVIEW_REQUIRED`.
It never labels the available source CURRENT. Same-version drift retains the
INVALID_RELEASE / NEEDS_ATTENTION blocked review; a new version retains normal
operator-selected validation/install readiness. Startup does not adopt either.

A drifted node is terminal during this assessment: its new prerequisite graph is
not traversed or installed. Receipts do not retain old prerequisite pins, so startup
must not infer that new source prerequisites describe installed authority. All
other visited roots/dependencies must have confirmed CURRENT receipts;
missing, failed, running, unknown, ambiguous, changed or unreadable evidence cannot
qualify this no-write result. Fresh eligible bootstrap follows the original planner.
Startup source review consumes the existing owner maximumModulesPerRun value
directly and requires a positive safe integer; it supplies no fallback default.
Absent dependency receipts beneath unchanged roots retain existing migration holds.
The selected startup batch is deferred as a unit; no independent fresh root is
installed as a side effect of an authority review. Receipt snapshots are reread
before returning; concurrent changes fail the review. Both reads use the same complete-record snapshot: physical Mongo `_id`
ObjectIds become validated canonical hex identities before structuredClone. This
preserves ObjectId versions whose internal bytes are non-enumerable, while dates
and all other receipt fields remain in the strict comparison. Do not omit fields
or stringify receipts to hide real concurrent changes.

This boundary allows retained identity validation and administrator startup, not
business capability qualification. Profile still validates retained deployment
identity and grants. The release catalogue exposes installed/source checksums and
operator review guidance on every read; startup writes no receipt, grant, status,
marker or bypass configuration. Operators review source differences and use the
existing governed capability-owner operations where appropriate. Manual preflight,
preparePlan and execute retain same-version checksum refusal, destination guards,
exact prerequisite checks and immutable receipts. No forceCURRENT or version bump
is an automatic repair. `dataReleasePrerequisites.test.js` covers this boundary.

### Existing-installation maintenance sequence

For a versioned successor migration (not the retained same-version source-review
case above), an existing installation stays held at startup until the operator-selected
successor migration completes. For a Profile authority migration, resolve the
exact reviewed `profile:init-v001` version and checksum from the Profile manifest
and compare them with the installed receipt before selecting the graph. To load
the new owner code for that migration,
use the existing configuration hierarchy to make the bounded maintenance selection
`data.dataReleases.types.init.startupExecution = false`. Keep
`data.dataReleases.types.init.enabled = true`; disabling the type also disables
manual preflight/execution and is not this maintenance procedure. Record the
previous effective startup selection and limit the override to the affected
deployment and maintenance interval. Do not introduce a new mode or loader.

1. Start the affected runtime with automatic Init execution suppressed. This
   suppresses all startup Init imports in that scope, not owner validation,
   authentication, authorization or readiness safeguards. It is not evidence
   that the deployment is ready for business traffic.
2. Through the existing authorized operator route, explicitly select and preflight
   the exact successor graph in the configured authority default partition first.
   Review versions, pins and existing receipts; retain the existing
   `operatorExecution` policy and route permissions. Execute only the reviewed
   graph through the same release owner and confirm its CURRENT receipts.
3. Preflight and execute each intended tenant migration separately. Its global
   dependencies must already have exact CURRENT default-partition receipts;
   tenant-local groups and Init records execute only in that tenant. Do not
   replay or reconstruct deleted authority or alter historical payloads/receipts.
4. After the selected migrations succeed, remove the temporary override or
   restore the previous effective startup setting. For normally enabled startup,
   confirm the resulting CURRENT graphs skip imports on subsequent startup.

If preflight or execution fails, retain the bounded maintenance hold while the
owning operator resolves the failure. Do not use `forceCurrent`, a permission
bypass, a fabricated receipt or a direct row write to escape it. Existing receipt
fencing, failed-attempt handling and owner create-or-preserve semantics still
apply. The offline maintenance regression proves no startup import and governed
manual admission/denial, authority-first ordering and restoration; it does not
qualify actual native bootstrap, signed-in Axis UI or deployment readiness.

### Execution and recovery

Execution requalifies the complete graph before its first write, then uses the
existing durable, fenced receipt claims and import pipeline sequentially. Each
dependent rechecks exact CURRENT prerequisite receipts in the resolved partition and
environment before its own claim. Standard imports within a dependency plan must
report a completed run with positive successful records and no failed records or
diagnostics; missing acknowledgement, partial failure and zero work fail the
claimed attempt and never unlock dependents. Successful predecessor receipts are
retained after failure. No automatic rollback, running-attempt takeover or
unstarted-release failure receipt is introduced. Owners retain create-or-preserve
semantics and governed retirement; nImport never interprets missing business rows
as permission to reconstruct them.

Partners extend this contract through owner data/manifests and existing later-layer
destination and size policies, not environment-name branches. Axis receives
`prerequisites` in release projections and the expanded ordered plan from the
existing validation endpoint. Administrators review and select successor releases
through that same governed workflow. Tests in `dataReleasePrerequisites.test.js`
exercise a synthetic 54-owner graph, multi-level groups/roles, failure isolation,
immutable pins, tenant/environment separation, current receipts and migration
holds using offline ports. These checks are not live bootstrap acceptance.

### Private identity seed execution

`isIdentityAuthorityReleaseExecution(tenant, schemaName?, operation?)` is a
read-only check of private, awaited operation provenance. It is not the broad
startup context. The existing release executor creates the enclosing scope only
after a successful fenced installation claim. The system initializer binds the
exact import-run object; the existing model dispatcher then admits only the
matching source-qualified Profile header and registered schema service while
awaiting that operation. Both explicit operator Init migrations and startup use
this path. Validation-only calls, direct system calls, forged request flags,
copied runs, wrong tenants/services, unrelated imports and Core/Sample imports
cannot mint authority. Row completion, rejection and release completion revoke
it, including for detached asynchronous continuations.

Eligible immutable Init headers are Profile `permission`, `userGroup` and
`enterpriseRole` with `ensureReferenceAll`, or `employee`, `customer`, `address`,
`contact`, `enterprise` and `tenant` with `ensureBootstrapAll`. No update/delete
or generic save operation is admitted. Permission and enterprise-role operations
are restricted to `CONFIG.get("defaultTenant")`; tenant-local user groups can
use their exact requested partition. Header tenant restrictions still apply.
This context never routes another partition's rows or imports shared catalogues
into tenant databases: Profile and its owner packs retain partition/read ownership.

Profile's seed guards consume this check (prefer the exact schema and operation
arguments) in addition to their insert-only, reference, identity and partition
validation. A startup boolean or `authData.isSystem` is not a substitute.
`identityAuthorityReleaseExecution.test.js` covers operator/startup execution,
nondefault group admission, shared-catalogue denial and private lifetime bounds.

## Offline execution test ownership

`test/dataReleaseService.test.js` owns independent preflight/no-import,
CURRENT receipt, repeat-current error, batch plan/count and throwing destination
contracts. Destination probes must assert `ERR_IMP_00004` and the runtime or
environment message; an `isDestinationCompatible` boolean is not equivalent.
Repeat execution must retain `ERR_IMP_00003` without another import.
Reuse `test/helpers/releaseExecution.js` for in-memory receipt/import ports.
Customer tests supply real module roots, release selections and plan/file
expectations; they must not copy the stubs or synthetic rejection matrix.
These ports never run an importer, database or runtime. They do not replace
the separate durable receipt concurrency tests or live acceptance.

## Canonical Staged Sample Acceptance

The protected `acceptance:staged-sample-data` suite belongs to nImport even when
a Commerce application invokes it. Generic release/catalogue/validation rules
are not customer or Commerce policy. Applications contribute existing effective
Platform profile `dataPackages`, module selections and a Staged target role.
No additional manifest registry, raw project configuration reader or importer is
allowed. The CLI does not manage runtime lifecycle; topology tooling owns servers.

Validation is the default; only `--execute-install` enables installation. Retain
employee and enterprise context on all requests. Catalogue identity and version
must be unambiguous, sample-qualified and destination-matched. Never guess missing
versions. Validate the selected plan before any install. Skip CURRENT releases,
propagate all failed API requests, and verify the final catalogue retains the
expected versions and CURRENT status. Error text, empty results and HTTP success
alone cannot prove installation. Partial failure does not authorize rollback,
reset, direct persistence, Online publication or permission changes.

This folder contains module-specific AI/developer contracts for `nodics.foundation/modules/nData/nImport/import`.

Use these files for rules that are more specific than root `AGENTS.md` and the module `AGENTS.md`, especially extension boundaries, override expectations, testing rules, security constraints, and generated-artifact responsibilities.

## Empty conventional source folders

An undeclared conventional `init`, `core`, `sample` or versioned equivalent is
only a discovery candidate. Inspect its complete contained source tree through
the existing symlink-rejecting file collector. If it contains no files, omit the
candidate: directory scaffolding left by a refactor supplies no release identity
or business data. This does not hide an explicitly declared section or suppress
malformed aggregate manifests. A descriptor-only tree is nonempty and must retain
the normal invalid-release outcome when executable files are absent. Missing
declared files, symlink sources and other validation failures remain visible.
Do not weaken file-count checks, install empty releases, fabricate CURRENT state,
rewrite receipts, or infer this policy in Axis. Projects use ordinary owner
headers/records and generated manifests; no opt-out flag or parallel registry is
needed. The independent `emptyConventionalReleaseDiscovery.test.js` covers legacy
and versioned empty roots, unrelated aggregate metadata, ordinary file discovery,
declared empty releases, descriptor-only sources, malformed manifests and symlinks.

## Managed technical counters in module data

- For effective schemas explicitly declaring managed concurrency, support
  `saveAll` through the existing generated service. Reject other operations;
  do not translate broad delete/update imports to unlocked mutations.
- Read original tokens using the owning generated service, tenant and import
  authorization. Ignore legacy source technical counters, including `revision: 1`.
- Cache original snapshots for retries of the same model-import request. Never
  fetch a newer token to hide a failed compare-and-set. This cache is not durable
  run state and does not make partially completed files atomic.
- New runs can read new snapshots under existing import/release policy. Keep
  business versions, `versionId` reconciliation, immutable release identity,
  checksum validation, source ownership, and publication authority unchanged.
- Preserve generated defaults and actual persisted counters. An unchanged
  `saveAll` row is a no-op, not a reason to increment or reset its counter.

## Guided initialization

Follow the [common execution path](#from-an-owner-manifest-to-execution).

- nImport resolves guided recipes from owner data manifests, the deployment
  graph and intentional later-layer overrides. Axis may render, validate and
  invoke a profile. Release discovery, ordering and execution remain with
  nImport and its immutable release service.
- Profile installation retains the historical Core administrator route for
  bootstrap compatibility, while nImport also requires every type-specific
  execution permission represented by the resolved profile. Catalogue and
  validation retain separate read and validate permissions.

## Versioned content packs

- Reuse `DefaultContentPackService` and `DefaultImportService`; never add a
  client, CMS, BackOffice, Wiki, or project-specific parallel importer.
- Keep content packs disabled by default and enable them through later-layer
  `data.contentPacks` configuration.
- Validate immutable version, contract version, every generated-file checksum,
  aggregate release checksum, contained paths, tenant scope and update policy.
- Include content-pack code, immutable version, and release checksum in import
  duplicate fingerprints so update releases remain distinct and retry-safe.
- Status and import use the secured route or service caller’s explicit tenant.
  A missing tenant or a difference from its authenticated claim rejects before
  pack inspection, receipt lookup or staging. Run-history reads follow the same
  boundary: filter values can only match that tenant. Internal startup release
  and diagnostics callers may use the configured bootstrap tenant; an HTTP
  request or authenticated caller cannot use that fallback.
- Copy local releases into server-owned staging before local import because
  that lifecycle moves files.
- Place declared headers directly under the selected `headers` directory with
  a `Header` or `Headers` filename suffix before the extension. The existing
  local initializer is nonrecursive for headers. Staging rejects nested or
  misnamed header entries and compositions with no discoverable header before
  dispatch, so ignored files cannot yield a misleading completion receipt.
- Preserve the enclosing `data/<release>` convention in staging using the
  run-local `input/data/content-pack` root. Header finalization must resolve
  relative Media asset pointers there, not from finalized output records or
  source-controlled module directories.
- Stage only manifest-declared files inside the selected content root, including
  binary Media assets. Recheck checksums before dispatch and clean up incomplete
  staging on failure. Reject empty maps, sibling paths and symlink escapes; never
  copy the whole source folder as execution authority.
- Documentation uses a separately selectable `data/docs-v001` CONTENT_PACK.
  Conventional Init/Core/Sample fallback discovery excludes roots represented
  by content-pack sections even when no retained-root metadata is present.
  Documentation is not a fourth generic import data type and references never
  authorize implicit installation.
- Treat committed content-pack data and its manifest as the distribution
  artifact. Consumer builds, `.work` copies, and caller-selected filesystem
  paths are outside the governed installation contract.
- System owns secured HTTP exposure; nImport owns execution and run history;
  Axis owns only status/action presentation.
- Stable-code `saveAll` imports create and update records. Do not claim physical
  removal, catalog activation or publication until composed through CMS,
  Workflow and nPublish authorities.
- For governed versioned records, pin the current owner revision before save.
  nImport strips caller-supplied version-import admission and sets the internal
  `governedVersionedImport` option only after immutable release governance and
  effective versioned-schema ownership succeed. The generated save query and
  versioned provider must recheck that exact revision, return an identical replay
  unchanged, or append one successor for changed content. The option never flows
  to nested writes. A partial-run retry must not create another version for records
  already committed by the same immutable source, and concurrent advancement must
  fail rather than be silently retargeted.

## Module release manifests

Read-only setup metadata may ask nImport for one record code from an exact
selected Staged Sample release. The reader applies ordinary source discovery
and the existing exact manifest-seal validator, and requires one enabled
target schema, one declared JS dataset and one coded record. It returns only
the code. It provides no installation authority or readiness evidence.

- Module release authoring is folder and header driven. Developers create
  `data/init-v001`, `data/core-v001`, or `data/sample-v001` folders with
  `headers`, `records`, and optional `assets`.
- Headers are the executable routing contract. They declare target module,
  schema or index, operation, query, and `dataFilePrefix`.
- A schema header with `operation: "saveAll"` and `insertOnly: true` uses the
  Database owner's atomic creation path. An existing row or unsupported model
  fails the import and retains the stored record. This protects the Digital
  reminder's initial inactive job and draft trigger after operators manage
  them. A partially accepted batch reports the failed rows.
- `data/manifest.json` is generated evidence. It may provide lifecycle,
  destination, display, publication-review, grouping, and checksum metadata,
  but it is not the place where developers maintain file membership by hand.
- Runtime discovery must compute the current file map from disk, expand
  selected headers to matching record files, include referenced media assets,
  and calculate the release checksum from that current state.
- During release hydration, explicit Media or asset MIME metadata takes precedence.
  For JPG, JPEG and PNG filenames with no declared MIME, the importer checks the
  existing buffer for a JPEG or PNG signature before falling back to the suffix.
  This preserves the reviewed name and bytes. The Media owner still applies
  its storage, format, access and publication checks.
- A missing manifest must not hide conventional active-module release folders.
  A stale generated checksum map must not make a release invalid by itself.
- Stable installed releases still require version discipline. If the computed
  checksum changes for a non-development installed version, block execution
  unless the release version changes or an explicit later-layer policy permits
  the change.
- Release catalogue readiness blockers must use the shared BackOffice/Axis
  capability-readiness vocabulary. Emit stable `blockerCode`, `code`,
  `owner`, `ownerType`, `source`, `message`, `action`, `disabledReason`,
  sanitized `technicalStatus`, optional target evidence, and severity values
  from `INFO`, `WARNING`, `BLOCKED`, or `REPAIR_REQUIRED`. Do not reintroduce
  legacy `ACTION` or `BLOCKER` severities as the primary contract.
  `dataRelease.install` repair metadata may guide authorized
  install/update/retry actions, but Axis still invokes the existing nImport
  execution route with immutable release selections. Invalid manifests are
  source repair guidance, not an automatic browser repair.
- Optional `release.descriptor.json` files may supply business grouping hints
  such as release code, capability code, inherited capability, release type,
  and short business outcome when framework/tooling cannot derive them from the
  owning module and generated manifest. They are source-side hints only. They
  must not be required for every release, must not replace the generated
  manifest, and must not contain environment values, secrets, runtime URLs, or
  operator credentials.
- Pipeline and tooling hooks own manifest refresh, checksum calculation,
  descriptor validation, and repair diagnostics. Axis and custom projects must
  not hand-maintain checksum maps or source repair state. A corrupted release
  must report what is wrong, which owner must repair it, whether a generated
  command can refresh evidence, and why browser repair is unavailable when the
  source package itself is invalid.
- nImport owns the data-release readiness repair provider. The provider may
  execute `dataRelease.install` actions (`PREPARE_CAPABILITY`,
  `UPDATE_RELEASE`, `RETRY_FAILED_IMPORT`) and validation-only
  `dataRelease.status` refresh by delegating to `DefaultDataReleaseService`.
  BackOffice remains the orchestrator for provider discovery, capability
  checks, target locks, receipts, audit and refresh events. Axis must only call
  the BackOffice repair endpoint and render the returned contract.

## Media-backed file import

- Axis and other frontend clients must upload files through `nodics.wcms/media`
  before starting a browser-facing file import. This is the reusable import
  intake path; do not add an nImport-specific multipart upload route.
- The frontend may pass `source.type = MEDIA` and `source.mediaCode` to the
  import capability. It must not pass raw local paths, temporary folders, cloud
  object keys, NAS paths, bucket names, provider URLs, or credentials.
- `media` owns media upload semantics, storage provider selection, storage
  keys, checksum, media lifecycle, and backend-only storage descriptors. The
  route/body-parser extension point remains framework-owned and must not be
  duplicated inside nImport.
- `nImport` owns generic media import target acceptance, optional import
  templates, media-source acceptance, import-run staging, format parsing,
  finalization, target dispatch, diagnostics, and run history.
- Import run history may be filtered by `mediaCode`; this is translated to the
  sanitized source name `media:{mediaCode}` and must stay read-only for
  BackOffice/Axis media-linkage views.
- The secured media-backed import route is
  `POST /nodics/import/v0/media`. It accepts `mediaCode` plus either a
  generic `moduleName`/`schemaName` target or the code of an active,
  tenant-scoped import definition (`definitionCode`), and optional `options.validateOnly`.
- Generic media import is schema-first: Axis may select an authorized target
  model from Workbench metadata, but nImport generates the runtime header and
  executes validation/dispatch.
- Import templates may later map recurring business import choices to module
  name, schema or index target, operation, tenant scope, data-file prefix, query
  mapping, optional macros, options, and allowed file extensions. Templates are
  conveniences over the same route, not a required authority for generic file
  import.
- Media import execution generates a run-local header from the generic target
  or optional template. The generated header is temporary runtime material, not
  source authority.
- A media-backed import implementation must stage the media into an
  import-run-owned workspace before invoking existing local file import
  pipelines, because local import processing can move processed files.
- Validation-only media import may resolve media, validate definition policy,
  generate the temporary header, stage the source file, run the standard local
  initializer, parse rows, and prepare finalized records inside the run
  workspace. It must stop before `processDataImportPipeline`; it must not
  dispatch schema/search writes or mark the import installed.
- `DefaultMediaImportSourceStagingService` is the import-owned staging
  primitive. It may call media-owned source resolution, but it must not inspect
  provider configuration directly or expose backend source paths in public
  projections.
- Public API responses and Axis state must not expose provider secrets, local
  absolute paths, object-store keys, signed URLs, or storage implementation
  details.
- Project customization should add headers, processors, optional import templates,
  media folder policy, provider services, or remote adapters through later
  layers. Do not create a parallel upload table, parser, importer, or direct
  persistence path.

## Layered immutable source composition

System headers use target-module-qualified identities and select files only from
contributing release roots. The same basename/key in unrelated targets cannot
merge. Include an explicit matching header in each source contribution; changing
an inherited dataset's schema/index target is rejected. Header arrays replace.

Release plans order conventional logical sections (`init-vNNN`, `core-vNNN`,
`sample-vNNN`) by their section sequence, then module indexes before later
layers. A forward immutable successor retains its logical initialization
position even when its physical source root moves to a later directory. Named
sections without a conventional sequence retain source-root ordering. This
does not change checksum validation, receipt identity, or layer authority.
A current lower JS release
with the same source root, logical filename and explicit header target supplies
source-only inherited fields. Apply only keys authored by the executing delta;
never replay its baseline's other records. Validate baseline destination,
installation state and immutable checksum. Missing or running baselines block
execution; a selected predecessor may satisfy preflight once it is installed.
Custom installers and non-JS formats do not receive JS source-key semantics.

Startup evaluates Init deltas on each boot through this release authority,
skips current receipts, and refuses same-version edited Init content rather
than silently replaying it. Startup and operator triggers are separate type
policy fields. Running receipts are not completion or safe retry proof; the
in-process guard is supplemented by the durable claim contract below.

## Concurrent release execution

Installation receipts use the database owner's managed `revision` counter. Each
execution claims a release as `RUNNING` with a unique `executionId`; first creation
uses atomic insert and subsequent claims use compare-and-set. Completion/failure
requires the same running attempt and its current revision. Missing storage,
failed reads, conflicting claims and stale completion fail closed. This reuses
`DefaultModelConcurrencyService` through generated services, with no parallel
lock store or background renewal loop. Providers must support its atomic contract.

Only the claimed release can become `FAILED`; later unstarted releases remain
unchanged. Previously completed deltas remain current. A crashed attempt stays
`RUNNING` until governed recovery establishes that the previous importer has
stopped. There is no timeout takeover: a receipt counter fences receipt writes,
not arbitrary business writes already in flight. Never clear a running receipt
while its worker might still be writing. This mechanism does not make a sequence
of business writes transactional or prove automatic crash-safe replay.

Verification includes independent executors racing absent and existing receipts,
stale completion, partial-plan failure and missing/failed storage. Provider and
live multi-process behavior still require deployment qualification.

## Inherited governance and selected profiles

Startup Init execution exposes only the content-free
`isStartupReleaseExecution(tenant)` query to capability hooks. Its private async
context exists only while `installStartupReleases` awaits the prepared plan and
is revoked on completion or failure, including detached descendants. Caller
options and ordinary/manual import requests cannot mint this context. Profile
uses it solely to defer the default-tenant Enterprise seed's activation event
until the canonical coordinator reconciles identity and discovers enterprises;
it does not suppress import errors, credential guards or installation receipts.

See [governance defaults and selected owner templates](inherited-governance.md).

## Content-pack defaults and manifest paths

Registered content packs inherit per-pack enablement from
`data.contentPacks.defaults.enabled`. An explicit per-pack override takes
precedence. The overall capability opt-in, exact selected pack, manifest source
and publication approval remain independent. BackOffice applies the same
inheritance when a documentation profile follows pack availability. Deployment
staging directories are relative to the authoritative server data directory.
nImport resolves each directory within that root and exclusively creates each
run directory before writing or removing staged files.

`CONTENT_PACK.includes` explicitly composes other content-pack sections through
`{manifestPack, source}` descriptors using the existing source resolver. Included
sources are never inferred from business releases or module activation. Each
source retains identity, contract, containment and byte-hash validation. Cycles,
missing sections, conflicting staged files and compositions beyond 256 sources
fail before dispatch. The effective checksum binds local bytes and included pack
identities, versions and checksums. Staging visits a source once and copies only
declared files; it rechecks bytes before the existing local importer runs.

Module documentation can explicitly include a shared foundation without importing
other capability articles. A full library explicitly includes the desired module
packs. Neither selection imports adjacent Init/Core/Sample data. Publication,
tenant authorization and import-history ownership remain unchanged. A framework
repository source may name the package owning the Foundation directory's parent;
it remains a bounded configured repository, not an arbitrary filesystem root.

Inherit nImport defaults and derive content paths from the selected manifest. Preserve per-pack overrides, disabled import gates and validation. See [the detailed contract](inherited-governance.md#content-pack-defaults-and-manifest-paths).

BackOffice may read the unique Site declared by the exact selected local
documentation manifest before installation. Resolve its contained source,
pack identity, release version and declared hashes through nImport. The
metadata read supplies the Site only and leaves the import gate closed.
CMS and BackOffice share the exact baseline/Site selector. CMS still requires
full payload validation and the original Staged publication authority.

Sample releases are available to authorized manual operators by default, with optional deployment restriction. Only Init can auto-run at startup. Environment scope reads the effective `environment.class` projected by nConfig from the selected environment module metadata; never author it in environment properties or derive it from the selected environment name or another capability policy. Permissions, roles, tenant isolation, release checksums and durable receipts remain mandatory.

## Selected destination ownership and startup selection

`DefaultDataReleaseService.validateDestination` and `isDestinationCompatible`
share one fail-closed admission. nConfig rejects `runtimeRole.roles` and
`runtimeRoleProfiles`; nImport does not consume them or infer destination from
`runtimeRole.code`. `allowedDestinationRoles` is retired and rejects even when
empty. Existing manifest `destinationRole` values may remain as audit/display
metadata; they do not route, grant access or imply a publication stage.

The existing immutable headers select `options.moduleName` (or their module key)
and exactly one schema/index destination. Standard schema targets require an active
effective module and its materialized `rawSchema` model definition. The existing
Schema Authoring Policy owner supplies publication/read-only admission; no new
schema registry or role-to-module map exists. Missing owners, schemas or authority
fail before installation claims. Enabled index targets require the existing
explicit target validator, which must admit the operation before dispatch.
Custom installers require the explicitly configured available owner with both
preflight and install exports. Their read-only preflight and domain validation
remain mandatory; registration itself is not an import authorization.

`runtimeRole.publication` must explicitly be STAGED, ONLINE or OPERATIONAL.
PUBLISHABLE releases require STAGED, immutable versions and administrator-initiated
publication. Effective publishable schemas also require publishable release
metadata. READ_ONLY schemas refuse generic imports. An effective schema can
declare `dataRelease.stagedSourceOperation: "saveAll"` for a publishable
source. nImport requires the explicit aggregate section, its selected header
operation and exact file seals on STAGED, and checks the source and destination
again before claiming installation. The section retains its declared selection
policy. Default Init participates in startup, Core uses the Core execution path,
and a sample targeting a read-only Staged source schema must be explicit.
This setting grants no HTTP mutation,
publication, or access to runtime-generated records. No `_STAGED` suffix,
server name or destination label supplies these facts. Conventional folder
fallback is REFERENCE only; it cannot synthesize publishable lifecycle metadata.
Publishable folders require their owning explicit manifest lifecycle. A release
with no enabled target headers may be discovered only for an available source
module; existing zero-work import safeguards still prevent a false installation.

Explicit startup override `data.dataReleases.types.init.startupProfileSelections` uses exact
`{ environmentCode, serverCode, profileCodes }` entries. A retired `runtimeRole`
selector rejects; it is never ignored or converted. Named profiles, exact release
codes, manifest sections, prerequisite pins and permissions remain authoritative.
Existing DEFAULT Init behavior is preserved; EXPLICIT releases never become
implicit selections. Core/Sample cannot enter startup via a profile. This change
neither executes an import nor enables additional contributions or modules.

Runtime-local `dataInstallation` and `importRun` remain on the selected runtime's
existing services and original tenant. No shared history aggregator, remote
rerouting or default-tenant fallback is introduced. Existing receipt checks,
checksum/version guards, partition-qualified prerequisites and owner validators
remain unchanged.

Deployment contributors outside nImport must remove retired allowances and use
explicit server selection and publication context before adoption. This bounded
change does not rewrite their configuration, manifests, installed receipts or data.
No nImport-owned role-profile property declarations required migration: the
existing ordinary `data.dataReleases` defaults and inert profile templates stay
with nImport. Later modules can customize the owner methods and explicit target
validator/installer contributions while preserving these guards.

Offline evidence: `startupDestinationOwnership.test.js`,
`dataReleaseSelectionPolicy.test.js`, `dataReleasePrerequisites.test.js`,
`dataReleaseTargetAdmission.test.js`, the contribution payload/preflight tests and
`dataReleaseService.test.js`. These use temporary source and inert/in-memory ports;
no server, actual importer or database acceptance is claimed.

### Terminal model stage diagnostics

The model pipeline privately records its current fixed execution boundary against
the exact request object. File dispatch consumes that stage on success or failure.
An original `ERR_AUTH_00003` denial may be retained beneath a registered
`ERR_IMP_MODEL_<STAGE>` error; caller fields cannot choose the stage. Allowed
boundaries are request, schema, media, access, schema references, search references
and persistence, with an unavailable fallback. No record, actor, tenant, provider
or source-path values are copied. Diagnostic enrichment failure preserves the
original outcome. These terminal diagnostics neither prove that no write happened
nor admit retry; declared pre-write dependency retry classification is unchanged.

### Actor-bound catalogue action eligibility

Release catalogue rows and guided initialization profiles project `allowedActions` (`validate`, `install`) from the original human access actor through the actual nRouter command routes. The receiver must have the active, secured command registered and nRouter must admit its effective exposure category. The original actor must satisfy both the declared and effective command permissions. Profile installation also preserves its existing complete type-specific permission check. Missing actor/evaluator yields an empty list. This is transient presentation metadata, not a grant or persisted release identity; direct routes and owner execution checks remain authoritative. Axis defaults missing actions to read-only, disables unavailable commands and rechecks original command snapshots before dispatch. Partners extend the existing route/owner policy rather than create a customer role map or flag.

## Receiver approval Samples

Receiver approval source format 3 uses the immutable manifest destination role and nAuth’s active-owner binding for ordinary installation and closed Online maintenance. When Process inherits the Framework action selection, nImport discovers candidate Init recipes through Workflow’s active owner declarations and deployment graph. Discovery reads no receiver approval Sample. An explicitly selected deployed definition follows the employee and Workflow checks under **Explicit release selection**. Automated actions, triggers and schedules use their deployment approval. A new module declaration supplies availability only. Format 1 and 2 sources retain their original receiver checks during replay.

## Guided setup receipts

Resolve each selected release through its owner's manifest and the installation
receipt for the current tenant and receiver. Apply the same version and checksum
rules as the release catalogue. A version of 0.0.0 follows the same rules as
any later version. A newer installed version blocks a downgrade. A changed
checksum at the same completed version remains invalid. Execution skips current
releases and validates prerequisites using the normal import plan. Only the
standard execution and repair paths may resume an interrupted import.

## Durable readiness repairs

`DefaultDataReleaseReadinessRepairService` rechecks `clientActions` before preview, execution or receipt reconciliation. A durable continuation also rechecks the current receiver and actor before advancing an existing run. Mutations opt into the existing release-plan continuation; they never use a separate import executor. Only COMPLETED or a confirmed partial READY checkpoint can acknowledge a repair. RUNNING, UNCERTAIN and missing execution receipts remain unconfirmed. `reconcileRepair` reads the same actor-bound immutable plan and reconciles an exact installation receipt, without importing another release. Source repair and reviewed corrective releases remain distinct from rollback.

## Receiver contribution defaults

Prefer existing owner manifests and selected module metadata. Keep an independent
selection in the implementing module only when these facts cannot express it.
The optional `data.dataReleases.contributionDefaults` map is empty by default.
Key each explicit replacement array by source module and purpose.

An eligible owner profile with `includeAccessDefinitions: true` supplies exact
Init prerequisite pins through its deployed graph. Check the source, version,
checksum, PLATFORM destination and EXPLICIT selection before using those
sections for access discovery. Restrict detached sources to capability owners
on enabled peers in the same project and environment. A missing or disabled
profile cannot contribute pins. Do not scan all installed sections or infer
scope from a section name. Locally active owners use their normal catalogue.
Existing startup profile selections remain supported. Discovery does not add a
startup root or enable execution.

An explicit contribution wins for that source on its receiver. An authored
`contributionDefaults.<moduleName>.accessDefinitions` selection replaces the
derived list. An empty array suppresses it. Installation still requires the
selected release, correct destination, tenant and original actor permissions.

A dependency may be required in a plan without being separately selectable.
A role's group codes and a group's permissions describe record relationships.
They cannot add independent choices to a receiver. The offline
[receiver test](../../test/receiverContributionDefaults.test.js) checks the
shipped access lists against their manifests and headers. Narrowing an owner
selection must preserve the remaining root's exact prerequisite plan.

For an operational Platform with Profile, combine the eligible access-profile
pins with Profile packages required for functional activation. Follow only
same-owner, version- and checksum-pinned Init references. Require EXPLICIT,
REFERENCE, the Platform destination and ordinary Profile access headers
(`ensureReferenceAll` for permissions, user groups or Enterprise roles).
An optional Profile route must be declared on the capability and that owner
must already have an independent eligible profile pin. A routing entry neither
adds a startup root nor converts optional data to required data.

On the Staged CMS receiver a capability may designate a Core section in its
aggregate manifest with `workspacePresentationFor`, the exact release code of
the employee-site baseline. The receiver must have selected that baseline and
its root site. The baseline manifest supplies the site, catalogue, source role
and unique Online target role. The section must independently match those facts
and name its actual hosting capability as owningDomain in the same deployment.
Only immutable EXPLICIT PUBLISHABLE Core with REQUIRED, ADMIN_INITIATED
publication and no custom installer qualifies. Another local receiver, remote
proxy, physically installed inactive capability or unrelated Core stays outside
this discovery. Existing explicit receiver contributions take precedence.
A receiver can restrict the derived sections using the existing
`contributionDefaults.<owner>.workspacePresentations` list; an empty list
removes that owner’s derived presentation sources. Normal nImport manifest
integrity, destination schemas, operator permissions, install and publication
checks still apply. Discovery neither installs content nor opens Online import.

On an operational Process receiver with Workflow, use the deployed peer's
selected action and review binding to locate exact owner Init definitions.
nImport verifies the confined manifest and source checksums. Workflow validates
the definition graph, owner, code and single expected action. Missing, ambiguous
or inconsistent matches fail closed. Preserve the original and employee review
definitions where the publication binding distinguishes them.

An explicit receiver selection or `contributionDefaults.<moduleName>.processDefinitions`
recipe takes precedence. An empty recipe suppresses discovery. Retain explicit
recipes when the owner has no independent route or complete review selection.
For an optional Process package, require the selected owner callback in every
definition. Linked trigger and schedule discovery also requires the same
capability, dormant insert-only records and a local Cron owner. The schedule
must reference the trigger, which must point back to that job and an admitted
definition. Explicit opt-outs and separate execution checks remain in force.
Cron requires the local cronjob module. Visibility never grants permission to
install, dispatch, claim or replay an action.

For an operational receiver, a selected storefront composition can contribute
detached Samples from its installed content packs. Use the direct, enabled,
owner-local release steps of the existing storefront preparation recipe. Each
step must name this exact receiver through an unambiguous alias in the finalized
deployment graph. Each current manifest section must declare an EXPLICIT Sample
for the receiver's runtime role with a reference or operational-versioned
lifecycle. Staged, media and publication steps have separate admission.
The selected domains decide which
packs can contribute. Explicit receiver entries still take precedence, and the
existing manifest, target, actor, tenant and requirement checks still apply.
Discovery leaves the pack inactive and requires explicit release selection for
execution. Keep the recipe and reference data with the owning pack and reuse the
existing cataloguing path in every deployment.

A storefront Sample profile derives its recipe from the owning content pack's
`<profileCode>PreparationRecipe` manifest section. The section is an inert
`SOURCE_CONTRIBUTION` that identifies one digested JSON file inside a versioned
Sample root. It declares ordered `dataPackages` and can provide named
`referencePreparation` choices. For a selected profile with omitted identity,
the section key identifies the default CMS baseline, the package identifies the
owner, and a sealed `applicationCode` identifies the application. Discover a selected
storefront pack from the recipe and its own baseline. Omit empty profile
markers. Store uses the same recipe key for application identity. Normal layer
replacement, denial and overrides apply before nImport derives omitted fields.
BackOffice lists only active owners. The separate Operational contribution path
retains its exact composition and receiver checks.
The active pack can also provide the exact
CMS `baseline` release and publication source versions and the presentation
for the selected profile. nImport never infers a baseline from a newer manifest
section, enables CMS execution, or selects an inactive pack. BackOffice reads the same source and nImport
resolves selected runtime coordinates through nConfig. A governed publication
step selects a sealed payload through its own manifest release or an explicitly
selected owner source contribution. Explicit profile package overrides keep
their existing precedence. The source section grants no import or publication
authority.

A receiver can also supply explicit contribution entries.
A receiver selects moduleName and references the owned section array through
nConfig's existing module-qualified ordinary-property reader. The reader does
not activate the source, evaluate unrelated owner properties, create a selector
or bypass the existing contribution validator. The selected sections must remain
nonempty valid identifiers. Missing owners/defaults fail at reference resolution;
selected releases retain normal manifest/header/destination validation. The empty
default map and every unselected owner recipe confer no discovery or execution.

Do not infer the recipe by exposing every installed manifest section, by a role
label or from all active modules. Manifests describe release facts, including
EXPLICIT/Sample policy; they cannot supply the receiver's deliberate bounded
optional feature choice. The same source can provide separate access and Process
definition recipes while remaining inactive on both receivers. The receiver's
actual selected headers and effective schema/module owners still decide target
admission, and original actor/tenant/permission checks still decide execution.

Later project/runtime layers may replace or narrow explicit sections or remove
their keyed override. Derived Sample eligibility follows the selected domain
and its owner recipe. A module-qualified reference reads source-owned defaults; an
intentional receiver difference belongs on the selected contributions entry’s sections,
not a repeated copy of the Framework default or an assumed override of an inert
map that is never selected. Preserve existing replace wrappers for complete
section replacement. A shorter/empty list must not retain unintended inherited
sections; remove the source to disable admission, because an empty selected list
is invalid. Selection order and EXPLICIT policy remain unchanged. Derived recipe sources use the existing selected topology and the source reader.
The number of eligible peers does not affect the selector limit.

Business evaluators and users see the same release catalogue and governed
preparation actions. Operators still select optional data and obtain normal
permissions; visibility alone never grants access. Partner developers select
owned recipes and actual receiver differences. Framework maintainers and AI tools
keep defaults in the source owner and prove discovery, refusal, replacement and
no-execution behavior in receiverContributionDefaults.test.js plus existing
selection/destination contracts. A missing reference is corrected at its owner
or explicit receiver selection; never recover by exposing adjacent sections,
activating a source, changing receipts or replaying data.


## Governed co-located release dispatch

BackOffice may invoke nImport's `dispatchGovernedRelease` for an explicitly
selected Init, Core or Sample validation or installation on the same runtime.
The adapter revalidates the exact original human access bearer using the current
authorization provider and requires the same signed actor, tenant and Enterprise.
It resolves the active prepared import route and applies its existing exposure,
private capture, token, access group and action permission checks. Selected
tenant provisioning still runs its existing readiness owner before dispatch.
The typed controller normalizes the explicit release plan and receives the
original per-group idempotency key. Existing release, receipt, continuation and
execution owners govern all effects. Remote imports use the same HTTP routes
with the original operator and verified HTTPS. Start-up Init continues through
its existing private owner invocation.

### Dedicated Profile deployment grant adoption

A Profile-owned `EXPLICIT` Init reference release for the Platform destination can
select a dedicated tenant in the existing `tenants` header on
`principalScopeAssignment.ensureDeploymentAll`. Startup uses this header to
skip unrelated tenants. The selected operation receives private provenance for
its original request and checked rows with unique codes from one declared record
dataset. Profile validates current Enterprise, principal and deployment authority
before each first insert. Other owners, altered rows, shared vocabulary and
generic save operations remain outside this capability.

### Owner-verified completion of an interrupted Sample

An explicit Staged reference installer may supply independent proof for its original failed first installation. nImport offers recovery only to the originating signed employee, Enterprise, tenant and receiver when the exact sealed plan, successful prerequisite receipts and unchanged failed installation still match. The owner must enumerate every existing member, bind its original sources, and distinguish untouched records from the exact missing members. Axis confirms the signed offer on the existing execution. Compare-and-swap protects the execution and installation revisions. A repeated confirmation reads the original result. A further explicit recovery requires proven progress without regression. A running or ambiguous claim remains subject to receipt inspection. Media implements this contract for qualified public image sets with unchanged source bytes and ownership.

For an already-confirmed partial Sample whose entire expected membership now exists, Media can acknowledge the outcome with zero Media writes. The originating receipt retains its preceding confirmed evidence. The unchanged set and all previously retained members stay pinned. The signed offer binds current identities, creation and update timestamps and schema-governed access groups of newly completed members, as well as both source bytes and their rights. Any change between inspection and confirmation invalidates that offer. Historical authorship needs independent evidence.

### Receiver approval caller roles

A version 4 receiver approval Sample supplies one `callerRole` per ADOPT entry and retains the digest of the complete reviewed entries. nAuth resolves that role against the receiving project's environment, requires one placement with an instance, and formats its assignment through the service-token owner. Mixed literal coordinates, ambiguous roles and digest drift fail before adoption. The persisted decision contains the original full claims. Revocation uses its stored digest and entries. Versions 1 through 3 keep their original interpretation. nImport previews return the immutable payload and the separately resolved policies. A changed placement requires a newly reviewed decision.

## Reference record previews

During validation, use the existing executable plan and current manifest for each Init reference release. Check the signed human, tenant, active destination, header group and file pipeline tenant selection. Only the active destination schema may name a read-only preview method under its dataReleaseOperations entry. A header cannot name a preview service. No seed authority, continuation, installation receipt or publication is issued by this operation.

A dryRun outcome may carry recordPreview with version, checksum, total, create, update, skip and error. These are estimates at the time of the read. The four nonnegative integer counts must sum to the exact record count. Project no record content. Every target needs a distinct, exact source and a successful owner read. Overlap, missing authority, incomplete coverage and unsupported operations keep the existing release-only outcome. Current releases have no row projection. Execution independently checks all authorities and current data.

### Read-only dependency evidence

The optional `selection.dependencies` projection follows nImport’s validated dependency order. Each selected or prerequisite release appears once with its direct same-partition `requires` codes. A foreign prerequisite remains an owner receipt check. Its edge cannot join to a local section with the same code. No files, paths, grants or execution instructions are added. Clients can display the graph alongside the original release identities and owner history. Submitted graph data has no authority to select a release, write a receipt or authorize recovery.

## Partial reference preview coverage

Use only an explicit preview on the destination schema operation. An unsupported target cannot produce a partial section total. Track shared keys even for otherwise incomplete sections. If an operation cannot expose its keys safely, withhold estimates across that destination while retaining unrelated estimates. A changed actor or tenant invalidates the estimates. A request that cannot be pinned still receives ordinary release planning. Do not execute writes to infer counts.

## Historical source verification

Use this procedure only for declared historical evidence or recovery of an
existing execution. For failed first-install Core recovery, the original
execution code, ordered selection and expected release must match. When
the active source differs, `retainedFirstInstallSource` requires one exact
original section from the active owner or its private
`test/evidence/release-replay/data/manifest.json`. The archive is never a
second catalogue. Revalidate the evidence during dispatch. Missing, ambiguous
or altered proof stops recovery. An uncertain prior effect cannot be retried
by changing the source or checksum. Follow the [continuation contract](release-execution-continuation.md)
and keep [installed migration evidence](installed-migration-journal.md) separate.

Aggregate contract 2 optionally declares `retainedRoots[sourceRoot] = { files,
sections }`. `files` is the complete original tree's SHA-256 map relative to
`data/`, including `release.descriptor.json`; `sections` preserves each original
DATA_RELEASE or CONTENT_PACK section under its unchanged section code. This is historical source
evidence inside the existing manifest, never an executable release registry.

Before discovery, `validateRetainedRoots(dataRoot, manifest)` verifies canonical
contained roots, regular files without symlinks, exact tree membership/hashes,
section ownership and a newer active successor under every original section code.
A retained JavaScript member with reviewed documentation may declare
`memberDocumentation` under its retained root. Each entry names a historical
member and records its `documentedSha256` and exact `originalHeader`.
nImport verifies the current file digest, substitutes that single module JSDoc
block in memory, and checks the resulting bytes against the original manifest.
Only a matching retained release can use those bytes for first-install recovery.
An altered header, payload, file list or digest invalidates the evidence.

CONTENT_PACK snapshots retain their native `contentPath`, `pack`, `generatedHashes`
and `releaseChecksum`; validation reuses the content-pack checksum authority and
requires unchanged pack identity plus a higher version and source sequence.
Missing/altered historical files or conflicting declarations invalidate discovery
without conventional fallback. With retention enabled, active CONTENT_PACK roots
also remain outside conventional DATA_RELEASE discovery.

Optional `scope: "SECTIONS"` changes `files` to exactly the union of the retained
sections' payload claims. Disjoint active sibling sections may remain in that
root and their development payloads may evolve. Retired files are excluded before
active header-prefix expansion, so an active sibling cannot implicitly replay
them. Overlapping explicit claims reject. Other files are not frozen by section
retention, including shared descriptor metadata. Without scope, the entire tree
including its descriptor is frozen and all payload files must belong to retained
or active sections. `sourceRootFiles` provides the shared non-executing tree hash
interface; `retainedSectionSource` validates either native metadata variant.

Only valid retained roots are suppressed from conventional discovery. Omission
preserves existing discovery and development-baseline defaults. A successor keeps
the module/section release code and installation key; existing receipts are read
unchanged and project UPDATE_AVAILABLE until an authorized upgrade. Retention
does not authorize imports, publication, rollback, receipt rewrites or deletion.
Restore historical bytes to recover from drift; never rehash altered history.
Independent coverage: `test/dataReleaseRetention.test.js`.

## Sample time and owner preparation

The first fenced Sample claim records `sampleStartedAt` against the release version and checksum. A permitted retry reuses it. A preview has no installation effect. Inbound runs cannot set this time. An owner schema may name its own `dataRelease.samplePreparation` service. Its `prepareSampleRow` receives each row and the bound time before normal validation. Keep the source immutable. A header cannot select a service or grant permission. Recovery, receiver, revision and checksum checks still apply.

## Import working files

nImport owns `data.import.directory`, which defaults to `import` below the
[runtime storage root](../../../../../nConfig/README.md#runtime-storage). An absolute
directory selects a separate mount. Init, Core, Sample and local processors use
`<kind>/<run>` below the import directory. Remote transfers, content packs and
Media source staging use their own run directories there. An explicit
`data.contentPacks.stagingDirectory` selects a separate destination using the
same runtime path rules. A processor must reuse the paths supplied by its initializer.
Keep completed Media and export downloads under Media ownership. Clean only the
specific run after its owner releases the files.

### Setup metadata from selected sources

Resolve documentation from the confined pack manifest and selected section.
Check the release checksum and match the aggregate module to its package and
any loaded module before reporting ownership. Preserve explicit source paths.
For a selected content pack, read the sales-channel application path only when
its application points back to that pack. A binding grants no admission.

A templated storefront data step uses the exact manifest section type and
destination role. A Media asset step uses the selected Staged Media receiver.
Reject conflicting roles or types before constructing the prepared plan.
Preserve authored order, optional selection and all execution controls.

## Actor-bound release actions

Project preflight and installation separately from the actual typed command
on the selected receiver. Resolve the original human's current rights through
nRouter. A profile install requires every selected type's permission. A
catalogue read alone authorizes neither effect. Preserve the original actor,
scope, receipt and current authorization on continuation and recovery.
