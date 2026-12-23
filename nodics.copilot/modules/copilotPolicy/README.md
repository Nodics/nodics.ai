# copilotPolicy

Clarification, mutation approval, safety, tenancy, audit, and execution policy.

Copilot Settings projects scoped allowances, ceilings, delegation, provider/model,
recording and knowledge controls. Reviewed proposals reuse nDynamo governance.
See the [administration guide](llm/examples/governed-administration.md) for setup,
step-by-step use, APIs, customization and recovery.

[Refresh workflow and publisher assignments](llm/examples/refresh-assignments.md)
use the same reviewed governance, scoped to the current deployment and visible
sources. Process installation, credentials, grants and schedules remain separate.

This module produces provider-neutral, fail-closed decisions for knowledge
retrieval, tool exposure, field access, export, confirmation, and execution.
It consumes trusted Nodics identity and authorization context; the model never
grants authority, and the owning secured domain API always performs the final
authorization check.

The policy service currently normalizes immutable security contexts for public
Nexus, authenticated Nexus customers, Axis employees, and system identities.
It makes explicit allow/deny decisions for classified sources and risk-classed
capabilities, including channel, tenant, enterprise, customer, project,
environment, permission, role, and group restrictions. Public contexts discard
presented permissions and can receive only explicitly public read-only
capabilities and Online public sources.

The effective channel list can narrow the four supported identity channels. A deployment can add a classified-source permission alongside the owner's required grant. Source and capability classifications, mutation grants and protected fields follow their owning contracts. The default confirmation expires after five minutes. A deployment can shorten this with `copilot.policy.confirmationTtlMs`. Invalid values prevent preparation or recovery from issuing a challenge; current grants and the original plan digest are still checked at execution.

Use this README to understand what this module is for, which capability or composition boundary it owns, how it fits its parent hierarchy, and where developers or AI tools should continue reading.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.

## Axis settings labels

The [owner manifest](data/manifest.json) records the checksum of the
[administration labels](data/backoffice/administrationPresentation.json).
Configuration reads them directly. Override only the changed labels in
`copilot.policy.administration.presentation` through the usual layers.
No installation, permission change or approval is triggered by this source.
