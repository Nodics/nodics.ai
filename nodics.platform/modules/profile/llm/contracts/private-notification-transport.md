# Private Notification Transport

Profile's existing Enterprise Management owner exports
`invokePrivateCommunication(invocation, policy)` for fixed POST commands to
`commsApi` at `/internal/communications` and `/internal/verification/commands`.
It creates a detached tenant-only request, enters the existing Logger
`runSensitiveOperation`, asserts exact private admission, then invokes the
existing Module Service. Neither a browser privacy flag nor an already admitted
HTTP object is reused as the outbound entry. No generic transport is altered.

Covered actual callers are enterprise invitation/account-ready notifications,
registration email verification (also reused by employee recovery), recovery
completion confirmation, application decision notifications and registration/
recovery verification commands carrying destination, secret or proof.
Contact verification/delivery and Commerce recipient resolution already use
their own detached private boundaries and remain unchanged. Authentication
services do not introduce an additional direct templated-mail transport.

The shared private Communication adapter requires verified HTTPS, refuses
redirects and makes one attempt. Its callers use the selected runtime bearer.
Registration, recovery, enterprise notifications and application review keep
their existing connection, enablement and admission policies. Profile’s coupon
recipient service uses the same verified transport for its independent Digital
proof callback. The deployment supplies endpoint and TLS trust through nService
and nRouter’s existing inputs.
Transport errors become a new fixed `ERR_PRFL_00003` without private cause or
provider response; registration/recovery delivery maps this to its existing
safe DELIVERY code. Frozen lifecycle evidence and post-commit independence are
unchanged. No failed delivery grants access or repeats a credential write.

`log.requestPrivacy.qualified` must be true with `captureMode: "disabled"`
before entry is available. Its default remains false. This is an operator
attestation, not proof that external APM, SMTP SDKs, custom transports or agents
never capture. Operators must independently disable/qualify those sinks.
Mail/identity/contact/source-grant/provider qualifications remain gated.
Approved sender credentials, recipient/business inputs and live provider
acceptance are not invented here. No delivery or runtime qualification occurred.

Owner regression suites include [private outbound transport](../../test/profilePrivateNotificationTransport.test.js),
[lifecycle intents](../../test/enterpriseNotificationContract.test.js),
[registration](../../test/enterpriseRegistrationJourney.test.js) and
[recovery](../../test/employeeRecoveryContract.test.js). They exercise the owner boundaries with controlled dependencies. Installed delivery acceptance also requires lost acknowledgements, frozen retries,
capture suppression before transport, provider failure and post-commit isolation.

## Internal verification transport

See [Internal verification transport](profile-identity-onboarding-guide.md#internal-verification-transport).
Recovery reuses the declared verification connection and limits; its admitted
server context selects recovery enablement and purpose independently of onboarding.
Recovery resolves both native provider IDs and populated credential references
through the existing credential ownership validator. Cooldown and distributed
rate refusals return a fixed retry response without provider details.

## Employee verification and recovery

Profile checks the original challenge and, where supplied, its generation on
the Communication reply. A replacement advances the revision and generation
once before another code can be sent. Verification mail and password-change
confirmation use the Communication intent for the original tenant and request
key. A refusal or a different intent leaves delivery unconfirmed. The employee
can still sign in after a confirmed password change. Never repeat the password
change to retry the message.
