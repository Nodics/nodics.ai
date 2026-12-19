# commsCore

The selected [CMS outcome-delivery guide](data/docs-v001/records/documentation/communicationDurableOutcomesDocumentationComponentData.js)
covers actual transfer, coupon, auction and gift recipient integrations, current
Profile permission/consent checks and genuine Employee inboxes. The consolidated
docs-v001 source remains Staged pending explicit review/publication.

Source-dependent delivery can require a framework-contributed current eligibility
owner while retaining the existing durable intent/retry authority. Checks run
before claim and immediately before send without exposing content or contacts.
See [the delivery contract](llm/contracts/durable-outcome-delivery.md#source-eligibility)
for the fixed callback and separate domain/recipient integration responsibilities.

Communication orchestration and delivery governance. This module follows the active `nodics.communication` ownership contract. Read `AGENTS.md` and `llm/contracts/README.md`; verify through focused tests and the effective server build.

Module-owned HTML/text templates live under `src/templates/<channel>/<name>`.
Communication resolves framework defaults, customer overrides and runtime overrides
without activating resource owners. Read the [resource contract](llm/contracts/template-resources.md)
for manifests, parameters, locale fallback, safe HTML and pinned retry identity.
Legacy configured/published text remains compatible; new HTML belongs in resources.

Readable expiry text is opt-in through parameter `presentation: date-time`.
Layer `communication.rendering.dateTime.locale` and `.timeZone` on the sending
runtime (defaults `en-GB` and `UTC`). Canonical timestamps and frozen retry content
remain unchanged; full legacy manifest overrides keep literal values. See the
[timestamp contract](llm/contracts/template-resources.md#readable-timestamps).

For complete inventory, configuration, branding, locale overrides and new email/SMS
examples, use [the authoring guide](data/docs-v001/records/documentation/commsCoreDocumentationRelease007ComponentData.js).
New plain-text email/SMS copy also belongs in resources, not configuration.

Communication contributes the reusable Telegram delivery form when commsCore
is active. The delivery runtime admits the exact bot reference. Schema discovery
keeps delivery admission and qualification separate. The provider confirms the
tenant-bound claim after destination and credential lookup, then sends to Telegram's
fixed endpoint with redirects refused.
See [delivery configuration authoring](llm/contracts/README.md#telegram-delivery-configuration-authoring)
for runtime targeting, customization, prerequisites and safe setup.

Native Telegram /start intake is implemented and disabled by default. Read the
[inbound launch contract](llm/contracts/telegram-inbound-launch.md) for private
pre-body authentication, deployed secret references, trusted Mini App URLs,
durable replay isolation, overrides and local validation. A launch reply is
neither delivered-outcome evidence nor Profile-signed customer identity.


Employee-mail composition defaults belong here: `employeeMail` is unselected
(`none`) and nConfig selects Profile's existing template resources only after an
explicit `employee` selection. This does not add source trust, enable SMTP or
qualify Profile registration/recovery. Deployments retain actual resource and
recipient/provider choices; do not repeat these definitions or standard Profile
resource wiring in a customer module. `profileEmployeeMailConfiguration` and
installed project configuration tests protect default, selected and later overrides.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.commsCore.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

New intents and delivery retries resolve policy for the authenticated tenant, including allowed channels, rendering and retry limits, and the selected provider. Historical replay keeps the original rendered content. The ordinary authenticated callback acknowledges submitted provider metadata. The durable owner and its provider-specific receipt checks determine delivery state. This module has no automatic retention or expiry job for delivery evidence and inbox records.

- [Owner replay for inbox delivery](llm/contracts/durable-outcome-delivery.md#owner-replay-for-inbox-delivery). Allow only a due in-app retry on exact command replay with required live source eligibility.
