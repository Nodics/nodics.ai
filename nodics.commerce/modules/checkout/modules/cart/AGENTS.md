# Cart Agent Contract

Profile wildcard capability scopes must match both allow and deny; preserve
tenant/Enterprise qualifiers and deny precedence in the effective facade member.
`test/cartParticipantScope.test.js` covers every shared purchaser permission
without exporting private authority or changing original employee credentials.

Persist calculation entries with their original Pricing priceDecision, including
priceRowCode. Schema projection must not discard this purchased-consideration
evidence; Digital validates it before governed coupon inputs become consumed.

Resolve customer/Enterprise purchasers with original Profile access authority.
Use the freshly resolved Profile ownerRef.code as ownerId for both owner kinds.
The signed principal remains actorRef.code, never a customer storage alias. Keep
Cart, calculation, Checkout, Order, Payment and Digital ownership consistent;
exercise customer codes distinct from signed principal IDs in actual-owner tests.
Never change signed employee claims to a customer or accept a body owner tuple.
Private generated storage follows typed owner admission. Fixed-price scope comes
from canonical Store placement and then retained Cart evidence, never the signed
buyer Enterprise. Auction partition comes only from Checkout's retained commitment.
Reject selected-cart entry mutations. Follow [merchant scope](llm/contracts/merchant-scope.md)
for runtime-authenticated Store reads and participant-preserving persistence.
Read [participant context](../checkoutCore/llm/contracts/auction-checkout.md).

- Follow `../../../../../AGENTS.md` and `../../../../../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`.
- Follow ancestor contracts and read local guidance.

Preserve Cart ownership, tenant security, exact evidence, idempotency, audit and generation discipline. Cart depends on the existing Store context service for explicit identifier validation.

For Pricing individual-row delivery, use Pricing's bounded exact
Store/book/Product candidate gate first. Only relevant row candidates require
consumed Product references through its activated/retained owner reader using persisted
Cart locale/Store and entry Product/SKU. Never accept body pins, infer a version
from Pricing, or fall back to CURRENT/latest Product. Keep private quotes and
disabled delivery unchanged. Exercise the actual calculation engine, not only
a Pricing port stub, with Pricing's row-publication integration regression.
Book-only/unrelated baskets must not request Product authority. Keep the final
independent Pricing delivery read: a newly relevant row without a pin fails
closed, and caller pins cannot satisfy an initially empty candidate gate.

Digital availability delegates to `DefaultDigitalCommerceCheckoutService.availability`
before physical Inventory reads. Never reconstruct coupon pools from warehouse
balances: Product owns pinned identity/classification and Promotion owns live
units. Unavailable/failed digital evidence cannot fall back to physical stock.

Entry-response validation uses the existing Inventory conflict (409) for stock-only
rejections and Cart validation status (422) for other blocked reasons. Never map
owner read faults to stock unavailability or calculate a blocked cart. A response
rejection does not undo the preceding entry write; inspect before retrying.

Apply [explicit store context](llm/contracts/store-defaults.md). Never infer a store from policy defaults; preserve identical context for identity and operations, existing IDs and record ownership. Do not introduce a resolver layer or duplicate API.

This capability declares an inert model-service inventory for [governed Local reset](../../../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Commerce supplies the shared category `commerceCustomer`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

Cart owns cart.limits.maximumCartEntries. Do not restore the unused Commerce
group operating-policy catalogue or read this limit from commerce.operations.

Identity and cross-owner commands route through existing DMS with explicit logical
module and `targetAuthority.publication`, never physical role codes. Operational
identity, Store, scheduler, payment and notification owners use OPERATIONAL;
Product/Pricing authoring references use STAGED. Optional server/environment pins
remain exact. Reject missing publication and obsolete role selectors. Preserve
original actor or internal credentials as specified by each API, signed caller
grants, tenant/business binding, enablement and qualification. Routing descriptors
do not activate owners or providers. Tests must express these boundaries explicitly.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.cart.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

Serialize customer edits and Checkout on the private Cart write claim. Enforce
insert-only identity, scoped revision predicates, one effects winner and exact
closure replay. Protect Cart and CartEntry against generic mutation. See the
[participant transaction contract](llm/contracts/participant-transaction-access.md)
and the original-customer and retained-order regressions in
`test/cartCustomerApiContract.test.js`.
