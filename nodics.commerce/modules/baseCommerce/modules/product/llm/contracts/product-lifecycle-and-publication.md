# Product contracts

## Human Publication Decisions

The [Product manifest](../../data/manifest.json) selects the `productPublicationWorkflow` definition. It declares the
`productReview` TASK's explicit `policy.decisionContract` as `APPROVAL`.
Process projects this declaration from the exact published version and supplies
bounded owner review context from its matching `product.applyPublicationDecision`
action. Axis renders this contract without Product-specific task-name rules.
Completion accepts a Boolean `approved` and optional bounded `reason`; rejection
requires a nonblank reason. Generic completion payloads fail validation.
Existing Process permissions and callback authority remain unchanged; this
presentation/decision declaration grants no reviewer access or activation.

Retry an interrupted submission with its original Product, Store, version and publication code. Product reuses the sealed root and checks its Enterprise. nPublish resumes validation at the recorded revision. If Process did not acknowledge a pending employee review, retry the same Workflow reference. Process must recognize the same requester and input. A retry cannot approve a review, reopen a rejection or activate the Product. Automatic bundles retain their own admission checks.

Install the selected contribution through the existing Process definition owner. Preserve its signed files, installed versions and pending task policy.
An existing version-1 instance remains bound to its original graph and does not
gain approval controls from a source update. Reconcile those pending instances
through governed lifecycle operations before starting any replacement approval;
do not complete them blindly, create duplicate publications or invent a migration.
The source change alone proves neither installed adoption nor live activation.

## Consumed Product Pins

Governed customer enrichment forwards the retained projection's exact
`publicationVersion` as Pricing's internal
`{productCode, storeCode, targetVersion}` reference. Duplicate Product results
must agree on that version. Caller-supplied pins are ignored.

Cart and merchant pricing use `DefaultProductDiscoveryService.consumerReferences`
with at most 100 identity selectors and the original owner scope. This internal
read requires activated STALE selection, exact generated retained readback,
tenant/enterprise/Store/locale identity and optional SKU/variant membership.
Inert activation, missing/foreign/duplicate retained rows, malformed versions,
failed reads and changed original context refuse without CURRENT/latest fallback.
Pricing independently verifies its approved Product reference and fresh target
proof before/after delivering an individual row. This is not publication,
employee admission or an authorization cache.

Run `test/productConsumerReferences.test.js` with Product digital availability,
Pricing row publication and Cart activated policy tests. These are isolated
source/in-memory integration checks, not installed runtime acceptance.

## Exact Product Graph And Activation

`DefaultProductPublicationGraphService.captureReferences(request, productCode,
storeCode)` reads bounded CURRENT records through generated services and returns
`{storeCode, records: [{schema, code, versionId, hash}]}`. Product owns all six
source types: Product, Product Localization, Variant, Variant Localization,
Category and Category Localization. Capture includes ready localizations, active
variants, category ancestry and category localizations. Cycles, absent ancestors,
foreign ownership, duplicate logical/localized identities and truncation reject.
The selection is sealed in `product.publicationReferences` by the next immutable
root save. Capture itself is read-only; it is not a cross-collection transactional
snapshot. Its exact references define publication membership, not a later query
for everything currently linked to the Product. Newer authoring additions belong
to a later captured root. Required locale rules reuse Product localization policy.

`DefaultProductGovernedPublicationService.create` connects capture to the existing
versioned Product update, then nPublish create, validation and approval request.
`POST /products/publication` accepts `{publicationCode, productCode, storeCode,
versionId}`. It never accepts caller-selected dependencies or an approval boolean.
The selected version is the optimistic original, not a replacement revision. An
interrupted root-save/create sequence reuses a matching captured successor; a
different publication identity or advanced root fails closed. An existing request
reuses its exact sealed source. Normal Process approval remains mandatory.

`resolve(publication, request)` requires `domain: product`, `rootType: product`
and a nonnegative scalar source-version string. Each generated source model must
be effectively versioned with `versionedReadMode: CURRENT`. Exact reads specify
both logical code and integer `versionId`, retain caller authorization at the
publication boundary, and verify
stored content checksums. Business `revision` is never substituted for versionId.
The immutable graph digest includes tenant/Product/Store scope and every exact
source reference. Approval validation records this digest; activation resolves
and compares it again. No mutable latest query occurs during activation.

The graph contributes to existing nPublish hooks:

- `DefaultProductPublicationAdapterService.resolveDependencies/validate`.
- `DefaultProductPublicationVersionProviderService.getVersion/getOnlineVersion/activate/rollback/reconcile`,
  declaring the existing nPublish `targetReceiptContract: v1`.
- `product.publication.targetTransportProvider` selects a separately qualified
  `DefaultProductPublicationTransportService`, implementing `deploy`, `rollback`,
  `withdraw` and `getStatus`; there is no local transport fallback or credential
  synthesis. Source operations require existing `runtimeRole.publication: STAGED`.
- The transport must preserve authenticated tenant, independently authorized
  Process/nPublish intent and immutable operation identity. Do not expose target
  methods as generic customer ingestion. Declared routes start inactive.

`DefaultProductPublicationTargetService` implements the target methods for an
existing ONLINE runtime. It is an internal owner service, not an authorization
boundary by itself. Secured transport/role composition and cross-runtime grant
tests must precede activation. It reuses generated `productPublicationManifest`,
`productPublicationPointer` and `productSearchProjection` services. The two new
target evidence schemas are non-versioned, uncached, generically read-only, and
use nDatabase's managed `revision` CAS. No raw driver or parallel approval/state
machine is introduced. Manifest records retain source references and projection
checksums, not another copy of immutable source records.

