# commsCore contracts

Status: active Phase 1C. Communication orchestration and delivery governance. Later-loaded projects may override implementation while retaining Communication ownership, security, audit, retry, and recovery invariants.

- [Durable outcome delivery](durable-outcome-delivery.md)
- [Native Telegram inbound launch](telegram-inbound-launch.md)
- [Layered template resources](template-resources.md)

## Provider configuration ownership

Communication owns inert `communication.providerTypes` technical defaults
(provider code, implementation service and timeout). No provider type may carry
credential references or secrets. A type alone never enables a channel: the
deployment must select it under `communication.providers`, with its own
credential references and policy. Selected provider fields override defaults;
arrays replace rather than merge. Explicit providers without a type retain
their existing behavior. Unknown types and credential-bearing templates are
rejected. Domain modules own neutral default template files under `src/templates`;
customer branding and source/resource selections remain customer policy. Legacy
configured text templates remain compatible, but new markup does not belong in
properties. `communicationProviderOwnership.test.js` covers provider ownership;
`communicationTemplateResources.test.js` covers presentation layering.

## Telegram Delivery Configuration Authoring

Use the Enterprise supplied by the delivery context. A tenant identifier cannot select an Enterprise. An unconfirmed Profile lookup may retry before sending. Explicitly withdrawn permission suppresses delivery. An uncertain send remains subject to the original reconciliation rules.

Communication owns the reusable `telegramDelivery` runtime configuration schema
in `commsCore/config/properties.js`, under the existing
`runtimeConfigurationSchemas.telegramDelivery` namespace. nConfig
resolves and merges the active owner contribution without role selection; nSystem
serves the resulting schema through its existing secured APIs. BackOffice/Axis
must target the actual delivery runtime. No new schema loader, registry, route or
frontend authority is introduced. Profile identity credentials are a separate
runtime responsibility even when both consumers use the same logical bot name.

The inert default schema uses `telegram.bot.delivery`, owner `commsCore`, field
`botToken`, required sensitive string validation, the Telegram token pattern,
placeholder refusals and runtime refresh. Its path is
`runtimeConfiguration.credentials[reference].value`. It supplies no credential,
key, provider selection, grant, application enablement or capture qualification.
Schema availability allows governed preparation before business activation;
it is not evidence that delivery is enabled or safe to send. Existing route
permissions and nSystem secret-persistence prerequisite checks still apply.

The owner resolves the schema's credential field from the sole logical slot in
the selected Telegram provider allowlist. Keep the generic delivery slot when
there is no unique eligible slot. An explicit field path or logical reference
takes precedence when a deployment needs an independent selection or the
provider admits several bots. The owner still supplies field validation,
sensitivity and independent schema persistence checks. Additional independent
bot forms remain explicit owner schema customizations through the same
configuration hierarchy.

Delivery resolves the token for the Profile-verified destination reference
from the trusted request tenant’s existing credential layers. For a sole
allowlisted bot in the default tenant, it can also read the typed deployment
input declared by Profile through nConfig’s owner reference. nSystem reads that
input only when needed. Governed values take precedence. A missing installed
Profile owner leaves the launch input unavailable, while governed credentials
remain supported. The independently selected delivery allowlist, destination
checks and bot identifier match apply to every source.

Schema availability follows the active Communication owner, including when it is
cohosted. Do not copy its schema into other modules or select it by server labels. Removing a duplicate declaration does not migrate/delete persisted
records, synchronize separate databases or reinterpret old credential ownership.
Confirm the new schema on the correct serving runtime after its source rebuild
and restart. Installed old Platform records remain untouched. Legacy callers
must select the delivery runtime rather than expect Platform to proxy a save.

Operator sequence: inspect the delivery runtime's schema and masked effective
status, privately provision its existing encryption prerequisite through approved
deployment configuration, rebuild/restart when necessary, then use the governed
private credential form. Inspect Profile's identity runtime independently.
Unconfigured null wrappers, missing-key saves and provider failures remain closed.
Use nConfig's canonical redacted diagnostics; never expose token/key contents.
Before delivery, separately obtain business approval and qualify capture,
recipient association, consent/suppression, grants, provider policy and transport.
No credential form or successful save opens those gates.

`telegramRuntimeConfiguration.test.js` uses the actual nConfig contribution reader,
binding resolver, plus nSystem and the real Telegram credential
owner. It covers inert defaults, two independent application bindings, inherited
field safety, hosting-role independence, absent/null credentials, missing
references and agreement between configured path and provider reads. Its synthetic
success does not send a Telegram message or qualify a deployment.

## Receiver contribution defaults

nImport derives this module's Init access selection from exact prerequisites of eligible access profiles.
Peer discovery uses enabled placements in the same project and environment.
An explicit keyed receiver contribution takes precedence for its source. To omit a
derived recipe, replace its section list with an empty array on that receiver.
Keep release installation and operation authorization on their existing paths.
Invalid/missing source references and invalid selected sections fail through the
existing nConfig/nImport contracts. Source release definitions, EXPLICIT policy,
headers, checksums, prerequisites, destination/schema ownership, tenant and
permissions remain authoritative. Keep Sample and actual reference choices out
of these generic defaults. See [nImport's contract](../../../../../nodics.foundation/modules/nData/nImport/import/llm/contracts/import-release-contracts.md#receiver-contribution-defaults) for successful,
rejected, narrowing/removal and no-execution examples.

## Outbound channel selections

Require existing verified Platform full access for the sender and delivery
workspaces, Telegram and employee SMTP selections, and trusted sender
changes. Route, navigation and owner service use the same Profile requirement.
The nSystem schema editor uses `runtime.config.update` to save credentials.
Use `communication.template.manage` with verified Platform or dedicated human
administration for a specific template version, channel and locale. Keep retry
and execution separate. The permission catalogue assigns no new authority.

Comms consumes separate private receiver approvals for Telegram delivery and
the controlled employee SMTP transport. Telegram resolves the same exact
outbound slot for delivery and the nSystem credential field. Profile sign-in,
template publication and source admission remain independent. The employee
SMTP selection reuses existing employee sender and credential bindings and
requires the independent launch enablement, TLS and bounded recipients.
Neither decision carries credential values, changes audience or qualifies
production sending. Revoked, malformed and unavailable decisions refuse
provider invocation. Until adoption, an acknowledged absence preserves
the existing deployment selection.

Return the saved owner decision separately from the transport selection.
Use the same resolver for inspection and dispatch. Distinguish inheritance,
withdrawal, sandbox, missing provider and deployment denial. A selected provider
makes no claim about launch qualification or actual delivery. Suggest only one
eligible logical Telegram reference and require explicit confirmation. Keep
credentials out of the response. Conflicts block sending while an authorized
operator can still withdraw the saved decision. A revoked source remains closed.

## Rights reminders

The active Staged Media module supplies a sender candidate. Require the existing sender and template approvals for MEDIA_RIGHTS_REMINDER_V1, purpose MEDIA_RIGHTS_REMINDER and IN_APP. The English template carries only the reference code. Bind the idempotency key to tenant, Enterprise, Profile recipient and notice digest. Preserve suppression, attempt and retry state. Registration of this template cannot grant delivery rights.
