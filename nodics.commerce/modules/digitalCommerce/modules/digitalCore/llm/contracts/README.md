# Digital Core Contracts

## Enterprise participation

Require the signed administrator of the active Enterprise and the existing
Digital workspace permission `commerce.digital.bundle.configure`. Holding
that permission alone cannot appoint a caller or execute a coupon operation.
Limit participation changes to an existing approval for the exact Enterprise,
caller and effect. Check each coupon phase, ownership evidence kind, reminder
source, sweep and dispatch independently. At execution keep the signed service,
owner transaction evidence, privacy and recovery checks. A withdrawal or
suspension must block subsequent use of that effect.

For [payment denial cleanup](../../../../../checkout/modules/checkoutCore/llm/contracts/payment-denial-cleanup.md),
Digital independently inspects the original Payment/Loyalty decision and rejects
copied receipts, unknown historical effects and any original Order/capture.
Keep paymentAttemptUnconfirmed exactly false as a necessary, insufficient guard.

See [coupon acquisition source](coupon-acquisition-source.md) for v2 checkpoints,
typed owners, finality/no-expiry, reporting and remaining shared integrations.
Its [inert expiry sweep](coupon-acquisition-source.md#inert-expiry-sweep) defines
the exact Cronjob-to-Process source callable and remaining delivery gates.

## Protected Ownership Evidence

Read [the exact owner API](ownership-evidence-api.md) for group-free signed runtime
admission, disabled deployment selections, bounded listing/binding/purchase/refund
evidence and domain-reviewed insert-only binding admission. Generic schema CRUD
remains independently closed; evidence never grants settlement/refund authority.

## Persisted Digital Ownership

Read [persisted digital ownership](persisted-digital-ownership.md) for the exact
Checkout/owner interface, retained Product/asset/locale binding, original capture
and saved evidence, compensation boundaries, disabled defaults and test limits.
The referenced eWaste contract owns domain settlement and the sequence diagram;
the coupon paths below remain separate and unchanged.
Completed Circa certificate and bundle sales are final. Historical refund records
remain available for reconciliation. Checkout can resume an interrupted purchase
using its original settlement evidence. See [completed sales and historical refund evidence](persisted-digital-ownership.md#completed-sales-and-historical-refund-evidence).

## Secure Purchased Coupon Reveal

The private, non-cacheable customer route requires a local Digital owner in
the OPERATIONAL publication context, signed customer access, current `commerce.digital.own.reveal` and exact tenant/enterprise/owner.
Every revealContext entry awaits fresh Profile ownership. The canonical customer
code is distinct from the unchanged signed principal; a supplied owner must match
Profile's code, never an actor alias. Re-entering through Promotion preserves
this rule and the private request context. Original authority, bearer and selectors
are pinned across Profile resolution; caller flags or copied owner fields are not
proof. Enterprise allow/deny and all committed-evidence checks remain required.
It delegates cryptographic retention to Promotion and nSystem, not a Digital
model, plaintext field or parallel vault. `authorizeCouponReveal` reuses the
existing committed notification-evidence owner independently of notification
enablement: complete Order units, COMPLETED Checkout, exact captured Payment,
ACTIVE owned entitlement and matching DELIVERED digital evidence. Reveal validates
coupon purchase/expiry/owner and is rechecked after decryption. Wrong scopes,
pending/refunded payments, missing/ambiguous delivery and revoked coupons refuse.
Missing, duplicate, foreign and unsupported entitlements use the same content-free
`ERR_DIGITAL_REVEAL_FORBIDDEN` denial; missing owned records do not become an
untyped server error or reveal another customer's entitlement state.
The controller sends `Cache-Control: no-store`; no token enters public evidence,
notification bodies or generic schema exports. Repeat reveal returns the same
retained token while current rights remain valid, not replenished stock.
No durable reveal counter or cross-owner distributed lock is claimed.

`couponPurchaseEntryCode` is the shared purchase-entry resolver for entitlement
creation and reveal. Promotion reservation retains Checkout's original `entryCode`;
Digital stores that same identity in the entitlement's `orderEntryCode`. An explicit
coupon `orderEntryCode` may supply the identity when alone, but must equal `entryCode`
when both exist. Missing, malformed, conflicting or entitlement-mismatched identities
refuse; neither alias silently overrides the other. This is the original checkout
line identity, not a reconstructed OrderEntry record code. Later layers may narrow
the resolver through the effective service without bypassing signed scope, current
ownership, payment, delivery, expiry or encrypted-retention admission. The reveal
fixture exercises actual Checkout reservation and Promotion sale/delivery owners,
then canonical entitlement creation, using isolated persistence and payment evidence.

Read Promotion's [secure retention contract](../../../../../baseCommerce/modules/promotion/llm/contracts/accelerator-setup-contributions.md#secure-coupon-boundary)
for the exact immutable issuance payload, purpose-key provisioning/rotation,
atomic generated persistence, replay and recovery. `digitalCouponSecureRevealContract.test.js`
uses actual Promotion issuance, nSystem AEAD and nConfig privacy owners with isolated
transactional/provider doubles; it covers success, repeat reveal, role/scope/private
denial, incomplete/foreign capture/delivery, expiry/refund/revocation and a decryption
race. These executed source tests are not native payment/topology/key qualification.

Coupon forward recovery reads the original Cart's bounded locale and verifies
its owner, participant and merchant scope against the retained Order context.
It never substitutes a caller/default locale, reprices, or requires reopening a
closed original Cart. Test controller recovery without inheriting the placement
request's locale, including selected seller-policy admission.

Digital sale confirmation forwards Checkout's persisted-cart Store context to
Promotion so published campaign validation cannot fall back to mutable rules.
Digital Core does not select policy roots or reconstruct campaign records.

## Staged Persistence And Purchase Rights Increment

Entitlement/delivery/reversal persistence requires existing generated owners,
successful envelopes and fresh saved evidence. Shared updates require acknowledged
single-match status/revision/claim-state CAS. Missing owners no longer fabricate
success. Deterministic save replay compares immutable purchase identity and retains
existing lifecycle state; installed uniqueness/partial-write acceptance remains open.
Original sale time is required, never replaced by a local creation timestamp.
Generated persistence owns the base `created` and `updated` timestamps. It may stamp
them during save or update. Keep the intended Digital patch separate from the
submitted model and compare every business field, including revision and exact
purchase, fulfillment or revocation milliseconds, against the fresh scoped readback.
A storage timestamp advancing during a successful write preserves its business receipt.
Purchase-derived validTo and validated plain-text purchaseTerms are customer-safe
DTOs; private policy/source proof is not exposed.

`digitalCore.maximumCouponUnitsPerCheckout` defaults 100; later layers may narrow
it within the supported bound. Reject fractional/invalid quantities and absent
reservation owners before payment; sale/delivery owners must also exist. Partial acquisition hands confirmed reservations and
the uncertain command key to existing Checkout compensation; an uncertain unit
keeps COMPENSATION_REQUIRED even when known releases succeed. No automatic replay
of an ambiguous acquisition is implied. Release evidence cannot treat SOLD as ACTIVE.

The acquisition owner's `failureCheckpoint` independently enforces the retained
Checkout plan's `paymentAttemptUnconfirmed === false` before releasing inputs.
A balance-negative error, caller-supplied no-effects flag or empty Payment rows
cannot override an unconfirmed authorization. Direct input-release calls retain
the same guard as Checkout compensation; receipt absence is not denial proof.

The bounded `recoverUncertainReservation` adapter resolves only unit zero
from the retained original command namespace. It reads the exact buyer's Cart
entry and single active-entry Cart through existing generated owners with explicit
SUC/count and uncached nonrecursive reads. Cart, enterprise, quantity and Product/SKU
must agree. Retained Product classification selects the owner; it is not purchase
or release authority. Only exact COUPON_CODE/COUPON_CODE_POOL dispatches Promotion.
Canonical DIGITAL_OWNERSHIP bundles dispatch the original-key settlement recovery
described in [bundle holdings](bundle-holdings-and-gifts.md#prepayment-purchase-cancellation).
Promotion queries the exact original reservation key, rejects conflicting or
incomplete evidence, and releases only an unused RESERVED unit through its existing
lifecycle CAS/readback. An acknowledged empty key has no release effect. Neither
outcome authorizes payment or placement replay. Checkout retains and fences the
original failure and cleanup receipt. Missing reads or uncertain release remain
unconfirmed; no direct database repair or coupon replenishment is performed.

Retained refund windows/request types are checked during preview and before locking
an unprepared entitlement. Missing retained refund policy requires manual review;
legacy entitlements retain legacy policy. Generic provenance guards, full identity
uniqueness, split-runtime races, original payment provider qualification and
configured business terms remain open.

Refund preview, preparation and completion each require a complete bounded
purchase-unit multiset: aggregate repeated-product order entries, unique
entitlement/provider identities, no absent or extra units. Empty owner reads
cannot acknowledge a completed reversal. The existing complete-read bound is
100 units; installed pagination/total semantics remain a qualification gate.

Optional purchase/refund EMAIL/SMS resources live under `src/templates`. They require
explicit selection, trust only digitalCore, contain no raw code/token and do not
activate notifications. Only committed owner evidence may request purchase/refund
messages; source commit triggers and frozen-intent retry now follow
[committed coupon notifications](committed-coupon-notifications.md). The concrete
[Profile recipient adapter and callback](profile-notification-recipient-v1.md)
require Profile's canonical contact endpoint. The concrete
[native priced adapter](../../../../../baseCommerce/modules/pricing/llm/contracts/native-merchant-priced-evidence-v1.md)
provides Cart/activated-Pricing evidence and native receipts; actual external POS
connectivity and installed canonical-contact acceptance remain distinct gates, and installed
qualification remains gated. Original durable delivery inspection is now wired to
Communication's source-private inspect operation. Customize
the native operator UI against the fixed versioned
[order notification workspace](order-notification-workspace-v1.md), never generic
order CRUD. Historical inspection proves retained committed events separately
from the stricter current-state creation/retry authorization. Customize
individual locale HTML/text files through existing module/runtime resources, never
configuration bodies. Required parameters: purchaseReference/nextStep; purchase
also requires offerName/validUntil. Refund text must never be emitted for pending
or uncertain payment reversal. See Communication's template-resource contract.

The [original marketplace design](../../../../../../llm/contracts/digital-commerce-and-coupon-marketplace-contract.md#reconciliation-with-the-implementation) maps its proposal to the current Digital and Promotion owners.

See [merchant redemption](merchant-redemption-contract.md) for customer claim,
scoped employee confirmation, provider verification and recovery.

Unused purchased coupons use `DefaultDigitalCommerceRefundService` as the Order
refund owner port. Entitlements enter REFUND_PENDING before Payment refunds;
Promotion locks the original coupon, then both owners complete revocation under
the canonical refund reference. Claimed, redeemed and mixed orders need manual
resolution. See the Order purchase review contract and
`test/digitalCommerceRefundContract.test.js`.

# Exact Digital Delivery Evidence

Delivery recording requires bounded unique provider units, their original delivery
timestamp, exact order/buyer/enterprise binding and exactly one matching ACTIVE
entitlement in the current tenant. Validate the entire supplied batch before
writing delivery records. Missing/ambiguous/revoked/cross-owner records reject;
never fabricate fallback entitlement references or delivery times. This evidence
hardening alone does not establish purchase/refund notification qualification or certify
payment completion.

## Digital Cart Availability

Purchased entry evidence retains Cart's original `cart|product|sku` identity,
including its pipe delimiters. Entitlement creation and private reveal share the
same bounded resolver; conflicting aliases and mismatched retained entries refuse.

Legacy fixed-window campaigns retain their approved validity on sale through
Promotion, intersected with any narrower unit window. This supplies expiry to
the entitlement without enabling purchase-relative rights or inventing policy.
Malformed or already-expired unit windows refuse sale; replay keeps original dates.

Pinned search identities are resolved to retained Product projection records by
the existing Product enrichment owner. Search-index payloads may omit enterprise
scope, SKU maps or digital attributes; they are not classification authority.
Missing, failed, duplicate or mismatched retained evidence refuses availability.

`DefaultDigitalCommerceCheckoutService.availability` validates exact tenant,
enterprise, Store, locale, Product and SKU through Product's pinned discovery
reader. Approved localized Product attributes identify supported COUPON_CODE_POOL
offers; physical products return to Inventory. Digital quantity must be a bounded
positive integer. The owner forwards only scope, Product and quantity to Promotion,
not caller-supplied batch or policy references. Promotion resolves one approved
sourceProductCode policy and generated batch and reads live unsold/unreserved
units. No unit is reserved until checkout. Read faults, foreign scope, unsupported
digital offers and ambiguous bindings reject rather than becoming physical stock.
Unsupported retained classification has the exact code
`ERR_DIGITAL_AVAILABILITY_METADATA`. Product's customer-summary boundary alone
maps it to per-item false/OUT_OF_STOCK; Cart still rejects it. Missing/unqualified
owners and actual owner faults are not that metadata error and still propagate.
Later-layer availability overrides preserve these checks and owner delegation.
Product consumer enrichment may instead call the internal
`availabilityFromProjection(request, projection)` member with an already pinned
and retained Product record. It validates exact tenant/enterprise/Store/locale/
Product scope, CURRENT-or-STALE record status, supported digital attributes and
retained variant/SKU presence before the identical Promotion delegation. It
never searches Product or reserves supply. This is an internal owner handoff,
not an API accepting caller projections or a new visibility authority. Product
consumer enrichment still admits only pointer-selected STALE projections;
Cart's pinned reader retains CURRENT legacy compatibility and exact SKU checks.
Product deduplicates pool reads by Product and requests quantity one, then
allowlists only available/status. Promotion evidence remains internal. Missing
owners, malformed responses and unsupported offers cannot fall back to physical
Inventory. Later layers may override this exported member through `this` without
copying pinned lookup or checkout mutation methods. Product's
`test/productDigitalAvailabilityContract.test.js` covers customer delivery and
the shared override alongside the Cart suite below.
Run `test/digitalCartAvailabilityContract.test.js` with the Cart, Promotion and
Digital suites; fixtures do not prove installed financial or reveal acceptance.

## Activation routing

couponReminderWorkflow and couponReminderTrigger use Workflow; couponReminderSchedule uses Cronjob. The existing
backofficeFunctionalModuleActivationData contribution declares the logical receiver,
with no fixed runtime name and no change to release eligibility. Missing/ambiguous
placement remains unresolved; the consuming runtime may select an actual target
through its existing keyed package override. Owner registration supplies package
facts before a routing-only descriptor can participate. Original permissions,
tenant/destination checks, source checksums, lifecycle and receipt guards remain
independent. See nService's Optional release projection contract and its
activationDataRouting.test.js for default, override, replica and refusal coverage.

## Receiver contribution defaults

Digital retains `data.dataReleases.contributionDefaults.digitalCore.accessDefinitions`. Workflow discovers user-triggered reminders through the Digital routes. Both the linked trigger and local Cron job must be inactive. Discovery never schedules the job.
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

## Remote evidence and recipients

Use the binding client's selected plan request for discovery and the same
typed phase route for execution. Restrict merchant enrichment to Profile's
Enterprise projection. Check the approved source, recipient, purpose,
consent and prior delivery through their owners. A reminder does not grant
transfer access or consent for other notifications.
