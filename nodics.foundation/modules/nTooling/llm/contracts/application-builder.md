# Application Builder Contract

The Nodics Application Builder is a non-runtime `nTooling` capability. WP-B1
through WP-B3 provide contracts, read-only discovery, validation, and planning.
WP-B4 adds guarded generation for Commerce-only and Apparel solutions. WP-B6
adds evidence-backed qualification for generated outputs. WP-B7 adds the first
beginner-facing guided wrapper. WP-B8 persists guided review packs. WP-B9 adds
local digest-bound release manifests and non-mutating upgrade planning. WP-B10
adds a beginner dry-run planner. WP-B11 adds beginner answer-template creation.
WP-B12 adds the interactive questionnaire wrapper. WP-B13 adds generated
customer-project handoff artifacts. WP-B14 adds human-readable qualification
summaries and handoff qualification. WP-B15 proves the complete beginner
journey.

## Authorities

- Framework package metadata declares reusable capabilities and dependency
  hierarchy. Domain capabilities remain under `nodics.accelerators` and extend
  Commerce/Foundation through package metadata.
- When the customer root omits `nodics.applicationBuilder`, use the installed
  Framework groups' standard presets. Commerce declares the default preset and
  shared starter storefront. Its template uses `STOREFRONT`, `starterStore`,
  the Platform and Commerce roles and a replaceable US, en-US, USD market.
  Commerce and Agora each declare a starter catalog, selected capabilities,
  routes and renderers. These are planning values. The templates select no
  Sample packs or CORS origins by default and create no Store or catalog records.
- A domain-free base template declares an empty `domains` array. When omitted,
  the preset code must match a supported domain in the group's existing
  `activeModules.compositions.<group>.domains` with the exact group owner.
  Discovery reads the declaration without applying deployment variables.
  The solution uses uppercase domain codes. Missing and ambiguous owner
  declarations fail discovery. Never use Builder choices to drive nConfig.
- A customer can supply `presets`, `compositions` and `frontends` under
  `nodics.applicationBuilder`. That selection replaces the available list.
  Keep explicit customer values, including empty lists. A matching owner
  supplies omitted preset fields. One matching composition may supply its
  frontend to the preset. A same-code composition inherits omitted renderer
  keys and an empty pack selection. Omitted compositions inherit only selected
  same-code templates, carrying any explicit preset pack selection into the
  generated composition. Fixture trees and disabled reference packs cannot
  supply Samples. An explicit empty array still declares none. The
  frontend may supply a shared pack mapping. Only a selected customer pack
  with a matching group and one selected owner domain can inherit that domain.
  An explicit preset map wins, including an empty map. A customer can override the default preset, select
  another composition and use independent Store, catalog, market, renderer and
  frontend choices. Custom presets can supply the entire definition.
- Catalogue evidence distinguishes `DECLARED_FRAMEWORK_COMPOSITION` from
  `DECLARED_CUSTOMER_COMPOSITION`. Both describe intended wiring. Verify the
  actual frontend, deployment and browser admission separately. The installed
  planner offers matching nonempty domain choices, so the standard accelerator
  default is Apparel. Execution still requires independent Local workspace,
  launch configuration, preset allowlist, human permission and review checks.
- A standard single-domain template can offer the unique project reference
  content pack for its group. Reuse nConfig reference identification and
  extension ownership, including required direct capabilities. Require data
  ownership and a manifest naming the module with its own explicit Sample
  release and file list. A competing match fails discovery. An operator
  selects the pack through the existing Sample answer. Omission leaves a
  discovered reference pack off. Discovery never runs the records.
- Independent packs can opt in with `nodics.applicationBuilder.dataPack: true`.
  They require a composition or supporting frontend selection. A module can
  decline discovery with `false`. An explicit project composition controls
  its own selections. No pack supplies activation, import or publication rights.
- A solution records project choices and cannot redefine backend dependency
  ownership. `experience.rendererByDomain` and `data.packDomains` bind logical
  rendering and data ownership explicitly; neither is inferred from a brand or
  package-name suffix.

Run the tool from the selected Framework checkout. Its command context supplies
the Framework root. Pass explicit `--frontend` and `--customer` roots. Optionally use
`--experience` with its existing `apps.json` and `--frontend-code` to select one
frontend. A workspace with multiple storefronts requires explicit selection.
`--frontend` and `--customer` select repository roles without sample application aliases.
The neutral `--exp` spelling remains an experience input alias;
they provide no default source, project policy, or missing-repository fallback.
Missing sources fail in CI exactly as they do locally. Package metadata and
customer declarations participate in the catalogue digest. Tests create real
isolated fixture repositories instead of depending on installed siblings.

