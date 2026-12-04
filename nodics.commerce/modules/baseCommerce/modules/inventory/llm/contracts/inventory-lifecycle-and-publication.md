# Operational Import Admission

## Scoped Publisher Persistence

Online activated reads use a separate read-only admission, never the Staged
source-versioning guard. Signed human/customer tenant and enterprise aliases
must agree. A human with `commerce.product.publish` and the effective
`publish.setup.permissions.inventory` may read only this owner's generated
release, pointer and receipt services through canonical local persistence
authority. This does not require a separate lifecycle-create permission unless
it is the selected domain permission. It does not authorize mutable operational
rows, generic CRUD, capture, retention writes or target activation. Ordinary
consumers keep their original schema authorization; service claims are never
rewritten or elevated. The original caller stays unchanged.

Activated reads pin scope and root before asynchronous persistence calls and
preserve exact current-pointer, receipt, root and immutable-release checks.
Missing or corrupt evidence fails without mutable fallback or read-side repair.
The shared `nodics.commerce/test/helpers/policyActivatedReadAdmission.js`
contract covers actual owner reads, real permission/identity/schema access
owners, scope and permission denials, ordinary consumers and zero writes.
Promotion additionally exercises its actual human budget context/policy path.
Persistence ports remain isolated; native installed acceptance is separate.

An authenticated human with `publish.lifecycle.create`, `commerce.product.publish`
and the effective `publish.setup.permissions.inventory` may use the owner's
existing Staged capture/retention path without generic schema CRUD grants.
Before requesting canonical local persistence authority, require an access
identity, original actor, matching signed tenant/enterprise aliases and qualified
Staged source selection. Generated reads remain exact-version and scoped;
capturePolicy independently rejects foreign responses before any retained write.
Only policy retention receives this authority, never operational balances,
coupon stock or consumption. nPublish receives the original authenticated claims
and retains approval/lifecycle authority. Detached source input and authentication
prevent await-boundary replacement. Missing permission keeps ordinary schema
authorization; it never triggers an owner-authority fallback.
The publisher tests in `test/inventoryPolicyProvider.test.js` use real permission,
access and identity owners with isolated persistence doubles. They do not qualify
installed identity, persistence or native publication by themselves.

## Cross-Enterprise Runtime Handoff

Deployment identity and publication business scope are distinct. Keep the original
signed runtime claims and all supplied request enterprise aliases consistent;
derive business scope from `publication.enterpriseCode`, or `enterpriseCode` on
the source authorization command. Require the actual service-token owner for this
module. Cross-business scope additionally requires nPublish's shared
`openRuntimeEnterprise`, which checks the approved Enterprise in the tenant’s
governed `publish / runtimeEnterprises` scope and rechecks its decision before
continuing. A deployment can explicitly deny cross-Enterprise use. The prior
compatibility list is eligible only after confirmed absence with legacy enablement.

The source independently checks its qualified Staged role and exact stored
nPublish intent: domain, tenant, business enterprise, root, source version,
operation key, state and pointer preconditions. The target requires that exact
authorization fingerprint before private persistence. Canonical local system
authority is bounded to those owner reads/writes; it never rewrites signed
deployment identity or grants ordinary schema CRUD.

Transport uses the selected named runtime connection, internal runtime token and
tenant header only. Business identity remains in the bounded payload, never a
forwarded human enterprise header or access token. The owner suite's shared
`nodics.commerce/test/helpers/policyRuntimeEnterprise.js` covers the actual
service-token, workflow, source/target and transport owners with group-free
deployment claims and isolated persistence/HTTP ports. It proves source
regressions, not JWT verification, native topology or installed qualification.

`DefaultInventoryOperationService.validateImportTarget` rejects operational
targets on Staged. Generated balance/movement/reservation preSave, preUpdate
and preRemove hooks enforce the same boundary; owner balance and movement
writers reject before persistence. Warehouse publication is unchanged.

`OPERATIONAL_VERSIONED` stock snapshots also refuse on Online: immutable files
do not prove approved opening stock, movement provenance or permission to
replace derived balances. Use existing Inventory operations with authorization,
revision and idempotency contracts. No new flags, approval registry or fabricated
movements are introduced. Offline tests do not qualify runtime migration,
existing balance reconciliation or business approval.

