# customerFeedback Agents

Follow the root Nodics AI agent contract before changing this boundary:

- root `README.md` explains the human/documentation route.
- Follow the repository agent contract: `../../../AGENTS.md`.
- Follow global AI/development guidance:
  `../../../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`.
- Follow the Engagement group contract: `../../AGENTS.md`.
- Read every applicable ancestor `AGENTS.md` from root to this module before editing.
- Read this module `README.md`, `llm/contracts`, `llm/examples`, and generated context.

This generated capability boundary must preserve Nodics structure, layering, configuration-first behavior, override/customization contracts, tests, documentation, and generated-artifact discipline.

Before implementing non-trivial behavior here, record the business outcome, owning layer, studied sources, current implementation, extension path, security/tenant/data/API/release impact, intended files, and validation route.

## Boundary rules

- Keep generic schema routing disabled in both capability metadata and each
  internal schema. A module router toggle must not bypass dedicated Engagement
  API commands. Owner permission/documentation data remains manifest-governed;
  boundary tests must validate its authority rather than require an empty data tree.

- Treat the feedback, complaint, survey, follow-up, resolution, handoff, and insight contracts as active framework behavior.
- Do not copy archived CRES or gNotify implementation into this package.
- Keep generated schema routers disabled and expose only dedicated `engagementApi` operations.
- Derived sentiment/topic/insight evidence is advisory, correctable, versioned, and deletion-propagating; it must never silently become source feedback.
- Process, Communication, and external case systems retain their own authority; store references and outcomes rather than copied runtime state.
- Preserve one-way dependencies and keep generated artifacts derived from source definitions.
- Update local contracts, examples, tests, README, and generated context together whenever behavior or its extension contract changes.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.customerFeedback.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

- [Complaint ownership](llm/contracts/README.md#complaint-ownership). Assign the current signed human only.
