# import Agent Contract

History must sort by persisted schema fields (`created`, then `code` by default)
and translate HTTP limit/offset to the generated owner's paging contract. Preserve
explicit internal search overrides without losing defaults for an empty object.
Verify recent-run visibility through owner APIs, not only mocked history replies.

Incremental acceptance payloads and coordinator live under test fixtures/helpers,
never the shipping data manifest or runtime source. Isolated module roots must use
canonical release discovery, checksums and retained-root validation. Generic
versioning remains supported; shipping unreleased owner baselines stay v001.
The isolated acceptance composition inherits security defaults and asserts their
effective values. Never add deployment grants or a registry shadow to make tests
start. Retain provider state after execution; offline cleanup must refuse it.

Installed migration evidence stays in the existing `importRun` model through
`DefaultInstalledMigrationJournalService`, never `recordRun` or a new collection.
Require immutable scoped plans, explicit provenance, insert-only begin, and
revision/attempt-fenced checkpoints before external effects. No timeout takeover,
implicit replay, or best-effort strict writes. Preserve normal history behavior
and its migration namespace guard. Read the
[strict journal contract](llm/contracts/installed-migration-journal.md) before
changing its internal API or offline persistence binding.

Preserve historical release roots through the optional aggregate `retainedRoots`
contract. Validate containment, full-tree hashes and successor ownership before
suppressing conventional discovery. Never rewrite old payloads or receipt keys;
see `llm/contracts/README.md#retained-source-roots` and the independent retention test.

This file gives AI coding agents mandatory guidance for this Nodics module or package boundary.

## Inheritance

- Follow the repository AGENTS contract: `../../../../../AGENTS.md`. The nodics.foundation guidance is in `../../../../AGENTS.md`.
- Follow global AI/development guidance: `../../../nSetup/llm/ai-enablement-index.md`.
- If a deeper child module has its own `AGENTS.md`, follow that file for changes inside the child module.

## Module Work Rules

- Custom installers must call `DefaultDataReleaseService.readContributionPayload`
  with a fixed owning installer code and JSON basename. Never trust incoming
  paths or declared file lists. Preserve exact current release qualification,
  source containment, bounded byte reads and aggregate checksum verification;
  this read-only method grants no installation or business authority.

- Preserve the private, awaited startup Init context used by the default
  Enterprise seed hook. No body/source/options marker may mint it; revoke on
  success or failure. Do not infer remote readiness from publication receipts.

- Classify failures through `DefaultImportRetryPolicyService` before phased
  redispatch. Only proved pre-write dependency/transient failures may declare
  `metadata.importRetry` with `writeOutcome: NOT_APPLIED`. Unknown acknowledgements,
  wrapped owner denials and CAS failures are terminal; never infer retry from
  logging suppression. Honour actual file-header/config fail-fast, preserve
  successful-row guards and record terminal diagnostics on the first phase.
  See `llm/contracts/README.md#phased-retry-admission`.

- For explicitly managed counters, `saveAll` imports capture original revisions
  through the owning generated read service and retain them for retries of the
  same model-import request. Source rows do not own these counters. Reject other
  import operations for managed schemas; never turn a retry into an unconditional
  overwrite or change business/publication/release versions.

- Treat this directory as a layered Nodics module boundary when it contains `package.json`.
- Keep capabilities stable and make implementations replaceable through the module hierarchy.
- Do not hardcode project, environment, server, node, tenant, or customer behavior into reusable framework code.
- Put configurable behavior in layered configuration, schemas, routers, services, pipelines, data, and runtime governance.
- Update the concise `README.md`, canonical documentation content, `llm/contracts`, `llm/examples`, generated context, and tests whenever behavior or extension contracts change.
- Use `llm/contracts` for exact module-local AI/developer rules, `llm/examples` for approved patterns, and `llm/generated` for source-derived facts. Do not add a module-local llm README file; this `AGENTS.md` is the AI navigation and behavior entrypoint for the module.
- Generated files must be recreated from source definitions; do not hand-maintain generated artifacts as source of truth.
- For module release data, treat `headers`, `records`, and `assets` as the developer-authored source. Treat `data/manifest.json` as generated audit evidence and grouping metadata. Do not ask developers or AI tools to hand-update checksum maps when header or record files change.

