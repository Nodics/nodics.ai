# profile AI Examples

For a read-only Customer directory, customize only
`profileParticipantDirectory.customerWorkspacePresentation` and intended search
bounds in a later layer. Profile projects the existing participant API as a
generic Axis listing; missing required input sends no request. Keep name/reference
projection, OPERATIONAL source selection and original private actor checks. A
directory match never creates an account or grants recipient, wallet or staff
authority. See `test/profileCustomerDirectoryWorkspace.test.js`.

For enterprise delegation, use the [accepted semantic example](../contracts/enterprise-delegation.md#customization-and-verification).
A selected administrator subtree is not an employee grant: give each person exact
target memberships and roles, and retain independent resource scopes. Source
enforcement is pending; do not invent a working configuration DTO or enable parent
access using only hierarchy fields. Keep reusable implementation in Profile.

For an approved interrupted-audit inspection window, configure only the existing
Profile migration `recoveryInspectionEnabled`, `recoveryInspectionQualified` and
bounded `recoveryInspectionMaximumChanges`. Submit the saved auditCode and
fingerprint with confirmed:true to `/identity/migration/inspect`. Do not supply a
replacement plan or worker identity. Review positional observations; a locked
report does not authorize replay, finalization or unlocking. Keep the flags false
until the installed provider, admission and redaction contracts are accepted.

For an approved identity-inventory window, override only the necessary
`identityGovernance.migration.assessment` limits in the existing deployment layer.
Keep `enabled: false` outside that window. The secured assessment request body is
`{}`; scope comes from Profile's authoritative records, never from request fields.
See the [assessment contract](../contracts/identity-assessment.md) for bounds and
fixture examples. Changing `pageSize` does not waive counted terminal pagination;
an unavailable tenant or changed second pass must reject the whole assessment.

This folder contains examples that help AI agents and developers work correctly inside the `nodics.platform/modules/profile` module boundary.

Prefer small examples that show proper layered customization, configuration overrides, service extension, schema/router changes, tests, and documentation updates without modifying unrelated Nodics code.

When adding an enterprise business field in a project schema, retain Profile's
setup command and its principal-bound retry key. The effective Schema Utility
descriptor controls whether the field may be submitted and returned. Verify the
project field is retained, a managed tenant field is rejected, missing metadata
cannot create an enterprise, and interrupted activation retries without another
save. `test/enterpriseWorkbenchSetupContract.test.js` exercises these boundaries
with the Workbench service absent. Do not copy the descriptor builder into Profile.

For application-orchestrated sign-in, request the service-authenticated external
browser handoff with configured application/proof and the original allowed
browser origin. Return its opaque code to the browser, which completes it on
Profile's `/customer/browser/external/complete` route. Configure a 30-second
handoff lifetime in a later layer to shorten exposure; do not bypass atomic
consumption or link/account revalidation. The handoff contract test demonstrates
this override and replay rejection. Account-form adapters pass only email, name
and password to `/customer/registrations`; the form contract test demonstrates
Profile limit and identity-member customization.

For a long-lived channel journey, complete a fresh handoff once and call origin resolution with the resulting customer bearer token. A later expired launch must not prevent origin resolution for that bound session. Revoke its link and verify that both origin and refresh fail. Password sign-in followed by linking must finish another handoff before entering the journey.

For a stricter Team retry policy, override the exported
`committedRecoveryMatches` member in a later Profile layer and preserve the
default exact-operation checks before imposing an additional rejection. Both
original-administrator retry and platform recovery resolve the effective member
through `repairCommittedAssignment`. Never treat a stamp repair as permission to
skip fresh actor or assignment checks. The composition suite
`test/teamWithdrawalRecoveryComposition.test.js` proves delegated default checks
and a stricter rejecting override without a second assignment mutation.

`profileInitialization.requiredEmployeeLogins` owns initializer identity checks,
with admin/apiAdmin defaults matching Profile Init data. Runtime API-key login
metadata does not select the initializer employee. Custom identities require
matching governed Init data; partial checks never reset existing credentials.

Profile refresh sessions use the Profile-owned `auth` cache channel. Its module
configuration references nAuth's strict channel defaults through nConfig; do not
copy those defaults into a customer environment or redirect identity ownership.
The deployment must still enable the distributed provider. Later Profile channel
overrides use normal layering, preserving atomic consume and no local fallback.

Browser sessions resolve credentialed origins through nRouter's existing
`resolveCorsOrigins` service. Endpoint-derived origins and explicit origin lists
share one policy; explicit denials and endpoint disables take precedence.
Profile continues to enforce cookie security, CSRF and refresh rotation.

During a governed Local reset, the provider's private authority may reach scope
cleanup after Employee deletion. Profile must prove principal absence through an
authoritative read and await nAuth shared-stamp revocation. It must reject failed
reads or revocation, and a request field cannot forge reset authority. Existing
principals and ordinary scope mutations still require exactly one acknowledged
Employee update. This rule is independent of reset inventory ordering.

For a deployment serving both an approved HTTPS origin and local HTTP development,
keep browser-session `secure: true` and opt into `allowInsecureLoopback: true` in
the appropriate customer or employee session configuration. Only exact HTTP
localhost, IPv4 loopback and IPv6 loopback requests receive non-Secure cookies;
HTTPS retains Secure. This is resolved per request without changing shared
configuration. Exact credentialed CORS, CSRF, proof freshness and refresh rotation
remain required. Non-loopback HTTP and SameSite=None with non-Secure cookies fail.

For an ordinary native employee edit, inspect the current `authVersion`, then PATCH only the reviewed ordinary fields with that original token and one `Idempotency-Key`. Inspect the original command after uncertain acknowledgement. Do not repeat it after sign-in or substitute the latest token automatically. See `publicIdentityLifecycleContract.test.js`.

When one Enterprise leaves a shared tenant, preserve the other Enterprises,
their providers and the internal credential. Await the post-commit hook and
inspect a held change before retrying. A published identity notice grants
no remote cleanup permission.

## Enterprise contact and inventory

An existing email contact code entered alone becomes a one-element contacts
relation. A missing or inactive record cannot nominate a person. Keep the
original key on an uncertain attempt. Test with
`enterpriseDefaultAdministratorContract.test.js` and
`identityAssessmentContract.test.js`. A later layer may adjust the existing
contact and page bounds while preserving exact selection, deduplication and
refusal on partial evidence.

## Interrupted administrator nomination

If the activation is confirmed but the nomination response was lost, inspect the original Enterprise. A matching assignment can let the original operator finalize without inviting again. Missing evidence keeps the operation held.

## Preserve an existing role

Validate profile:enterpriseRoles as an authorized Platform administrator. An existing disabled role counts as kept. No employee gains a role by validation. [Catalogue tests](../../test/identityCatalogueContract.test.js) cover owner mismatches, incomplete reads and revoked authority.

## Onboarding decision identity

An affirmative receipt for another customer cannot admit this registration. Obtain the correct owner decision without forwarding form fields to the rule provider.

## Shopper signup admission

An endpoint change during the placement lookup requires a fresh decision.

## Customer self service and review

Read the account then post only firstName, lastName and expectedVersion. On uncertainty read it again.

## Shopper destinations and onboarding review

A signed customer loads their addresses then submits ADD, REPLACE or REMOVE with expectedVersion. Read the book again after a conflict. A changed published policy requires current eligibility review. Verify customerCurrentIdentity and customerEligibilityDecisionGovernanceContract.

## Check your own application

Use the existing external application inspection command with the application code and your current Enterprise. A reader with `profile.enterpriseAccess.search` receives `readOnly` and `active` alongside those codes. Treat an unavailable result as unavailable. Never infer that the credential works or offer a configuration action from this response.
