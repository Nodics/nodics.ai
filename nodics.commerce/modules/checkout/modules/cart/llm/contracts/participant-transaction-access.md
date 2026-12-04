# Enterprise Participant Transactions

Use the current version of `cart:participantTransactionAccess` in the [owner manifest](../../data/manifest.json).
This explicit Platform Init release from `init-v001` contributes `COMMERCE_OWN_CART_PARTICIPANT` and
`commerceOwnCartParticipantUserGroup` through Profile's insert-preserve `ensureReferenceAll`.
The exact permissions are `commerce.cart.own`.
No parent group, customer identity, scope, wallet or funding is supplied.

Installation assigns nobody. Verify exact persisted role/group definitions before
Profile's governed assignment. Existing mismatched definitions require owner
reconciliation, never widening. Optional reference assignments use
`addReferenceGroupsAll`, preserve unrelated groups and invalidate the security
stamp. Fresh sign-in is required. Existing business, financial, simulation and
owner qualification gates still apply. Use explicit version/checksum preflight
and retain the nImport receipt; skip CURRENT releases rather than replaying them.

## Durable Cart writes and Checkout closure

One private Cart-owned coordinator serializes entry changes, explicit basket
property replacement and Checkout under the existing signed buyer, merchant,
tenant, Store and Cart. The installed Cart, CartEntry and coordinator storage
must support unversioned, unique code identities and non-upserting revision
updates. A basket edit pins its previous entry revision or missing identity,
uses insert-only first creation and advances the Cart business revision once.
The edit receipt is private. Its original idempotency key can be retried after
another edit without restoring previous values. An interrupted implicit edit
can resume its exact held intent. A new identical implicit edit after release
is a new customer action. Generic Cart and CartEntry authoring is read-only.

Checkout prepares an exact order and command against the Cart's business
revision and active entry set. Its epoch tracks coordinator ownership.
Competing commands receive HTTP 409. Exactly one positively acknowledged
transition from PREPARED to EXECUTING may dispatch effects. A prepared
command can release its own epoch when Checkout confirms no effects. After
Checkout proves terminal compensation, Cart retains a spent-command receipt
before reopening the basket. That original placement can never dispatch
again. An ambiguous outcome keeps its claim for owner recovery.

Closure first enters CLOSING, verifies every original scoped line and
revision, and rejects extra active entries. It resumes partial retirement
before marking the Cart PLACED and the coordinator CLOSED. The original
command reads the retained count on replay. For historical or auction orders,
the existing Checkout owner first verifies the original placed Order and
purchased lines and supplies their exact CartEntry codes. This path admits
closure only. Existing retired rows retain their revisions. Historical PLACED
Carts without a coordinator keep their original evidence. No lock expiry,
customer-visible claim or deployment override participates in this protocol.
