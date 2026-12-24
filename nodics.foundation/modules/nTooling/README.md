# nTooling

The [source checks](llm/contracts/tooling-governance-contracts.md#source-checks)
cover module placement, documentation and customizable exports before promotion.
Run them without launching a server.

To [review remote modules](llm/contracts/tooling-governance-contracts.md#remote-module-review),
run `npm exec -- nodics project:validate --environment=qa --remote-modules`
from your project with your environment name. The report separates current
requests from discovered targets and leaves all access decisions unchanged.

The independent `docs-ntooling` selection and the full library read this module’s `documentation@0.0.0`. The Native Local quick-start guide covers trusted HTTPS, the seven backend runtimes and separate frontend launch. Historical review fixtures preserve earlier compositions.

Project validation and the design-principle audit enforce
[reference demo ownership](llm/contracts/tooling-governance-contracts.md#reference-demo-ownership)
for explicitly marked packages without evaluating their JavaScript.

nTooling owns shared dispatch, generation, topology and qualification tooling.
Each capability or accelerator owns its standard operations. Partners can add
commands in their own modules and project-only journeys in their applications.
See [adding a retailer check](llm/examples/README.md#adding-a-retailer-check)
and [partner extension boundaries](../nSetup/llm/contracts/customer-project-mode-contract.md#partner-extension-and-script-ownership).

[Application Builder](llm/contracts/application-builder.md#authorities)
offers Commerce and Apparel starters with explicit customer and frontend roots.
A customer may select its own presets and storefront choices in package metadata.
Builder derives routine qualification targets from the [project command registry](src/service/command/defaultProjectCommandService.js).
Projects can use [named offline selections](llm/contracts/application-builder.md#project-qualification-discovery)
in the existing test runner.
See [starter and customization examples](llm/examples/application-builder.md#customer-declarations).

Commands and imports remain inert until explicitly executed. Preserve owner-contributed canonical acceptance gates, isolated runtime cleanup and the separation between static evidence and deployment qualification.

`acceptance:write-recovery-resilience` composes project-selected canonical owner
commands with project checkpoint adapters. It requires explicit operation,
fault-injection and restart approvals, executes each uncertain write once, and
uses the same stable operation key for bounded restart reconciliation. See the
[acceptance contract](llm/contracts/write-recovery-resilience-acceptance.md).

The design-principle audit also protects the nSetup
[default ownership gate](../nSetup/llm/contracts/customer-config-classification-contract.md#mandatory-default-ownership-gate)
and its coding/review discovery links. This checks contract integrity, not the
semantic ownership of every property; consumer review and effective-configuration
regressions remain mandatory before closing a refactor.

Documentation `referenceCatalogues` validates explicit canonical cross-pack links
without importing the targets. `includes` alone selects import composition.
See [reference declaration](llm/examples/documentation-reference-catalogues.md).
Documentation source checks also validate CMS route delivery states against the
CMS-owned enum. Documentation lifecycle `STAGED` is not a route delivery state;
unpublished source routes use `DRAFT`. This source check does not import, approve
or establish Online readiness.

Detailed material is preserved in the adjacent [implementation and operations guide](llm/contracts/tooling-operations-guide.md). This README is the discovery index, not a replacement authority or evidence that runtime qualification passed.

Read [owner guidance](AGENTS.md) before changing behavior. Customize through the established later-loaded configuration, services, providers, schemas and runtime layers described in the guide; do not copy framework owners or bypass their invariants. Verification commands and their limits are retained in the guide. This documentation-only reorganization runs no behavioral tests or operations.

## Read-only topology checks

From the Framework root, run `npm run test:topology:consolidated -- --project=/path/to/project --environment=qa --server=allInOne` for one supervised server. For a modular deployment, use `npm run test:topology:modular -- --project=/path/to/project --environment=qa --server=identity,commerce` with the selected servers in dependency order. The names in these examples are placeholders. An existing environment `test.runtimeTopology` selection supplies the server names when the operator omits `--server`.

The shorter `npm run test:topology` command uses the consolidated check. Both commands check nSystem readiness and the selected servers’ declared read-only probes, and fail on unknown servers, an unowned supervisor or an unavailable child. Start the target explicitly through its topology command before running the smoke check. Signed business journeys, restarts and recovery have separate acceptance commands and evidence.

## Capability

See [Capability](llm/contracts/tooling-operations-guide.md#capability).

## Local Runtime Isolation

See [Local Runtime Isolation](llm/contracts/tooling-operations-guide.md#local-runtime-isolation).

## Maintenance Outage

See [Maintenance Outage](llm/contracts/tooling-operations-guide.md#maintenance-outage).
Maintenance awaits the configuration owner's asynchronous projection, which loads
effective maintenance services once. Caller registries remain scoped until both
projection and inspection settle, including rejection; no provider initialization
or runtime startup is admitted by this loading step.
The existing offline reset command accepts an optional exact physical search
scope. Its [admission contract](llm/contracts/tooling-governance-contracts.md#optional-physical-search-scope)
preserves owner boundaries, dry-run and independently observed host exclusion.
Registered tenant planning selects only retained runtime bindings, including for
partially prepared tenants. It validates every retained scope and channel and
refuses incomplete coverage; an unbound runtime contributes no derived target.

## Post-Reset Readiness

See [Post-Reset Readiness](llm/contracts/tooling-operations-guide.md#post-reset-readiness).

## Command Contract

The [project release contract](llm/contracts/tooling-governance-contracts.md#project-release-checks)
covers checkout selection, available container commands and shared startup
behavior. Inspect `release:check` without execution before authorizing its gate.

See [Command Contract](llm/contracts/tooling-operations-guide.md#command-contract).

## Extension Path

See [Extension Path](llm/contracts/tooling-operations-guide.md#extension-path).

## Tests

See [Tests](llm/contracts/tooling-operations-guide.md#tests).

## What To Avoid

See [What To Avoid](llm/contracts/tooling-operations-guide.md#what-to-avoid).

Configuration projection uses nConfig's canonical owner. Direct asynchronous
resolution and the tooling CLI entry wait for the completed graph; the isolated
read adapter remains synchronous. The CLI emits no graph on projection failure.
`test/projectConfigurationHarness.test.js` protects that sequencing and delegation.


Configuration source checks reject literal credential-map values as well as
bootstrap/authentication secrets. Browser-validation defaults remain with nTooling;
backend readiness uses API evidence independently of frontend availability.
Reference artwork remains in the consumed application profile, not a global alias.

Local topology defaults each runtime readiness deadline to 90 seconds in the Framework owner. An actual environment server may intentionally size `nodics.runtimeTooling.readinessTimeoutMs` as a positive safe integer in milliseconds; this changes only the bounded startup wait, never nSystem readiness, terminal registration refusal, ownership or startup rollback. See the topology contract.

Full source promotion uses `npm run release:check -- --execute --full`. The
Framework-owned gate includes the documentation package's complete source,
semantic-evidence, coverage and hardening checks. Any refusal blocks qualification.
Downstream project qualification and live owner acceptance remain separate.

The shared API acceptance client sends credentials and operation bodies to the selected receiver’s configured HTTPS listener. Trust its certificate in the Node process running acceptance. The client refuses redirects and reports the HTTP status and the receiver’s typed failure code. Public readiness probes can use the ordinary listener. The eWaste ownership runner checks its private capture qualification and exact Native loopback address before using its existing local transport exception.

Acceptance commands read optional project testing inputs through the existing
projectRuntimeAcceptance API. Scenario data and environment receipts remain
in the project testing directory. Pass the same launch environment to topology,
receiver configuration and testing inputs so the command sees the selected
deployment. Framework modules own the capability defaults and assertions.
See [input ownership and CLI adoption](llm/contracts/tooling-governance-contracts.md#acceptance-only-project-inputs).

The reference ownership gate keeps reviewed observation envelopes and catalogue
evidence outside config. Properties may select nPublish's existing four scalar
plan-reference fields; they do not own observation defaults or receiver enablement.
See [reference ownership](llm/contracts/tooling-governance-contracts.md#reference-demo-ownership).

## Interpreting build and recovery evidence

Topology status reports the latest two build attempts for the selected runtime and the byte ranges in its private build log. A changed build manifest or a different running build invalidates the previous match. Inspect an interrupted attempt before restarting. A successful build still needs its own runtime check.

Fresh and retained runs can be compared only when both commands succeeded once on unchanged clean Framework and project commits. The comparison never triggers a reset. Browser evidence has its own lifecycle and must match the selected project, environment, run and freshness window.

## Repository pre-push checks

From the Framework root run `npm run release:check -- --install-hook --repository=/absolute/path/to/checkout` once for each contributing Git checkout. This command refuses to overwrite custom hooks. Read [Git verification and promotion](../nSetup/llm/contracts/testing-and-release-contract.md#git-verification-and-promotion) before changing workflow steps, remotes or branch rules. A local clean run and an exact GitHub development success serve different purposes.

For a source-only pack that formerly shared its parent database, see
[offline duplicate retirement](llm/contracts/offline-maintenance.md#retiring-a-duplicate-content-binding).
Keep the operator selection exact and compare the dry-run inventory before execution.