## Content-pack rules

- Release prerequisites belong to the existing `DefaultDataReleaseService`.
  Resolve exact manifest-owned module/section/version/checksum references through
  raw discovery, falling back only for explicit prerequisites to nConfig's
  `UTILS.resolveInstalledSourceDescriptor`, never module activation or an
  identity-specific loader. Preserve private exact-source bindings through
  composition and dispatch; requalify descriptor metadata and bytes, reject
  serialized/caller-supplied source authority, and never silently omit an
  unavailable governed source from headers or file selection. Preflight
  the complete bounded same-type graph before writes; persist dependencies before
  owner row validation. Keep Init-only startup, CURRENT receipt skips, existing
  installation migration holds and owner create-or-preserve semantics. Never use
  dependencies or force replay to reconstruct deleted authority. See
  `llm/contracts/import-release-contracts.md#exact-release-prerequisites`.

- Prerequisite `partition: "DEFAULT"` resolves only from framework `defaultTenant`.
  Outside the requested tenant it is an exact CURRENT receipt-only dependency,
  including its inherited closure. Never write another partition, copy its
  receipts, force replay it or accept caller-supplied partition authority. Keep
  graph identity partition-qualified so tenant-local groups remain independent.

- Profile seed authority uses `isIdentityAuthorityReleaseExecution`, qualified
  by an exact claimed Init release, privately bound run and matching awaited
  owner operation. Preserve revocation on return/rejection and deny request
  flags, system markers and unrelated imports. Permissions/roles remain in the
  default authority partition; tenant-local groups do not broaden that scope.

- nImport owns the complete protected `acceptance:staged-sample-data` API suite.
  Projects retain only release-module/role selections and adoption checks. Resolve
  effective application descriptors through nConfig, not raw customer source paths.
  Preserve default validation-only behavior, explicit install intent, employee
  authority and exact catalogue versions. Error-message matching must never turn
  a rejected installation into success; verify CURRENT state through the catalogue.
  Runtime startup belongs to topology tooling. Cover independent partner fixtures,
  denial, missing/ambiguous releases, version drift and idempotent current releases.

- `nImport` is the only content-pack execution authority. System may expose
  secured control-plane routes and BackOffice clients may invoke them, but no
  client or experience module may create another importer.
- Treat a content pack as an immutable, versioned, checksummed release. Reject
  installed stable-release checksum changes without a version change and reject
  downgrades unless a later configuration layer explicitly permits them. For
  module release data, compute the current checksum from the release folder at
  discovery time; generated manifest checksum drift is not a hand-repair task.
- Never give the local importer a source-controlled content-pack directory.
  Validate the release and copy it into server-owned staging because local
  import processing moves files.
- Stage only the selected manifest's declared headers, records and assets inside
  its content root. Recheck hashes before staging; reject sibling files, escaping
  symlinks and source changes. Documentation uses an optional `docs-v001`
  CONTENT_PACK, never conventional Init/Core/Sample discovery or another importer.
- Content-pack headers must be direct `headers/*Header.js` or `*Headers.js` files,
  discoverable by the existing local initializer. Reject nested/misnamed headers
  and selections without any discoverable header before import dispatch; neither
  ignored header bytes nor a zero-work run may qualify installation.
- A published local content-pack repository must commit its directly importable
  data and manifest. Consumers must not build it, create client-owned staging,
  or submit arbitrary filesystem paths; only nImport creates temporary
  server-owned staging after validation.
- Do not resolve an import run or remove its staging while processed-file
  archival is still in flight. Success requires every processed file to reach
  its governed success location; archival failure must fail the run.
