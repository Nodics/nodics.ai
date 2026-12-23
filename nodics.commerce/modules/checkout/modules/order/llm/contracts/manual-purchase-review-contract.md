# Purchase Review and Guarded Refunds

Order owns customer review cases, refund intent and outcome. Profile owns employee
membership, permissions and scope. Payment owns the original capture and refund;
Digital Core and Promotion own coupon revocation. Configured domain ports own
non-Commerce reversals. Clients never supply payment amounts, wallet references,
original ledger entries, asset owners or a provider implementation.

Customer cancellation, return, refund and dispute requests are stored as DISPUTE records
in the existing `orderLifecycleRequest` store. Requests require confirmation,
a bounded reason and stable idempotency. Manual resolution remains available and
does not execute financial changes. Operators require `commerce.dispute.review`
and current Profile scope; generic lifecycle actions cannot bypass these checks.

Order history summaries and the own-disputes read project `reviewEligibility`
(`eligible`, `resolutions`, `reasonCode`). This is review intent only, never
financial authority. Store admission and bounded owner-scoped Digital reads run
server-side. Owner-bound Digital finality is projected before manual-review Store
admission, so an unadmitted `purchase-` identity still reports its final-sale
reason. Admission remains mandatory before granting any review intent and on
the existing customer case operations; only the owner decision admits first use.
Digital's retained v2 `DIGITAL_COUPON_PURCHASE_FINAL` decision exposes
no customer review action, regardless of browser status strings. Other coupon
financial review types require the current Digital revocation decision to be
refundable; redeemed legacy coupons retain dispute-only review. Ownership
deliveries require their separate domain contract and are not granted coupon
review authority. Missing/failed owner evidence disables review, not history.
New cases recheck eligibility; immutable original-command replay and existing
case reads remain available without changing history or executing any reversal.
Clients require affirmative eligibility for entry and fresh case-read eligibility
for each offered resolution. They must not infer permission from REDEEMED,
COMPLETED, purchase terms or a generic lifecycle preview.

On the operational receiver that owns Order, an authorized moderator can preview
a full refund within the adopted Order or first-use policy scope. An explicit
`order.refunds.enabled: false` denies the operation. When the owner confirms the
absence of an individual decision, the reviewed Store policy can admit first use.
The application-specific path requires the exact approved Store and application, the
original shopper Cart Store, and Checkout's immutable application and channel
on the Order. The original SalesChannel record identity, when present, is also pinned. An Order code or today's channel default supplies
no original placement evidence. The application path grants digital review only. An adopted decision supplies the retained owner
port. Legacy Store selection reads the matching `ownerByStore` entry.

## Retained review admission

Use the existing Commerce Management exposure and signed human review scope to
adopt an individual retained Order on its owning runtime. The owner command is
`POST /orders/:code/review-admission/:kind` with `DISPUTE` or `REFUND`, the exact
current Order `expectedRevision`, `confirmed: true`, a bounded review `reason`,
and the original `Idempotency-Key` header. Require `commerce.dispute.review`,
verified admin membership or Platform full access, protected request capture,
and a fresh exact Profile scope. Refund admission also requires the existing
`commerce.refund.execute` permission. As with the other Order review paths,
separate the operator from the retained buyer. The owner reloads the Order and
its exact Cart Store and rechecks current admission before inserting the private
record. An existing prefix-only approval binds its individual historical Order.
New application approvals pin the original application, channel and available SalesChannel record identity. A Store
approval also pins the original retained Store and physical owner selection.
The record grants eligibility only. Existing customer ownership, Digital sale
finality, refund review, original capture, Fulfillment and financial checks
remain authoritative.

`GET /orders/:code/review-admission/:kind` applies the same exact human scope
and protected request capture. Its receipt reports `READY` with the current
Order revision for an eligible unadopted operation, or `APPROVED` or `REVOKED`
with the retained review revision. The route reads one candidate and makes no
changes. Foreign, ineligible or unverifiable candidates refuse.

