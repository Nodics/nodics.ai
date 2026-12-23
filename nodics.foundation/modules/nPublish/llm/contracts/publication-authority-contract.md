# Publication Authority Contract

Generic authoring does not confer publication authority. Effective source schemas
declare `backoffice.mutationPolicy.publishRequired` and generic mutation APIs
require the existing runtime's STAGED publication role. Projection/pointer/receipt
schemas declare read-only generic authoring. This is enforced by nDatabase and
nController, without changing trusted nPublish provider writes. Online source
collections are not an active Published view: consumers must inspect the owning
domain's authoritative projection and activation evidence.

`nPublish` is the sole generic authority for Staged/Online lifecycle states,
transition validation, publication requests, publication audit, activation and
rollback orchestration. Domain modules contribute adapters; versioned database
variants contribute persistence; workflow contributes approval; event, cache,
and search modules consume completion hooks.

Never reproduce publication states, scheduling, audit, activation, or rollback
inside CMS, WCMS, catalog, commerce, or project modules. Domain fields such as
CMS pages belong in adapter payloads and dependency references, not generic
publication schemas.

Module adapters must not update generic publication state directly. They
provide `resolveDependencies`, `validate`, `afterActivate`, or `afterRollback`
hooks. Version providers supply `getVersion`, `getOnlineVersion`, `activate`,
and `rollback`. Repository providers preserve tenant isolation, optimistic
revision checks, idempotent creation, and immutable transition audits.

Version providers may be selected per domain through
`publish.providers.versionProviders`; the single `versionProvider` remains a
default only. Domain modules own their provider contribution and nPublish must
not embed domain-specific version or Online-pointer behavior.

Approval providers may be selected per domain through
`publish.providers.workflowProviders`. An absent domain entry retains the
existing `publish.providers.workflowProvider` fallback. An explicit entry that
cannot resolve a provider implementing `requestApproval` must fail before any
publication transition; it must not silently use another workflow or bypass
approval. Selection belongs to layered configuration, not request payloads or
domain-name branches in nPublish.

This selection is an extension of the existing provider contract, not a new
approval engine. Process remains the workflow/task/decision authority; nPublish
retains the publication lifecycle, revision and audit authority. Domain owners
contribute reusable workflow bindings and validation. Customer projects may
select supported policies and deployment bindings but must not duplicate the
approval engine or weaken its tenant, permission, replay and evidence checks.
Existing CMS behavior remains on its current provider unless explicitly
configured otherwise. A new integration must reuse the existing Process
runtime authorization and claimed-action protocol rather than trust a decision
supplied in a callback payload.

The publication request owns the authoritative transition journal. Repository
providers must update lifecycle state, optimistic revision, and the new journal
entry in one compare-and-set write. The `publicationAudit` collection is a
query projection and may be reconciled from that journal; projection failure
must never discard authoritative audit evidence or roll lifecycle state forward
without evidence.

Projection reconciliation must read journals through the configured repository,
remain tenant-scoped and bounded, and insert only missing deterministic audit
identities. It must not modify publication state, revision, or journal entries.
Scheduling belongs to the existing cronjob authority, and any administrative API
must use the BackOffice administrative security boundary.

## Qualified Target Receipts And Recovery

When legacy `publishEnabled` is false, HTTP lifecycle administration may proceed
only on `runtimeRole.publication: 'STAGED'` for a domain explicitly registered in
all three existing maps: `domainAdapters`, `versionProviders`, `workflowProviders`.
Each must resolve a usable provider; global fallbacks and null registrations do
not qualify. Existing publications derive domain from the authenticated,
tenant-scoped stored record, never a body override. Creation uses its requested
domain under the same registration checks. Operator operations must identify one
stored publication; unscoped diagnostics/reconciliation remain disabled here.
Online and unspecified roles remain denied. Existing true/unspecified global
behavior and legacy CMS global-workflow selection are unchanged. Route permission,
token type, revision checks, provider qualification and approval still apply;
this exception neither enables a domain nor starts a runtime.