## Project qualification discovery

Resolve available acceptance and qualification operations through the nTooling
project registry. Discovery does not execute an operation. A same-name npm
forwarder adds no capability. Keep alias arguments, owner command options
and customer scripts visible in review. A package edit still changes the source
digest. Rediscover and review changed plans before generation.

An optional `test/suites.json` selects ordered test files or typed steps.
Run `nodics test:suite --suite=project:<name>`. Use `suite` for a nested list
(with optional positive integer `concurrency` on a file group), `node` for
one standalone test, or `module` for direct tests of a named module in
JS then MJS order. A `tool` step selects only `quality:ownership`,
`project:validate` or `docs:check`. The latter two accept an environment name.
Paths must be regular .test.js or .test.mjs files below test/ or modules/<module>/test/.
Resolve the whole selection before launch. Reject linked, duplicate, empty,
escaping and recursive selections. Keep live operations, shell commands and
arbitrary flags outside these plans. Builder binds the resolved steps, options
and paths to the catalogue. Unprefixed names use Framework suites.

## Beginner guided experience

The Builder is first a guided application creator, not a Nodics expert console.
A new user should be able to start from business choices and reach a working
project without understanding module names, dependency graphs, package
metadata, or runtime inheritance.

The guided flow must:

- ask simple business questions: application name, commerce domain, market,
  locale, currency, desired frontends, and sample-data preference;
- present domain presets such as Apparel and generic Commerce in
  plain language before exposing raw capability codes;
- explain the selected backend, storefront, and data-pack result before any
  write;
- show what will be generated, where it will be written, what remains
  customer-owned, and what can be customized later;
- provide one clear next command at each step instead of requiring the user to
  assemble flags from documentation;
- keep plan, approval, lock, digest, and graph details visible as audit
  evidence, but not as mandatory concepts for the beginner path;
- fail with corrective instructions such as missing repository root, unavailable
  domain preset, unsafe output path, unresolved decision, or stale plan.

Advanced commands may keep explicit roots and JSON documents, but the planned
Builder user experience must include a guided wrapper that creates or updates
those documents from answers. Builder resolves dependencies and data ownership from the selected metadata.

`builder:guide` is the initial wrapper. It accepts beginner answers, returns a
full solution document, returns an approval-required plan, and explains the
selected backend/storefront/data result. Without `--workspace` it performs no
writes. With `--workspace=/absolute/absent/review-folder` it writes only review
artifacts: `guided-answers.json`, `solution.json`, `generation-plan.json`,
`beginner-summary.md`, and `builder-guide-report.json`. These files are for
human or AI review; they are not generated backend/frontend application files,
and the plan still requires `builder:approve` before `builder:generate`.
Later interactive or UI flows must delegate to the same guided service instead
of duplicating preset logic.

`builder:dry-run` accepts the same beginner answers and returns a read-only
projection of what would be built. It must not write review files or generated
application files. It must show the beginner questions, selected backend
capabilities, transitive backend dependencies, selected frontends, active
domains, renderer keys, data packs, planned customer project outputs,
ownership rules, validation gates, source digests, and approval state.

`builder:answers-template` creates the same guided answers document from simple
business-facing flags. It may print the JSON only, or write exactly one absent
absolute JSON file when `--output` is supplied. It must reject protected roots,
repository roots, descendant paths inside protected repositories, existing
files, missing output parents, symlinked output parents, invalid presets, and
invalid frontend choices. With `--dry-run=true`, it must delegate to
`builder:dry-run` using the created answers and still avoid generated
application writes.

`builder:questionnaire` asks the beginner questions one at a time, emits a
schema-valid guided answers document, and then optionally performs the same
safe one-file answers write and read-only dry run. Prompts must be written to
stderr and structured JSON to stdout so automation can parse the result. The
questionnaire must reuse `builder:answers-template` normalization and
validation logic instead of maintaining a parallel preset map.

