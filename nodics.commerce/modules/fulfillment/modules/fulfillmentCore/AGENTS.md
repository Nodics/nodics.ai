# fulfillmentCore Agent Contract

- Follow `../../../../../AGENTS.md` and `../../../../../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`.
- Follow ancestor contracts and read local guidance.

Preserve Commerce ownership, tenant security, exact evidence, idempotency, audit, and generation discipline. Implementations are active; read current owning source and contracts before changes.

The reviewed physical bridge is `DefaultPhysicalOrderReversalService`. Read
[physical order reversal](llm/contracts/physical-order-reversal.md) before changing
dispatch, cancellation, receipts or inspections. It reuses the original Consignment,
Shipment, FulfillmentReturn, ReturnReceipt and ReturnInspection models. Do not
expose generic writes to these authority records or manufacture shipment/receipt
status from customer input. Every physical effect rechecks current Profile scope
and the persisted reviewed Order approval; Inventory alone commits stock.

`physicalOperations` requires a governed Order decision when the legacy switch
is absent. Dispatch also requires the matching physical Store decision, with no
Order-prefix fallback. Manual handover and returned-package
attestations require signed staff, existing `commerce.fulfillment.return`, explicit
confirmation, reason and stable command. They are not live-carrier confirmation.
Dispatch and reversal serialize on the same actual consignment; pending/unknown
effects preserve their original command and block conflicting actions. Full refunds
require full shipped quantity, every accepted inspection and original Payment proof.
RESTOCK and SCRAP are supported; other dispositions require a qualified extension.
Keep transaction contexts inside their owning database; never pass a Fulfillment
context into Inventory or infer a cross-domain transaction.

Read [verified ITEM delivery](llm/contracts/verified-item-delivery.md) before
changing `DefaultFulfillmentItemDeliveryEvidenceService`. Its exported `evaluate`
is non-mutating and always refuses: no authenticated Shipment allocation receipt
admission exists. Do not qualify generic DELIVERED tracking, manual handover,
staff attestation, sandbox response, caller JSON or readiness booleans as delivery.
Coordinate shared Shipment schema/private-write changes before implementation;
preserve original allocation, replay, revocation and return guards. The refusal
tests are not successful native or installed provider qualification.

`DefaultFulfillmentItemSimulationService` is a separate, default-off
orchestration aid, not an implementation of authenticated delivery. Read the same
contract's simulation section. Require exact canonical selected environment
allowlist admission and matching Promotion SIMULATION mode/service, not LOCAL
classification or a name heuristic. Preserve `SIM:` handles,
`simulated: true`, `verified: false`, `immutable: false`, no delivery timestamp and
no inventory, transport or persistence effects. Never turn simulation into a
qualification flag or a production fallback.

This capability declares an inert model-service inventory for [governed Local reset](../../../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Commerce supplies the shared categories `commerceCustomer`, `commerceManagement`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

Offered shipping and return lists default empty. Resolve the adopted
Fulfillment method record in the request tenant. Keep customer sample terms in
reviewed data releases. Existing explicit lists serve only tenants that have
not adopted a record. Owner errors and malformed records fail closed.
See [customer fulfillment methods](llm/contracts/README.md#customer-fulfillment-methods).

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.fulfillmentCore.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

Private physical Checkout selections are owned by `DefaultFulfillmentCheckoutDeliveryService`.
Only a signed purchase with its admitted participant and exact Cart, Store, Order
and command can use the insert-only destination and shipping terms. A repeated
command reads the same private snapshot. A missing historical selection remains
absent. Order, Consignment and API consumers receive only `shippingMethod` and
the opaque `deliveryReference`. Keep the generic model, search and BackOffice
closed. Never store address text in Checkout logs, receipts or public responses.

New physical purchases can select only an offered zero-fee shipping method. Paid shipping
requires an approved charge line and corresponding payment and refund handling. Keep
previously retained original terms readable when the current catalogue changes its fee.
