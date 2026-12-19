# Governed Media Library And Publication Initiation

## Ownership

Media owns library metadata and byte lifecycle. The existing generated
`DefaultMediaService` remains persistence authority; no new repository, registry,
schema or publication state machine is introduced. Media's existing retained
version provider delegates to nPublish and Process for approval. CMS owns its
media dependency coordination, not Media publication state. Axis renders the
module-owned `axis.workspace.backend-operations` contract already installed in
the client; it must not fall back to disabled schema APIs.

## API

All paths are relative to the authenticated Media module endpoint selected by
existing runtime routing, normally `/nodics/media/v0`. Do not hardcode a host.

| Method | Path | Input | Result under `data` |
| --- | --- | --- | --- |
| GET | `/library` | Optional `code`, `folderCode`, `status`, `pageNumber`, `pageSize` query | `{items,pageNumber,pageSize,hasMore}` |
| GET | `/library/:mediaCode` | Empty body/query | One current metadata DTO with `commands` |
| POST | `/library/publications` | `{mediaCode,versionId,publicationCode,expectedChecksum?}` | `{publicationCode,mediaCode,versionId,state,revision,workflowRef?,approvalRequired:true}` |

Use the listing's exact-code filter or inspect route to obtain the current
version before submitting a request. Page defaults are 1 and 50; page size is
1–100, page number 1–10000. `hasMore` conservatively indicates a full page;
it is not an exact total and the next page may be empty. Filters are exact
bounded identities, not raw queries, regular expressions, URLs or provider paths.
No count/search/export endpoint is added.

Only human access-token requests with matching signed tenant and nonempty
signed `authData.entCode` are admitted. Tenant/enterprise/query/transaction
contexts supplied in bodies are rejected, not merged. Reads require
`media.storage.policy.view`, using the canonical nRouter permission resolver.
Reads include the signed enterprise's records and unowned PUBLIC records. Other
enterprises' records and unowned PRIVATE/SIGNED metadata are excluded; owner
result scope is rechecked before projection. This is not a delegated-enterprise
or platform-global library permission. Customize a broader scope only through
an independently reviewed owner authorization contract, not a body flag.

DTO fields are code, bounded name/description/folder/format/MIME/extension/status/
access, valid sizeBytes, versionId, publicationRequestAvailable and commands.
No stored filename, provider code/key/path, URL, inline bytes, credentials,
checksum journal, owner proof or raw publication model is returned. DTOs are
new objects; cached/provider rows are not mutated. Responses and failures use
`Cache-Control: no-store`; provider errors are replaced with fixed
`ERR_MED_00023` without original cause, private message or driver details.
Publication initiation failures may name only the fixed stage (`INSPECT`,
`RETAIN`, `CREATE`, `VALIDATE`, or `REQUEST_APPROVAL`). Server diagnostics add
only a validated owner error code, never the original message or cause. This
distinguishes failed owner boundaries without exposing provider internals.

After an uncertain or failed approval start, inspect the existing request and
retry with the same `publicationCode`, media code and exact version. A retained
`PENDING_APPROVAL` publication re-enters nPublish's existing approval request
path, using the committed workflow identity rather than creating another
publication. Process alone decides whether exact replay is complete and safe;
an incomplete native start still requires Process recovery. This does not
approve, activate or automatically retry publication.

## Exact Versions And Commands

Library reads resolve the installed Media model. Ordinary unversioned records
are readable with `versionId:null`; a stored counter is not claimed as immutable
publication evidence. Versioned models must declare CURRENT read selection;
HISTORY or ambiguous metadata cannot masquerade as current. Generated reads
receive original authenticated context, fixed scope and `skipcache:true`.

`publicationRequestAvailable` and the `requestPublication` command require:

- an active READY scoped row and a valid numeric exact source version;
- all create, validate and requestApproval permissions under `publish.lifecycle`;
- `process.instance.start` and `process.definition.read` permission plus the
  original authenticated bearer propagated only from the trusted HTTP context;
- selected Media retained provider in STAGED, installed CURRENT metadata and
  the existing registered Media domain/workflow/version providers;
- installed transaction capabilities proving multi-record atomicity and context
  propagation for source retention;
- the existing Media storage facade's `publishEnabled` guard remains satisfied.

