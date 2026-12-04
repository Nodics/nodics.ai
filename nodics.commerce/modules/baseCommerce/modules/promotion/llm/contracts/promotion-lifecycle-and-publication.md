# Promotion contracts

## Ordinary Business Browsing

The existing `/commerce/catalog/promotions` and `/commerce/promotions` pages
publish `presentation.schemaDiscovery` with
`{path:'/business/promotions/schemas',apiVersion:'v0'}`. The standard contribution
mapper sends it as `workbenchPresentation.schemaDiscovery`; no frontend or
parallel registry is added. `GET /business/promotions/schemas` returns
`{data:{schemas:[descriptor]}}`, with only module/schema `promotion`.
`GET /business/promotions/capabilities` returns `{data:descriptor}` and
`POST /business/promotions/search` returns `{data:{records,totalCount,pageNumber,pageSize,sort}}`.
Prepared runtime routes supply descriptor API operations via the shared utility.
Missing, disabled or ambiguous owner routes refuse, with no generic endpoint fallback.

All routes retain `commerceManagement` exposure, human access-token employee
admission and `commerce.promotion.read`. View, Edit and FullControl all hold that
ordinary permission; this creates no permission or schema ACL grant. Before
canonical local persistence authority is requested, the owner independently
checks the original signed actor, tenant and enterprise aliases, employee access
and effective read permission through nRouter. Header, normalized-auth, root,
HTTP/body/query and nested search-envelope scope values may constrain but never
replace signed scope. Service/system/customer and unscoped human requests refuse.
After each generated read, original authority (including session/security claims)
must still match. This checks in-flight drift, not a new session-validation cache
or replacement for nRouter's credential/session owner.

`DefaultSchemaUtilityService` supplies effective field/query metadata.
`DefaultSchemaSafeQueryService` supplies bounded text, sort, filter and page
parsing. Generated `DefaultPromotionService.get` receives only the fixed owner
scope conjunct `{tenant,enterpriseCode}` plus the parsed query, an inclusive
projection, no recursive relationships and no item-cache reuse. Caller filters
cannot overwrite scope. Pages are bounded to 100 rows; unsupported fields,
private/scope filters, oversized paging and unsafe offsets refuse before reads.
Explicit successful envelopes, nonnegative safe query counts, unique nonempty
record identities and exact tenant/enterprise on every row are required. Foreign,
missing-scope, oversized, malformed or drifted results never become successful
empty pages. `ERR_PROMOTION_WORKBENCH_UNCONFIRMED` identifies unconfirmed owner
evidence; shared parser and generated guard failures remain failures.

The public projection is only `code`, `name`, `status`, `priority`, `validFrom`,
`validTo`, `revision` and effective `versionId`. Only fields present in the shared
descriptor are returned. Nested values in these scalar fields refuse even if a
provider ignores projection. Budgets/counters/admission receipts, conditions,
actions, approvals, seller consent, coupon/token/customer fields and enterprise
references never appear in records, query capabilities or relationships.
View and unqualified deployments remain READ_ONLY with no form or mutation
transport. Qualified Edit/FullControl receive the bounded draft editor below,
never aggregate writes, bulk operations or generated schema grants. Browsing
does not qualify complete ledger accounting or an atomic financial snapshot.

The eight existing planned pages (Discount Rules, Coupons and Promotion Codes,
Eligibility and Qualification, Priority/Combination/Stacking, Schedules and
Budgets, Promotion Evaluation, Promotion Governance and Promotion Insights)
remain DISABLED. No coupon, couponBatch, redemption, discount-decision, immutable
publication or budget-ledger schema is advertised by this discovery endpoint.
Their own existing APIs, protected projection and independent authority remain
unchanged; immutable/ledger records gain no generic editor. Existing campaign
lifecycle actions remain separately permission/owner governed, not generic CRUD.
The native `saveDraft` now delegates to the same qualified draft owner below.

`promotionBusinessWorkbenchContract.test.js` exercises actual persisted business
groups and ancestry, route guards, shared descriptor/query builders, contribution
mapping and generated read pipeline/Mongo adapter over isolated cursors. It covers
success, explicit empty/later pages, maximum-page boundaries, denial before reads,
foreign or malformed provider evidence, authority drift, unavailable owners,
privacy and later-layer field narrowing. The helper's optional isolated query
matcher does not replace production parsing or persistence. Existing analytics,
ledger and merchant projection regressions must remain green. Axis's current
wire parser is independently checked against serialized owner output, without
adding a backend dependency on the frontend repository. No local test proves
installed schema, signed-in browser, native deployment or live acceptance.