A version provider may opt in by declaring `targetReceiptContract: 'v1'` on its
service implementation (not the request). Its `activate(publication, request)`
returns `{ version, receipt: { operationKey, publicationCode, sourceVersion,
targetVersion, previousOnlineVersion } }`. All identity fields must match the
publication and returned version; `previousOnlineVersion` is a nonempty retained
version string or explicit `null` for no predecessor. Missing or mismatched
evidence rejects Online completion. Providers without this declaration retain
the existing contract, including CMS. Unknown declared contracts fail closed.

nPublish persists `activationOperation: { key, previousOnlineVersion }` in the
ACTIVATING transition before target work. When `getOnlineVersion` returns a
`revision`, the same operation retains it as `previousOnlineRevision`, including
zero for a provider's absent-pointer token. A supplied revision must be a
nonnegative safe integer; invalid values reject before transition or target work.
An omitted revision stays omitted for legacy providers such as CMS. Replay uses
the retained token without refreshing it from the live target. Historical
operations without a token are not assigned a fabricated one; a provider that
requires revision CAS must reject them or reconcile its own durable receipt.
This token is distinct from the publication revision. The key is
`publication.code + ':activate:' + publication.revision` at ACTIVATING. Providers
must use that retained key for durable target idempotency and return the original
receipt on replay. Historical ACTIVATING requests without this field receive the
same revision-derived key, but an unknown predecessor is never inferred from a
fresh Online read. Qualified receipt lineage takes precedence over the observed
predecessor; legacy providers may return `previousOnlineVersion` directly.

The observed predecessor is not a target lock. Domain providers still own hidden
preparation, immutable retention, tenant/root/source binding, target pointer CAS,
atomic receipt persistence and exact replay conflict checks. Shape validation
does not prove these guarantees, and absent providers confer no target CAS.
Rollback uses the retained predecessor through the existing provider interface;
providers must reject unavailable history and changes to intervening activations.

Operations reconciliation also invokes the owning provider for retained activation
operations and historical ACTIVATING records without a targetVersion. Providers
inspect the exact operation key and retained source, not mutable latest content.
This does not automatically approve or promote a publication. FAILED recovery
uses operation-qualified retry as described below; REJECTED, WITHDRAWN and
ROLLED_BACK use explicit resubmit and renewed approval.
Target failures retain operation identity for inspection; operators reconcile an
uncertain commit before a new approval attempt. No generic target store or
automatic compensation is introduced.

An explicit operations `publicationCode` scopes audit, target and CMS outbox
reconciliation to that exact publication within the existing tenant authority.
Malformed or empty supplied codes reject before effects; they must not become an
unscoped request through controller normalization. An omitted code retains the
authorized bounded batch operation. A selected non-CMS publication must never
drain unrelated CMS events. Later-layer reconcilers preserve this scope contract.

For validation/activation failures, FAILED retry, revalidation and renewed approval retain the original activation
operation, including its predecessor version and optional target revision.
Activation must replay that same key through the provider, which reconciles its
durable receipt; it must not read current Online to manufacture a new operation
after a lost response or failed completion hook. A rejected renewed approval does
not resolve an uncertain commit and must not clear that identity either. Only a
completed Online refresh or resubmission after completed rollback/withdrawal
clears the previous operation at the validation boundary for a new cycle.
Legacy providers retain their existing response shape and idempotency obligations.

The repository stores absent optional typed fields by using the generated update
service's atomic `$set`/`$unset` contract, not by writing BSON null into a string
or object field. Explicit null `previousOnlineVersion` evidence remains in the
retained target receipt/journal; the top-level field is absent. Clearing a completed
`activationOperation` likewise unsets it. State, revision, journal and removal
remain one tenant-scoped compare-and-set. This requires no validator relaxation.
After target commit followed by persistence failure, retain the failed operation
and replay through governed retry/approval after coordinated source deployment;
never synthesize a predecessor from the now-current target or edit live records.

Focused lifecycle and operations tests cover retained identity before target work,
response loss, receipt mismatch, explicit absence of predecessor, replay lineage
and terminal recovery. CMS manifest and Process bridge tests preserve compatibility;
these isolated tests do not establish deployed target atomicity or live acceptance.

All lifecycle mutations require the caller's expected publication revision.
Activation and rollback providers must be idempotent because infrastructure can
fail after external work succeeds but before the local response is observed.

## Immutable Source And Installed Compatibility

