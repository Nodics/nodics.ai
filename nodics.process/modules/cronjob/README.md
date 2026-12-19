# cronjob

`cronjob` runs business work at a planned time or on an approved manual
request. A persisted job definition describes the schedule and execution
handler; a process-local scheduler executes only jobs assigned to its node for
the active tenant.

## Who Uses CronJob

| Persona or caller           | Typical workflow                                                          | Boundary                                                           |
| --------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Business operator           | Inspect, run, pause, resume, or stop an allowed job                       | Secured command routes and tenant-scoped permissions               |
| Module or scheduled process | Execute work against another module                                       | Tenant-bound internal token and target-module authorization        |
| Project developer           | Add a project-specific schedule and handler                               | Later module definitions, services, pipelines, events, and tests   |
| Platform operator           | Assign nodes, monitor runs, drain/restart processes, and recover failures | Environment/server/node configuration plus persisted CronJob state |
| BackOffice client           | Discover and invoke allowed CronJob operations                            | CronJob remains scheduler and route authority                      |

**Maturity: Production-ready capability.** Multi-node production scheduling
still requires project-owned topology, node monitoring, job idempotency,
operational alerting, and release validation. Node failover handlers exist, but
`nodePingableModules.cronjob.enabled` is disabled by default.

## Ownership And Boundaries

The module owns scheduled execution, lifecycle services, secured routes,
persistence schemas, pipelines, interceptors, events, initializer data, and
tests. It participates in the shared runtime lifecycle: drain stops new job
acquisition and process-owned schedules before connection shutdown, while
persisted definitions survive hard termination.

CronJob is owned and activated as a **module**, not as a server capability. A
server only hosts one or more active modules. `runOnNode` selects the normal
execution node and `tempNode` can represent temporary failover ownership; these
placement fields do not transfer module authority or create another registry.

CronJob owns its optional BackOffice catalogue declaration in `package.json`.
That declaration advertises discovery and navigation metadata only. CronJob
continues to protect and execute every operation, and its effective System
OpenAPI contract remains the route authority.

## Job Definition

A persisted definition describes:

- code, active state, tenant, schedule/trigger, start, and optional end;
- handler/service and job-detail behavior;
- normal node placement and temporary ownership where enabled;
- run-on-initialization behavior and priority;
- lifecycle state, last execution status, logs, and events;
- access, timeout, retry, failure, retention, and operational expectations.

Definitions and defaults come from active modules and layered configuration.
Project, environment, server, node, tenant, and runtime layers may override
allowed behavior. Customer-specific jobs belong in project modules; reusable
scheduler mechanics belong here. Do not edit generated files or rely on
startup side effects that create duplicate definitions.

## Execution And Ownership Model