The selected existing nPublish workflow provider must expose its configured
Media policy, local module ownership with explicit STAGED publication and explicit Workflow/OPERATIONAL target. Using that
target and the original human bearer, Media reads `/definitions/:code`, then
`/definitions/:code/versions`, then rereads the definition. It requires an active
PUBLISHED Media-owned definition, an exact active PUBLISHED current version,
and an unchanged current pointer. Each lookup is single-attempt and bounded
to five seconds; at most 100 version rows are accepted. Denial, absence, draft
state, racing pointers, unsupported adapters or transport uncertainty suppress
commands before capture. No source manifest is silently installed.

`publicationReadiness.workflowDefinition` reports `PUBLISHED_CURRENT`, `BLOCKED`
or `UNCONFIRMED`, with the selected code, proven version when available, workflow
owner, and an actionable blocker otherwise. The explicit native release is
`media:mediaPublicationWorkflow`; installing and publishing it remains a
separate governed operator action. Source prerequisites do not certify Online
delivery or connected installation qualification.

`publicationReadiness.blockers` names failed prerequisites with fixed safe
`code`, `owner` and `message` fields. Missing caller grants additionally list
only the fixed required permission names. `publicationReadiness.message` is a
bounded plain-text summary (at most 512 characters), never a provider exception,
path, credential or causal diagnostic. Source or caller failure makes workflow
availability `NOT_INSPECTED`: it does not claim a workflow is absent. Connected
Process read uncertainty is distinct from a successfully inspected but invalid
published definition/version. The generic client's message-path descriptor
is declared as `readSource.unavailableMessagePath:'publicationReadiness.message'`
under the approved BackOffice contract. Axis displays it only after fresh
inspection identity matches, as bounded plain text, retaining the fixed fallback
for missing, malformed or oversized values. It has no authority influence.
These diagnostics never enable commands.

nService response-owned `metadata.remoteHttpFailure` takes precedence over local
error normalization for this classification. A different or denied HTTP response
cannot become absence merely because the local error catalogue maps it to 404.

Only a completed Process read returning the recognized `ERR_PROCESS_00002`
with HTTP 404 is classified as `PROCESS_MEDIA_DEFINITION_MISSING`. It names
the separately selected `media:mediaPublicationWorkflow` release; installing
Process foundation does not install this explicit contribution. Denials,
unknown 404s, routing failures and lost foreign-status diagnostics remain
`PROCESS_INSPECTION_UNCONFIRMED`, never proof of missing or approved workflow.

When retained publication is selected, `exportReferenced` pins the installed
CURRENT row's real version and canonical full retained metadata. Byte count,
SHA-256 and access/size bounds must match exactly; a second fresh read must
match the entire projection and provider locator. Races reject rather than
substitute latest metadata. No locator leaves the exported asset. Unselected
legacy export remains unversioned and never fabricates a version pin.

The POST repeats these checks and freshly rereads the row. Stale versions,
missing versions, inactive rows and ambiguous identities reject before capture.
The request accepts an integer or its canonical decimal string so the existing
generic text field can carry the version; fractions/scientific notation reject.
`publicationCode` is a bounded stable nPublish request reference, not a new
idempotency journal. Reuse it for a retry of the same asset/version. Existing
`createGoverned` capture/retry identity checks continue to protect immutable
retained bytes and concurrency. A metadata change after the fresh read does not
change the explicitly selected immutable version or permit latest-version
substitution. Provider/Process uncertainty is not compensated by Media Library;
reconcile through the existing nPublish operations and original reference.

If the Staged activation response is lost, the Media version provider reads the
Online receipt for the original operation. It reports success only when the
current pointer and receipt match the publication, manifest, asset and captured
predecessor. This read does not repair a pointer or resend deployment.

The owner flow is controller -> library facade -> library service -> existing
storage facade -> Media version provider -> nPublish create/validate/request
approval. It never invokes approve, activate or supplies Process decisions.
The older human POST `/publication/requests` is mapped through the same library
checks, retaining its `result` envelope with the safe initiation DTO. It accepts
only the same fields; it is not a legacy escape around the scope/version
checks. Internal trusted version-provider operations retain their existing owner
contracts and are not exposed as arbitrary browser dispatch.