Preparation writes deterministic digest-qualified projections with status STALE.
They contain catalogue content only: no price/stock/coupon/budget snapshot is
captured. Product requires one confirmed nSearch document receipt per locale.
The registered index adapter checks the document identity and write outcome.
Legacy Store restoration reads each saved projection from its generated database
owner with the same tenant, Store, Product, locale, Enterprise and source hash
before indexing. An uncertain write remains eligible for ordinary owner recovery.
All locale persistence, index writes and refresh must finish before a pointer change. The provider uses nPublish's retained `activationOperation.key`
and `activationOperation.previousOnlineVersion`, never a newly inferred predecessor,
so a retry cannot silently displace a later activation. Pointer version
and operation receipt commit together via generated managed-revision save. The
receipt includes `operationKey`, `fingerprint`, `publicationCode`, `sourceVersion`,
`targetVersion`, `operation`, `version`, `previousOnlineVersion`, `scope` and
`committed`. The qualified `{version, receipt}` result additionally reports current
`activeVersion` and whether this is replay. The return value must be preserved through the
transport and nPublish qualification. Receipt history is bounded by
`maximumActivationReceipts`; exhaustion fails closed and does not evict evidence.

Rollback verifies retained projection hashes, reindexes and refreshes retained
documents through nSearch, and compares the expected currently
active version and switches only the pointer. It does not restore source rows or
operational values. A lost pointer-write response is recovered only by an exact
matching durable receipt. Retry after a later activation reports the old receipt
and the actual active version; generic orchestration must not label that older
version currently Online; the Product provider rejects that mismatch. Withdrawal
atomically marks the pointer inactive while retaining version and receipts.
Rollback and withdrawal keys include the retained activation-cycle key so renewed
approval cycles cannot replay an earlier cycle's rollback. Repeated calls within
one cycle retain their original operation identity.

After qualification, `product.discovery.activationService` may select
`DefaultProductPublicationTargetService`. For bounded rollout set
`product.discovery.activationScopes` to at most 100 unique exact `{tenant,
storeCode}` pairs. Only those stores use activation; other tenant/store pairs
retain their existing legacy reader path. `null`/omitted preserves runtime-wide
selection compatibility, while `[]` selects no stores. No wildcards, root filters
or request-controlled rollout overrides are accepted. Invalid configuration or
a missing reader for a selected store fails closed. A selected store with no
active pointer returns no products, never legacy or prepared content.
An unavailable PDP returns the shared `ERR_FIND_00004` HTTP 404 through
`NodicsError` and the standard response handler, not an ad hoc `statusCode`.
Pointer reads reuse Product discovery's existing internal service read context;
public caller authData is not modified and no mutation authority is granted.
Activated consumer reads refresh price and availability through the existing
Product enrichment calls to Pricing, Inventory and DigitalCore, preserving tenant,
enterprise and selected store. Each result set uses one Pricing batch and one
physical Inventory batch, deduplicating Product codes and SKUs. Digital offers
are excluded from that Inventory batch. They do
not reuse potentially stale indexed summaries or mutate retained catalogue
projections. The Pricing and Inventory owners resolve their approved Store
rollouts independently of Product admission. Missing required owners or summary
providers, and rollout or policy read failures, reject enrichment.
Consumer Pricing currency comes from one current, active, tenant/enterprise-matched
Store read per result set. Neither a public currency parameter nor the global
USD publication default can override that selling currency. Missing, inactive,
foreign or malformed Store currency fails closed; retained prices are not a fallback.
Consumer enrichment batch-loads the already-selected projection identities from
the retained generated projection service (search documents may omit enterprise).
Code, tenant, store, Product, locale, publication version and source hash must
match; incomplete or ambiguous retained reads reject. Enterprise scope comes
from those retained projections, requiring one consistent non-empty enterprise and matching tenant
and store. Authenticated enterprise mismatches reject. Public query/header
enterprise values never select policy scope; the caller request remains unchanged.
No Store seed or hardcoded enterprise fallback is used for this resolution.
`consumerAvailability` classifies digital offers only from retained localized
attributes and calls DigitalCore's internal `availabilityFromProjection` once
per distinct Product at quantity one. This reuses Promotion's approved
source-Product/Store policy and generated-batch resolution; request quantity,
batch and promotion selectors never reach that owner. Promotion currently has a
single-Product pool operation, so different digital Products require distinct
owner calls; repeated rows do not. No per-row catalogue lookup is added.
An eligible coupon returns `{available: true, status: 'IN_STOCK', acquisitionRequirements}`;
requirements are Promotion's public REWARDS/CERTIFICATES/BOTH DTO. Missing canonical
policy returns explicit null and false/OUT_OF_STOCK; copied Product attributes never
substitute for it. Exhausted, sold or reserved supply returns false/OUT_OF_STOCK
while retaining known requirements. All counts, priceRef, batch/promotion
references and protected fields are discarded. Missing/failed owners, malformed
availability and conflicting physical/digital rows reject without indexed or
warehouse fallback. Only DigitalCore's typed ERR_DIGITAL_AVAILABILITY_METADATA
is contained per item as false/OUT_OF_STOCK in customer summaries, so a malformed
offer cannot hide valid coupons. Direct Cart classification remains strict;
saleMode is not canonical delivery metadata. Missing/unqualified owners and
scope, SKU, permission or persistence faults are not swallowed. Coupon-only result sets do
not require Inventory; mixed/physical sets preserve activated Inventory checks.
The existing search-enrichment inventory enable flag still controls availability
enrichment; disabling it does not restore indexed availability.
This live correction applies to pointer-selected STALE projections only.
Publication-time `enrich/availability` snapshots and legacy CURRENT discovery
remain unchanged: do not query pinned digital supply while preparing new content,
rewrite immutable projections, or expose prepared versions to fix a display.
Later Product layers override `consumerAvailability`; DigitalCore layers override
`availabilityFromProjection` through mergeable members while preserving owner
validation and redaction. Run `test/productDigitalAvailabilityContract.test.js`,
`test/productGovernedPublicationContract.test.js` and DigitalCore's
`test/digitalCartAvailabilityContract.test.js` for positive, exhausted, mixed,
scope/failure, batching and override evidence. These isolated tests do not prove
native browser acceptance after integration/restart.
Live policy-change and rollback checks must reuse the identical public URL,
without cache-busting parameters.
Internal variant-to-SKU resolution uses `DefaultProductDiscoveryService.resolveVariantSku`
and the same pinned search path; unpublished or unknown variants cannot fall back
to mutable source records. Internal SKU maps remain excluded from public responses.
Every selected customer request pins active
version identities once, including bounded catalogue pagination. Search and
projection-store fallbacks select only those versions; explicit unavailable
bindings reject rather than fall back to legacy/current or prepared data.
Array filters use the existing nSearch terms contract and are translated to
`$in` only for the database fallback. Public request fields cannot choose a
publication version. Legacy withdrawal/compensation is limited to CURRENT
projections and restore rejects version-qualified snapshots. Retained governed
projections remain STALE even while pointer-selected; status alone is not an
Online visibility authority.

