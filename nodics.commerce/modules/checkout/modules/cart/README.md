# Cart

Explicit [Enterprise participant transaction access](llm/contracts/participant-transaction-access.md)
contributes parent-free owner roles without assigning users or qualifying finance.

Fixed-price creation resolves the merchant through canonical Store placement;
later commands recover it from the owner-validated Cart without another frontend
Store selector. Read [merchant scope](llm/contracts/merchant-scope.md) for retained
fields, Store deployment admission, recovery and source-level tests.

Customer and Enterprise employee APIs resolve purchasing identity through signed
Profile context. Owner and actor are distinct, and typed ownership is retained on
Cart/entries. Selected auction carts are immutable and use only Checkout's retained
merchant partition; browser owner/Enterprise selectors are not authority. See
[auction and participant context](../checkoutCore/llm/contracts/auction-checkout.md).

Pricing, Inventory, Promotion and Tax resolve each Store's publication rollout
from its approved nPublish delivery policy.
Calculation ports delegate this selection to each owner using the persisted Cart
storeCode, never a calculation-body override. Unselected stores retain existing
Pricing, Inventory, Promotion and Tax behavior. A selected store never falls
back to mutable policy when retained evidence is unavailable. Tax resolution
remains awaited and Inventory reads, but does not mutate, live balances.

Cart owns customer purchase intent and its secured APIs for every application.
Digital coupon availability delegates to Product/Digital Core/Promotion; warehouse
balances cannot stand in for a live coupon pool. Reservation remains checkout-only.
Blocked entry-response validation returns an Inventory conflict (409) or other
Cart validation rejection (422), not an internal error. An owner read failure
remains distinct; inspect persisted entries before retrying a rejected mutation.
Pricing, Promotion, Tax, Inventory and Checkout retain their own decisions and
lifecycles. Archived gComm is reference-only.

Configured calculation ports use activated Pricing, Inventory, Promotion and
Tax policy through their owners, without mutable-source policy fallback. Live
stock/coupon checks and private negotiated prices retain their existing owners.
See [activated policy calculation](llm/contracts/README.md#activated-policy-calculation)
and `test/cartActivatedPolicyPorts.test.js` for first use, retained evidence and
an unselected Store.

## Explicit store context

Create requests must supply `storeCode` in their payload or existing request
context. Query context is also supported. If several sources supply a code,
they must agree. Cart delegates identifier validation to the existing
`DefaultStoreContextService`; that Store capability must be active alongside
Cart. There is no default-store property, invented store or customer-specific API.

Generated cart IDs use the same resolved store as their model. Existing owned
carts are read and mutated by their saved ID using their persisted store;
contradictory input is rejected. Existing explicit-store ID formats are retained.
An explicit create/replace cannot rebind an existing owned ID to another store.

The identifier helper alone is not a Store master-record lookup or authorization
grant. The public creation facade additionally requires canonical Store placement.
See [the context contract](llm/contracts/store-defaults.md)
and [request examples and migration](llm/examples/store-defaults.md).

Run `node --test test/cartCustomerApiContract.test.js` from this module. Tests
cover independent stores, missing/malformed/conflicting context, persisted IDs,
owner/tenant rejection and later-loaded context validation overrides.

This capability declares an inert model-service inventory for [governed Local reset](../../../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Commerce supplies the shared category `commerceCustomer`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.cart.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).