For beginner usage, select a discovered preset and explicit source roots.
The preset owns market defaults, stores, catalogs, backend runtime roles,
frontend selections, renderer mappings and data-pack choices. Frontend codes
must be unique even when compared without case, because generated wiring uses
lowercase paths. Unsupported preset, frontend, renderer, domain or pack choices
must fail before generation. A declaration change invalidates the approved plan;
rediscover, review and approve the changed plan before retrying generation.

## Template repository governance

`nodics.exp/apps.json` is a Nodics-owned template and framework catalogue. The
registration rule applies to reusable experience applications, partner starter
templates, and customer-project templates that Nodics publishes under the
Nodics GitHub organization.

When a new reusable Nodics experience app is added under `github.com/Nodics`,
the app remains an independent repository and must be registered in
`nodics.exp/apps.json` so workspace setup, status, fetch, verification, and
Application Builder discovery stay deterministic. The Builder and AI tools must
not treat `nodics.exp` as the source owner for that app.

This governance rule must not be projected onto real customer-owned delivery
projects. A customer project generated from Nodics templates may live in the
customer's own Git organization, monorepo, polyrepo, CI system, naming scheme,
and workspace layout. Customers cannot and should not be required to change
repositories under `github.com/Nodics`. Builder guidance may recommend the
Nodics template layout as a learning path, but generated handoff materials must
make clear that real customer repositories are free to adopt their own
structure while preserving Nodics runtime contracts, ownership boundaries, and
safe extension points.

## Safety and reproducibility

- Validate solution documents against `contracts/applicationBuilder` before
  semantic planning.
- Reject unknown fields, embedded secret-like values, unsafe target paths,
  unresolved material decisions, missing dependencies, selected/excluded
  conflicts, and frontend/data selections unsupported by discovery.
- Resolve transitive dependencies from package metadata. The Apparel preset
  selects the registered Agora group, which extends Commerce.
- Resolve package `nodics.extends` against discovered module metadata before
  emitting dependency edges for capabilities and data packs. A declaration
  such as `{ "functionalModule": "waste" }` selects a unique registered
  functional group. A bare `"waste"` still selects an exact package named
  `waste`. Plans carry the resolved package identity.
- Resolve authored `capabilities.selected`, `capabilities.excluded` and
  `data.packs` through the applicable source catalogue before calculating the
  solution digest. An exact registered code takes precedence. The last segment
  of a unique module name can select the same entry. Ambiguous or duplicate
  selections fail validation. Plans, generated paths, release manifests and
  locks use the exact catalogue identities.
- Produce only relative, traversal-free planned targets with explicit
  `GENERATED` or `CUSTOMER_OWNED` ownership.
- Plans start in `PENDING`, require approval, expire, and contain source
  digests. The same solution, portable catalogue, and supplied clock must yield
  the same plan.
- Absolute repository roots may appear as discovery provenance but must not
  affect the portable catalogue digest.
- Guided review workspaces must be explicit absent absolute paths, reject
  protected roots, reject symlinked selected parents, write artifacts with
  create-only semantics, and roll back only the review root created by that
  invocation on failure.
- WP-B4 generation requires an approved, unexpired plan whose approval digest
  matches the supplied solution, current catalogue, and canonical plan.
- The output must be an explicit absent absolute path outside protected
  repository and home roots. Reject a symlinked selected parent.
- Create customer-owned locations only when absent and never populate them with
  reusable framework/domain logic. Hash generated artifacts into the lock.
- On failure, remove only the new root created by that generation invocation.
- Backend capabilities must equal the resolved
  dependency closure, while active frontend domains, renderer keys, and customer
  data packs must equal the selected experience rather than every backend
  dependency.
- Generated output must contain each resolved capability, active domain, renderer
  key, and selected customer data pack exactly once.
- WP-B6 qualification converts generated `solution-lock.json` state from
  `NOT_RUN` to `PASSED` or `FAILED` only through a schema-validated
  qualification report.
- Qualification must also write a human-readable Markdown summary beside the
  JSON report. The summary must identify state, scope, passed gates, failed
  gates with diagnostics, handoff artifacts, and next commands.
- Generated-skeleton qualification proves the emitted graph, frontend composition,
  customer-owned extension/data roots, secret-free backend-owned security
  boundary, generated handoff, and generated `npm test`.
- Generated outputs include a self-contained backend HTTP runtime and a starter
  storefront HTTP runtime. Qualification may mark `FULL_GENERATED_APPLICATION`
  only when generated self-tests and generated runtime probes pass.
