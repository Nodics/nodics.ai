# nService AI Contracts

## Runtime Enterprise Placement

Business records identify their Enterprise. Profile resolves that Enterprise's
default or dedicated tenant. Require equality with the signed receiver partition.
Select the following path using the authorized operation before any read.

- For an employee working on their signed Enterprise, pass the original authenticated
  request to `DefaultEnterpriseProviderService.resolveEnterpriseTenant(code, request)`.
  Use the existing uncached Profile self-read, its access groups and
  `profile.scope.read`. Verify the original bearer, signed subject and authority
  on both sides of the read. Use the effective route and service locally or
  verified HTTPS to the Operational Profile owner remotely. Forward only the
  employee credential and its own Enterprise for a selector-free GET. Preserve
  required private entry on sensitive operations. Discard display and scope data.
- Keep the owner's action permission, resource, revision and revocation checks.
  Recheck placement at the owner's change boundary. A missing right, contradictory
  identity, owner refusal or unavailable placement ends the request. Never fall
  back to another identity or copy a business payload into the Profile read.
- For independent service effects, adoption and authorized foreign targets, use
  `resolveEnterpriseTenant(code)`. A technical receipt retains its signing and
  replay partition. The employee self-read cannot authorize a service.

Use the existing module ownership and `OPERATIONAL` publication context to
resolve Enterprise placement. The local Profile owner reads through the existing
Enterprise service with Profile's local system context. That context stays in
process, and a failed local read ends the request.

Peers verify the retained default-tenant runtime token and use the canonical
Operational Profile receiver through `DefaultModuleService`. Require verified
HTTPS and disable redirects. Send only `{contractVersion: 1, enterpriseCode}` to
`/internal/enterprise/resolve` for a foreign business Enterprise. The signed
runtime enterprise stays in the request context and transport header. Profile
checks the exact deployment/business approval against its persisted assignments
and reads the target Enterprise's dedicated or default tenant from canonical
Profile records. Caller-supplied authentication and tenant fields confer no
authority on this lookup. The owner retains its independent route and approval
admission. The former caller enablement setting is retired.

An exact request for the runtime credential's own enterprise keeps the strict
`/enterprise/get` path and same-tenant check. For an approved different
enterprise the provider validates the singular placement-only response and uses
its tenant code. The original caller credential, tenant field and enterprise
header retain their original values. Public lookup supplies placement to the
request pipeline. Customer authentication, membership and data access still
apply their own authorities. The default startup inventory remains independent.
`profileRuntimeEnterpriseResolutionContract.test.js` covers live record changes
with isolated persistence. Native topology acceptance remains separate.

## Optional release projection

Registration reads each technical owner's manifest and the effective
`backofficeFunctionalModuleActivationData.modules` entry for its nearest
functional owner. An explicit Init section becomes required for human capability
activation when its exact package declares `required: true` and
`trigger: "ACTIVATION"`. For example, Product registers
`product:enterpriseRoles` for the Profile receiver. The source server is a
valid default destination only for its own module. A deployment may supply a
different server through the existing keyed package routing configuration.

Routing-only owner entries also supply targetModule for ordinary and optional
releases; they do not promote an EXPLICIT release to required activation.
activationDataTargetServer reads nConfig's existing functional assignments and
selects only one logical server among Operational/Staged import placements.
Replicas coalesce by logical server. Explicit targetServer values keep precedence,
and a source-owned release keeps its source-server default. Missing, ambiguous or
Online-only foreign placement remains unresolved without blocking registration
of otherwise valid package facts. This metadata does not qualify a live receiver.

For detached Init discovery, `peerActivationPackages` reads the same nearest
functional owner. Only a declared package addressed to the current receiver
can qualify. Group entries must be required activation packages. Optional
routes must come directly from the capability. Recheck the enabled peers
with the existing layered property reader. Missing, redirected or conflicting
routes do not confer visibility. nImport and Workflow separately validate
release membership, source bytes, prerequisites and callbacks.

