# Workflow AI Contracts

## Manual and automatic steps

1. The implementing module declares its action. Workflow discovers eligible
   declarations from active modules and resolves the exact receiver. A module
   can ship a reusable definition as owner data. A partner can author a graph
   in Axis. Discovery grants no execution right.
2. The workflow author chooses manual and automatic steps within the action
   owner's constraints. A TASK waits for an eligible employee. A DECISION
   follows the declared transition for the recorded inputs. An ACTION invokes
   its declared operation. A published definition pins the running graph.
3. For a reviewed step, deliver the original completed decision through the
   declared callback. Verify the reviewer, permission, Enterprise, subject,
   version and receiver. Use the original claim and recorded outcome on retry.
   A callback cannot substitute its own decision. A partner need not copy
   the action catalogue into Kickoff or grant the same human decision again.
4. A scheduled start, unattended action or independent business effect needs
   its own current authority. Preserve explicit denials, withdrawal and
   one-use claims. An automatic step cannot stand in for a required reviewer.

See [decision recovery](workflow-runtime-governance.md#completed-decision-action-recovery)
and [service starts](workflow-runtime-governance.md#service-owned-starts-and-human-review).

## Durable waits and governed continuation

Workflow stores a future TIMER as a WAITING process instance with a single
`runtimeWait` occurrence. A delay is a whole number of milliseconds. Zero
continues immediately. Cron owns recurring schedules. Wait nodes require one
unconditional exit. A later Decision owns any branching.

A SUB_PROCESS wait pins a published child definition version and one child
instance identity. A protected domain start or nested subprocess is outside
this path. A new graph using a durable wait needs a signed employee start
within one Enterprise. No employee token or independent service grant is stored.

Read the current instance through Process inspection. On the existing secured
retry operation the body `{"waitCode":"<runtimeWait.code>"}` requests exactly
that continuation. Use a new idempotency key for a new command and inspect
the existing receipt for an uncertain result. This is explicit operator recovery.
There is no automatic background dispatch or new scheduler. The operator needs
retry authority in the original Enterprise. A first child launch also checks
the active start route and its permissions. An incomplete or conflicting child
never counts as success. An existing child must finish under its own published
version. Retry or compensate a failed child on its own incident. Cancellation
or compensation never follows the success edge. Cancel the parent separately
with its normal authority after cancelling or compensating the child.

An early wake-up leaves the wait intact. A conditional owner update consumes
the occurrence once, even after a service restart. If the acknowledgement or
next effect is uncertain, inspect the instance and original owner evidence.
Do not repeat effects. The timer and child recovery checks in
`../../../../test/processRuntimeLifecycleService.test.js` cover isolated service
reload and competing commands. Cross-node takeover is a separate qualification.

## Static Action Diagnostics

An action adapter may return an optional top-level `diagnosticCode`. The existing
`executeActionNode` audit copies it into `process.action.executed` metadata only
when it is a string of 1..64 characters starting with an uppercase ASCII letter
and containing only uppercase ASCII letters, digits or underscores.
Missing or invalid codes are omitted without changing the action result/status.
Whitespace, newlines, Unicode, free text and objects are refused by this projection.
Adapters own their fixed vocabulary; caller input, exception text and identifiers
must never supply it. Process validates only the generic static-code shape and
imports no domain module or domain-specific code list.

No output/result object, message, recipient/source/intent identifier, raw response
or error joins the existing audit fields. The adapter's existing return and failure
behavior is unchanged; a completion code is not business delivery acceptance.
Later lifecycle overrides preserve this ceiling. See the new
`test/processActionDiagnosticAudit.test.js` regression for valid boundary codes,
invalid values and getters proving private result fields are never read.

## Task Queue Pagination

`GET /nodics/process/v0/tasks?page=2&queue=actionable` reads one bounded page.
The existing secured route still requires `process.backoffice.view`; tenant,
authenticated enterprise and user context flow through the generated task service.
No service identity or new permission is introduced. `instanceCode`, `status` and
`assignee` retain their existing scalar filters. `queue=actionable` intersects
those filters with Process-owned OPEN, CLAIMED and ESCALATED states. Omitting
queue retains the general task list. Unsupported queue selectors are rejected.

The response keeps `data` as the current page of decision-projected tasks and
adds `pagination: {page, pageSize, total, hasNext, hasPrevious}`. Total is the
generated service's matching count under the same query and authorization;
never count an unscoped collection or filter a page after calculating totals.
Rows use ascending `dueAt`, then unique `code` ordering. Missing, failed or
malformed count/row envelopes fail closed, not as an empty queue. Existing
immutable decision identity and reviewer eligibility projection remain mandatory.

Workflow `config/properties.js` owns `process.taskQueue.defaultPageSize` (25) and
`maximumPageSize` (100). Later layers may intentionally override these values;
no Kickoff default, frontend copy or extra config authority belongs here.
Both must be positive integers, default no greater than maximum, and maximum
must respect the existing 100-task decision-projection bound. `page` defaults to
1 and `limit` defaults to the effective owner page size. Explicit values must be
positive safe integers; limit above maximum and unsafe offset arithmetic reject.
Requests do not silently clamp or accept malformed values. Clients omit limit
to inherit owner configuration and consume returned navigation flags.

Business users can traverse beyond the first 25 tasks and return to earlier
pages. The count includes visible actionable tasks, not only tasks the current
reader can approve; eligibility remains an independent decision gate. An empty
page beyond the current total remains navigable backwards. Offset pages are
fresh observations, not a snapshot: concurrent task transitions can move records
between pages. Refresh or return to page one to re-observe; completion still
rechecks current authorization and state. A failed read never authorizes a
cached decision or causes a command replay.

Operators must adopt backend and Axis sources together, backend first. No data
migration or task mutation is required. Partners customize bounded defaults or
the exported inspection members while preserving filtering, scope and decision
projection. Maintainers and AI tools run `processInspectionPagination.test.js`,
the Process suite and Axis Process tests. These isolated tests establish source
behavior; installed-runtime and browser acceptance remain separate evidence.

## Publication Definition Bootstrap

The owner-specific bootstrap below uses normal Init selection and leaves human decisions in the Workflow.
See [selection and execution](../../../../../nodics.foundation/modules/nData/nImport/import/llm/contracts/import-release-contracts.md#from-an-owner-manifest-to-execution).

When the CMS approval definition is missing, select only
`cms:cmsPublicationApproval` from the existing init release catalogue, require one
versioned match, and pass its observed version as `expectedReleases` to nImport.
Do not pin a historical version in Process, duplicate CMS definition data, or
bypass immutable-release validation. A catalogue/execution drift rejects the start;
the existing publication owner can request approval again after inspection.
Already installed definitions and read-only diagnostics never invoke installation.
See `test/processPublicationApprovalService.test.js`.

## Native Publication Business Context

Native human `/instances` starts retain business `context.enterpriseCode`
independently of the original signed actor enterprise. Do not replace actor
credentials or transport enterprise headers with a publication's seller target.
Start replay remains bound to the original actor scope and exact input. The
current Pricing `policyReview` definition has no `actorPolicy`; Process must not
invent one or rewrite an installed version. An explicitly published actor policy
still enforces its enterprise and permission checks. Native route authorization,
task assignment and decision policies remain required.

Remote actions retain the stored business context and completed-task actor while
using the qualified Process runtime principal. This separation does not grant
domain publication authority: Pricing must independently validate its native
administrator proof and target. `processStartReplay.test.js` uses the actual
Pricing definition; `processRemoteActionAdapter.test.js` exercises decision and
claim propagation with the existing isolated Editorial target. These are owner
regressions, not live Pricing publication or HTTP authentication evidence.

## Native Command Capability Projection

GET `/operations/capabilities` is a private, uncached version-1 read requiring
`process.backoffice.view`, an employee access token and the existing runtime
configuration administrator group. It returns only `contractVersion`,
`newRecording` (`ENABLED|DISABLED|UNAVAILABLE`) and the four `triggerCommands`
(`create|update|archive|execute`). Each command has `authorization` and
`receiptInspection` (`AUTHORIZED|DENIED|UNAVAILABLE`). No actor identifiers,
credentials, record contents, command bodies or executable URLs are returned.

Workflow resolves effective native route metadata through the existing router
configuration owner, then reuses the real exposure and secured access guards.
Missing, inactive, changed-version/path or contradictory evidence is unavailable.
The projection supports the existing canonical v0 client coordinates; a partner
route migration requires a matching typed client deployment. Permission/group
and exposure overrides remain in their existing owners, never another permission
registry. Native command state, CAS, current permissions and domain admission are
still checked on submission. This advisory read grants no execution or approval.

Original-receipt inspection independently retains its native permission and
inspection-route checks. Disabling new recording or a command route does not
remove otherwise authorized history inspection. The configured recording flag
does not claim that storage or a particular original receipt is healthy/present;
inspection can still be unavailable or unknown. Reads never initialize journals,
enable recording, claim work or retry a command. A denied/unavailable projection
must not become cached authority after scope replacement or a failed refresh.

Projects customize grants, route exposure and `commandReceipts` through normal
layered configuration. Preserve the private generated journal and original
actor/input/key protocol when extending presentation. The focused
`test/processCommandCapabilities.test.js` exercises real native permission,
token, group and exposure guards, changed/missing authority, legacy admission and
recording shutdown. Installed-runtime, browser and non-admin role acceptance are
separate gates.

## Trigger Command Receipts

`DefaultProcessTriggerCommandReceiptService` wraps only create, update, archive
and execute through the existing trigger facade and private `processCommandReceipt`
journal. Native `process.trigger.manage` or `process.trigger.execute` is rechecked
on every shared receipt boundary. The receipt input binds exact trigger code,
copied native body, employee, tenant, enterprise and original key. Keyed writes
require native recording; present invalid keys must never silently downgrade.

POST `/triggers/:triggerCode/commands/:command/receipt/query` requires native
BackOffice inspection and the original command grant. It accepts only
`command` and `idempotencyKey`, reads original evidence and never executes a
trigger. Missing/STARTED evidence remains unknown even when a current instance
exists. New-write shutdown does not disable otherwise authorized inspection.

Trigger creation is insert-only. Update/archive bind all mutable observed
metadata in the native CAS, require an acknowledged single match, then read
fresh persisted state before success/audit. A failed envelope, zero match,
foreign readback or duplicate creation cannot become a successful receipt.
Scheduling remains in Cron. Executing an active trigger delegates to the
existing Workflow start authority; start acknowledgement is not downstream
business completion. See the [scheduled automation guide](../../data/docs-v001/records/documentation/workflowDocumentationRelease002ComponentData.js)
and the composed/native-live trigger tests in copilotWorkbench.

## Human Task Command Receipts

`DefaultProcessTaskCommandReceiptService` wraps the existing task facade for
claim, assign, complete and cancel. It delegates the unchanged domain lifecycle;
the shared nDatabase receipt protocol owns private insert-only command identity
and acknowledged completion. Enable `commandReceipts.enabled` and
`commandReceipts.owners.workflow` explicitly before keyed commands. A missing key
preserves the existing native API; a present invalid key must reject, not silently
downgrade to unjournaled execution. The body executed is the exact copied input
whose digest was claimed. No new workflow engine or retry authority is introduced.

Workflow binds the nDatabase master descriptor and its own
`commandReceipts.launchInputs.workflow` descriptor in runtimes that activate
Workflow. Operators explicitly supply `NODICS_COMMAND_RECEIPTS_ENABLED` and
`NODICS_WORKFLOW_RECEIPTS_ENABLED` at launch. The two inputs remain independent.
Later deployment layers can override either policy value.

`processCommandReceipt` inherits the existing private journal schema. The secured
POST `/tasks/:taskCode/commands/:command/receipt/query` accepts only the original
key and command body. It requires Process view and original command grants, the
original human/tenant/enterprise scope and exact input digest. The four command
suffixes are fixed. New-write shutdown does not disable independently authorized
inspection. COMPLETED means the original full native method returned a validated
acknowledgement; it does not prove all downstream workflow effects succeeded.
Missing or STARTED receipts cannot authorize another dispatch. Native task state
is not a replacement receipt. Retired and actor-policy governed tasks retain
their existing native fences.

Assignment now matches inspected status, instance, node and prior assignee;
zero-match, failed/unacknowledged persistence and readback drift cannot produce
success or assignment audit. Transition readback uses generated pageSize/pageNumber,
not raw limit. Run task transition tests plus Copilot Process action/native runtime
tests. See the [full usage and customization guide](../../data/docs-v001/records/documentation/workflowDocumentationRelease002ComponentData.js).

## Inspection Pagination

Workflow passes the validated task page and page size to the generated task service.
Instance, trigger, incident and audit lists, point lookups and definition-version
reads start at page one. The generated get initializer derives its limit from the
page size. Operational inspection requires an acknowledged `SUC_FIND_00000`
for the original tenant and filters. A point lookup returns “not found” only after
a confirmed empty selection. A task page may report more matches than it contains. `test/processInspectionPagination.test.js` protects
these request shapes; Copilot's native Process test proves an actual limit-one
activity read over multiple events. Bounded inspection is never execution or
retry authority.

This is the module-local contract index. The full existing contractual text is
retained in [Workflow lifecycle and runtime governance](workflow-runtime-governance.md).
Read the owning module AGENTS.md and root contracts before implementation.
Source availability does not establish qualification or live acceptance.

## Dedicated Contracts

Create-only saves must pass through the trusted preSave wrapper. After the
ordinary marker/identity checks and an empty scoped lookup, retain the exact
`code` query and explicit `options.insertOnly: true`. The native unique identity
and atomic insertion refuse competing records. Never append an update-only
`domainRetirement: { $exists: false }` predicate to insert constraints. Generic
update/remove hooks must retain that predicate regardless of request options.
Run `processOwnedRetirement.test.js`, `processStartReplay.test.js` and the opt-in
Copilot four-runtime initialization test for this interaction.

- [Source-owned review retirement](source-owned-review-retirement.md)

## Documentation

The detailed guide preserves the original contract text and relative links.
The sections below retain existing README anchors and point to their full rules.

## Confirmed Task Transitions And Governed Cancellation

Read [Confirmed Task Transitions And Governed Cancellation](workflow-runtime-governance.md#confirmed-task-transitions-and-governed-cancellation).

## Conditional Human Task Claims

Read [Conditional Human Task Claims](workflow-runtime-governance.md#conditional-human-task-claims).

## Contribution provenance and adoption

Read [Contribution provenance and adoption](workflow-runtime-governance.md#contribution-provenance-and-adoption).

### Operator inspection and execution

Read [Operator inspection and execution](workflow-runtime-governance.md#operator-inspection-and-execution).

## Remote action authority

Read [Remote action authority](workflow-runtime-governance.md#remote-action-authority).

### Service-owned starts and human review

Read [Service-owned starts and human review](workflow-runtime-governance.md#service-owned-starts-and-human-review).

### Public task decision projection

Read [Public task decision projection](workflow-runtime-governance.md#public-task-decision-projection)
for the pinned actor or owner-declared decision-policy approval DTO, legacy
omission, independent reviewer authority and fail-closed read evidence.

## Explicit Owner Action Contributions

Read [Explicit Owner Action Contributions](workflow-runtime-governance.md#explicit-owner-action-contributions).
## Target Runtime History Inspection

`POST /actions/history/query` uses module-internal service authorization. It
verifies the admitted target module and exact authenticated tenant, enterprise,
project and environment before reading Process-owned evidence. One bounded
scalar context equality narrows the fixed action/definition query. Rows
are rechecked and projected without actor, decision, claim or retry authority.
Only the verified target receives its action context; consuming owners must
minimize again before exposing it to employees. Legacy contract version 1 reads
the latest matching action per instance for one exact published version.
`historyMode: ATTEMPTS` selects contract version 2 (`PROCESS_ACTION_ATTEMPTS`)
from private `processActionAttemptRecord` generated persistence; `version: null`
reads across published versions of the selected definition. It does not combine
other definitions or fabricate records for actions executed before recording.
Generated-service
paging and scoped count determine navigation. An absent storage acknowledgement
is failure, never a successful empty history. Copilot adds no separate job store.

### Recorded Action Lifecycle

An explicitly selected remote declaration may require `recordAttempts: true`.
Deploy its private schema before enabling the declaration. Generic routes, search,
event publication and cache are disabled for this schema; it is evidence, not an
alternative execution authority. Context remains private to the authorized target.

1. Process CAS-claims the instance and saves exact READY attempt evidence before
   callback dispatch. Missing acknowledgement prevents dispatch.
2. The target claims once. Process CAS-transitions the instance and requires an
   acknowledged READY-to-CLAIMED attempt update before returning authority.
3. After the callback, Process persists the instance outcome, then the attempt's
   terminal status and completion timestamp. Missing acknowledgement cannot return
   success. No cross-store atomicity or exactly-once execution is claimed.
4. Expired READY/CLAIMED handles cannot be overwritten. Recorded FAILED or
   COMPLETED actions of the same action key cannot be sent again on that instance,
   including after loss of the final history acknowledgement. A different action
   may follow confirmed completion; every earlier attempt remains inspectable.
   Use a new dedicated instance for each scheduled refresh, not a same-action loop.
5. Inspect the instance, private attempt, domain receipt and index owner when they
   disagree. History inspection cannot claim, reconcile or replay work. Missing
   attempt records are not backfilled automatically. Repair remains owner-governed.

Non-recorded domain adapters retain their existing owner-idempotent retry contract
after a terminal failure. Do not turn this into a blanket remote replay policy.
Run both `processRemoteActionAdapter.test.js` and
`processRemoteActionInspection.test.js`, including lost create/claim/terminal
acknowledgements, foreign scope, multiple attempts and historical versions.

## Module and publication routing

Remote declarations select `moduleName`, the existing exact `apiName`, a deployment
connection alias in `target`, and `targetAuthority: { publication: "STAGED" }`
for publication decisions or `OPERATIONAL` for business commands. Optional exact
`server` and `environment` strings live in `targetAuthority`. Only STAGED, ONLINE
and OPERATIONAL are valid publication contexts; physical role codes do not grant
ownership. Retired `remote.runtimeRole`, unknown fields and absent/malformed
publication selectors reject before credential lookup or execution-handle creation.
Declared actions remain inert until explicitly allowlisted; discovery does not
activate a module or select an action.

Workflow registers five private scopes with nAuth's signed
receiver approval installer. `ownedStarts` selects the exact definitions for
service starts. An explicit `runtime.internalStarts.enabled: false` denies it,
and explicit `true` still requires an owner decision.
Permission and published owner/version checks remain independent.
`remoteActionEnterprises` supplies the
exact cross-business-Enterprise selections independently of the runtime
credential, deployment identity and stored instance Enterprise. An adopted
record admits the selected operation by default. An explicit
`runtimeEnterpriseScope.enabled: false` denies it. Enablement cannot add an
Enterprise. A retained scope constrains every decision and revocation denies
the operation.

For a fresh receiver with no retained selection, an administrator can inspect
and change one service-start or dispatch delegation in Axis Workflow access.
The secured `processManagement` operations under `/operations/delegations`
require the signed administrator, the receiver's existing operator permissions
and an exact subject. Options use Profile placement in the current partition.
A change requires the inspected control identity, revision, reason and intended
state. Missing decisions grant nothing. A retained selection remains an upper
bound. No setting overrides a revocation or an explicit deployment denial.

New starts bind the published definition, version, checksum and verified Init
owner to a declared review callback. Workflow checks the original service
permission, Enterprise and requester separately from the employee review.
Dispatch binds the original Enterprise to the persisted instance and signed
Process identity. New cross-Enterprise handles pin the control revision until
the single-use claim. Suspension and re-enrollment invalidate earlier handles.
An already claimed action keeps its outcome and replay evidence.

The `deployedActionAdapters` scope holds the exact ordered operation keys of
an existing Workflow deployment. Keys resolve through the same Framework
declarations as the configured compatibility list. A scoped nAuth read must
acknowledge the record's absence before Workflow can use that list. After
adoption, only recorded operations can use this selection. Revocation denies
execution and Workflow-derived Init installation. nConfig's selected capability
metadata and owner properties identify available actions on eligible receivers.
nImport uses those declarations for detached recipe discovery. The signed
installation still requires the relevant approved operations and the exact owner
manifest destination and selection policy. Additional governed receiver actions
use the separate approval described below.
Dispatch and claim confirm the exact live approval while using the existing
transport, signed module claims, publication context and human task checks.
The local CMS dispatcher remains local to Workflow and rechecks its separate
authenticated Staged call. The framework no-op retains its standard default.

With the inherited selection, an employee can complete a CMS, Media, Product,
Pricing, Promotion, Inventory or Tax review using the definition recorded for
the submission. New employee Commerce submissions use the owning module's
employee-review Init definition. Select it on Process through signed Init import
before the first submission. Existing instances keep their original definition. Workflow restores the
single completed predecessor from the pinned owner version, checks the exact
reviewer, current permission, Enterprise and tenant, and uses its recorded
decision. The fixed CMS decision verifies its native employee start and
publication revision. A remote native publication decision must also match its
owner's selected Staged binding, review node and nPublish source digest.
The target receiver claims the resulting handle once using its own runtime
identity. Explicit receiver pins, narrowed selections and revocations continue
to apply. For an unattended owner-declared action on a single-action graph, Cron records the approved Enterprise target, the version, publication receiver and exact Process trigger relationship when an operator activates the schedule. An actual owner-created timer supplies the firing. Workflow retains the firing on the instance, checks the current Cron and Process decisions at dispatch and claim, and records one callback attempt. Cancelling and reactivating a relationship gives it a new identity. The new activation cannot recover the old attempt. An ordinary instance or a caller-provided context cannot supply this authority. Existing separately delegated actions retain their original scope and replay path.

The separate governed-only `additionalActionAdapters` scope holds reviewed
`{ actionKey, targetAuthority: { publication, server, environment } }`
selections. Workflow resolves the selected owner declaration and
requires exactly the stored target through deployment ownership resolution.
The record never activates the domain or authorizes credentials. Dispatch
requires the existing scoped runtime token for the module and rechecks the
record before persisting the handle and before HTTPS. The governed handle
binds the exact receiver environment and server, and claim rechecks the
record before its existing single-claim write. Historical handles without a
governed target keep the original receipt contract. Synchronous startup
discovery and existing explicit adapter/definition qualification remain
separate. An owner declaration may require governed-only admission through
`remote.governedOnly: true`. A configured string, inline adapter or definition
override for the same action key cannot bypass that source declaration.

Dispatch uses existing nService/DMS module ownership resolution. It preserves the
exact POST API, single attempt, scoped runtime bearer, tenant and signed enterprise.
The canonical deployment graph selects one matching receiver for verified HTTPS.
An explicit connection remains available for an intentional deployment override.
The current allowlist's module/API/target/publication selector is rechecked before
creating an expiring handle. Callbacks receive only instanceCode/executionCode;
claims still bind the stored action, source instance, deployment, completed task,
actor and decision. Claim CAS and terminal handle retirement remain mandatory.
No retries, automatic migrations or rewritten signed identity are introduced.

The separate CMS `publicationDecisionCallback.target` uses the same explicit
STAGED selector and fixed CMS API `/publication/process/decision`; its existing
payload contract remains unchanged. It is not the opaque remote-action protocol.
An absent or ambiguous receiver or a wrong publication fails before dispatch.
Configure the existing target's `targetAuthority` for an intentional deployment
pin. Connection defaults do not enable an action or import a graph.

Trigger list controls are separate from record filters. The runtime list delegate
uses `DefaultProcessOperationsInspectionService.listTriggers`, which preserves the
original tenant/authData, existing bounded `listLimit`, `pageNumber`/`pageSize` and
stable code sort. Only `code`, `definitionCode`, `triggerType`, `cronJobCode` and
`status` text filters are projected. `limit` is not a stored field predicate.
A genuine positive empty array remains empty. Missing services/envelopes,
negative or contradictory responses, foreign filtered rows, duplicate identities
and oversized/inconsistent results fail with `ERR_PROCESS_00014`; no read starts,
creates, updates or replays a trigger. Current list output is bounded retrieved
metadata, independently of the Cron scheduler and Process runtime admission.

## Receiver contribution defaults

nImport derives this module's Init access selection from exact prerequisites of eligible access profiles.
Peer discovery uses enabled placements in the same project and environment.
An explicit keyed receiver contribution takes precedence for its source. To omit a
derived recipe, replace its section list with an empty array on that receiver.
Keep release installation and operation authorization on their existing paths.
Invalid/missing source references and invalid selected sections fail through the
existing nConfig/nImport contracts. Source release definitions, EXPLICIT policy,
headers, checksums, prerequisites, destination/schema ownership, tenant and
permissions remain authoritative. Keep Sample and actual reference choices out
of these generic defaults. See [nImport's contract](../../../../../nodics.foundation/modules/nData/nImport/import/llm/contracts/import-release-contracts.md#receiver-contribution-defaults) for successful,
rejected, narrowing/removal and no-execution examples.

## Workflow graph validation feedback

Draft save, validation and publication use the Workflow graph validator. A rejected graph returns the existing 422 validation envelope. Each finding carries its owner wording and the validation response status. Axis displays the bounded findings and leaves the draft available for correction. Node metadata stays in the owner validation result.

## Scheduled firing identity

Validate the Cron service principal, deployment instance, job, Enterprise and trigger on both sides of asynchronous owner reads. Recheck the original Process instance, definition version, action, receiver and approved activation before a claim or retry.

## Action attempt identity

Compare the action key and recorded owner scope in the conditional attempt update. Preserve the trigger identity in scheduled evidence.

## UTC wait calendar

Validate one-shot timer deadlines in the graph and at runtime. weekdays contains UTC days from Sunday zero to Saturday six. closedDates contains distinct ISO calendar dates. Retain the approved continuation actor.

## Waiting step inspection

Require both native command authorizations and durable recording before offering a continuation in Axis. Preserve the original signed actor through child dispatch and timer continuation. The original occurrence and target remain pinned through compare and set. The operator decides when to continue.

## An employee review as a child step

A parent may pin the Workflow-owned signed employee review shaped like the manual review Sample. It has one task between Start and End. Preserve the original requester and Enterprise in its published actor policy and the one dispatch occurrence. On interruption re-read the child and its exact task. Only the active completed task with an affirmative decision and completion evidence can advance the parent. Rejected, compensated and unresolved children stay separate. A signed employee still starts and resumes the step with current permissions. No unattended takeover or delegated domain start is implied.

## Service discovery for reviewed actions

Use the active owner's action definition, its publication and the matching
receiver route. Sort the approved scope without changing membership. A new adapter
cannot enroll itself. The scheduled Digital sweep still requires its own
trigger. Start, claim and retirement are separate operations. A successful
claim carries only the exact original decision. It grants no right to start
another instance, retire a review or publish a different revision.

## Workflow delegation inspection

Require verified Platform full access for service grants. Permit existing configuration
administrators to inspect within their verified scope. Apply [nAuth selection access](../../../../../nodics.foundation/modules/nAuth/llm/contracts/README.md#selection-access-and-effects)
inside Workflow as well. The shared inspection route accepts either read
permission. The service must check the specific target before reading it.

- Inspecting a published start requires `process.definition.read` and its exact owner,
  version and checksum. Preserve the applicable contribution or retained proof.
  The Enterprise directory is independent. To check a definition page, POST
  `scope` equal to `ownedStarts` and `candidates` containing 1–100 unique
  code and version pairs to `/operations/delegations/inspect`. Return only
  current, active published versions as `starts`. Recompute the publication
  checksum. Respect retained selections and revocation. Without a retained
  selection, verify the immutable owner Init contribution and human review
  action. Reject incomplete database evidence and foreign partitions.
  Repeat exact inspection for a selection before offering any change.
  Listing a paused choice never resumes it. Check the current version again
  before enabling a start. Preserve exact withdrawal of an earlier grant.
- Inspecting dispatch and its picker requires `profile.enterpriseAccess.search` and the
  permitted Enterprise in the active partition. Respect retained limits,
  suspensions, withdrawal and current claim checks.
- Start or dispatch delegation changes require `process.definition.publish`,
  verified Platform full access, the original subject and observed revision.
  Recheck this same decision through the final write. Inspection cannot issue an execution claim.
- The active Enterprise administrator with both `profile.enterpriseAccess.search`
  and `process.definition.publish` can pause or resume its own already authorized
  dispatch. Check the active placement and persisted instance context. Pin the
  service and participation revisions through the single-use claim. Resumption
  does not revive an outstanding claim. Keep shared definition starts separate.
- Changing the available action adapters requires verified Platform full access
  and `process.definition.publish`. Keep the exact action and target.
- Recovery status requires the effective retry permission, group and exposure.
  Only an eligible switch editor receives the management revision.
- Changing the incident requeue switch requires verified Platform full access
  and `process.instance.retry`. Retrying an existing incident
  checks that incident and its retry rights independently. A withdrawn
  receiver approval stays closed. None of these commands imports data.
