# Checkout Core Contracts

Choose the existing purchase command, support read or owner recovery according to the outstanding effect.
See [purchase recovery](forward-purchase-recovery.md#original-purchase-forward-recovery).

[Durable payment denial cleanup](payment-denial-cleanup.md) owns original Enterprise
reconciliation. A historical cancellation fence does not establish no effects.

Fixed-price commands follow [merchant and participant scope](../../../cart/llm/contracts/merchant-scope.md).
Only Cart creation requires explicit Store selection. Owner-validated retained
Cart/checkpoint evidence resolves merchant scope thereafter; command status returns
validated original Cart/Order bindings without frontend namespace selectors.

The separate [private coupon HTTP journey](coupon-journey-http-acceptance.md)
purchases existing coupon Products, privately reveals them, checks exact LOCAL
ITEM simulation and refunds one unused purchase under original owner approvals.
It requires caller-provided sessions, funding observation and durable recovery;
it performs no setup, grants, funding or qualification selection.

Exact calculated `DIGITAL` / `DIGITAL_COMMERCE` / `DIGITAL_OWNERSHIP` entries
route to Digital Core rather than physical Inventory. Contradictory or incomplete
ownership metadata fails before stock effects; it never falls back to a warehouse.
Coupon pool routing is unchanged. Missing Digital Core with digital entries is
an error, not an empty successful reservation. Physical entries in mixed carts
retain Inventory's existing atomic owner. This routing contract alone does not
qualify Waste transfer, Payment settlement or asset delivery. See
`checkoutDigitalDomainRoutingContract.test.js`.
Ownership reservation additionally requires the persisted Cart locale; root/body
locale cannot select a different retained Product projection. Coupon routing
does not acquire a new locale requirement.

Digital reservation and sale confirmation resolve Store context from the authenticated persisted
cart before forwarding it to Digital Core. Reservation requires the matching Cart
code and nonempty saved Store before owner effects; incoming root/body Store
values never override it. Digital Core forwards that trusted root Store to
Promotion without accepting a payload override. Never select purchase-time campaign
authority from caller-supplied Store context. Empty digital reservations need no
sale call; nonempty reservations require the owner and cannot silently succeed.

## Checkout Contract Acceptance

The capability-owned OpenAPI acceptance is read-only, with inert imports/help.
It requires POST operations for cart calculation, checkout placement, order
lifecycle preview, Process retry and compensation, and GET for Process incidents.
A path key without the required operation does not establish API coverage.
Direct and nested OpenAPI envelopes are supported; denied reads fail without
repair or mutation. This suite proves effective contract presence, not successful
checkout, payment, recovery execution or production readiness.

Run `node --test nodics.commerce/modules/checkout/modules/checkoutCore/test/checkoutContractAcceptance.test.mjs`
from the framework root for isolated positive and negative contract evidence.

## Commerce Journey Acceptance

Checkout Core owns `runCommerceJourneyAcceptance(options)` and the canonical
`acceptance:commerce-journey` command. Import and `--help` are inert; execution
requires `--execute`. Runtime lifecycle belongs to topology tooling.

At invocation, nTooling selects the Commerce receiver and reads the project’s
`commerceJourney` profile from `test/fixtures/acceptance.json` and its optional
environment overlay. The command consumes these fields.
`productCode`, `variantCode`, `secondaryProductCode`, `secondaryVariantCode`,
`categoryCode`, `storeCode`, `locale`, `channelCode`, `jurisdiction`, `currency`,
`promotionCode`, `providerToken`, `shippingAddress`, `shippingMethod`,
`paymentMethod`. There are no sample application fallbacks. Cash on delivery requires explicit `acceptTerms: true` in the reviewed fixture.
Provider-backed payment inputs must target an approved sandbox, and source configuration must never carry live secrets.
An optional `couponCode` is the redeemable token legitimately purchased and
delivered to the existing primary customer, not the coupon record ID, campaign
code or digital Product code. Provide that buyer's
`NODICS_STOREFRONT_CUSTOMER_LOGIN_ID` and `NODICS_STOREFRONT_CUSTOMER_PASSWORD`
through the existing environment inputs. A coupon fixture without those credentials
fails before network activity. The suite does not purchase digital products, issue
coupon stock, invent an eligible campaign or bypass coupon ownership. Provisioning
and legitimate purchase through normal owner APIs precede this physical journey.
Tests may inject the same object as `options.acceptance`, with `configuration`,
`environment` and `fetch`; deployment execution resolves nConfig through nTooling.

The suite checks effective routes, customer Product discovery/PDP field safety,
shipping/returns methods, all three shopping lists, promotion preview/apply,
cart add/read/update/remove/calculation, checkout/order, cancellation, return,
refund, exchange and appeal automation, and second-customer order/cart denial.
Customers, carts, orders, redemptions and lifecycle evidence remain after a run.
No direct database cleanup is performed. Missing credentials generate separate
acceptance customers through Profile signup; supplied credentials use existing
customers unless registration is explicitly requested. Signup failures propagate.
Profile membership unavailability (including HTTP 503
`ERR_PROFILE_MEMBERSHIP_UNAVAILABLE`) stops the run at the real owner gate; the
runner never invents provisioning, retries with privileged identity or enables
qualification flags. Purchased coupons require a real preexisting buyer.

Operators must provision required grants, sandbox providers and published data
before execution. Denial, absent automation, internal field leaks and non-owner
access fail the run; failure may leave earlier authorized actions completed.
Later layers customize fixtures, never the assertions. Independent partner
fixtures and negative tests live in `test/commerceJourneyAcceptance.test.mjs`.
API evidence does not prove frontend behavior or production provider readiness.

### Existing Promotion And Coupon Acceptance

`promotionCode` selects the campaign to assert, not a campaign to create. No draft,
authoring, publication or coupon issuance API is called or required by the effective
OpenAPI check. Create and read an authenticated persisted customer Cart for the
selected Store before Promotion preview and Checkout commit. Carry its saved Store and currency,
and the calculation's `cartCode`, `subtotal` and `entries[].productCode` as
`productCodes`; never invent cart pricing or eligibility. Missing/mismatched Cart
scope, campaign selection, discount decision or redemption bindings fail acceptance.

The owner may return `selected[].versionId` and `revision`. Validate a supplied
version identity and compare it with Cart quote `versionId` when both expose it;
bind quote `ruleVersion` to the selected revision when exposed. Do not read mutable Promotion
source to establish these assertions. Absence of `versionId` does not create an
immutable-publication claim: pointers, receipts, delivery selection and installed
owner behavior require independent live qualification by the operator.

Cart calculation and Checkout placement both receive a supplied `couponCode`.
Preview and Cart quote remain non-mutating. For every campaign, Checkout alone
calls Promotion.apply after payment. The runner never calls standalone apply on
the journey cart: placement uses its own commit identity, so applying beforehand
would consume campaign budget twice and invalidate single-use coupons.
Require a COMPLETED checkpoint with `PROMOTION_COMMITTED`, the configured campaign
and redemption ID for all campaigns, then verify the order retains the same
campaign and Cart. When a coupon is supplied, additionally require a checkpoint
coupon record ID and the identical record ID on the order. Those IDs must not be
compared to the redeemable token. Missing or different commit/order evidence fails.

Checkout's commit port resolves the exact authenticated persisted Cart, requires
its matching code and nonempty saved Store, and forwards that Store at both root
and payload level to Promotion.apply. Caller-supplied Store cannot select policy
authority. The public checkpoint still exposes no immutable campaign version;
the runner does not infer one from preview or quote. Operators must qualify the
installed retained-policy path before claiming full governed Online acceptance.
All permission errors, missing retained policies and ownership denials propagate;
there is no fallback authoring or issuance repair.

Checkout owns placement, compensation and purchase idempotency. Bidding owns pre-checkout negotiation.
See [negotiated purchases](negotiated-purchase-contract.md), the Commerce checkout
contract and Pricing's private quote contract. Product remains the published
catalog authority; payment is reserved only during Checkout.

Provider authorization must return an explicit `AUTHORIZED` Payment transaction
before Checkout creates an order. Declined, cancelled, missing and unconfirmed
responses fail closed through Checkout-owned customer error codes and the existing
reservation compensation path. Payment remains the authority for provider outcome
evidence and attempt idempotency. Offline probes cover decline/cancel; projects
replace the provider adapter for credentialed integrations without bypassing this
Checkout condition.

### Payment Provider Selection and Capture

For a new authorization, Checkout requests the effective method and adapter from
Payment. A scoped read checks the original Payment phase before a fresh dispatch.
A failed, malformed or ambiguous read stops the flow. Replay uses the retained
method, adapter and mode without reapplying the current fresh selection. Recovery
for an auction hold follows the existing eligible hold and its original adapter.

After Order creation, Checkout confirms a terminal capture receipt for the exact
original authorization before committing Promotions, selling Digital items,
releasing Fulfillment or delivering Digital items. Offline cash-on-delivery and
certificate-only placement keep their existing paths. An unconfirmed capture
retains the original authorization and capture key in protected recovery evidence
and leaves existing reservations fenced. It cannot trigger automatic VOID or
REFUND, accounting release, or digital delivery.

## Payment Compensation Confirmation

The default compensate port requires VOIDED for VOID or REFUND_SUCCEEDED/REFUNDED
for REFUND, with a nonempty owner receipt reference and the original tenant,
owner, Order and financial idempotency. Returned amount/currency and provider
status, when present, must agree. Error envelopes, explicit non-SUC envelope codes,
negative acknowledgments, missing results, pending/failure and reconciliation
flags cannot become COMPLETED merely because execute did not throw.

The checkpoint retains a token-free paymentCompensationIntent identifying the
original payment transaction/reference/key, amount/currency/provider and scope.
Failed or unconfirmed Payment reversal has the correct PAYMENT_VOID/PAYMENT_REFUND
type, original reversal key and recovery status. Recovery persistence is read back
through the protected generated owner before returning success or retained failure.
Save acknowledgment alone is not durable evidence.

Fixed-price completion requires the original Cart in the signed tenant and buyer
scope. Checkout reads the complete active entry set, retires each entry and Cart
at its original revision, and verifies each successor. Replaying a closed Cart
preserves its revision. An absent Cart leaves orphan entries untouched. The
completion checkpoint accepts the closure receipt only for the original Cart.

Before any compensation effect, a Payment-bearing checkpoint checks existing
recovery under the original scoped placement identity. Matching COMPENSATED or
COMPENSATION_REQUIRED records return unchanged without repeating owner actions;
changed intent, legacy unbound recovery or committed/unknown checkpoint states
fail closed for manual review. Recovery read errors never mean no prior effects.
No claim of cross-worker atomicity or whole-placement resumption follows from
this bounded port. Missing durable recovery after a provider outcome remains
manual work under the original identity, never permission for a fresh key.

New bound offline captures remain refused by legacy compensation REFUND. Retain
COMPENSATION_REQUIRED; a qualified owning recovery bridge is still required.
Checkout cannot invent Order approval, refund tokens, stock authority or live
settlement. Offline labels stay offline. Existing Inventory/Digital/Promotion
owner confirmations and uncertain-acquisition flags remain separate obligations.

### Basket ownership and closure

For ordinary placement, Checkout acquires the Cart owner's durable claim for the signed buyer, Enterprise, merchant, Cart, reviewed revision, Order and idempotency key. Cart captures the original active line codes and revisions. Checkout validates and prices that same revision, then advances the claim from `PREPARED` to `EXECUTING` before its first inventory reservation or payment operation. One worker can make that transition. An edit or competing placement receives a conflict while the claim is held. A rejected review releases a prepared claim. An interrupted start requires reconciliation under the original command.

Once Order confirms placement, Cart enters `CLOSING`, retires each retained entry at its reviewed revision, and marks the parent Cart `PLACED` and inactive. A retry can finish a partially retired basket. Reading the terminal `CLOSED` claim returns the original number of ordered entries. Confirmed compensation records that the original command is spent before freeing the active Cart for another edit or purchase. A delayed retry of the compensated command cannot release a subsequent shopper's claim.

Checkout persists `FINALIZING_CART` with the original Order, completed phases and the Cart claim digest before attempting terminal closure. If a reply or worker is lost, the original signed command reads its checkpoint, verifies that evidence, and resumes Cart finalization. A confirmed matching closure advances the checkpoint to `COMPLETED`. An unconfirmed closure retains `FINALIZING_CART`. Recovery may retry the original close. It must not issue another Order, authorization, capture, stock reservation or consignment.

For placement records created before claims existed, Checkout reads the signed retained Order, compares its original lines with the Cart entries and verifies quantity, SKU and owner scope. This includes already retired rows after an interrupted close. A fully closed matching Cart returns its original closure. Otherwise Cart adopts the verified original entries and completes the same close operation. Missing or conflicting evidence holds closure. Auction authorization continues through its existing phase journal.

The shopper client supplies one idempotency key per edit and resends the original payload and key after a lost transport response. A revision conflict requires a fresh Cart read before a new edit. The Cart claim and receipts belong to Framework and use the existing owner persistence and authentication paths.

### Empty Order with an offline card authorization

A new placement requires a calculated Cart with at least one line. A legitimate nonempty Cart can still have zero cash consideration under its existing terms.

Use the signed compensation recovery operation on the original command for a historical empty Order on a Local or Test operational receiver. Checkout verifies the original buyer, actor, Enterprise, merchant, Cart, Order and command. Order verifies its original placement, zero-valued totals and absence of lines, consignments and lifecycle requests. Payment checks its original offline card authorization, the exact amount and currency, and all Payment entries for the Order. A capture, refund, additional operation, conflicting receipt or unconfirmed owner read holds recovery.

The offline adapter verifies the original authorization reference and produces a terminal void bound to the original payment key. Order cancels the original record after Payment reads back that void. Checkout records compensation after it reads the cancelled Order and reconciles the Payment entries. A repeat recovery verifies the retained outcome and returns the same command. The original Order and authorization remain available for audit.

Validation: checkoutCompensationSafetyContract.test.js covers terminal and
pending/failed/error outcomes, changed financial identity, retained replay, actual
bound-capture refusal and unconfirmed persistence. The existing four
orderPlacementContract cases remain unchanged. Loyalty and method-selection
fixtures supply matching persisted Cart tenant/enterprise/owner/code/Store;
authoritative Cart checks are not bypassed. Native and distributed acceptance
remain separate owner evidence.

## Original Command Status

Single-unit pre-payment coupon recovery independently checks explicit complete
generated Order and entitlement absence for the verified original Cart, before
claim, before and after cleanup, and on completed cleanup replay. Customer-facing
Order access denial is never absence proof. These private owner observations
are scoped by the already verified Cart and expose no Order/entitlement rows.

`GET /checkouts/commands/:commandCode` observes the exact original placement
idempotency key, not an Order selector. It independently requires a signed
customer, `commerce.checkout.place`, customer access group/token and
`commerceCustomer` exposure. Sensitive-request admission suppresses capture;
route caching is disabled and responses, including failures, are no-store.
Body/query selectors and qualification flags are refused. Tenant and enterprise
must agree with authenticated/routed scope; owner comes only from signed identity.

The existing generated checkpoint owner supplies one uncached bounded read by
tenant, owner and original key. Explicit SUC acknowledgement, exact count (and
matching total/totalCount when supplied), row identity and uniqueness are required.
Failed, missing-count, malformed, truncated, duplicate or foreign evidence fails
closed with a fixed Checkout error, never arbitrary dependency text. Completed
checkpoints bind their code to retained Order code; compensation checkpoints bind
their code to the original placement key, matching the actual writers.

The response contains only `status`, `revision`, `completedPhases`,
`compensationOutcomes`, `scopeQualified` and `originalPaymentRecordCount`. Phases are static placement names;
outcomes contain only the six canonical compensation types and COMPLETED/FAILED
statuses, without unit codes, errors, financial references or retained evidence.
`scopeQualified` confirms only explicit matching checkpoint enterprise plus
tenant/owner/key identity, not financial completion or retry authority. Legacy
compensation without enterprise remains explicitly unqualified even when its
Payment intent contains enterprise, Cart or Order. No legacy fields are backfilled.
Original recorded compensation outcomes are not rewritten from later recovery.

An exact acknowledged empty result returns UNCONFIRMED, null revision, empty
arrays and false scope qualification. Neither that result, NOT_COMPLETED from
the older Order-code read, nor any observed terminal status authorizes retry or
proves no effects. Reconcile original source-wide Payment/Loyalty, wallet and
Cart evidence through their existing read-only owners before considering a
separately authorized original-key request. This endpoint does not place, recover,
cancel, dispatch Payment or alter the existing compensation placement guard.

Offline validation: `checkoutCommandStatusContract.test.js` exercises both real
checkpoint writers, strict generated envelopes, customer isolation, legacy scope,
bounded output, privacy/no-store and the unchanged compensated placement refusal.
Native observation of the original command remains separate after rebuild.

`originalPaymentRecordCount` is an observation (0 through 4) across only the four
fixed canonical original keys: `:payment` (AUTHORIZE), `:payment:capture`,
`:payment:void` and `:payment:refund`. Each uses the existing generated Payment
transaction-entry owner with exact tenant, signed owner and derived key, explicit
SUC/count and at most one row. Enterprise is deliberately not a query filter:
each returned row must carry the exact signed enterprise and matching operation
evidence, so foreign or legacy-unqualified records cannot be hidden as zero.
These sequential uncached reads are not an atomic financial snapshot. No Payment
status, reference, amount or raw record is returned. Zero is not wallet-wide
absence, proof of no Inventory/Digital/Promotion obligations, or permission to
repeat placement; the existing guard and separate owner reconciliation remain
unchanged even when checkpoint status is UNCONFIRMED.

## Prepayment Uncertain Coupon Recovery

The existing original-command compensation recovery operation also admits one
narrow prepayment failure. Its retained checkpoint must have revision zero,
COMPENSATION_REQUIRED status, exactly VALIDATED/CALCULATED/RESERVED phases (Enterprise additionally requires
SPENDING_ADMITTED before RESERVED),
explicit false Inventory uncertainty, explicit true Digital uncertainty and
exactly one FAILED DIGITAL_COUPON_RELEASE/DIGITAL_RESERVATION_UNCERTAIN outcome.
No Payment compensation intent or additional obligation is admitted. The one
uncertain key must derive from the original command, `:digital:`, a bounded entry
identity and index `:0`. No caller replacement selector or scope flag is accepted.

Before any claim, Digital's read-only `uncertainReservationScope` resolves
the persisted signed Cart/entry, one ACTIVE quantity-one entry and matching
enterprise. Its bounded Cart/entry/Product/SKU projection must match the retained
uncertain identity. Failed or malformed generated Cart reads therefore cannot
write RUNNING. The four canonical original Payment keys must each have strict
acknowledged zero rows. Foreign/missing enterprise, ambiguous/truncated or failed
reads never establish absence.

Checkout then reuses its exact revision/status/evidence-preimage CAS transition
and protected readback to fence a PREPAYMENT_UNCERTAIN_COUPON or
PREPAYMENT_UNCERTAIN_BUNDLE recovery claim, selected by retained Product classification.
The claim pins original tenant, signed enterprise/owner, command, uncertain key,
entry and resolved Cart; Product/SKU are not persisted. Payment-zero evidence is
refreshed after claiming and before the Digital owner call. Digital resolves Cart
scope and retained Product classification afresh. Only COUPON_CODE/COUPON_CODE_POOL
can delegate original reservation release or verified exact absence to Promotion.
DIGITAL_OWNERSHIP/DIGITAL_COMMERCE with a canonical bundle reference delegates to
Digital Bundle Settlement; an absent Coupon is never bundle cleanup evidence. Checkout neither executes Payment nor creates an Order,
entitlement, new reservation or alternate command.

After the owner attempt, all four Payment-zero reads are refreshed again. Only
the exact six-field Digital receipt (type, COMPLETED status, reservationKey,
Cart, entry and enterprise) matching the claim permits COMPENSATED revision two
with a COMPLETED recovery receipt. Failed reads, changed scope, uncertain owner
effects or malformed receipts retain COMPENSATION_REQUIRED with UNCONFIRMED
recovery when that terminal CAS can be confirmed. Unconfirmed claims/terminal
writes fail closed; RUNNING attempts are never stolen. UNCONFIRMED attempts
remain fenced except for the single proof-qualified bundle reconciliation below. A later protected read may confirm an already durable exact
COMPLETED receipt after lost acknowledgement, without repeating cleanup.

All original failure evidence, flags, compensation outcomes and audit fields
remain unchanged. Missing legacy enterprise/Cart/Order fields stay missing; the
new receipt does not backfill or qualify the legacy checkpoint. Bundle recovery
requires the original retained Cart and Order identities. Completed replay
requires its exact retained scope/receipt, fresh classification and Payment-zero evidence.
Bundle replay additionally verifies the original cancelled purchase and absence of
its original listing claim without repeating writes. Its
bounded response adds the selected recoveryType, retained cartCode
and entryCode, and originalPaymentRecordCount zero to the existing recovery
status/revision result. The captured/refunded asset recovery result is unchanged.
Sequential Payment observations are not an atomic wallet or general no-effects
proof; Inventory, Digital, Promotion and original Order obligations remain owned
by their canonical services.

Recovery never permits original-key placement: the existing guard continues to
refuse COMPENSATED. A separately reviewed continuation may use an explicit,
durably journaled derived child identity rather than same-key resumption. It must
preserve both original and child audit keys, pin the exact original Cart/Order
selection, reconcile owner evidence (an Order read denial is not absence), write
pending intent before dispatch, and stop on any child uncertainty. Neither this
contract nor a completed cleanup installs retry authority or changes purchase
terms. No general retry, child dispatch or refund-policy exception is implemented
by this service.

Validation: `checkoutPrepaymentCouponRecoveryContract.test.js` covers real legacy
compensation and Digital scope writers, scope/preflight refusals, all four Payment
keys before/after release, CAS acknowledgement/readback/preimage failure,
concurrent claims, strict receipts, preserved legacy audit and effect-free replay.
Later-layer overrides must retain these qualification/fencing boundaries. Native
cleanup and any separately approved continuation require independent acceptance;
source tests do not assert live coupon, wallet or financial completion.
# Governed Coupon Consideration

Irreversible input COMMIT now uses the common
[forward purchase recovery](forward-purchase-recovery.md) status/action and
confirmed original-key endpoint. Positive RELEASE_ALLOWED disposition is required
before the compensation flow below; consumed/possibly consumed inputs can never
enter Payment reversal or partial coupon release.

Checkout delegates certificate eligibility, holding and consumption to Digital's
coupon acquisition owner. After actual Promotion reservations, it reloads each
allocation through `commandForCoupon`/`allocation`. Only a complete basket of
CERTIFICATES allocations with an exact zero total omits Payment. Zero total or a
browser payment-method selector alone cannot establish this exemption. There is
no synthetic zero-value authorization, capture or Payment transaction. Order
evidence records `considerationType:CERTIFICATES`; completed phases omit
AUTHORIZED/PAYMENT_CAPTURED. REWARDS/BOTH retain ordinary real reward Payment.

Cart's persisted calculation schema retains its exact `entries`, including each
Pricing-owned `priceDecision` and `priceRowCode`. Order entry evidence copies that
decision rather than inventing another price source. Digital checks original
Order/calculation and captured consideration before certificate consumption and
coupon sale. No usable coupon is manufactured by Checkout.

Governed acquisition compensation persists the original failure, typed owner,
actor, participant Enterprise, unit identities and Payment reversal intent/result
before calling Digital `releaseReservations`. Digital then runs `releaseInputs`
and Promotion's retained failure checks. Unknown authorization is retained as
`couponAcquisitionRecovery.paymentAttemptUnconfirmed:true`; absence of a Payment
row does not prove that an external authorization had no effect.

The existing compensation recovery endpoint recognizes this retained evidence.
It reads the four original Payment operation keys, requires exact terminal
VOID/REFUND evidence when Payment was used, persists that evidence and claims a
revision before Digital release. It never redispatches Payment or accepts supplied
replacement units. Missing/failed receipts remain COMPENSATION_REQUIRED. A RUNNING
claim is not stolen. Successful recovery repeats only its retained result.
Unknown financial attempts require owner reconciliation, not a false no-payment
receipt. Consumed certificates remain irreversible and cannot be released by this
path. Full mixed-consideration admission remains subject to Digital's retained
offer/Order rules, not a Checkout bypass.

`test/checkoutCouponConsideration.test.js` exercises actual placement ports,
Digital acquisition readers/phases and Payment execution against isolated
generated storage, Promotion and certificate transport doubles. It covers a
complete certificate-only placement, rejected partial/nonzero consideration,
failure-before-Order release, BOTH reversal-before-release and unknown Payment
retention. This is unit/source evidence, not deployed end-to-end qualification.

### Original bundle prepayment cancellation

Digital uses the existing deterministic PURCHASE operation identity derived from
tenant, merchant Enterprise, original owner, Checkout key and entry. With no
original claim, insert-only canonical persistence records CANCELLED, never a
synthetic Payment denial or new reservation. A claim-only interrupted reserve is
reconciled into that same PURCHASE operation; existing reservations use the
existing cancellation fence and release operations. Complete original terms,
owner, actor, Cart/Order, Product/SKU and command digest must match.

A listing CAS invalidates reserve snapshots taken before cancellation insertion.
Reserve refuses CANCELLED/CANCELLING operations, including insert readback after
a race. The owner verifies zero original Payment records on entry and exit in
addition to Checkout's before-claim, before-cleanup and after-cleanup checks.
Late claims, paid evidence, foreign/type drift and lost CAS remain unconfirmed.
Only the purchase claim is released; seller listing component holds remain.
No originalPayment denial is required for this strictly prepayment branch. An
attempted-but-unconfirmed Payment still requires the separate durable-denial
contract; zero records never waive that requirement.

### Same-attempt cancelled-bundle reconciliation

The existing compensation/recover POST with empty body may reconcile exactly one
revision-two UNCONFIRMED PREPAYMENT_UNCERTAIN_BUNDLE attempt. This is not a new
placement, reset or unrestricted retry. Require the original strict prepayment
flags/phases, original owner/actor/merchant, Cart/Order and fresh zero original
Payment evidence. Digital must independently prove the exact canonical PURCHASE
is CANCELLED, its complete command/digest/owner/manifest matches, the original
listing is HELD and no purchase claim exists. No absent Coupon inference is used.

Read-only preflight returns six fixed pins: purchaseCode, purchaseRevision,
commandDigest, listingCode, listingRevision and listingEvidenceDigest. Checkout
CAS advances revision 2 to 3 while retaining the original attemptId and storing
`reconciliation: {fromRevision: 2, previous: <exact original recovery>, proof}`.
Digital rechecks all pins after this claim before effects. The owner writes a
bounded purchaseCancellation marker through existing listing CAS, preserving
seller component holds, and verifies the original cancelled purchase/no claim.
The marker carries contractVersion, purchaseCode, commandDigest and attemptId.
An identical evidence write is not a fence: managed concurrency intentionally
suppresses business no-ops, including timestamp-only changes.

Fresh Payment/Cart checks bracket owner work. Exact completion advances to
COMPENSATED revision 4; uncertainty advances to COMPENSATION_REQUIRED revision 4
and remains fenced. No second reconciliation or RUNNING takeover is admitted.
Completed revision-four replay checks immutable history and current owner evidence
without writes. Changes, foreign owners, late claims, funded Payment, failed reads
or competing CAS never fabricate success.

New failed attempts retain only `failure: {stage, code}`. Stage is selected from a
fixed owner/checkpoint/Cart/Payment/receipt vocabulary; code is always
ERR_CHECKOUT_COMPENSATION_UNCONFIRMED. Command status exposes this as
compensationRecoveryDiagnostic. Dependency messages, payloads and credentials are
never copied. Historical failures without diagnostics remain unchanged in
reconciliation.previous; missing historical diagnostics are not manufactured.

## Coupon release failure diagnostics

Original acquisition recovery preserves only fixed registered errorCode values on
validated FAILED DIGITAL_COUPON_RELEASE outcomes: eWaste sale diagnostics 041–056. Code 041 is the registered generic private
controller diagnostic: it identifies an unclassified owner failure, not a missing
method or proof that no effects occurred. Codes 046–056 map respectively to Digital source
stages GATES, AUTH, ALLOCATION, GRANT, COUPON, ALLOCATION_BINDING, COMMAND, PHASE,
CONSIDERATION, FAILURE_PROOF and READBACK. Direct ERR_DIGITAL_COUPON_SOURCE codes
are not projected by Checkout.
Membership is exact, never a prefix match or caller-selected registry. Unknown
owner codes persist as DIGITAL_RELEASE_UNCONFIRMED and are omitted from public
status. Successful and other compensation types do not expose these codes.

The existing original-owner commandStatus read exposes the same allowlisted code
in compensationOutcomes only when the retained enterprise is scope-qualified,
after existing tenant, typed owner, actor, merchant and checkpoint validation.
It returns no remote message, cause, payload or unit identifier. This is retained
failure evidence, not a new live diagnosis: an old record without the code stays
unknown, and status reads do not retry release, alter revisions, authorize cleanup
or prove absence of effects. Recovery remains COMPENSATION_REQUIRED until canonical
owner completion. No new API, grant, runtime property or customer definition exists.

Focused regressions in checkoutCommandStatusContract and checkoutPaymentDenialRecovery
cover exact code persistence/projection, unknown-code filtering, wrong-scope refusal,
and repeated no-effect reads of the original failed recovery.

Checkout resolves payment adapters through Payment Core’s configured provider selector.
Always pass the original provider code for capture or compensation; a later project
selection must not redirect an existing payment. Activation and payment authority
remain independently enforced by the existing owners.

## Receiver contribution defaults

checkoutCore owns the complete reusable section lists at `data.dataReleases.contributionDefaults.checkoutCore.accessDefinitions`.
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

## Physical delivery selection

The private placement operation takes the shipping method and any required destination from the signed shopper. Checkout first validates the calculated Cart, uses the same physical/digital inventory classification as reservations, and obtains the original Cart owner, merchant and Store. Fulfillment validates its customer methods and keeps the entered address in its private, insert-only receipt. The selected method code and opaque delivery reference are the only delivery fields written to Checkout evidence, Order and consignment.

Placement validates the selection before reserving stock or authorizing Payment. Original-key replay checks the private owner, Order and consignment against the retained pair. A changed method, destination, Store, owner or partial pair holds the purchase. The existing recovery confirmation accepts no replacement shipping inputs. Historical Orders and existing auction placements retain the contract under which they started. Digital-only carts do not acquire physical delivery evidence. Carrier dispatch remains a separate Fulfillment operation.


### Cart-scoped payment methods and delivery

The existing private Checkout payment-methods read projects
`requiresPhysicalDelivery` only after matching the complete active line set
to its Cart revision and applying the placement-owned digital classifier. A
current matching Cart calculation supplies the strategy, with Cart's read-only
availability port available when needed. A coupon purchase excludes cash on
delivery, including mixed carts. Missing owner evidence leaves delivery
unconfirmed and excludes deferred payment. Placement independently verifies
the selected consideration and any physical delivery reference.

## Promotion commitment

A positive Cart discount needs its issued quote and the persisted Store. Pass the original decision to Promotion and require a committed redemption. Refuse a missing owner, mismatched amount or uncertain result. Keep the original redemption with the placement checkpoint for compensation. The calculation belongs to the signed Cart. A preview cannot authorize a purchase.

## Restricted purchase and settlement

For a restricted session, use the Store retained by Cart or the original checkpoint. A missing or foreign checkpoint cannot establish the Store for a status read. Do not inspect Payment to infer it. An auction commitment is never available through a physical purchase session.

Check the signed physical purchase scope against the current shopper and Store before placement. Require physical goods, stock and an eligible delivery choice. Refuse digital or mixed orders, coupon purchases and auctions. Keep the original owner-verified Store delivery method for retries. Authorize the reviewed Cart total once. Preserve the issued Promotion decision through Order creation and compensation.
