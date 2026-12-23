# Exact-Plan Setup Observation

## Status And Authority

Native observation requires an adopted reviewed recipe. The Framework default
admits no plan on its own. Source and projection tests establish configuration
and authorization behavior. Live Native acceptance is separate.
See the [native review recipe](../examples/setup-observation-native-review.md)
for destination-derived release pins and explicit deployment adoption.
`POST /publications/setup/observe` accepts service tokens only, the
`serviceAccountUserGroup` route class and `publish.setup.observe`. The nPublish
owner data pack declares that permission in Profile's persisted catalogue;
recognition does not grant it to a caller. Runtime observation does not consult a
configuration catalogue or treat an editable vocabulary record as authority.
The normal router must verify
signature, expiry, security stamp, deployment module scope and exposure first.
The service independently requires the original non-system service principal,
explicit signed permission (a wildcard alone is insufficient), exact tenant and
an approved association between the deployment and the reviewed plan. Existing generated schema-owner checks
run under a private child persistence context obtained from canonical
`DefaultIdentityGovernanceService.getSystemAuthData()` only after exact admission.
The external signed principal, groups and permissions are never modified. This
context reaches only fixed read-only source/target/installation/Media/CMS methods;
no lifecycle, installer, repair or financial action is reachable.

### Native coordinator discovery

The Framework default `callers: null` reuses nConfig's active runtime topology
and the signed Profile deployment identity. The receiver requires one
OPERATIONAL placement matching the signed project, environment, server and
instance, with BackOffice and the reviewed plan's owning module locally active.
The native service must be `apiAdmin` in the tenant's configured service
enterprise, with the existing native assignment identifier. nAuth shares the
same identifier formatter with Profile.

The coordinator resolves the setup profile's existing `preparationSelection`.
The owning application binds the plan in `referencePreparation[selection].observationPlan`
of its sealed Sample preparation recipe. nPublish reads that recipe through
nImport. An explicit value at the same path under `backofficeApplicationInitialization`
overrides the recipe in the coordinator's layers. BackOffice resolves the full
effective profile. nPublish projects the exact active owner and the coordinator's
project, environment, server and applicable node layers through nConfig.
The receiving runtime requires its own approved plan reference to match the
coordinator's owner and checksum. It validates the positive revision from the
verified bytes and compares that revision to the signed request and any
explicit revision pins. It still verifies tenant, mode and stage target.
Active module placement and the signed observation permission remain
independent checks.

### Configuration and explicit overrides

Keep the default limits and observer settings in nPublish. The setup profile,
recipe association and reviewed plan reference belong to the application owner.
Selecting a reviewed Sample composition may supply the recipe. A deployment may
select a different recipe through its normal later layer. The default
`enabled: null` admits only qualified native requests on the exact reviewed
receiver. `enabled: false` explicitly denies observation on the coordinator or
receiver. Route exposure remains independent.


```js
publish: { setup: { observation: {
  enabled: null,
  maximumPlanBytes: 524288,
  maximumSourceBytes: 8388608,
  maximumSourcePayloadBytes: 4194304,
  targetObservers: {},
  plans: {},
  callers: null
} } }
```

Each participating Commerce domain contributes its own target observer for ONLINE
and OPERATIONAL placements. STAGED retains its source authority. A new domain
can contribute its observer through the same owner configuration. The selected
Sample module supplies the reviewed plan's confined path and exact checksum.

Deployments that require an explicit caller policy can set `enabled: true` and
override `callers` with the existing map of assignment and plan pins. An admitted
map replaces derived native caller matching. Specify the complete tenant, home
enterprise, service, project,
environment, server and instance together when pinning a custom principal.
An empty map denies all callers.

Caller coordinates come from the signed `runtimeScope` and `runtimeInstanceId`. Destination server/runtimeRole and active environment must also match.
The service home enterprise remains unchanged. A separate target enterprise is
read only from the approved local stage; it is never rewritten into `authData`.
No automatic deployment assignment, group, permission or token grant occurs.
`targetObservers` is an explicit target-local hook selection, not an evidence
store or source publishing registration. Only select hooks for active domain
modules on the reviewed serving runtime. TARGET never requires source version
providers, domain adapters or workflows; SOURCE retains those existing checks.

## Reviewed Plan

The application selects its reviewed composition. Resolve it from the
existing preparation metadata without a project map of accelerators. Verify
the exact sources, plan, signed authority and receivers. Missing or changed
proof blocks that claim. Never infer a replacement from filenames, test
expectations or the latest revision. Observation cannot install or publish.

