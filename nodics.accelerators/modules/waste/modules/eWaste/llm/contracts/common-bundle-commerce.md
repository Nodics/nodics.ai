# Common Bundle Commerce

## Marketplace Binding

eWaste keeps neutral defaults for Store, currency, jurisdiction, program and
reward type, and supplies the default locale. Discovery uses the selected Store
and ignores caller binding injection. For offer commerce, eWaste resolves the
Store's current approved Bidding terms and exact published Tax jurisdiction
once for the selected Store. It uses the Bidding owner service when local and
the existing signed HTTPS transport otherwise. A deployment may still supply
an intentional currency or jurisdiction override.
Offer commerce requires all five resolved identity values, the retained Product
variant and a valid locale. The retained Product locale takes precedence.
Incomplete or malformed bindings produce unavailable offers.
Marketplace and catalogue projections preserve the same complete commerce DTO.
Historical catalogue, pricing, warehouse, policy and presentation selectors
come from the retained intent at its original revision. The handoff and
reconciliation owners inspect those selectors in their existing scope.

## Owner Boundaries

New single-certificate listing/gift commands delegate to Digital manifests.
Digital owns purchase obligations; Commerce owns Cart/Checkout/Order/Payment;
Loyalty alone owns balances. See the [settlement contract](../../../../../../../nodics.commerce/modules/digitalCommerce/modules/digitalCore/llm/contracts/bundle-settlement.md).

Listing requires confirmation, reviewed revision/key and explicit name, decimal
amount, reward program/type/scale, Store, currency, price book, sale mode, dates
and categories. Old integer rewardPrice is not a substitute. Forward the original
customer bearer; never impersonate an Enterprise or publisher. Existing historical
intent/pending/reconciliation holds are preserved, not automatically migrated.

Forward the explicitly selected Digital `listingContextRef:{code,revision}` with
the reviewed command. Digital re-reads the governed context and verifies all
Store/category/currency/book/program selections plus canonical Loyalty precision
before any hold. Do not invent this reference or recover a missing one from old
marketplace configuration. The original participant can discover choices through
Digital's `/bundles/composition-context`; eWaste is a delegating caller, not a
second listing-context or reward-precision authority.

The customer workspace reads this same Digital composition context once for a
page or detail containing eligible certificates. Waste owns certificate
eligibility, including current ownership, active lifecycle and locks. Listing
requires a reviewed current choice. For an admitted customer, gift initiation
is available independently of listing activation and still requires the gift
command to verify the selected recipient. Historical pending listings remain
with the handoff owner. A missing or unconfirmed composition response leaves
the workspace readable without new Commerce actions.

Product BUNDLE remains canonical while public offers display ASSET. Both catalogue
and marketplace projections retain bundleRef, ownerRef, listingWindow, commerce
binding, availability and coupon acquisitionRequirements. Never serialize private
Waste evidence or arbitrary Product attributes.

Bundle AUCTION offers additionally retain `biddingMode:"AUCTION"` and the exact
persisted `auction:{roundCode,storeCode}` from Bidding's service-only publication
projection. A not-yet-open publication remains AUCTION with no round reference;
it must never enter fixed-price or legacy negotiation checkout. Reject foreign
or unconfirmed publication evidence and do not serialize private bids/selection.
See `test/eWasteAuctionProjection.test.js`.

Private account `GET /bids` now returns only `{auctions:[...]}` from Bidding's
participant projection. It forwards the original signed Customer/Enterprise
Bearer and represented Enterprise, with no Customer conversion or caller Store
selector. The implementing eWaste config defines `marketplace.auctionHistory`
defaults: 100 pages, 10000 rounds and 30000ms timeout; later layers supply only
intentional overrides. The adapter follows empty visible pages, rejects malformed
or repeated cursors, duplicates, foreign Stores, authority drift and exhausted
bounds without returning partial history. Bidding remains privacy authority.

The old Circa `placeBid`/`decideBid` routes and the eWaste
`/marketplace/:code/purchase` adapter are removed. Purchase/replay/recovery
always use common Cart/Checkout, including certificate-only coupons without a
fake reward payment. Generic Commerce negotiation remains
unchanged outside this accelerator. Circa's selected purchase uses Bidding's exact
DTO and the existing immutable Cart/Checkout, never another Cart or payment key.
`test/eWasteBiddingBoundaryContract.test.js` covers original identity forwarding,
bounded complete history and closed legacy routes; `eWasteMarketplaceContract`
protects the absence of a second purchase adapter.

Legacy sale admission is closed. Private component phases and exact original
evidence/recovery remain service-authorized; no new or incomplete legacy sale
earns seller rewards. Completed purchase refunds refuse. New gifts require a
canonical recipient and remain pending acceptance; no rewards-labelled carbon
transfer accompanies them.

Bridge/publication tests retain transport-scope, authority, diagnostics, complete
capture/ledger, custody, beneficiary, partial-lock, lost-response and cancellation
coverage using current Digital/Waste/Loyalty owners. Product/Pricing transport and
repositories are isolated doubles, not live qualification or runtime acceptance.

### Coupon source-proof diagnostics

The private bridge registers Waste coupon source failures as append-only diagnostics 042–045: unavailable target, failed source request, returned error evidence, and unconfirmed original proof. They distinguish the callback boundary from generic controller diagnostic 041 without exposing remote text or payloads. A failed source request does not identify which remote admission condition failed. Inspect skips that callback; mutation still requires exact Digital proof and original recovery authority.

The bridge additionally appends diagnostics 046–056, in order: GATES, AUTH,
ALLOCATION, GRANT, COUPON, ALLOCATION_BINDING, COMMAND, PHASE, CONSIDERATION,
FAILURE_PROOF and READBACK. They map Digital's exact registered source codes via
Waste Core's static wire allowlist; existing 001–045 identities are unchanged.
eWaste loads those static messages into its existing status registry and the
private router serializes only its registered code/message. No raw upstream
message, cause, payload or identity is forwarded. The HTTP status remains 503 at
this bridge. The stage identifies a failed proof boundary, not a verified root
cause or recovery permission. Checkout may still discard it until its owning
recovery projection explicitly accepts these diagnostics.

The focused registered-Digital-stage regression in `eWasteDigitalSaleDiagnostics.test.js`
composes Waste's source catch with eWaste's controller, actual status registration,
NodicsError and private router serialization. It covers normalized nService
HTTP-failure metadata, direct exceptions and nested failed envelopes, rejecting
unknown codes, message-only claims, conflicting status markers and nested causes.
Transport is isolated; installed network behavior remains separately qualified.
