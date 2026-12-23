# Workflow Agent Guide

Task queues must page through the generated task service with the original tenant
and authenticated context. Keep page-size defaults in Workflow properties, stable
dueAt/code ordering, owner count metadata, and the existing decision projection.
Never restore page-one-only queues or client status-list merging. See the
task queue pagination contract in `llm/contracts/README.md` and
`test/processInspectionPagination.test.js`.

CMS publication starts must retain the native employee proof through the fixed private Process entry. Validate the declared Staged owner and exact employee scope before first-use installation, a new protected task or a successor repair. Preserve each existing task’s published version and the independent reviewer permission. See the workflow runtime governance contract and `test/processCmsEmployeeStart.test.js`.

Discover CMS approval only for the selected Staged callback. Match the fixed
first-use identity to one verified owner Init release. Keep discovery separate
from installation and employee approval. See [owner review discovery](llm/contracts/workflow-runtime-governance.md#owner-review-discovery).

The CMS approval lazy installer selects its exact contribution version from the
existing nImport catalogue and passes that observed version to execution. Never
hard-code release pins or bypass drift checks; existing definitions are not
reinstalled. Cover fresh bootstrap and later release versions in the approval test.

Approval is access-rights based. The requesting human may also claim and approve
when the current tenant, enterprise and required permissions allow it. Do not
restore a same-user exclusion or special-case the login name `admin`. Keep native
requester provenance, decision actor, immutable workflow identity and audit checks.
See `llm/contracts/workflow-runtime-governance.md#public-task-decision-projection`.

CMS task review evidence adapts the current approval start contract's siteCode
through the shared bounded reviewContext validator. Preserve exact published
pins and the unique CMS applyPublicationDecision action; never rewrite pending
context, mint decision authority or infer a requester/release from the reader.

Keyed trigger commands reuse `DefaultProcessTriggerCommandReceiptService` and
the same private Process command journal as tasks. Trigger creation is insert-only;
update/archive require exact observed-state CAS, acknowledged single match and
fresh readback before success. Preserve explicit native manage/execute grants,
original inputs and no uncertain replay. Trigger metadata does not own scheduling.

Keyed human task mutations use `DefaultProcessTaskCommandReceiptService` and the
existing nDatabase original-command journal. Never silently drop a malformed key,
infer an original acknowledgement from current task state or replay a decision.
Unkeyed native behavior remains unchanged. Assignment, like claim/completion and
cancellation, needs exact current task CAS and acknowledged uncached readback.
Receipt inspection rechecks the native command permission and original actor scope;
new-recording shutdown must not enable replay or remove authorized inspection.

ATTEMPTS history may include an exact validated `instanceCode`. Bind it in the
generated query and reject any returned row outside that identity. This narrows
inspection only; it never authorizes start, claim or retry. Legacy history rejects
this filter rather than silently ignoring it.

Remote target history is bounded and service-token-only. Legacy mode reads the
latest action per instance; ATTEMPTS mode reads private Process-owned execution
evidence across pinned versions, without backfill. Bind module and deployment scope before
querying, reject missing persistence acknowledgements and never claim or replay
an action during a read. Generated services require `pageSize`/`pageNumber`, not
raw database `limit`/`skip`. Recorded actions require exact begin/claim/terminal
acknowledgements. Never overwrite expired active handles or resend a recorded
terminal action on the same instance. The instance CAS remains execution authority;
history is a conservative projection, not a recovery credential. Run both remote
adapter and inspection tests. Read the recorded lifecycle in `llm/contracts/README.md`.

Lifecycle fixtures must return generated-service success envelopes and exact
mutation counts, including rejection of missing or zero-write acknowledgements.
Do not bypass persistence checks to preserve an obsolete in-memory fixture.

Source-owned review retirement is separately default-disabled. Preserve signed
source/context ownership, exact task/instance CAS, private marker admission and
same-closure recovery. Never steal remote actions or cancel a completed competing
decision. Generic persistence fences retired records; activation and cross-owner
acceptance remain separate. See the source-owned retirement contract.
Historical source attempts retain their original context/instance; Process never
selects application history. A completed task is a read-only competing outcome
even after instance advancement. Preserve immutable execution identity and reject
generic upserts/update pipelines that evade retirement fences.

Service-owned starts require an exact retained adoption or an explicit Workflow
control for the published owner review on the authenticated receiver. Cross-Enterprise
dispatch is managed separately per business Enterprise. Preserve existing limits,
revocations and the revision bound to a new single-use claim. Service starts remain
scoped to the published domain owner/version. Preserve existing start/replay and
immutable task actor policy; never substitute human credentials for a service
principal. See `llm/contracts/README.md#service-owned-starts-and-human-review`.

Use nConfig's selected capability metadata and module property reader for
Workflow action declarations. Discovery depends on the declared publication and
unique receiver in the current deployment. Validate executed actions against the
signed Workflow approval, exact workflow node and existing human or service
authority. A governed-only adapter requires its separately approved receiver.
See `llm/contracts/README.md` for historical approval replay.

Preserve create-only start persistence and exact original-input replay evidence.
The trusted preSave hook must retain exact insert-only identity constraints;
do not append update-only retirement predicates to atomic creation. Update/remove
hooks always retain their retirement fence even if input includes insertOnly.
Never re-enter nodes on start retry or infer start identity from mutable context.
Incomplete or historical unverified starts require inspection, not overwrite.
Claim responses bind the stored definition/version as well as the execution.

Definition contribution owner changes require the exact provenance adoption
contract in `llm/contracts/README.md`. Never relabel installed history, accept
request-supplied transition authority or overwrite immutable versions. Domain
authoring and customer reviewer policy remain separate from Process installation.

## Inheritance

- Follow the repository AGENTS contract: `../../../AGENTS.md`.
- Follow global AI/development guidance from `../../../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`.
- Follow the process group contract: `../../AGENTS.md`.

## Module Work Rules

Workflow is a capability module inside `nodics.process`. Keep the internal split clear without creating nested runtime modules:

- place schemas and status definitions in `src/schemas` and `src/utils`;
- place validation, lifecycle, and runtime engine services in `src/service`;
- place routers, controllers, facades, and API projections in `src/router`, `src/controller`, and `src/facade`.

Do not place runtime code directly under `nodics.process/src`. The process group root is for composition and contracts only. Concrete defaults belong to the implementing child module, including shared Workflow action-adapter, designer and definition-installer mechanics.

Do not move or duplicate `nbpm` from Core without a dedicated migration plan and compatibility test.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Starting a new process instance requires the existing registration agent's fresh
workflow activation state and validated local runtime identity. Preserve the
caller's authorization/audit context. Existing instances retain their completion,
cancellation and recovery contract after business deactivation; definition and
incident management do not silently start new instances.

nRouter supplies the shared category `moduleInternal`.
This module also contributes category policy through its own `config/properties.js`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

Remote actions use the existing allowlist and nService with scoped runtime identity. Process persists an expiring single-claim execution in its instance; the target claims authoritative context before mutation. Completed task decisions and immutable versions are read-only through generic APIs. See `llm/contracts/README.md`; no domain HTTP implementation or new identity authority belongs in Process.

Workflow owns process.actionAdapters, process.designer and the PROCESS_DEFINITION
installer contribution. Child-only compositions inherit them without loading
group defaults. Action allowlists and approval/activation gates remain explicit.

Action completion audit may retain only an optional static diagnosticCode of
1..64 characters, leading uppercase ASCII letter then only uppercase letters,
digits or underscores. Invalid codes are omitted;
never copy adapter output, messages, IDs or raw errors. Keep this projection
generic without domain imports and preserve `test/processActionDiagnosticAudit.test.js`.

Remote action routing uses moduleName plus explicit targetAuthority.publication
and optional exact server/environment pins through nService/DMS. Reject retired
runtimeRole selectors before issuing a handle. Keep immutable version/API binding,
original signed runtime scope, completed task evidence and one-use claim CAS.
The separate CMS decision callback retains its exact API/payload and requires
explicit STAGED; never infer WCMS_STAGED or migrate stored workflow evidence.

nImport derives this module's Init access selection from exact prerequisites of eligible access profiles.
Explicit receiver selections take precedence. Installation still checks the release, tenant, destination and actor.
[Receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

## Scheduled firing identity

Follow the [owner contract](llm/contracts/README.md#scheduled-firing-identity). Validate the Cron service principal, deployment instance, job, Enterprise and trigger on both sides of asynchronous owner reads.

- [Action attempt identity](llm/contracts/README.md#action-attempt-identity). Compare the action key and recorded owner scope in the conditional attempt update.

- [UTC wait calendar](llm/contracts/README.md#utc-wait-calendar). Validate one-shot timer deadlines in the graph and at runtime.

- [Waiting step inspection](llm/contracts/README.md#waiting-step-inspection). Require both native command authorizations and durable recording before offering a continuation in Axis.