Reuse the owning versioned database/service providers for immutable authoring
versions. Select them through existing schema policies and explicit publication context bindings
where supported; do not add a parallel snapshot store or copy persistence into
domain adapters. A broad tenant-owned policy must not accidentally version
operational balances, reservations or transactions along with publication sources.

Before enabling versioning on an installed collection, qualify existing records,
version identity, unique indexes and the owner-supported migration path. Automatic
orphan-index cleanup, sample replay or a clean-install test is not installed-data
migration evidence. Inspect and change records/indexes only through their owning
services and provider boundaries, with explicit scope and retained provenance.

Publication capture, approval validation and activation must resolve the exact
immutable source version, never a mutable latest-record query. Authoring readers
must retain their single-current-record contract when version history is enabled.
Existing export/restore or Media transfer can supply transport mechanics, but do
not confer approval or active-target authority. Domain providers must prove target
application, retry/reconciliation and rollback through the existing nPublish
lifecycle before registration is enabled. Project acceptance remains a consumer
of this evidence, never its producer or a substitute migration implementation.

## Publication Scope And Operational State

Governed Commerce publication and rollback cover catalogue, policy and
configuration only. Stock balances, reservations, allocations, coupon redemption
state and consumed budgets remain live operational authority. Capturing or
restoring those values as part of a release is forbidden. Mixed records require
an owner-defined separation before a publication provider can be enabled;
reverting policy must never revert usage or restore spending capacity.

Product owns the complete catalogue dependency closure and version-qualified
search projections. Pricing and Tax own exact policy versions. Promotion must
separate policy from live consumption using its existing operational authorities.
Inventory publishes warehouse configuration, not stock. Media must retain both
exact metadata and immutable referenced bytes; metadata history alone is not a
rollback guarantee. Existing import/export/restore commands are transport or
administration capabilities, not automatically qualified publication providers.

Target preparation must remain hidden until owner activation succeeds. Customer
reads must use the activated version consistently, with live operational checks
preserved. Require durable target evidence, optimistic activation checks,
idempotent retry and retained-version rollback before registration. Reuse nPublish,
Process, nService and owning persistence/storage/search facilities; do not create
another lifecycle or customer-project enforcement implementation. These are
qualification requirements, not a declaration that every domain implements them.


Repeated creation of the same publication code must preserve the exact source and
any explicitly supplied target scope. A conflicting target requires a new
request. A provider may qualify the current Online target before offering and
starting rollback. Target owners still enforce that condition during mutation.

## Original rollback and withdrawal recovery

A provider may separately declare `targetCommandReceiptContract: 'v1'`. This is
independent of activation's `targetReceiptContract`. Before the first target
effect, nPublish captures the original command in the existing atomic transition
journal's `details.targetCommandOperation`. It binds operation, original key,
publication/domain/root/source, activation key, original transient revision and a
SHA-256 hash of the exact target version. The hash preserves long multilingual
version identity without weakening generic evidence redaction or string limits.
There is no new journal, collection or caller-controlled top-level descriptor.

FAILED recovery classifies only the current exact authoritative journal entry.
Validation/activation failures retain revalidation and approval semantics plus the
original activation identity. A qualified failed rollback or withdrawal resumes
its own operation through a contiguous, matching journal chain. The provider sees
the actual advancing lifecycle revision and the same original target key, never
a fabricated revision or fresh predecessor. Missing, changed, gapped or legacy
command evidence remains held. Non-opted-in providers retain ordinary command
behavior but cannot silently recover these failures through activation.

The qualified provider returns a positive `receipt` with exact operation/key,
publication/root/source, target version and nonnegative integer `affected`.
Negative or contradictory receipts fail before completion hooks and terminal
state. Domains retain atomic target persistence, immutable receipt replay,
complete-set validation and intervening-publication fences; nPublish receipt
shape checks do not establish target atomicity. In-flight commands require the
caller's current expected revision before provider I/O. Operator recovery also
requires that revision, without replacing a missing or stale value. A completed
identical command is read-only; inspect uncertain completion before explicitly
resubmitting a terminal request for a new approval cycle.

The composed Editorial tests exercise actual lifecycle, version/source/target
services and managed persistence owners through isolated repository/provider
ports, including concurrent recovery, response/hook/terminal-ack loss, repeated
failure and contradictory receipts. They are not native approval evidence.


