# Enterprise Participant Transactions

Use the current version of `order:participantTransactionAccess` in the [owner manifest](../../data/manifest.json).
This explicit Platform Init release from `init-v001` contributes `COMMERCE_OWN_LIFECYCLE_PARTICIPANT` and
`commerceOwnLifecycleParticipantUserGroup` through Profile's insert-preserve `ensureReferenceAll`.
The exact permissions are `commerce.lifecycle.own.create`.
No parent group, customer identity, scope, wallet or funding is supplied.

Follow [Profile's installation and assignment checks](../../../../../../../nodics.platform/modules/profile/llm/contracts/identity-access-lifecycle.md#participant-definition-and-assignment).
This contribution grants no access by itself.
