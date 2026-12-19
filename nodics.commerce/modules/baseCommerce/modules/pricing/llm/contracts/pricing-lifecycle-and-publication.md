# Pricing contracts

## Publication Writer Admission

The existing shared internal route permission and signed `pricing` module claim
admit transport, not publication writes. Online `prepare`, `activate` and
`reconcile` require exactly one caller in `pricing.publication.sourceAuthority.callers`.
Staged `authorize` independently requires exactly one caller in
`pricing.publication.target.callers`. These extend the existing explicitly selected
transport bindings; they are not a new credential, publication lifecycle or registry.
The binding identifies Pricing and its publication authority. The source must be
Staged. The target must be Online or Operational. Without a connection override,
the existing deployment ownership graph must resolve one peer. Its project,
environment and server must agree with the exact signed caller. Revalidate the
resolved binding across awaits. An intentional non-default connection can still
bind a separately managed deployment.
Each caller has exactly these fields, supplied only by a reviewed deployment layer:

```json
{
  "tenant": "reviewedTenant",
  "principalEnterpriseCode": "deploymentEnterprise",
  "serviceId": "existingServicePrincipal",
  "projectCode": "reviewedProject",
  "environmentCode": "reviewedEnvironment",
  "serverCode": "reviewedServer",
  "instanceCode": "reviewedInstance",
  "assignmentCode": "existingProfileDeploymentAssignment"
}
```

All fields match the original router-verified Profile runtime principal; instance
also matches `runtimeInstanceId`. Caller arrays contain at most 100 exact entries.
Absent, empty, malformed, wildcard or ambiguous matches deny. No body flag, header,
discovered lease, role name or a genuine stored operation can substitute for this
deployment binding. Existing route groups/permissions and module checks still apply.
The configured four-or-other explicit enterprise selection is not expanded by a
caller match. Original claims and effective binding/enterprise policy are rechecked
after asynchronous source authorization and before private persistence/proof return.
Fixed controller dispatch binds that continuation privately to the exact target
context for the entire operation. Owner reads recheck before and after awaits;
retention, pointer CAS, receipt completion and reviewed legacy-recovery updates
recheck immediately before invoking their generated write ports. A target-side
Product proof/read cannot outlive the original caller or binding. The private
continuation is not a body flag or caller-supplied callback, and copied/retired
contexts refuse. It is retired in `finally`, including failure paths. Internal
non-HTTP provider contexts keep their existing trusted owner contract; this does
not contribute a generic persistence grant or a public registration factory.
Independent stored publication, version, original operation and CAS preconditions
remain mandatory. Claims are never rewritten to obtain writer admission.

`row-evidence` and `status` remain independent fixed reads under their existing
permissions, scope and owner-proof checks. Legacy operational restore stays disabled.
Process callbacks retain their separate claimed-execution admission and cannot
self-approve through these bindings.

Migration is explicit and bounded: before deploying the guard, Online maps its
already qualified Staged publisher on `sourceAuthority.callers`; Staged maps its
already qualified Online authorization callback on `target.callers`. Preserve their
actual Profile deployment assignments, tenant and principal enterprise. Later
configuration may use the existing `$config: replace` array contract. Missing mappings
fail closed, with no permissive compatibility mode or automatic grant migration.
Read-only evidence callers receive neither mapping. The framework defaults contain
empty caller arrays and no project-specific identities. No restart, grant, installed
tenant extension or runtime enablement is implied by these source changes.

`pricingRowPublicationContract.test.js` exercises actual source/target controllers,
runtime/group/permission checks and managed writers for book and row publication.
It proves a read caller with a genuine stored activation is denied before source
reads/target writes, bound publishers and callbacks work, exact replay is preserved,
row reads remain write-free, and caller/config drift retires authority. The provider
suite supplies explicit isolated caller mappings rather than bypassing the guard.
Target-read drift probes cover Product proof, retention lookup, release, pointer and
receipt reads plus unfinished-receipt reconciliation, with zero subsequent managed
writes. Copied/retired continuation and fresh-request recovery are permanent regressions.