## Business inspection and explicit operator controls

The existing human publication GET invokes `inspect`, which reads through `get`
and returns a copy with nonpersistent `operatorOperations` and
`operatorGuidance`. Internal lifecycle/domain reads still use the exact stored
record through `get`. Inspection does not append audit, change state, create
permissions or confer activation authority. FAILED eligibility uses the current
exact journal classification; original rollback/withdrawal proof and qualified
provider methods are required. Terminal states offer no implicit resubmission.
For a qualified Online rollback, inspect the actual current target version before
offering the operation. Different, absent, negative or unavailable current target
evidence holds rollback while retaining readable request history. Execution
independently rechecks CAS, journal, retained target and intervening publications.
Read eligibility is neither a target lock nor proof of public access.

The existing request navigation declares permission-qualified retry/rollback and
original in-flight withdrawal transports through `lifecycleActions`. BackOffice
filters permissions/availability; Axis intersects those declarations with the
fresh owner eligibility. No new route, group, grant, token type, approval or
exposure default is introduced. The existing human `runtimeConfigAdminUserGroup`
route admission and granular permissions remain independently enforced; service
approval/activation routes remain service-only. Metadata is not authentication.

Axis first reads the exact originating runtime/request, requires unchanged
root/source/state/revision and permitted operation, then asks for explicit
confirmation. The POST contains the inspected publication concurrency revision,
not the source version. A positive acknowledgement must match original
publication/domain/root/source, advance the revision and reach the operation's
expected state. Retry may revalidate or finish its original qualified command;
revalidation still requires normal review/approval before activation. Unknown or
contradictory responses are held, with no automatic read-as-write retry. A later
fresh inspection is required before another explicit preparation. Actor/source
retirement and permission changes discard prepared or delayed private evidence.
The original command journal remains the owner recovery route after navigation
or response loss; browser state is not another lifecycle store.


A provider may admit retry of a failed legacy rollback only through canRetryRejectedRollback returning exactly true after fresh owner checks. CMS admits only its transaction-scoped ERR_CMS_00116 rejection, a contiguous Online to Rolling Back to Failed journal, unchanged activation/predecessor identities and the same current Online pointer. Retry appends audit evidence and uses current pointer fencing; it never rewrites the old journal or activates a new revision. Timeouts, response loss, incomplete history and other failures remain blocked unless the existing qualified command receipt contract proves recovery.

## Store delivery policy

Publication selects a retained version. A rollout limits which Store can
receive a domain's published roots. The signed publication decision cannot
select the audience. A rollout cannot authorize publishing a new version.

1. Axis discovers active delivery owners on registered receivers through
   the signed BackOffice catalogue, runtime role, publication and admitted
   API. An ambiguous logical server cannot host the workspace. Distinct
   delivery roles keep separate entries.
2. A same-tenant Platform administrator with publication withdrawal permission
   can start in Axis Publishing without importing a Sample. nPublish verifies
   the current Store and Enterprise with the declared Store owner. Select
   the exact ordered roots required by the domain. Product reads its own
   active versions independently.
3. nPublish owns one `publicationDeliveryPolicy` snapshot per tenant and
   domain, including its code, state and revision. Saving a draft grants
   no delivery. Confirm its exact Store membership, ordered roots and
   reviewed revision. Keep the confirmed revision and scope digest.
4. Use the current revision for corrections, approved changes and withdrawal.
   Preserve each revoked Store with its original roots and composition as a
   terminal REVOKED entry. A pointer rollback cannot revive a withdrawn Store.
5. After an uncertain response read the owner snapshot. An identical create
   against the same draft returns it. Stale revisions and generic mutation
   routes cannot override the decision. The optional nImport installer can
   initialize an absent draft only. It preserves prior drafts, approvals
   and revocations.

A confirmed snapshot owns the whole tenant and domain scope. Pricing, Tax,
Inventory and Promotion use it directly for delivery. An absent or draft
snapshot that has never been adopted supplies no published delivery. Ordinary
eligible operations may continue in their existing non-publication path. An
active snapshot's missing or composition-ineligible member is also unselected.
Published-only operations require an approved Store and its exact roots.
A revoked member, invalid scope, corrupt snapshot, disappearance of an
observed active snapshot, changed selection during a retained read or unreadable
owner fails closed. Price Row delivery still requires its independent
qualification and Product evidence.

