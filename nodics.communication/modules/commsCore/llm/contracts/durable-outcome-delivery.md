# Durable outcome delivery

## Source Eligibility

Source-dependent notifications use this same durable Communication intent. The
framework definition `communication.dispatchEligibilityOwners` defaults to `{}`;
an implementing domain module contributes a fixed source-module/source-type to
service-name mapping in its framework properties. No payload selects a handler.
A matching mapping automatically freezes `requiresSourceEligibility: true` in
new intent identity. A trusted command can also require the check explicitly;
missing qualified code then refuses. Removing a mapping never downgrades an
already checked intent. Ordinary unrelated intent hashes remain unchanged.

The fixed owner implements `isDispatchEligible(input)`. Input contains only
`tenant`, runtime `authData`, `intentCode`, `sourceModule`, `sourceType`,
`sourceCode`, `recipientId`, `recipientAddressReference`, `purpose`, `channel`,
`idempotencyKey` and `expiresAt`, not rendered content, template variables or
contact addresses. Return `{eligible, tenant, sourceCode, recipientId,
recipientAddressReference}` exactly bound to the requested source and recipient.
The domain rereads its canonical source and current rights. It cannot rewrite
the frozen recipient, content, expiry or template during retry.

nService calls the local service for locally owned authority. Remote eligibility
uses verified HTTPS, the runtime’s own internal credential, one attempt and no
redirects. If the registered receiver offers only HTTP, eligibility stays
unconfirmed. Owner descriptors select the logical capability and publication.

Checks run before lease claim and again immediately before provider execution.
Explicit ineligibility suppresses the intent without a send. Unconfirmed evidence
before claim leaves the original intent unchanged; after claim it records
`RETRY_PENDING` with `SOURCE_ELIGIBILITY_UNCONFIRMED`, proving no provider call.
Actual transport ambiguity retains the existing UNCERTAIN/reconciliation rules.
No scheduler is installed and no delivery outcome reverses domain value movement.

The existing private service API is `POST /internal/communications` on commsApi;
retry is `POST /internal/communications/:intentCode/retry`. Source inspection
uses `POST /internal/communications/:intentCode/inspect` with an empty object.
The API independently requires service principal, matching tenant, exact source
and commsApi module scopes, `communication.request` and private capture protection.
Requests carry `sourceModule`, `sourceType`, `sourceCode`, `templateCode`,
`recipientId`, `recipientAddressReference`, `purpose`, `channel`, `locale`,
`idempotencyKey`, `variables`, and optional `expiresAt`/`correlationId`/the check
bit. One tenant-scoped key retains immutable content; altered payloads conflict.

Recipient references must come from Profile's source-proven recipient owner.
The existing Commerce recipient route only proves PURCHASED/REFUNDED customer
orders; it is not an enterprise, Wallet transfer or expiry-recipient contract.
Profile now implements typed CUSTOMER/ENTERPRISE source-proof wrappers for
transfers, coupon expiry, auctions and whole gifts. All use its shared current
identity, persisted permission, allow/DENY and explicit opt-in selector. Customer
owners retain their own inbox; explicitly selected authorized Enterprise Employees
use `profile-employee:<code>` in the existing inbox, not fake Customer identities.
Keep actors separate from owners and never retain contacts in Wallet. Exact routes
and the delivery/recovery matrix are in the owner-maintained
[CMS article](../../data/docs-v001/records/documentation/communicationDurableOutcomesDocumentationComponentData.js).
Transfer sender/recipient use distinct deterministic keys on the original
committed transfer, not a second delivery outbox. Source pointer recovery and
delivery retries remain separate from value movement.

The runtime unit suite covers source suppression, missing owners, a revocation
between claim and send, foreign recipient proofs and pre-send source failure.
Cross-owner unit suites now compose actual Profile wrappers and domain sources
with Communication intents/inbox, including current permission withdrawal and
gift stale-pending suppression. Isolated storage/credential ports do not qualify
installed runtime identity, schedules, provider activation or live delivery.

## Non-HTTP Private Delivery Entry

Telegram acknowledgements that decode to null, primitives or arrays return
`UNCERTAIN` with `TELEGRAM_UNCERTAIN`, just like an unconfirmed transport response.
They never prove a no-send, authorize an automatic retry or supply a delivery
reference. Later-layer provider overrides must preserve this ambiguity boundary.

A thrown Profile destination invocation is caught strictly before Telegram
transport and returns `RETRY_PENDING` / `DESTINATION_RESOLUTION_FAILED`, without
private error text. This does not retry automatically or reinterpret earlier
`DELIVERY_INTERRUPTED` evidence. All post-transport ambiguity remains uncertain.

`deliver(request, code)` builds a detached runtime-owned tenant context and enters
the existing Logger `runSensitiveOperation` before reading private stored intents,
rendered content, resolving contacts or calling adapters. Only a bounded existing
enterprise routing code is retained; browser body, credentials and arbitrary
claims are not copied. `deliverPrivate` asserts exact admitted identity before
its first read. The operation includes storage diagnostics, provider execution
and outcome persistence, preserving original immutable content, claims, attempt
ceilings and uncertain-send reconciliation. Failures leaving this boundary use
the fixed `COMMUNICATION_PRIVATE_DELIVERY_UNCONFIRMED` error without private causes.

This is required even for queued workers without HTTP context. It does not
upgrade an incoming HTTP request, qualify external APM/SDK capture or enable a
provider. The existing request-privacy qualification remains false by default;
unqualified workers fail before intent reads/claims/sends. Sender credentials,
source grants, templates and provider enablement remain separately governed.
The [private worker fixtures](../../test/communicationPrivateWorkerDelivery.test.js)
and runtime fixtures pass in isolation. Real SDK/APM suppression and
provider acceptance require the joint deployment session; direct legacy sandbox
injection is not claimed to be a qualified production delivery path.