For isolated local delivery qualification, the deployment owner may select on
COMMERCE only (never a global publish switch):

```js
product: { discovery: {
  activationService: 'DefaultProductPublicationTargetService',
  activationScopes: [{ tenant: 'default', storeCode: 'localProductQualificationStore20260929' }]
} }
```

After coordinated build/restart, capture a qualification root into this Store
through the existing governed create API and normal Process approval. Verify
public discovery and PDP show A; author a changed localized name through the
generated Staged API, capture/approve B, verify B, then perform the normal
revision-qualified rollback and verify A again with fresh requests. Verify a
nonselected store remains unchanged and prepared/nonactive versions are absent.
Use a dedicated qualification root to avoid changing application content. This
source/test coverage does not itself establish deployed delivery qualification;
record actual API observations and receipts separately, preserving old failures.

Owner defaults `maximumDependencies`, `maximumActivationReceipts` and
`maximumActiveProducts` are layered in existing Product properties. Later modules
may change bounds or transport bindings, not tenant isolation, exact references,
CAS semantics or approval provenance. Above the active-product bound, reject;
do not serve a truncated catalogue. Customer-facing live Pricing/Inventory and
checkout checks retain their existing owning authorities.

**Schema qualification.** The six Product source schemas select the owner’s
`schemaPolicies.product.catalogueVersioned` policy. Its Framework defaults are
`isVersionedEnabled: true` and `versionedReadMode: CURRENT`. Before serving
migrated records, qualify the installed versioned database and service implementation
together with the effective runtime model. Provider selection, database migration
and publication admission each follow their existing owner process.
Explicit publish-kind module composition must be selected by the
owning runtime profile after migration; global `publishEnabled` is not a safe
substitute. Remaining gates include installed source/target schema and search
index qualification, deployed authoring capture, authenticated transport and
workflow callback provenance, deployed receipt/reconciliation integration, real
search visibility/rollback, cross-runtime failure tests and live acceptance.
The focused `test/productGovernedPublicationContract.test.js` uses in-memory
generated-service doubles and does not establish those live guarantees.

### Owner Integration And Deployment Selection

Product discovery supplies its effective default and maximum page sizes to the generic query
builder and uses the same bounds for its projection fallback. A separate candidate limit
may govern text filtering before the selected page is returned. Publication and localization
each enforce their own batch size. Search publication resolves its configured localization
index before changing stored projections. READY locale records and Product's effective
required locales and fields govern localized content.

An authenticated human Staged publisher with `commerce.product.publish` uses
Product's canonical local persistence authority for exact generated graph reads
and the `publicationReferences`-only versioned root update. This does not grant
the employee admin/operator groups or generic schema access. Root reads and seal
writes require signed tenant/enterprise and exact Product identity. Dependencies
may have the same enterprise or no enterprise field, reflecting the shared
Category/localization contract; explicit foreign, null and empty enterprise
values remain denied. Neutral reads require an unforgeable, request-local context
created only after a verified root read. Current reads bind Product/Variant
parents and referenced Category ancestry; immutable reads additionally require
the exact sealed schema/code/version/hash. Returned rows independently match
that membership before closure validation or a seal write. The helpers never
admit arbitrary tenant-wide neutral reads or caller-supplied membership contexts.
Foreign roots/dependencies and conflicting signed aliases cannot cause a successor write.
The orchestration detaches the original input/authentication before awaiting;
nPublish receives unchanged authenticated claims and owns approval as before.
Existing ordinary generated-caller paths retain their schema authorization.
`test/productPublicationPublisherAdmission.test.js` covers success, refusal and
await-boundary mutation with real permission/access/identity owners and isolated
persistence doubles; native signed deployment qualification remains separate.