The rollout resolver pins the original tenant and Store across awaits and
checks the Store's current Enterprise, reviewed revision and composition.
Optional deployment composition uses the existing nConfig binding resolver.
Publication role, owner qualification, original authorization, version and
receipt checks retain their existing meaning.

## Pending approval replay

Enforce the existing expected revision on the retained pending lifecycle before calling its provider. A matching replay uses the same published workflow without appending another transition. A missing or stale revision fails before dispatch. The provider remains responsible for the original task and any completed decision.

## Current delivery on a single request

After the existing scoped operator check, inspection may ask the registered version provider for read-only delivery evidence on an Online request. The result is ephemeral. Ignore any stored projection. An unavailable or contradictory observation keeps history readable and withholds restoration. Only the original command validators can authorize a write. List reads, approval, recovery and provider selection retain their existing boundaries.

## Read-only publication support evidence

Lifecycle inspection may return a version 1 support projection for an Online publication. Require all of `publish.lifecycle.view`, `publish.operations.view` and `export.run` with the signed human, tenant and Enterprise. Recheck the domain operator's scope, the entire revision chain from the initial state, a consistent delivery receipt and exact routes, and reread the source. Omit the projection on missing or conflicting proof. A stored projection never qualifies.

The current provider is the CMS page route. Export only the projected digests, revision, transition, route and dependency counts, workflow presence and delivery status. A digest is a correlation aid. It grants no authority to approve, replay or repair. No payload, actors, URLs, token, raw reason, receipt identifier or target API is part of the download.

## Commerce policy publication

Inventory, Pricing, Promotion and Tax use the same transport and conditional
pointer protocol. Read the applicable owner contract for the graph, source
schemas, exact root, decision rules and qualification tests. In the paths
below, replace `<domain>` with that owner's registered name. Product retains
its own graph, dependency and activation checks.

### Policy publisher access

Online activated reads use a separate read-only admission, never the Staged
source-versioning guard. Signed human/customer tenant and enterprise aliases
must agree. A human with `commerce.product.publish` and the effective
`publish.setup.permissions.<domain>` may read only this owner's generated
release, pointer and receipt services through canonical local persistence
authority. This does not require a separate lifecycle-create permission unless
it is the selected domain permission. It does not authorize mutable operational
rows, generic CRUD, capture, retention writes or target activation. Ordinary
consumers keep their original schema authorization; service claims are never
rewritten or elevated. The original caller stays unchanged.

Activated reads pin scope and root before asynchronous persistence calls and
preserve exact current-pointer, receipt, root and immutable-release checks.
Missing or corrupt evidence fails without mutable fallback or read-side repair.
The shared `nodics.commerce/test/helpers/policyActivatedReadAdmission.js`
contract covers actual owner reads, real permission/identity/schema access
owners, scope and permission denials, ordinary consumers and zero writes.
Promotion additionally exercises its actual human budget context/policy path.
Persistence ports remain isolated; native installed acceptance is separate.

An authenticated human with `publish.lifecycle.create`, `commerce.product.publish`
and the effective `publish.setup.permissions.<domain>` may use the owner's
existing Staged capture/retention path without generic schema CRUD grants.
Before requesting canonical local persistence authority, require an access
identity, original actor, matching signed tenant/enterprise aliases and qualified
Staged source selection. Generated reads remain exact-version and scoped;
capturePolicy independently rejects foreign responses before any retained write.
Only policy retention receives this authority, never operational balances,
coupon stock or consumption. nPublish receives the original authenticated claims
and retains approval/lifecycle authority. Detached source input and authentication
prevent await-boundary replacement. Missing permission keeps ordinary schema
authorization; it never triggers an owner-authority fallback.
The publisher tests in `test/<domain>PolicyProvider.test.js` use real permission,
access and identity owners with isolated persistence doubles. They do not qualify
installed identity, persistence or native publication by themselves.

### Policy source and review