## Inventory contracts

The activated owner reads and target recovery below use retained policy revisions.

Governed publication and rollback cover warehouse configuration only, never live
stock balances, availability, reservations or allocations. Existing inventory
restore transport must not be used wholesale as a publication rollback provider.
Customer availability checks continue to use live Inventory authority regardless
of the activated catalogue version. Provider qualification must prove these
values remain unchanged across activation, retry and rollback. Use the Inventory
policy-provider and activated Cart tests for source verification. Installed
stock reconciliation requires its own evidence.

## Reviewed Pre-Fix CAS Recovery

Recovery is disabled by default in `inventory.publication.legacyCasRecovery`.
It is not generic pointer repair. Enable only an explicitly reviewed operation
on both Staged and Online, using identical entries under `operations`:
`{tenant, enterpriseCode, publicationCode, operationKey, rootType, rootCode,
sourceVersion, reason, approvedBy, approvalReference}`. No wildcard, inferred
latest version, replacement publication or new receipt identity is accepted.
Remove the opt-in after qualification. Preserve the original failed evidence.

Resume the original FAILED publication through the existing nPublish retry API
with its latest expected revision, request renewed approval after validation,
then claim and complete the normal Process approval task. Retry preserves the
original activation operation; never impersonate a service or call activate
directly to bypass renewed approval. Independent Staged authorization grants recovery
only for the configured pinned first activation in ACTIVATING state with null
predecessor and previous revision zero. The target controller never accepts a
body/request-supplied recovery grant. Completed historical tasks are not repeated;
the renewed approval has its own normal Process evidence on the same publication.

The target requires the exact unapplied revision-zero receipt and matching
revision-zero pointer, original operation, root, retained source digest, null
predecessor, and no competing receipt history. Effective pointer/receipt models
must be ordinary managed-counter models. A single generated managed CAS adds
`legacyCasRecovery` evidence to the existing pointer, including reviewer,
approval reference, reason, timestamp and fingerprints of the prior records.
The shared concurrency service alone advances revision; owner code never assigns
or increments it. Standard settleReceipt checks remain unchanged. A lost response
must read back the identical evidence at revision one; receipt completion can
then retry normally. Later-pointer, ABA, foreign-scope and conflicting evidence
remain failures. No operational data or lifecycle journal is rewritten.

This adds an optional object on the private pointer schema only. Coordinate
generated artifacts and installed validator adoption before enabling recovery;
no source authoring schema, historical data-release checksum or version migration
is changed. Tests use the actual vService update entry point and shared managed
concurrency against an independent atomic provider double. This is source proof,
not permission to repair live records or a claim of database qualification.

## Isolated Delivery Qualification

Use the existing nPublish approval flow on the Online or Operational receiver.
The tenant's approved `publicationDeliveryPolicy:inventory` snapshot selects each
Store, owning Enterprise and its exact nonempty retained root list. A draft
requires separate approval before it can affect delivery. A local receiver
without an adopted policy and a healthy unselected Store retain their ordinary
consumer path. A revoked Store, an invalid policy and an unreadable policy
refuse delivery. Published-only reads require an approved Store and recheck
its selection after loading the retained roots.

Inventory joins approved warehouse policy to current balances in the same
business Enterprise. Warehouse rollout leaves reservation and stock transaction
rules under the operational Inventory owner.
The Store policy does not grant publication authority or establish runtime
acceptance. Cart forwards its persisted Store. Product forwards resolved
Store and Enterprise context to the summary owner.
Exercise ordinary customer routes through their existing owner consumers,
including Product summaries, Cart calculation and Promotion preview as applicable.
Stock/reservations, coupon state and budget consumption must remain unchanged.
An empty Inventory result is valid without inventing balances; Promotion preview
does not consume budget. Tax remains asynchronous in Cart. Cross-owner fixtures
and runtime/grant selection must be coordinated, not implemented as owner bypasses.
Read target pointers and receipts separately from route responses; callable
activated readers or source tests alone do not establish customer-route delivery.

## Publication Qualification Boundary

### Local Governed API Qualification