Coordinated CMS publication supplies `expectedChecksum`, a lowercase SHA-256
digest pinned by the CMS manifest. Media validates it against the scoped current
row, retained capture and any existing publication replay before further effects.
Omitting it preserves the existing native exact-version request contract; it
does not permit the coordinated client to omit the CMS checksum. `workflowRef`
is returned only from the actual stored publication, never invented by a client.
Axis may explicitly initiate each missing asset and complete its existing Process
task with the same authenticated employee. Every Media and Process permission
and decision policy still applies. CMS and Media remain separately audited,
non-atomic publications; partial failures require inspection and explicit resume.
Readiness consumers must not interpret an available request command, READY
metadata, or APPROVAL_PENDING as approved Online publication. Online evidence
continues to come from existing nPublish state and exact target receipts.

## Read-Only Pointer Batches

The existing service-authenticated target status route also accepts
`{mediaCodes:[...]}` instead of one `mediaCode`. It rejects empty, duplicate,
invalid and oversized selections before reading; the bound is the effective
`media.publication.maximumAssets`. The response is ordered
`{statuses:[{mediaCode,status}]}`, where status is the existing version/revision
DTO or null for no activation. No byte, provider locator, approval or mutation is
added. Transport rejects missing, reordered, foreign or malformed evidence.

CMS may read the pointer batch before inspecting exact retained metadata and
target bytes, then reread it after all byte checks. Every qualified dependency
must retain the same exact pointer and revision; changes fail closed. For N
active assets, the default owner uses three remote reads: two pointer batches
around one exact integrity batch on the existing service-only reconcile route.
Its input is `{assets:[{mediaCode,manifestCode}]}`. The complete unique selection
must satisfy `maximumAssets`, safe Media codes and SHA-256 manifest identities
before any read. Mixed mutation/operation fields and extra asset selectors are
rejected. Each item still invokes existing retained cleanup reconciliation with
the original trusted context; no parallel mutation, repair or deletion is added.
The ordered `{results:[...]}` acknowledgment must contain every exact identity
and boolean intact/active evidence plus protected=true, repaired=false and
deleted=false. Corrupt/inactive bytes do not qualify. Pointer-only overlays keep
N+2 remote reads. Legacy owner overlays
without batch support retain the single-asset inspection contract. Neither
batching nor UI display caching substitutes for target integrity or approval.

## Workspaces And Customization

`media-library` at `/media/library` and All Media (`media`) at `/media/items`
publish the configured listing workspace rather than a schema workbench target.
The form at `/media/publication` is `media-publication-requests`, requires all
read/create/validate/requestApproval and Process read/start navigation permissions.
Capability metadata is static across runtimes: publication navigation is ACTIVE
as a supported surface, not evidence that initiation is currently qualified.
Both workspaces declare
`ownerSelector:{runtimeRoleCode:'WCMS_STAGED',publicationRole:'STAGED'}`;
the generic Axis renderer must resolve that exact registered owner, never
silently select Online. The API always
rechecks installed readiness; navigation configuration is not qualification.

Workspace endpoint descriptors use `/nodics/media/v0/library` and
`/nodics/media/v0/library/publications`: the native generic renderer resolves
absolute paths against the selected origin, not against its module prefix.
Projects changing the configured API prefix must override these descriptor
leaves consistently; no host or credentials are embedded in metadata.

The generic form uses FIELDS transport, `mediaCode`, decimal-text `versionId`
and an IDEMPOTENCY field named `publicationCode`. It does not use MODEL transport
or accept arbitrary publication-domain/root/source-version bodies. Optional
`mediaCode`/`versionId` URL context only prefills the form; it is not authority.
The listing declares a bounded `rowNavigation` action to `/media/publication`,
passing only the selected row's code as `mediaCode`. The form's `readSource`
performs a fresh GET `/nodics/media/v0/library/{mediaCode}` with no query/body,
then resolves and freezes its required `mediaCode`/`versionId` fields from the
inspected record. No identifier copying or version from a stale list is needed.
The generic Axis renderer must find exactly one returned `requestPublication`
command matching the fixed POST method and both inspected code/version fields
before enabling submission. A denied, changed or failed inspection clears stale
eligibility. Returned command paths are not executable routing authority.
The operator must explicitly submit the form; navigation and inspection never
POST, grant permissions, install workflows or approve/activate publication.

