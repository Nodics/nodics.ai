# Enterprise Participant Transactions

Use the current version of `loyaltyWallet:participantTransactionAccess` in the [owner manifest](../../data/manifest.json).
This explicit Platform Init release from `init-v001` contributes `LOYALTY_REWARD_TRANSFER_PARTICIPANT` and
`loyaltyRewardTransferParticipantUserGroup` through Profile's insert-preserve `ensureReferenceAll`.
The exact permissions are `loyalty.rewards.transfer`.
No parent group, customer identity, scope, wallet or funding is supplied.

Follow [Profile's installation and assignment checks](../../../../../nodics.platform/modules/profile/llm/contracts/identity-access-lifecycle.md#participant-definition-and-assignment).
This contribution grants no access by itself.

## Permission prerequisites

The `participantTransactionAccess` Init release pins `permissionCatalogue` and
`transferPermissions` before its group and role definitions. Fresh installation
therefore installs the transfer vocabulary before Profile validates references.
Definition installation does not assign staff, enable transfers or qualify funding.