All six catalogue source schemas allow only search/read/create/update through
generic schema maintenance. The existing schema authoring guard denies remove
in every runtime role, including Staged: sealed publication dependencies must
remain available for exact reads and rollback. Retire records through owner
lifecycle state instead. This Product-owned restriction does not change generic
deletion for ordinary unversioned schemas in other owners. Trusted generated
service calls still bypass HTTP authoring policy; a future retention purge must
provide separate dependency/receipt-aware qualification, not call deleteMany.

Product defines `productPublicationSource` as receiver-selectable. All routes
in this category require admission from the selected Staged receiver or an
explicit exposure decision. The category covers publication creation, the Process
callback, source authorization, and listing and bundle operations. An explicit
deny takes precedence. The standard Operational Commerce composition selects
`productPublicationTarget` for status, deployment, rollback and withdrawal.
An independent Online receiver can explicitly select that same category.
The existing publication roles, signed scopes and route permissions govern each
operation independently of exposure. `createGoverned` uses the
existing Product controller/facade and employee `commerce.product.publish` gate.
The fixed `applyPublicationDecision` route calls the shared
`DefaultPublicationApprovalCallbackService` with `domain: product` and
`actionKey: product.applyPublicationDecision`; submitted domain/decision fields
cannot select authority. The existing claimed-action protocol checks Process
provenance. Product contributes an explicitly selected `PROCESS_DEFINITION` data
release, `productPublicationWorkflow` (`init-v001`, version `2.0.0`), and the fixed
remote action binding. This is a forward immutable release: existing installed
release payloads and checksums must not be changed to add the workflow.

Target deploy/status/rollback/withdraw and source authorize-target routes accept
runtime service principals only, require `commerce.product.publish`, and use the
existing publication-ingestion exposure boundary. Before each mutation the Online
facade independently calls the configured Staged authority and verifies its hash
of the exact command against stored nPublish state, source graph, operation key,
target digest and predecessor. A service token alone is insufficient. Read-only
status requires the scoped runtime principal. Transport uses existing nModule
connections and internal runtime tokens, `local: false`, no caller URL/token and
no unqualified retries. No new authentication issuer exists.

Private target persistence reuses `DefaultIdentityGovernanceService.getSystemAuthData`
only after runtime-principal/capability, authenticated tenant, serving role and
exact scope checks; mutations additionally require the independent source intent
fingerprint. The facade clones a local request for persistence, retaining caller
identity and enterprise while applying the existing system access groups. The
incoming request and source-authorization transport retain the original authData.
Read-only status needs the scoped runtime checks but no mutation authorization.
No token groups are fabricated and no schema ACL is disabled.
The target facade deep-snapshots the incoming payload before validation and
authorization. Scope checks, source authorization and execution use that same
detached payload so caller mutation during an awaited authorization cannot change
the approved manifest, projection content or operation identity.
After runtime-principal validation, verified authData is also deep-snapshotted
before awaiting source authorization. The fixed tenant and detached enterprise,
caller and runtime scope feed transport and local persistence; later mutations
to the incoming request cannot replace that verified authority.
The reverse Staged authorization endpoint applies the same canonical local
context only to private nPublish/immutable-source reads, after scoped runtime
principal, Staged role, allowed operation and tenant/scope validation. It still
compares stored lifecycle state, exact digest, predecessor and operation identity
before returning authorization; the request's transport authData remains intact.

After migration, Product's package `requiredModules` supplies provider-neutral
`vDatabase` and `vService` through existing dependency resolution. A MongoDB
deployment must additionally select `vMongodb` at its provider/runtime owner;
the metadata list has no provider-conditional form. Do not couple Product to
MongoDB or set global `publishEnabled`. Other providers must supply equivalent
qualified immutable/CURRENT behavior before they can serve these schemas.
Publication keeps its separate receiver admission and signed approval gates.

The Staged runtime must explicitly activate the existing `publish` module before
enabling Product source exposure or providers. `publishEnabled: true` alone does
not load that module. Verify `DefaultPublicationLifecycleService` is composed;
governed create rejects a missing dependency before capturing or saving a root.
This opt-in dependency is separate from Product's always-required version ports
and is selected by the owning deployment, not added as a global Product dependency.

- `publish.providers.domainAdapters.product`: `DefaultProductPublicationAdapterService`.
- `publish.providers.versionProviders.product`: `DefaultProductPublicationVersionProviderService`.
- `publish.providers.workflowProviders.product`: `DefaultPublicationApprovalWorkflowService`.
- `product.publication.targetTransportProvider`: `DefaultProductPublicationTransportService`.
- `product.publication.target` and `source` identify Product by module and
  publication. The transport resolves the corresponding connection from active
  deployment ownership when `connectionName` is absent. A deployment with a
  distinct reviewed connection can override it. The target serves OPERATIONAL
  or ONLINE and the source serves STAGED.
- Existing `publish.approvalWorkflow.target` Process connection, install the
  explicit Product workflow and assign reviewer permissions through Process.
- On Online, `product.discovery.activationService`: `DefaultProductPublicationTargetService`.

The owner binds the three publication providers on STAGED. The discovery reader
resolves on ONLINE and OPERATIONAL. The transport belongs to Product. Receiver
selection, route exposure, signed caller grants and review remain separate. Live deployment,
authenticated workflow and lost-response acceptance remain operator gates, not
claims made by the in-memory tests. Shared generators and repository gates remain
with the integrating maintainer.

## Offline publication test ownership