The same deployment, Order, operation and original command retry returns the
same approved receipt. `POST /orders/:code/review-admission/:kind/revoke` takes
the retained approval revision with the same command shape. Revocation is
permanent for that operation. Mismatched, ambiguous or revoked records refuse
without falling back to a legacy selector. An acknowledged absent record uses
the existing first-use Store or application decision. An unavailable owner or malformed decision refuses. Private
owner guards bind generated reads, inserts and acknowledged revision writes.
The generated schema has no public mutation surfaces.

For a direct Store decision, use the signed administrator's dispute review
permission and require refund execution for refunds. A dedicated administrator
also needs Enterprise assignment access and the selected Store must belong to
that active Enterprise on inspection, proposal and withdrawal. Verify the
original choice and Store again at confirmation. The optional Platform Init
role supplies only the two Order permissions. It assigns no employee.

First-use eligibility can be adopted through an EXPLICIT
`ORDER_REVIEW_ADMISSION_POLICY` Sample on the exact Order receiver and tenant.
A signed Platform operator or a password-authenticated administrator in the
selected dedicated tenant needs import and dispute-review permission, with
refund execution permission for a refund policy. The dedicated administrator
must prove current Store ownership and the applicable Order rights. The
first adoption compares any existing Store selection and refund owner choice against
the owner policy. Historical prefix lists can be verified for replay only. The policy can narrow each Store to
the existing active module that supplies its capability. A disabled
operation remains disabled. With no operation flag, the existing governed record
selects eligible operations. An absent or rejected record denies new use. Staged
supports dispute policy only.

A human operator may validate and adopt a signed module-selector handoff through
`POST /review-policy/selector-transition/validate` and
`POST /review-policy/selector-transition/adopt` on the Operational Order owner.
The command includes an explicit confirmation, the one release code, named
former and new modules, and exact version and SHA-256 pins for both releases.
Order requires its original tenant, receiver and human checks. nImport
revalidates the same bearer, private capture and Sample route admission before
checking the release bytes and running the installer. The active successor
declares its former name in `nodics.orderReviewSelectorPredecessor`.
Order compares the installed receipt and all original operations, Store codes,
prefixes and physical owner ports, then conditionally updates the private
policy. The previous release, decisions and reviewer are retained with the
current policy. A preflight that observes an original CURRENT installation
can preserve its execution ID and revision with the policy, provided the
claimed nImport revision advances exactly once. A FAILED receipt already
identifies a later attempt and cannot establish the original execution ID.
Existing case approvals and revocations retain precedence.
If the policy write commits before nImport records completion, the same signed
command can finish a matching FAILED attempt without another policy write.
A still-RUNNING claim requires nImport reconciliation. Preflight reports a
committed handoff only after the exact new receipt and policy both read CURRENT.

For a Store/application successor, use the same signed validate and adopt routes
on the physical Operational or Staged Order receiver. The version-3 Sample's
manifest declares its destination role. At import, deployment metadata must
resolve one logical server running Order in that role, matching the current
runtime. A reviewed tenant or tenant set is still required. The persisted
decision and the import receipts retain the exact physical receiver. A successor
Sample declares its one previous release family. Its existing installation receipt
requires the signed handoff, including after a restart with a missing private policy.

The handoff signs `previousReleaseCode` and `releaseCode` for distinct families
in the same module, both `{version, checksum}` pins in `previous` and
`successor`, the single `replacePrefix`, its exact
`applicationStore: {storeCode, applicationCode}`, and `confirmed: true`.
All prior operations, other Store selectors, active-module conditions and refund
owner ports must match. The old family's CURRENT receipt and original execution
remain available. nImport creates an independent receipt for the successor.
If the owner decision commits before nImport acknowledges completion, retry
the same signed adoption through the original receiver and tenant. A conflicting
claim or a missing, changed or revoked decision stays held. First-use eligibility
never derives from order numbering.

An original reviewer may also read back their previously completed refund command
when new reviews are outside the current application policy. Order rechecks the
signed Enterprise, tenant, buyer, case, original command and reason, captured
amount and currency, all four completed checkpoints, the matching refunded
Order and any revocation. This readback never selects a new refund or physical
operation. Payment retains its existing independent execution authority.

Each unadopted case reads that policy and the original scoped Order and Cart
before review. An individual approved or revoked decision takes precedence.
A missing operation in an adopted policy refuses. Exact unchanged Sample
replays keep their receipt. Policy installation never rewrites an Order or
confirms a refund or physical action.