## Individual Row Releases

The existing employee-authenticated `POST /nodics/pricing/v0/publication/policy`
also accepts `rootType: priceRow`. The effective runtime prefix/version still
comes from nRouter. Existing route groups, permissions, source versioning,
Staged qualification, nPublish lifecycle and Process approval are unchanged.
The caller must be a signed human publisher in the book/Product enterprise.
Runtime service claims, a body enterprise, a changed header or a self-approval
flag cannot substitute for that identity. No runtime business delegation is
contributed by this capability.

```json
{
  "publicationCode": "reviewed-row-release",
  "rootType": "priceRow",
  "rootCode": "reviewed-row",
  "references": [
    {"schema": "priceBook", "code": "existing-book", "versionId": 0},
    {"schema": "priceRow", "code": "reviewed-row", "versionId": 0}
  ],
  "productReference": {
    "publicationCode": "approved-product-release",
    "productCode": "reviewed-product",
    "storeCode": "reviewed-store",
    "sourceVersion": "1",
    "targetVersion": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
  }
}
```

This captures exactly one row and its existing exact book version, never a
replacement single-row book or an implicit latest reference. The Product
reference distinguishes the sealed scalar source version from the approved
manifest digest. Pricing independently reads the existing nPublish request,
immutable Product graph and Product owner target pointer/receipt. It derives
the original activation key/revision; caller-supplied evidence is not used.
The Pricing release digest binds those coordinates and includes the exact
Product dependency in nPublish validation. Capture returns an ordinary STAGED
Pricing publication, not an approval, Online outcome or automatic activation.

Axis continues with the existing `POST /nodics/publish/v0/publications/:code/validate`
and `/request-approval`, each using the latest `expectedRevision` and the real
employee credentials. Existing Process task claiming/completion and its fixed
Pricing callback own approval/activation. Do not call internal target methods,
mint a runtime token, change groups or replay unrelated prices from the UI.

A row has its own existing Pricing pointer/receipt and immutable book/Product/
Store anchor. Target preparation is hidden; managed CAS, lost-response recovery,
superseded-operation rejection and rollback remain the same lifecycle. A later
row publication cannot move that row identity to another book/Product/Store.
It does not change the book pointer, source rows or unrelated rows. Product
activation revision changes, including ABA back to the same digest, fail closed.

Individual-row delivery derives from the matching committed row pointers for
books in the Store's approved nPublish rollout. An explicit customer
`pricing.publication.delivery.rowReleases: false` continues to restrict delivery
to whole books. The existing private pointer schema has optional
`priceBookCode`, `productCode`, `storeCode` selectors derived only from an approved
row release. An unprepared or uncommitted row cannot extend the rollout.
Delivery reads at most the existing dependency bound plus one row pointer per
selected book/Store and rejects overflow, incomplete pages or foreign results.
It verifies the current row receipt and exact immutable book anchor before
overlaying only the row identity on the selected book snapshot. No operational
price/source fallback or read-side repair is permitted.

Every selected consumer must provide its actual retained Product pins through
the internal owner request:
`productReferences: [{productCode, storeCode, targetVersion}]`, plus `productCode`
or bounded `productCodes`. The target version comes from retained Product
projection `publicationVersion`, never request-body classification or Pricing's
own reference. Pricing compares the consumed pin and fresh Product owner proof
before/after delivery, and rechecks book/row pointers and caller selection.
Missing, malformed or drifted pins refuse rather than return an older row.
Product discovery now forwards its already retained result versions. Cart and
native merchant evidence resolve transaction identities through Product's
`consumerReferences`, which uses activated search plus exact retained readback,
checks scope and optional SKU/variant membership, and refuses inert activation.
They first call Pricing's `rowProductCodes`: it reuses `rowPointers` and the
existing bounded configured-book/exact-Store query to select only requested
Products with relevant row candidates. A global row-delivery flag alone must
not request Product authority for book-only or unrelated baskets. Empty selection
preserves their original prices and existing Pricing-only delegation. Candidate
enumeration errors or authority/configuration drift refuse, not an empty result.
The gate conveys neither a Product version nor delivery proof. `readConfigured`
independently enumerates current candidates again; a relevant row appearing after
the gate requires its missing Product pin and fails closed. Merchant's second
fresh delivery read retains this check before returning priced evidence.
They overwrite caller pins; they never derive pins from Pricing or CURRENT/latest
Product records. Cart forwards its persisted locale and entry SKU. Merchant
evidence carries the same pins across both fresh Pricing reads and retains its
private exact-request admission and original signed runtime. Caller pins alone
grant no authority. Deployment enablement still requires installed Product and
Pricing owner transport/schema qualification and native acceptance.