`test/productLocalizedSearchPublicationContract.test.js` owns locale write
counts, persistence/indexing, tenant/Store isolation and combined customer-safe
payloads using real Pricing and Inventory summary services with neutral owner
records. Assert suppression of raw inventory/SKU, price-row code, warehouse,
availability SKU and quantity, plus no withdrawal/update on successful publish.
Exercise both generic nSearch and generated projection search ports.
Reuse `test/helpers/searchPublication.js` for these offline ports; customer
tests retain real bilingual records, coupon closure, currency, stock and Store
selection. Pricing and Inventory retain their independent summary contracts.
In-memory publication evidence never establishes Staged-to-Online transfer.

## Commerce Publication Acceptance

Product owns `runCommercePublicationAcceptance(options)` and protected command
`acceptance:commerce-publication`. Import and help are inert. Both `--execute`
and `--approve-publications` are required to execute qualification; neither
flag grants runtime permission or approves a pending workflow.

For the COMMERCE_STAGED receiver, nTooling overlays the project's shared and
environment acceptance fixtures on the Framework defaults. Product reads
`commercePublication.catalogs` from that result. An approved caller can also
supply an explicit acceptance fixture. Each of the 1..100 catalogues contains:

- `catalogVersion`, `storeCode` and `locale` identify the catalogue.
- When `productCodes` is omitted, Product resolves 1..100 expected roots for
  that exact Store from one active application's Commerce Staged preparation
  steps or prerequisites. Product verifies the selected Sample against its owner's
  release manifest. When the active recipe selects a reviewed publication source,
  Product also verifies that contribution and its exact plan against their checksums. A customer can select a specific set of expected roots
  by supplying `productCodes`. Both paths require independent Online receipts.
- `media` (1..1000 entries), each `{mediaCode, checksum}` with a SHA-256 hash.
- Alternatively `mediaModules` selects application module identities from the
  effective Platform preparation profiles. The suite reuses Media's confined
  manifest resolver and hashes the original bytes for each selected asset,
  including CMS component media declared by an application. Never
  supply both forms or copy asset inventories into customer properties. Tests may
  inject the same resolver's `profiles` and `modules` inputs; no new loader exists.
- `publications`, keyed by all of `product`, `pricing`, `promotion`, `inventory`,
  `tax`, `media`. Each is `{code, rootCode, sourceVersion, targetVersion}` for the exact governed
  release, not a fabricated test receipt or configurable success boolean.

For a multi-product catalogue, `publications.product` is an array of exact
receipt selectors, one per `productCodes` identity. Its root set must match the
expected Product set exactly; repeated roots, publication identities, foreign
roots and incomplete coverage reject before network calls. The original object
form remains valid only for its single matching expected root. A representative
receipt cannot prove that sibling Products were approved or activated. The project acceptance fixture replaces
the complete receipt collection using the existing configuration binding. An
authorized acceptance caller can supply the same exact collection.
Never infer remaining receipts from intended publication names or source data.

`discoveryPagination` optionally selects `pageSize` (1..100, default 24) and
`maximumProducts` (at least the expected count, at most 10000, default 1000).
The suite traverses public discovery pages with the same Store and locale,
checks search-index evidence on every page, validates stable page sizes and
totals, and rejects repeated Product identities, contradictory next-page flags,
early termination and bound exhaustion. Providers without total metadata require
a terminal short page or explicit `hasNextPage: false`; a full first page is not
completion. Missing expected roots are reported together, independently of their
approved receipts, before PDP checks. Every expected PDP must then resolve its
own safe Product identity. Results report expected, discovered and qualified
Product receipt counts separately. These delivery checks do not replace direct
target-pointer qualification or authorize a recovery write.

Before any write, the secured nPublish GET API must return matching code, domain,
root and source/target version, ONLINE state and APPROVED audit evidence for every
owner. Commerce receipts are read on COMMERCE_STAGED; Media on WCMS_STAGED.
Source and target versions need not match: Product's target is an immutable graph
digest. Product additionally requires the latest ONLINE audit details to contain
a committed target receipt bound to the retained activation operation, publication,
source, target and predecessor. Missing receipt evidence fails closed.

nPublish omits an absent optional top-level `previousOnlineVersion` from typed
storage. First activation may therefore omit that field only when the retained
activation operation, latest ONLINE audit details and committed target receipt
all explicitly agree on `previousOnlineVersion: null`. A successor requires the
same nonempty predecessor in all four locations. Never normalize missing target,
operation or audit predecessor evidence to null. This acceptance check is read-only
and does not repair stored publications or reinterpret their approval.

Default qualification issues no publication writes. Add
`--legacy-projection-qualification` only to separately exercise legacy Staged
projection creation, after the same governed prerequisites. Neither mode requires
internal restore routes or invokes approval, activation, import or target ingestion.
Complete capture, Process review and activation first; after a rollback, qualify
delivery against the restored publication's exact fixture. This command checks
retained lifecycle evidence and customer delivery, not independent live target
pointer identity or a complete rollback/transport-failure qualification.

Operators must complete those owner lifecycles first. If the selected deployment
does not provide an adapter/receipt for any owner, acceptance remains blocked.
Adding that owner adapter is a separate capability implementation, not a reason
to synthesize evidence or promote internal restore to a customer API.

### Current implementation limitation

Product registers its publication providers through the STAGED context.
Each participating domain's effective provider registration,
workflow, transport and runtime grants must be qualified before executing this
suite. Isolated tests using synthetic receipts do not establish live readiness.