Ordinary Staged source saves and updates also run owner schema pre-interceptors
that resolve the effective tenant model and require versioned CURRENT storage.
This check precedes the existing generated versioned writer, does not rely on
sourceVersioningQualified alone, and adds no schema fields or migration inputs.
Disabled/default and operational target behavior remain unchanged. Source tests
exercise the guards and existing versioned writer contracts; installed HTTP
authoring and immutable-history verification remain live qualification gates.

Existing unversioned source rows require the reviewed owner migration before
versioned writes can be used. Exact historical reads, write routing and target
CAS and recovery remain independently verified. Retained releases preserve only
the exact past source versions they captured.
A replica-set transaction can protect a multi-record boundary but cannot invent
source history or separate policy authority from operational writers.

The existing `restoreOperational` transport now rejects with `ERR_PUB_00006`
before any read/write. Its earlier mutable save behavior was not hidden
preparation and could bypass publication approval. No provider registration,
versioning opt-in, migration execution or runtime mutation is enabled here.
Legacy acceptance callers must stop using this transport as publication evidence.

Body: `{publicationCode, rootType, rootCode, references:[{schema,code,versionId}]}`.
Use the returned publication code/revision with existing nPublish
`POST /publications/:publicationCode/validate`, then
`POST /publications/:publicationCode/request-approval`, each with the latest
`expectedRevision`. Complete the resulting Process task through the normal
claim/complete APIs with an APPROVE decision. The fixed callback performs
approval and activation. Publish a second approved version before testing
`POST /publications/:publicationCode/rollback`; the first version has no
previous retained target. Do not call internal target mutation routes manually.

### Policy transport and private persistence

Deployment identity and publication business scope are distinct. Keep the original
signed runtime claims and all supplied request enterprise aliases consistent;
derive business scope from `publication.enterpriseCode`, or `enterpriseCode` on
the source authorization command. Require the actual service-token owner for this
module. Cross-business scope additionally requires nPublish's shared
`openRuntimeEnterprise`, which checks the approved Enterprise in the tenant’s
governed `publish / runtimeEnterprises` scope and rechecks its decision before
continuing. Explicit disablement denies cross-Enterprise use. No configuration
value can select another Enterprise.

The source independently checks its qualified Staged role and exact stored
nPublish intent: domain, tenant, business enterprise, root, source version,
operation key, state and pointer preconditions. The target requires that exact
authorization fingerprint before private persistence. Canonical local system
authority is bounded to those owner reads/writes; it never rewrites signed
deployment identity or grants ordinary schema CRUD.

Transport uses the selected named runtime connection, internal runtime token and
tenant header only. Business identity remains in the bounded payload, never a
forwarded human enterprise header or access token. The owner suite's shared
`nodics.commerce/test/helpers/policyRuntimeEnterprise.js` covers the actual
service-token, workflow, source/target and transport owners with group-free
deployment claims and isolated persistence/HTTP ports. It proves source
regressions, not JWT verification, native topology or installed qualification.

The owner module transport uses DefaultModuleService and the runtime internal
token. The owner resolves the target connection from module ownership and
publication context, with support for an explicit deployment connection.
The internal-service routes under `/publication/policy` expose prepare, status,
activate and reconcile. Target controllers preserve authenticated tenant/enterprise
context and do not take identity from the body. Deployment must qualify that
scope propagation and service grants; missing enterprise context rejects.
There is no source fallback and no new authentication/provider registry.

The fixed target controller takes one structured clone of the operation payload
before validation. Validation, reverse authorization and execution use that same
detached snapshot; execution must never re-read caller body aliases after an
await. Local persistence captures authenticated values after principal validation
and before awaiting transport. Transport retains its original caller context;
neither snapshotting nor local authority may mutate incoming authentication.
Regression tests must mutate nested release/publication identities, activation
targets and pointer preconditions during authorization, not only before dispatch.

Private publication persistence uses the existing Identity Governance system
context only after secured route authorization, fixed runtime/module identity,
tenant/enterprise scope, exact operation and target role/root validation.
Target effects additionally require independent Staged authorization. A new local
context must not be requested for preparation until the actual release code,
payload digest, root and tenant/enterprise scope match the publication source
version and authorized command. An optional targetVersion must agree with the
release; preparation derives its command version from that verified release.
A new local
context merges `DefaultIdentityGovernanceService.getSystemAuthData()`; incoming
requests and reverse transport retain the original authenticated context.
The reverse authorization endpoint applies the same runtime/scope and operation
checks before its private nPublish intent read, then validates the stored domain,
scope, root and pinned operation before granting authority. This never changes
ACLs, JWTs, operational records, or general-purpose model access. Negative
principal/scope/operation checks must fail before requesting local system authority.