Delegated merchant Pricing persistence auth is never forwarded to Product.
Product receives only the original signed auth and refuses foreign enterprise
aliases/system persistence claims. An existing Pricing business-caller grant
does not supply Product delegation; consuming a relevant cross-namespace merchant
row remains blocked without an independently qualified Product-owned admission. No such
grant or admission is added here.

The existing capture route requires an access token,
`runtimeConfigAdminUserGroup` and `publish.lifecycle.create`; owner admission also
requires `commerce.product.publish` and the effective
`publish.setup.permissions.pricing`. Signed tenant/enterprise aliases must agree
with the book/Store owner. Waste administrator/read permissions do not imply
these grants. Select an already authorized Profile member in the legitimate
Store enterprise; never add membership, rewrite a token or substitute a header.

Human row source authoring remains the existing Staged generated PriceRow API
under its schema, property and signed enterprise rules. A runtime cannot author
into a foreign Store/book enterprise by selecting it in a body or header.
Any separate reviewed-intent authoring operation must independently resolve the
source owner's original terms and namespace; no such delegation or runtime
authoring route is enabled here. Source authoring, publication, digital binding,
asset ownership, settlement and physical custody remain separate authorities.

`test/pricingRowPublicationContract.test.js` uses actual managed base/vService
save/update persistence with isolated atomic driver ports. It covers exact
capture, original employee HTTP mapping, namespace/service refusals, hidden
preparation, pointer/receipt CAS, concurrent activation, replay/lost response,
unrelated-price isolation, consumed pins, Product/book/authority drift, ABA and
bounded read failures, and actual Product-summary/Cart-calculation consumer
wiring. `pricingMerchantEvidenceContract.test.js` preserves the merchant private
admission and checks exact pins, mismatch and owner-failure refusal. These tests
are not installed/native acceptance.

## Exact Row Evidence

`POST /publication/policy/row-evidence` accepts exactly
`{contractVersion:1,enterpriseCode,priceRowCode,priceBookCode,productReference}`.
The Product reference is the five-key independently resolved immutable reference,
not latest lookup or classification. Admission requires the original private
`requireRuntimePrincipal(pricing)`, existing `authSecurity.internalToken.routePermission`,
signed tenant/namespace consistency and, for a distinct business namespace, the
existing nPublish `openRuntimeEnterprise` admission for the signed runtime
and target Enterprise. A revoked decision or explicit deployment denial refuses
the read. The owner preserves both namespaces through its final check.

The owner requires Online role, selected individual-row delivery/Store/book,
exact row pointer/release/book/Product anchor, effective quantity-one price without
conflicts and genuine current activation receipt. It reuses configured delivery's
fresh Product proof and stable pointers, then rechecks Product/book/receipt and
original authority before returning. Missing permissions, disabled delivery,
incompatible/ABA Product state, stale pointers, owner failures or mutable fallback
refuse; the method performs no authoring, repair, approval or financial mutation.

The standard `{code:"SUC_SYS_00000",result:...}` response contains
`{contractVersion:1,tenant,enterpriseCode,row,productReference,publicationCode,sourceVersion,targetVersion,pointerRevision,activationOperationKey,receiptCode}`.
`row` is `{code,priceBookCode,productCode,unitAmount,currency,minQuantity:"1",active}`.
Source/target versions and operation/receipt fields come from retained activation
evidence. Waste must independently match original intent terms and recheck this
read before completion; the DTO itself is not a grant or sale/binding outcome.
The row contract suite exercises actual managed persistence, the real runtime
principal validator and controller, original private identity, denial and drift.