`nPublish/config/properties.js` starts with empty provider maps; later active owner
and deployment layers select actual adapters, version providers, Process workflows
and transports. Product, Pricing, Promotion, Inventory, Tax and Media supply their
own governed publication implementations. Inspect the effective Staged/Online
graphs and installed source models instead of inferring missing integration from
framework defaults or an older Local snapshot. An absent domain adapter still
raises `ERR_PUB_00002` before lifecycle creation.

Product search publication, policy operational restore and Media artifact import
remain separate operations, never substitutes for owner approvals and committed
activation receipts. A CMS release's Media dependencies require their independent
Media lifecycles. Configuring exact receipt IDs helps only after those normal
lifecycles genuinely exist; it never supplies missing authority or delivery.

The suite retains effective Staged publication and Online ingestion route checks,
nonempty published/projection/snapshot assertions, search-backed safe Online
cards and PDP identity, required Media references and all selected Media delivery
hashes. Product and Media delivery use COMMERCE and WCMS_ONLINE respectively.
No returned arbitrary media URL is fetched with operator credentials.

The retired customer harness directly restored Product, Pricing, Promotion,
Inventory and Tax rows, and imported Media assets with a bootstrap service key.
Those operations are deliberately prohibited here. Their positive restored-count
assertions are replaced by exact approved Online lifecycle prerequisites, not
claimed as newly exercised transfer coverage. Owner restore tests retain transfer
semantics. Release file/checksum validation and installation remain nImport-owned;
this suite reads selected Media manifests only through Media's confined resolver
and never replays business records into Online.
The result labels Online transfer `EXTERNAL_GOVERNED_PREREQUISITE`.

Independent fixtures, denial, pending/wrong-version evidence, Product leakage,
missing products, untrusted URLs and incorrect Media hashes have isolated tests.
Missing or ambiguous runtime roles fail through nTooling. Customer applications
own their catalogs/media selections and npm aliases, never copies of the suite.
Administrators supply approved lifecycle evidence; evaluators and users consume
the outcome without gaining publication authority. Framework maintainers and AI
tools must report prerequisite gaps separately from isolated test success. These
checks do not establish a new deployment, approval, frontend result or live run.

- Product, Category, and Variant/SKU have one shared tenant-scoped commercial identity.
- Localized text, SEO, display attributes, classification values, and media text use separate owner-plus-locale records.
- Price, tax, inventory, fulfillment, and Media asset lifecycle never enter Product localization records or projections.
- Publication requires every configured mandatory locale and field to be `READY`.
- Preview is read-only; stage records evidence; publish synchronizes locale projections; rollback appends evidence and restores snapshots.
- Projection/index/cache identity includes tenant, Product, Store, and locale. Provider choice remains with nSearch/nCache adapters.
- Bulk file transport remains with nImport/nExport; Product owns validation and schema semantics.
- Later layers customize configuration and services without weakening tenant isolation, evidence, compensation, or rollback behavior.

## Source authoring APIs

The owning schemas select the existing `schemaOperations` router group; no
module-specific duplicate routes are maintained. Effective metadata permits
search/read/create/update for the source record, with Staged required for writes.
Delete/bulk remain rejected by source policy. Other read-only projections retain
their own policy; ingestion and publication stay domain-owned.

Schema Utility projects actual paths, methods, versions and activation. Consumers
use the advertised or standard canonical resource once; no error triggers another
transport. Shared `schemaApi.readPermission/writePermission` defaults use
`system.schema.view/manage` with exposure category `schemaApi`, in addition to
schema/property/tenant/ownership checks. No obsolete owner-specific authoring
permission defaults remain. Update grants through their existing authority.

Preserve generated raw-model PUT and query/model PATCH contracts, original
revisions, persisted responses, Staged enforcement and domain publication.
Source/prepared tests do not establish live authentication or persisted grants.

## Retained Listing Handoff

The separate human `POST /products/listings` route uses an access token,
`employeeUserGroup`, `commerce.product.publish`, qualified private capture and
the original signed Staged tenant/enterprise. Its body is exactly
`{contractVersion:1,assetCode,listingKey,expectedRevision,intentDigest,storeCode}`.
Key/digest are 64 lowercase hex. `expectedRevision` is the current asset revision;
the returned proof's `requestRevision` is the distinct original intent revision.
No editable Product command, namespace, owner, price, policy or endpoint is accepted.

Product reads the selected provider's `listingHandoff.listingRequestProof`
service operation. Either the employee listing route or the service evidence
route can require this proof. When both close, remove the proof from first-use
selection. Verify the exact operation and bounded transport at dispatch
and consume the owner-defined path
through `product.marketplaceAuthoring.intentSource` using its own runtime token,
never the human bearer or an enterprise header. The configured source owner must
authorize its narrow intent-read capability for that deployment; Product does
not prescribe a domain permission or acquire completion, transfer or financial
authority through this proof.
The default binding has null module/connection/targetAuthority and does not execute.
The selected intentSource uses targetAuthority `{publication:"OPERATIONAL"}` with
optional exact `server` and `environment` coordinates. Missing/wrong publication,
physical role strings and obsolete intentSource.runtimeRole refuse. Product remains
a STAGED authoring receiver; the proof source is an OPERATIONAL functional owner.
An inactive owner namespace may supply its logical module and publication descriptor.
Product resolves a unique declared receiver from that descriptor and preserves any
explicit connection override. The deployment still requires its independent grants.
The proof read requires verified HTTPS and refuses redirects.

