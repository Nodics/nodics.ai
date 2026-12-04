# Enterprise Participant Transactions

Use the current version of `checkoutCore:participantTransactionAccess` in the [owner manifest](../../data/manifest.json).
This explicit Platform Init release from `init-v001` contributes `COMMERCE_OWN_CHECKOUT_PARTICIPANT` and
`commerceOwnCheckoutParticipantUserGroup` through Profile's insert-preserve `ensureReferenceAll`.
The exact permissions are `commerce.checkout.place`.
No parent group, customer identity, scope, wallet or funding is supplied.

Installation assigns nobody. Verify exact persisted role/group definitions before
Profile's governed assignment. Existing mismatched definitions require owner
reconciliation, never widening. Optional reference assignments use
`addReferenceGroupsAll`, preserve unrelated groups and invalidate the security
stamp. Fresh sign-in is required. Existing business, financial, simulation and
owner qualification gates still apply. Use explicit version/checksum preflight
and retain the nImport receipt; skip CURRENT releases rather than replaying them.