No original Order, Cart, case, approval, Inventory, payment or recovery receipt
is rewritten. Retire the old selectors only after exact installed coverage and
readback for each admitted operation and each owning publication context.
Retained individual decisions and the external `defaultOwnerPort` remain independent.
The framework defines no external owner selection and defaults `ownerPorts` to
an empty map. Accelerator endpoints are not standard Commerce dependencies.
Retained plans for an unavailable owner remain historical evidence and fail
closed on execution; they must not be rewritten or retried through a substitute.
Explicit later-layer port overrides still require the existing scoped approval
and phase checks. `test/orderRefundOwnerRetirement.test.js` covers default
selection, retired-owner refusal before transport and intentional extension.
Payment reads the single successful
capture from the existing `paymentTransactionEntry` store. The first supported
automatic provider is Loyalty reward points; other provider and split-capture
cases require manual resolution. The captured total must exactly match the order.
No partial refunds are inferred.

Digital Core permits unused, unclaimed coupon entitlements only and locks them
before Promotion revocation. Mixed or incomplete digital orders fail closed.
A configured external domain port must supply preview, prepare, settle and
complete operations. Generic Commerce contains no Waste asset or carbon rules.
The local `fulfillmentCore` provider implements reviewed full physical cancellation
before dispatch or returned-goods reversal after owner-issued shipment. It requires
explicit `CANCELLATION`/`RETURN`, original holds, current Profile review and physical
scope, persisted full-refund approval and the actual consignment lock. Receipts and
inspections are retained manual warehouse attestations; full received quantity and
every accepted inspection must precede Inventory settlement and Payment. See the
[physical bridge](../../../../../fulfillment/modules/fulfillmentCore/llm/contracts/physical-order-reversal.md).

Execution requires `commerce.refund.execute`, fresh reviewed eligibility, a reason,
confirmation and a stable command. A canonical per-order REFUND record prevents a
second customer case from issuing another full refund. The existing
`DefaultOrderLifecycleService` processor calls owner ports. Each successful phase
is checkpointed in the existing request evidence. Payment completes before final
ownership/revocation projection. Failures remain RECONCILIATION_REQUIRED with
original approval and completed phases intact. Retry reuses the original command
and receipt/ledger identities; it does not create another refund.

The staff-only recovery preview supplies the bounded `approvalCommandKey` and
immutable `approvalReason` for the original case. These are replay references,
not permission or provider credentials. Another case receives ineligible progress
without the approved reference. Missing or malformed stored references remain
reconciliation work. Clients must not manufacture a new key after a reload or an
uncertain response; explicitly inspect the current preview and reuse its original
command. All signed scope, execution permission and retained approval checks still
run on every attempt. Axis presents `RETURN` as well as `CANCELLATION` and `REFUND`
cases; return logistics remain independently owned by Fulfillment.

The customer case becomes REFUNDED only after every owner completes. Otherwise
it shows REFUND_RECONCILIATION and linked recovery evidence. Original history is
retained. Raw provider credentials are never placed in customer responses.

Completed original-command replay rechecks current staff scope, execution permission
and persisted refund authority. The linked DISPUTE projection is a no-op when its
status and refund result already match; it does not advance revision, rewrite audit
or financial evidence, or dispatch owner effects again. An omitted optional result
reason and an undefined reason are equivalent. Stale case progress is repaired only
on the original tenant/enterprise/buyer/order/case/type and current revision, with
an affirmative generated read, exact count, acknowledged single-row CAS and uncached
persisted readback. Missing, foreign, ambiguous, truncated or unconfirmed evidence
requires reread/reconciliation, never inferred projection success. Other case
evidence remains intact. Notification attempts remain independently governed.

Completed replay failures expose fixed registered Order gate codes only:
`ERR_ORDER_REFUND_REPLAY_AUTHORITY`, `ERR_ORDER_REFUND_REPLAY_STATE`, and
`ERR_ORDER_REFUND_PROJECTION_BINDING`, `_READ`, `_WRITE`, `_READBACK` (the latter
three share the `ERR_ORDER_REFUND_PROJECTION` prefix). These are conflict responses
on the existing secured operation, not an additional diagnostic endpoint or an
authorization bypass. Provider exceptions are replaced without retaining raw
causes, records, identifiers, tokens or financial details. A gate failure does not
authorize a replacement command or re-execution of completed owner phases.