The UTF-8 JSON plan has `contractVersion:1`, `code`, positive `revision`, `tenant`,
`profileCode`, `baselineCode`, `profileDigest`, `stages` and optional `baseline`.
On Platform, the configured module must own the profile. File reads are bounded, checksummed,
module-confined, symlink-rejecting and fenced by descriptor/inode/size/time checks.
Store reference plan envelopes in the owning module's existing test/evidence tree,
with the exact moduleName/path/checksum selector in properties. An existing
explicit revision remains an additional pin and must match the verified bytes.
The existing reader supports that contained path without an adapter, alternate
reader or automatic file discovery. Testing scope does not confer live authority:
missing packaged bytes, changed hashes, stale/missing selection or denied scope
fail through the same owner checks. A path-only relocation preserves the exact
bytes, revision and profile/stage digests; it cannot recompile or refresh the plan.
A real material change requires the normal reviewed successor. Superseded
observations remain historical and independent catalogues remain test assertions.
Plans contain reviewed read authority, not observed READY state or copied receipts.

`profileDigest` is the observer's canonical SHA-256 of the entire effective profile
(profile plus target defaults) on the coordinating Platform graph. BackOffice
checks that digest and all current required BEFORE/AFTER descriptors before and
after dispatch. Remote graphs can discover partial or no BackOffice profiles;
they never compare those profiles or require a copied Platform configuration.
They validate exact locally approved plan bytes, tenant, receiving server/role
and their own source/target/receipt identities. There is no historical prerequisite
count. Each stage contains:

- `code`, canonical deployment `server`, `descriptor` from `stepIdentity(currentStep)`, and reviewed
  `enterpriseCode`; an operator-scoped stage must match `operatorEnterpriseCode`.
  The descriptor retains the authored connection alias. BackOffice checks the
  separate `server` against its existing `applicationTargetBinding` resolver;
  targets compare it directly to their actual server code, never guessed suffixes.
- DATA_RELEASE: `release` with exact `moduleName`, `releaseCode`, `sectionCode`,
  `dataType`, `version`, `checksum`, `sourceRoot`, `declaredFiles`, `installer`,
  `owningDomain`, `lifecycle`, `destinationRole`, `environmentScope`, retaining
  absent optional metadata as absent. nImport owns discovery and byte snapshots.
- GOVERNED_PUBLICATIONS: the descriptor contains the current `publicationPlan`
  (exact domain/rootType/rootCode/sourceVersion and source member references).
  `online:{server,runtimeRole}` identifies the actual serving destination.
  Optional `publications` entries narrow a code by observed `revision`,
  `targetVersion`, `operationKey`, `previousOnlineVersion`; none are required for
  bootstrap. No publication must already exist to inspect shared BEFORE stages.
- MEDIA_ASSET_MANIFEST: `manifest:{moduleName,path,checksum}` pins current source
  bytes; `assets` contains the reviewed exact Media-owned readiness descriptors.
  Original service enterprise must equal this shared Media scope. Metadata proof
  is not physical byte or Online activation proof.

Optional `baseline` contains `server`, `runtimeRole`, `enterpriseCode`, and
`descriptorDigest` of `DefaultCmsPublicationBaselineService.descriptor(code)`.
Optional `publication` hard pins can include its code/revision/root/source/target.
CMS's canonical descriptor determines publication identity when those pins are
absent. Legacy shared CMS journals and nImport installation receipts do not always
carry enterprise fields: the reviewed exact configured baseline/release grants
the read scope, and any returned contradictory tenant/enterprise is rejected.
Missing enterprise metadata is not presented as a signed foreign human claim.

## Bootstrap Review Recipe

The pure, non-routed helper
`DefaultPublicationSetupObservationService.describePlan(profileCode, tenant, code, revision)`
returns review material from current effective configuration and fresh canonical
nImport discovery. It performs no network calls, writes, installs or grants.
It resolves canonical stage servers through the existing BackOffice binding when
available, otherwise leaves them `null`. It intentionally leaves shared enterprise scope as `null`, Online destinations
and Media descriptors unselected. Destination-only releases absent from Platform
discovery are left `null`; obtain each exact pin with
`describeRelease(stage.code, stage.descriptor.dataType)` on that destination's
own canonical configuration graph. Review those against current owner configuration,
add the baseline descriptor digest, and bind the approved JSON bytes in `plans`.
An incomplete draft is not accepted authority. No final random activation key is
needed. Source version/config/release changes require explicit plan review and a
new checksum/revision; observation never edits or refreshes its own allowlist.

