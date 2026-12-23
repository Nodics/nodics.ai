# workflow AI Contracts

Follow the [Workflow sequence](README.md#manual-and-automatic-steps).
Use the recorded task for continuation. Check independent execution separately.

## Outbound module selection

Use [active receiver actions](../../src/service/operation/defaultProcessActionAdapterRegistryService.js)
on each selected capability in its own publication. Match the action key,
owner, trigger, callback and each effective replica. A completed task, a
scheduled firing and the Staged CMS bridge each have their own admission
rules. Project only the operations used for these duties. A separately
permissioned scheduled subject may require a reverse claim. It cannot add a
forward destination on its own. A governed action still needs its owner
decision. A route or an installed module cannot grant access.

Sort discovered targets by module and operation code. Framework derives the
signed module and permission lists from the approved scope. Never maintain
a central owner list or assign positions in owner declarations. Preserve
workflow step order, callback identity and recorded decisions. Check the
actor, Enterprise, task and current Profile assignment again at execution.
Revocations retain precedence.

### Reverse claims

A completed Profile application review may still need a claim when the
receiver stops admitting new starts. Check the enabled review connection,
the exact owner action, its callback and every replica. Claiming cannot add
a forward destination, a start duty or an employee permission. Retirement
has its own qualification. Keep Knowledge refresh subject to its existing
owner decision and current assignment. A governed action alone cannot
enroll a service. Keep Editorial review and scheduled execution independent
and carry any explicit server and environment pins to the Process receiver.

## Completed Decision Action Recovery

Local adapters selected with `requiresCompletedTask: true` recover their execution
through `completedDecisionExecution`. CMS's existing publication callback selects
this contract. Both first delivery and explicit incident retry read the original
completed task, rather than trusting the transient completion/retry body.
Fresh acknowledged instance/task reads, the pinned definition/version and a unique
TASK predecessor through DECISION-only edges are mandatory. The stored decision
must actually select the failed ACTION. Missing, ambiguous, cancelled, malformed
or wrong-instance task evidence rejects; historical tasks are not selected by age.
The original decision actor/time and saved instance context remain separate from
the currently authenticated recovery operator. No old bearer is persisted or
impersonated, no new approval is issued, and retry never overwrites the task.
Later-layer adapters preserve this evidence contract and existing permission,
allowlist, incident-attempt CAS and domain revision/idempotency checks. This fixes
decision transport recovery, not cross-record retry atomicity or target activation.

Legacy completed approval tasks may retain a descriptive `outcome` string
(nonblank, at most 256 characters), including the existing documentation
dashboard decision shape. It is read only from the original completed task,
never the retry body. `approved`, reason, actor/time and pinned graph-path proof
remain mandatory; outcome alone cannot authorize a callback. Unknown fields,
malformed or oversized outcomes refuse. Published typed approval contracts remain
approved/reason-only and do not admit this legacy field. The CMS callback forwards
only its existing approved/reason and source-binding DTO, not outcome metadata.
`processCompletedDecisionRetry.test.js` composes first task completion, action
registry and callback as well as retained incident recovery with the immutable
stored decision; isolated owner records are not live publication evidence.

## Confirmed Task Transitions And Governed Cancellation

Completion and cancellation require a SUC\_ generated envelope with no explicit
error/failure, acknowledged:true and exactly one affected task. Fresh readback
uses the existing task owner with item caching disabled and rejects failed,
missing or multiple records. Completion compares stored decision, actor, timestamp,
status, assignee and instance/node before audit and advancement. Cancellation CAS
includes inspected status, assignee and instance/node, then confirms the stored
actor/reason/timestamp before audit. The returned task is the saved owner record.
Claim also uses the fresh readback helper. An uncertain response requires explicit
inspection; no mutation or advancement is automatically replayed.

Generic task cancellation rejects any retained published actorPolicy; generic
instance cancellation rejects actor policies anywhere in the pinned version.
Review permission is not application-withdrawal or cancellation authority. A domain
cancellation/expiry/resubmission contract must coordinate source decisions and
Process execution first. For other instances, the open-task cleanup can change zero or many tasks.
Require one unambiguous bulk reply with equal matched and modified counts,
no write failures and a fresh empty open queue before the cancellation audit.
Other instance cancellation retains its existing partial
cleanup limitations; these guards do not certify instance/task atomicity, prevent
every completion/cancellation race or implement a new domain lifecycle.

Customize exported transition/readback methods through the existing Workflow
module hierarchy, retaining exact owner acknowledgements, original tenant/caller,
fresh reads and governed-cancellation refusal. No Process engine goes into Kickoff.
`processTaskTransitionAcknowledgement.test.js` is authored for the joint session;
it is not installed provider, recovery or cross-owner acceptance evidence.

## Conditional Human Task Claims

Claim resolves the stored definition/version/node and published actor policy before
writing. Governed reviewer tasks enforce enterprise/permission admission and
cannot claim for another assignee; use the separate assignment operation where
permitted. Claim CAS includes original status, instance, node and assignee, requires
one acknowledged write, then rereads stored claim before audit/success. Completion
also binds inspected assignee/instance/node. A failed claim cannot return a locally
fabricated claimed task. This is not atomic instance cancellation/task completion;
that cross-record lifecycle remains unqualified. Existing Axis Process task consumers
continue through owning APIs. New fixture is authored, not executed acceptance.

This folder contains workflow capability contracts inside `nodics.process`.

## Contribution provenance and adoption

Domain modules author generic definitions; Workflow installs them through
`DefaultProcessDefinitionContributionService` and the existing definition
lifecycle. nImport remains the release qualification, selection and installation
authority. Never edit an already released payload or its manifest to transfer
ownership. A release checksum identifies the source bytes; each published
Process version separately records its effective graph and source provenance.

`planContribution(request)` is a read-only internal service operation on an
nImport-qualified `request.contribution`. It returns CREATE, CURRENT, RETAIN,
UPDATE or FORWARD per definition. It neither approves nor installs a release.
`installContribution` preflights the complete release and rechecks each definition
before mutation. This is not a cross-definition transaction; use nImport's
serialized installation/recovery path, not concurrent direct installer calls.

### Operator inspection and execution

The supported remote read/plan path is the existing secured
`POST /nodics/import/v0/init/validate`, selecting exact `releaseCodes`.
nImport calls the configured installer's read-only `preflightContribution` with
its qualified descriptor and the authorized tenant/principal. Process returns
`data.contributionPlans[].evidence` plus either `ready: true` and `plan`, or
`ready: false` and `blocker`. Missing transition authority is a blocked plan with
evidence available for review; corrupt immutable evidence and service failures
remain errors. Require `data.validation.ready === true` before execution.
An HTTP success or a CURRENT release receipt alone is not adoption approval.
All selected custom releases are checked, including CURRENT receipts.
No body field supplies transition authority, installer selection or provenance.

The loader-visible `DefaultProcessDefinitionContributionService.inspectRelease`
and `planRelease` methods accept the normal scoped request plus
`releaseRequest: { dataType: 'init', releaseCodes: ['owner:section'] }`.
Both resolve the descriptor through `DefaultDataReleaseService.preparePlan`,
preserving nImport discovery, destination, version and installation qualification.
They reject implicit/module-wide selections and non-Process installers. A supplied
`request.contribution` is ignored by these operator methods.

Inspection is read-only and does not require or manufacture transition approval.
For each definition it returns installed/target provenance, current version,
verified immutable `publishedChecksum`, effective `targetExecutionChecksum` and
graph-plus-policy `equivalent`. Unpublished, foreign-domain or inconsistent
installed evidence fails closed. Missing definitions have no installed evidence
and are not equivalent. Inspection does not certify a live pending-task inventory.
`planRelease` then enforces the existing configured transitions; inspection output
alone cannot authorize installation. These are internal services, not new HTTP
routes; callers must retain their authorized tenant/principal context and must not
expose them through an unrestricted generic service dispatcher.

Operator sequence in the selected Process runtime:

1. Read `GET /nodics/process/v0/definitions/:definitionCode` and
   `GET /nodics/process/v0/definitions/:definitionCode/versions` with the existing
   `process.definition.read` permission. The first returns source provenance;
   match `currentVersion` to the immutable version's `checksum` in the second.
   Inventory pending instances/tasks through Process's existing inspection APIs
   or `DefaultProcessOperationsInspectionService`, preserving pagination and
   recording each instance's pinned version and task assignment.
2. POST the exact release selection to `/nodics/import/v0/init/validate`. Review
   `data.contributionPlans[].evidence` for exact source,
   target, published checksum and effective equivalence against the API evidence.
   Configure only approved exact transition entries in the customer layer;
   retain an empty transition list until that evidence is available.
3. Repeat `/init/validate` after the approved configuration is loaded and require
   `validation.ready: true` plus the expected `contributionPlans[].plan`.
   Stop on unexpected CREATE/UPDATE/FORWARD or an error. A RETAIN plan means no
   Process aggregate/version/task/instance writes, not zero nImport receipt writes.
4. For approved execution POST `/nodics/import/v0/init/install` with
   the same explicit release selection. Never call `installContribution` directly
   as an operator, reuse a stale prepared plan, or install through acceptance.
   nImport requalifies and invokes Process with its scoped request and receipt flow.
   In-process callers may use `DefaultDataReleaseService.execute(request)`.
5. Repeat inspection/planning and the approved nImport selection. Verify unchanged
   immutable history, instance versions and task assignments. CURRENT nImport
   receipts may skip installer execution; the Process plan still rechecks policy.
   RETAIN keeps old provenance, so keep its approved transition for future plans.
   After FORWARD the target plan is CURRENT and old-source selection must stop.

Source tests prove isolated owner behavior only. The operator must separately
record installed-state evidence and live execution results, including pending
decision completion and any failure/recovery. No inspection or plan claims a
cross-process transaction or bypasses the existing deployment execution controls.

An existing definition must retain its domain `ownerModule`. Same-source replay
requires matching contribution owner, code, version, checksum, graph and policy.
Changing customer policy also needs a new qualified release version. Unowned
legacy definitions cannot be silently claimed.

Cross-source compatibility is disabled unless later-layer
`process.definitionContributions.ownershipTransitions` explicitly selects an
entry with `definitionCode`, `source`, `target`, `publishedChecksum` and `mode`.
Workflow's `config/properties.js` declares this namespace with the neutral
`ownershipTransitions: []` default. An empty array grants no adoption or forward
migration authority. Customer reviewer configuration never enables a transition.
Each source/target contains exactly `moduleName`, `releaseCode`, `version` and
`checksum`. Request-body entries are not authority. Evidence must match the
installed aggregate and its latest immutable published version, including graph,
policy, provenance, version number and checksum. No wildcard owner or inferred
checksum is supported. Domain ownership cannot change through this mechanism.

- `RETAIN`: equivalent execution returns CURRENT with `retained: true` and the
  original installed provenance. No aggregate, version, task or instance writes
  occur. Replays of either source remain idempotent. This acknowledges adoption
  of authoring authority without relabeling historical installation evidence.
- `FORWARD`: equivalent execution still retains provenance. Changed execution
  prepares and publishes a new immutable version using the target provenance.
  Previous version identities/checksums remain unchanged; pending instances keep
  their original version and task policy. `targetExecutionChecksum` must also
  match `executionChecksum` of the complete effective target graph and policy,
  so changing the customer adapter cannot reuse old migration approval evidence.
  This digest uses JSON serialization of `{ graph, policy }` (empty policy by
  default); obtain it from the owner service rather than reconstructing it.
  Old-source installation now conflicts,
  so operators must exclude it from later installation selections while retaining
  its files and release history. A failed prepared draft can resume only while
  its graph/policy and original provenance still match the qualified source.

`customizeDefinition` receives a detached payload definition and qualified
contribution. Its default implementation reads
`process.definitionContributions.reviewerAssignments`, declared as `{}` in
Workflow properties. Customer modules contribute entries keyed by definition
code, with exactly `ownerModule`, `contributionOwner` and `nodeAssignees`:

```js
reviewerAssignments: {
    documentReview: {
        ownerModule: 'documents',
        contributionOwner: 'documents',
        nodeAssignees: { review: 'customerReviewers' }
    }
}
```

The domain and contribution owner must both match. Each mapped node must already
exist exactly once and have type TASK; each assignee is a nonblank, trimmed string
of at most 128 characters. Unknown policy fields, graph/identity replacements,
non-TASK nodes, missing nodes and malformed assignments fail before writes.
Configuration changes only node `assignee` fields. No server service overlay is
needed. Service customization still cannot change definition identity, and the
resulting graph is validated. Changed effective policy requires a new release
version or exact forward-migration evidence, as above.

The immutable source payload must never import mutable service code or customer
policy. Reviewer mappings grant no task, decision, domain callback, publication
or contribution-ownership permission.

Before selecting a transition, operators must obtain the source aggregate,
published version, nImport source/target release checksums, effective customer
policy, pending-instance inventory and scoped principal evidence through owning
APIs/services. Confirm the plan before approved installation. Source tests do
not establish these facts for a retained deployment. Tests in
`processContributionAdoption.test.js` and `processRemoteActionAdapter.test.js`
cover isolated lifecycle migration, no-write retention, retry and secured pending
decisions; distributed/database concurrency and live migration remain separate
acceptance gates.

Use it for rules that coordinate workflow schemas, services, APIs, ownership boundaries, compatibility requirements, and migration decisions from the archived workflow family.

## Remote action authority

Before a remote human decision, re-read the unique completed task for the original instance without cache. A receiver claim consumes the handle. Only an acknowledged owner response completes it. For an uncertain result, reconcile the original effect before retrying. Automatic nodes keep their declared behavior.

| Reader state | Current behavior |
| --- | --- |
| Owned start or remote execution with omitted switch | Check the current control for the source and definition version or destination Enterprise respectively. Require adopted evidence when no positive control exists. A retained list still constrains the exact code. |
| Legacy `true` | Requires membership even for an empty list, which admits nobody. A current suspension wins. |
| Explicit false or null, unavailable, duplicate, changed or revoked | Refuse delegation. A completed human callback cannot be borrowed to start another operation. |

### Service-owned starts and human review

`POST /internal/instances` is a service-only `moduleInternal` capability, separate
from the employee-only `POST /instances`. An adopted `ownedStarts` scope restricts
the definitions that can use that route. On an unconfigured receiver, an
administrator may enroll an exact published owner review in Axis Workflow
access. It requires the original Init contribution, callback declaration,
signed service and requester evidence. Changes cannot defeat an existing
receiver selection or revocation. Enterprise dispatch is independent. Workflow owns the explicit
`permission` and bounded `maximumContextBytes`. Deployments can explicitly
deny with `process.runtime.internalStarts.enabled: false` or select existing
legacy definition compatibility with `true`. Signed service permissions and
published definition admission still apply.

`DefaultProcessRuntimeLifecycleService.startOwnedInstance` validates runtime
scope for both Workflow and `sourceModule`, explicit permission, exact active
published owner/version records, and the immutable version's `contextAllowlist`.
The DTO contains only sourceModule, definitionCode, version, instanceCode and
context. A context enterprise, when present, must match the signed enterprise.
The existing `startInstance` still checks operational admission and owns replay,
task, instance and audit writes. Never manufacture a human token for this path.
Malformed policy/input or unavailable evidence raises `ERR_PROCESS_00028`.

Published task policy may contain exactly `actorPolicy: { permission,
enterpriseContextField, requesterContextField }`. Completion requires a current
human access principal in the instance enterprise and the named permission.
The recorded requester may also review when authorized; requester identity is
retained provenance, not an automatic exclusion. This includes administrators
through their actual grants, not a hardcoded login-name bypass. Decisions accept Boolean `approved`
and an optional bounded reason; rejection requires a nonblank reason. Invalid
authority or decision raises `ERR_PROCESS_00029` before completion writes. Omitted
actorPolicy preserves existing task behavior; callers cannot replace pinned policy.

Domain owners, including Profile, retain application data, role policy, decision
effects and their contributed definition. Process provides only generic admission
and orchestration. Customer reviewer mappings use the existing contribution
customization contract above; changed execution policy needs a new qualified
published version, not edits to an in-flight task.

### CMS publication approval startup

CMS Staged starts publication review through the fixed private Process endpoint. Process verifies the signed CMS deployment against nConfig’s declared Staged owner, project, environment, server and instance. For a first installation or a new workflow with an actor policy, Process also validates the original employee credential through the existing authorization provider, including revocation and current session checks. The employee login and Enterprise must match the request, and the employee and service must belong to the same tenant. The primary Authorization header carries the runtime credential. On this private fixed POST only, the original employee credential is sent as the raw compact JWT in the redacted JSON field `authToken`. The controller extracts it before creating the operation, requires private capture and holds the proof only for the duration of this request. A legacy secondary header, duplicate locations, arrays and malformed or oversized values are refused. Stored contexts, fingerprints, tasks and audit records never carry the credential.

Verify these proofs before installing the definition or writing a task. A missing adapter approval remains a governed nImport prerequisite. Generic, trigger and arbitrary service starts cannot create this fixed CMS definition, including an explicit selection of an older version. A retained instance uses its immutable version. A v1 task continues through its own policy. A successor repair rechecks the signed requester, Enterprise, publication revision and source version. Diagnostic reads can inspect a retained task without creating or repairing it.

Opening a task does not grant review permission. Each claim and decision still uses the current employee's authorization and the task's published policy. The CMS callback derives its source identity from the stored instance and completed task.

### Personal command inspection

An employee can inspect command availability under the native read route.
Expose the recording mode only to someone eligible for a trigger command.
For a definition or trigger receipt, require the inspection right and the
original command's current permission. Bind the read to the original employee,
tenant, Enterprise, operation and command key. Recording, execution and
recovery keep their own checks.

### Public task decision projection

A claimed task can be completed only by its current assignee. Explicit assignment changes that identity through the existing scoped task operation. The completion write retains the inspected assignee in its conditional predicate.

Tasks with a pinned `actorPolicy` additionally project
`reviewerEligibility:{eligible,reasonCode,message}` from the exact existing
completion actor check. Reasons are `ELIGIBLE`,
`REVIEWER_NOT_AUTHORISED`, `TASK_NOT_ACTIONABLE` and `INSTANCE_NOT_ACTIONABLE`.
Only RUNNING/WAITING instances can project positive eligibility, matching the
existing completion gate even when a task itself remains OPEN.
This is advisory current-read
evidence, never a permission, claim or completion receipt. Clients disable
decision controls when false and show the safe owner message; every submission
still rechecks authority. Requesters and other reviewers use the same access checks.
Legacy policies without actor admission omit this field rather than claiming
eligibility. Stored/forged presentation fields are discarded.

Bounded publication tasks may also project
`reviewContext:{contractVersion:1,owner,publicationCode,rootType,rootCode,sourceVersion}`.
Only the stored instance's matching definition/workflow identity and a matching
pinned owner `applyPublicationDecision` action admit this context; opaque task
names never select an owner. Values are bounded identifiers, never the complete
instance context. Published version records do not contain `ownerModule`;
bind `context.ownerModule` to exactly one matching ACTION in the pinned graph,
not to a nonexistent version field or a mutable current definition.
These reads also work for already-pending tasks without rewriting their context.
The fixed CMS approval exposes its stored Site and publication coordinates as
`{contractVersion:2,owner:"cms",siteCode,publicationCode,sourceVersion}`. The
Site identifies the workspace for the existing task. The signed task-scoped CMS
review returns the actual publication subject and frozen route evidence. An open
or historic task keeps its instance, published version, decisions and provenance.
The Process read validates the same pinned owner action. The fixed
publicationReview task can receive this reference without an approval descriptor.

CMS may additionally project the stored `requestedBy` identifier: 1-128 characters,
no leading/trailing whitespace or control characters. Missing/invalid values
are omitted; never substitute the reader, task assignee or current login.
This explicit provenance field grants no decision authority. Other private
context, contacts and credentials remain excluded. For Media, `rootCode` is
the asset code and `sourceVersion` is the immutable retained manifest version,
not numeric metadata `versionId`. Historical tasks lacking numeric versions must
not fabricate one or query mutable CURRENT metadata as a substitute.
SourceVersion is not a data-release version. A consumer may enrich CMS review
evidence from an authorized application status only on exact site, publication
code and workflow-reference equality. A failed, ambiguous or mismatched read
must not provide release evidence or relabel an unrelated website as documentation.

`GET /instances/:instanceCode/tasks/:taskCode/cms-review` gives the Process
task workspace access to CMS-owned frozen evidence. When the CMS owner returns
HTTP 403 with `ERR_AUTH_00003` for a closed or unavailable review, Process
returns the same public refusal without disclosing the CMS response. The
signed relay reads the bounded code and status from nService transport
metadata. Other transport failures keep their existing error semantics. It forwards the original
employee access token to the configured CMS Staged owner. CMS verifies review
permission and current task scope before projecting evidence. This no-store read
does not invoke the workflow action or expose the CMS operator workspace.

`GET /tasks`, `GET /tasks/:taskCode` and the task array in instance detail
project `task.decisionContract` through the exported
`DefaultProcessRuntimeLifecycleService.projectTaskDecisions(request, tasks)`.
The owning stored task binds `instanceCode` and `nodeCode`; fresh generated-owner
reads resolve that instance's exact `definitionCode` and positive integer
`version`. The version must be published and contain exactly one matching TASK
node. Use `policyOf(version, node)` so node policy takes precedence over version
policy. Never select the current definition version instead of the pinned one.

The effective policy must contain the complete valid three-field `actorPolicy`
described above or an owner-declared `policy.decisionContract`. A permission,
task name, code prefix, assignee, request field or persisted task presentation
cannot declare approval. The approved owner declaration has exactly these seven
fields; no purpose or category field is accepted:

```json
{
  "contractVersion": 1,
  "kind": "APPROVAL",
  "approveLabel": "Approve",
  "rejectLabel": "Reject",
  "reasonLabel": "Reason",
  "rejectionReasonRequired": true,
  "maximumReasonLength": 1000
}
```

This describes completion payload semantics, not new decision authority.
The descriptor alone grants no reviewer permission, enterprise admission or
requester provenance. Where declared, `actorPolicy` independently checks the
current human principal, tenant, enterprise, permission and recorded requester.
Existing task admission, state and transition checks remain independent.
The decision payload remains only `{ approved: boolean, reason?: string }`;
rejection requires a nonblank reason and any provided reason is at most 1000
characters. The DTO reveals no actor-policy selectors, requester or full instance
context. Only the bounded publication identity above may be projected.
It adds no persisted field, route, gate or Profile metadata.

Fresh instance/version reads retain tenant and actor, bypass item caching and
require one successful record. Failed, missing, ambiguous or mismatched evidence
rejects the read with existing Process errors; it never advertises an approval
fallback. Malformed actor or decision policy raises `ERR_PROCESS_00029`. Legacy
pinned policy with neither declaration omits decisionContract, including any
forged stored value. Completion also uses the pinned decision declaration rather
than one supplied in stored task approval metadata.
Legacy completed decisions may include the old `action` label only as exactly
`APPROVE` for true or `REJECT` for false. A conflicting, unknown or non-string
label refuses before callback transport. This compatibility applies only to
versions without a typed decision contract. It never replaces the stored
boolean, completed actor/time, unique predecessor task or pinned graph proof.
Recovery reuses that original evidence; it never edits the completed decision.
New callers should submit approved/reason only. The local publication callback
does not forward descriptive labels to CMS.
Projection accepts at most 100 tasks and deduplicates instance/version reads
within that call only. There is no global policy cache or registry.

Later layers may override exported presentation helpers, preserving the exact
version/source derivation and independent completion authority. Labels remain
nonblank strings of at most 200 characters for the current Axis consumer.
Do not weaken rejection or reason limits by overriding presentation. The exported
`assertTaskDecisionContract` requires contract version 1, kind APPROVAL, required
rejection reasons and maximum length exactly 1000. Domain owners declare it in
the effective published policy using qualified contribution/version handling,
not edits to released data or repinning in-flight tasks.

For a same-owner, same-release forward contribution, the canonical installer
prepares and publishes the next immutable version under the existing definition
code. Existing instances retain their exact version. Moving waiting legacy work
requires separately governed cancellation, confirmed old task/instance state,
then a fresh domain request against the selected successor. Do not rewrite the
old instance, borrow another domain's definition, complete it generically or
retry an uncertain transition automatically. The generic cancellation path is
not evidence of qualified migration: actor-policy reviews require their domain
retirement contract, and that contract does not admit undeclared legacy tasks.
This projection change neither implements nor executes that migration.

Requester identifiers must share the namespace used by `assertTaskActor`
(`auth.loginId`). Owners must prove native authenticated requester provenance;
copying an identifier selected from principalId/code/loginId without alignment,
or accepting a browser requester field, does not qualify audit provenance.

The access-rights correction applies to existing pending tasks without rewriting
their pinned version, requester, decision or history: the three-field actorPolicy
declares permission and identity context, not a separate-reviewer requirement.
Refresh task evidence after upgrading Process, then claim and approve normally.
An authorized requester passes; the same requester without the named permission,
a service/customer principal or a different tenant/enterprise still fails before
task writes. Rejection still requires a reason. Later-layer reviewer customization
must preserve these authority checks and may not infer grants from login names.

`modules/workflow/test/processTaskDecisionContract.test.js` contains twelve isolated
fixtures for the exact DTO, legacy omission, node precedence, malformed policy,
failed evidence, version/node mismatch, bounded reads, exported customization,
owner declarations, strict typed payloads and unchanged legacy pins.
Focused Process inspection/runtime/actor/transition/remote-action tests pass
locally; this is not installed-provider or browser approval acceptance.

For later-layer service customization, override exported helpers on the effective
`DefaultProcessRuntimeLifecycleService` receiver, preserving source/scope checks.
For example, an owner may narrow `readOwnedStartRecord` evidence checks and
delegate to its inherited implementation; do not introduce a second start engine.
`processOwnedStart.test.js` covers normal admission, disabled/unauthorized starts,
malformed/bounded context, owner/version mismatch, reviewer denial and unchanged
legacy task policy. `processStartReplay.test.js` covers completed and interrupted
start recovery. These are isolated source tests, not distributed live acceptance.

Instance starts use the existing generated create-only save and tenant-local
unique primary key. An explicit instance code is bound to a Process-owned hash
of the original input, authenticated enterprise and pinned definition version.
Exact completed-start retries return the existing instance without re-entering
nodes or creating tasks. Changed input and historical instances without that
evidence reject. An interrupted initial execution rejects with
`ERR_PROCESS_00027`; inspect the existing instance and use its applicable
recovery/cancellation APIs instead of replaying potentially completed effects.
Admission and endpoint permission checks still apply to every start call.
Start replay is not a distributed transaction across tasks, audits and domain
effects. The immutable fingerprint is separate from mutable runtime context.
See `test/processStartReplay.test.js` for isolated concurrency and failure tests;
live provider/index verification remains a distinct acceptance gate.

The existing `DefaultProcessRemoteActionAdapterService` persists the current
remote action in `processInstance.activeRemoteAction`. It is Process runtime
state, not a second queue, credential store or configuration registry. The
published definition, selected action allowlist and stored instance determine
the target and context. Decision protocols marked `requiresCompletedTask` read
the completed task's decision and actor; callback/request bodies cannot replace
that evidence. Task completion uses an atomic status precondition before advancing.

The adapter validates its current nAuth service credential and instance binding,
then sends only `{ instanceCode, executionCode }`. Existing deployment ownership
selects the exact typed receiver. nService uses verified HTTPS, remote-only
dispatch and one attempt. `process.remoteActions.maximumExecutionAgeMs` defaults
to 30 seconds. Intentional connections and timeouts can be overridden in a later
deployment layer.

Actions that require a completed task restore the unique authoritative predecessor
from the pinned graph before either a local adapter's top-level declaration or a
remote adapter's remote declaration runs. Remote handles bind to that restored task
code, so a governed retry at the ACTION node reuses the original decision and actor
rather than searching for a task named after the action or accepting replacement
decision data from the retry request.

Cross-enterprise remote actions require a current Workflow decision for
`remoteActionEnterprises`. A retained scope constrains the selection.
`process.remoteActions.runtimeEnterpriseScope.enabled` can explicitly
deny admission. Enabling it grants no Enterprise access.
Admission requires the authenticated
human enterprise and immutable Process instance `context.enterpriseCode` to match
the same selected code. The Process service credential remains bound to its own
runtime enterprise; this selection does not mint another identity, grant target
permissions or replace the target owner's independent enterprise authorization.
Malformed, empty, duplicate or oversized selections fail closed. Framework
defaults and validation remain in Workflow. Deployments adopt reviewed
Enterprise selections through the existing receiver approval installer.

`POST /instances/:instanceCode/actions/claim` is an internal Workflow capability
operation under `moduleInternal`, service-token authentication and the existing
internal route permission. Its body identifies `executionCode`, `actionKey` and
`sourceRuntimeInstanceId`. The target runtime must own the target module in the
same tenant, enterprise, project and environment. The instance must still be
running/waiting and the exact execution READY and unexpired. An atomic
READY-to-CLAIMED update grants it once and returns stored context, decision,
node, task and actor, together with the stored instance definition code and
immutable version. These identities never come from callback input. Identifiers
alone never grant execution.

Completion/failure retires the handle. Concurrent claims, wrong runtime/tenant,
wrong operation, expired handles and repeats fail. An interrupted attempt stays
bounded by expiry and follows existing Process incident/retry operations; it is
not silently reissued. A governed retry creates a fresh handle. Domains retain
idempotency against their own committed effects when a response is lost.
Process instance/task and immutable version schemas expose generic read/search
only; owning lifecycle and publication services retain their internal writes.

An exhausted incident remains `DEAD_LETTER` by default. Workflow resolves the
receiver and tenant from the verified session. GET `/operations/requeue-admission`
uses the effective retry route checks. A retry operator receives availability,
the maximum number of cycles and `mayManage: false`. A Platform group label
alone cannot open the status view. Only an authorized editor sees the revision
and may use POST on the same path to allow or pause new cycles.
A change requires verified Platform full access,
`process.instance.retry`, a reason, the desired state and the observed revision.
No Sample import is involved. A retry uses the incident owner's checks.
A new partition with no decision remains closed under the default. An existing
`operatorDeadLetterRequeue` approval admits its original partition unless paused.
A previous revocation or an explicit deployment denial cannot be overridden.
Legacy enablement remains effective only on acknowledged absence.

The retry operator must be a human with `process.instance.retry`. Workflow
stores the signed employee's Enterprise on new instances independently of
business context. Historical manual reviews can use the Workflow-owned
`SIGNED_EMPLOYEE` start contract. Hold unscoped records. Verify the owning
Enterprise, tenant, failed instance, incident and action node before a new
cycle or a resumed attempt. The explicit command includes `requeueDeadLetter`,
`incidentCode`, `expectedAttempt`, `expectedRequeueCount` and a bounded reason.
The conditional write matches that incident, instance, node, exhausted state,
attempt and retained count, including a previously absent count. Workflow
records the requeue and its audit evidence before spending a fresh bounded
retry budget.
It never deletes the incident, task, decision or earlier failure history, and it
does not permit an unbounded retry loop. If the requeue transition commits but
the response is interrupted before retry claim, the next exact retry records a
`process.incident.requeueResumed` audit before continuing from attempt zero.

The focused `test/processRemoteActionAdapter.test.js` invokes the real lifecycle,
claim boundary and Editorial decision service over isolated persistence. It
covers task-policy denial, stored-decision precedence, scope failures, forged and
expired handles, concurrent task/claim races, source correlation and response
loss before retry. Actual distributed provider/HTTP acceptance is separate.

# Explicit Owner Action Contributions

Workflow enumerates selected capability metadata by publication and reads each
owner's existing `process.actionAdapters.definitions` through nConfig. The
declaration must identify the same owner and a uniquely placed receiver at its
declared publication to appear as a technical choice. The local CMS decision
adapter resolves the separately configured Staged CMS destination. Autonomous
discovery reads no business decisions. The signed deployed-action approval
limits use. Governed-only actions require their own exact receiver selection.

An authored adapter declaration can name its owner with a short module selector.
The registry resolves that selector through nConfig before validating and
returning the declaration. Allowlist keys, persisted graph action references and
signed remote claims keep their exact canonical identities. The built-in
`nodics.process.noop` key stays stable when its declaration selects `process`.

Only owner-matching remote declarations can use this fallback. Effective later
definitions take precedence, including explicit null denial. The returned owner
declaration is detached from its module export. Discovery covers selected owners and their eligible declarations. Existing CMS/Editorial declarations and direct-object selections
retain their current behavior. Customers select action keys and remote target
connections; they do not copy the domain definitions. Process runtime credentials
must independently permit the remote module. Installing workflow contributions,
selecting actions and granting remote capabilities remain separate operations.

`processRemoteActionAdapter.test.js` covers six real owner exports with no active
domain runtime, override/denial, missing owner/action, detached results and empty
selection. It also retains existing scoped claim and Editorial integration tests.

See [source-owned review retirement](source-owned-review-retirement.md) for signed
closure admission, staged CAS/recovery and private persistence guards.

## CMS decision callback qualification

The separate fixed CMS callback completes its Process action only when CMS acknowledges the original publication code, the exact resulting revision and Online target (or rejection). Missing, contradictory or unrelated responses remain failures of the original action, eligible only for existing Process recovery; they do not create another task. The callback payload and legacy graph contract remain unchanged.

Approval diagnostics bind the stored workflow context to the requested publication and revision. A completed task with a recorded boolean decision and an unfinished instance reports DECISION_CALLBACK_PENDING. A completed instance reports APPROVED or REJECTED from that task decision; instance completion alone reports DECISION_EVIDENCE_MISSING. Diagnosis is read-only and never installs, claims, completes or retries work.

Transport failures retain the recorded decision and surface ERR_PROCESS_00030 with callback recovery guidance; mismatched completion receipts use ERR_PROCESS_00031. Native authorization failures retain their original denial code.

## Optional manual work review Sample

Workflow ships an explicitly selected Process Sample, `workflow:manualWorkReview@0.0.0`. The authenticated administrator selects it through the ordinary nImport Sample catalogue on the Process receiver. Qualification rechecks the registered Workflow owner, destination, type, exact JSON member and full release checksum. The source contains one start, one human task and one end. It defines the reviewer permission already enforced by Process. It supplies no users or assignments.

Installation publishes the first immutable definition version. A signed employee with the existing start permission can start an instance from that version. Process derives the requester and Enterprise from the initiating human principal and checks the resolved tenant. The existing claim and decision routes recheck the reviewer's current rights and Enterprise at action time. Preparing a new draft retains published versions and the original instance pin. Import does not start a process instance, create a trigger, allocate permissions or activate a schedule. The existing Init contributions retain their independent domain-owned source and execution contracts.


## Designer action selection

The definitions reader supports `GET /definitions?view=designerActions` for
employees who can update a Workflow draft. The existing native route guards
check the effective role, permission and exposure. Workflow returns the
module and operation of each available deployed action, including the framework
no-op when declared. Axis saves only the selected reference. The action owner
verifies execution at run time. A published graph retains its recorded reference.

## Fixed CMS review recovery

Use complete, uncached generated reads for the fixed definition, instance and its single review task. Include terminal tasks in the query. Missing, unacknowledged, duplicate or foreign results cannot be interpreted as an empty selection. Only a confirmed empty result permits the existing missing-task path. Match the publication and revision plus retained source and Enterprise context. Pass the pinned version into task governance when restoring the same human node. Preserve employee qualification, insert-only identity and the existing decision callback. This applies to the fixed CMS workflow. Other workflow graphs keep their own task sequences.

### Remote adapter identity

For an already selected remote declaration, match the action key to the
contributing module and resolve omitted module and operation fields before
comparing declarations or claims. Reject contradictions. Keep the remote
target explicit because it can differ from the contributing module. Preserve
governed-only restrictions, completion evidence, revocation and replay.

## Owner review discovery

Use the deployed publication review binding for the original and employee
definition codes. For employee applications use the operational Profile
owner's configured review definition and its declared completed-task callback.
Match each code once in verified owner Init data. Require one matching ACTION
per definition and reject mixed or incomplete matches. No discovery result
changes action admission, reviewer authority, revocation or recorded retry
identity.

For the fixed CMS callback use the same definition and release identity as
the first-use installer. Match the selected Staged owner and completed-task
bridge to one checksum-verified Init section. Reject a different release even
when it contains the same definition. Do not infer a section name from a
definition code. The manifest supplies the version through the catalogue.
Retain explicit receiver choices, including suppression by an empty recipe.

For independently routed optional Workflow packages, verify the exact source
and every callback against the selected deployment actions. Do not partially
select a release containing an unrelated action. Editorial therefore retains
both releases and all three definitions when both actions are present.
Digital's reminder draft pair requires a matching definition, capability,
owner, trigger and job, and a local Cron receiver. A missing schedule owner
does not select the trigger independently. No discovery path starts a job,
authorizes a callback or bypasses a revoked approval.

## Human review duties

Profile, Rules and CMS publish their reviewer duty once in
`actorPolicy.permission`. Keep assignment, separation of duties, Enterprise,
decision shape and current task checks in force. A typed single-review decision
does not accept an emergency field. For workflows that explicitly support a
quorum override, use the current authenticated employee's effective nRouter
permissions and the task's original Enterprise and tenant. A withdrawn right
cannot be restored from a group hint or an earlier task snapshot.