- Generated outputs must include a beginner `README.md` and a
  machine-readable `builder-handoff.json`. These handoff artifacts must explain
  selected backend capabilities, frontends, active domains, renderer keys,
  data packs, ownership boundaries, safe customization roots, and next
  commands. Generated self-tests must fail when handoff artifacts are missing
  or do not preserve the approved project identity and ownership boundary.
- The complete beginner journey must remain testable as: questionnaire,
  answers, dry-run, review pack, approval, generation, and qualification. Apparel
  and generic Commerce are the minimum end-to-end cases because they prove dependency
  closure, selected-domain rendering, data-pack symmetry, and optional supporting frontend
  participation.
- A reference-workspace qualification can attach the separately recorded
  fresh-database nine-runtime evidence. That evidence complements generated
  app runtime proof; it must not be used as a substitute for generated backend
  and storefront probes.

## Registry and upgrade mode

`builder:release-manifest` creates a local digest-bound release manifest from
an approved plan and solution. The local signature uses `LOCAL_SHA256_DIGEST`
so the workspace can prove deterministic integrity without pretending to have a
production release-signing key. Future release infrastructure may replace this
with external signing authority, but must keep the same lock, plan, solution,
and catalogue binding checks.

`builder:upgrade-plan` compares an existing generated `solution-lock.json` with
a target release manifest, approved plan, and solution. It performs no
mutation. Its output must identify package/data-pack changes, reject tampered
release manifests, and preserve the rule that customer-owned files are never
overwritten by Builder upgrade.

## Layered customization

Projects may contribute compatible descriptors or extend merged Builder
services through the normal nTooling service and command contracts. An override
must retain explicit roots, schema and semantic validation, deterministic
dependency resolution, read-only planning, approval requirements, and
non-execution. Customer product/content catalogues and page/component data stay
in their customer-owned data modules; nTooling owns only Builder contracts and tooling.

## Independent customer generation and evidence

`storefront/generated/frontend-composition.ts` is the generated composition
artifact. Earlier plans that target the removed application-labelled filename
must be regenerated and approved; never silently reinterpret an old approved
operation list. Wiring notes are emitted for each selected supporting frontend.
Domain activation comes from the selected capability. A composition can
supply `dataPacks` for an explicitly requested Sample. `sampleData: false`
omits packs and keeps the selected capabilities. Generated preview data starts
empty in either case. Use the selected owner releases in Axis for products,
prices and stock. The generator supplies no fictional commercial records.

Customer declarations describe intended wiring. `FULL_GENERATED_APPLICATION`
means the generated standalone starter passed its own tests and HTTP probes.
It does not prove production authentication, database imports, selected external
frontend renderer execution, or the customer's deployed runtime. Operators must
supply separate deployment evidence. Source declarations, starter tests, real
provider tests and deployed-runtime checks are distinct acceptance levels.

The independent-customer contract test uses unrelated codes for frontend,
composition, renderer, store, catalog and data pack. It runs generation and
starter HTTP qualification, rejects undeclared choices and missing CI sources,
and proves metadata edits invalidate plan digests. Customizations must preserve
these checks, dependency closure, approval, containment and existing-file safety.

## Accelerator-owned data packs

The catalogue discovers declared packs and eligible project reference Samples,
exposing `frameworkDataPacks` and `customerDataPacks`
with source-relative module paths and metadata digests. A pack identity must have
one source owner; duplicates fail discovery. Planning and lock evidence resolve
both ownership classes. Discovery does not copy, import, publish or execute a pack.

## Unambiguous plan inputs

Reject repeated capability codes and repeated pack codes across both pack catalogues before binding selectors. Return an immutable, detached plan. Keep the source catalogue independently editable and preserve separate write approval.

## Builder review boundaries

Detach and deeply freeze the planned and approved operations. Enforce creation, approval and execution order within the plan lifetime.

## Shared storefront choices

A project can declare its common `stores`, `frontends`, `market`,
`backendRuntimes`, `packDomains` and `corsOrigins` once on the matching frontend in
`nodics.applicationBuilder.frontends`. A preset uses its owner storefront or selects a
customer storefront explicitly. Catalogue discovery copies only those six fields from that
frontend. The Framework preset supplies owner defaults, the storefront
supplies shared project choices and a preset may replace individual choices,
including an empty list. Each preset gets a separate copy. CORS in a generated
plan confers no live browser admission.
