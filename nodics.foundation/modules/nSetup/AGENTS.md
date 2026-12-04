# nSetup Agent Contract

This file gives AI coding agents mandatory guidance for this Nodics module or package boundary.

## Inheritance

- Read the Framework repository contract at `../../../AGENTS.md` and the Nodics Foundation contract at `../../AGENTS.md`.
- Follow global AI/development guidance: `llm/ai-enablement-index.md`.
- If a deeper child module has its own `AGENTS.md`, follow that file for changes inside the child module.

## Module Work Rules

- Treat this directory as a Core-owned, module-shaped, non-runtime package boundary.
- Keep governance contracts stable and portable across repositories.
- Do not hardcode project, environment, server, node, tenant, or customer behavior into reusable framework code.
- Do not add schemas, routers, services, pipelines, runtime data, or active lifecycle behavior here.
- Update the concise `README.md`, canonical documentation content, `llm/` guidance, and tests whenever behavior or extension contracts change.
- Do not generate module context under `modules/nSetup/llm/generated`; nSetup
  is the human-authored global LLM governance package. Validate its guidance
  through the nTooling governance and acceptance tests instead.
- Generated files in other modules must be recreated from source definitions;
  do not hand-maintain generated artifacts as source of truth.

- Preserve the universal partner write boundary and contribution process in
  `llm/contracts/customer-project-mode-contract.md`; do not grant framework or
  accelerator modification authority from a partner application request.

## Token optimisation

Follow [the canonical token optimisation principle](llm/contracts/nodics-principles.md#token-optimisation-and-proportionate-execution).
Keep this rule discoverable for every customer project; do not fork it into
project-specific or tool-specific instruction authorities.

## nSetup Rules

- Enforce the [unreleased owner baseline](llm/contracts/data-manifest-contract.md#unreleased-owner-baseline):
  shipping data stays in owner-specific v001 without compatibility retained roots
  or superseded duplicate patches. Preserve semantic versions independently.
  Generic versioning remains; deliberate versions belong to isolated test fixtures.
  Source consolidation never authorizes live receipt changes or reset.

- Enforce the [mandatory default ownership gate](llm/contracts/customer-config-classification-contract.md#mandatory-default-ownership-gate).
  Standard property definitions/defaults and provider wiring remain with the
  implementing framework owner. Classify each customer declaration by consumer
  and intentional delta; missing framework defaults are not customer obligations.
  Keep registration separate from activation, qualification and authorization.

- Enforce [existing layers and project independence](llm/contracts/nodics-principles.md#existing-layers-and-project-independence).
  Extend established authorities; never introduce an architectural layer or
  duplicate consumer API. No framework or accelerator layer may embed
  project-specific configuration, including tooling and templates.

- Keep Circa/Agora reference extensions demo data/composition ONLY while preserving
  genuine partner customization. Reusable behavior/access definitions belong to
  implementing owners. Profile owns standard bootstrap users/access mechanics and
  runtime assignments; modules contribute permissions. Axis uses business area +
  No access / View / Edit / Full control + Scope, never an approval, ledger,
  simulation or tenant bypass. Demo accounts/assignments are optional Kickoff data.
  The authorized refactor has no backwards compatibility. Preserve historical
  evidence, keep documentation/business releases separate, and do not introduce
  a catch-all or parallel authority. Replace contradictory standing instructions;
  do not append exceptions that leave both rules active.

- Apply [corrective change and recurrence prevention](llm/contracts/ai-coding-and-customization-contract.md#corrective-changes-and-recurrence-prevention)
  in every correction batch. Strengthen existing authorities and their discovery
  paths; keep module-specific detail with its owner and unresolved findings open.

- Treat this module as the canonical home for Nodics AI guidance, governance contracts, templates, and validation metadata.
- Do not put runtime application behavior in nSetup.
- Keep AI contracts portable Markdown/JSON so Codex, Copilot, Cursor, Claude, Aider, and future tools can consume them.

Apply [module-owned UI contributions](llm/contracts/module-owned-ui-contribution-contract.md) when placing navigation, component properties or workspace data. Visual nesting does not transfer business ownership; generic modules must not predeclare optional accelerator branches.

Before completion or progression, enforce the
[mandatory ownership, placement and scope review](llm/contracts/ai-coding-and-customization-contract.md#mandatory-ownership-placement-and-scope-review).
Require a complete scoped inventory, semantic review, explicit evidence limits
and a recorded PASS/FAIL; leave unresolved findings in the canonical checklist.
