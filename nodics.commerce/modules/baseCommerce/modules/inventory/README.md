# Import Runtime Admission

Sample business packs may include first-receipt instructions handled by the
Inventory-owned `INVENTORY_OPENING_RECEIPTS` contribution installer. The same
application preparation action can process them after publication approval;
they are not stock snapshots. See [opening receipts](llm/contracts/opening-receipts.md)
for authority, transaction prerequisites, replay and recovery boundaries.

An approved nPublish Store rollout record selects the exact retained policy
roots for delivery. Authoring, activation receipts and customer-route
acceptance have independent checks.
[Store-scoped delivery](llm/contracts/inventory-lifecycle-and-publication.md#isolated-delivery-qualification)

Inventory contributes `DefaultInventoryOperationService.validateImportTarget`
to nImport target validators. Balance, movement and reservation stores reject
Staged mutations through generated hooks and owner writers. Warehouse
configuration remains the publication source. Immutable operational snapshots
cannot directly import live stock: use existing governed stock operations and
retained movement evidence, never replace balances. Ordinary Online owner
operations remain unchanged; flags do not approve stock.

## Inventory

A stock operator can receive or adjust an existing balance using the original
command key. Inventory checks the signed tenant, Enterprise and
`commerce.inventory.operate` permission, then commits the balance revision and
movement together. Repeating the same command returns its original receipt
even after later movements. A failed or conflicting command cannot supply a
replacement balance. Reconcile any earlier manual operation with an uncertain
outcome against its original stock evidence before submitting it again.

Legacy `RETURN` balance actions refuse before stock access. Caller-supplied RMA
or inspection fields cannot authorize restocking. The owner-linked physical bridge
uses original Order approval, shipment, received packages and inspections before
atomic Inventory release/return effects. See [return authority](llm/contracts/README.md#return-authority-gate).

Inventory is its named Commerce capability boundary. Reusable contracts and behavior belong to this named capability boundary. Archived gComm is reference-only.

This capability declares an inert model-service inventory for [governed Local reset](../../../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Commerce supplies the shared categories `commerceManagement`, `commercePublicationIngestion`.
This module also contributes category policy through its own `config/properties.js`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

Publication reads dependency limits, source qualification and the peer connection from the routed tenant. The receiving deployment fixes the publication role.

See [publication qualification](llm/contracts/README.md#publication-qualification-boundary):
policy capture is a projection, not immutable storage proof. Mutable restoration
is disabled; provider registration and activation require owner migration,
retained target policy, durable receipts, pointer CAS and no-source-fallback reads.


Merchant-bound Customer stock reservation and release re-admit the original
participant through the existing Cart/Checkout facade and reread its retained
merchant binding. Preserve the signed Customer namespace, typed owner and actor;
never substitute merchant identity into the bearer. Changed owner, merchant,
headers or in-flight context refuse before stock access. Same-enterprise legacy
admission and atomic balance/hold/movement requirements remain unchanged.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.inventory.accessDefinitions` and `data.dataReleases.contributionDefaults.inventory.processDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An operational
Workflow receiver can also discover Process definitions for admitted peer actions. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).
