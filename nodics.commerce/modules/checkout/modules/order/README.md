# Order

Explicit [Enterprise participant transaction access](llm/contracts/participant-transaction-access.md)
contributes parent-free owner roles without assigning users or qualifying finance.

The explicit `participantReadAccess` release defines `COMMERCE_OWN_ORDER_READER` with only
`commerce.order.own.read` and no inherited groups. It installs definitions through
Profile; assignment requires a separately reviewed Enterprise-scoped operation.
It grants no mutation, provisioning, funding or reveal authority. See
[participant reader access](llm/contracts/participant-read-access.md).

Own-order reads resolve the current Profile customer/Enterprise participant and
check retained typed owner evidence before reading the original Order's entries
and lifecycle. Merchant storage and signed purchaser context remain distinct;
see [Checkout participant context](../checkoutCore/llm/contracts/auction-checkout.md).

Order is its named Commerce capability boundary. Reusable contracts and behavior belong to this named capability boundary. Archived gComm is reference-only.

Customer manual reviews follow [the purchase review contract](llm/contracts/manual-purchase-review-contract.md).
An independent authorized reviewer approves a missing-policy exception for the
original purchase and case in the active environment. Order rechecks that record,
its scope and revocation before adjudication and refund. The historical audit
kind is immutable.

Order checks for one existing submission under the original tenant, owner and idempotency key. An ambiguous or failed read blocks creation. A new request uses an insert-only write and verifies the returned original intent. Before insertion, Order checks the selected tenant’s installed unique index on tenant, owner and idempotency key for records that carry a generic submission intent. This lets separate caller-supplied case codes compete for one original key. Check existing data for collisions before the database owner installs that index. Retained records and other reverse-operation receipts keep their existing identities.

Generic reverse requests prove submission only and remain blocked before owner
effects. The guarded refund path checks the Store admitted for the original order before selecting
Fulfillment's reviewed full-order physical cancellation/return bridge. Existing
partial or uncertain effects require original-command reconciliation, not another
stock change. Staff recovery previews retain the original case-bound approval command reference.
Missing references or another case cannot initiate replacement commands;
see [reverse execution safety](llm/contracts/manual-purchase-review-contract.md#reverse-execution-safety).

The shared processor requires confirmed owner outcomes and original-command-bound
replay evidence. Pending or ambiguous results stop subsequent owners and retain
reconciliation checkpoints; they cannot be reported as completed reversals.

Operator actions return a confirmed persisted lifecycle request, not a database
write acknowledgment. Stale revisions and unconfirmed readback require
reread/reconciliation. Retrying an unchanged blocked action preserves its revision.

Ordinary employee View/Edit/Full control definitions are Order-owned data. Axis
uses enterprise-bound business projections, without generic schema administration.
Full control adds manual dispute review, not refund execution or Order deletion.
See [employee access](llm/contracts/manual-purchase-review-contract.md#ordinary-employee-access).

This capability declares an inert model-service inventory for [governed Local reset](../../../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Commerce supplies the shared categories `commerceCustomer`, `commerceManagement`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).


Business Workbench navigation selects the single live `OPERATIONAL` owner through
`workbenchPresentation.ownerSelector`. The Framework contribution owns this default;
custom runtime server names require no Axis or Kickoff duplication. Dashboard counts
and workspace discovery share that selection and refuse absent or ambiguous owners.
The BackOffice `workbenchOwnerDiscoveryContract` test verifies the real contribution.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.order.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).
