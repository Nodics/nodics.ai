# Loyalty Reward Provider Contracts

This provider belongs to Commerce Payment. It may call Loyalty reservation, capture, release, and reverse APIs, but it must not store or mutate Loyalty wallet state directly.

## Service account and receiver

Only an authenticated service account with an active direct service group
and matching tenant can take the service branch of wallet admission. Do not
combine its identity with a runtime scope. The separate internal request
to Loyalty uses the existing signed transport and exact receiver grants.
Retain the original reservation and idempotency checks for recovery.

## Customer ownership proof

Interactive ownership now supports customers and represented Enterprises. Customer
proof uses Profile's exact `/customer/identity` self-read, never generic Customer
CRUD. Employees retain their access bearer and `commerce.checkout.place`
permission, with matching allowed/denied Enterprise scope evidence. The wallet
must be open and match the canonical customer or represented Enterprise; employee
personal balances never substitute for Enterprise balances. The provider
addresses Profile and Loyalty by their logical module and Operational
authority. nService resolves their endpoints. A deployment can deliberately
set a connection override. The provider retains verified HTTPS and router
authorization for these operations, including a co-located Loyalty receiver.

Enterprise allow and deny scopes share the effective `matchesParticipantScope`
predicate, including wildcard capability and tenant/Enterprise qualifiers.
Any applicable deny prevents the wallet read. Original participant binding is
rechecked after each asynchronous read through `assertParticipantBinding`;
these predicates do not mint persistence or private execution authority.

Reward authorization retains the original customer bearer from Checkout's trusted
HTTP context through the reward payment method and Payment execution adapter.
The Profile self-read uses that bearer; the Loyalty wallet read retains its
existing service-authorized transport. Missing bearer fails before either read; a Profile
identity mismatch or foreign wallet fails before reservation. Payment transactions,
checkpoint results and public responses must never retain the bearer. The field
is not forwarded to non-reward payment adapters. Reservation/capture authority
continues to use the existing configured Loyalty transport and grants.

## Canonical reward checkout acceptance

The protected `acceptance:loyalty-reward-checkout` command owns reusable conformance
here. Customer aliases and fixtures are adoption, not alternate policy authorities.
`runLoyaltyRewardCheckoutAcceptance` accepts `execute`, `fixture`, `configuration`,
`environment`, `projectRoot`, injected `fetch` and a bounded optional `journeyId`.
Without an injected fixture, use the existing nTooling reader with the Platform
receiver context. Its project inputs select `loyaltyRewardCheckout` from
`test/fixtures/acceptance.json` and then `test/fixtures/acceptance/<environment>.json`.
Cart, Order and Payment calls target Commerce. Loyalty evidence uses the single active Operational receiver that advertises `loyaltyApi`, which can share Commerce. Earlier topology descriptors that list roles only select their explicit Loyalty receiver.

Required fixture fields:

- `customerCode`: existing Profile customer record code (and Commerce principal
  identifier); `walletCode`: its existing OPEN Loyalty wallet.
- `productCode`, `variantCode`: published digital coupon product with available
  coupon-code pool inventory.
- `programCode`, `rewardTypeCode`, `rewardCurrency`, `providerCode`: selected
  deployed Loyalty payment configuration.
- `rewardScale`: integer 0..8; `maximumRewardAmount`: positive exact decimal
  string, an explicit spending ceiling. The current journey uses the calculated
  cart total as the reward amount; conversion policies require a separate owner
  contract, not fixture code.
- `cart`: `storeCode`, `channelCode`, `locale`, `jurisdiction`, `currency`.
- `customer`: `email`, `firstName`, `lastName` checkout contact data.
- `shippingAddress`: `line1`, `city`, `region`, `postalCode`, `country`.

Runtime role selection and endpoint construction reuse nTooling. Credentials are
external operation inputs, never stored in authored properties:

- Existing nTooling employee credentials/token for OpenAPI contract inspection.
- `NODICS_LOYALTY_CHECKOUT_CUSTOMER_TOKEN`, or
  `NODICS_LOYALTY_CHECKOUT_CUSTOMER_LOGIN_ID` and
  `NODICS_LOYALTY_CHECKOUT_CUSTOMER_PASSWORD` for ordinary Profile authentication.
- `NODICS_LOYALTY_ACCEPTANCE_SERVICE_TOKEN`: previously issued, authorized service
  token authorized for `loyalty.wallet.read` and `commerce.payment.read` on their respective receivers. The suite neither
  issues this token nor changes group membership or grants.

Provisioning must already be complete through the owning workflows: Profile
customer registration, Loyalty `POST /wallets` and `POST /reward-earnings`, program
and reward-type activation, Commerce inventory/publication, and legitimate
Commerce-to-Loyalty service grants. These service-authorized setup APIs exist;
the suite intentionally does not call them or fabricate authority. Missing setup
fails with a prerequisite. The initial wallet read confirms owner/code before the
owner projection, whose existing implementation can open missing wallets.