`DefaultCommunicationRuntimeService` binds existing Communication schemas and Core primitives to generated repositories and configured provider adapters. Internal requests require service authentication and `communication.request`; trusted source-module policy and active versioned templates are mandatory. Stable idempotency identity is hashed; replay with a different payload is rejected. Inbox rows use canonical Profile Customer codes or the existing `profile-employee:<code>` namespace for genuinely selected Employees. Self-reads resolve the original authenticated identity before querying; Enterprise ownership never manufactures a Customer identity.

Intent and delivery attempt records are the delivery authority. Revisioned leases serialize sends. Web IN_APP delivery uses an idempotent inbox key. Telegram resolves a currently eligible Profile link immediately before sending, validates the configured logical bot credential reference through runtime configuration and sends literal text. The provider checks the tenant, claim and expiry before Profile lookup and again after credential and selection resolution. A changed or unavailable selection returns a no-send retry outcome. Telegram transport uses the fixed sendMessage endpoint and refuses redirects. A positive numeric Telegram message identifier supplies acceptance evidence. Successful delivery evidence stores provider reference, never secret credentials. Suppression is evaluated before sending.

Known rejected/transient failures enter bounded RETRY_PENDING with a due time and attempt ceiling. Retry is an explicit authorized operation; this binding does not install a scheduler. A timeout or expired external send lease enters UNCERTAIN and is never blindly resent. An authorized exact-revision reconciliation records evidence/reason and one of MARK_DELIVERED, AUTHORIZE_RESEND or CANCEL. Resend authorization does not itself send and cannot bypass the attempt ceiling. Manual MARK_DELIVERED is operator evidence, not a verified Telegram callback.

Domain decisions and settlement remain independent of notification failure. eWaste stores only the intent/status reference and derives source channel, recipient and public reviewer comment from the persisted submission. No customer overlay owns a second ledger or inbox.

## Reconciliation Acknowledgement Recovery

Queue the original intent once. Support can display the attempt without
sending. If transport may have accepted it, reconcile that attempt through
the existing owner path. A lost acknowledgement alone cannot justify a send.

After a resolution commits, a lost acknowledgement or failed domain-pointer save
must not strand the original command. `resolveUncertain` recognizes the saved
reconciliation entry for the exact original intent revision, action, trimmed
reason and operator module/schema/code. An exact replay returns the current safe
owner projection without another write, authorization or transport. Altered
commands conflict, and the API still qualifies signed module/tenant/permission
and exact stored source on every invocation. Later states, including a subsequent
UNCERTAIN attempt, are returned honestly; replay never restores RETRY_PENDING or
authorizes a second resend. A genuinely new decision requires its new exact
revision and all ordinary admission and attempt limits.

Domain owners may repair their stale pointer from that acknowledgement using
their own current scope, source identity and CAS checks. They may not regress a
newer projection or infer delivery from resolution success. Runtime tests and
eWaste's real controller/facade composition tests cover all three decisions,
lost owner/gateway acknowledgement, source-write failure, conflicting actor/
reason/action, later uncertainty and zero provider effects. These are isolated
source tests, not live reconciliation. Provider customizations retain the same
durable owner protocol; no new configuration or permissions are required.

Validation: `test/communicationRuntime.test.js` exercises replay, conflicting payloads, concurrency, retry timing, suppression, uncertain sends and explicit reconciliation. Actual Telegram client acceptance is a deployment test.


## Module-routed eligibility owners

A domain may contribute an inert `{moduleName, serviceName, targetAuthority,
apiName}` entry in `dispatchEligibilityOwners`. The targetAuthority requires
`publication: OPERATIONAL` and may pin a reviewed server/environment. The local
operation is fixed to `isDispatchEligible`; the remote API remains domain-owned.
DMS chooses the actual local owner or remote functional owner through its ordinary
module connection. No domain host alias, physical role profile or publication
switch selects the implementation. A loaded remote-only service cannot run locally,
and local failure never falls back remotely. Local invocation retains the original
cloned actor and frozen metadata. Remote checks use internal service authentication,
exact frozen metadata only, one attempt, no redirects and a bounded reply. The
shared `communication.sourceEligibilityTransport` owns secure defaults, timeout
bounds and `maxResponseBytes`. Its `validation.responseBytes` range validates the
effective byte limit before transport; missing/invalid policy refuses without an
inline default. Later layers may override owner-defined values while preserving
internal authentication, single attempt, redirect refusal and exact proof binding. Domain endpoints independently admit the selected caller and reread source
and recipient proof; an unavailable or foreign reply refuses/suppresses through
existing intent handling. Templates, contacts, original tokens and rendered content
never enter the remote request body. Optional inactive owner namespace contributions
may supply this metadata without activating domain schemas/services on the delivery
runtime. Existing service-name entries for other local-only owners remain unchanged.
The DigitalCore coupon-expiry descriptor uses moduleName digitalCore, serviceName
DefaultDigitalCouponReminderDeliveryService and the exact API
`/internal/coupons/reminder-dispatch-eligibility`; it enables neither reminders
nor a Communication provider.

## Suppression at delivery

Use the same recipient, purpose, channel and active window for acceptance and delivery. Recheck source eligibility, suppression, intent expiry and lease after claiming and at the adapter’s final selection check. Missing or invalid transport outcomes remain uncertain pending explicit reconciliation.

## Suppression evidence

Require complete suppression results. Treat malformed matching intervals as unsafe to send.

## Owner replay for inbox delivery

Allow only a due in-app retry on exact command replay with required live source eligibility. Recheck suppression, recipient and durable claim. Reject unconfirmed lease or delivery dates.