This helper is not a generator command, readiness registry or publication action.
The maintainer persists only reviewed input authority through ordinary project
source/config change control. Installed immutable Init/core/sample packs are not
edited, copied or regenerated by this feature.

## Request And Evidence

Closed request DTO:
`{contractVersion:1,planCode,checksum,revision,stageCode,mode}`.
Modes are `INSTALLATION`, `MEDIA`, `SOURCE`, `TARGET`, `BASELINE`.
TARGET additionally requires bounded `operations:[{code,operationKey}]` for each
configured root, obtained from the source read. These are lookup selectors only,
not approval or receipt claims. Target owners reread their actual pointer/receipt.

Publication SOURCE reads the exact generated nPublish request, original retained
source membership and approved activation journal/receipt. Unperformed roots are
non-current. Only legacy Product journals with an absent tenant/enterprise stamp may use
the registered Product owner's `getPublicationEnterprise(publication,request)`;
its sealed root must match the exact tenant/root/source and reviewed enterprise.
Explicit wrong/null/empty stamps and absent financial stamps never fall back.
No journal is backfilled. An exact uncached final journal reread fences owner
inspection against concurrent changes. TARGET reuses `observeSetupTarget(publication,request)` on registered
owners, returning actual `{version,revision,receipt}` without preparation, receipt
settling, repair or mutation. BackOffice compares publication/root/source/target/
operation/predecessor identities across SOURCE, TARGET and a second SOURCE read.
Financial action grants are neither checked nor widened for this read authority.
For the four typed financial policy owners only, a persisted absent predecessor
is projected as `null` after the owner proves its applied receipt against the
actual pointer, with matching reviewed tenant/enterprise, source fingerprint and
`expectedRevision + 1 === target.revision`. Missing or malformed evidence and
explicit foreign predecessors never acquire this normalization. No receipt is
rewritten or settled by observation; arbitrary target owners do not get this rule.

INSTALLATION rereads canonical nImport release discovery, every declared byte and
an exact bounded uncached generated installation receipt. CURRENT requires matching
version/checksum, successful status and a valid execution ID. Canonical typed
installers can finish without an import run; `runId` remains optional and is never
manufactured. The scoped installation state distinguishes a missing receipt, an
active attempt against the exact reviewed version and checksum (RUNNING or
FAILED), and an unknown or incompatible receipt. A missing receipt during a
same-type execution remains unknown. An unsuccessful attempt can retain an old
successful run reference, so observation supplies historical run and execution
references only for a proven current installation. The response's `checksum` is always the exact reviewed plan hash;
`releaseChecksum` carries the separate release hash. Plan/deployment response
bindings are sealed after owner output. This proves an exact
installed release, not current spending capacity, coupon eligibility, consent,
budget counters or financial/customer action authorization. Local selected owner
preflight remains unchanged and can still refuse. It does not invoke an installer.
The observer's separate source budgets are passed only to a private nImport
snapshot-reader instance; global installer bounds are unchanged. Budgets must be
positive safe integers, at most 64 MiB total / 16 MiB per payload, with payload no
larger than total. Default read budgets are 8 MiB / 4 MiB. They include the source
identity manifest and may require explicit reviewed narrowing or increase.

BASELINE reuses canonical CMS status, checks its exact generated publication and
approved journal, current Online CMS pointer and owner Media dependency proof.
Its authority projection preserves CMS non-ready states: NOT_IMPORTED, IMPORTING,
IMPORTED, PUBLICATION_PENDING, RETIRED, ROLLED_BACK, REJECTED, FAILED and
MEDIA_DEPENDENCIES_PENDING. In particular PENDING_APPROVAL remains
PUBLICATION_PENDING; it must not become UNAVAILABLE or imply NOT_STARTED.
Unknown readiness and an unproven owner READY claim become BLOCKED, with
`ready: false`. READY additionally requires a nonempty target version and matching
ONLINE state in both the canonical row and owner projection. Pending states do
not require an Online pointer read; target evidence is required to qualify READY.