- Preserve the same `importRun` object across header finalization, finalized
  file processing, and model dispatch. Nested pipeline boundaries must not
  discard record counters, failures, tenant exclusions, or traceability.
- Content-pack execution is disabled by default. Later layers can select
  sources, cleanup and update policy without changing framework source.
  Permissions and roles are implementing-module data administered by Profile and
  Axis; deployment configuration never grants them.
- Browser-facing file import must be media-reference based. Axis or another
  frontend uploads files through `nodics.wcms/media`; `nImport` resolves a
  trusted media descriptor and owns import-run staging. Do not let a frontend
  submit raw local paths, cloud object keys, NAS paths, bucket names, or
  provider URLs as import authority.
- `nImport` must not own multipart upload parsing or media storage. `media`
  must not parse import records or dispatch schema/search writes. Preserve the
  boundary even when both capabilities are used in one employee workflow.
- The secured browser-facing import entry point is
  `POST /nodics/import/v0/media`. It accepts `mediaCode` plus either a
  generic `moduleName`/`schemaName` target or the code of an active,
  tenant-scoped import definition (`definitionCode`), and optional `options.validateOnly`; it must
  generate a run-local header, stage the media through
  `DefaultMediaImportSourceStagingService`, and then use the existing local
  import/finalized-data pipelines. Do not add another path-based browser route.
- Validation-only media imports may stage the media and run the existing local
  import initializer so file format, headers, row parsing, and finalized-record
  preparation are proven. They must stop before `processDataImportPipeline`;
  they must not dispatch schema/search writes or report installation as
  complete.

