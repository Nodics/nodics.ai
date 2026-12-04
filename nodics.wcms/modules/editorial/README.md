# Editorial

Editorial derives generic authoring admission from schema publication metadata and the runtime role. Staged owns publishable sources. Workbench and generated HTTP CRUD expose projections and receipts read-only. [Schema authoring authority](../../../nodics.foundation/modules/nDatabase/database/llm/contracts/schema-authoring-authority.md)

WCMS Editorial owns article drafts, translations, authors, taxonomy, series, corrections and readiness for News and Blog.

Draft creation and reassignment verify websites and authors against saved records. New series and topics must be active in the editor’s tenant. Editors can clear optional assignments. Readiness uses the saved revision, policy and translations. [Draft commands](src/service/defaultEditorialDraftCommandService.js) · [Stored evidence](src/service/defaultEditorialArticleAuthoringService.js)

Phases 0–7 add Process-owned review, nPublish orchestration, Cron-backed scheduling metadata, immutable Online projections, bounded delivery, discovery hooks, and standard Nexus renderer contracts while preserving each owning authority.

Authoring endpoints include owner draft creation, workspace inspection, atomic draft saving, original-command inspection, archive, validation, readiness, workflow submission/inspection, scheduling, and withdrawal. Public delivery includes bounded listing, detail, structured projection, RSS, and sitemap routes. Feeds use the tenant’s delivery limits and `editorial.syndication.maximumItems`. Readiness inspection is read-only. Successful validation marks a DRAFT or CHANGES_REQUESTED article READY through the owning authoring service.

Validation, readiness and review submission resolve the saved exact article revision,
its saved localizations and the current active content-type policy on Staged under
the original actor and tenant. Save edits before validating. Body-supplied copy,
status, locale policy and workflow selection cannot replace owner evidence.
Readiness includes the inspected article revision and status; it does not start
review. READY and IN_REVIEW transitions require an exact conditional update
acknowledgement. If Process accepted a review but the article changed, inspect
`editorial-<articleCode>-r<revision>` before taking another action; never infer
success or automatically replay submission.

Scheduling records a Process trigger under the signed employee's tenant and Enterprise. The system checks the Editorial scheduling permission and the effective Workflow create-trigger route. Review submission, inspection, task claim and completion use their own Workflow permissions. On a shared runtime the Process facade executes each admitted operation. On separate runtimes Editorial forwards the original access token over HTTPS and preserves an existing private receipt key on mutations. An uncertain response requires inspecting Process before taking further action. Cron owns job execution.

Editorial owns editorial truth and readiness. Process owns workflow execution and task state. CMS owns page/component composition, Media owns binaries, and Nexus owns customer-facing renderer implementations.

News and Blog policies come from the governed `editorial:init-v001` reference
release, displayed as Editorial foundations in Initialization data. Content-type
policy is Staged-only reference data, not a public article projection. Its schema
declares `mutationPolicy.allowedStages: ['STAGED']`; articles and translations
retain publication-required source metadata and Online projections stay read-only.
Validate/install the foundation through Data Exchange before dependent authoring.
Missing or inactive saved policy blocks validation and review rather than trusting
a browser-provided policy.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

nRouter supplies the shared category `moduleInternal`.
This module also contributes category policy through its own `config/properties.js`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

Remote workflow callbacks accept only scoped Workflow runtime credentials and opaque execution handles. Claim the current action from Process before using its context; never accept caller-supplied decisions. Editorial enforces exact revision/instance correlation, optimistic decision mutation and publication through nPublish. Human authoring permissions stay on the existing authoring APIs. See `llm/contracts/README.md`.

After the Process claim succeeds and its source context is valid, the callback uses nAuth's existing internal system auth data for the bounded domain persistence request. Preserve the original principal metadata and keep this request local; never grant those groups to the incoming runtime token or acquire persistence authority before a successful claim. The existing schema policy, exact revision/instance checks and nPublish owner still apply.

The existing Online publication target likewise requires a scoped Editorial runtime principal and the Online role before using internal auth data for its target-local persistence. Incoming runtime claims remain unchanged.

The [Editorial authoring labels](data/backoffice/editorialAuthoringPresentation.json) support sparse tenant overrides and per-key English fallback. `maximumDraftBytes` bounds canonical draft commands.

## Exact article withdrawal

The existing secured `POST /authoring/articles/:articleCode/withdraw` requires
`publicationCode` and the inspected nPublish `expectedRevision`. The article
revision and publication concurrency revision are different values, and zero
is a valid publication revision. Axis prepares a fresh exact-source inspection,
shows identity/state/revisions and requires explicit confirmation. No mutation
is sent while preparing.

Editorial reads the actual tenant-scoped article and requires its current
publication pointer, exact source revision and Editorial article root to match
the owning publication. A body-supplied model cannot select another route root
or replace lifecycle evidence. nPublish retains concurrency, state transitions,
target withdrawal and audit authority. Only confirmed WITHDRAWN evidence allows
a conditional article status update; the publication reference remains recorded.
If withdrawal completed but article readback failed, inspect again and explicitly
reconcile the same withdrawn publication. There is no automatic replay.