Canonical workspace definitions live in `data/backoffice/mediaLibraryWorkspaceData.js`
and are projected by the existing capability provider. They are declarative UI
data, not a separate import release or configuration catalogue. Override only
desired presentation leaves in `media.library.workspace` and
`media.library.publicationWorkspace` through existing module/project/runtime
configuration. Preserve fixed owner endpoints, DTO field names, permissions,
version semantics and strict BackOffice workspace validation. Mergeable service,
facade and controller exports remain replaceable through normal hierarchy.
Do not copy them into Kickoff or add a project-level publication implementation.

## Verification And Deployment

The [owner manifest](../../data/manifest.json) declares
`media:mediaPublicationWorkflow` under `init-v001`. Verify its checksum,
`mediaPublicationApproval` definition
code and current reviewer/decision policy. Select the exact observed version
from the existing init catalogue, not a historical version in client or repair
code. A fresh installation publishes its first immutable numeric graph version;
that numeric version is not the data release version. After installation, future
changes require a higher immutable release and successor graph through the
existing installer. Running tasks retain their pinned versions. Never infer
qualification from a numeric graph version alone, overwrite an installed release,
borrow CMS approval, or install a parallel Media workflow code.

The successor declares native `actorPolicy` requiring
`publish.lifecycle.approve`, enterprise context `enterpriseCode`, and requester
context `requestedBy`. `mediaReview.policy.decisionContract` supplies the exact
seven-field APPROVAL contract with required rejection reason, maximum 1000
characters. The existing nPublish actor mapping verifies the stored maker;
authenticated login ID is journaled with the pending publication revision and
selected immutable Process version. Neither body requester nor service fallback
can supply it. Process enforces native reviewer access rights, allowing the
requester to approve when authorized; no approval grant
is added. Existing reviewer assignments remain the supported customization path.

Library readiness verifies the current published candidate's actual actor and
decision policies. Legacy v1 and policy overrides that weaken these guards are
blocked for NEW requests with `PROCESS_MEDIA_DECISION_POLICY_REQUIRED`.
Operators explicitly select this release on the Process destination, validate,
then install/update through Axis. Existing v1 tasks require separately governed
Process recovery, not generic completion, automatic retirement or repinning.

Run `node --test nodics.wcms/modules/media/test/mediaLibraryContract.test.js`
from the framework root. Isolated fixtures cover projection/privacy, tenant and
enterprise denial, injection/page bounds, ambiguous/provider failures, true
CURRENT model prerequisite, missing operation grants, stale version rejection,
real Media createGoverned delegation, stable reference retry, no automatic
approval/activation, callbacks and strict BackOffice metadata validation.

The Media owner contributes Staged provider/transport registrations and source
versioning through explicit publication-context bindings in ordinary owner properties. Registration does not enable retained
publication: `versionProviderEnabled` stays false, connections stay unselected,
and installed storage/Process/target qualification remains mandatory. A deployment
may explicitly keep versioning off through an ordinary effective property override. No workflow/data import,
metadata backfill, restart or certification follows from registration. CMS owns
dependency coordination; BackOffice
owns refreshed registry/permission projection; Axis owns route presentation and
the joint visual acceptance. Canonical framework product documentation may be
promoted by its documentation owner; that shared source is outside this batch.

The publication workspace reuses the existing library listing as its default asset picker. A declared readSource parameter selects the inspection tab through the generic Axis workspace; command admission still requires the fresh owner DTO and explicit submission.

### Acknowledged request handoff

The request form declares `resultSummary` for state, publication reference, Media code and exact version, plus inert `resultNavigation` to `/process/tasks` mapped from the returned `workflowRef`. Axis displays only acknowledged own scalar values, including version zero. It offers the link only when Process tasks is authorized and the workflow reference exists. The destination still enforces its own access. Equivalent background metadata refresh cannot erase the receipt, regenerate its reference or re-enable the completed command. Explicit Refresh inspection performs a fresh owner read before any new intent; it never submits or approves. A different actor or source retires the prior receipt.


## Exact retained review evidence

Media exposes two read-only Staged endpoints for a publication's captured source:
`GET /library/publications/:publicationCode/review?localeCode=en|ar` and
`GET /library/publications/:publicationCode/review/image`. Both require human
access tokens, the existing nPublish read access groups, `media.storage.policy.view`
and `publish.lifecycle.view`; image bytes additionally require `media.content.read`.
These are intersections of existing rights, not new grants or public delivery.
The module retains `mediaManagement` exposure and independent API authorization.
Unselected retained publication or Online source roles reject before inspection.

