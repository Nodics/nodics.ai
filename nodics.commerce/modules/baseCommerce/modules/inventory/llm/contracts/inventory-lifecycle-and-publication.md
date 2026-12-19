# Operational Import Admission

## Scoped Publisher Persistence

[Policy publisher access](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-publisher-access) governs this domain. Resolve
`publish.setup.permissions.inventory` and verify `test/inventoryPolicyProvider.test.js`.

## Cross-Enterprise Runtime Handoff

[Policy transport and private persistence](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-transport-and-private-persistence) applies to this owner. Preserve the original signed caller across the handoff.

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

The activated owner reads and target recovery in the shared contract use retained policy revisions.

Governed publication and rollback cover warehouse configuration only, never live
stock balances, availability, reservations or allocations. Existing inventory
restore transport must not be used wholesale as a publication rollback provider.
Customer availability checks continue to use live Inventory authority regardless
of the activated catalogue version. Provider qualification must prove these
values remain unchanged across activation, retry and rollback. Use the Inventory
policy-provider and activated Cart tests for source verification. Installed
stock reconciliation requires its own evidence.

## Reviewed Pre-Fix CAS Recovery

Keep `inventory.publication.legacyCasRecovery` disabled by default.
Apply only the [conditional recovery rule](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#conditional-policy-recovery).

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

[Policy source and review](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-source-and-review) defines the request, review and version checks.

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

[Policy pointer and replay](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-pointer-and-replay) governs superseded receipts.

### Remaining Source Qualification

The owner applies `schemaPolicies.inventory.publicationVersioned` only to
its exact capture sources. The STAGED publication context selects versioned
CURRENT reads and writes. ONLINE and OPERATIONAL keep these sources unversioned.
Capture additionally requires the effective tenant model returned by
`NODICS.getModels` to have `versioned === true` and
`rawSchema.versionedReadMode === 'CURRENT'`; a qualification flag alone fails.
Adding this policy name changes schema input identity: regenerate migration
plans/checksums before approval. No installed migration is implied.

The exact source schema is `warehouse`, not stock balances, reservations or allocations. Warehouse master policy is already separated from those operational stores; this capture does not require a new physical split. Qualify Staged warehouse history and keep operational stock stores unversioned and untouched.

`warehouse` configuration only. Balances, reservations, allocations, movements and availability remain live; warehouse priority rollback must not restore stock.

`DefaultInventoryPublicationService.capturePolicy(schema, record, request)` is a
side-effect-free, detached allowlist projection of a supplied exact-version record.
It rejects missing or malformed version identities and tenant/enterprise mismatch.
Version zero is an exact identity, never shorthand for latest. A caller-supplied
record with `versionId` is **not** proof of immutable storage or complete capture.
The owning version reader must resolve and verify the retained version first.
Later domain extensions may extend `policyFields`; they must retain exclusions
and scope checks. Unknown operational fields must not be copied wholesale.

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

[Policy pointer and replay](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-pointer-and-replay) defines preparation, switching and rollback.

[Activated policy delivery](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#activated-policy-delivery) applies to this reader.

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

[Policy transport and private persistence](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-transport-and-private-persistence) and [Policy deployment checks](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-deployment-checks) apply here.

### Validation And Extension

Run the module's `test/inventoryPolicyProvider.test.js` and
`test/inventoryPublicationPolicyBoundary.test.js` with Node's test runner.
Coverage uses independent managed-CAS doubles for hidden preparation, exact-zero
capture, retained reads after source edits, replay, lost pointer responses,
interrupted receipt completion, ABA conflict, rollback, cross-enterprise rejection,
operational exclusion and activated reads. It is not MongoDB, generated-pipeline
or live Process acceptance evidence.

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
`inventory:inventoryPublicationWorkflow` under `data/init-v001`. Plan through the
Process catalogue and use the exact version and checksum of the selected
[owner section](../../data/manifest.json). The workflow graph has its own version.

[Policy transport and private persistence](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#policy-transport-and-private-persistence) defines the private write and reverse authorization checks.

Target mutation routes additionally require a runtime principal and independent
Staged authorization through `publication.sourceAuthority` for this owner and
the STAGED publication context. Active deployment ownership supplies the
non-default connection unless the deployment overrides it. Source authorization reads the
stored nPublish record and validates exact root, source, operation and pointer
preconditions. Caller-supplied approval and internal tokens alone cannot authorize
a mutation. The existing module transport propagates trusted tenant/enterprise
headers; deployment still must qualify grants and scope propagation.
