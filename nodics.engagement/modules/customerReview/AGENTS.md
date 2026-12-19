# customerReview Agents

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

- Treat review, authenticity, moderation, response, abuse, appeal, and migration contracts as active framework behavior.
- Do not copy archived CRES or gNotify implementation into this package.
- Keep generated schema routers disabled and use dedicated `engagementApi` operations.
- Preserve immutable content versions and authenticity/disclosure evidence.
- Never restrict a review solely because its rating or sentiment is unfavorable.
- Never permit incentives conditioned on positive or negative sentiment.
- Treat archived CRES as read-only mapping evidence; clean cutover is default and dual-write remains disabled unless separately approved.
- Preserve one-way dependencies and keep generated artifacts derived from source definitions.
- Update local contracts, examples, tests, README, generated context, APIs, permissions, Axis metadata, and migration documentation together when behavior changes.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.customerReview.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

Follow [current edition moderation](llm/contracts/README.md#current-edition-moderation). For an approval or restoration, read a single current edition with a content hash before saving moderation.

- [Review reminders](llm/contracts/README.md#review-reminders). Enforce the owner eligibility window, state, reminder count and next due time.
