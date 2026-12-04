# Fulfillment Core

Fulfillment Core is its named Commerce capability boundary. Reusable contracts and behavior belong to this named capability boundary. Archived gComm is reference-only.

The [reviewed physical bridge](llm/contracts/physical-order-reversal.md) connects
the original consignment to full pre-dispatch cancellation or shipped-goods returns.
Inventory commits exact stock effects; Order retains approval/recovery and Payment
owns the original-capture refund. Manual dispatch, receipt and inspection APIs
require current Profile employee scope and a governed Order decision. New
dispatch also requires the decision for the original physical Store. An explicit
disabled override blocks execution. Manual warehouse attestation records handover,
receipt or inspection.
Generic lifecycle/CRUD calls cannot supply equivalent physical authority.

The [ITEM delivery evidence boundary](llm/contracts/verified-item-delivery.md)
exports `DefaultFulfillmentItemDeliveryEvidenceService.evaluate` for the existing
Promotion selector. It validates exact bounded context but always refuses until
authenticated provider admission and protected original Shipment allocations
exist. It neither writes receipts nor enables ITEM benefits. The owner contract
specifies the required authority, replay, revocation and return integration.

A separate, default-off [explicit simulation](llm/contracts/verified-item-delivery.md#explicit-simulation)
can exercise the existing ITEM merchant flow. It preserves exact purchased bundles
and labels every result simulated and unverified; it delivers no goods, creates no
physical receipt and changes no stock. Real delivery still requires its owner
integration and independent qualification.
Existing config layers must select the canonical environment by exact allowlist
and Promotion's SIMULATION mode; deployment class alone grants nothing.

This capability declares an inert model-service inventory for [governed Local reset](../../../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Commerce supplies the shared categories `commerceCustomer`, `commerceManagement`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

The routed tenant’s Fulfillment record defines offered shipping and return terms.
Partners adopt those terms through an explicit release. Read the [customer method
contract](llm/contracts/README.md#customer-fulfillment-methods) for inactive
records, confirmed absence and existing deployment policies.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.fulfillmentCore.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

The outbound sandbox carrier adapter reads `fulfillmentCore.carrierProvider`
for the routed tenant when invoked without an explicit adapter configuration.
An injected configuration takes precedence. Credentials and transport come
from the supplied ports. It returns a sandbox acknowledgement and has no
authority to confirm delivery or settle a benefit.
