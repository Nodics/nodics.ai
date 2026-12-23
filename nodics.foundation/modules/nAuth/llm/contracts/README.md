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
Each key has the value `null`. It registers the operation and cannot contain a
configuration path or grant. A confirmed missing record supplies an empty set.
Use only the owner mechanisms supported for that operation.
See [employee access and receiver selection](../../../../../nodics.platform/modules/profile/llm/contracts/identity-access-lifecycle.md#employee-access-and-receiver-selection).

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

The signed operator must be a human administrator in the exact tenant and
Enterprise or hold verified Platform access. Inspection checks the owner action.
Use `profile.enterpriseAccess.assign` only for changes to a person's Enterprise
access. The signed administrator and owner operation authorize an exact
Enterprise resource such as a Media intake path or Knowledge source. Verify
active placement and any stronger owner proof, including the fresh Platform
check for Loyalty test credits.

First reuse the signed user's current owner rights and the target the owner
can verify. Never use a receiver group, a module name or a new permission
as a substitute for the decision. For example, publication participation
can use the user's existing activation and withdrawal permissions on their
own active Enterprise. Limit direct resource changes to the verified owner
subject. Editing deployment trust, enabling tenant-wide behavior or
authorizing future service calls without an equivalent scoped owner action
requires existing verified Platform full access in that tenant. Keep the
specific owner check wherever one exists.

The reserved `*` requirement refers to Profile's existing Platform full access.
It supplies no grant. nRouter checks the native human session, direct active
Platform group, current grant, default tenant and Enterprise. Retain the same
checks on direct calls. Reject empty effective permissions, expired authority,
revocation and foreign placement. Do not give a user full access just to
unlock one operation. Reserve `runtime.config.update` for actual
configuration schema writes. Reading, retrying, inviting employees or editing
configuration does not authorize future service access. Disclosure of candidate callers and unredacted
grant details requires the same authority as confirmation and withdrawal.
Use the signed control subject from the service. Never accept permission,
owner, scope or authority mode from a request body. The private proof binds
the original request, module, scope and permission. The writer consumes it
once, checks the original actor and rechecks authorization before persistence.
Axis uses the returned `canChange` for presentation only.

Require verified Platform full access and `import.sample.run` for signed receiver
snapshot adoption and revocation, including scoped WCMS maintenance. Keep
general Online import closed. Preserve the
approved receiver, release and owner evidence, snapshot checksums, current
revocations and exact signed execution scopes independent of this permission.

Use `administration` for the current human administrator, exposed category
and existing owner permission. Check the signed Enterprise and active Profile
placement on lists, direct requests and changes. Only verified Platform full
access can inspect another Enterprise within the same tenant. Receiver-wide
summaries may remain visible to human administrators with the existing
configuration administrator designation and the owner permission. This
read path cannot authorize a change or expand Enterprise scope. A restricted
session cannot enter these views.

For participation in an existing effect, verify the owner-resolved Enterprise
against the signed employee and use [employee placement](../../../nService/llm/contracts/README.md#runtime-enterprise-placement).
Recheck the signed actor and existing effect on confirmation. Keep a new
standing service delegation on the separate service lookup and Platform
authorization path, even when its target matches the administrator.

Derive the inspection audience from actions on this receiver. When every
action needs receiver inspection or verified Platform authority, send the least
restrictive applicable audience with the workspace registration. Preserve mixed
workspaces for their Enterprise actions. This hint only narrows navigation.
Resolve the current human scope again for every list, read and write.

For a shared delegation, distinguish the exact menu and single-action read
from a proposed change. Filter the menu, then enforce the same scope on direct
requests and withdrawals. Split the grant into individual effects. Match its
caller, Enterprise and exact permission, phase or kind. Return only the selected
effect and hide assignment details for read-only users. Retain the full signed
source digest and revision internally. Preserve hidden entries on changes and
verify the actor and evidence again. Custom resolver workspaces exposing grant
details require the authority to change that selection. Check Store grants against the authorized
Enterprise and exact deployed caller where applicable. A Store resolver returns
the proposed entry separately from its owner revision. Bind that revision and
the signed Enterprise to the preview, keeping the persistent grant unchanged.
The user must preview again if the evidence changes. Knowledge sources stay
in the current Enterprise. Workflow adapter selection and trusted sender
management require verified Platform full access.

Use the current action read and confirmed result to present additions. A fixed
principal or exact caller already admitted has no duplicate add action.
For sender modules, subtract existing grants from the owner's eligible names.
An empty list removes only the add control. Preserve the ability to withdraw
an admitted sender even after discovery stops listing it. A single remaining
choice still requires review. Recheck the exact scope, authority, duplicate
status and revision on the server. Display hints never authorize a command.

### Enterprise participation in approved services

For an existing Enterprise effect or a resolved Store inspection, check the
signed human administrator, the workspace permission and current Profile
placement. Resolve the caller and action from the owner's declaration.
Return only that Enterprise's business fields and an opaque effect identifier.
A narrower choice permission applies to both menu discovery and direct calls.
Do not return service credentials or accept caller details from Axis.

For a pause or resumption, bind the direction, exact effect, actor, source,
revision and current owner evidence to the preview. Require a reason and
check them again at confirmation. Keep the paused effect identifiers in the
owner's private delegation control. Use one conditional revision for concurrent
edits. The first edit of an adopted snapshot takes its complete signed selection
from the receiver. Later participation edits preserve that selection. Validate
the decision digest on read. Filter individual effects before use. If the last
effect is paused, refuse the call without falling through to an older default.
Preserve pauses through withdrawal and reappointment of the identical grant.

Store placement and Workflow dispatch already support per-target controls.
Bind the business decision to the exact authorized target and verify both
decisions on use. An Enterprise change cannot create a service grant. A service
grant cannot bypass an Enterprise pause. Keep Platform authority for service
enrollment, withdrawal and other shared responsibilities.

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
reviewed receiver and scope bytes. Retained decisions and denials remain
independent per tenant. The current installer requires verified Platform
access within its own partition. A dedicated tenant outside that authority
can consume its existing evidence. Its ordinary importers cannot recreate
or change those approvals. No request header, shared release, or default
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

For service tokens, use [the scope helpers](../../src/utils/utils.js) to
sort detached module and permission arrays before signing and comparing
membership. Compare exact strings in case-sensitive UTF-16 code unit order
independent of locale. Reject duplicate or malformed members in submitted
grants. Combine overlapping duties only after their individual checks.
Preserve all identity fields, assignment constraints, stamps and revocations.
Do not reorder an existing token, operator proof, receipt or conditional
write predicate.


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
revocations. For startup and renewal, Profile verifies the current native service credential and its named permission in the requested tenant and Enterprise. It requires an exact effective Profile assignment and checks its modules against installed topology. A provisioned dedicated tenant with a physical namespace also requires its bound runtime approval.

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
