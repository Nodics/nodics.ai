# nTooling

The manifest owner also supplies a write-free reference-change preflight for
reviewed source snapshots/revisions. It always requires business approval and live
owner revalidation, and never selects sample allocations or performs an import.
See the reference-change section in the local contracts.

The data-manifest service exposes a write-free `planForwardRelease` interface for
immutable successors and historical source retention. Both manifest generators
reuse nImport's validation. See [forward releases](README.md#forward-data-releases).

Canonical capability acceptance is contributed by framework owners through
`tooling.commands` with `acceptanceContract: true`; projects cannot shadow those
commands. `qualification:deployment` now owns the complete Local qualification
plan. It prints a plan by default; execution and destructive fresh-data checks
require separate flags. See [canonical acceptance commands](README.md#canonical-acceptance-commands).

`nTooling` owns Nodics development-time commands, quality gates, generators, and
repository inspection utilities. It is deliberately excluded from the runtime
module loader so application startup never depends on development tooling.

Tooling must resolve the target Nodics project explicitly and must not assume
that the framework source directory is the consuming application's root.

Project-specific tooling belongs in project modules and will be composed through
the tooling command contract in module-index order. Runtime pre-scripts and
post-scripts remain separate startup extension points owned by `nConfig`.

Command declarations live under `tooling.commands` in module-owned
`config/properties.js` files. The loader composes framework contributions
first, then later-index customer project contributions, requiring an explicit
`$override.mode: 'replace'` when a command handler changes.

`mcp:governance` is the first MCP-facing tooling surface. It prints read-only
JSON that future MCP adapters can expose for workspace summary, module
discovery, nearest `AGENTS.md`, generated module context, and change-impact
guidance. The command is navigation over existing Nodics contracts only; it
must not persist decisions, mutate source, write runtime configuration,
regenerate artifacts, change data, or call external providers.

The MCP command family is intentionally staged:

- `mcp:governance` reports read-only workspace and change-impact context.
  Its source references follow the nSetup entrypoint for the selected Framework or Foundation workspace. In a customer workspace, guarded plans identify shared guidance relative to the Framework repository.
- `mcp:validate` runs only approved Nodics validation commands and returns
  structured results. Module-skeleton plans validate metadata in the selected project. Documentation checks also use the selected project. The `test:config` and `test:tooling` check names select the Framework-owned suites. Each validation result records its working directory, and guarded plans identify the directory for each command.
- `mcp:runtime-context` explains hierarchy, active-module declarations,
  artifact ownership, and override paths from source files without bootstrapping
  the runtime.
- `mcp:mutation-plan` creates guarded mutation/generation plans for module
  skeletons, documentation updates, generated artifacts, build, and clean
  actions without executing writes by default.
  Use `--target=<path>` to select the file or module inside the workspace. The plan reports that target’s owning module. Supplying the target once satisfies the documentation action’s target input.

Customer projects should customize MCP behavior by contributing the same command
name from a later tooling module and/or contributing the same service filename
under `src/service/mcp`. For example, a customer module can override only
`createPlan` by adding
`src/service/mcp/defaultMcpMutationGuardService.js` with a `createPlan`
function. The nTooling service merge keeps other default methods, such as
`getActionCatalog`, from the framework service. Replacing the whole command
handler is still possible, but it requires the normal explicit
`$override.mode: 'replace'` governance.

The `ai:principle-audit` command checks the canonical partner write boundary,
framework/accelerator/project ownership clauses and their human/AI entry points.
It detects guidance drift; repository ACLs and filesystem write controls remain
separate operational responsibilities.

## Capability

`nTooling` provides:

- the `nodics-tool.js` command entrypoint;
- command discovery from layered `tooling.commands` properties;
- explicit command override governance;
- clean/build/lifecycle command wrappers;
- an ephemeral framework repository build composition that covers every
  standard runtime product group without depending on a customer project, and
  activates `nTest` so builds regenerate module-owned schema and API tests;
- test-suite command orchestration;
- documentation coverage and documentation gate checks;
- application-owned documentation release manifest and CMS record validation;
- source structure compliance audits;
- copyright header governance;
- AI governance validation;
- design principle audits;
- module metadata normalization;
- module LLM context generation and validation;
- topology planning and structure generation support;
- local topology launch inputs from the runtime package’s `nodics.runtimeTooling` metadata;
- MCP read-only, validation, runtime-context, and guarded mutation-plan command surfaces.
- Application Builder schemas plus beginner-facing `builder:guide`,
  `builder:answers-template`, interactive `builder:questionnaire`,
  read-only `builder:dry-run`,
  explicit-root `builder:discover`, `builder:validate`, approval-required
  `builder:plan`, explicit `builder:approve`, guarded minimal
  `builder:generate`, evidence-backed `builder:qualify`,
  digest-bound `builder:release-manifest`, and non-mutating
  `builder:upgrade-plan` commands.

Tooling is non-runtime. It can inspect, generate, validate, and report, but application startup must not depend on the tooling module being loaded as a runtime capability.

Application Builder uses the selected project presets or the standard owner templates.
`builder:answers-template` and `builder:questionnaire` feed the same guide/dry-run
path. Review the resolved capabilities, frontends, renderers, data packs and
customer-owned outputs before approving generation. Guide output is review data;
only approved generation writes the standalone backend/storefront starter.
Qualification produces JSON and Markdown evidence, with a beginner README and
`builder-handoff.json` explaining customization roots and next commands.
Release manifests bind content digests; upgrade planning does not mutate the
application. Detailed command and approval semantics live in the existing
[Builder contract](application-builder.md).
Builder takes `--frontend=/path/to/frontend` and
`--customer=/path/to/customer`. Without a project declaration, Commerce is
the default and Apparel is an available starter. A project can select its
presets, frontend choices and compositions. An owner-matched reference
Sample can be selected with `--sample-data=true`. Independent packs opt in
individually. Optional
`--experience` uses the workspace's existing `apps.json`; multiple storefronts
require `--frontend-code`. Missing repositories are errors, including in CI.
See [Builder contracts](application-builder.md) and the
[declaration example](../examples/application-builder.md).

A declared composition records intended customer wiring. Generated runtime
qualification exercises the standalone starter. External frontend rendering,
backend deployments, authentication and database imports need separate live
acceptance evidence.

Application documentation generators should reuse
`defaultApplicationDocumentationContractService` for source containment,
stable identities, generated-file hashes, optional Axis installation and
Staged-to-Online lifecycle policy. Projects retain their own renderer schemas,
records and application content; nTooling does not become a documentation
content owner or runtime importer.

Strict documentation generators must also use the same service for enterprise
documentation metadata and quality enforcement. The shared contract validates
backend-owned navigation sections, hierarchy placement, source ownership,
audience, access mode, lifecycle state, maturity state, related pages, source
evidence, minimum page depth, required business/developer/operator guidance,
visual or tabular explanation, common mistakes, verification, and unsafe
delivery-phase wording. This is a framework completion rule: generated
documentation is not accepted only because Markdown exists; it must be
navigable, source-backed, publishable, access-controlled, and useful enough for
business users, architects, administrators, developers, operators, QA owners,
and AI tools.

## Local Runtime Isolation

Direct server startup and project commands select the declared Local
environment when no explicit environment was supplied. A classified
deployment with no unique Local choice requires an explicit environment.
Disabled servers are unavailable through discovery and direct selection.
Documentation and data manifest commands leave the runtime credential store
alone. A non-Local deployment never provisions Local credentials by suffix.

Native Local first startup provisions `NODICS_RUNTIME_CONFIGURATION_ENCRYPTION_KEY`
with the initial environment `generated/local-runtime/credentials.json`
(mode 0600). This enables the nSystem secret-safe runtime configuration API.
Later starts validate and read existing storage without normalization, chmod,
key additions or rotation. Invalid storage refuses startup rather than regenerating
credentials. Missing purpose keys require an explicitly authorized owner operation;
deployment environment inputs still take precedence without changing storage.
See [startup credentials](tooling-governance-contracts.md#native-local-startup-credentials).
Back up this private file separately from source
before resetting or moving a local workspace. Losing or replacing the key makes
previously encrypted provider credentials unreadable. Non-Local deployments
must supply their own encryption key. Provider tokens are configured through
their declared runtime schema and are not generated by tooling.

Existing server properties own backend endpoints; environment properties own
operator inputs. Frontend lifecycle and tests belong to frontend applications. Tooling reads them through nConfig, with explicit launch
order or module-index order and metadata-based discovery.
`dependsOn` validates startup order, not a cascade-shutdown policy. Once all
selected runtimes are ready, an unexpected child exit is recorded and logged
without stopping its peers. Startup failure still fails and rolls back the
requested launch; explicit `topology:stop` stops owned live processes.

Inspect `topology:status` and the affected log before recovery. To restore a
failed runtime independently, use its existing start command in a separate
terminal; it is then operator-owned and must be stopped explicitly before a
future supervised full launch. No automatic restart policy or second process
registry is introduced. Test this with
`test/projectTopologyIsolationContract.test.js`; its processes and ports are
isolated from customer runtimes. Standard functional exceptions are tested by
`test/functionalModuleOptionalityContract.test.js`.

## Maintenance Outage

If registered tenant codes are unknown, discover them without writing data:

```bash
npm exec -- nodics project:local-reset-maintenance --environment=acmeLocal --project-code=acme.project --discover-registered-tenants
```

This bounded code-only read requires the stopped local deployment. It cannot be
combined with reset selections or execution flags and grants no reset admission.
Include the returned codes explicitly in the subsequent ordinary dry-run; inactive
or unbound tenants still refuse protected-binding verification.

`project:local-reset-maintenance` defaults to dry-run. Execution requires both
operator attestations plus independent inspection of the stopped deployment,
same-user native loopback MongoDB/Redis processes and their connected clients.
Only the exact selected databases and authentication namespace may be cleared;
registered-tenant destinations additionally require retained owner bindings.
Local MongoDB replica sets require verified source intent and a single loopback
writable member. Remote, ambiguous or unaccounted writers refuse execution.
Checks repeat before effects, but observations are not a continuous lock against
future clients: keep the disposable Local deployment in its controlled outage.
Source tests and a dry-run plan do not establish destructive qualification. See the
[exact maintenance preflight contract](tooling-governance-contracts.md#exact-local-reset-maintenance-preflight).

For installed-schema migration, use the existing topology service's read-only
`verifyMaintenanceOutage` helper. It rejects listening backend ports, recognized
runtime/supervisor processes and unavailable process inventory; it does not stop
writers or establish a distributed lock. See the
[outage evidence contract](README.md#maintenance-outage-evidence)
and the database-owned [operator procedure](../../../nDatabase/database/llm/contracts/installed-version-migration.md).

## Post-Reset Readiness


`project:post-reset-readiness` produces the support-safe evidence bundle to run
after a schema reset, server restart, import repair, or publication recovery. It
derives expected runtimes from the selected environment/server metadata and, in
`--live` mode, calls the secured BackOffice bootstrap contract used by Axis.
The live check selects Platform’s HTTPS listener from the same topology. It
requires certificate verification and rejects redirects before sending private
credentials to another listener.

```bash
npm exec -- nodics project:post-reset-readiness --environment=kickoffLocal --json
npm exec -- nodics project:post-reset-readiness --environment=kickoffLocal --live --access-token-file=/path/to/private/axis-access-token --json
```

`project:local-recovery-readiness` wraps the same canonical report and persists a
generated, redacted snapshot for local operators and support diagnostics:

```bash
npm exec -- nodics project:local-recovery-readiness --environment=kickoffLocal --json
npm exec -- nodics project:local-recovery-readiness --environment=kickoffLocal --live --access-token-file=/path/to/private/axis-access-token --json
```

The default snapshot path is
`envs/<environment>/generated/acceptance/local-recovery-readiness-snapshot.json`.
Generated snapshots are evidence artifacts, not source configuration. Custom
projects should not add their own recovery scripts for the same checks; extend
the owning framework/module readiness provider instead.

Local recovery exits `0` after producing the snapshot so interactive operators
can read the evidence instead of seeing a tooling failure. Automation that wants
readiness failures as process failures can add `--fail-on-not-ready`.

When `docker-local:acceptance` writes
`envs/<environment>/generated/acceptance/browser-validation-evidence.json`,
post-reset and local-recovery readiness auto-discover that file unless
`--browser-validation-evidence-file` is supplied.

Supply a private credential through `--access-token-file` or
`NODICS_BACKOFFICE_ACCESS_TOKEN`. The recovery and post-reset commands reject
access tokens passed in process arguments. Output is redacted and classified with operational states:
`READY`, `NEEDS_ATTENTION`, `NOT_READY`, `NOT_CONFIGURED`, `UNAUTHORIZED`,
`UNREACHABLE`, `SKIPPED`, and `FAILED`. Exit codes are stable for automation:
`0` ready, `1` needs attention/not ready, `2` unauthorized, `3` unreachable,
and `4` not configured. The machine-readable shape is defined by
`contracts/project-post-reset-readiness-report.schema.json`.

## Command Contract

Commands belong in `config/properties.js` under `tooling.commands`. A command definition should identify:

- command name;
- service handler;
- description;
- arguments/options;
- whether it can write files;
- validation behavior;
- expected output shape;
- override policy.

Later modules may add commands. Replacing an existing command handler requires explicit `$override.mode: 'replace'` so accidental shadowing does not silently change developer workflows.

## Extension Path

Projects extend tooling by:

- adding project tooling modules;
- contributing commands through layered properties;
- adding services under `src/service`;
- overriding specific service functions through the Nodics service merge model;
- adding command contract tests;
- documenting the workflow in README and LLM guidance.

Keep project-specific automation out of framework source unless it is a reusable Nodics platform capability.

## Tests

Run:

```bash
npm run llm:validate
npm run quality:docs
npm run structure:audit -- --fail
node nodics.foundation/modules/nTooling/test/toolingCommandOverride.test.js
node nodics.foundation/modules/nTooling/test/moduleStructure.test.js
node nodics.foundation/modules/nTooling/test/documentationNavigationQuality.test.js
node nodics.foundation/modules/nTooling/test/applicationDocumentationContract.test.js
node nodics.foundation/modules/nTooling/test/mcpReadOnlyGovernanceContract.test.js
```

The documentation quality gate enforces Framework source coverage.
`nodics.docs` validates governed documentation records and publication navigation.
Projects with a Markdown handbook can opt into a separate link check with
`tooling.documentationGovernance.navigation.enabled`. This check covers local
link targets, path case, reachability from the entry page, page continuation
and module README coverage. The optional Markdown defaults use `publicDocs`.
Project tooling modules under `modules` contribute in module-index order. The
selected project's properties override their navigation paths and required entry
points. An explicit `--governance` file continues to select a full external
policy for a single check.

## What To Avoid

Avoid:

- making runtime startup depend on development tooling;
- placing command configuration outside layered `properties.js`;
- hardcoding repository-specific paths when project home should be resolved;
- creating mutation tools that write by default without explicit approval;
- letting MCP become a hidden source of architecture or runtime configuration;
- bypassing governance tests after changing command behavior.

Commerce publication qualification reads the current manifest-listed operational
records and supports environment-owned per-domain Store/catalog context. See the
[module contract](README.md) for publication configuration and
checksum failure behavior.

Project clean/build use explicit server selection and startup metadata. Framework
validation derives runtime groups from workspaces and retains its own generated
server between gates. See [build targeting](README.md#project-and-repository-build-targeting).

Project command defaults contain reusable operations only. Application server
aliases are discovered from environment server package metadata, and named
customer acceptance journeys are discovered from conventional
`scripts/acceptance/*Service.mjs` files. Do not create a root
`nodics.project.json` or move these aliases into layered properties just to repeat
the project structure. The existing executor supplies project and framework
roots. Do not copy topology, release or configuration resolvers into the project.
Use `nodics project:validate --list-commands` to inspect Framework commands and
`nodics project:run <name>` for dispatch from the installed project. Installer
uses the existing Media command with `--scope=website` or `--scope=commerce`.
Each selects one active profile with an enabled owner manifest on WCMS Staged.
The independent `--manifest-modules` option remains available for explicit
module selections. Never combine selectors or infer publication permission.
The project documentation command validates the owning module’s release manifest
and its CMS records. They supply the page identities, channels and publication metadata. The generic data-manifest command refreshes only explicitly
declared development-baseline checksums; changed immutable releases fail before
any manifest write. Environment composition selects an explicit code or the sole
declared composition and reads only its declared environment variable.

Release descriptors are source-side capability intent metadata. A
`release.descriptor.json` file may live inside a versioned release root, but it
is not a data payload file and must not be treated as an imported record or a
runtime configuration source. Tooling may preserve or validate descriptor
shape, and future manifest generation may fold descriptor values into generated
manifest metadata, but descriptor authors should keep only safe fields such as
capability code, display name, type, group, extended capability, and business
outcome. Do not place secrets, endpoints, environment values, approval state, or
operator choices in descriptors.

Foundation exposes the existing project bridge as the installed `nodics` command.
Keep command normalization, registry dispatch and startup resolution framework-owned;
projects bind a compatible dependency and declare only optional aliases. See
[installed project command](README.md#installed-project-command).

The principle audit also protects the canonical
[final ownership, placement and scope review](../../../nSetup/llm/contracts/ai-coding-and-customization-contract.md#mandatory-ownership-placement-and-scope-review)
and its discovery links. A passing command does not certify completion of that
review; the implementation record must contain its own evidence and decision.

Qualification contracts cannot claim deployment evidence. Keep authored-source
ownership metadata accurate; follow the [tooling contract](README.md).

Topology generation declares only additional capabilities/providers in server activation lists. nConfig selects the environment/server/node from metadata. See the [existing tooling contract](README.md#minimal-generated-topology).

Reusable acceptance defaults are contributed under each capability's `tooling.acceptance`.
The existing non-runtime module discovery/static contribution reader merges framework
contributions by index; the selected project's descriptor and nConfig deployment
properties supply later deltas. No tooling default activates a runtime or executes
an operation. Resolve runtime choices by an explicit server or a unique semantic
`runtimeRole`, then reuse its declared endpoint and launch descriptor. Select an
enabled initialization profile by explicit code or a unique template match; missing
and ambiguous selections fail before acceptance operations. Keep actual customer
journey choices and deployment container/URL differences in their existing layers.

Profile owns the `bootstrapIdentity` bindings for its initial identity data. nAuth owns the runtime API-key binding and validates the effective bootstrap credentials. Customer-project validation rejects
direct administrator bootstrap literals in authored source; deployment layers
may bind or override values through governed configuration. Framework audit and
all other literal credential restrictions remain enforced; nAuth validates
effective strength.
