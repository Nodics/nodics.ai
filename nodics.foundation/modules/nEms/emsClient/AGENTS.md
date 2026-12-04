# emsClient Agent Contract

This file gives AI coding agents mandatory guidance for this Nodics module or package boundary.

## Inheritance

- Follow the repository AGENTS contract: `../../../../AGENTS.md`. The nodics.foundation guidance is in `../../../AGENTS.md`.
- Follow global AI/development guidance: `../../nSetup/llm/ai-enablement-index.md`.
- If a deeper child module has its own `AGENTS.md`, follow that file for changes inside the child module.

## Module Work Rules

- Treat this directory as a layered Nodics module boundary when it contains `package.json`.
- Keep capabilities stable and make implementations replaceable through the module hierarchy.
- Do not hardcode project, environment, server, node, tenant, or customer behavior into reusable framework code.
- Put configurable behavior in layered configuration, schemas, routers, services, pipelines, data, and runtime governance.
- Update the concise `README.md`, canonical documentation content, `llm/contracts`, `llm/examples`, generated context, and tests whenever behavior or extension contracts change.
- Use `llm/contracts` for exact module-local AI/developer rules, `llm/examples` for approved patterns, and `llm/generated` for source-derived facts. Do not add a module-local llm README file; this `AGENTS.md` is the AI navigation and behavior entrypoint for the module.
- Generated files must be recreated from source definitions; do not hand-maintain generated artifacts as source of truth.

This capability contributes an inert model-service inventory for [governed Local reset](../../nSystem/llm/contracts/local-reset.md).
Deployment selection, environment and tenant checks, confirmation and required services remain mandatory.

Consumer registration retry timing is emsClient.processRetrySleepTime, owned here
and independent of Cronjob. Do not restore the obsolete global retry property.

`test/activeEmsPublisher.test.js` is live acceptance, not a unit test. Require
direct execution with the exact `--require-live` flag and reject Node test-runner
discovery even with that flag. Keep runtime imports, startup, provider access and
cleanup behind admission; environment variables alone cannot opt in. The isolated
`activeEmsPublisherGuard.test.js` proves zero runtime loading without exercising
the enabled path. Default NOT EXECUTED output is not live acceptance.
