# Nodics AI Framework Agent Contract

`nodics.ai` is the Nodics backend/framework repository root.

Use this file as the first LLM/developer navigation contract when working
inside the Nodics framework repository. Module-specific `AGENTS.md` files still
own local behavior inside each functional module group.

Core rule: capabilities are sacred, implementations are negotiable.

## AI tool GitHub entry path

A user may start the Nodics journey directly from an AI coding tool such as
Codex, Claude Code, GitHub Copilot, or another repository-aware assistant by
providing the GitHub repository URL. In that path the user does not need to
download or run `nodics.installer` first.

When started from a repository URL, the AI tool must:

1. treat the repository root `AGENTS.md` as the first operating contract;
2. read root `README.md` for human orientation;
3. descend through the nearest ancestor `AGENTS.md` files before touching a
   module, environment, server, data pack, or frontend integration;
4. explain whether the user is asking for repository analysis, code changes, or
   local environment setup;
5. use `nodics.installer` only when the user asks to create or repair a local
   customer workspace;
6. keep all edits inside the owning source repository and never commit generated
   customer-local work unless the user explicitly asks.

For an existing checkout, start with the selected project's commands and
the [operation guide](nodics.foundation/modules/nTooling/llm/contracts/tooling-governance-contracts.md#choose-the-operation).
Keep setup, repair and release qualification separate from normal startup.
Confirm the target workspace before any Installer operation.

Optional first-machine bootstrap example

```bash
npx github:Nodics/nodics.installer --application-name=Acme --project-name=acme.startio --company-site-name=acme.web --commerce-site-name=acme.apparel --workspace=/Users/me/Projects/NodicsCustomer
```

## Required expert posture

Use the Nodics delivery expert council [review perspectives](nodics.foundation/modules/nSetup/llm/contracts/ai-role-and-responsibility-contract.md)
in the [one change assessment](nodics.foundation/modules/nSetup/llm/playbooks/daily-change-checklist.md#one-change-assessment).
Keep each decision with its owner. Record material risks explicitly.

## Required Reading Order

Read from the repository root toward the owning module before implementation:

1. root `README.md` for human orientation;
2. root `AGENTS.md` for repository-wide behavior;
3. `nodics.foundation/modules/nSetup/llm/contracts/ai-role-and-responsibility-contract.md`
   for the perspectives used in the change assessment,
4. `nodics.foundation/modules/nSetup/llm/contracts/ai-coding-and-customization-contract.md`
   when source code, generated artifacts, module structure, configuration,
   status definitions, or tests may change;
5. `.github/CONTRIBUTING.md` when source, tests, generated artifacts, or
   documentation may change;
6. every applicable ancestor module `README.md` and `AGENTS.md`;
7. the nearest owning module `README.md` and `AGENTS.md`;
8. nearest module `llm/contracts`, `llm/examples`, and generated context when
   relevant;
9. `nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`;
10. the relevant nSetup `contracts`, `standards`, `playbooks`, `templates`,
   `examples`, or curated `memory` decisions for the active change.

README files explain purpose, ownership, usage, and extension paths. AGENTS
files direct agent behavior. Contracts and standards define permanent rules.
Playbooks define how work is performed. Records preserve history and do not
become permanent coding law unless their durable rule is promoted.

## Operating Modes And Authority

Before acting, classify the requested mode:

1. explain/adopt: understand and explain implemented capability without
   changing files;
2. discover/assess: inspect behavior, gaps, and options without implementation
   unless authorized;
3. plan/design: establish outcomes, ownership, requirements, risks, acceptance,
   and sequencing;
4. implement: change only the authorized scope after readiness is sufficient;
5. review/assure: evaluate implementation, tests, security, compatibility,
   operations, and documentation;
6. operate/monitor: perform only approved operational actions and preserve
   auditability.

Role language never authorizes file edits, runtime mutation, data mutation,
publishing, deployment, commits, external communication, or residual-risk
acceptance by itself.

## Pre-Implementation Study Gate

Follow the [study gate](nodics.foundation/modules/nSetup/llm/contracts/nodics-principles.md#pre-implementation-framework-study-gate)
before implementation. Reuse the assessment and record new evidence where
the scope or risks change.

## Partner implementation boundary

Apply `nodics.foundation/modules/nSetup/llm/contracts/customer-project-mode-contract.md`
to every partner/application implementation. Partners write only to customer-owned
backend and frontend repositories. Framework and accelerator source remain
immutable dependencies; a local checkout or application request grants no write
authority. Nodics owns reusable changes through a separate contribution/request,
review and release process. An explicitly authorized Nodics-maintainer task is a
separate scope. Classify framework capability, domain accelerator and customer
application ownership before placing code, data, tests or documentation.

Apply the same boundary to CLI commands, hooks, generators and frontend tools.
Keep standard execution in the implementing module and shared dispatch in
nTooling. Verify partner extensions work without Kickoff or vendor edits under
the [script ownership contract](nodics.foundation/modules/nSetup/llm/contracts/customer-project-mode-contract.md#partner-extension-and-script-ownership).

Circa and Agora reference extensions in Kickoff are demo data/composition ONLY.
Move reusable behavior, defaults and access definitions to the existing
implementing framework module or accelerator. Real partner projects remain
extensible through supported contracts. Profile owns standard bootstrap users,
access mechanics and runtime assignments; each implementing module owns its
permission contributions and business-area definitions. Demo identities, accounts
and assignments are optional Kickoff data, never standard bootstrap prerequisites.
Axis presents business area + No access / View / Edit / Full control + Scope,
resolved by Profile and enforced by backend owners. Full control never bypasses
approval, ledger/financial rules, simulation gates or tenant isolation.

The authorized reference/access refactor has no backwards compatibility: update
consumers and remove superseded adapters, routes and role aliases. Do not introduce
a catch-all module or parallel authority. Preserve historical evidence and installed
receipts; changing guidance or source does not authorize live adoption. Keep
documentation and business releases independently selected and governed.

## Token optimisation principle

Apply [Token Optimisation And Proportionate Execution](nodics.foundation/modules/nSetup/llm/contracts/nodics-principles.md#token-optimisation-and-proportionate-execution)
to every task and customer project. Reuse valid evidence, bound reads and output,
and avoid redundant validation and CI polling without weakening required gates.

## Minimal configuration principle

Apply the [mandatory default ownership gate](nodics.foundation/modules/nSetup/llm/contracts/customer-config-classification-contract.md#mandatory-default-ownership-gate).
Every reusable property definition, validation contract, complete default value
and standard wiring belong exclusively to their implementing framework modules.
Customer and runtime property files may contain only explicit values overriding
framework-defined defaults; they must not define properties, supply missing
defaults or repeat inherited values. Keep governed business data and topology
metadata in their existing authorities. Review consumers and mixed objects, not
only equal values. Keep registration, activation, qualification and authorization
separate. Tests and generators must not make misplaced customer declarations
part of the framework contract.

Apply [Runtime Knowledge Is Framework-Owned](nodics.foundation/modules/nSetup/llm/contracts/nodics-principles.md#runtime-knowledge-is-framework-owned).
Never add Copilot source catalogs to modules or accelerators. Active modules are
runtime candidates; source selection and access are governed operator decisions.

For every email/SMS change, follow
[Module-Owned Email And SMS Presentation](nodics.foundation/modules/nSetup/llm/contracts/nodics-principles.md#module-owned-email-and-sms-presentation).
Keep domain presentation in layered `src/templates` resources, reusable rendering
and delivery in Communication, and customer projects limited to actual overrides.
Never introduce new notification bodies in configuration or provider code.

Apply [Existing Layers And Project Independence](nodics.foundation/modules/nSetup/llm/contracts/nodics-principles.md#existing-layers-and-project-independence)
to every implementation and review. Do not invent another architectural layer
or parallel authority. Project-specific configuration is prohibited throughout
framework and accelerator layers, including helpers, tooling and generators.
Reuse existing owners; APIs remain capability-owned for every consumer.

Apply [Capability APIs And Safe Consolidation](nodics.foundation/modules/nSetup/llm/contracts/nodics-principles.md#capability-apis-and-safe-consolidation)
and [Corrective Changes And Recurrence Prevention](nodics.foundation/modules/nSetup/llm/contracts/ai-coding-and-customization-contract.md#corrective-changes-and-recurrence-prevention).
Each corrective batch updates its existing principle/contract, nearest owner
guidance and meaningful regression coverage before it is reported complete.

Apply `nodics.foundation/modules/nSetup/llm/contracts/customer-config-classification-contract.md`
for every configuration change. Inherit tested capability defaults. Customer,
environment, server or node property files may contain only intentional value
overrides for framework-defined properties; they must not define properties,
supply defaults or repeat inherited values. Prove activation and index order
before moving values; preserve secret, authority, feature-enablement and
destructive-operation boundaries. Small wrapper files around copied defaults
do not satisfy this principle.

## Repository boundary

- Treat `nodics.ai` as the authoritative backend/framework repository root.
- Keep standard Nodics backend functional module groups under this repository,
  such as `nodics.foundation`, `nodics.platform`, `nodics.wcms`,
  `nodics.docs`, `nodics.process`, `nodics.commerce`, `nodics.communication`,
  and `nodics.engagement`.
- Keep customer projects outside this repository. A reference customer project
  may exist for demos, but no framework contract may depend on that project
  name or require customer projects to use the same name.
- Keep customer/project documentation in the owning customer backend project.
  Project-specific setup, demo flows, sample data, project modules, custom API
  behavior, onboarding, and extension guidance belong in the owning customer
  backend project using canonical CMS records in
  `data/docs-v001/records/documentation`, `data/docs-v001/headers`, same-release
  assets, and the documentation section in `data/manifest.json`. There is no
  parallel `docs/` authoring source; they do not belong in `nodics.docs`,
  `nodics.platform/modules/axis`, or `nodics.axis`.
- Framework capability documentation belongs to its owning backend module;
  composition-only functional groups are visibility/navigation boundaries, not
  owners of importable business records or capability articles. Put records and
  unique assets in the implementing child module. `nodics.docs` is the explicit
  documentation-package exception for shared scaffolding and cross-module guides.
  reusable accelerator journeys belong to the corresponding `nodics.accelerators`
  module even when demonstrated by a reference customer project. Shared details
  are referenced by stable document identity, not copied. `nodics.docs` owns
  discovery, shared CMS scaffolding and genuine cross-framework guidance. Its
  explicit content-pack composition never implicitly selects business releases.
- Keep frontend applications outside this repository. `nodics.axis` is the
  Axis/BackOffice frontend application and must be managed as a separate
  project/repository parallel to the framework repository.
- Keep backend-importable data in backend-owned modules or content packages.
  CMS catalog, Site, page, component, route, renderer-mapping, and documentation
  records that are imported into a database must not live in `nodics.axis`.
  Axis owns executable browser renderers and static recovery behavior only.
- Do not import behavior from archived legacy repositories except as explicitly
  approved reference material during migration.

## Functional module identity

- BackOffice and Axis must reason about standard functional module identities:
  `nodics.platform`, `nodics.wcms`, `nodics.docs`, `nodics.process`,
  `nodics.commerce`, `nodics.communication`,
  `nodics.engagement`, and so on.
- Customer extension modules customize implementation but do not rename the
  standard functional capability.
- Example: `<customer-project>.platform` may extend `nodics.platform`, but the
  registry identity and display capability remain `nodics.platform` /
  `Platform`.
- Register optional business capabilities at the functional module level, not
  at every internal technical module level.

## Runtime inheritance

- Repository/package dependency only makes code available.
- Module `extends` defines functional inheritance and customization.
- Runtime server `extends` defines the effective boot chain for a server.
- Service override order remains explicit through runtime load/index order and
  merge behavior. Do not confuse module availability with service precedence.
- Treat import retry phases as operational probes. Transient phase errors may be
  visible in logs, but recovered retries must not remain in persisted import-run
  diagnostics.

## Documentation and LLM ownership

- Repository-wide and tool-neutral framework principles live under
  `nodics.foundation/modules/nSetup/llm/`.
- Do not create or restore a repository-root `llm/` directory. `nodics.ai` is
  the framework repository/module-group boundary, not a direct functionality
  owner or parallel LLM authority.
- Module-local contracts live under each functional module group, for example
  `nodics.foundation/llm/contracts/`.
- README files are concise human overviews. AGENTS files direct agent behavior.
- Use permanent contracts and standards under `nodics.foundation/modules/nSetup/llm/`
  before broad source movement, runtime loader changes,
  dependency-resolution changes, or module skeleton changes.
- Apply the documentation impact contract before creating, restructuring,
  reducing, migrating, or generating documentation.
- Do not add phase plans, migration notes, or refactor tracking as standing
  framework authority. Promote durable rules into nSetup contracts, standards,
  playbooks, examples, templates, or curated memory.

## Mandatory implementation rules

- Before changing code, identify the active module boundary and nearest
  `AGENTS.md`.
- Follow the standard module shape for every module-shaped package unless a
  documented module contract explicitly allows an exception.
- In customer/project module work, customize through the customer/project
  module, environment, server, node, tenant, provider, or runtime-governance
  layer before proposing framework source edits.
- Before writing source code, follow
  `nodics.foundation/modules/nSetup/llm/contracts/ai-coding-and-customization-contract.md`.
  Code must be loader-visible, export-friendly, properly placed, documented,
  formatted, configuration-first, status-definition aware, and proven through
  default plus customization evidence where applicable.
- Apply reuse first: reuse an existing Nodics capability, then customize or
  extend through the layered module hierarchy, and create a new capability only
  after proving existing authorities are insufficient.
- Design every module for partial discovery. A future developer or AI tool may
  read only root guidance and the nearest module files, so critical ownership,
  dependency, security, persistence, extension, and testing rules must exist in
  the nearest `AGENTS.md`, README, `llm/contracts`, `llm/examples`, generated
  context, and focused tests as applicable. Do not hide a mandatory rule only
  in a distant guide, prompt, temporary plan, or prior conversation.
- Significant capability documentation must include successful, rejected,
  boundary/scale, failure/recovery, and later-layer customization use cases.
  It must address business evaluators, business users, administrators/operators,
  partner developers, framework maintainers, and AI tools, or explicitly state
  why an audience is not applicable.
- Treat generated artifacts as outputs recreated from source definitions. If
  generated output is wrong, fix the source definition and regenerate.
- Keep backend-importable data in backend-owned modules or content packages.
  Frontend repositories own rendering and interaction, not persisted CMS,
  documentation, schema, permission, or initialization records.
- Keep instructions portable and tool-neutral. Vendor adapters may reference
  root `AGENTS.md` and `nodics.foundation/modules/nSetup/llm`, but must not become
  the source of truth.
- Apply `nodics.foundation/modules/nSetup/llm/contracts/module-owned-ui-contribution-contract.md` before placing navigation, component properties or workspace data. Visual nesting does not transfer business ownership.

Before reporting a change complete or progressing to live acceptance, deployment,
merge or release, pass [the mandatory ownership, placement and scope review](nodics.foundation/modules/nSetup/llm/contracts/ai-coding-and-customization-contract.md#mandatory-ownership-placement-and-scope-review).
Account for every changed file, inspect the semantic diff and effective
configuration owners, distinguish pre-existing/incidental changes, and record
PASS/FAIL with evidence limits in the existing canonical checklist. Tests and
generated validations do not substitute for this review.

Apply the mandatory configuration ownership restrictions in
`nodics.foundation/modules/nSetup/llm/contracts/customer-config-classification-contract.md`.
Local provider defaults and property contracts are framework-owned; customer
layers declare only explicit overrides to those framework-defined values. Do
not introduce customer property definitions, copied defaults, environment
descriptors, copied secrets, or duplicate endpoint/authentication authorities.


Backend startup, readiness and API acceptance must work without any frontend
repository or running frontend server. Do not declare frontend launch commands,
paths, lifecycle or UI tests in backend properties or backend acceptance runners.
Frontend applications own their servers, outage/retry presentation, and frontend
tests. Backend CORS and browser-session contracts are tested through APIs using
explicit security policy; they do not confer frontend lifecycle ownership.

## Change and promotion checks

Apply the eight Nodics verification principles to human and AI changes.
Trace owners and consumers first. Change affected code, configuration readers,
fixtures, tests and docs together. Review dependency APIs, clean installation
and production advisories. Use this repository's workflow commands locally.
Install the nTooling pre-push check from a trusted Framework root with
`npm run release:check -- --install-hook --repository=/absolute/path/to/checkout`.
Fix failures at the owner. Never bypass a hook, suppress an audit, loosen a
permission or weaken a test. Check scheduled dependency reports where applicable.
Push development first. Only fast-forward master separately to the exact current
remote development commit after its GitHub push matrix succeeds. Record scope,
checks and gaps. Missing evidence blocks promotion.