BackOffice can apply the same pure resolver to an observed package after merging
an actual deployment difference. A route-only declaration supplies no release
before its source registers. An unresolved named receiver cannot fall back to the
BackOffice host; ordinary dispatch requires its verified target and actual owner.
Keep historical target-scoped receipts distinct when a wrong receiver is fixed;
normal nImport CURRENT preflight, source and permission checks decide completion.
No receipt rewrite or source replay follows from this configuration move.

Use activationDataRouting.test.js for optional/required flags, owner defaults,
renamed metadata targets, replica coalescing, missing/ambiguous/Online receivers,
explicit overrides, observed-fact boundaries and exact target receipt keys.

Other explicit releases retain the USER trigger. nImport still applies its
selection, destination, permission, prerequisite and receipt checks. See
`../../../nData/nImport/import/llm/contracts/README.md#explicit-release-selection`.

This folder contains module-specific AI/developer contracts for `nodics.foundation/modules/nService`.

Use these files for rules that are more specific than root `AGENTS.md` and the module `AGENTS.md`, especially extension boundaries, override expectations, testing rules, security constraints, and generated-artifact responsibilities.

## Auth invalidation observability

Bearer acceptance always calls nAuth's `validateAuthorizationContext` after
revocation and stamp checks, requiring true before returning the payload. A
missing/failed/unqualified context owner cannot fall back to stamps. See
[live authorization context validation](../../../nAuth/llm/contracts/session-context-validation.md)
for exact proof and owner selection. `DefaultModuleSessionContextValidationService`
uses existing module topology: the configured local owner when operational, otherwise
the fixed authenticated Profile bridge. Remote admission independently verifies the
original signed subject token; a runtime service token authenticates transport only.
No unsigned claims, endpoint supplied by a caller or local-to-remote fallback is accepted.

Sensitive remote module calls use `secureTransport: { required: true }` and disable
redirects. The resolver uses the selected runtime's HTTPS address. Transport
rejects embedded credentials, query and fragment components, and disabled TLS
verification before fetching. Existing explicit exact-loopback HTTP policies
apply to their own callers. Profile tenant provisioning always requires verified
HTTPS for its peer calls. Private calls use Logger's exact `runSensitiveOperation`
admission. Installed proxy, APM and provider capture qualification remains
separate.

- Auth token invalidation callbacks may publish logs, audit records, or
  cluster events only with sanitized context: reason code, tenant, enterprise,
  principal identifier, source module, and token type.
- Do not log, audit, or publish bearer tokens, refresh tokens, API keys, auth
  cache keys, or derived token keys.
- Project modules may override invalidation publishing, but must preserve the
  credential-free observability contract and fail-safe cache callback behavior.

## Module topology registry

