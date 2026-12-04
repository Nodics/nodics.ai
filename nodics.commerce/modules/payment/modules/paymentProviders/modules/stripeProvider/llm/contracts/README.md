# Stripe Provider contracts

## Explicit deployment selection

The owning module contributes the offline Card implementation and its
operation contract to `commerce.payment.providerBindings`. New authorization
requires an explicit `commerce.payment.providerSelection.CARD = "stripe-sandbox"`
on an Operational placement with the local/test deployment class. A loaded
module supplies implementation availability. The server still derives signed
Commerce authority and validates the method. Staged has no simulator selection.

## Offline Original Capture

The adapter runs offline and returns simulated funds evidence.
Payment retains the mode in its original operation intent. Legacy unbound
receipts remain ineligible for guarded Order refunds.

`captureBinding` / `captureOriginal` accept only CARD captures explicitly marked
`LOCAL_SANDBOX_DEMO`. Binding includes tenant, enterprise, owner, Order, method,
exact amount, currency, authorization reference and original capture idempotency.
The authorization reference must have the existing offline AUTHORIZE reference
shape (`sim_` plus 24 hexadecimal characters); a credential/token is rejected
instead of being retained in the receipt. Format checking is not authorization:
the owning signed checkout flow and protected retained capture remain mandatory.
The deterministic receipt is `ORIGINAL_CAPTURE_V1`, maturity
`OFFLINE_CONFORMANCE`. It is a consistency checksum, not a signature or authority.
Only the protected generated Payment owner's retained row can establish original
capture evidence. `validateCaptureRecord` checks replay and Payment requires fresh
repository readback before qualifying the capture. Missing or altered receipt,
foreign scope, amount/currency changes and mode downgrade fail closed.

The optional server/test-only `sandboxRefundOutcome` is pinned at capture, not
chosen by a refund caller. Allowed values are REFUNDED (default), REFUND_PENDING,
REFUND_FAILED and RECONCILIATION_REQUIRED. This is deterministic offline scenario
coverage, not a provider settlement switch. Tokens and credentials are not stored.

## Guarded Refund And Readback

`confirmOriginalCapture` reads the bounded protected transaction-entry owner.
`refundOriginal(request, ownerCommand)` independently re-enters Payment Core's
guarded refundContext, requiring current Order paymentAuthority, canonical
persisted approval and remaining refundable authority. It rejects caller tokens;
its financial request must match the newly derived approved intent. No alternate
ledger or caller-provided receipt is used.

`ORIGINAL_CAPTURE_REFUND_V1` binds the original capture code/reference/key,
tenant/enterprise/owner/Order, exact amount/currency/provider, canonical refund
approval/command and stable refund key. `verifyRefundResponse` checks the entire
response before persistence. `confirmRefund` reads the generated transaction
owner and checks its receipt/status before reporting success, including replay.

Pending, failed and unconfirmed outcomes stay recovery work. An unconfirmed or
thrown adapter result is conservatively retained as manual reconciliation with
no invented provider receipt; replay cannot dispatch another operation. A valid
pending receipt remains pending: this adapter does not poll a network or complete
real settlement. Changed persisted receipts fail closed. Persistence failure is
recovery work under the original identity, never permission for a fresh key.

## Native Integration And Proof Limits

Checkout gets the admitted mode through Payment Core's provider selection.
Capture uses the retained authorization mode, the persisted Order and the
trusted owner, amount and currency. Enterprise comes from the existing signed
`authData.entCode` or `authData.enterpriseCode`. Order must propagate `sandbox: true`,
`sandboxMode: LOCAL_SANDBOX_DEMO` and `maturity: OFFLINE_CONFORMANCE` from Payment
preflight/results without exposing private receipts to customer channels.

Legacy checkout compensation REFUND is refused for a bound capture. It requires
an owning guarded compensation/recovery design, not an invented Order approval
or test token. No cross-owner bridge is implemented by this provider contract.

Real CARD needs a separate credentialed provider-owned capture/account lookup,
original-reference refund and receipt/status reconciliation contract, signed
callbacks, runtime secrets and operational/security/finance qualification. A
simulated receipt cannot satisfy those gates. Split/partial refunds are outside
this bounded full-capture contract. Isolated tests do not prove native acceptance,
cross-worker atomicity or live financial execution.

Validation lives in Payment Core's paymentOriginalCaptureSandboxContract and
paymentCardOriginalCaptureContract tests, using the real adapter with isolated
generated owners and guarded authority fixtures. No runtime or network is needed.

## Original empty offline authorization

The simulated Card provider can reproduce the terminal void receipt for its own retained zero-value authorization on a Local or Test operational receiver. The receipt binds the original authorization, native reference, tenant, Enterprise, customer, Cart, Order, currency and original void key. Payment persists the deterministic result through its generated owner. The code sends no network request, takes no provider token and creates no capture or refund.
