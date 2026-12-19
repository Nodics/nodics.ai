# Enterprise Participant Transactions

Use the current version of `digitalCore:participantTransactionAccess` in the [owner manifest](../../data/manifest.json).
This explicit Platform Init release from `init-v001` contributes `COMMERCE_OWN_DIGITAL_PARTICIPANT` and
`commerceOwnDigitalParticipantUserGroup` through Profile's insert-preserve `ensureReferenceAll`.
The exact permissions are `commerce.digital.own.reveal`, `commerce.digital.bundle.manage`.
No parent group, customer identity, scope, wallet or funding is supplied.

Follow [Profile's installation and assignment checks](../../../../../../../nodics.platform/modules/profile/llm/contracts/identity-access-lifecycle.md#participant-definition-and-assignment).
This contribution grants no access by itself.

## Permission prerequisites

The `participantTransactionAccess` Init release pins `permissionCatalogue` and
`bundleParticipantPermissions` before its group and role definitions. Fresh
installation therefore installs the exact vocabulary required by both reveal
and bundle management before Profile validates their references. Selecting these
definitions creates no staff assignment or runtime activation.