Later modules may narrow the exported projection or replace descriptor/read
members through normal loader merging, retaining original scope checks, shared
query parsing, fixed ownership, privacy and independent draft admission. Administrators
must refresh existing module discovery after deployment; they must not repair a
missing view by assigning schema administration. On refusal, restore the owning
route/schema/provider or renew legitimate authentication and retry the read;
there is no read-side repair, import, migration or live-data mutation.

## Ordinary Draft Commands

`commerce.promotion.draft.write` is the sole ordinary draft mutation permission.
Persisted Promotion Edit and FullControl definitions contain it instead of
`commerce.promotion.manage`; View retains read only. FullControl additionally
retains `commerce.coupon.seller.manage` with its existing independent fresh issuer
and consent checks. No ordinary level gains approval, legacy submit/schedule/
suspend/archive, batch issuance/reservation, budget admission or publication.
Do not infer these rights from a UI access level or grant generated schema ACLs.

`DefaultPromotionDraftService` accepts original signed human access-token employee
authority with both read and draft permissions. Tenant/enterprise aliases from
the signed claims, request, body/query and headers must agree; selectors never
grant scope. Private in-flight admission pins original authority, effective
schema, deployment qualification and generated/model ports across every await.
Canonical IdentityGovernance persistence authority is created only after this
admission. Service principals, copied flags and legacy manage alone cannot enter.
Existing builder `applyOperatorContext` also derives signed enterprise and rejects
conflicts; the ledger-only legacy unscoped read contract remains independent.

The effective runtime must already be STAGED, with Promotion publication source
versioning qualified, a CURRENT versioned `code` model and the real generated
save/update/read selectors resolving to the version-aware methods. Existing
publication, policy, budget-admission and seller-consent interceptors still run.
This change does not enable versioning, migrate legacy rows, or authorize Online
authoring. Missing qualification produces browse-only discovery and write refusal.

Workbench `apiOperations.create/update` target PUT/PATCH
`/business/promotions/drafts`. They use the existing editor wire format:

```json
{"code":"campaign-a","name":"Campaign A","priority":10}
```

```json
{"query":{"code":"campaign-a","versionId":0},"model":{"name":"Revised campaign"},"options":{"recursive":false,"returnModified":true}}
```

The existing native PUT `/promotions/drafts` accepts the create model. PATCH
`/promotions/drafts/:promotionCode` accepts the update envelope above; route code
must equal query code. Both require the new permission and delegate to the same
owner. The old hidden-code-only Save Draft lifecycle action is removed; the
descriptor supplies a real bounded form and managed version concurrency. The
existing `GENERATED_CRUD` editor shape is transport only: `savePath` is
`PROMOTION_DRAFT_OWNER_COMMAND`, delete/bulk are inactive, and no raw CRUD is granted.

Writable fields are code/name, nonnegative bounded integer priority, and ISO draft
validFrom/validTo timestamps with a positive window. Code cannot change on update.
Creation fixes DRAFT, inactive, empty conditions/actions, revision/version zero
and signed actor audit. It cannot create an executable policy. Update accepts
only existing DRAFT roots with exact scope, version and revision, refuses budget
admission/seller-consent roots, and appends one version. Status, active, approval,
conditions/actions, budgets/counters, consent, scope, publication/identity/audit
fields are never caller-writable. Existing protected values must survive readback.
Advanced policy authoring and publication remain separate responsibilities.

Every read requires exact successful generated envelopes, count and row scope.
Create requires an actual saved row; update requires acknowledged:true and exactly
one version insert, followed by exact CURRENT readback. Explicit failure markers,
including acknowledged:false alongside success codes, missing/foreign/malicious
rows, stale versions, duplicate creates, provider failures and authority drift
refuse. No local-model fallback, automatic retry, partial update or upsert exists.
An unconfirmed response may follow a committed write: reconcile by refreshing
current owner state, never blindly retrying or declaring success from the input.

`test/promotionDraftContract.test.js` supplies regression code using actual groups,
route admission, generated schema ACL checks, base/vService selectors, Promotion
interceptors and vMongodb with isolated driver I/O. It includes native saveDraft,
readback failures, cross-enterprise adoption, protected fields, replay and source
qualification, plus optional Axis parser coverage via `AXIS_WORKBENCH_CONTRACTS`.
Test code is not installed/E2E evidence. The standard business-access release
suite includes this contract alongside existing workbench and analytics coverage;
ledger, customer, merchant and publication regressions remain required.

Integration must refresh module discovery/generated contracts and import headers
once after owner source freeze. Existing preserve-on-import group records need an
explicit governed reconciliation removing legacy manage from ordinary Edit/Full
while adding draft.write, without stripping separately assigned advanced roles.
Existing sessions must renew through the authentication owner. Qualify effective
Staged versioned storage and existing immutable identity indexes before exposing
editing; keep unqualified deployments read-only. No live/data/demo changes are
part of this source batch. The eight disabled specialist pages stay unsupported.

