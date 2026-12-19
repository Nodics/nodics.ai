# Testing And Release Contract

Use proportionate validation while preserving enterprise reliability.

## Layer-Aware Test Contracts

Report what the check actually exercised. Keep source and loader checks,
operator maintenance, live provider qualification and end-to-end journeys
separate. A local test with isolated ports cannot certify a live provider.
Record the exact revision and relevant runtime scope for release evidence.
Use the [change gates](../playbooks/change-gate-contract.md#verification-scope-contract)
to choose the required checks.

Nodics tests are contracts for the layer they validate.

- Platform invariant tests must pass in every valid Nodics project. They prove
  shared runtime behavior such as module loading, request pipelines, auth,
  schema loading, DAO operations, import/export, cache, events, topology, and
  generated-test execution.
- Framework default module tests validate the out-of-the-box contract delivered
  by Nodics modules. They may assert default schema fields, default routes,
  default permissions, default data, and default scenarios.
- Effective project tests validate the active project contract after project,
  environment, server, node, tenant, customer, and runtime overrides are
  applied. They should reuse Nodics test engines and generators, but fixtures
  and assertions must come from the effective active schema/router/service
  contract, not from stale framework defaults.

If a default module schema contains properties `x`, `y`, and `z`, and a
customer project intentionally removes `z` through a later-layer schema
override, the project should not hand-edit the framework test or copy the whole
test suite. The project must regenerate or contribute project-owned tests that
use the effective schema containing `x` and `y`. The framework default test
continues to prove the default framework contract; the project effective test
proves the customized contract.

AI tools and developers must not "fix" a failing default generated test by
editing generated files or deleting framework assertions. First identify which
contract is under test:

- If a platform invariant fails, investigate shared Nodics runtime behavior.
- If a default module contract fails while default modules are active,
  investigate framework module behavior.
- If a customized project contract differs intentionally, regenerate or extend
  project-owned effective-contract tests from the active definitions.
- If compatibility with the default framework contract is required, run that as
  an explicit compatibility suite and report intentional project deviations as
  not applicable or overridden, not as silent failures.

## Ownership Language In Tests And Acceptance

Test names, helper names, assertion messages, logs, documentation snippets, and
acceptance summaries must describe ownership accurately. A test can accidentally
teach the wrong architecture even when its assertions are technically correct.

Use this rule:

- the owning framework module tests its own default contract;
- the owning customer/project module tests its own customization contract;
- an application, frontend, reference project, environment, or server
  acceptance test verifies that the effective runtime can observe, consume, or
  compose another module's public contract;
- a consumer or reference project must not name its check as if it owns the
  provider module's contract.

For example, a reference customer project may verify that the local WCMS server
exposes a catalog-first Designer authoring model. It must not call that a
Kickoff CMS Designer authoring check. The correct language is
"reference runtime observes the WCMS-owned Designer authoring model" or
"effective local stack can consume the WCMS Designer contract." This preserves
the distinction between ownership, consumption, composition, and acceptance.

For active development:

- Run focused tests for the module or behavior changed.
- Run syntax or contract checks when touching shared runtime paths.
- Regenerate and validate LLM context when changing module structure,
  documentation, or AI guidance.

Before commit or release:

- Run the relevant module test suite.
- Run `npm run ai:validate`.
- Run `npm run llm:validate`.
- Run `npm run quality:docs`.
- Run `npm run release:check` to print the clean-checkout release gate and use
  `npm run release:check -- --execute` or
  `npm run release:check -- --execute --full` for release-candidate evidence.
- Run broader/full checks when shared runtime behavior, security, persistence,
  cache, auth, schema, router, or generated artifacts are affected.

When clean/build targets the non-runtime `nodics.ai` repository root, nTooling
must materialize an ephemeral composition outside framework source that extends
every standard runtime product group. It must be removed after the lifecycle
command and must never become a production server, customer-project authority,
or committed environment topology. Project-targeted clean/build continues to
use the project's effective server composition.

## Production Operating Evidence

Release evidence must include the production operating model when a change
affects startup, topology, health, readiness, shutdown, observability, secrets,
audit retention, backup/restore, rollback, diagnostics, or support surfaces.

Health endpoints follow this split:

- liveness is low-disclosure and may be unauthenticated for orchestrators;
- readiness has a low-disclosure public probe for orchestration; detailed
  readiness is secured, topology-gated, sanitized, and project-extensible.

Distributed validation must describe results in terms of active modules and
runtime instances. Server configurations are test compositions and coordinate
sources, not the capability unit. Registration tests must cover API and non-API
modules, multiple instances of one module, identity mismatch, lease expiry,
restart reconciliation, and authorized client filtering.

For module registration changes, the modular topology gate must inspect
observed registry state through a test-only mechanism, wait for asynchronous
reconciliation, and restart at least one runtime process. It must prove the old
runtime identity is removed or expires and the replacement identity registers;
it must not expose a production test or bypass route.

Catalogue and bootstrap changes must test source-schema reuse in OpenAPI,
unknown-field rejection, secret-field rejection, module-owned metadata,
permission filtering, compatible/degraded/incompatible negotiation, sanitized
auditing, and the absence of named-environment coupling.

BackOffice capability discovery changes must additionally test source-owner
filtering, safe URL construction, timeout and response bounds, deterministic
hashing, all change classifications, preservation of the last safe snapshot,
authorized provider selection, fallback behavior, and asynchronous registration.

Durable BackOffice contract-history changes must additionally test generated
persistence integration, immutable/idempotent observations, automatic safe
activation, pending breaking candidates, action-specific route authorization,
invalid coordinates and bounds, stale and concurrent pointer revisions,
interrupted state-write reconciliation, rejection, rollback restrictions,
retention protection, sanitized diagnostics, repository restart recovery, and
modular runtime discovery. The modular gate must restart BackOffice and preserve
the active contract hash and activation revision across process-cache recovery.

BackOffice availability changes must test exact-origin public readiness,
timeouts and response bounds, deduplication by runtime instance, freshness,
failure isolation, all aggregate states, lease removal, sanitized diagnostics,
fallback provider selection, and module and BackOffice restart reconciliation.

Availability telemetry changes must additionally test transition and recovery
events, unchanged-state suppression, initial-state policy, publisher failure
isolation, redaction, stable failure codes, counters, and duration boundaries.

BackOffice registry administration changes must test action-specific route
permissions, bounded filters and pagination, invalid states and coordinates,
sanitized detail, missing-module refresh rejection, observer reuse, audit,
OpenAPI, and modular topology behavior.

Distributed registry retention changes must test stale-scan renewal races,
matching conditional deletion, unsupported atomic providers, replica
visibility, ephemeral cache reconciliation, durable-history protection,
sanitized auditing, restart recovery, and modular topology behavior.

BackOffice administrative security changes must test human success, service
identity rejection, missing principals, cross-tenant requests, action-specific
permissions, refresh rate boundaries, independent principals, idempotent replay
and in-flight deduplication, bounded state, audit correlation/redaction,
topology, and regression behavior.

BackOffice performance changes must test bounded registration batches,
asynchronous observer scheduling, large lease inventory, bounded store scans and
result pages, one probe per runtime, active and queued probe ceilings, overflow
cleanup, failure backoff, idempotent refresh collapse, sanitized evidence,
topology, and regression behavior.

BackOffice deployment-readiness changes must test configuration invariants,
required readiness contribution, READY/DEGRADED/NOT_READY classification,
stable alert thresholds, distributed-store requirement overrides, provider
loss/recovery, sanitized diagnostics, release documentation, rollback guidance,
topology, and regression behavior.

When adding a provider or server/node responsibility, add or update readiness
checks through the owning module or a later project module. Do not expose
credentials, provider URLs, private file paths, tenant data, or raw diagnostics
from health responses.

Full validation should happen at commit/release gates or periodic checkpoints,
not after every tiny edit, so Nodics remains practical for AI-assisted
development without sacrificing quality.

## Git verification and promotion

The [eight change principles](nodics-principles.md#verification-before-push-and-promotion) apply across Framework, customer, accelerator, workspace and installer repositories. Existing module and repository owners retain their tests and data. No Git or CI settings belong in runtime properties.

Before editing, identify the affected consumers and the evidence each owner needs. Include an impact and verification note in the change record. When a dependency changes, test the APIs used by the owner and check the production graph. When an owner changes, replace stale fixtures and verify delegation, explicit denials and negative cases. Retain real failure behavior.

### Developer setup

From a trusted Framework checkout with dependencies installed, run the following once per repository, including Framework itself. Use an absolute checkout root. Repeat after moving Framework. A clone does not inherit local hooks. Integrate manually if a custom hook already exists.

```sh
npm run release:check -- --install-hook --repository=/absolute/path/to/repository
```

The checkout-local pre-push hook calls nTooling. It checks each outgoing commit once in a disposable checkout, including unpushed history at the proposed tip. It reads the repository's verification workflow, runs the applicable commands on a supported local Node version and fails on missing prerequisites. Keep the referenced sibling repositories fetched. The local reference-project check uses the Native selection and its committed Framework pin. GitHub runs the full declared matrix. A local check cannot substitute for a GitHub result. Never run these checks on untrusted code with privileged credentials.

### Promotion

Push development first. Check every job for its exact commit. Reuse its successful push workflow when fast-forwarding master in a separate push. nTooling verifies the latest run for that workflow, branch and SHA through the public GitHub API and rechecks the remote development head. The hosted master rule requires the GitHub Actions check `Nodics development verified` and denies force pushes and deletion. The check only carries this name on a development push and requires every matrix job. Branch protection is configured separately on the GitHub repository. Local hooks can be bypassed or missing on other clones. Server checks bind a successful commit, while the local hook also checks that it is still the latest development head.

Locked repositories run a weekly production audit on the default branch. Treat a new report as a dependency-owner task even without a push. Do not use a scheduled, manually dispatched or PR result as development evidence. Keep release qualification, E2E and deployment decisions separate.