The owner route `POST /publication/policy` (beneath the configured module API
prefix) invokes exact capture and nPublish creation. The owner declares
`inventoryPublicationAuthoring` as a selectable receiver. nConfig derives admission
for the selected Staged publication owner. nRouter requires that exact category
admission. A deployment can set the category's `enabled` value to `false` to deny
the route.
It requires an access token, runtimeConfigAdminUserGroup and
`publish.lifecycle.create`; its facade derives tenant, enterprise and actor
from authenticated context, never body fields.

Body: `{publicationCode, rootType, rootCode, references:[{schema,code,versionId}]}`.
Use the returned publication code/revision with existing nPublish
`POST /publications/:publicationCode/validate`, then
`POST /publications/:publicationCode/request-approval`, each with the latest
`expectedRevision`. Complete the resulting Process task through the normal
claim/complete APIs with an APPROVE decision. The fixed callback performs
approval and activation. Publish a second approved version before testing
`POST /publications/:publicationCode/rollback`; the first version has no
previous retained target. Do not call internal target mutation routes manually.

Staged binds this owner's domain/version provider and shared
`DefaultPublicationApprovalWorkflowService`, with
`publication.targetTransportProvider` selecting the owner transport. The
deployment graph resolves the Online target and its Staged source authority.
An operator may override a connection. Remote calls retain the trusted tenant
and require the existing runtime credentials and service grants.
Process uses its installed approval definition and fixed callback adapter.
An nPublish reviewer approves delivery for the Store and its exact retained
roots once their pointers are active. Installed qualification and schema
migration approval remain separate.

Applied receipt replay is successful only while the current root pointer matches
the receipt's pointer identity, receipt code, target version and committed revision.
Later activation or rollback supersedes that success, including an ABA return to
the same version; activation replay and reconciliation must report a conflict.
Historical applied evidence must never be presented as current Online success.

### Remaining Source Qualification

Ordinary Staged source saves and updates also run owner schema pre-interceptors
that resolve the effective tenant model and require versioned CURRENT storage.
This check precedes the existing generated versioned writer, does not rely on
sourceVersioningQualified alone, and adds no schema fields or migration inputs.
Disabled/default and operational target behavior remain unchanged. Source tests
exercise the guards and existing versioned writer contracts; installed HTTP
authoring and immutable-history verification remain live qualification gates.

The owner applies `schemaPolicies.inventory.publicationVersioned` only to
its exact capture sources. The STAGED publication context selects versioned
CURRENT reads and writes. ONLINE and OPERATIONAL keep these sources unversioned.
Capture additionally requires the effective tenant model returned by
`NODICS.getModels` to have `versioned === true` and
`rawSchema.versionedReadMode === 'CURRENT'`; a qualification flag alone fails.
Adding this policy name changes schema input identity: regenerate migration
plans/checksums before approval. No installed migration is implied.

The exact source schema is `warehouse`, not stock balances, reservations or allocations. Warehouse master policy is already separated from those operational stores; this capture does not require a new physical split. Qualify Staged warehouse history and keep operational stock stores unversioned and untouched.

Existing unversioned source rows require the reviewed owner migration before
versioned writes can be used. Exact historical reads, write routing and target
CAS and recovery remain independently verified. Retained releases preserve only
the exact past source versions they captured.
A replica-set transaction can protect a multi-record boundary but cannot invent
source history or separate policy authority from operational writers.

`warehouse` configuration only. Balances, reservations, allocations, movements and availability remain live; warehouse priority rollback must not restore stock.

`DefaultInventoryPublicationService.capturePolicy(schema, record, request)` is a
side-effect-free, detached allowlist projection of a supplied exact-version record.
It rejects missing or malformed version identities and tenant/enterprise mismatch.
Version zero is an exact identity, never shorthand for latest. A caller-supplied
record with `versionId` is **not** proof of immutable storage or complete capture.
The owning version reader must resolve and verify the retained version first.
Later domain extensions may extend `policyFields`; they must retain exclusions
and scope checks. Unknown operational fields must not be copied wholesale.

The existing `restoreOperational` transport now rejects with `ERR_PUB_00006`
before any read/write. Its earlier mutable save behavior was not hidden
preparation and could bypass publication approval. No provider registration,
versioning opt-in, migration execution or runtime mutation is enabled here.
Legacy acceptance callers must stop using this transport as publication evidence.

