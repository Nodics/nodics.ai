# Cart contracts

Cart owns purchase intent and secured customer operations. Follow
[explicit store context](store-defaults.md), including shared Store validation,
persisted-ID compatibility, owner/tenant boundaries and failure behavior.
Calculations and downstream checkout retain their owning domain contracts.

## Activated Policy Calculation

Calculation ports ask each domain owner for the persisted Cart Store's approved
nPublish rollout. Domain owners retain ordinary paths for unselected Stores.
Revoked selections and failed rollout reads refuse.

For selected Stores, Pricing reads retained books and rows through the Pricing
publication owner before selection; it never pre-reads mutable Price Book/Row
services. Inventory resolves activated warehouse policy before reading current
balances, excludes unactivated warehouses and uses retained sourcing priority.
Balances and coupon-code pools remain live operational data, not release content.
Private negotiated prices keep the existing Negotiated Pricing authority.

The price port first uses Pricing's bounded configured-book/exact-Store
candidate gate to discover relevant committed row releases.
Only matching row Products require exact references through Product's activated and
retained reader, with persisted Cart locale/Store and the engine's entry SKU.
Supplied references are overwritten. Missing Product activation or mismatched
scope/SKU refuses before the Pricing read; CURRENT/latest Product and mutable
price fallback are forbidden. Pricing rechecks approved reference compatibility
and fresh owner proof. Disabled row delivery and private quote branches do not
add Product reads. No permission, source authoring or publication is implied.
Book-only and unrelated Store/book/Product baskets keep their original prices
without new Product admission. Final Pricing delivery independently enumerates
again. A newly relevant row after an empty gate requires its exact Product pin.

Digital Core is consulted before physical Inventory policy/balance reads. It
resolves the entry's pinned Product/SKU and approved digital classification, then
delegates supply to Promotion. Coupon pools are never Inventory balances or
Cart-owned counters. Missing digital policy/batch, foreign or duplicate evidence,
failed reads and unsupported digital types fail closed; exhausted supply remains
unavailable without a physical-stock fallback. Reads do not reserve units.
The exact batch is resolved by Promotion from the selected Store's approved
source-Product policy and one generated batch, not caller-supplied pool references.
Multiple batches require an explicit owner selection extension, not first-match
selection. The Digital Core availability fixture exercises this cross-owner path.

Promotion delegates to its existing quote owner and requires that owner for a
selected Store. Tax invokes its existing
decision engine without a mutable Tax Policy pre-read and awaits the configured
asynchronous activated-policy result. Persisted Cart tenant/enterprise and
jurisdiction context are retained; contradictory calculation scope rejects.

Owner readers validate active pointer and receipt bindings. Missing retained
content, receipts or dependencies refuse a selected Store. Unselected Stores
retain ordinary reads and synchronous Tax compatibility through the async port.

`test/cartActivatedPolicyPorts.test.js` exercises ordinary ports with real domain
readers and retained receipt fixtures, missing receipt/scope rejection, live
stock/coupon behavior, private quotes and unselected-Store compatibility. Run it
with `test/cartCustomerApiContract.test.js`. Fixtures do not prove installed
database CAS, runtime grants, Process approval or cross-runtime acceptance.
Later-layer port overrides must preserve these boundaries and owner delegation.

## Receiver contribution defaults

cart owns the complete reusable section lists at `data.dataReleases.contributionDefaults.cart.accessDefinitions`.
Names are scoped by the existing source module identity and purpose; they are not
runtime-role or environment names. Keep the list bounded to the intentional
feature/definition set rather than deriving all installed manifest sections.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers.
Peer discovery uses enabled placements in the same project and environment.
An explicit keyed receiver contribution takes precedence for its source. To omit a
derived recipe, replace its section list with an empty array on that receiver.
Keep release installation and operation authorization on their existing paths.
Invalid/missing source references and invalid selected sections fail through the
existing nConfig/nImport contracts. Source release definitions, EXPLICIT policy,
headers, checksums, prerequisites, destination/schema ownership, tenant and
permissions remain authoritative. Keep Sample and actual reference choices out
of these generic defaults. See [nImport's contract](../../../../../../../nodics.foundation/modules/nData/nImport/import/llm/contracts/import-release-contracts.md#receiver-contribution-defaults) for successful,
rejected, narrowing/removal and no-execution examples.

## Price selection

A normal Cart line requires one eligible Pricing row without conflicts. Reject a provisional selection accompanied by conflicting rows before producing a monetary decision. Existing negotiated prices and historical settlement evidence retain their own paths.

## Discount decisions

Reject a simulated allocation, negative discount or amount above the original subtotal before tax. Keep the issued decision and currency for Checkout. The Promotion owner rechecks the same benefit before commitment.

## Limited physical purchase and net quote

A PHYSICAL_PURCHASE customer may use one basket at the bound Store. Reject a different signed scope and any successor basket. Pass the current entries to Promotion. Calculate Tax on the allocated net amounts and preserve the issued decision for Checkout. Omit internal allocation evidence from the public projection.
