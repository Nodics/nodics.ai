# nAuth AI Contracts

This folder contains module-specific AI/developer contracts for `nodics.foundation/modules/nAuth`.

Use these files for rules that are more specific than root `AGENTS.md` and the module `AGENTS.md`, especially extension boundaries, override expectations, testing rules, security constraints, and generated-artifact responsibilities.

## Permission Catalogue Versus Grants

`waste.asset.listing.intent.read` recognizes Waste's exact retained seller-intent
proof route only. There are no default group or migration grants. Deployment
owners separately approve an exact runtime/business-enterprise read grant;
this permission does not authorize asset projection, completion, publication,
approval or reward operations.

`publish.setup.observe` is recognition only. There are no default group, human,
runtime or financial-action grants. nPublish derives Native admission from the signed deployment and reviewed plan on its receiver. An explicit false disables observation. The router still checks exposure and the exact signed permission. [Exact-plan observer](../../../nPublish/llm/contracts/setup-observation.md)

Module-owned `permission` data packs let Profile validate fresh persisted permission
names even when their native runtime is separate. Location create/update/read/search
are catalogue members; create/update are not default migration-group grants.
An administrator must separately assign the approved permission, and nRouter
still checks identity, exposure, route admission and the native operation.
Unknown permission codes must continue to fail Profile group validation. Location's
`locationPermissionCatalog.test.js` guards assignability and non-granting behavior.

Promotion's existing seller-authorization GET/POST routes require
`commerce.coupon.seller.manage`. The shared catalogue recognizes this permission
for reviewed Profile assignment. Promotion owns its business-group mappings;
catalogue installation neither assigns those groups nor qualifies seller consent. Runtime administrators, merchants
and customers do not receive it automatically, including through parent groups.
Promotion retains route admission, signed issuer scope, consent and qualification
authority. Profile's `userGroupPermissionResolution.test.js` exercises the actual
route permissions, group validator and inherited default-role resolution; unknown
permission names still reject.

## Private receiver approval sources