## Scoped Publisher Persistence

Online activated reads use a separate read-only admission, never the Staged
source-versioning guard. Signed human/customer tenant and enterprise aliases
must agree. A human with `commerce.product.publish` and the effective
`publish.setup.permissions.promotion` may read only this owner's generated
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
and the effective `publish.setup.permissions.promotion` may use the owner's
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
The publisher tests in `test/promotionPolicyProvider.test.js` use real permission,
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

## Purchased Coupon Safety And Retained Rights

Purchased pool reservation, sale, delivery, claim, redemption, release and refund
revocation now require generated-owner revision acknowledgement and fresh exact
readback. A zero-match write is not a locally constructed successor. Original
reservation command/customer/order bindings survive retries; sale/delivery replay
cannot downgrade redeemed state or reset soldAt. Sale time comes from the owner
clock, not caller now. Release uses original command and status/revision CAS.

Legacy V1 capture requires an ACTIVE owner campaign with an exact authored
`purchasedCouponPolicy`. It verifies installed private Coupon persistence and the
generated Save, Update and Remove guards before writing. The owner defaults
`promotion.purchasedRights.maximumValidityDays` to 3650. An existing explicit
`enabled: false` or `qualified: false` still denies the V1 path. A true override
grants no qualification. The current campaign must be inside its sale window. First confirmed sale
retains campaign revision, conditions/actions, terms, issuer/vendor references and
purchase time; validTo derives from that purchase. Delayed delivery/replay never
restarts it. Replay and redemption use the exact persisted coupon and its original
terms. Generic Coupon writes cannot add, change or remove retained rights. V2
Coupon Offer rights still use their separate allocation and redemption owner.

Optional retained refundPolicy contains bounded windowHours and explicit REFUND/
CANCELLATION requestTypes. Missing retained policy does not authorize an automatic
refund for newly policy-backed entitlements. Order/Payment still own review and
original-payment reversal. Keep receipt/subtotal/item/cap validation, seller
authorization, and the original evidence through partial recovery and restore.

Regression fixtures: purchasedCouponLifecycleContract.test.js and the isolated
native Promotion persistence acceptance. Exported methods are later-layer customization surfaces; overrides
must retain admission, bounds, exact writes, time/replay and isolation guarantees.

Merchant coupon conditions additionally support optional `storeCodes`: nonempty,
bounded, unique canonical outlet codes. Digital Core must supply a Store-resolved
code; an omitted or ineligible outlet rejects. This restriction does not authorize
staff, supply Store facts or replace Profile DENY checks. Rich unsupported conditions
still reject. See Digital Core's merchant-redemption contract; live acceptance is
deferred, and outlet fulfillment policy defaults unqualified.

Promotion simulation is deterministic, tenant-scoped, non-mutating, priority ordered, exclusion aware, budget aware, and explainable. Redemption and campaign state changes require separate governed commands; Axis never becomes promotion-rule authority.

Governed publication and rollback cover promotion policy only. Coupon state and
consumed budgets remain live and must never be restored from a release. Separate
mixed policy/consumption fields through existing Promotion and budget-ledger
authorities before enabling an immutable publication provider. Existing restore
transport is not proof of publication safety; policy rollback must preserve
redemptions and must not replenish consumed budgets. This is a qualification
requirement; the domain integration remains pending.

## Reviewed Pre-Fix CAS Recovery

Recovery is disabled by default in `promotion.publication.legacyCasRecovery`.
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

Approve the existing nPublish rollout record for each independently prepared
Store and its exact Enterprise and nonempty retained Promotion roots. Operational
and Online Promotion consumers read that record on each decision. Before first
approval, and for a Store never selected by an approved rollout, ordinary
consumers keep their existing path. A revoked Store or an inconsistent,
unavailable, or disappearing approved record refuses. Published-only reads
require a selected Store and its exact roots.

Cart forwards its persisted Store and ignores conflicting calculation-body
Store selectors. Product forwards its resolved Store and authenticated
Enterprise to summary owners. Exercise the existing owner consumers for
Product summaries, Cart calculation and Promotion preview.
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
`promotionPublicationAuthoring` as a selectable receiver. nConfig derives admission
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

Staged Promotion rejects budget consumption, coupon mutations, redemption and
decision persistence at existing business operations. Schema pre-save/update
guards reject consumption and analytics in policy authoring; operational coupon,
batch, ledger, redemption and decision schemas reject Staged mutations through
existing pre-save/update/remove interceptors. Disabled legacy and Online roles
retain operational behavior. These source guards still require installed pipeline
and distinct physical-store qualification; they do not authorize migration.