Acceptance checks correlated cart calculation, completed checkout, authorization
and capture checkpoints, order provider/method, owned active entitlement, exact
before/after balance deltas, and new reserve/capture entries with matching amount,
reservation and redemption references. It then independently reads the exact
Loyalty reservation and redemption, verifies their typed wallet owner, amount,
captured status, Order target and ledger joins. Cross-customer identities, unrelated
ledgers, duplicate entries, precision errors, overspending, and denials fail.
Projection entries are bounded by the owner API (currently 100); use an isolated
test wallet. Missing evidence fails rather than silently skipping it.

Payment exposes a service-only exact journey transaction projection, and Digital
exposes a current-participant exact delivery projection. The runner joins those
records to the Order, checkout checkpoint, Loyalty reservation/redemption and owned
entitlement, and reports full API acceptance only when every owner agrees.
Persisted-row context exclusion remains proven by Loyalty's native persistence
acceptance, not by generic CRUD or direct database access from this runner. Browser
acceptance and production provider qualification remain separate gates.

Failures do not trigger permission repair, signup retries, manual balance credits,
refunds, history deletion or cleanup mutations. Operators inspect correlated
owner records and follow normal recovery. Re-running spends again with a new
journey; explicit execution is required every time. Tests use injected fetch,
isolated fixtures and inert help/import, never live mutation.

## Attempted Payment bundle reconciliation

The existing compensation/recover command also admits exactly one original
DIGITAL_OWNERSHIP reservation. Digital verifies the canonical PURCHASE digest,
original key, buyer/actor, Cart entry, merchant, listing and matching purchase claim,
then durably fences the original purchase through its existing compensation owner.
It never releases seller listing content holds. Changed claims, captured/transferred
purchases, existing Orders and mixed reservation sets refuse.

Checkout durably inserts and reads back `evidence.originalAuthorization` from the
exact prepared original Payment request before dispatch: walletCode, programCode,
rewardTypeCode and amount. The existing original-key checkpoint also retains its
claim UUID, typed identities, original phases and reservation references. Only the
successful insertion claimant dispatches; failed/uncertain acknowledgements or
readback never grant dispatch authority. Success/compensation CAS the same row,
retaining this evidence without credentials. Recovery never prepares a new
payment method or reads current Cart totals to reconstruct it. Existing checkpoints
without that tuple cannot reconcile a historical CANCELLED/noEffects:false decision;
do not backfill them with caller selections, current balances or a new calculation.

Payment sends the retained tuple and exact original PAYMENT/ORDER key binding to
`/reward-reservation-decisions/reconcile` through its existing runtime transport,
with reservationDecisionContract LOYALTY_RESERVATION_DECISION_V1 and one attempt.
The result must be the distinct LOYALTY_RESERVATION_RECONCILIATION_V1,
CANCELLED/noEffects:true with identical intent and valid atomic accounting proof.
Never relabel it DENIED. The existing `paymentDenialDecision` evidence field retains
the actual typed receipt unchanged apart from canonical ISO proof time formatting.
Original atomic DENIED receipts remain supported through their existing path.

Fresh reconciliation of the same retained tuple rechecks proof before release,
after release and on replay. Ordinary cancel/inspect cannot confirm a reconciled
cancellation; they deliberately return conservative legacy receipts. Digital also
requires the retained proof independently, including when release is called directly.
Checkpoint CAS preserves original evidence, advances monotonically, and leaves
unknown outcomes fenced. No authorization retry, Payment denial fabrication,
refund, wallet funding, owner replacement or checkpoint reset occurs.

Focused source tests use isolated owner fixtures and synthetic canonical Loyalty
receipts. They do not establish live adoption, historical authorization retention,
or native Loyalty transaction qualification.

## Canonical auction capture evidence

Loyalty capture returns `redemptionCode`, `captureLedgerEntryCode` and
`captureEvidence` with contractVersion 1, both codes, roundCode, bidCode,
reservationCode, idempotencyKey, sourceType/sourceCode and targetType/targetCode.
The transaction rereads the redemption and capture ledger and verifies their
original hold, wallet, program/type, amount, key and provenance before retaining
the command receipt. Replay returns that same receipt without another debit.
Provenance remains BIDDING/original bid -> AUCTION_ROUND/original round.

The Payment auction adapter uses captureLedgerEntryCode as its capture reference,
keeps redemptionCode distinct, validates the exact receipt, then adds the
Checkout-verified commitmentCode as `auctionCapture`. Payment stores this under
`evidence.auctionCapture`; `evidence.providerReference` is the ledger code.
No client evidence is promoted to authority. Redemption-only legacy receipts
fail closed; they cannot be silently treated as ledger proof. Inspect/release
retain their original hold references. No generic capture/refund fallback or
ledger provenance rewriting is permitted.
