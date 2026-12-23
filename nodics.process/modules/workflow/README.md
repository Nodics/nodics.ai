# Workflow

## Documentation

The selected [Workflow CMS guides](data/docs-v001/records/documentation/workflowDocumentationRelease002ComponentData.js)
cover business tasks, scheduled automation, runtime operations and safe extension.

Workflow declares Axis help routes and anchors for human tasks and scheduled
triggers. Tests check links. Employee access still requires installation,
approval, authorization and Online publication.

`documentation@0.0.0` retains the 0.0.2 rights-based review and scheduled
command recovery corrections. Identities, routes, anchors and thirteen other
articles remain unchanged. Keep `docs-v001` canonical and 0.0.1 in fixtures.
Nineteen page and search targets remain Staged. Existing publications stand
until owners install, approve and publish replacements.

The private read-only `/operations/capabilities` API projects current native
trigger command admission, original-receipt inspection admission and the existing
opt-in recording policy. It reuses effective router security and exposure guards;
unavailable evidence never grants an action. See
[command capability projection](llm/contracts/README.md#native-command-capability-projection).

Human task lists support owner pagination and an actionable queue through the
existing secured task API. See [task queue pagination](llm/contracts/README.md#task-queue-pagination)
for filters, configuration, concurrency limits and operator recovery.

For [CMS approval](llm/contracts/workflow-runtime-governance.md#owner-review-discovery),
Workflow matches the deployed Staged callback and first-use identity to one
verified Init release. nImport installs a missing definition at the observed
catalogue version. Version drift blocks installation. Existing definitions remain unchanged.

Legacy publication decisions may retain `action: APPROVE|REJECT` when it agrees
with the stored approval boolean. Recovery validates the original completed task,
actor and pinned graph; the label never reaches the domain callback. Typed
approval contracts remain approved/reason-only. See the runtime governance
contract and `test/processCompletedDecisionRetry.test.js`.

Trigger create/update/archive/execute commands can record original acknowledgements
through the same opt-in private journal as tasks. Metadata writes are insert-only
or exact conditional transitions with acknowledged fresh readback. Original
receipt inspection never executes the trigger again. See
[trigger command receipts](llm/contracts/README.md#trigger-command-receipts).

Human task commands carrying an idempotency key use the existing native receipt
protocol when explicitly enabled for Workflow. The private original receipt is
inspectable without replay and remains separate from current task state. See
[task command receipts](llm/contracts/README.md#human-task-command-receipts).
Assignment also requires exact task CAS and uncached, acknowledged readback.

Create-only Process starts use a dedicated preSave retirement guard. It rejects
existing identities and private retirement markers while retaining exact scalar
insert constraints. Update/remove guards keep their atomic retirement predicate;
an `insertOnly` request option cannot select the save-hook behavior.

Approval eligibility is access-rights based: a requesting user with the required
permissions may also approve. There is no automatic same-user exclusion and no
login-name-based admin bypass. Human identity, tenant/enterprise scope, workflow
state, decision validity and actor audit remain enforced for every user.

Human task claims now use stored reviewer policy plus conditional write/readback;
completion binds the inspected assignee and instance/node. Only the current assignee may complete a claimed task. Existing Axis consumers
retain Process ownership. See the local contract for concurrency and cancellation
limits; the authored claim fixture is not installed-runtime acceptance.

Task completion/cancellation reject failed or non-acknowledged single-write
envelopes and require fresh generated-owner readback before audit or advancement.
Cancellation binds the inspected status/assignee/instance/node. Generic task and
instance cancellation reject published governed actor policies until a domain
cancellation contract exists. This safety restriction is not application withdrawal,
resubmission, expiry or a cross-owner transaction.

Source-owned retirement has a separate default-disabled internal route. It binds
the signed domain, saved context and exact closure, cancels one waiting governed
task before its instance, and permits same-command recovery. Completed decisions
and claimed remote actions are not stolen. Private mutation hooks protect
retirement evidence; see the owner contract. Fixtures are authored, not executed
installed-runtime acceptance.

Workflow is the first capability inside the `nodics.process` functional module group. It owns schemas, engine services, and APIs for governed business process definitions, publication, execution, and inspection.

Explicit instance-code retries preserve the original start identity and pinned
version. Completed starts return existing state; conflicting or interrupted
starts fail closed instead of executing nodes again. See the
[runtime authority contract](llm/contracts/README.md#remote-action-authority)
for recovery limits and focused tests.

Service-owned starts and immutable human-review actor policy use the same
lifecycle. They are opt-in and preserve domain ownership; see the
[service admission contract](llm/contracts/README.md#service-owned-starts-and-human-review).

Runtime ownership is organized internally without nested runtime modules:

- `src/schemas` owns workflow persistence models.
- `src/utils` owns lifecycle status vocabulary.
- `src/service` owns graph validation, lifecycle rules, and execution-ready process services.
- `src/router`, `src/controller`, and `src/facade` own secured HTTP routes and API projection.

Axis can render workflow screens from BackOffice capability metadata, but the backend remains the authority for process definitions, validation, versioning, and runtime behavior.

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

Remote actions use the existing allowlist and nService with scoped runtime identity. Process persists an expiring single-claim execution in its instance; the target claims authoritative context before mutation. Optional private attempt recording retains each execution across later actions and published versions, with strict acknowledgement and no uncertain replay. Completed task decisions and immutable versions are read-only through generic APIs. See `llm/contracts/README.md`; no domain HTTP implementation or new identity authority belongs in Process.

Editorial owns the two callbacks. `editorial.applyDecision` applies a completed review decision to its exact Editorial revision. `editorial.publishApproved` resumes an approved Editorial release through nPublish. Workflow resolves the Staged connection from the deployed Editorial owner. A deployment may supply an explicit connection override through `process.remoteActions.targets.editorial.connectionName`.

Cross-enterprise remote actions require a current adopted Workflow approval.
The authenticated human Enterprise and immutable instance context must match
the same approved code. The Process service credential keeps its original
deployment Enterprise. The target owner independently admits business actions.

## Module and publication routing

Remote actions specify the owning module and API, the connection and the required publication in `targetAuthority`. Credentials and execution require an admitted action on the matching receiver. [Remote action contracts](llm/contracts/README.md)

Dispatch uses existing nService/DMS module ownership resolution. It preserves the
exact POST API, single attempt, scoped runtime bearer, tenant and signed enterprise.
The current allowlist's module/API/target/publication selector is rechecked before
creating an expiring handle. Callbacks receive only instanceCode/executionCode;
claims still bind the stored action, source instance, deployment, completed task,
actor and decision. Claim CAS and terminal handle retirement remain mandatory.
No retries, automatic migrations or rewritten signed identity are introduced.

CMS declares its completed-task action and Staged destination in
`process.actionAdapters.definitions["cms.applyPublicationDecision"]`. Process
discovers that declaration on the selected Staged CMS owner and implements the
fixed `/publication/process/decision` transport. The existing optional
`process.publicationDecisionCallback.target` binding can select a different
connection or timeout. The target must resolve to Staged CMS. Publication
continues to require the exact stored task, human decision and owner receipt.

Operations inspection passes only allowed text filters to the generated
service. Keep `limit` in paging and preserve human scope. Reject incomplete,
negative or contradictory evidence. See `test/processInspectionPagination.test.js`.
Create and activate triggers separately. Neither operation schedules Cron work.

The current shipping source retains the 0.0.3 review that aligned thirteen Page search lifecycle fields with their Staged pages. Article bodies, PageMetadata, routes and navigation remain exact 0.0.2 bytes. The prior source selection is preserved under test fixtures; normal import and publication are required.

CMS approval diagnostics distinguish a recorded decision from its acknowledged callback, including completed rejection workflows. See [callback qualification](llm/contracts/workflow-runtime-governance.md#cms-decision-callback-qualification).

Rules review tasks may project `rulesReviewContext` version 1 from the stored instance and its pinned published Rules action. It contains only `owner: rulesApi`, `ruleSetCode` and numeric `draftRevision`. Persisted or caller-supplied descriptors are removed. Review content stays with Rules; task authority and decisions stay with Process. A successor contribution does not upgrade existing tasks.

Workflow contributes public labels from `src/service/localization/workflowMessages.json`.
Exclude records, permissions and internal errors. Submit English definitions,
Arabic proposals and scoped overrides through Localization draft, review,
approval and release. Loading publishes nothing. Preserve parameters,
authorization and uncertainty guidance.

nImport derives Workflow access from selected profile prerequisites. Receiver permissions still apply. [Receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults)

Cron and Workflow share the operational receiver. The domain declares its
action and published graph. Cron records target, Enterprise, graph version,
destination and schedule approval. Each timer occurrence starts one instance.
Process rechecks activation before claim. Stop on suspension, revocation or
destination changes. Inspect uncertain callback attempts before recovery.
Preserve historical action records.

## Recover a CMS review

Inspect the retained approval instance and its task first. Completed decisions continue through their original callback. A missing task can be recreated only on the same waiting human step with its retained definition version. An unavailable or ambiguous owner read holds recovery.

- [UTC wait calendar](llm/contracts/README.md#utc-wait-calendar). Validate one-shot timer deadlines in the graph and at runtime.

- [Waiting step inspection](llm/contracts/README.md#waiting-step-inspection). Require both native command authorizations and durable recording before offering a continuation in Axis.

## Review Workflow access

Axis can inspect a published review independently of the Enterprise picker.
The selected owner checks access to that definition or Enterprise on every
request. See [Workflow delegation inspection](llm/contracts/README.md#workflow-delegation-inspection).

## Eligible reviews and recovery

Workflow confirms eligible service starts on the current page. A retry operator can see recovery status without editing the receiver. See [Workflow delegation inspection](llm/contracts/README.md#workflow-delegation-inspection).