Validation: `test/orderDisputeContract.test.js`,
`test/orderRefundRecoveryContract.test.js`, Payment original-capture tests,
Digital Core revocation tests and connected refund/replay qualification.

<a id="local-missing-policy-adjudication"></a>

## Selected Missing-Policy Adjudication

Missing retained refund policy still returns
`PURCHASE_REFUND_POLICY_REQUIRES_REVIEW`. A separate explicit
`POST /disputes/:code/refund-exception` operation records an exceptional review;
it records an immutable adjudication on the original case. The active
Operational Order owner requires its normal refund capability and one current
approved record for the exact canonical environment, tenant, Enterprise and case.

An independent scoped human with `commerce.dispute.review` and
`commerce.refund.exception.approve` uses
`POST /disputes/:code/refund-exception-approval` with an `Idempotency-Key` and
`{confirmed, reason, expectedCaseRevision, selection}`. Selection contains the
exact `environmentName`, `tenant`, `enterpriseCode`, `ownerId`, `orderCode`,
`caseCode`, `amount`, `currency`, `entitlementCode` and `couponCode`. The owner
compares the reviewed selection to authoritative scoped reads, normalizes the
amount and freezes both purchase policy and original capture hashes. The first
adjudication requires the approved case revision and a different human.

The same independent approval permission admits permanent revocation through
`POST /disputes/:code/refund-exception-approval/revoke` with an
`Idempotency-Key` and `{confirmed, reason, expectedRevision}`. Neither operation
executes financial or Digital effects. An absent, revoked, ambiguous or
unconfirmed approval blocks adjudication and subsequent refund phases. Generic
schema access, Sample records and the former properties confer no approval.

Install the unassigned `order:refundExceptionApprovalPermission` definition by
explicit Profile-owner release selection and grant only the reviewed scope.
Operators can transfer a previously reviewed selection through the protected
approval command after comparing the current case and immutable owner data.
An existing adjudication retains its original evidence and audit kind
`LOCAL_UNUSED_COUPON_MISSING_REFUND_POLICY`. The approved environment name
remains exact regardless of environment classification.

| Gate | Required Evidence | Refusal / Recovery |
| --- | --- | --- |
| Independent approval | Different human, exact current approved pins, fresh Profile approval scope at approval or revocation | No case authority from absent, revoked or unreadable approval |
| Reviewer | Genuine human, ordinary review plus `commerce.refund.exception.adjudicate`, fresh Profile ALLOW without applicable DENY | No adjudication or financial dispatch |
| Original case | Exact submitted REFUND review, expected revision and stable command; no existing financial refund | Reload/reconcile the original case, never replace its identity |
| Purchase | Complete acknowledged single-unit Order and Digital reads; original capture fully matches amount/currency and Loyalty provider | Split, mixed, missing, foreign or unconfirmed evidence refuses |
| Policy | Original retained purchase policy exists and its refundPolicy is absent | Explicit policy, expired, claimed or redeemed purchases are not exceptions |
| Issuer | Promotion validates immutable issuer/vendor references, purchase timestamp and validity | Marketplace scope never replaces merchant ownership |
| Audit | Immutable original scope, normalized capture/policy hashes, reviewer, reason, time and command; acknowledged single-row CAS and uncached readback | Lost or uncertain writes require original-command read/replay |
| Execution | Normal financial approval plus fresh exceptional validation at each private Digital phase and Payment/replay | Retain existing reconciliation checkpoints; no new credit or owner bypass |

The request accepts only confirmation, expected case revision, a bounded reason
and stable idempotency. Same-command adjudication replay is a no-op; changed
reason, scope, evidence or competing revision cannot overwrite it. Successful
adjudication leaves the case `SUBMITTED`, entitlement unused and wallet unchanged.
The normal refund preview/execute operations then retain the exception reference
in the canonical financial approval and execute their usual PREPARE, SETTLE,
PAYMENT and COMPLETE phases.