A Store-bounded listing without an explicit Product catalogue override obtains
the version from the admitted Store's version 2 private placement response.
Product rechecks the exact Store, enterprise, revision and catalogue and
matches the original intent before graph writes. For held bundles the
catalogue must also match the retained authoring receipt and exact SOURCE
Product version before publication or target receipt handling. Existing
configured deployments continue using Store placement version 1. Direct
private create has no Store selector. When it inherits an empty catalogue
override, it reads the signed Enterprise's direct listing assignment. In Axis
Commerce settings an administrator with nAuth operator permissions and
`commerce.product.write` selects or withdraws the Staged catalogue identifier
for that Enterprise. A Store, another Enterprise's choice or a recent Product
cannot identify a Store-less default. Product checks Profile placement, retains
the exact historic `directListingCatalogue` approval when no individual choice
exists and respects revocation. Product rechecks the choice and revision
before every graph write and before returning. Missing, malformed, foreign,
ambiguous or revoked evidence refuses. An explicit deployment override keeps
its existing behavior. These selections confer no Product publishing grants.

The source proof has exactly `contractVersion:1`, `tenant`, `assetCode`,
`assetRevision`, `listingKey`, `requestRevision`, `intentDigest`, `sourceRef`,
`ownerRef`, `storeContext`, `authoringContext` and `productCommand`. It binds
asset/current revision, original request revision/key/digest, source/customer
refs, canonical Store revision/enterprise, exact catalog/locales and the retained
allowlisted Product command. The proof remains bounded to 32 KiB and 32 unique
locales. The command accepts only `sourceRef`, `ownerRef`, `name`, `description`,
`issuer`, `imageUrl`, `biddingEnabled`, `sample` and `idempotencyKey`.

Pricing and source-domain settlement semantics are not part of this contract.
The originating owner validates its entire retained intent and required business
terms before projecting the proof. `intentDigest` binds that original intent as
opaque evidence: Product compares it with the selectors and fresh owner read,
but never reconstructs it or validates an accelerator's settlement policies.
Additional price/policy fields are rejected, not silently adopted. A partner
asset source without reward/carbon policies can implement this same proof using
the existing configured transport; it must retain its own independent authority,
immutable intent validation and narrow read permission.

Missing Product terms, malformed proofs, mismatching Store/catalog/locales or
foreign signed human scope fail before writes. Source/Store and original human
authority are checked again before acknowledgment. Partial writes remain original
immutable graph components, never a completed/published outcome; recover only
the same intent/key. Private exact-request admission is retired on every exit.

The Product consumer and source producer must deploy this narrowed proof together;
an older producer emitting price/policy fields fails closed. This changes neither
retained intent bytes/digests nor the stored `sourceProof` binding and requires no
historical record rewrite. The operator queue/detail contract remains owned by
the originating domain and may still present its own price and policy references.

The standard `{data:...}` acknowledgment contains
`{productCode,variantCode,sku,catalogVersion,versionId,locales,sourceProof,publicationRequired:true}`.
`versionId` is read from the actual qualified source root, never guessed zero.
`sourceProof` binds `{contractVersion:1,assetCode,listingKey,requestRevision,intentDigest,storeContext}`;
it grants no publication or business authority. The root retains this original
binding. Normal `/products/publication` accepts
`{publicationCode,productCode,storeCode,versionId}` and retains existing
nPublish/Process governance. Human authoring creates no approval/Process refs.

Fixed private runtime reads require `requireRuntimePrincipal(product)` and the
existing `commerce.product.read`, never publication authority merely to inspect:

- `POST /internal/products/listings/store-context` accepts exactly
  `{contractVersion:1,storeCode}` with no query selectors. It reads the separately
  configured operational Store owner's fixed `POST /internal/stores/placement` and
  returns `{contractVersion:1,tenant,store:{code,enterpriseCode,revision,active,status},authoring:{catalogVersion,locales}}`.
  Placement metadata never supplies human enterprise membership.
  `product.marketplaceAuthoring.storeSource` has exactly `moduleName: "store"`,
  a reviewed non-default `connectionName`, `connectionType: "abstract"`, the
  operational receiver’s `targetAuthority` and bounded `timeoutMs` (1..15000).
  The default derives the connection from the uniquely declared operational Store
  placement. A deployment may override it intentionally. Activation and grants
  require their own admission.
  Product sends only `{contractVersion:1,storeCode}` with its current Staged
  runtime's own internal bearer and tenant header. Never forward the human or
  upstream runtime credential, enterprise headers or signed groups. The read
  requires verified HTTPS and one attempt, with redirects disabled. Only the
  selected Operational Store API may supply placement. Source failure refuses
  authoring and leaves records untouched.
  Store independently admits the exact original signed deployment, existing
  `commerce.store.read` and configured Store/enterprise pair; it owns normalization
  of schema-bound long/short/code-only/string references and rejects conflicting
  aliases. Product accepts only the version-1 bounded placement DTO with exact
  tenant/Store identity, active/status and positive safe-integer revision. Failed,
  ambiguous, duplicate or malformed envelopes refuse rather than prove absence.
  Private handoff admission, original actor/router, namespace aliases, selectors
  and binding are checked across the awaited read; changed evidence retires the
  response before graph writes or acknowledgment. Explicit same-intent retry
  rechecks the remote owner and preserves existing idempotency recovery.
  `productListingAuthoringAdmission.test.js` runs the actual Store placement
  controller/service in an isolated receiver with synthetic generated I/O, plus
  original Product real versioned writers. Store's separate placement suite owns
  generated get/pipeline/provider qualification. Neither proves installed state.