The owner reads the exact nPublish Media root/source and uncached retained manifest,
checks its full digest, tenant and existing library enterprise scope before provider
IO, and projects only captured name, actual metadata version, MIME, byte count and
SHA-256. It never reads current Media to stand in for an older reviewed source.
Provider locators, filenames, URLs, private context and credentials do not enter
this DTO. Metadata reads perform no provider IO and do not prove byte availability.
`previewAvailable` reflects only configured bounds/type and the current permission;
opening the image independently verifies exact retained bytes and checksum.

Preview accepts only bounded PNG/JPEG/WebP/GIF, with no-store, nosniff, restrictive
CSP and no public fallback. Unsupported types, excessive sizes or denied rights
retain useful metadata without enabling inline preview. Storage reads preserve the
original tenant/authentication context and narrow the provider read to that asset's
exact byte count. Review does not create or update assets, approve a task, activate
Online content or make a historical request current.

Customize `media.library.review` inert EN/AR presentation, a narrower raster type
subset and `maximumPreviewBytes` within the publication maximum. Media's provider,
retained manifest and scope checks remain authoritative. Optional working-asset
handoffs reuse the existing Media capability and frontend catalogue admission;
opening them performs fresh current inspection and sends no publication command.
The frontend correlates task publication/root/source identity, hashes preview bytes,
retires old actor/source responses and revokes image URLs. Process's existing pinned
review context and decision policy remain unchanged. Completed detail tasks already
carry that bounded context; no workflow history or actor policy is rewritten.

`mediaPublicationReviewContract.test.js` composes actual owner inspection, controller,
facade and content handler with isolated generated-service/provider ports. It covers
positive/negative acknowledgements, no current-row fallback, scope and permission
denial before bytes, malformed identities, corrupt bytes, preview bounds and safe
customization. Native roles, private-provider storage and deployment readiness remain
separate acceptance gates; isolated checks do not certify a customer environment.

## Retained image consumers

`DefaultMediaDependencyReadinessService.inspectAssets(publication, selection, request)` accepts bounded exact saved asset selections under the original request authority. It verifies retained metadata, immutable versions, physical bytes and a fresh activation-pointer read. Unavailable providers and changed pointers do not qualify. It returns the existing exact Media inspection handoff without executing any stage. Legal hold is retained; it is not implicitly released or treated as a publication ban. CMS keeps sealed-bundle selection; Editorial keeps saved featured-image and revision selection.

## Exact retained review evidence reference

Media exposes two read-only Staged endpoints for a publication's captured source:
`GET /library/publications/:publicationCode/review?localeCode=en|ar` and
`GET /library/publications/:publicationCode/review/image`. Both require human
access tokens, the existing nPublish read access groups, `media.storage.policy.view`
and `publish.lifecycle.view`; image bytes additionally require `media.content.read`.
These are intersections of existing rights, not new grants or public delivery.
The module retains `mediaManagement` exposure and independent API authorization.
Unselected retained publication or Online source roles reject before inspection.

The owner reads the exact nPublish Media root/source and uncached retained manifest,
checks its full digest, tenant and existing library enterprise scope before provider
IO, and projects only captured name, actual metadata version, MIME, byte count and
SHA-256. It never reads current Media to stand in for an older reviewed source.
Provider locators, filenames, URLs, private context and credentials do not enter
this DTO. Metadata reads perform no provider IO and do not prove byte availability.
`previewAvailable` reflects only configured bounds/type and the current permission;
opening the image independently verifies exact retained bytes and checksum.

Preview accepts only bounded PNG/JPEG/WebP/GIF, with no-store, nosniff, restrictive
CSP and no public fallback. Unsupported types, excessive sizes or denied rights
retain useful metadata without enabling inline preview. Storage reads preserve the
original tenant/authentication context and narrow the provider read to that asset's
exact byte count. Review does not create or update assets, approve a task, activate
Online content or make a historical request current.