```mermaid
flowchart LR
  Review[Exact explicitly selected review] --> Scope[Fresh Profile scope]
  Scope --> Owners[Original Order Payment Digital Promotion evidence]
  Owners --> Audit[Case CAS and readback]
  Audit --> Preview[Normal refund preview]
  Preview --> Approval[Normal financial approval]
  Approval --> Phases[Private owner phases]
  Phases --> Replay[Fresh completion and unchanged replay]
```

Digital accepts the exception only from the exact private phase object admitted
by Order. Copies and flags do not carry authority. This permits only the missing
refund-policy gate to be reviewed: complete units, original capture, unused
status, current scope, owner locks and normal refund checkpoints remain mandatory.
Already-redeemed benefit reversal stays unsupported. Native Local conformance
is not production refund-policy, real-money or merchant-delivery qualification.

Validation: `test/orderRefundExceptionContract.test.js` uses real Order, Digital,
Promotion purchased-rights and Payment original-capture services with isolated
generated-owner fixtures. It covers successful adjudication and normal refund,
decimal normalization, drift, failed/truncated reads, DENY, explicit policy,
used units, write/readback, concurrent review and private-context rejection.
Native installation, original financial movement and replay require separate
deployment evidence.

## Reverse Execution Safety

### Ordinary Employee Access

Order owns its View, Edit and Full control data definitions. View reads the
enterprise's immutable Orders and lifecycle requests. Edit additionally handles
permitted lifecycle actions. Full control additionally admits manual dispute
review; it does not include `commerce.refund.execute`, exception adjudication,
deletion of Orders, automatic approval or any provider/stock authority.

Axis discovers these projections through `/business/orders/schemas`, as advertised
by the Order navigation contribution. Fixed Order and lifecycle capability/search
routes reuse nDatabase's effective schema metadata and bounded safe-query parser.
They do not require or grant `system.schema.view/manage`, and do not expose
private evidence, correlation identifiers or tenant-neutral records. Each read
requires signed human employee tenant/enterprise and the owner permission before
obtaining canonical persistence authority. Provider rows must independently match
that scope; failed, ambiguous, oversized or unconfirmed results cannot become
successful business responses. Original employee identity remains unchanged.

Lifecycle operator reads and writes use the same admission boundary. The observed
tenant, enterprise, owner, Order and revision bind the write and persisted
readback. A caller cannot broaden that selection with body/query scope or an
undefined request code. The authority is checked again after awaited reads and
before writes. Existing maker-checker and reverse preflight rules below remain
mandatory regardless of access level.

Partners may extend effective schema metadata through the normal module hierarchy;
the immutable owner projections deliberately expose only their reviewed fields.
Additional financial/identity fields need an Order contract change, not an Axis
column override. Owner discovery never enables policy or imports optional demos.
Regression coverage: `orderBusinessWorkbenchContract.test.js` plus lifecycle
business-admission, reverse-safety and dispute tests. Isolated generated ports do
not certify installed employee assignment or live financial/provider execution.

Generic `CANCELLATION`, `RETURN` and `REFUND` requests are submission/review
intent, not financial or physical reversal authority. Generic approval,
reconciliation and retry fail preflight before digital revocation, payment or
Fulfillment calls. Return receipt, inspection and disposition fail the same gate.
An Inventory reservation release authenticated as the original checkout customer
does not authorize an operator cancellation. Order must not manufacture that
customer identity or call the customer-only route as an operator.

Without prior effects, the request stays `SUBMITTED` with
`evidence.execution.status=BLOCKED`, the exact `missingGate` and a manual-review
next action. Prior downstream evidence or previously progressed status remains
`RECONCILIATION_REQUIRED`, including reject/retry attempts, with original evidence
intact. An identical blocked replay does not advance revision. Submission replay
binds enterprise, owner, order, type, reason, quantities and selected evidence;
legacy submissions without a pinned intent require manual review.

The scoped refund path reuses signed Profile staff scope and
`commerce.refund.execute`. Payment re-reads Order's persisted approval and original
Order totals; caller amounts/currency cannot become authority, and provider/token,
wallet, ledger and financial-key overrides are rejected. The approval pins the
full original capture privately. The browser preview omits its wallet and ledger
references. The financial key is stable across APPROVE/RECONCILE and distinct
customer cases cannot issue another full refund.