See the [execution and ownership model](llm/contracts/README.md#execution-and-ownership-model) for exact admission, failure and recovery boundaries.

## Lifecycle Commands

See the [lifecycle commands](llm/contracts/README.md#lifecycle-commands) for exact admission, failure and recovery boundaries.

## Resilience And Recovery

- Graceful drain rejects new scheduler acquisition and stops process-owned
  schedules before connection shutdown.
- A saved `NEW` definition with Boolean `active: true` schedules a best-effort start for the original tenant and job code. Save acknowledgement precedes scheduler completion. A failed start is logged for inspection.
- Native startup rebuilds eligible local schedules from active tenant definitions after the lifecycle owner marks the node started. Drain cancels pending scheduler activation. Hosts without a ready hook use the existing Cronjob retry delay while startup can still progress.
  Creation and start behavior must remain idempotent and report partial failure.
- Distinguish handler failure, target timeout, node loss, invalid definition,
  and unknown completion. Retry only when the handler contract is safe.
- Prevent or explicitly govern overlapping execution. A process-local running
  flag cannot protect across nodes or after a crash.
- Persist safe execution evidence and provide quarantine, reconciliation,
  replay, or compensation for business-critical jobs.
- CronJob startup must not block unrelated module readiness indefinitely while
  waiting for Profile, BackOffice, NEMS, or a target module. Follow the shared
  bounded dependency and runtime lifecycle contracts.

## Security

Every lifecycle route requires authentication and the effective route/schema
authorization policy. Tenant context must constrain definition lookup and
execution. Jobs calling another module use governed internal credentials and
must satisfy that target module's permissions; human username/password login is
never a module-to-module credential flow.

An internal job may define `jobDetail.internal.timeoutMs`; CronJob passes that
bound to the existing nService module transport. Transport retry remains
governed by nService safety and idempotency rules rather than by a second
CronJob retry implementation.

Do not accept arbitrary service names, URLs, node identifiers, credentials, or
executable handlers from untrusted request data. Resolve approved definitions
from active-module source/configuration and preserve audit, redaction, and
secret-management boundaries.

## Performance And Observability

Set project limits for active jobs per tenant/node, trigger frequency,
concurrency, execution duration, payload size, log retention, and downstream
rate. Avoid unbounded tenant scans or large payloads retained in scheduler
memory.

Monitor scheduler readiness, pool size, due/started/completed/failed/skipped
runs, schedule delay, duration, retry, overlap denial, temporary ownership, node
handoff, downstream latency, and stale running state. Carry tenant, job code,
execution/correlation identity, trigger type, assigned node, attempt, and safe
outcome through logs and traces. Never record service tokens, credentials, or
sensitive business payloads.

## Verification And Release Evidence

Run `npm run test:suite -- --suite=cronjob`. For the modular reference stack,
also run `npm run acceptance:local:fresh` from the customer reference project
when Cron permissions, Process handoff, registry lifecycle, or Axis controls
change.

`acceptance:cronjob-execution --execute` is the Cron-owned live acceptance for
one reviewed schedule. `projectRuntimeAcceptance` resolves the PROCESS receiver
and reads its `cronJobExecution` selection from
`test/fixtures/acceptance/<environment>.json`. That selection identifies the
approved tenant, Enterprise, job and expression. The operator bearer stays in
`NODICS_CRONJOB_ACCEPTANCE_TOKEN`. The command requires a saved inactive draft,
performs the existing preview/confirmed activation journey, invokes the normal
one-time run API and waits for a fresh persisted `SUCCESS` result. It neither
creates a schedule nor calls the scheduled domain action directly. Source
eligibility and downstream delivery remain with their respective owners.

Every real job also needs positive, invalid definition, unauthorized,
cross-tenant, schedule-boundary, manual-run, duplicate/overlap, timeout, retry,
partial-failure, restart, drain, node-loss, node-return, downstream-recovery,
idempotency, reconciliation, integration, and regression tests. Multi-node and
external-provider claims require guarded live topology tests in the deployment
environment.

## Continue

- Inactive Process schedule drafts: [contract](llm/contracts/inactive-schedule-drafts.md)
  and [step-by-step guide](data/docs-v001/records/documentation/cronjobDocumentationRelease005ComponentData.js).
  Deployment-approved targets can be reviewed and inserted without scheduling.
  This optional command defaults off and never activates a job.
- Process capability family: [nodics.process](../../README.md)
- Profile and service identity: [profile](../../../nodics.platform/modules/profile/README.md)
- Messaging and events: [nEms](../../../nodics.foundation/modules/nEms/README.md)
- Runtime module lifecycle: [nService](../../../nodics.foundation/modules/nService/README.md)
- Capability maturity: [Provider And Capability Maturity Matrix](https://github.com/Nodics/nodics.docs)

Ordinary Core setup excludes the historical indexer. Its explicit release identity is `cronjob:core-v001@0.0.0` in the unreleased source. Its
indexer header uses the retired `dataConsumer` owner. Its two inactive jobs
use a fixed node and the legacy `POST /cronJobLog/search/index` target. Native Local Process has no Search
receiver for these jobs. Preserve the original release for inspection and
recovery. For a new schedule, use the reviewed target and inactive draft flow
with the intended tenant, Enterprise and executing node. [Schedule admission and approval](llm/contracts/inactive-schedule-drafts.md)

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

New job executions require fresh business activation and a current scoped runtime credential. Deactivation blocks new targets while admitted jobs retain their existing completion/recovery behavior.


## Business scheduler workspace

New schedules use the existing reviewed inactive-draft contract and explicitly
approved Cron target records. The Axis business workspace no longer supplies an active
demo definition, execution node or one-second timer. This changes no generic
Cron API, group, permission, target or activation default. Technical clients
remain independently owner-authorized; generic save is not a draft fallback.

Cron commands require `cronjob.lifecycle.manage`. BackOffice evaluates each action independently of view access. After an uncertain response, inspect the job and execution log. [Cron command contract](llm/contracts/README.md)

Cron supplies the standard labels. A project can override individual captions.
A verified administrator manages targets in Cron data through the approval and
revocation operations on the intended node.
`cronJobBusinessNavigation.test.js` composes actual BackOffice permission filtering
with existing secured routers. Axis client/action/page tests cover malformed
evidence and scope retirement. Actual scheduled firing and role journeys remain
separate live acceptance, not inferred from these source checks.

The documentation section identifies the selected guide release and the exact files
used to build it. Earlier versions remain available in the retained test fixtures.
Installation, approval and publication have separate owner operations. [Cron release manifest](data/manifest.json)

## Execution failure and overlap

Within one process, manual runs and timer ticks share the tenant/job wrapper. An overlapping manual run is rejected and an overlapping tick is skipped. Stop prevents new ticks while admitted work finishes. Inspect persisted start, end and status for the outcome. [Concurrency and recovery](llm/contracts/README.md)

Cronjob owns the draft and activation launch inputs with separate false defaults.
See [schedule admission](llm/contracts/inactive-schedule-drafts.md#admission-and-configuration).
Deployments select actual reviewed targets through the existing policy.

Cronjob contributes `data.dataReleases.contributionDefaults.cronjob.accessDefinitions` to eligible Init profiles. Explicit receiver contributions take precedence. nImport checks selection, tenant and destination before installation. [Receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults)

Project acceptance fixtures belong in testing. `projectRuntimeAcceptance` supplies them to the owner command with its environment bindings. The owner enforces approval, tenant and preflight checks. [Acceptance inputs](../../../nodics.foundation/modules/nTooling/llm/contracts/tooling-governance-contracts.md#acceptance-only-project-inputs)