Partners may customize labels/theme through the existing Axis presentation seam
and tighten owner policy in a later-layer Editorial service. Preserve exact
article/publication correlation, original actor/tenant context, publication CAS,
retained history and failure evidence. Do not substitute the article revision for
the nPublish revision or grant persistence authority in the browser.
`editorialWithdrawalContract.test.js` covers valid/zero/stale revisions, denied
reads, wrong roots/pointers, exact retry reconciliation and article CAS failure.
Live acceptance additionally requires public detail HTTP 404, not a denied or
failed delivery request.


## Draft revisions and localized copy

See the [draft revisions and localized copy](llm/contracts/README.md#draft-revisions-and-localized-copy) for exact admission, failure and recovery boundaries.

## Atomic Online publication and source ownership

See the [atomic online publication and source ownership reference](llm/contracts/README.md#atomic-online-publication-and-source-ownership-reference) for exact admission, failure and recovery boundaries.

## Configured article image intake

The draft workspace optionally projects `mediaIntake` contract version 1 from
`editorial.authoring.mediaIntake`: a source-context code and bounded inert
English/Arabic copy. It contains no folder, provider, URL, credential or upload
permission. Layer the purpose/copy in module configuration; Media owns current
safe contexts, folder/format selection and file-specific policy. A missing or
incompatible purpose disables inline intake while preserving article inspection.

Axis uses the employee’s Staged Media scope to upload and inspect an image. The original reference and digest bind the result. An uncertain upload requires readback before draft association. [Media intake contract](llm/contracts/README.md)

Review setup and content readiness are separate. A saved READY article still
requires its selected published Process definition. On a fresh deployment, review
the explicit `editorial:editorialWorkflows` selection in Data Exchange →
Initialization data on the Process runtime, validate its contribution plan, then
install through the ordinary nImport operation. Do not make this release implicit
or install it from an acceptance harness. Existing provenance still requires the
separate reviewed adoption/migration contract.

Review reports a missing Process definition as `ERR_EDT_00009`. A remote denial keeps its 401 or 403 status. An unconfirmed response requires inspection of the saved revision and Process instance before resubmission. [Review and recovery contract](llm/contracts/README.md)

Archived articles retain read-only inspection of the saved root and its exact translations under the employee’s scope. Editing and publication still require an active content policy. [Archived inspection contract](llm/contracts/README.md)

The secured article workflow GET resolves the current saved article under the
original employee's `editorial.workflow.read` authority. A caller-supplied
workflow reference is never a selector. Inspection follows the exact saved review
reference, or the source-derived deterministic revision identity when submission
was not confirmed. It correlates Process context and rechecks the article before
returning evidence. A typed missing Process instance reports review-specific
`ERR_EDT_00013` (404); denied and uncertain reads retain their existing status.
Inspection never starts, claims, completes or repairs a workflow. The composed
`editorialWorkflowInspection.test.js` covers the actual controller/facade path,
saved source scope, forged pointers, changed revisions and remote/colocated reads.

## Featured image readiness

The saved article workspace includes Framework-owned EN/AR `featuredMedia` guidance and an inert link to the exact authorized Media review workspace. Save a changed selection before inspecting it. Validation, workflow submission and publication require the referenced image to be active, public, READY and to match the immutable Media version, verified physical bytes and current activated pointer. The article revision and image metadata are rechecked before effect. A visible preview is not publication proof. No image is automatically approved or published. A user holding the permissions for all stages may perform them. Legal hold is preserved.

Activation routing is owned here: editorialWorkflows uses the Workflow receiver.
Declare only the logical targetModule in the existing module-owned activation-data
configuration. nService derives its unique importable server from nConfig's
canonical deployment ownership. Keep manifest-required/USER/ACTIVATION policy,
permissions and installed provenance unchanged; routing does not select an
EXPLICIT release or grant access. Projects override only genuine deployment
differences. See [activation routing](llm/contracts/README.md#activation-routing).

Editorial contributes `data.dataReleases.contributionDefaults.editorial.accessDefinitions` and `data.dataReleases.contributionDefaults.editorial.processDefinitions`. Eligible Init profiles discover access definitions. Operational Workflow receivers discover Process definitions for admitted peer actions. Explicit receiver contributions take precedence. nImport checks release selection, tenant and destination. [Receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults)

Project acceptance fixtures belong in testing. `projectRuntimeAcceptance` supplies them to the owner command with its environment bindings. The owner enforces approval, tenant and preflight checks. [Acceptance inputs](../../../nodics.foundation/modules/nTooling/llm/contracts/tooling-governance-contracts.md#acceptance-only-project-inputs)

### Public article attribution

Select the authors on the saved article and submit its exact revision. Axis displays the names attached to that review. A change to a selected name or author eligibility requires a new revision and review. A successful publication carries only the reviewed author codes and display names to the same Site and language as the article. Earlier publications retain their original attribution. Public readers omit the name when a publication contains only author identifiers.
