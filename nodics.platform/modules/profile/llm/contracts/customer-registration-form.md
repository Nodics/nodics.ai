# Customer account form registration

Profile owns generic registration validation, normalization and customer identity
creation. Customer adapters may forward email, full name and password; they must
not implement another credential policy, invent customer references or persist
accounts. Browser validation helps interaction but does not replace owner checks.

`POST /customer/registrations` is a service-authenticated controller route requiring
`profile.customer.register`. It maps only the form fields through
`DefaultCustomerRegistrationService.formModel` and the existing signup facade and
registration pipeline. That pipeline retains group/principal policy, uniqueness,
active enterprise/tenant placement, password hashing and generated persistence.
Customer eligibility is optional for ordinary signup: the existing layered
`profileCustomerEligibility.enabled: false` default requires no eligibility owner,
published Rules policy or decision receipt. It does not fabricate an approval.
An explicit `enabled: true` requires the selected authoritative eligibility owner
and existing private decision/audit guards; missing policy, unqualified owner,
denial and malformed decisions reject. Missing or non-Boolean enablement rejects
instead of silently disabling enforcement. Import preflight uses the same switch
after validating its exact active target, and registration rechecks placement
before persistence. Request/body flags cannot select this policy.

Employee-backed customer participation retains its independent consent,
qualification and eligibility requirements. Neither employee membership nor paid
membership is a prerequisite for ordinary customer signup or coupon ownership.
Regulated KYC is a separately selected business requirement, not a framework-wide
requirement inferred from the default eligibility service's name.
The response is only
`registered: true`; shared browser sign-in remains a separate Profile operation.
Structured `/customer/signup` and the `/customer/exist` precheck require a
service token with `profile.customer.register`. The precheck takes only the login
identifier from the submitted form. Profile retains the verified scope.

Anonymous browser consumers use `POST /customer/browser/register`, never the
service-authenticated form route or an embedded service credential. The existing
Customer browser controller enforces its exact credentialed origin policy and
no-store response. Profile separately requires a current browser signup
admission for the selected application and canonical Enterprise. The record
references already admitted nRouter endpoint aliases. The service resolves the
request's exact origin against that existing topology and refuses ambiguity,
disabled admission and inactive applications. Origins, auth enrollment and
application discovery alone grant no signup. A deliberate legacy
`profileCustomerRegistrationForm.browser.enabled: true` is honored only when
there is no matching stored decision. A disabled matching record takes precedence.

Request and identity rate bounds remain Profile defaults and always use the
distributed limiter. The server fixes placement to the configured default Tenant
and Enterprise, rejects foreign selectors and rechecks the admission revision,
placement and origin before its existing signup pipeline. Configure admission
through the native Profile administrator's `POST /identity/browser-signup/inspect`
and `POST /identity/browser-signup/configure` commands or an explicit, reviewed
application Sample. Configure uses an expected revision and needs the existing
`profile.customer.register` permission plus fresh native administrator authority.
A Sample installs only missing records and preserves an existing decision.
Account creation issues no session and does not verify a contact address.
Lost acknowledgements are reconciled through normal sign-in, without automatic
registration replay. Both browser and service routes strip caller privilege fields.

`profileCustomerRegistrationForm` owns form limits. Email is trimmed/lowercased;
full name is whitespace-normalized and mononyms remain supported. Overlong name
parts are rejected rather than silently truncated. Passwords are never trimmed.
Caller-supplied code, owner, groups, permissions, principal type and verification
flags are ignored. Registration and channel proof do not claim verified email
ownership. No OTP or discovery-first step is introduced.

The existing `CUSTOMER_` reference format is retained for compatibility. Later
layers may override the documented `formCustomerCode` member or owner policy
limits while preserving uniqueness and principal security. Invalid configuration
fails closed. An interrupted signup response must be reconciled through normal
account sign-in/recovery; no customer shadow record or duplicate pipeline exists.

Business users receive the same account form on supported hosts. Administrators
configure Profile policy, integrators submit bounded forms through service-auth
routes, and operators retain existing Profile registration/authentication evidence.
Validation: `profileCustomerRegistrationForm.test.js` proves success, rejection,
mononyms, identity stability, privileged-field isolation and customization.

## Site discovery before registration

The administrator selects an active application. Profile intersects credentialed
nRouter sites with the selected operational storefront declarations for that
module, its extensions and its declared application source. Custom applications
without a storefront declaration can select unassigned custom aliases. A foreign
storefront alias cannot be selected as a custom site. Inspection, activation,
Sample first use and use of an existing active decision follow this boundary.
An unavailable site does not prevent revoking the existing decision.

A browser can POST an empty object to `/customer/browser/registration-availability`.
The same route category, origin, canonical placement, sensitive request handling,
no-store response and distributed request limit apply. A current explicit
decision returns availability and the two Profile password length limits.
Absent or suspended access returns unavailable. A compatibility setting alone
never advertises an offer. The check accepts no account identity and provides
no authority for a later write. Registration checks again, including the
identity limit. Keep sign-in separate and never automatically repeat a write
after a lost response.