Private pointer and receipt storage omits unset optional string fields. Never
persist null for initial pointer version/receiptCode or first-release
previousOnlineVersion. Status, replay checks and nPublish receipt responses
normalize absence to explicit null without modifying stored records. Original
lineage remains stable through retry, reconciliation and rollback. Regression
coverage compiles the owner's Mongo validator and checks its required/string
constraints at persistence boundaries; live database qualification is separate.

### Policy pointer and replay

`prepareTarget` retains policy without writing a pointer. `switchTarget`
persists an operation receipt before CAS; the pointer records the receipt and
target version in the same update. It finalizes the previous pointer's receipt
before another operation can supersede that evidence. Lost responses recover
from durable records, not recomputed previous versions. Conflicts reject;
reconcile completes evidence only, never repairs a pointer to a guessed version.
Rollback selects a retained release and never writes operational stores.
An initial release with no previous version has no retained rollback target and
is rejected for rollback; withdrawal is not implemented here.

The shared `v1` receipt returns operationKey, publicationCode, sourceVersion,
targetVersion, previousOnlineVersion and applied evidence. nPublish must persist
`activationOperation.previousOnlineRevision` from `getOnlineVersion().revision`
alongside its existing key and previousOnlineVersion. This prevents ABA changes
from being accepted merely because the root returns to the same version.
First execution requires that revision before changing the target pointer.

Applied receipt replay is successful only while the current root pointer matches
the receipt's pointer identity, receipt code, target version and committed revision.
Later activation or rollback supersedes that success, including an ABA return to
the same version; activation replay and reconciliation must report a conflict.
Historical applied evidence must never be presented as current Online success.

### Activated policy delivery

`readActivated` loads only the retained version selected by the root pointer.
Domain readers are `selectActivated` (Pricing), `decideActivated` (Tax),
`sourceActivated` (Inventory), and `simulateActivated`/
`readActivatedWithConsumption` (Promotion), on their respective services.
Inventory combines warehouse policy with current balances. Promotion combines
retained rule/budget-limit policy with current spent from the existing Promotion
record; missing consumption rejects instead of assuming zero. Publication and rollback preserve those live records. Each ordinary consumer
checks its Store’s approved nPublish rollout before selecting retained policy.

Cart's calculation ports now adopt activated domain readers when enabled,
without mutable Pricing/Tax pre-reads; Inventory retains live stock/coupon
checks and Tax's configured Promise is awaited. See Cart's activated policy
calculation contract and cartActivatedPolicyPorts.test.js. Generate source-derived
artifacts only after all owners are stable. Runtime registration, installed
migration, real database CAS and authenticated Process acceptance remain
unqualified by unit tests.


### Policy deployment checks

Before using the Staged provider in a deployment, verify the installed
schemas, managed revision and unique indexes, retained pointer revision,
cross-runtime admission and migration evidence.

Later layers may extend policy fields or replace configured transport/persistence
through the existing service composition; preserve exact identities, scope,
counter exclusions, receipt atomicity, root CAS and nPublish authority. Operators
must qualify the actual receiver and retained source before activation. Partner developers,
maintainers and AI tools must qualify the effective overrides; business users
continue to receive publication authority through the existing Process journey.

### Conditional policy recovery

Use ordinary receipt reconciliation first. Only an independently authorized
pre-fix first activation with the exact revision-zero evidence is eligible
for [conditional pointer recovery](../examples/policy-pointer-recovery.md).
A conflicting predecessor, new revision or uncertain identity cannot be
repaired by selecting a later version or replaying a completed task.

## Store authority selection

A participating domain declares `nodics.publicationDeliveryPolicy` with
its version provider and explicit `rootCodesRequired` decision. nPublish
uses `DefaultStoreContextService` unless the owner specifies another valid
`storeAuthority`. Invalid explicit values fail. Absence of the domain policy
still excludes that domain. The service choice never grants delivery.