Declare the operation in its owner's private `runtimeReceiverApprovalScopes`.
A configuration path identifies an existing legacy source. A `null` mapping
has no legacy entries. It says nothing about which of these paths the owner
supports. See [employee access and receiver selection](../../../../../nodics.platform/modules/profile/llm/contracts/identity-access-lifecycle.md#employee-access-and-receiver-selection).

- **Ordinary action.** Use the existing exposed command, verified actor and
  resource checks. Do not introduce an approval record for an operation that
  needs only these checks. An operation requiring adoption must still prove it.
- **Exact snapshot.** Where supported, signed EXPLICIT nImport invokes
  `preflightContribution` and `installContribution` for adoption or revocation.
  Resolve the destination and declared caller roles against the selected
  deployment. Persist the exact receiver, scope, resolved callers and digest.
  Preserve the original decision for replay. Never expand it to newly
  discovered tenants, callers or receivers.
- **Owner control.** A supported Axis command can start without a Sample.
  The owner resolves the subject, reads the current decision and writes
  only that subject. Per-target selections use `manageSelection`. A declared
  delegation uses the separate delegation control and binds its source digest.
  Recheck the original signed principal, target and decision before effects.
  A missing decision grants nothing by discovery. Preserve explicit refusal,
  revocation, mandatory adoption and each owner's stricter checks.

The [receiver service](../../src/service/identity/defaultRuntimeReceiverApprovalService.js)
owns these checks. General administrative group changes cannot mint a grant.
nAuth declares the native administrator identity in `src/utils/enums.js`.

### Selection access and effects

The current `operator` check requires a human access token for the same
tenant and Enterprise, native administrator membership (including active
inheritance) or full Platform access, and **both** `import.sample.run` and
`profile.enterpriseAccess.assign`. It protects snapshot changes and both
branches of `manageSelection`. Keep it in force. Neither operation assigns
groups to the employee. Never add these grants to a role for convenience.

| Operation | Additional checks and effect |
| --- | --- |
| Inspect an owner selection | Check category exposure and owner permission, verify the target and return the observed revision. No write. |
| Change an owner selection | Repeat the checks, require the observed code and revision, a reason and valid change. Recheck the actor and owner evidence at the write and verify readback. Read permission alone cannot authorize delegation. |
| Import or revoke a snapshot | Use the separate signed installer with its exact release, receiver, scope, source and owner checks. A selection change cannot replace this receipt. |
| Perform the business operation | Recheck the current owner decision, actual action permission and independent business gates. Selection management cannot fund a wallet, qualify a provider or publish an item. |

A narrower access path must prove the permission covers that precise effect
and retain the same isolation, refusal and revocation behavior. A read-level
route label cannot establish write authority.

### Snapshot validation and history

For a new snapshot, an owner may declare its scope's `Service.method` in
`runtimeReceiverApprovalValidators` on the same private schema. nAuth checks
for duplicate tuples and passes a detached `{ tenant, entries }` to that
handler during both preflight and installation. Only an explicit `true`
admits the proposed shape. The owner validates its exact dimensions and
allowed values. This step supplies no permission. Historical reads, identical
adoption replays and revocations continue to use the retained snapshot.

A version 2 contribution may list exact eligible tenants for the same
reviewed receiver and scope bytes. Each tenant's authorized operator selects
and adopts it independently. No request header, shared release, or default
tenant approval supplies authority for another tenant. Preflight reports the retained
status and digest even after revocation. A request to adopt a revoked scope is
ineligible. Repeating an already applied adoption or revocation rechecks the
same durable record before reporting success. Historical receipt inspection
remains available.

## Strict auth cache activation

Capability-supplied `securityBindings` are one to eight distinct, bounded
`{tenant, principalId, authVersion}` coordinates. Every coordinate validates
fail-closed, even when legacy stamp policy is disabled or permits missing stamps.
Use typed immutable IDs to avoid Customer/Employee collisions. nAuth owns generic
shape and stamp mechanics, never Profile account lookup, tenant selection or
membership authority. `sessionContext` is inert `{owner, code, version}` and
requires bindings. Only person access tokens may carry these claims or the
allowlisted PASSWORD/EXTERNAL method supplied after owning proof verification.
Profile must preserve them through refresh and reject stale context before issue.

A validated person sessionContext replaces the ambiguous legacy tenant/login
stamp with strict typed independent bindings. Validate the bounded context and
access-token/person type before skipping that alias. Contextless legacy proofs
retain existing stamp behavior; adding arbitrary context is not a bypass.

Live context admission additionally requires the qualified selected owner and its
exact public proof through `validateAuthorizationContext`; stamps are never a
fallback. See [live authorization context validation](session-context-validation.md).
For a remote Profile owner, nService uses the selected HTTPS module connection.
Profile checks the signed runtime credential and original subject independently.
The caller and receiver require the qualified remote policy, tenant scope and
private-capture protection. The linked contract identifies the offline owner
coverage and the separate installed transport acceptance.

`authSecurity.authorizationPolicy` is disabled/unqualified by default. When
enabled/qualified its integer version (1..2147483647) must exactly match the
`authorizationPolicyVersion` claim or retained refresh proof. Missing/stale
versions reject independently of legacy fail-open settings. Profile checks it
before issuing and while consuming refresh/switch proof. Coordinate increasing
versions across issuers/validators; never disable or roll back to reuse stale
proofs. Configuration changes do not automatically bump the version. Installed
rollout, drift, cache and failure behavior still require qualification.

`test/independentSecurityBindings.test.js` provides owner-injected cases for
independent revocation, fail-open refusal, unsafe payloads and later-layer override.
Those fixtures do not qualify an installed shared-cache deployment.

- Strict security-stamp and refresh-token state must fail closed unless the
  effective layered cache configuration enables the cache subsystem, enables
  the `auth.auth` channel, selects an enabled distributed engine, declares
  atomic consume and atomic version-write support, and disables local fallback.
- During service initialization, read effective channels and engine capabilities
  from the Cache configuration owner. Inherit partial module overrides through
  that reader. A nested capability false takes precedence over a legacy flat
  true. Strict Auth qualification still applies before any token operation.
- Do not treat the presence of a Redis URL or engine definition as activation.
  Activation comes from layered properties and runtime governance.
- Project/environment/server/node modules may override the selected auth cache
  engine and channel policy, but must preserve tenant isolation, exactly-once
  consume semantics, and fail-closed startup validation.

## Internal-token route permission

- The default internal-token route permission belongs in
  `authSecurity.internalToken.routePermission`; routers should reference it
  through `permissionConfig` instead of hardcoding the permission literal.
- Runtime credential issuance requires a service principal authenticated in the
  requested tenant and its enterprise. Broad cross-tenant permissions do not
  bypass deployment scope or establish an instance identity.

- `externalIdentityLinkCode` is an optional bounded opaque customer access-token claim. Reject it on human/service credentials and reject executable or oversized values. Profile owns issuance from verified external proof, live link validation and refresh preservation. Never project raw provider identity, secrets or launch data into tokens.

## Scoped runtime credentials and monotonic invalidation

Profile authenticates the installation apiAdmin by API key, binds its tenant and enterprise,
and checks advertised modules against the selected runtime's installed graph.
The signed placement label preserves domain caller pins. The service JWT has a
bounded lifetime, security stamp, named service permissions and empty groups.


`DefaultCacheService.putVersioned` atomically rejects a lower principal version.
A stale issuer cannot roll back a revocation. `reserveVersion` allocates a unique
tenant-wide version on a separate non-expiring cache key before Profile writes
it; allocation itself does not invalidate a credential. Post-persistence stamp
registration is awaited. `revoke` advances the validation stamp atomically.
Profile preserves its persisted integer range and rejects exhaustion. The auth
cache must preserve durable shared state; eviction/loss causes strict validation
to fail, and recovery must restore trusted current versions before issuance.
Direct token revocation does not mutate Profile identity records: recovery uses
a governed principal update and fresh proof, rather than accepting stale claims.

`DefaultServiceTokenService.requireRuntimePrincipal(request, moduleName)` checks
an already verified principal for service identity, exact tenant, enterprise,
bound runtime instance/scope and the required capability. It does not validate
raw JWTs: routes must still use the existing authentication/permission pipeline,
and callers checking a stored token must first use the authorization provider.
Remote business execution also requires the owning capability's current action
proof; runtime identity alone cannot authorize a caller-supplied decision.

## Deployment credentials and inherited auth policy

nAuth binds its JWT secret, API-key pepper and current service proof to
`NODICS_JWT_SECRET`, `NODICS_API_KEY_PEPPER` and `NODICS_API_KEY`. Profile
owns the `bootstrapIdentity` inputs for fresh Init. It binds the admin and
service passwords to `NODICS_BOOTSTRAP_ADMIN_PASSWORD` and
`NODICS_BOOTSTRAP_SERVICE_PASSWORD`. Profile’s default initial service key
references nAuth’s resolved `defaultAuthDetail.apiKey`. The standalone
`NODICS_BOOTSTRAP_SERVICE_API_KEY` variable supplies neither value.

The source label identifies the binding. Secret provenance still depends on the deployment.
An explicit credential migration preserves group assignments. Conflicting principal
classification requires separate review.

Profile validates the declared source and credentials before inserting missing
identity records. A project using another private credential provider may extend
the owner binding. A later restart preserves existing principals, keys and
revocations. For startup and renewal, Profile verifies the current native service credential and its named permission in the requested tenant and Enterprise. It checks the declared placement and modules against installed topology. A provisioned dedicated tenant with a physical namespace also requires its bound runtime approval.

The shared logical `auth.auth` channel defaults to strict Redis use with no local
fallback, atomic consume/version writes and non-expiring stamp state. The adapter
must be explicitly selected and enabled by the deployment. One environment
connection/namespace serves its participants; another distributed provider may be
selected through the existing cache contract. JWT/API-key/stamp policy stays in
nAuth; cache activation is not inferred from a URL.

For an initialized deployment, supply its current signing secret and pepper
before restarting. Digest migration, scope/stamp repair, key rotation and runtime
grants use existing Profile governance. Never re-import Init to reset credentials,
restore a revoked key or enable legacy-human/plaintext compatibility as a shortcut.
Fresh and restarted credential bindings are covered by focused tests; production
identity migration and browser/provider acceptance require separate live evidence.

Scoped runtime route admission recognizes `userGroup` and
`serviceAccountUserGroup` as base route classes. These labels do not become JWT
groups or expand permissions. nRouter still enforces the approved module, explicit
action permission, accepted token type and deployment exposure. Administrator and
human-only groups remain ineligible; later deployment policy may narrow the list.

## Restricted access

Carry a validated accessRestriction purpose and scope in the signed identity. The identity owner must reapply the restriction when issuing or refreshing access. Keep this constraint independent of normal signed permissions. No purpose grants a permission.