### Callable Provider And Target

`DefaultInventoryPublicationService` implements
`capture`, `getVersion`, `getOnlineVersion`, `activate`, `rollback`,
`reconcile`, `resolveDependencies` and `validate`. nPublish and Process
remain the approval/lifecycle authorities. Capture reads explicitly selected
`{schema, code, versionId}` references, including exact zero, through generated
services; it retains the policy-only content under a canonical SHA256 identity.
Use that release code as `publication.sourceVersion`, not a mutable revision.
The selected references must include the exact `warehouse` root and matching
version. The release excludes stock and reservations.

The domain owns `inventoryPolicyRelease`, `inventoryPolicyPointer`, and
`inventoryPolicyReceipt` schemas. Generated managed concurrency provides
insert-only revision-zero creation and revision-checked CAS. These schemas opt
out of authoring version history and expose no generic router. They contain
policy and target operation evidence only, not a second approval journal.

`prepareTarget` retains policy without writing a pointer. `switchTarget`
persists an operation receipt before CAS; the pointer records the receipt and
target version in the same update. It finalizes the previous pointer's receipt
before another operation can supersede that evidence. Lost responses recover
from durable records, not recomputed previous versions. Conflicts reject;
reconcile completes evidence only, never repairs a pointer to a guessed version.
Rollback selects a retained release and never writes operational stores.
An initial release with no previous version has no retained rollback target and
is rejected for rollback; withdrawal is not implemented here.

The shared `v1` receipt returns operationKey, publicationCode, sourceVersion,
targetVersion, previousOnlineVersion and applied evidence. nPublish must persist
`activationOperation.previousOnlineRevision` from `getOnlineVersion().revision`
alongside its existing key and previousOnlineVersion. This prevents ABA changes
from being accepted merely because the root returns to the same version.
First execution requires that revision before changing the target pointer.

`readActivated` loads only the retained version selected by the root pointer.
Domain readers are `selectActivated` (Pricing), `decideActivated` (Tax),
`sourceActivated` (Inventory), and `simulateActivated`/
`readActivatedWithConsumption` (Promotion), on their respective services.
Inventory combines warehouse policy with current balances. Promotion combines
retained rule/budget-limit policy with current spent from the existing Promotion
record; missing consumption rejects instead of assuming zero. Publication and rollback preserve those live records. Each ordinary consumer
checks its Store’s approved nPublish rollout before selecting retained policy.

### Deployment And Qualification

The inherited `inventory.publication.sourceVersioningQualified` value is `null`.
The derived path requires strict `inventoryPublicationAuthoring` receiver admission
on the active local Staged owner. For fresh capture, nPublish verifies the exact
tenant's generated CURRENT, history and versioned write dispatch, installed
version uniqueness and absence of unversioned rows. Explicit `false` denies source
use. Explicit `true` retains compatibility for separately qualified deployments.
Keep signed operation checks, publication approval, previously retained evidence
and normal migration and restore procedures. The derived check creates no
migration journal, approval or publication.

The owner module transport uses DefaultModuleService and the runtime internal
token. The owner resolves the target connection from module ownership and
publication context, with support for an explicit deployment connection.
The internal-service routes under `/publication/policy` expose prepare, status,
activate and reconcile. Target controllers preserve authenticated tenant/enterprise
context and do not take identity from the body. Deployment must qualify that
scope propagation and service grants; missing enterprise context rejects.
There is no source fallback and no new authentication/provider registry.

Before using the Staged provider in a deployment, verify the installed
schemas, managed revision and unique indexes, retained pointer revision,
cross-runtime admission and migration evidence.

### Validation And Extension

Run the module's `test/inventoryPolicyProvider.test.js` and
`test/inventoryPublicationPolicyBoundary.test.js` with Node's test runner.
Coverage uses independent managed-CAS doubles for hidden preparation, exact-zero
capture, retained reads after source edits, replay, lost pointer responses,
interrupted receipt completion, ABA conflict, rollback, cross-enterprise rejection,
operational exclusion and activated reads. It is not MongoDB, generated-pipeline
or live Process acceptance evidence.

