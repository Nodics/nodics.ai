# contactSubmission Agents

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

- Treat contact schemas and services as the contact-domain authority.
- Do not copy archived CRES or gNotify implementation into this package.
- Keep routes in `engagementApi`, shared intake in `engagementCore`, and provider delivery/lifecycle in owning adapters.
- Preserve one-way dependencies and keep generated artifacts derived from source definitions.
- Update local contracts, examples, tests, README, and generated context together whenever behavior or its extension contract changes.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

- [Scoped contact forms](llm/contracts/README.md#scoped-contact-forms). Apply site, channel and locale restrictions to the current definition and its version.

- [Restricted form participation](llm/contracts/README.md#restricted-form-participation). Apply authenticatedOnly on the selected form version before first use.