The publication projection binds code, revision, state, source and target versions
to the scoped generated row. Preserve owner `releaseCode`, `releaseVersion`,
`releaseStatus`, publication `workflowRef` and `correlationId`. Allowlist approval
diagnostic source, owner, status, publication identity/state/revision, workflow
reference, task code/status, assignee, queue and operator message/action/reason.
Any supplied diagnostic publication or workflow identity must match the observed
publication. Approval-task projection contains only code, status, assignee, queue
and requiresAssignee. Publication diagnostics expose only source, owner, status,
severity, publication code/state, workflow reference, approval status and operator
message/action/reason. Added fields accept bounded strings (2048 characters),
nonnegative safe integer revisions and boolean flags; nested values are omitted.
Never spread owner objects: raw journals, lineage, review payloads, workflow
context, error details, stacks, credentials and persistence authority stay private.
These fields describe owner evidence and grant no review, approval or activation
permission. BackOffice consumes this projection unchanged; Axis must not relax its
readiness contract to compensate for observer data loss.
Assignee and queue are approved diagnostic disclosures within this exact reviewed
tenant/enterprise publication scope, not access grants or a workflow-user directory.

Later-loaded service members may override `baselineFields` through the existing
Nodics service merge, retaining bounded scalar projection and exact identity checks.
Focused observer tests exercise this override and BackOffice's diagnostic consumer,
pending/terminal states, private-field exclusion and each independent READY proof.
Shared BEFORE readiness uses INSTALLATION/MEDIA without borrowing a human's
global import/core/CMS/upload permissions. Missing, denied, changed or ambiguous
evidence is never READY. All observations are repeated and policy/plan bytes
are rechecked before return; Platform separately rechecks its effective profile.
There is no cross-request evidence cache or store;
sequential observations do not provide a distributed transaction.

INSTALLATION resolves its exact reviewed module/section through nImport's
`discoverManifestRelease`, retaining active/explicit-contribution admission and
the normal fresh manifest/source inspector. Do not discover and hash unrelated
owners for each individual stage. Both observations still inspect fresh source
bytes and receipts; narrowing discovery is not an authority cache or checksum bypass.

BackOffice `AUTHORITY_PENDING` observation failures include only an allowlisted
`reasonCode` from local binding, observation, authentication, router or tenant
errors. Unknown codes map to `ERR_BOF_00083`; messages, stacks, remote metadata
and credentials are never projected. This adds no diagnostic route or authority.

## Execution Isolation And Qualification

BackOffice uses proof only for readiness. Explicit local AFTER selection, original
human identity/enterprise, singleton dispatch and existing owner permissions still
govern writes. Unselected AFTER never submits or installs. Shared service proof
cannot initialize CMS, install BEFORE, impersonate another issuer, approve,
activate, prepare budgets or issue coupons.

The capability must participate explicitly on every receiving runtime and Platform
before the route/service/default configuration exists. Activating `publish` does
not itself enable observation or grant permission. Target-only domains additionally
resolve their registered observer from the active domain and publication context.
Each receiver still needs a locally available, approved plan for its stage.

Local tests cover positive proof, no-publication bootstrap, current configuration,
wrong principal/deployment/tenant/enterprise/plan/source/revision, confinement,
fresh changes, permission non-granting and no write dispatch. Group-free signed
principal fixtures exercise actual generated `checkAccess` and all five Commerce
source/target descendant read methods under canonical private persistence context.
The explicit-project graph test loads each enabled Native backend from the deployment and
tests target-only hook resolution with empty source registries; it writes no config.
These do not establish native signature/stamp admission, database/provider calls, service
deployment policy adoption or live financial qualification. Main owns the explicit
native grant/configuration, later build/restart and live acceptance.

The compiler consumes BackOffice target.publication (STAGED), rejecting retired
target.runtimeRole and missing publication. Derived data-package descriptors use
that publication default; explicit reviewed targetRuntimeRole pins remain intact.
Canonical endpoint binding calls applicationTargetBinding(connectionName, moduleName)
with moduleName publish. This consumer adoption does not migrate reviewed plan role
identities, authorize a topology, or rewrite installed observation evidence.

Read-only release review projections preserve nImport's canonical selectionPolicy, including EXPLICIT source selection. Dropping it cannot turn an explicitly selected Staged source into a default source. Review metadata remains inert: current destination/schema/source admission is independently enforced by nImport, and no observation grants import or publication authority.

## Shared service identity

A Commerce publication owner contributes its version service once in
`nodics.publicationDeliveryPolicy.versionProvider` in its package. Its declarative
publication cases reuse that identity independently for Staged versions and
target observations. A target has no Staged adapter or workflow through this
selection. Preserve independent service overrides, permissions, the Product
adapter and exact receipt checks.

## Initial coordinator duty

Only the selected operational coordinator hosting BackOffice and nPublish
can project the read duty from its own approved plan. Verify the reference,
checksum, tenant, profile and placement. Honor explicit caller restrictions.
This is a revocable observation permission. It cannot import, approve,
publish or replay a stage.