- `POST /internal/products/listings/source-evidence` accepts the same six proof
  selectors as human authoring. It independently rereads the original proof,
  Store and entire fixed CURRENT versioned graph twice. Qualified graph absence
  returns `product:null`; unavailable/malformed/partial evidence throws, never
  becomes absence or a write-side recovery. Foreign graph reads additionally
  require nPublish `openRuntimeEnterprise` to admit the original signed runtime
  and Store Enterprise. The owner rechecks this decision after the read and
  preserves the original principal and scope.

Source evidence returns
`{contractVersion:1,tenant,assetCode,listingKey,intentDigest,storeCode,product,productReference,publicationReferences}`.
`product` is null or `{productCode,variantCode,sku,catalogVersion,locales,versionId}`.
For a sealed root, only its exact retained publication code is read. The immutable
version provider proves scope/graph; ONLINE references also require genuine approval
and fresh stable target pointer/receipt evidence. The exact reference is
`{publicationCode,productCode,storeCode,sourceVersion,targetVersion}`; pending
approval returns null, never an older/current-latest substitute. Safe publication
refs are `{domain:"product",code,state,processCode?}` from actual nPublish
workflow evidence, not invented tasks or URLs. Missing publication owners refuse.

`test/productListingAuthoringAdmission.test.js` exercises real generated schema
save admission, merged base/vService and vMongodb immutable writes, human/source
transport, read-only absence/partial faults, scope/receipt drift, recovery and
concurrent independent actors. Artificial fixtures do not qualify installed grants,
transport, Process, delivery, native business state or physical evidence.

## Admitted Listing Persistence

`POST /internal/products/listings` remains service-only with
`commerce.product.publish`; it now uses existing nRouter private capture admission
and disables response caching. The original exact request must carry a scoped
Product runtime principal in the signed tenant/enterprise, on Staged with
marketplace authoring enabled.
Marketplace listing authoring inherits the supported locales from Product localization.
A deployment can explicitly narrow the authoring locales. Copied requests, enumerable privacy flags, body
namespace overrides and missing permission cannot mint local persistence authority.

After admission, only the fixed Product, Variant and configured localized records
use `DefaultIdentityGovernanceService.getSystemAuthData()` through generated saves.
Queries and models retain the signed tenant/enterprise; the original runtime
principal never receives schema groups. Schema access and normal save hooks remain
active. Authority, private capture, payload and policy are rechecked across awaits.
Deterministic listing/variant/SKU identities and the original idempotency key are
unchanged. This does not authorize Pricing, Inventory, publication, approval,
custody or financial effects, and supplies no new grants or qualification flags.

The root's optional schema-owned `listingAuthoring` field binds the original
source, owner, effective authored terms, catalogue and locale set. Generated
uncached exact reads preflight every existing graph component before writes.
Matching replays do not save existing rows or reset revisions/timestamps. Missing
ordinary components use the existing generated insert-only path and exact
readback, so concurrent conflicts or lost acknowledgements cannot upsert changed terms.
Versioned components require the effective generated model's CURRENT read
capability and the merged writer's `saveVersionedItems` selection. Create only
explicit `versionId: 0` through generated saves, without `insertOnly`; the
canonical versioned provider validates history and inserts an immutable first
version under the installed unique logical-identity/version index. Never
increment a version to recover a listing, select ordinary `saveItems`, weaken
the insert-only guard, or infer empty history from a failed read. Missing
capabilities or malformed stored version identities refuse. Runtime model/writer
selection stays pinned across awaits. Installed schema/index qualification is
a deployment prerequisite, not something this business owner migrates or proves.
Localized schemas explicitly retain the optional signed enterprise namespace.
An unrelated same-scope root, changed owner/name/terms, inconsistent component,
or orphan graph fails closed. Legacy roots without the original binding cannot
be automatically adopted, even if their display fields happen to match; retain
them for authorized owner reconciliation, never reset or infer missing evidence.
Unsupported ordinary insert-only or versioned persistence likewise refuses
rather than falling back to an ordinary save/upsert.

Root and localized/variant attributes explicitly carry the reviewed ownership
classification: `productType: DIGITAL`, `digitalDeliveryType: DIGITAL_OWNERSHIP`
and attribute `inventoryStrategy: DIGITAL_COMMERCE`. The actual localized
projection builder consumes these attributes; `kind: ASSET` is display/domain
metadata, never delivery classification. This declares no binding, available
supply, owner qualification or custody. DigitalCore retains those independent
checks; an absent integration cannot fall through to physical Inventory.

An interrupted call can leave part of this graph persisted. Reconcile the owning
source first and recover only its original retained listing terms/key; never infer
rollback from a generic error. `test/productListingAuthoringAdmission.test.js`
covers group-free admission, actual schema access checks, copied/forged request
refusal, namespace isolation, drift and original-command recovery with isolated
persistence. The versioned regression executes generated save dispatch, actual
base-plus-vService save admission/writer and vMongodb history validation/insert
with isolated driver I/O, plus the actual localization/projection builder and
DigitalCore classification dispatch. Keep guard rejection, first-version/replay,
all partial prefixes, changed terms, concurrent identical/conflicting commands,
lost acknowledgements, history failure and missing capability coverage. Native
authentication, installed persistence and downstream publication still require
separate operator qualification.

## Publisher placement before graph access

A human publisher with inconsistent tenant or Enterprise claims must stop before
any generated graph read. Do not route malformed identity through the ordinary
reader path when the security pipeline returns no permissions. The publication
permission still controls the owner's limited graph persistence context.
