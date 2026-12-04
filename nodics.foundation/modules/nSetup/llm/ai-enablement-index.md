# Nodics LLM Enablement Pack

This folder is the source-controlled context pack for AI-assisted Nodics development. It is intentionally tool-neutral: hosted models, local models, coding agents, IDE assistants, and future automation tools should be able to read these files and work with Nodics safely.

Use this pack before making architectural recommendations, code changes, tests, generated artifacts, or documentation.

## How To Use

Start every AI-assisted Nodics session with:

```text
Read root README.md, root AGENTS.md, .github/CONTRIBUTING.md when source or docs may change, every applicable ancestor README.md and AGENTS.md from root to the owning module, the nearest module README.md and AGENTS.md, nodics.foundation/modules/nSetup/llm/ai-enablement-index.md, and nodics.foundation/modules/nSetup/llm/playbooks/daily-change-checklist.md first. Load module `llm/contracts`, `llm/examples`, generated context, and linked detailed guidance only for the affected artifact or active change gate.
```

## Token-Efficient Reading Contract

Apply [Token Optimisation And Proportionate Execution](contracts/nodics-principles.md#token-optimisation-and-proportionate-execution)
across reading, implementation, validation and releases in every customer project.
Required reading means establishing applicable context, not rereading unchanged
files at every step. Reuse reliable task context and refresh on relevant change.

Do not load the complete enablement pack for every small edit. Use progressive
disclosure so AI-assisted development remains affordable without weakening the
Nodics contract.

Always read:

1. root `README.md`
2. root `AGENTS.md`
3. `contracts/ai-role-and-responsibility-contract.md`
4. `contracts/ai-coding-and-customization-contract.md` when source code,
   generated artifacts, module structure, configuration, status definitions, or
   tests may change
5. `.github/CONTRIBUTING.md` when implementation, tests, generated artifacts, or
   documentation may change
6. every applicable ancestor module `README.md` and `AGENTS.md` from root to
   the target
7. nearest owning module `README.md` and `AGENTS.md`
8. nearest module `llm/contracts` and `llm/examples` when relevant
9. `nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`
10. `playbooks/daily-change-checklist.md`
11. the affected module's `llm/generated/module-context.md` when available

README files explain capability purpose, usage, and extension paths. AGENTS
files govern contributor and AI-tool behavior. `llm/contracts` specify exact
rules, `llm/examples` demonstrate approved patterns, and generated context
reports source-derived facts. Generated context and private chat memory never
override authored repository contracts, current source, tests, or governed
runtime behavior.

Module-local llm README files are intentionally not part of the standard
module contract. The module `AGENTS.md` file owns AI navigation and behavior for
that module, so the `llm/` folder does not become a second AI entrypoint.

Before reading module context or running verification, identify the working
mode:

- **Framework-maintainer mode:** the requested change owns or intentionally
  refactors Nodics framework code. Framework source and proportional framework
  gates are in scope.
- **Application-developer mode:** the developer is building an application on
  a released Nodics distribution. Treat Nodics framework source as an immutable,
  previously qualified dependency. Read, edit, generate, and verify only the
  project-owned modules and their effective configuration by default. Do not
  scan, audit, modify, regenerate, or rerun framework-wide quality gates merely
  to re-prove Nodics principles.

Application-developer mode follows
[customer-project-mode-contract.md](contracts/customer-project-mode-contract.md).
Partners write only to customer-owned repositories and consume framework and
accelerator source as immutable dependencies. Targeted read-only inspection of
available source may explain a supported contract; it grants no write authority.
Reusable enhancements go to Nodics through the separate contribution/request
channel for Nodics-owned review and release. Framework-maintainer work requires
an explicitly authorized Nodics task, separate from the partner application task.
If the working mode is not stated, infer it from ownership of the requested
change and keep verification scoped to the smallest owned boundary.

Load detailed files only when their subject is affected:

1. `contracts/nodics-principles.md`
2. `contracts/ai-role-and-responsibility-contract.md`
3. `contracts/ai-coding-and-customization-contract.md`
4. `contracts/developer-implementation-contract.md`
5. `contracts/human-maintainability-contract.md`
6. `contracts/nodics-expert-decision-contract.md`
7. `contracts/module-structure-contract.md`
8. `contracts/data-manifest-contract.md` when module, project, environment,
   server, or node data structure, generation, import, or release metadata changes
9. `contracts/module-group-participation-contract.md`
9. `contracts/integration-governance-contract.md`
10. `contracts/localization-contribution-contract.md` when locale, message,
    localized domain data, translation management, or runtime bundle behavior changes
11. `contracts/documentation-impact-contract.md`
12. `contracts/testing-and-release-contract.md`
13. `contracts/customer-project-mode-contract.md`
13. `nodics-principles.md` compatibility pointer
14. `standards/modular-architecture.md`
15. `standards/module-catalog.md`
16. `standards/artifact-definition-and-change-guide.md`
17. `standards/schema-and-generation.md`
18. `standards/tenant-model-and-runtime-isolation.md`
19. `standards/versioned-data-and-publish-lifecycle.md`
20. `playbooks/testing-playbook.md`
21. `standards/module-standard.md`
22. `standards/code-documentation-standard.md`
23. `standards/nodics-structure-matrix.md`
24. `playbooks/feature-process.md`
25. `templates/documentation-page-template.md`
26. `prompts/base-nodics-assistant-prompt.md`
27. `prompts/enterprise-architecture-quality-prompt.md`
28. `prompts/README.md`
29. `prompts/review-prompt.md`
30. `prompts/refactor-prompt.md`
31. `prompts/testing-prompt.md`
32. `prompts/schema-change-prompt.md`
33. `prompts/runtime-governance-prompt.md`
34. `memory/README.md`
35. `memory/decisions.md`
36. `standards/module-generation-guide.md`
37. `examples/README.md`
38. `examples/modularization-refactor-correction-case-study.md` when refactor,
    module movement, repository-boundary, tool-bridge, guidance-authority, or
    ownership-correction work is involved

Load `playbooks/change-gate-contract.md` only at commit, merge/release, periodic-audit, or
explicit comprehensive-review time. Canonical rules should be referenced rather
than repeated in every prompt or progress update.

## Taxonomy Rule

Keep the pack organized by long-term purpose:

- `contracts/`: permanent non-negotiable engineering rules.
- `standards/`: concrete source, structure, generation, architecture, and
  lifecycle standards.
- `playbooks/`: step-by-step work procedures and gates.
- `templates/`: reusable rubrics and authoring templates.
Do not put phase records, refactor action registers, checklists, or reusable
page templates in `contracts/`. If a temporary record reveals a durable rule,
promote the rule into a real contract, standard, playbook, example, template,
or curated memory entry.

## Core Rule

Nodics is an enterprise application platform and application factory, not a lightweight Node.js API framework.

Capabilities are sacred; implementations are negotiable.

## Documentation Rule

Nodics documentation must be beginner-readable and implementation-precise.
Assume the reader may understand programming basics but not Nodics internals.
Every public guide, module README, AI contract, and generated context should
help a human or AI tool answer:

- what the capability does;
- why and when to use it;
- which module owns it;
- which folder and file should change;
- which layer owns the behavior;
- how a later project/environment/server/node/tenant layer can customize it;
- which generated artifacts must be regenerated;
- which tests prove the change.

The canonical platform-wide documentation rule is
`contracts/documentation-impact-contract.md`. It applies equally to human
contributors, partners, generators, migration tools, and AI tools. Never
compress a complete verified guide into a thin summary during restructuring or
generation. Preserve applicable business, beginner, technical, security,
tenant, operational, failure, recovery, customization, and verification detail.
Minimum word counts are lower-bound checks and never replace evidence coverage
or editorial review.

Do not rely on expert shortcuts such as "add a service" or "change the route"
without naming the Nodics layer, file pattern, export shape, configuration,
permission, tenant, generated artifact, and verification impact.

Every feature must preserve layered customization, multi-tenancy, runtime
governance, generated artifact regeneration, and traceability. Compatibility is
a governed release concern: during the current pre-production modernization
phase, prefer clean best-principle implementations over compatibility shims
unless the owner explicitly asks for a compatibility path.

The Change Acceptance Contract in `contracts/nodics-principles.md` is mandatory
for every modified or new source file. In particular, a new or changed
extension point is incomplete until its later-loaded override path is documented
and an override/customization test proves that customer code can change the
behavior without modifying out-of-the-box Nodics code.

## AI Role And Study Gate

AI tools must not act as generic Node.js assistants when working on Nodics. The
canonical role contract is
`contracts/ai-role-and-responsibility-contract.md`: every significant task must
be reasoned through expert business analyst, enterprise architect, Nodics
framework/domain specialist, senior engineer, QA leader, tester, and
TechOps/DevOps responsibilities. Visible detail should be proportional to risk,
but those responsibilities remain active in the reasoning.

Before implementation, build context from Nodics itself:

- the root-to-leaf README/AGENTS chain;
- relevant module `llm/contracts`, `llm/examples`, and generated context;
- source code, tests, schemas, routers, services, providers, interceptors,
  pipelines, configuration, metadata, data files, topology, and generated
  artifact definitions;
- class-level and function-level comments/JSDoc in the affected capability and
  direct dependencies;
- sibling and related module patterns;
- nTooling generators, validators, and command contracts;
- online or offline Nodics documentation from the documentation project when
  available.

For non-trivial implementation, record compact pre-action evidence: working
mode, business outcome, owning module/layer, studied sources, current behavior,
extension path, affected contracts, security/tenant/data/UX/API/release
impact, assumptions or contradictions, intended files, and validation route.
If the documentation project or source comments are stale or contradicted by current code,
report the drift and resolve through repository authority instead of guessing.

## What This Pack Covers

- General Nodics framework intent.
- Module-level responsibilities.
- Module-owned LLM context conventions and generated module intelligence.
- Modular and layered architecture concepts.
- Schema-driven model, service, API, and test generation.
- Clean/build/generated artifact rules.
- Test framework expectations.
- Required process for adding new functionality.
- Artifact-specific definition, layering, lifecycle, and change-impact rules.
- Token-efficient daily, commit, merge/release, and periodic audit gates.
- Repeatable `npm run ai:principle-audit` checks for milestone design-principle
  drift before broader manual or release verification.
- Read-only `nodics mcp:governance` context for future MCP adapters. It may
  expose workspace summary, module discovery, nearest `AGENTS.md`, generated
  module context, and change-impact guidance, but it must not store or mutate
  architecture, configuration, runtime state, generated artifacts, data, or
  external systems.
- Staged MCP commands for validation, runtime explanation, and guarded
  mutation planning: `nodics mcp:validate`, `nodics mcp:runtime-context`, and
  `nodics mcp:mutation-plan`.
- AI prompts, enterprise review expectations, and decision memory for future sessions.
- Curated, source-controlled shared memory under `memory/`; raw private assistant
  memory and vendor-specific transcripts must stay outside the repository.
- Workflow-specific prompts for review, refactor, testing, schema changes, and
  runtime governance.
- Portable AI-agent contracts, tool bridge files, and `npm run ai:validate`
  governance checks.
- Contract-driven guidance for creating project, environment, server, and node
  modules without reviving copied template scaffolds.
- Practical implementation examples for creating APIs, schemas, providers,
  scheduled jobs, and runtime configuration changes without inventing structure
  or bypassing Nodics loaders.
- Repeatable `npm run generate:*` aliases backed by `structure:generate` for
  creating project, group, capability, provider, environment, server, and node
  scaffolds from the structure matrix.
- Approval-first `npm run structure:plan` workflow for proposing full project,
  environment, server, node, module, provider, index, path, and `activeModules`
  topology before writing files with `--apply`.
- Repeatable `npm run structure:audit` checks for project, module,
  environment, server, node, source-registry, metadata, and activation
  structure compliance against `standards/nodics-structure-matrix.md`.
- Governance for external/provider integrations and future MCP exposure
  boundaries.

## Important Boundaries

- Do not create a repository-root `llm/` directory. `nodics.foundation/modules/nSetup/llm` owns
  repository-wide, setup, tooling, and tool-neutral AI/developer guidance for
  the `nodics.ai` framework repository; module-shaped packages keep their own
  module-local `llm/` context only when they own specific capability guidance.
- Do not create a repository-root `memory/` directory. Curated shared project
  and platform memory belongs under `nodics.foundation/modules/nSetup/llm/memory`; raw tool memory and
  private session transcripts stay outside the repository.
- In application-developer mode, treat released Nodics code as immutable and
  already qualified. Apply these contracts to project-owned code and overrides,
  not to a new repository-wide framework audit, unless explicitly requested.
- Do not hardcode sample, customer, or project-specific names in framework behavior.
- Do not place generated files under `nodics.foundation/modules/nSetup/llm`.
- Keep source-derived module LLM output under each module's `llm/generated` folder, but treat that folder as disposable generated output that is recreated by `npm run llm:generate` and excluded from source control.
- Do not make AI guidance specific to one AI vendor.
- Do not require vendor-specific commands, hidden instruction files, response formats, or proprietary agent features for the standard Nodics workflow.
- Keep instructions in portable Markdown and source-derived JSON. Vendor adapters may reference this pack, but must not become its source of truth.
- Do not bypass Nodics loaders, schema generation, service/facade/controller/router layers, tenant context, or runtime governance.
- Do not hardcode security, access, routing, cache, audit, validation, or
  governance values that projects may need to change. Define defaults in
  layered `properties.js` or runtime governance and reference them from source
  through a resolver such as router `permissionConfig`.
- Do not remove existing capabilities just because they are complex.
- Do not provide generic architecture or testing advice without mapping it to Nodics modules, layers, tenants, generated artifacts, runtime governance, and override paths.
- Use `npm run ai:principle-audit` at periodic platform-audit milestones to
  confirm the core principle, governance, prompt, command, generated-context,
  and report-location contracts still line up before broader release gates.
- Use `nodics mcp:governance --path=<path> --change=<path>` when a future
  MCP/client needs read-only Nodics context. Treat the output as navigation and
  guidance over existing source-of-truth contracts, not as a new authority.
- Use MCP validation/runtime/mutation-plan commands only as wrappers over
  Nodics-owned commands, source files, metadata, and approval contracts. MCP
  must not invent validation categories, runtime hierarchy, module ownership,
  or mutation permission.
- For customer projects, customize MCP behavior through later module
  `config/properties.js` contributions under `tooling.commands` that keep built-in nTooling handler aliases
  and through same-name service files under `src/service/mcp`. A customer module can override `createPlan` by contributing
  `src/service/mcp/defaultMcpMutationGuardService.js` with only that function.
  Do not edit Nodics framework MCP files when a customer module can own the
  behavior.

## Context Quality Contract

Context existence is not the same as context quality. A useful module context must identify ownership, runtime responsibility, dependencies, extension points, generated artifacts, configuration, tests, and known documentation gaps.

Generated context reports source-derived facts and must never invent undocumented business intent. Each module's `llm/generated/module-context.md` contains a file inventory that marks source documentation as `documented`, `partially-documented`, or `undocumented`; non-JavaScript files are `inventory-only`. The source fingerprint in `manifest.json` lets validation detect stale context after any owned file changes.

Documentation completion is incremental and governed. Do not mark a module complete merely because its `llm` folder exists. Add an enforced documentation gate only after its file and method contracts have been reviewed for accuracy.

## Minimal customer configuration

Apply [Existing Layers And Project Independence](contracts/nodics-principles.md#existing-layers-and-project-independence):
do not invent an architectural layer or parallel authority, duplicate APIs for
a consumer, or embed project-specific configuration anywhere in framework or
accelerator source, helpers, templates or tooling.

Before configuration implementation, apply
[Customer Configuration Classification](contracts/customer-config-classification-contract.md).
Framework defaults, customer policy and deployment differences have distinct
owners. Prove effective inheritance and preserve operational gates when moving
values; include detailed customization, migration and verification guidance.

Before reporting completion or progressing to live acceptance/release, apply
[the mandatory ownership, placement and scope review](contracts/ai-coding-and-customization-contract.md#mandatory-ownership-placement-and-scope-review).
Its complete inventory, semantic inspection and PASS/FAIL decision cannot be
replaced by a completed finding list or automated validation summary.
