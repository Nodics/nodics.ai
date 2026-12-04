# copilotProvider Agents

## Inheritance

- Follow the repository agent contract: `../../../../../AGENTS.md`.
- Follow the Copilot contracts: `../../../../AGENTS.md` and `../../AGENTS.md`.
- Follow global AI/development guidance:
  `../../../../../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`.

Follow the root Nodics AI agent contract before changing this boundary:

- root `README.md` explains the human/documentation route.
- root `AGENTS.md` governs repository-wide AI and contributor behavior.
- Read every applicable ancestor `AGENTS.md` from root to this module before editing.
- Read this module `README.md`, `llm/contracts`, `llm/examples`, and generated context.

This generated capability boundary must preserve Nodics structure, layering, configuration-first behavior, override/customization contracts, tests, documentation, and generated-artifact discipline.

Before implementing non-trivial behavior here, record the business outcome, owning layer, studied sources, current implementation, extension path, security/tenant/data/API/release impact, intended files, and validation route.

Preserve explicit profile validation before either transport entrypoint. Missing
token counts must stay unknown across adapters and Axis; never turn them into
zero or claim accounting reconciliation from provider measurement alone.

Business calls with trusted Employee attribution always require an active
Enterprise pool and Employee allocation in the private generated
`copilotBudget` schema. Keep recurring ceilings, recurring defaults and
adapter/profile access in those records. Profile owns the resolved Enterprise
tenant, administrator authority and active Employee inventory. Reuse the
existing default Enterprise and Platform administrator for insert-only Init.
Keep runtime accounting properties limited to calendar, storage bounds,
presentation and separately qualified recovery.

Preserve the unique tenant-period key, atomic shared-pool and Employee checks,
trusted call identity and purpose, bounded journal and original-period settlement.
Pending uncertainty retains its capacity. Clamp both top-level and profile
output allowances. Current-period allocation edits retain their separate grants,
revision checks and audit in the journal. An Employee cap bounds personal usage
and their consumption also draws from the Enterprise pool. See
`llm/examples/allocation-administration.md`.

Read `llm/examples/usage-insights-and-reconciliation.md` before modifying usage
inspection or recovery. Receipt capture is private, opt-in and provider-owned;
never add an employee receipt-write or token-count override API. Keep receipt
scope/digest validation, pre-dispatch persistence qualification, original-period
repair, independent reconcile permission, preview/confirmation and atomic audit.
Unknown evidence remains reserved; no provider replay or timed refund. Aggregate
only authorized filtered entries, never totals from a truncated display window.