Customize `media.library.review` inert EN/AR presentation, a narrower raster type
subset and `maximumPreviewBytes` within the publication maximum. Media's provider,
retained manifest and scope checks remain authoritative. Optional working-asset
handoffs reuse the existing Media capability and frontend catalogue admission;
opening them performs fresh current inspection and sends no publication command.
The frontend correlates task publication/root/source identity, hashes preview bytes,
retires old actor/source responses and revokes image URLs. Process's existing pinned
review context and decision policy remain unchanged. Completed detail tasks already
carry that bounded context; no workflow history or actor policy is rewritten.

`mediaPublicationReviewContract.test.js` composes actual owner inspection, controller,
facade and content handler with isolated generated-service/provider ports. It covers
positive/negative acknowledgements, no current-row fallback, scope and permission
denial before bytes, malformed identities, corrupt bytes, preview bounds and safe
customization. Native roles, private-provider storage and deployment readiness remain
separate acceptance gates; isolated checks do not certify a customer environment.

Historical documentation provenance release 0.0.2 preserved article bodies and stable routes while correcting source integrity/navigation metadata. The [manifest](../../data/manifest.json) now selects its forward successor; prior exact bytes remain in test fixtures. Source validation does not install, approve or publish this release.

## Staged publication use inspection

Start with the authored asset and actual target. Count distinct rights
decisions separately from layout placements. A human needs
`media.storage.policy.view` for this signed read. Inspect the scoped public
READY asset at its current version and SHA-256.

| Use | What Media checks |
| --- | --- |
| Original item | Match the owner reference and uppercased target schema to the stored owner type. Match the stored module too. If absent, the target module must equal the schema. A matching item code alone is insufficient. |
| Intentional reuse | An explicit `reusable: true` covers reuse within the existing access and delivery boundaries. Set it once only if the owner permits the full resulting scope. Never broaden a restricted license to avoid reference checks. |
| Other or restricted use | Require one exact active reference for module, schema, item and asset with current license, approved use and rights, production permission and matching checksum and algorithm. A pending or inactive reference cannot qualify. |

When ownership looks equivalent, verify the authoring identity at source
before correcting it. Do not infer a module from a name, drop punctuation
to make owner types match or infer rights from Sample membership. Preserve
layout and impact references even when no additional rights decision is
needed. Keep holds on deletion and byte replacement independent.

Media verifies the active Online version and retained bytes and rereads the
current source and usage before returning scoped identifiers and digests.
The read never opens a review, grants rights, transfers bytes to Product or
changes an existing publication.

## Exact use readback

For intake and publication, recheck the same asset, owner, reuse decision, hold and permitted use after the asynchronous reads. Original use and explicit reuse need no extra reference approval. A different placement needs current evidence for that exact use. Intake can flag a missing right for review. Only publication also requires confirmed Online delivery.

Keep the signed employee, Enterprise, tenant, access permission, Staged role and supplied owner tuple stable across owner reads. Require exactly one Media dependency with the same code, source version and SHA-256, confirmed stored bytes and an active Online version. Repeat the current asset and use checks before returning the proof. A change of customer, target, rights, credential or source selection invalidates inspection. No new rights can be inferred from an image filename, placement or pending intake.

## Ownership across referenced Media transfer

Both referenced export paths require fresh, acknowledged READY evidence in the selected partition before reading storage. Carry the tenant to storage. Preserve publication and manifest identity over asynchronous reads. Unversioned transfer treats only an explicit true as reusable, following the Media schema and upload service. On Online, require the original Enterprise, purpose, owner type, reference and reuse decision before reuse or refresh. A legacy CMS reference based on the checksum compares against its own preceding checksum. Protect held assets against changed bytes. Check the upload acknowledgement again before placement or replication. Reconcile mismatches through Media. Do not infer rights from a byte match. Disabled providers must never receive health probes.

## Reviewing a restricted use in Axis

Select an inactive image reference in Staged Media usage. The read-only `GET /references/:referenceCode/review` checks the same signed employee and `media.reference.lifecycle.manage` as the write. Confirm the rights holder, source and licence for the displayed target. Approval leaves the reference inactive. Review it again and activate separately. Neither action publishes the image or grants general reuse.

The review binds the employee, scope, reference, target, image version, checksum and prior evidence. Changed evidence, a withdrawal, or uncertain acknowledgement requires inspection. Axis never retries a decision automatically. Retention, licence and publication checks still apply. A Sample can supply the file and intended use, never a reviewer decision.