Before domain prepare/settle, Payment preflight verifies the original capture,
provider availability and remaining refundable authority in both Payment journals.
Execution additionally requires the persisted Order lock and explicit successful
PREPARE/SETTLE checkpoints. Failed/unknown phase responses, failed owner reads,
unconfirmed persistence and changed capture/intent fail closed. Provider failed,
delayed, unknown or receipt-less outcomes never complete the Order and replay does
not dispatch another refund. Recovery evidence links the Payment transaction and
reconciliation record when available. Every owner checkpoint and final Order
status requires readback before reporting completion.

Remaining deployment qualification includes the installed physical owner models,
normal-API native cancellation/return and actual warehouse attestations. Generic
actions still lack execution authority. Partial/split-capture refunds and live
provider-confirmed recovery still need their own qualified contracts. Existing refund/compensation records consume
remaining authority conservatively, including ambiguous failures. Recovery never
invents provider success, enables policy or bypasses protected reads. Release
readiness requires every declared gate to be explicitly `true`; absent evidence
is not readiness.

Focused isolated coverage: `test/orderReverseSafetyContract.test.js`,
`test/orderRefundRecoveryContract.test.js`,
`test/orderLifecycleOperationalReadinessContract.test.js` and PaymentCore's
`test/paymentRefundSafetyContract.test.js`. These are not live acceptance.


## Typed participant lifecycle preview and bundle finality

`POST /orders/:orderCode/lifecycle/preview` and `POST /orders/:orderCode/lifecycle`
admit existing Customer and Enterprise employee access groups with
`commerce.lifecycle.own.create`. Own lifecycle GET retains its existing route access and `commerce.order.own.read`.
The Cart participant resolver verifies current Profile identity/scope without
rewriting the signed actor; Order verifies typed owner continuity and selects the
retained merchant partition. Same-text Customer and Enterprise identities are not
interchangeable. No new group, role or deployment default is required.

For retained DIGITAL_OWNERSHIP entitlements, Order invokes
`DefaultDigitalCommerceOwnershipService.refund(request, items, "preview")`.
For financial reverse intents (not APPEAL review), completed bundle policy returns `eligible:false`,
`reasonCode:COMPLETED_BUNDLE_FINAL_SALE`; no executable automation or refund preview
is returned. Create rechecks the same canonical policy and refuses with
`ERR_ORDER_LIFECYCLE_INELIGIBLE` (409) before any lifecycle save or financial effect.
Missing expected Digital evidence is an evidence failure, not proof of finality.
Body-carried finality/owner values and a route authorization 403 are not final-sale
proof. Existing manual-dispute and operator execution gates remain independent.

Safe live validation after coordinated adoption is the owned preview POST with
`{"requestType":"REFUND"}` or `{"requestType":"RETURN"}` under the original buyer.
This source change performs no live preview/create/refund. Focused regression
`test/orderParticipantFinalSale.test.js` exercises actual route security,
controller/facade, participant resolver, Order readers and Digital policy against
read-only Profile/generated-persistence fixtures, including wrong owner/scope and
no-write creation refusal. It does not establish live acceptance.

### Coupon finality in participant lifecycle

The same qualified Order preview/create path evaluates retained COUPON_CODE
entitlements with DefaultDigitalCommerceEntitlementService.revocationPolicy.
DIGITAL_COUPON_PURCHASE_FINAL produces eligible:false and the same fixed reason
for cancellation, return, refund, exchange and replacement. The preview has empty
refundMethods/returnMethods/automationPlan and null refundPreview; it cannot
advertise generic USD refund amounts for a final coupon. Create rejects with
ERR_ORDER_LIFECYCLE_INELIGIBLE before lifecycle persistence or financial effects.
Unused, redeemed and expired states do not weaken original version-2 finality.
Missing or malformed canonical policy fails closed. Bundle checks still run first;
APPEAL remains review intent. Existing typed Customer/Enterprise authority and
merchant scope are unchanged. No new configuration, Profile rule or runtime action.

orderParticipantFinalSale regressions use the actual HTTP controller/facade,
Profile participant resolver and Digital revocationPolicy for CERTIFICATES/BOTH,
preview/create, unchanged bundle refusals and no-write enforcement.
