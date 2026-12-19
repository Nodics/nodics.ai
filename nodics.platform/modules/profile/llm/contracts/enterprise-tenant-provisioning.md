# Enterprise Tenant Provisioning

Follow the [employee access and receiver selection path](identity-access-lifecycle.md#employee-access-and-receiver-selection).
Derive tenant placement from the Enterprise. Provisioning a namespace cannot enroll an employee.

Profile owns new Tenant provenance and durable namespace persistence. nDatabase
owns pure candidate construction, bounded validation, namespace isolation and
exact pin enforcement. nService owns proof-bound startup/event orchestration.
Reuse existing Tenant, Enterprise and runtime deployment assignments; no second
tenant registry, migration authority or credential store is introduced.

## Original Creation

`ensureTenant` captures `enterpriseProvisioning` under existing Tenant.properties:
original Enterprise code, private setup digests and the immutable approved stable
deployment scopes. Scopes come from fresh default-tenant RUNTIME_DEPLOYMENT
assignments for the trusted selected project/environment and bootstrap enterprise,
not browser fields. They must have the specific namespace-binding permission and
Profile module entitlement. The existing runtime grant owner validates shape;
actual admission later revalidates the current caller's exact grant.

Tenant code is unique. Private initial save uses an absent-properties predicate
so a concurrent creation cannot overwrite committed provenance or pins. Qualify
the unique index before live provisioning; source declaration is not installed
index evidence. New creation failure preserves its committed evidence.

An ordinary initial Tenant save checks only existence through the uncached,
nonrecursive generated Tenant read, with normal public redaction. It requires
no private capture admission: default Init precedes that qualification. Failed
or malformed reads and existing rows still refuse. Protected metadata creation
remains exclusive to the private provisioning owner; ordinary read results never
return provenance or namespace pins.

## Internal Transport

- GET `/internal/tenants/bootstrap`: bounded default/approved Enterprise-Tenant
  startup inventory, without creation hashes or continuation metadata.
- POST `/internal/tenants/:tenantCode/namespace-bindings`: exact nDatabase
  `{scopeKey,binding}` candidate, persisting only the binding at
  `properties.database.tenantNamespaceBindings[scopeKey]`.

Both routes are service-only, private, uncached and capability-owned through
`apiExposure.categories.profileTenantProvisioning`, default false. Controller
calls facade, which calls the provisioning service. Local module invocation uses
the same retained bearer verification, revocation/stamp checks and fresh
deployment-grant admission as HTTP. Caller authData or system flags alone cannot
admit a command. API responses use no-store and fixed safe errors.

The runtime that owns Profile uses its local service. Peer runtimes call the
Profile API over verified HTTPS for inventory, namespace binding, and issuance
and renewal of their provisioning credentials. nService uses the selected
runtime endpoint through the existing topology or registry, with redirects
disabled. Supply the deployed listener's certificate and private key through
nRouter's HTTPS inputs and establish certificate trust in the calling runtime.

Profile owns `profile.tenantProvisioning.enabled` and binds the boolean
`NODICS_TENANT_PROVISIONING_ENABLED` with a false default. Set the input to
`true` at launch for every participating runtime that should use the protected
bootstrap inventory. nService references only Profile's enablement leaf during
peer configuration loading. Peers can use the inventory with Profile services
hosted remotely. Module and deployment overrides retain their ordinary ordering.
A runtime can explicitly link its route gate to the effective enablement.
An early reference can read the same Profile leaf when the layered value is absent.
Move any deployment override of the former top-level `profileTenantProvisioning`
object to `profile.tenantProvisioning` when adopting this configuration path.

When unselected, default-only deployments retain the
existing proof-bound `/enterprise/get` lookup and transport policy, without a
namespace-binding permission. Selected inventory failure never falls back.
Inventory uses the existing `profile.enterprise.search` permission independently
of binding authority; the permission selector is `inventoryPermission`.

Selected inventory and namespace-binding invocations explicitly set
`followRedirects: false` with required secure transport. Missing redirect policy
is a pre-HTTP transport refusal, not evidence that Profile rejected the runtime.
The remote contract regression composes actual ModuleService request construction
and secure transport, private HTTP controller/facade, proof admission, bounded
Team reads and nRouter JSON success/error envelopes using an isolated fetch stub.
It proves `result` envelope compatibility and rejects a revoked deployment grant;
it does not qualify a live remote endpoint or provider write.

Tenant inventory reads at most 257 rows (256 plus an overflow sentinel).
Enterprise inventory composes the actual private Team reader with at most 101
rows per request and pageNumber 1, ascending code sort and an exclusive code
cursor. Canonical query counts must match the remaining original count and each
page must be complete. Missing counts, count drift, duplicate/nonadvancing codes,
wrong tenant/state, incomplete pages or more than 256 inspected enterprises
across all tenants are HELD, never silently truncated. This is a bounded fresh
read, not an atomic snapshot guarantee. Preserve the reader's exact private
request admission; configuration selection or system auth alone cannot replace it.

The authentication tenant is defaultTenant; the target tenant is a subject, not
the authentication authority. Signed runtimeScope selects project/environment/
server and authenticates the replica instance. Namespace keys are stable across
replicas; instance IDs never determine storage. Functional candidate modules
require original and current exact grants. The database `default` entry is an
owner-defined channel role, not a fabricated functional-module permission.
No candidate-named service or configuration reader is invoked.

The candidate is secret-free and bounded by the database owner. Each module
contains selected provider and master/test channel base/destination database names
and endpoint fingerprints. These are configuration identities, not proof of an
installed physical cluster. A trusted authorized runtime attests its effective
configuration; Profile does not reconstruct another server's configuration.

## Reviewed technical owner succession

The original Enterprise creation scope and complete namespace pins remain immutable.
A protected Tenant may acquire an append-only successor for the same existing deployment,
after the owner package declares a reviewed technical group replacement and the applicable
Profile deployment grants have been approved for the new names. The declaration identifies
the former group, exact storage-owner renames and individually retired storage owners.
nConfig verifies the active replacement group's declared physical children on this receiver.
Package metadata alone confers no grant.

Use the private Profile POST commands
`/internal/tenants/:tenantCode/namespace-bindings/successor/review` and
`/internal/tenants/:tenantCode/namespace-bindings/successor/adopt`. Review accepts
`serverCode` and `successorGroup`. Adopt adds the exact returned `expectedReview`
fingerprint. Both require signed, capture-qualified native Platform human PASSWORD evidence,
current administrator authority for the original Enterprise, and explicit migration permission.
The database owner independently derives the complete peer candidate through the selected
deployment and validates all original and current physical identities. The dedicated and
default PrincipalScopeAssignments must both admit the affected owners for this exact
deployment. Grant authoring, status, permissions and revocation remain with Profile Identity.

The protected write compares all original Tenant properties, appends one attributed
receipt and requires fresh identical owner readback. Repeating the same reviewed decision
returns its current result. Concurrent conflicting edits, module ambiguity, physical drift,
changed grant evidence and an unavailable owner hold the operation. Each receipt links
to its predecessor; stored creation properties, earlier pins and audit receipts remain
intact. Bind and target credential issuance revalidate the current deployment and both
grants. Only the exact signed runtime binding receives the effective successor pin.
Private receipt history is removed from bootstrap views. No project migration properties
or automatic startup migration are introduced.

## Pin Commit And Replay

First pin requires genuine original provenance and the snapshotted deployment
scope. The first deployment also proves absence of any initialization, membership
or credential-origin evidence. Another original deployment may pin after that
first deployment's Init; renamed/newly enrolled servers remain HELD. Current
grants are checked on every admission. Existing complete pins never change.

Conditional updates compare exact prior properties and merge other runtime pins.
Fresh readback acknowledges an identical committed binding after uncertain
responses. Uncertain writes are never replayed. Only a positively acknowledged
zero-match CAS may retry, at most three attempts, after fresh evidence proves
unchanged configuration/provenance and independently valid additive original
scope bindings. Changed/missing existing pins reject.

nService obtains default-tenant runtime proof before candidate transport and
before target providers open. After fresh pinned Tenant readback it merges the
owner properties and calls exact database binding enforcement. Remote cold start
uses the same private inventory as local startup; auth.entCode-only lookup is
not an inventory. Identity-only Enterprise events resolve through that inventory
and join canonical in-flight preparation, even during provisional activation.
Save/update hooks await required activation/publication rather than returning an
early successful callback. Events never carry setupContinuation, digests or
namespace configuration. Provisional addressability is not readiness.

### Selected Subject Completion And Credential Realm

With `profile.tenantProvisioning.enabled: true`, namespace admission authenticates
the default tenant and treats the nondefault tenant as its protected subject.
Operational completion is different: after target providers, required Init data
and identity reconciliation, the existing provider must authenticate the actual
target principal and issue a same-tenant, same-enterprise grant-bound token.
Only that token enters the target slot. Missing final proof removes provisional
activation; default proof is never substituted for an ordinary target call.

For explicitly selected deployment bootstrap, the successful private `bind` response
projects `defaultAuthDetail.entCode` from the fresh original Enterprise/Tenant
setup binding. This is an existing per-tenant configuration merge, not a persisted
credential store or a copied API key. An explicitly present tenant
`defaultAuthDetail` (including null/incomplete configuration) is not overwritten.
Credentials remain explicit operator-owned configuration; this projection cannot
enable credential or administrator-state repair in any environment.

`authorizeRuntimeBootstrapScope(tenantCode, scope)` re-reads the original
setup key/hash, active Enterprise/Tenant, approved stable deployment snapshot,
current runtime namespace pin and actual authenticated default-principal grant.
The latter must still allow namespace binding and every requested permission;
modules must remain inside the original snapshot except for the explicit remote-only
deployment adoption described below. This method validates an existing scope and returns the canonical Enterprise code.
It creates no assignment. For target token issuance, Profile looks in the target
tenant for the deployment's canonical assignment code, the exact service principal,
Enterprise and runtime coordinates. A denied, expired or ambiguous assignment holds
issuance. A missing assignment requires separately authorized provisioning or
restoration through Profile. An explicitly selected Profile deployment release may
provide the first target assignment under the identity-access-lifecycle contract.
The Native provider asks for the current approved module set on dedicated startup
and renewal. Profile intersects it with the registered deployment and rechecks the
current namespace, assignment, API-key proof and permission ceiling before signing.
An explicit module list retains its original exact admission rules. Each sibling
deployment needs its own original approval.

An existing deployment may explicitly adopt
`profile.tenantProvisioning.runtimeRemoteModuleExtensions` (default `[]`) in
its own server layer. Only additional modules present in that server's canonical
`runtimeIdentity.remoteModules`, absent from its active module graph, and included
in its current authenticated default-principal grant may pass. The selected
project/environment, original stable deployment, exact replica identity, original
setup evidence and current namespace pin remain required. The owner resolves the
server through the existing isolated deployment loader; caller headers or the
authority server's policy cannot supply another server's adoption. This does not
change immutable creation snapshots, admit storage/active-module growth, enroll
new servers, revive revoked grants or enable automatic nonlocal grant repair. Removing adoption
holds subsequent reconciliation. Target grants still use the existing invalidating
PrincipalScopeAssignment owner; admission itself writes nothing.

Target Init releases and their module-owned identity definitions are **not skipped**.
Insert-only owner operations preserve installed credentials, groups and inactive
records; post-import reconciliation validates retained runtime assignments read-only.
No keys are generated and no principal proof is relabelled. Ordinary registration
verification/delivery and tenant-backed service requests use the existing target
token selector and their existing permission/module/privacy qualifications.
Missing Communication permissions or qualifications remain refusals, not
automatic grants. Refresh authenticates every retained target slot through the
same provider and current target grant. Default/unselected behavior is unchanged.

`DefaultEnterpriseHandlerService.isEnterpriseRuntimeReady(enterprise)` is the
content-free completion observation for recovery consumers. It requires active
tenant addressability, the exact existing enterprise-to-tenant mapping, no
in-flight preparation, the actual target retained token slot and, for subjects,
successful current database namespace-binding enforcement. It is not a token
verification or execution authorization API. Inspection/resume must independently
retain current human admission, private guards, fresh namespace inspection,
serialization/CAS and qualification gates; a token slot alone proves none of
those requirements.

Readiness log, 2026-10-02: the 09:08 Local enterprise attempt persisted before
the legacy target issuance refused its default-tenant proof. Source correction
and actual nService-provider/Profile API-key/grant composition are authored in
`nService/test/tenantNamespaceHandshakeContract.test.js`, including mismatched
tenant refusal, revoked grants, missing final proof, namespace holds and legacy
compatibility. Offline tests are not evidence of repaired installed state. No
runtime retries, identity/grant writes, credential changes or flag activation
are performed by this source work. The retained attempt requires the separately
qualified setup inspection/continuation owner; creation must not be repeated.

## Protected Tenant Configuration

Private generated Tenant reads/writes use temporary unchanged-request admission
in DefaultTenantProvisioningGuardService. Native dispatch is inside an exact
detached logger private operation. Canonical save defaults/query are prepared
before private request capture. HTTP flags, system auth and serialized metadata
cannot forge admission.

Protect `properties.enterpriseProvisioning`, database.tenantNamespace and
database.tenantNamespaceBindings against generic replacement, ancestor update,
unset/rename, upsert, pipelines and protected query/projection operators. Generic
Tenant removal cannot discard lifecycle authority. Unrelated dotted tenant-layer
configuration updates remain available. Public recursive responses redact copied
protected fields, never shared cached objects. Tenant.properties is not indexed;
runtime-only bounded projections retain required intent/pins but omit provenance.

During the existing private awaited startup Init execution, the configured
authority Tenant seed may reapply only unprotected fields to its exact existing
record. The ordinary redacted owner lookup must return one matching ID/code;
the generated save is narrowed to that identity with upsert disabled. Protected
properties remain untouched, and concurrent removal must fail rather than
recreate the Tenant. This does not admit generic existing-Tenant saves,
non-authority seeds, caller startup flags or protected configuration replacement.

## Deployment And Evidence Gates

Permission is `profile.tenantProvisioning.permission`, default
`profile.tenant.namespace.bind`; this implementation does not grant it. Deployment
authority comes from persisted, approved `principalScopeAssignment` records and
current service credential scopes. Migration properties supply no permission list
or grant targets. Adopt only explicitly approved runtime modules/permissions through
existing governance and qualify retained assignments/credential scope; no wildcard or group expansion.
An old grant missing the permission is not qualified by bootstrapping alone.

Profile defaults `profile.tenantProvisioning.runtimeDeploymentBootstrapEnabled`
to true. With the existing private runtime proof and an approved namespace
bind, Profile projects the canonical Enterprise code when the Tenant has no
explicit `defaultAuthDetail`. Inherit the default unless a deployment requires
an explicit false override to withhold that projection. Explicit Tenant auth
keeps precedence at either value.

The local Profile service and the resolved target-runtime policy for
remote-only extension review both use this path.

Profile intersects current default-tenant approvals with actual placements
when capturing new intent. Inventory and derived binding require the exact
current approval. Issuance and refresh verify the target Tenant's approval
against the pinned namespace and original Enterprise, then limit the token
to the credential and approval ceilings. These checks apply at either
setting. Ordinary shared service tokens outside derived dedicated Tenant
provisioning retain their existing credential and placement contract.

The selector never enables automatic API-key, administrator-password, failed-login,
group or deployment-grant repair, including in LOCAL. Credentials and grants
remain governed operator records. `runtimeDeploymentGrantCode` preserves the
existing deterministic bytes, and retained `LOCAL_RUNTIME_BOOTSTRAP` reason
markers remain unchanged; they are compatibility evidence, not admission policy.
Never rewrite original Tenant provenance, snapshots or installed receipts while
renaming configuration. Retired properties have no execution fallback.

Sibling deployment discovery resolves topology through the canonical deployment
configuration owner. Topology supplies coordinates, not permissions. Each runtime
must retain its own approved assignment and credential ceiling; a Platform-only
permission cannot flow into sibling grants through configuration. Missing or
invalid persisted authority is held, never reconstructed from policy or package
metadata. `mandatoryIdentityBootstrapService.test.js` covers no-write reconciliation
and deliberately injects retired policy keys to prove they confer no authority.
This does not expand retained module ceilings, change physical pins, or qualify installed grants.

Source privacy guards do not certify external APM/capture.
Qualification requires focused mocks/pipeline checks, installed index/grant and
privacy evidence, followed by controlled multi-runtime acceptance. No tests in
this contract authorize live provider writes or activation.

The retained failed-import tenant stays HELD. Unmarked partial creation is not
silently omitted as a startup quarantine, relocated or admitted by skipping
seeds. Startup quarantine, new runtime enrollment and lost-request-key setup
recovery are separate governed work; reset is not recovery validation.

Even an unused historical tenant without its original deployment snapshot is
HELD before any configuration write. Current approved grants cannot reconstruct
that snapshot; `prepare` never persists an incomplete intent as recovery.
Only genuine new creation captures original deployment scopes. Existing exact
namespace/provenance is read without replacement. Inventory's prepared GET route
selects `profile.tenantProvisioning.inventoryPermission`; binding POST separately
selects `profile.tenantProvisioning.permission`.

Default-tenant Init installation precedes mandatory identity reconciliation and
runtime proof issuance in the canonical startup coordinator. The default
Enterprise post-save hook therefore defers activation events only inside
nImport's actual awaited `installStartupReleases` execution for that same
default tenant. nImport owns a private async execution context, revoked in
`finally`; no request option, source string or body marker selects this policy.
Startup subsequently performs identity reconciliation and enterprise discovery.
Other tenants, ordinary saves and operator imports retain awaited preparation
and event publication, including failure propagation. Publication acknowledgement
is not proof that all remote runtimes have completed tenant preparation.

Later Profile layers may tighten permission, privacy and snapshot admission;
database providers may implement their pure identity helpers. Preserve exact
pins, protected paths, independent grant authority and before-provider ordering.

## Post-commit Enterprise changes

Queue notifications for the same tenant on the current Profile process.
Await every post-remove result. Verify fresh active assignments through the
existing scoped system read. Keep the authority tenant and shared partitions
open. Remove only a matching inactive Enterprise binding after its exact
readback. Exclusive local removal awaits tenant cleanup and checks its
completion and the original binding before removing the internal token.
A stale or ambiguous placement cannot authorize a different tenant.

The queue controls local hooks only. It supplies no cross-process lock,
retirement grant or proof for peers. Generic event delivery cannot command
remote cleanup. Credentials, private configuration and approval records remain
outside the event. Physical deletion and employee lifecycle permissions are
unchanged.

### Inactive original assignments

The authenticated bootstrap inventory can return a minimal inactive entry for
an approved dedicated deployment. Require the original deployment scope, setup
key, setup hash, Enterprise and tenant. An empty active result alone is
insufficient. Read the exact inactive record without cache and verify again
that no active assignment exists. Return only the Enterprise code, inactive
state and active tenant identity. Keep default placement, grants, namespace
pins and stored receipts unchanged. nService filters these entries at startup
and uses them for non-destructive retirement on renewal. Never infer inactivity
from an event, a missing Enterprise, a denied scope or a failed read.