Later layers may extend policy fields or replace configured transport/persistence
through the existing service composition; preserve exact identities, scope,
counter exclusions, receipt atomicity, root CAS and nPublish authority. Operators
must qualify the actual receiver and retained source before activation. Partner developers,
maintainers and AI tools must qualify the effective overrides; business users
continue to receive publication authority through the existing Process journey.

## Configured Consumers And Process Callback

An adopted Store reads the roots selected by its approved nPublish rollout
record. Missing active pointers, mismatched receipts and unavailable retained
policy reject the read. `readActivated` verifies the durable receipt identity,
committed revision, target version and content fingerprint.

`DefaultCustomerAvailabilitySummaryService.summarize` joins approved warehouse
policy with live balances in the same Enterprise and uses the existing sourcing
service. Live quantities remain live and a selected Store excludes warehouses
without an active retained policy. Ordinary unselected Stores continue using
Inventory's live sourcing path.

The Inventory module binds its domain adapter and version provider to
`DefaultInventoryPublicationService` in STAGED and its workflow provider to
`DefaultPublicationApprovalWorkflowService`. ONLINE and OPERATIONAL resolve
all three to null. Receiver admission, reviewer authority and installed data
qualification are independent. The action callback delegates directly to
`DefaultPublicationApprovalCallbackService.applyDecision` with a fixed domain
and action key; it never accepts a body-selected domain or approval decision.
The owner manifest declares the EXPLICIT Process definition
`inventory:inventoryPublicationWorkflow@0.0.1` under `data/init-v001`.

Private pointer and receipt storage omits unset optional string fields. Never
persist null for initial pointer version/receiptCode or first-release
previousOnlineVersion. Status, replay checks and nPublish receipt responses
normalize absence to explicit null without modifying stored records. Original
lineage remains stable through retry, reconciliation and rollback. Regression
coverage compiles the owner's Mongo validator and checks its required/string
constraints at persistence boundaries; live database qualification is separate.

The fixed target controller takes one structured clone of the operation payload
before validation. Validation, reverse authorization and execution use that same
detached snapshot; execution must never re-read caller body aliases after an
await. Local persistence captures authenticated values after principal validation
and before awaiting transport. Transport retains its original caller context;
neither snapshotting nor local authority may mutate incoming authentication.
Regression tests must mutate nested release/publication identities, activation
targets and pointer preconditions during authorization, not only before dispatch.

Private publication persistence uses the existing Identity Governance system
context only after secured route authorization, fixed runtime/module identity,
tenant/enterprise scope, exact operation and target role/root validation.
Target effects additionally require independent Staged authorization. A new local
context must not be requested for preparation until the actual release code,
payload digest, root and tenant/enterprise scope match the publication source
version and authorized command. An optional targetVersion must agree with the
release; preparation derives its command version from that verified release.
A new local
context merges `DefaultIdentityGovernanceService.getSystemAuthData()`; incoming
requests and reverse transport retain the original authenticated context.
The reverse authorization endpoint applies the same runtime/scope and operation
checks before its private nPublish intent read, then validates the stored domain,
scope, root and pinned operation before granting authority. This never changes
ACLs, JWTs, operational records, or general-purpose model access. Negative
principal/scope/operation checks must fail before requesting local system authority.

Target mutation routes additionally require a runtime principal and independent
Staged authorization through `publication.sourceAuthority` for this owner and
the STAGED publication context. Active deployment ownership supplies the
non-default connection unless the deployment overrides it. Source authorization reads the
stored nPublish record and validates exact root, source, operation and pointer
preconditions. Caller-supplied approval and internal tokens alone cannot authorize
a mutation. The existing module transport propagates trusted tenant/enterprise
headers; deployment still must qualify grants and scope propagation.

Cart's calculation ports now adopt activated domain readers when enabled,
without mutable Pricing/Tax pre-reads; Inventory retains live stock/coupon
checks and Tax's configured Promise is awaited. See Cart's activated policy
calculation contract and cartActivatedPolicyPorts.test.js. Generate source-derived
artifacts only after all owners are stable. Runtime registration, installed
migration, real database CAS and authenticated Process acceptance remain
unqualified by unit tests.