## Scoped Publisher Persistence

[Policy publisher access](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-publisher-access) governs this domain. Resolve
`publish.setup.permissions.pricing` and verify `test/pricingPolicyProvider.test.js`.

## Cross-Enterprise Runtime Handoff

[Policy transport and private persistence](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-transport-and-private-persistence) applies to this owner. Preserve the original signed caller across the handoff.

Pricing selects only active tenant/currency books and effective product rows, requires a unique highest applicable quantity tier, returns every conflicting row code without a selection on a tie, and produces exact immutable decision evidence. Browser code and archived gComm are not pricing authorities.

## Source authoring APIs

The owning schemas select the existing `schemaOperations` router group; no
module-specific duplicate routes are maintained. Effective metadata permits
search/read/create/update for the source record, with Staged required for writes.
Delete/bulk remain rejected by source policy. Other read-only projections retain
their own policy; ingestion and publication stay domain-owned.

Schema Utility projects actual paths, methods, versions and activation. Consumers
use the advertised or standard canonical resource once; no error triggers another
transport. Shared `schemaApi.readPermission/writePermission` defaults use
`system.schema.view/manage` with exposure category `schemaApi`, in addition to
schema/property/tenant/ownership checks. No obsolete owner-specific authoring
permission defaults remain. Update grants through their existing authority.

Preserve generated raw-model PUT and query/model PATCH contracts, original
revisions, persisted responses, Staged enforcement and domain publication.
Source/prepared tests do not establish live authentication or persisted grants.

## Reviewed Pre-Fix CAS Recovery