Read the full owner contract in
[Module topology registry](module-topology-and-transport-contract.md#module-topology-registry).
Preserve its authorization, scope, failure and customization guarantees.

### Capability-Owned Domain Refusals

The [exact domain-refusal contract](module-topology-and-transport-contract.md#capability-owned-domain-refusals)
preserves response-owned evidence, circuit accounting and independent retry policy.

## Tenant startup completion

nService reads the exact `profile.tenantProvisioning.enabled` leaf from Profile
during layered loading, including when Profile serves the runtime remotely.
An installation without a discoverable Profile owner source defaults to disabled.
An explicit later layer may override the selection. References load no Profile
permissions, transport exceptions or routes.

Selected tenant provisioning also supports request-bound live preparation.
After nRouter has authenticated and authorized a secured route, it calls
`ensureAuthenticatedEnterprise` before cache/controller dispatch. Only the signed
enterprise and tenant may select an exact active entry from the existing private
runtime inventory. The public header supplies no placement or configuration.
The first admitted request awaits the same namespace pin, provider/model/search,
Init, identity and target-token owners used at startup. Concurrent requests join
the existing tenant preparation; provisional addressability never admits work.
Already-ready subjects perform no inventory lookup. Missing, duplicate, foreign,
inactive or failed evidence returns the content-free held status. No broker,
polling loop, new endpoint, credential grant or automatic business-command retry
is introduced. Unselected deployments retain their existing startup behavior.
Later nService layers may override individual inventory/preparation members while
preserving exact placement, completion and failure semantics. See
`test/liveTenantAdmissionContract.test.js` and nRouter's
`test/liveTenantPipelineContract.test.js`.

Follow the [inventory binding and diagnostic contract](module-topology-and-transport-contract.md#enterprise-inventory).

New-tenant addressability during model/search preparation is provisional, not
readiness. Concurrent callers join the same in-flight tenant preparation; Profile
must delegate activation rather than bypassing it on an active-tenant marker.
Required preparation failure removes only that provisional runtime marker and
propagates the original failure. Persisted enterprises, setup request keys,
tenant data and owner receipts remain intact for idempotent resumption. Publish
the active enterprise mapping only after preparation and internal token issuance
complete. Do not compensate by deleting the persisted enterprise or replaying an
unrelated creation request.

Enterprise discovery, tenant database/model creation, search setup and initial
Cron job creation must complete before startup succeeds. Propagate required
failures; do not launch background enterprise retry loops or a second job
scheduler. Cron owns recurrence. Internal token refresh registers with the
existing runtime lifecycle service, prevents overlapping refreshes, stops its
timer and awaits active refresh work before transport/resource shutdown.

## Runtime proof, renewal and operational admission

Registration validation rejection (`ERR_BOF_00000`, HTTP 400) latches the current
agent cycle as `BACKOFFICE_REGISTRATION_REPAIR_REQUIRED`. It clears operational
evidence and stops automatic attempts until an explicit stop/start after repair.
Native HTTP status or normalized transport status takes precedence over the
error-code default status, so connection/circuit/503 failures remain retryable.
Only fixed authentication codes select the single bounded credential refresh;
message text never selects refresh or terminal classification. Readiness and
terminal logs use fixed repair guidance, not the rejected descriptor or raw cause.
The existing nSystem contributor exposes the sanitized reason in readiness
details; its minimal UP/DOWN endpoint does not expose contributor reasons.

Each trusted runtime uses the installation service Employee and retained API key.
Profile validates tenant, enterprise, canonical deployment coordinates and requested
modules on startup and renewal. The signed token carries the account's named
service permissions and an empty group list. Human access uses its own proof.

Internal-token renewal uses one non-overlapping asynchronous timer, bounded tenant
concurrency, expiry-based jitter, outage backoff and awaited shutdown. The default
maximum concurrency is four. Shutdown prevents late work from restarting timers.

The existing batched registry response carries approved business activation for
the registered technical modules. The registration agent holds that response for
`operationalStateTtlMs` (default 30000, valid 1000–60000 milliseconds), limited by
the authority expiry. Missing/inactive/expired state denies protected work;
registration failure does not extend state. No new per-module polling loop is
allowed. Owning modules call `assertModuleOperational` before accepting protected
work; it also validates current JWT expiry, revocation, stamp, tenant, deployment
and module scope through the existing authentication owner. This adds auth-cache
checks, not a Profile/registry HTTP request per job. An already-admitted operation
follows its owner's completion/cancellation/recovery contract.

Revocation lookup returns unrevoked only for the canonical `ERR_CACHE_00001`
cache miss. Provider outage, disabled channel and malformed cached data must
reject authorization even if a subsequent principal-stamp read could succeed.
Do not turn arbitrary authentication-state errors into absent revocation markers.

### Remote service access

nService discovers remote Profile and enabled BackOffice registration through
the active topology. Workflow checks its reviewed owner actions. Integrations
depend on a local caller and a unique destination in the required publication.
The resulting `runtimeIdentity.remoteModules` lists technical candidates.
An explicit legacy list can only narrow those candidates. Never maintain
parallel authorization in a customer package.

Follow the [dispatch identity contract](module-topology-and-transport-contract.md#acting-identity-at-dispatch).
An active caller and a matching receiver API describe possible transport.
Neither grants business rights. Keep explicit workload restrictions and Profile's
insert-only enrollment, narrowing and revocation checks. An employee operation
cannot supply a service permission. Review the actual client and owner contract
before adding an integration. Do not require a second inventory of API paths,
publish discovery methods as business commands, or infer access to all available
APIs. Changes to the caller graph cannot restore withdrawn grants.

First issuance and refresh request the approved selection using the same
authenticated Profile proof. Profile verifies the exact current direct assignment
for the principal, tenant, Enterprise, project, environment, server and instance.
The signed modules are the sorted intersection with active placements. An
explicit request outside that intersection fails in full. Permissions must fit
both the current principal and grant. Dedicated namespaces also require their
original binding. Preserve the assignment identifier, expiry and stamp checks.
No automatic retry may fall back to a credential without a grant.

### Shared authentication state

`authSecurity.securityStamp.cacheModuleName` selects the shared authentication
state namespace for both principal stamps and token revocation. Authority and
consumer runtimes must use the same configured distributed channel. It can be
the active Foundation `auth` module when Profile runs remotely; this never
changes `profileModuleName` or identity ownership. The logical cache namespace defaults to `auth`; Profile remains the identity authority.

Module invocation honors the router topology's effective `remoteOnly` option,
including connection aliases, even when the module source is active locally.
The selected remote endpoint or registry owner remains mandatory; removing the
option restores ordinary local dispatch. Active source is not proof of local
service ownership. See `test/moduleInvocationContract.test.js`.

## Selected authority-context defaults

nService supplies `{ default: null, modules: {}, schemas: {} }`. A local
registering module can declare `nodics.authorityContextOwner` in its installed
package metadata. A group can declare the same field for its active direct
members listed in `requiredModules`. The named active owner group defines
`nodics.authorityContextFamily` with a bounded lowercase `code` and an exact
list of publication contexts. A module can use `authorityContextOwner: { family: "wcms" }`
to select the installed group declaring that exact family code. An unrelated
package named `wcms` cannot redirect the claim. Competing declarations of the
same family code fail. A string continues to select a package owner.
The existing explicit participant, active owner and publication checks still
determine every emitted claim.
nService combines that code with the lowercase
effective `runtimeRole.publication`. No selection is inferred from server names,
discovery roots, membership alone, or unrelated publishing placements.

For a shared capability whose package serves several domains, the domain
composition can declare exact names in its family's optional `sharedModules`.
A listed module selects its own claims. A listed group selects only its active,
direct required members. nService derives a shared context only when one active
family matches both the installed participant and the effective publication.
Competing families retain the per-schema fallback until the deployment selects
an explicit context. A module's direct owner or normal group owner takes
precedence over shared placement.

Customer layers retain `runtimeAuthorityContexts` only for deliberate
overrides. An explicit module value or direct-member group selection takes
precedence. An explicit `false` excludes a module or its group's derived
members. A module entry of `true` selects the nonempty configured default.
A configured default can also override the family label for participating
modules. Schema declarations and schema overrides retain higher precedence.
Unselected modules keep their per-schema label. Group selection reaches only
direct required members. Profile-issued deployment scope and publication and
tenant checks keep their own authority.

Activation-package facts come from existing module manifests and registration. A later BackOffice routing-only delta reuses observed owner facts; it cannot invent a release before its owner registers. Explicit custom package descriptors retain their documented registration/selection contract.

A registry lease endpoint already names its canonical module API path and is preserved, including a prefix different from the logical module name. An origin-only endpoint uses the existing discovered package prefix or module name. Credentials, logical ownership and target-authority filtering remain unchanged.

## Runtime credential configuration

DERIVED tenant startup uses Profile's private approved bootstrap inventory and
namespace-binding handshake before target providers open. Both local and remote
paths verify the existing default-tenant retained runtime proof and current
deployment grant. Original stable deployment snapshots permit multiple approved
runtimes; new runtime enrollment cannot rewrite storage. Identity-only Enterprise
events resolve fresh authorized inventory and join canonical in-flight startup.
Never accept provisional activeTenants as readiness or send private continuation
metadata through events. See [Profile provisioning](../../../../../nodics.platform/modules/profile/llm/contracts/enterprise-tenant-provisioning.md).

Consumer-side enterprise discovery and namespace binding failures use the
nService-owned `ERR_TNT_PROVISIONING_HELD` (409) status. Non-Profile runtimes load
this definition through their existing layered status owner; they must not activate
Profile or copy its status catalogue to construct a startup error. The generic
message remains content-free, required failures still prevent readiness, and no
fallback inventory, provenance reconstruction, provider opening or binding
relaxation follows a held result. Profile continues to own the actual admission
and retained provenance decisions. Cover this boundary using the real files/status
loader and NodicsError with Profile absent, not an unrestricted mock status map.

Inherit security policy and credential input defaults from
[nAuth](../../../nAuth/llm/contracts/README.md#deployment-credentials-and-inherited-auth-policy).
nService consumes current retained `defaultAuthDetail.apiKey` proof for both
initial issuance and renewal. It never falls back to provisioning proof or a human
administrator. Profile still validates the authenticated tenant, enterprise and canonical deployment.
A selected deployment may bind distinct runtime credentials through later layers.
The logical auth cache namespace is `auth`; this does not change Profile ownership.

## Tenant cleanup completion

`DefaultTenantHandlerService.removeTenants` awaits the existing Cron, database,
model and search owners for every selected module and tenant before removing its
active marker or returning success. Empty input resolves without work. Owner
failures propagate and retain the marker for inspection; prior cleanup effects
are not transactional or rolled back. Business entry remains governed by fresh
Enterprise status and session checks. Later service overrides may add awaited
cleanup but must preserve completion and active-scope validation.
`test/tenantStartupCompletionContract.test.js` composes the actual database
registry validator and covers deferred, failed, empty and multi-tenant cleanup.

The reusable BackOffice registration request deadline defaults to 5000 ms in nService. Keep it bounded below the lease and operational-state lifetime. Runtime batches must finish owner admission and return acknowledgement before they count as successful; neither persisted leases nor a longer timeout may bypass the existing readiness, identity, ownership or stale-state checks. Deployment overrides require actual transport constraints.

### Enterprise change notifications

A positive activation must match the signed Profile inventory before preparation
and again before the runtime registers the Enterprise. A generic removal event
identifies a placement only. An active tenant, an exact remaining Enterprise
binding or the authority tenant returns a held callback. An already absent
dedicated placement acknowledges the duplicate without touching any mapping,
token, model or provider. A missing inventory row never proves retirement.

Profile performs local cleanup after its own current read. Remote teardown
requires independent current authority and exclusion against new assignments.
Do not synthesize that authority from an event or extend route exposure.

## Dedicated Enterprise retirement at credential renewal

On a Profile-provisioned runtime, reuse the existing internal token renewal
cycle to reconcile dedicated mappings. Require two authenticated inventories
naming the same inactive Enterprise and tenant. Require an unchanged credential,
the original local mapping, no sibling on that tenant and no preparation in
flight. Invalidate the mapping and token together without an intervening await.
A delayed renewal must never restore the removed token.

Ordinary ready requests do not enumerate Enterprises. Inactivity takes effect
on a peer at reconciliation. Missing proof cannot retire a placement. On reuse
of an open provider, check current placement and the namespace pin around
credential issuance. Keep provider resources under the runtime lifecycle.
This operation has no authority to drop a database, remove a namespace,
rewrite a grant or delete history.

## Signed registration observations

Reuse the current operational state, signed tenant credential, active modules and existing heartbeat. Keep at most one refresh in flight and discard results when admission changes. A failed refresh must not trigger a business retry. Do not transmit values, caller names, headers, routes, addresses or errors. Preserve normal transport, redirect and retry policies. A response does not attest every grant.

## Temporary diagnostic scope

Check trusted routing aliases against the authenticated Enterprise and tenant before changing a logger. Preserve the existing permission, audit and expiry checks.
