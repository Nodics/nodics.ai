# Email provider contract

Durable sandbox dispatch applies tenant/channel/lease/expiry checks before injected
ports. Only bounded subject/body/HTML strings reach the transport; private template
identity remains in the intent. This does not live-qualify sandbox delivery.
After sandbox credential resolution and immediately before either durable transport sends,
the provider rechecks the dispatcher's current selection, lease and intent expiry.
An unavailable or changed selection returns `DELIVERY_SELECTION_UNCONFIRMED`
without invoking transport. Asynchronous close preserves an acknowledged outcome.
The sandbox-specific regression is in `smtpRuntimeAdapter.test.js`.

## Ownership and compatibility

The canonical owner is `nodics.communication/modules/smtpCommsProvider`.
Preserve the legacy `deliver(request, ports, configuration)` sandbox boundary.
The durable form is `deliver({ request, intent, policy })`; trusted provider
selection comes from Communication, never a browser body. Do not place adapter
shims or credentials in Profile, Axis or a separate email registry.

`SANDBOX` is disabled by default. `SMTP` is explicitly selected and remains a
controlled test capability, not production qualification. Defaults and provider
registration are in this module's `config/properties.js`. Later runtime layers
supply only intended differences. The real sending worker must resolve them.

## Launch inputs

The SMTP owner binds `NODICS_EMPLOYEE_SMTP_ENABLED` with a false default.
Its existing typed endpoint inputs are `NODICS_EMPLOYEE_SMTP_HOST`,
`NODICS_EMPLOYEE_SMTP_PORT`, `NODICS_EMPLOYEE_SMTP_SECURE`,
`NODICS_EMPLOYEE_SMTP_REQUIRE_TLS` and
`NODICS_EMPLOYEE_SMTP_ALLOW_INSECURE_LOOPBACK`. Unset inputs inherit
the owner values of empty host, 587, false, true and false respectively.
The existing deployment mode, sender and credential references, recipient
allowlist and provider qualification retain their independent admission.
A deployment can override an individual input through normal layering.

## Required SMTP boundary

Before transport creation, require a matching authenticated/request/intent tenant,
a current claimed `DELIVERING` intent, unexpired lease, valid single recipient,
explicit approved-recipient allowlist and sender-to-authenticated-account match.
An expired intent is suppressed. The provider does not generate or approve a code,
activate an employee, repeat a review or change the source-domain operation.

`runtimeConfiguration.credentials[credentialReference]` has precedence over the
existing `secureConfiguration.credentials` store. The resolved object is a local
password/app-password credential `{user, pass}` or OAuth2 `{type, user,
accessToken}`. Renew tokens through the approved secret owner. Resolve on each
send; do not retain credentials in a pool. Authoring literal live secrets in
source, examples, logs or evidence remains prohibited.

The existing `employeeMail` composition resolves the provider-owned
`employeeMail` sender and credential records from the private sender and
password launch inputs. The same sender input supplies the authentication
username. The explicit private recipient inputs supply the test allowlist.
Selecting these bindings leaves SMTP disabled until the operator enables it
and selects SMTP transport. Later deployment layers can supply their own
sender, credential references and exact recipient allowlist.

`communication.senders[senderReference]` resolves a plain mailbox or an
`{address, name}` object. Headers, display-name syntax in a mailbox, multiple
recipients and user-selected envelope destinations are rejected. The initial test
policy requires the sender address to match the authentication username; aliases
need separate provider qualification rather than silently bypassing that rule.

TLS certificate verification is mandatory. Use implicit TLS or required STARTTLS;
plaintext requires an explicit loopback-only test selection. Insecure remote
connections, arbitrary TLS overrides and production-mode flags are rejected.
Timeouts, subject/body size and recipient count remain bounded.
HTML and plain text are separate MIME alternatives from the frozen private intent.
When HTML is present it must be a string, and the size bound includes both bodies.
The provider never resolves templates or rerenders parameters. Plain text remains
required. Test HTML/text MIME delivery and legacy text-only compatibility.

Nodemailer owns
SMTP/MIME mechanics; it receives no arbitrary raw payload, attachment path, URL,
transport logger or debug option. File/URL access remains disabled.

## Outcome and retry semantics

One provider invocation performs one send. An exact one-recipient acceptance with
no rejection maps to `DELIVERED` / `SUC_COMMS_SMTP_ACCEPTED`; this is server
acceptance, not independently observed mailbox receipt. A failed configuration or
authentication maps to `UNCONFIGURED`; an explicit temporary SMTP rejection may
map to `RETRY_PENDING`; a definite permanent rejection maps to `FAILED`.
Malformed or lost replies map to `UNCERTAIN`. Do not guess that a timeout means
nothing was sent. Transport cleanup must not erase an acknowledged acceptance.

The existing runtime owns retries and uncertainty reconciliation. It must prove
its exact managed revision and private write marker before invoking the provider.
A zero-match update or rereading another writer's claimed record cannot authorize
sending. Schema vocabulary must include every persisted provider outcome.

## Safe customization and tests

The explicit `test/localSmtpCapture.mjs` fixture provides restricted Local-only
capture. Terminal refusals clear transaction and input state before closing;
buffered/later commands cannot capture after refusal. Replacement can restore a
privately retained binding only for its exact sender/port. The test-only
`localSmtpRolePreload.mjs` helper isolates binding injection to one explicitly
selected project/environment/server command; every other child is stripped.
It provides restricted Local-only
capture, not a provider replacement. It binds IPv4 loopback exclusively, accepts
only a private generated AUTH PLAIN binding and exact approved `.test`/`.local`
test/demo sender and recipient envelope, limits one recipient per message and never opens outbound
transport. Storage is confined to a pre-admitted private directory, using new
owner-only files without overwrite. Bounds cover sockets, idle time, command and
message bytes and total messages. Binding readback refuses symlinks, foreign
ownership, permissive modes and unexpected fields. Shutdown removes only its
own artifacts. An interrupted storage response remains unconfirmed, never an
automatic resend. Current capture/owner evidence and explicit recipient approval
are independent from identity, role, qualification and backend restart authority.

Later layers can replace documented exported members or tighten test policy.
A custom sender/credential resolver must preserve references, least privilege and
redacted results. A custom transport cannot loosen tenant, expiry, recipient, TLS
or non-replay guarantees. Do not add callbacks that grant employee permissions.

Test default-disabled configuration, later-layer selection, original sandbox
compatibility, durable-envelope invocation, invalid/missing secrets, sender and
recipient restrictions, TLS downgrade refusal, uncertain outcomes and rotation.
The real loopback exchange verifies the installed library/protocol path only.
Runtime grants, generated database persistence, external provider authentication,
mailbox delivery and business-user walkthroughs remain separate acceptance.

The durable dispatcher composition fixture supplies exact private worker entry
through a WeakSet-backed Logger double. It asserts the provider receives that
admitted detached envelope, rather than the original caller request. This models
the existing non-HTTP private boundary without certifying external APM capture.
Provider acceptance uses injected transports or disposable loopback SMTP only;
test execution never enables live mail or changes deployment qualification.

Detailed setup, examples, operator recovery and evidence interpretation are in
`nodics.communication/modules/commsCore/data/docs-v001/records/documentation/commsCoreDocumentationRelease007ComponentData.js`.