Keep `pricing.publication.legacyCasRecovery` disabled by default.
Apply only the [conditional recovery rule](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#conditional-policy-recovery).

## Isolated Delivery Qualification

Approve the exact Store and its nonempty, unique Pricing roots through the
existing nPublish rollout. A selected Store requires retained policies and
current publication evidence for those roots. Ordinary consumers retain their
existing path for unselected Stores and before adoption. Revocations, corrupt
rollouts, read failures and approval changes refuse. Direct `readConfigured`
calls require selection. Cart forwards the persisted Store. Product forwards
its resolved Store and authenticated Enterprise to summary owners.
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
`pricingPublicationAuthoring` as a selectable receiver. nConfig derives admission
for the selected Staged publication owner. nRouter requires that exact category
admission. A deployment can set the category's `enabled` value to `false` to deny
the route.
It requires an access token, runtimeConfigAdminUserGroup and
`publish.lifecycle.create`; its facade derives tenant, enterprise and actor
from authenticated context, never body fields.

[Policy source and review](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-source-and-review) defines the request, review and version checks.

Staged binds this owner's domain/version provider and shared
`DefaultPublicationApprovalWorkflowService`, with
`publication.targetTransportProvider` selecting the owner transport and the Online
`target` authority. Online selects its Staged `sourceAuthority`. Both directions
resolve their connection from the deployment graph or an explicit override.
Transport forces remote invocation with the
trusted tenant; runtime credentials and existing service grants remain required.
Process needs the installed, published forward approval definition and the
fixed callback action adapter. Approve Store delivery roots through nPublish
after their pointers are active. This source wiring does not prove installed/live
qualification or authorize schema migrations.

[Policy pointer and replay](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-pointer-and-replay) governs superseded receipts.

### Remaining Source Qualification

The owner applies `schemaPolicies.pricing.publicationVersioned` only to
its exact capture sources. The STAGED publication context selects versioned
CURRENT reads and writes. ONLINE and OPERATIONAL keep these sources unversioned.
Capture additionally requires the effective tenant model returned by
`NODICS.getModels` to have `versioned === true` and
`rawSchema.versionedReadMode === 'CURRENT'`; a qualification flag alone fails.
Adding this policy name changes schema input identity: regenerate migration
plans/checksums before approval. No installed migration is implied.

Exact source schemas are `priceBook` and `priceRow`. Qualify Staged-only version history, exact-version reads and complete selected book/row membership. Pricing decisions remain operational and unversioned.

`priceBook` and `priceRow` policy only. Price decisions and private checkout quotes are not release payloads. Exact row membership and the selected book version must be frozen together; a latest-book query is not a dependency capture.

`DefaultPricingPublicationService.capturePolicy(schema, record, request)` is a
side-effect-free, detached allowlist projection of a supplied exact-version record.
It rejects missing or malformed version identities and tenant/enterprise mismatch.
Version zero is an exact identity, never shorthand for latest. A caller-supplied
record with `versionId` is **not** proof of immutable storage or complete capture.
The owning version reader must resolve and verify the retained version first.
Later domain extensions may extend `policyFields`; they must retain exclusions
and scope checks. Unknown operational fields must not be copied wholesale.

### Callable Provider And Target

`DefaultPricingPublicationService` implements
`capture`, `getVersion`, `getOnlineVersion`, `activate`, `rollback`,
`reconcile`, `resolveDependencies` and `validate`. nPublish and Process
remain the approval/lifecycle authorities. Capture reads explicitly selected
`{schema, code, versionId}` references, including exact zero, through generated
services; it retains the policy-only content under a canonical SHA256 identity.
Use that release code as `publication.sourceVersion`, not a mutable revision.
Pricing binds one selected book to its explicitly selected rows; callers must
review that complete selected membership before approval.

The domain owns `pricingPolicyRelease`, `pricingPolicyPointer`, and
`pricingPolicyReceipt` schemas. Generated managed concurrency provides
insert-only revision-zero creation and revision-checked CAS. These schemas opt
out of authoring version history and expose no generic router. They contain
policy and target operation evidence only, not a second approval journal.

[Policy pointer and replay](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-pointer-and-replay) defines preparation, switching and rollback.

[Activated policy delivery](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#activated-policy-delivery) applies to this reader.

### Deployment And Qualification

The inherited `pricing.publication.sourceVersioningQualified` value is `null`.
The derived path requires strict `pricingPublicationAuthoring` receiver admission
on the active local Staged owner. For fresh capture, nPublish verifies the exact
tenant's generated CURRENT, history and versioned write dispatch, installed
version uniqueness and absence of unversioned rows. Explicit `false` denies source
use. Explicit `true` retains compatibility for separately qualified deployments.
Keep signed operation checks, publication approval, previously retained evidence
and normal migration and restore procedures. The derived check creates no
migration journal, approval or publication.

[Policy transport and private persistence](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-transport-and-private-persistence) and [Policy deployment checks](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-deployment-checks) apply here.

### Validation And Extension

Run the module's `test/pricingPolicyProvider.test.js` and
`test/pricingPublicationPolicyBoundary.test.js` with Node's test runner.
Coverage uses independent managed-CAS doubles for hidden preparation, exact-zero
capture, retained reads after source edits, replay, lost pointer responses,
interrupted receipt completion, ABA conflict, rollback, cross-enterprise rejection,
operational exclusion and activated reads. It is not MongoDB, generated-pipeline
or live Process acceptance evidence.

## Configured Consumers And Process Callback

The approved nPublish Store rollout selects delivery roots. Each selected root
requires an active pointer, durable receipt and retained policy. `readActivated`
verifies receipt identity, committed revision, target version and content
fingerprint. Rollout and evidence failures refuse.

`DefaultCustomerPriceSummaryService.summarize` loads the selected Store's
retained books and rows before invoking the existing price selector. Unselected
Stores use the ordinary Pricing read path.

The Pricing module binds its domain adapter and version provider to
`DefaultPricingPublicationService` in STAGED and its workflow provider to
`DefaultPublicationApprovalWorkflowService`. ONLINE and OPERATIONAL resolve
all three to null. Receiver admission, reviewer authority and installed data
qualification are independent. The action callback delegates directly to
`DefaultPublicationApprovalCallbackService.applyDecision` with a fixed domain
and action key; it never accepts a body-selected domain or approval decision.
The owner manifest declares the EXPLICIT Process definition
`pricing:pricingPublicationWorkflow@0.0.0` under `data/init-v001`.

[Policy transport and private persistence](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-transport-and-private-persistence) defines the private write and reverse authorization checks.

Target mutation routes additionally require a runtime principal and independent
Staged authorization through `publication.sourceAuthority` (Pricing, a unique
derived or explicitly selected connection, and Staged publication). Source authorization reads the
stored nPublish record and validates exact root, source, operation and pointer
preconditions. Caller-supplied approval and internal tokens alone cannot authorize
a mutation. The existing module transport propagates trusted tenant/enterprise
headers; deployment still must qualify grants and scope propagation.

## Native administrator price row authoring

Pricing owns two bounded business commands under `/nodics/pricing/v0`:

- `POST /business/price-rows/administrative/create`
- `POST /business/price-rows/administrative/read`

Both retain the original native human access bearer and signed Platform enterprise.
The create body is exactly:

```json
{
  "targetEnterpriseCode": "seller-enterprise",
  "command": {
    "code": "new-coupon-price",
    "priceBookCode": "existing-points-book",
    "bookVersionId": 0,
    "productCode": "new-coupon-product",
    "unitAmount": "80",
    "currency": "POINTS",
    "minQuantity": "1"
  }
}
```

Read uses the same outer envelope with `command: {"code":"new-coupon-price"}`.
HTTP success returns `data: {targetEnterpriseCode, result, audit}`; read returns
`result: null` only after a confirmed empty exact-code owner read. Audit contains
tenant, actorCode, actorEnterpriseCode, targetEnterpriseCode, permission and
authVersion. No bearer, internal proof or persistence metadata is returned.

Create requires fresh Profile native-administrator evidence for
`commerce.pricing.write`; read requires `commerce.pricing.read`. Profile's
`profilePlatformAdministratorEvidence.allowedPermissions` must independently allow
these permissions. Pricing defines the write permission in the explicit
`pricing:administrativeAuthoringPermission@0.0.0` section under `init-v001`.
Profile manages employee and group assignments. Preserve installed `permissionCatalogue` source bytes, hashes,
selection and receipts. Select the new section through canonical release tooling;
never reseal an installed catalogue to force replay or create a replacement receipt.
An unavailable,
revoked, stale or mismatched proof denies. Participant resolution must prove the
exact target enterprise exists in the same signed tenant. Original auth/header
aliases remain unchanged across Profile calls and local authoring.

The price book must be current, match `bookVersionId`, currency and selected
enterprise, and be DRAFT or ACTIVE. Row identity must be absent. Amount is an exact
nonnegative decimal string; minimum quantity is positive. This minimal command
does not accept validity windows, bulk input, query selectors, scope fields,
revision, versionId, actor fields or publication references. Pricing supplies
initial revision/versionId zero and the original native actor. Book references
are checked again before persistence. Concurrent book changes do not grant
publication: publication separately captures and checks its exact book/Product
pins. Product existence/approval is independently enforced at publication; this
command neither authors nor certifies Product.

Only qualified Staged CURRENT versioned book/row storage is accepted. The existing
generated `DefaultPriceRowService.save` must select `saveVersionedItems`; no raw
database, mutable writer, generic CRUD fallback, upsert or update is available.
Canonical local persistence is restricted to a private request continuation,
checked after awaits and retired in `finally`. Fresh Profile proof is repeated
before save and before returning success. Acknowledged fields and current readback
must agree, including original actor and initial versions.
Keep the authored expected-field snapshot separate from the model passed to the
managed writer. MongoDB insert preparation mutates that model by adding `_id`;
BSON readback creates another ObjectId instance. Driver metadata must neither
enter authored-field equality checks nor weaken comparison of actual price fields.

A failed or lost response can follow a successful insert. Operators must use the
exact read command and compare all requested fields before any retry. Existing
rows are never changed by create. Mismatch or inconclusive read is an investigation
case, not permission to choose another code or publish. The immutable writer and
unique identity remain responsible for concurrent insertion safety.

For administrators/partners, reusable defaults and overrides live in
`pricing.administrativeAuthoring` (Profile connection/paths, timeout, decimal bound
and permission names) and the `pricingAdministrativeAuthoring` exposure category.
Changing a permission requires matching Profile policy and explicit governed
authorization; category activation alone grants nothing. Invalid configuration
fails closed. Later layers may override documented service members while retaining
the same authority, input, managed-write and recovery invariants. A smaller
decimal limit and alternate Profile connection are covered by the regression.

Price row authoring alone confers no publication authority. Business users use
the independently authorized enterprise publisher or the separate native
[shared publication contract](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#commerce-policy-publication). No grant, funding or approval completion is conferred
by authoring. `test/pricingAdministrativeAuthoring.test.js` exercises
the real generated services, base/versioned initializers and immutable provider
with isolated driver I/O. It proves local behavior only, not installed Profile
policy, HTTP exposure, live database/index qualification or business acceptance.

## Native administrator publication

`POST /nodics/pricing/v0/publication/policy/administrative` accepts only
`{ targetEnterpriseCode, command }`. Preserve the signed native human actor,
tenant, enterprise and bearer. The same-tenant target is a business selector,
never an authentication alias. Pricing owns the `commerce.pricing.publish`
default; Profile must independently allow and freshly prove it. The explicit
`pricing:administrativePublicationPermission@0.0.0` release defines the permission.
Profile manages employee assignments. Installed read and write receipts retain their original scope.

- Create command: `operation: "create"`, `publicationCode`, `rootType`, `rootCode`,
  `references`, and row-only `productReference`. Exact capture creates STAGED
  intent, not approval. An identical identity reuses its existing publication.
- Continuation command: `operation: "read" | "validate" | "requestApproval" |
  "activate"`, `publicationCode`, `sourceVersion`, `expectedRevision`. The source
  is the retained SHA-256 identity; revision is a nonnegative safe integer. Domain,
  tenant, target, original requester, root and source must match canonical storage.

Each request re-admits through Profile and resolves the same-tenant Enterprise.
Validation rereads exact Product approval, sealed immutable graph and Online
receipt. Product's private read-only proof admits only the checked dependency,
retires at return and cannot seal or author a graph. nPublish retains ordinary
state transitions, revision CAS and audit, with fresh proof before/after native
journal writes. Only lifecycle-owned revision copies inherit its in-flight guard.

RequestApproval uses the existing Process definition, original bearer and signed
enterprise header; the business target remains in workflow context. Selected
native requester-binding and Process task policies remain unchanged. There is no
native approve/reject operation. Activation requires an already-approved cycle;
normal Process callback activation is primary. Native activate can continue an
approved interrupted operation without replacing its operation key, predecessor,
target authorization, CAS or receipt.

Refuse stale revisions, foreign targets, changed actor/source, revoked proof,
Product drift and copied/retired contexts. Lost response or postwrite revocation
is not rollback evidence: read the existing journal with its observed revision
and source before continuing. Never create a replacement publication or blindly
complete a task. Publication contains no credit, funding or ledger operation.

Source edits do not install definitions, select releases, configure Profile,
qualify storage, enable exposure or change callback deployment scope. Use existing
explicit Commerce capability composition and canonical installation; customers
contain only actual overrides. Never replay installed definitions or migrate
waiting tasks implicitly. Boundaries and defaults remain owner-controlled.

`test/pricingAdministrativeAuthoring.test.js` composes real Pricing, Product graph,
nPublish lifecycle/repository/callback and target CAS/receipt owners. Storage,
transport and Process execution claims are isolated; Process-owned tests prove
start/task/action behavior separately. Cover separate requests, approved native
continuation, callback replay, scope/permission/source drift, preapproval activation
denial and postwrite read reconciliation. This is not live E2E acceptance.