Release composition uses target-qualified headers and current lower JS sources;
only executing-delta keys reach persistence. Evaluate Init deltas on every boot,
skip current receipts, and reject running or same-version edited Init releases.
See [layered composition](llm/contracts/README.md#layered-immutable-source-composition).

This capability declares an inert model-service inventory for [governed Local reset](../../../nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Release execution claims durable installation receipts through the existing
managed-counter database contract. Require matching attempt identity for
completion; never fail unstarted releases or take over a running attempt on a
timeout. See [concurrent release execution](llm/contracts/README.md#concurrent-release-execution).

Route-category defaults belong to this capability; deployments supply only intentional overrides.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

Own release safeguards and inert initialization profile templates. Deployment selection and exact-release permissions remain mandatory; see the local contract.

Content-pack defaults belong to `data.contentPacks.defaults` in this capability. Selected packs inherit source conventions, update policy and complete presentation fields; partner contributions override only intentional differences. Resolve omitted content paths from the selected manifest section, preserving explicit path overrides and all import authorization/checksum/staging guards. See `llm/contracts/README.md#content-pack-defaults-and-manifest-paths`.

Sample releases are available to authorized manual operators by default, with optional deployment restriction. Only Init can auto-run at startup. Environment scope reads the effective `environment.class` projected by nConfig from the selected environment module metadata; never author it in environment properties or derive it from the selected environment name or another capability policy. Permissions, roles, tenant isolation, release checksums and durable receipts remain mandatory.

Advanced `specialAccessGroups` and `specialAccessRoles` definitions are owner data.
Keep them separate from ordinary business access levels. Assignments and exact
approval/source/deployment pins stay with the consuming project; these roles
never waive owner admission or activate operations.

Retained CURRENT Init receipts with same-version source drift are a no-write
startup review boundary, not an import plan. Preserve exact receipt identity and
checksums; stop at drifted nodes without installing new prerequisites. Defer the
selected batch only with confirmed retained evidence, reread before return, and
keep catalogue readiness non-CURRENT/actionable. Missing/uncertain authority and
manual checksum guards remain fail-closed. Do not require a customer startup-skip
override to expose administrator review of this case. See the retained startup
source-review section in `llm/contracts/import-release-contracts.md`.

Destination admission uses selected immutable headers and active effective module/schema
owners, never runtime role labels or membership. Require explicit
`runtimeRole.publication`; publishable sources require STAGED and effective schema
authoring admission. Custom installers and index validators remain explicitly
selected capability owners. Resolve manifest-owned access setup on the declared
Operational Profile receiver. Guided-only manifest recipes can select a declared
functional receiver and use its existing release contribution admission. An active
Sample may append its own explicit releases in a separate guided Sample step.
Explicit startup overrides use exact environment/server
coordinates. Reject retired role allowances/selectors; never reconstruct role profiles
or broaden manifests, sections, prerequisites, tenant scope or permissions.
See [destination ownership](llm/contracts/import-release-contracts.md#selected-destination-ownership-and-startup-selection).

## Runtime ownership

The canonical package declares `nodics.runtime.ownership: "runtimeLocal"`.
Installation receipts, import definitions and import runs describe imports executed at the selected destination runtime. Destination, section, prerequisite and permission checks remain mandatory.
Registration retains callable endpoints and schema/service claims. The shared
nService ownership key includes the logical server for this explicit scope; no
Foundation-wide exemption or caller-supplied classification is permitted.

Catalogue `allowedActions` is transient original-actor presentation metadata derived from actual nRouter command routes. Profile install also checks its existing type-specific permissions. Do not persist actions in release integrity/receipts or derive grants from catalogue visibility. Cover reader, validator, installer, missing actor/evaluator and mixed profile requirements.

Checkpointed operator release preparation belongs to nImport and its protected generated dataReleaseExecutionRecord service. Preserve the private execution binding, exact plan and native actor scope, insert-only begin, managed-revision claims, and exact installation readback. Unknown effects are inspection-only, including across restart. Do not turn this owner operation into a parallel cross-domain workflow engine. See [continuation contract](llm/contracts/release-execution-continuation.md).

Receiver source defaults live in data.dataReleases.contributionDefaults, namespaced
by their implementing module and purpose. The receiver can explicitly select a
bounded owner list through contributions. A selected owner Init profile can discover access
recipes from eligible peers in the same deployment. Explicit receiver entries
take precedence. Access and Process-definition recipes apply only to Init.
For employee-selected deployed Workflow definitions, use the signed typed Init
route and the owner's native lifecycle permissions. Keep activation of remote
actions, triggers and schedules with their execution owners. See the explicit
release selection section in `llm/contracts/import-release-contracts.md`.
On an operational Workflow receiver, use admitted action owners on enabled
peers and require the current manifest's Process or installed Cron destination.
On Staged CMS use the selected employee-site baseline, its authoritative manifest and the active deployed domain to discover only Core sections explicitly designated for that baseline. Preserve EXPLICIT operator selection, receiver denials and the independent publication lifecycle.
For operational
Samples, reuse direct release steps in the selected storefront pack's owner
recipe and require its target to resolve to this exact receiver. Preserve
EXPLICIT policy and exact inactive-source admission,
including later narrowing/removal and atomic replacement. See
[receiver contribution defaults](llm/contracts/import-release-contracts.md#receiver-contribution-defaults)
and test/receiverContributionDefaults.test.js. No source activation or import
follows from making a default available.

## Partial reference preview coverage

Keep record previews optional. Resolve only declared owner operations, preserve signed scope and suppress overlapping counts regardless of release order. See [the owner contract](llm/contracts/import-release-contracts.md).

## Read-only record estimates

Follow the [owner contract](llm/contracts/README.md#read-only-record-estimates). Use the active schema operation’s own preview method and the signed groups in the same tenant.

- [Record preview integrity](llm/contracts/README.md#record-preview-integrity). Accept counts only from declared owner previews that cover all inputs without changing the submitted models.

- [Keyed record preview](llm/contracts/README.md#keyed-record-preview). Count keyed saves only through the target schema preview declaration and authorized signed manifest selection.