The owner applies `schemaPolicies.promotion.publicationVersioned` only to
its exact capture sources. The STAGED publication context selects versioned
CURRENT reads and writes. ONLINE and OPERATIONAL keep these sources unversioned.
Capture additionally requires the effective tenant model returned by
`NODICS.getModels` to have `versioned === true` and
`rawSchema.versionedReadMode === 'CURRENT'`; a qualification flag alone fails.
Adding this policy name changes schema input identity: regenerate migration
plans/checksums before approval. No installed migration is implied.

The exact source schema is `promotion`, currently mixing rule policy and budget consumption. A Staged-only versioned policy record can reuse this schema only with enforced runtime/storage and write-authority separation: Staged authoring must exclude spent, analytics and operational mutations, while redemption/reversal/budget writers stay on the existing unversioned operational record. Capture retains budget limit only. Prove those routes and every writer before qualification. If policy and consumption must share the same physical record, projection alone is insufficient: split policy from consumption through existing owner services before versioning. Coupon, batch, redemption and budget-ledger stores remain operational.

Existing unversioned source rows require the reviewed owner migration before
versioned writes can be used. Exact historical reads, write routing and target
CAS and recovery remain independently verified. Retained releases preserve only
the exact past source versions they captured.
A replica-set transaction can protect a multi-record boundary but cannot invent
source history or separate policy authority from operational writers.

`promotion` rule policy only. The budget projection retains `limit`, not `spent`; coupon/batch/redemption/ledger state, approval and analytics are excluded. Simulation and budget mutations still use mixed source records, so policy/consumption separation remains a prerequisite, not an implemented migration.

`DefaultPromotionPublicationService.capturePolicy(schema, record, request)` is a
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

`DefaultPromotionPublicationService` implements
`capture`, `getVersion`, `getOnlineVersion`, `activate`, `rollback`,
`reconcile`, `resolveDependencies` and `validate`. nPublish and Process
remain the approval/lifecycle authorities. Capture reads explicitly selected
`{schema, code, versionId}` references, including exact zero, through generated
services; it retains the policy-only content under a canonical SHA256 identity.
Use that release code as `publication.sourceVersion`, not a mutable revision.
The selected references must include the exact `promotion` root and matching
version. The release excludes live consumption and coupon state.

The domain owns `promotionPolicyRelease`, `promotionPolicyPointer`, and
`promotionPolicyReceipt` schemas. Generated managed concurrency provides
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

The inherited `promotion.publication.sourceVersioningQualified` value is `null`.
The derived path requires strict `promotionPublicationAuthoring` receiver admission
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

Run the module's `test/promotionPolicyProvider.test.js` and
`test/promotionPublicationPolicyBoundary.test.js` with Node's test runner.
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

Promotion resolves governed Store selection before returning retained policy or
mutating a published budget. Missing activation pointers, receipts or retained
policy refuse after selection. `readActivated` verifies the pointer's durable
receipt, committed revision, target version and content fingerprint.

`DefaultPromotionOperationService.promotions` loads activated policy and current
consumption for preview, quote and apply. First-use budget admission freshly
checks the exact selected Store root and retained policy immediately before an
insert. Existing scoped budget-owner and ledger checks still govern consumption
and reversal.

The Promotion module binds its domain adapter and version provider to
`DefaultPromotionPublicationService` in STAGED and its workflow provider to
`DefaultPublicationApprovalWorkflowService`. ONLINE and OPERATIONAL resolve
all three to null. Receiver admission, reviewer authority and installed data
qualification are independent. The action callback delegates directly to
`DefaultPublicationApprovalCallbackService.applyDecision` with a fixed domain
and action key; it never accepts a body-selected domain or approval decision.
The owner manifest declares the EXPLICIT Process definition
`promotion:promotionPublicationWorkflow@0.0.1` under `data/init-v001`.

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

Customer Promotion preview/apply resolves any explicitly supplied Store through
`DefaultStoreContextService.resolveStoreCode` before selecting policy readers.
Top-level, payload and query Store identifiers must agree; malformed/conflicting
identifiers fail before reads. The validated identifier is forwarded in owner
context without replacing authenticated tenant/customer identity or mutating
caller authentication. A missing Store preserves legacy behavior; an unselected
Store keeps its existing policy path. A selected Store reads the retained policy
without mutable fallback. Preview remains non-mutating. Public-controller tests
cover these boundaries; Cart's persisted Store handoff is separate.

Activated Promotion reads reuse `DefaultPromotionOperationService.serviceAuthData`
for the same private owner-read boundary as legacy policy reads. Before creating
that detached context, require authenticated tenant/enterprise and reject any
conflicting request or authentication scope aliases. Never mutate incoming auth,
grant customers direct pointer access, or relax schema ACLs. Retained policy and
current-consumption reads use that bounded owner context; preview still performs
no redemption or budget mutation. Tests use customer-only groups and reject
missing/foreign scope before constructing owner authorization.
