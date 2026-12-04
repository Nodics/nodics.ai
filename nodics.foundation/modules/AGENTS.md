# nodics.foundation Agent Contract

This file gives AI coding agents mandatory guidance for this Nodics module or package boundary.

## Inheritance

- Follow the repository AGENTS contract: `../../AGENTS.md`. The nodics.foundation guidance is in `../AGENTS.md`.
- Follow global AI/development guidance: `nSetup/llm/ai-enablement-index.md`.
- If a deeper child module has its own `AGENTS.md`, follow that file for changes inside the child module.

## Module Work Rules

- Treat this directory as a layered Nodics module boundary when it contains `package.json`.
- Keep capabilities stable and make implementations replaceable through the module hierarchy.
- Do not hardcode project, environment, server, node, tenant, or customer behavior into reusable framework code.
- Put configurable behavior in layered configuration, schemas, routers, services, pipelines, data, and runtime governance.
- Update the concise `README.md`, canonical documentation content, `llm/contracts`, `llm/examples`, generated context, and tests whenever behavior or extension contracts change.
- Use `llm/contracts` for exact module-local AI/developer rules, `llm/examples` for approved patterns, and `llm/generated` for source-derived facts. Do not add a module-local llm README file; this `AGENTS.md` is the AI navigation and behavior entrypoint for the module.
- Generated files must be recreated from source definitions; do not hand-maintain generated artifacts as source of truth.

## Framework Layer Rules

- Framework modules provide default platform capabilities and must never hardcode customer/project behavior.
- New framework behavior must expose layered override points through configuration, schemas, routers, services, pipelines, data, tests, or runtime governance.
- Unreleased shipping data follows nSetup's owner-specific v001 baseline without
  backwards compatibility or superseded retained roots. Preserve generic versioning
  and isolated version tests; released contracts require explicit migration review.
