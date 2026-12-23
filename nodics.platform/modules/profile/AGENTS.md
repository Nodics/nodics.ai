# profile Agent Contract

Browser customer registration uses explicit Profile data scoped to approved application origins and the canonical Enterprise,
exact origin and distributed request/identity limits. Keep service registrations
service-only; never inject a service credential into a storefront. Fix public
placement to configured defaults and preserve fresh active-placement, optional
eligibility, uniqueness and credential ownership in the existing signup pipeline.
See `llm/contracts/customer-registration-form.md` and its browser admission tests.

Promotion administrative authoring also consumes native evidence for
`commerce.promotion.read`, `commerce.promotion.draft.write` and
`commerce.promotion.manage`. These allowlist entries grant no access: fresh
persisted permission vocabulary, native reserved identity and security stamp
remain mandatory. Promotion owns exact issuer selection and lifecycle gates.

Program partner eligibility administration consumes the existing native proof via
`loyalty.program.partnerEligibility.manage`. Its allowlist entry grants no access;
Program owns permission vocabulary and business updates. Preserve persisted native
identity, current security stamp and reserved-group checks; the cross-owner test
in `profilePlatformAdministratorEvidence.test.js` uses the actual proof service.

Native Product and Pricing administrative commands consume the existing fresh
Platform-administrator evidence permission allowlist. Product read/write/archive
and Pricing read/write/publish entries permit proof requests only; they create no grants.
Preserve reserved native identity, Platform-owner placement, active permission
vocabulary, current authVersion and original human actor. Explicit business targets
are separately resolved inside the same tenant, never substituted into signed
context. Run `test/profilePlatformAdministratorEvidence.test.js` when changing
these consumers; its Product composition uses the actual proof and directory.

Promotion administrative offer review consumes the same native administrator proof
for `commerce.promotion.approve`. This allowlist entry is not an employee grant.
Preserve default Platform context, persisted native identity and same-tenant target
directory checks; adminGroup alone remains insufficient. Promotion owns lifecycle
approval and original-actor audit, not Profile and not a customer role fixture.

Native administrator proof admits Loyalty transfer-policy inspection through the
existing `loyalty.transfers.manage` vocabulary as well as test credit. Keep the
fresh reserved-group proof in the original default context; target Enterprise
resolution is a separate same-tenant directory read, not optional membership or
employee grants. See platform-administrator-evidence and its cross-owner tests.

Principal group validation must read the complete requested union with an explicit
bounded page size and fresh storage. The generated default page cannot establish
missing/inactive membership. Preserve rejection for genuinely missing or inactive
groups, original credentials and normal stamp hooks; cover unions above ten groups
in employeeReferenceGroupImport tests.

Native Employee session issuance and refresh must enforce persisted Enterprise
bindings before returning credentials. Conflicting bindings refuse; unbound
native principals are limited to the configured default Enterprise. Shared tenant
placement is not cross-Enterprise authority. Keep registered and linked contexts
with their existing registration/membership gates; never infer membership from
scope or enable qualification flags to repair a login. See identity-access-lifecycle
and enterpriseRegistrationSessionGate tests.

Documentation technical summaries must reference their selected sourcePath.
Keep unreleased records consolidated in docs-v001/init-v001 with separate
selection sections, unique record imports and current publication/manifest hashes.

Participant discovery must retain every original body/transport alias through
the controller, pin selectors and policy across reads, and redact dependency
failures to the existing authentication error. Employee inbox self-identity must
revalidate the original actor after private reads and redact their failures too.
Keep these regressions in the directory and coupon-recipient owner tests.

Notification source-response size defaults live in each Profile notification
property's `maxResponseBytes`. Validate a positive safe integer and pass the
effective value to transport. Missing policy fails closed; customer layers
provide only intentional overrides. Preserve source admission, one attempt and
redirect refusal. Cover inherited, overridden and invalid bounds in owner tests.

Whole-gift recipients use the exact Digital event/side callback, independent gift
notification consent and current bundle permission/scope. Reuse the shared
selector; never convert an Employee to a Customer or couple messages to gift
decisions. Read `llm/contracts/gift-notification-recipients.md`. Canonical public
guidance is selected through docs-v001; preserve stable identities, latest
content and unapproved Staged publication state.

Coupon expiry recipients follow [their source-bound contract](llm/contracts/coupon-notification-recipients.md).
Match the exact signed Operational Digital owner instance before reading the
source-backed offer choice. Recheck Digital source, explicit Enterprise Employee roster, persisted Digital
read permission AND current allow/DENY scopes through the shared selector, and
each recipient preference. No purchaser/admin/Customer-account or
contact fallback. Preserve the separate original-bearer Employee inbox identity.

Auction recipients follow [their private source contract](llm/contracts/auction-notification-recipients.md).
Reuse Bidding's persisted-event callback and the shared Profile selector, never
caller-provided owner/contact facts. Preserve the exact source digest, typed
participant versus Store issuer distinction, runtime admission and request pins.
Current Bidding permission and scope both apply to selected Employees. Defaults
stay off and unqualified; schema fields do not opt in or grant access. Run the
actual Bidding/Profile composition in `test/profileNotificationRecipients.test.js`.

Transfer recipient resolution must independently prove the committed Wallet
source, preserve genuine runtime-token admission and return only canonical inbox
references through the [shared selector](llm/contracts/notification-recipient-projections.md).
Require Enterprise and Employee opt-in, explicit employeeCode roster, current
canonical identity, persisted permission and allow/DENY scope evidence. Customer
owners retain their own inbox; no actor, Customer mapping or contact fallback.
Keep source proof and address-reference hashing in each domain wrapper. Reuse this proof
for Communication pre-dispatch eligibility; never install another outbox.
See `llm/contracts/transfer-notification-recipients.md` and the cross-owner unit
contract `nodics.loyalty/modules/loyaltyWallet/test/loyaltyTransferNotifications.test.js`.

Native platform-administrator evidence uses the original human PASSWORD access
context, fresh Employee/security-stamp and persisted reserved-group/permission
checks. Never substitute broad administrator helpers, scopes or service credentials.
Preserve read-only nonce projection, bounded ancestry, tenant isolation and final
actor revalidation. See `llm/contracts/platform-administrator-evidence.md` and run
`test/profilePlatformAdministratorEvidence.test.js` with participant-directory tests.
Snapshot actual header maps, never Express's callable `httpRequest.header`.
Cover the installed Express request prototype and preserve rejection of conflicting,
mutated or replaced header maps without changing native proof requirements.

Existing-participant lookup is owned by `DefaultProfileParticipantDirectoryService`.
Search and exact resolution retain fresh original Customer/Employee authority,
bounded name-prefix/exact-code selectors and same-tenant targets. Return only typed
owner references and display names, never login/contact/credential fields or balances.
Enterprise storage is read in its authority partition but filtered to the caller's
tenant. Search is not authority to gift, transfer or transact; consuming owners
revalidate identity and their own eligibility. Definitions/defaults remain in
Profile's `config/properties.js`; consumers must not copy these settings.
See [existing participant directory](llm/contracts/participant-directory.md).

Business access presentation comes from fresh `enterpriseRole` metadata, with
explicit owner-defined `userGroup` permission mappings. See the business access
section of `llm/contracts/identity-access-lifecycle.md`. A business selector is
not a multi-area assignment command; never translate No access into whole-person
or whole-membership revocation when unrelated business grants exist.

Permission vocabulary and assignable enterprise responsibilities are persisted
`permission` and `enterpriseRole` records in Profile's configured authority
tenant. `userGroup` remains the only role-to-permission mapping authority.
Do not restore permission catalogues, role maps or migration group targets in
configuration. All consumer lookups are fresh, asynchronous and fail closed.
See [persisted identity definitions](llm/contracts/identity-access-lifecycle.md#persisted-identity-definitions).
Use the existing generated administrative schemas in Axis. Registry mutations
require a fresh human Platform administrator; an enterprise-local admin, a
claimed system flag or header groups are insufficient. nImport reference seeds
require its private identity-authority execution context and generated
`insertOnly` saves; replay preserves installed narrowing and deactivation.
Role changes invalidate affected sessions through the existing stamp owner,
but never rewrite employee assignments or runtime deployment grants.

`GET /customer/identity` is a private, uncached self-read using the original
Customer access token. Resolve live authority through `verifyAuthenticatedActor`
and the exact fresh target Customer through `findByLoginId`; linked identity
anchors are not target customer codes. Reject selectors and placement aliases,
return only code/login and bound placement, and never grant generic schema access.
See [the identity contract](llm/contracts/identity-access-lifecycle.md#current-customer-identity).

The separate `/internal/enterprise/resolve` capability derives admission
from an effective Profile scope assignment. Profile retains
`profileRuntimeEnterpriseResolution.enabled` as a deployment shutoff.
Require the original group-free runtime
proof, `profile` scope, `profile.enterprise.search` and one effective
`RUNTIME_ENTERPRISE_RESOLUTION` Profile scope assignment for the exact caller
and business enterprise. A credential's tenant validates its caller context.
Read the target's dedicated or default tenant from the Enterprise record and
prove it is active. Return only the enterprise and tenant binding. Authorize
assignment inserts and lifecycle updates through the existing Platform
administrator boundary. Keep revoked records for replay safety. Keep
`getRuntimeEnterprise` and private customer-evidence admission independent.
Preserve `test/profileRuntimeEnterpriseResolutionContract.test.js`.

Commerce setup responsibilities follow [the explicit setup role contract](llm/contracts/commerce-setup-roles.md).
Use canonical Product, Promotion and Publication `accessGroups` contributions,
not duplicate Profile-owned domain packs. Installing definitions never assigns
staff, adds Administrator ancestry or enables qualifications. Existing Employee
changes use authorized generated updates and stamp hooks; linked identities
retain membership authority. Publication's companion permits Process start only,
not speculative definition reads. Preserve installed receipts as history; no
compatibility source alias or checksum-drift replay is required or permitted.

Enterprise Commerce refund-reviewer setup follows
[the scoped reviewer contract](llm/contracts/commerce-refund-reviewer.md).
Order owns the explicit `accessGroups` contribution. Preserve receipts and
default-off onboarding; invite through Profile after actual qualification,
never through acceptance-owned identities. Profile owns assignment mechanics,
not another copy of Order's definitions.

Read-only runtime-grant acceptance validates each deployment's persisted
assignment against its own identity coordinates, never a configured permission
union. Neither acceptance nor startup repairs grants or restores removed groups.

Reference employee imports use `DefaultEmployeeService.ensureReferenceAll` when
the source intends create-or-preserve rather than an account mutation. Keep
existing credentials and groups untouched, reject key conflicts/inactive or
linked identities, retain caller authorization on fresh reads and insert-only
generated saves, and return code-only acknowledgements. This is not employee
onboarding, membership activation or password-reset authority.

Runtime service credential scope adoption uses the separate private
`DefaultEmployeeService.adoptRuntimeServiceScopesAll` owner. Admit it only from
an exact authority-partition Init release, require explicit expected-before and
desired-after permission lists, and preserve the API-key digest, groups and all
other credential fields. Drift rejects; projects contribute reviewed selection
data rather than copying this mutation service or broadening framework defaults.

Explicit application reference-role instructions use
`DefaultEmployeeService.addReferenceGroupsAll`, never partial employee saveAll.
Keep exact five-field instructions, current persisted non-administrative roles,
complete active group/Enterprise and native identity preflight, retained enterprise
association, additive ordered groups, exact current-group/password/stamp CAS,
normal generated access/governance/stamp hooks and strict acknowledgement/readback.
No public role-add route, system-authority substitution, credential replay,
qualification or scope grants. Already adopted groups are no-ops. See
[release-backed adoption](llm/contracts/commerce-setup-roles.md#release-backed-reference-adoption).

Bounded runtime references use the existing `POST /references/read` owner, not
generic Enterprise CRUD or caller-supplied system groups. Enterprise projection
is exactly `code`, `name`, `active`; preserve `active` so consumers can check a
current active identity. Retain runtime scope/module/type permission, signed
tenant isolation, `active: true` query and private owner-controlled persistence.
See [bounded runtime references](llm/contracts/README.md#bounded-runtime-references).
Exact customer code/login evidence is the separate private
`/internal/customer-evidence` capability, disabled by default. Require a live
`RUNTIME_CUSTOMER_EVIDENCE` scope assignment for the exact runtime and business
enterprise, `profile.customer.reference.read`, and independent private capture.
Use the shared Profile approval owner and recheck the same approval after
fresh same-tenant placement/customer/placement reads. Return only
code/loginId/active; no credentials, contact, eligibility or membership authority.
Canonical Customer rows omit tenant. Project envelope tenant only from the
admitted, verified original generated-read partition; reject explicit conflicting
row tenant and any generated-request partition drift across await. Keep original
caller/policy/private-capture and fresh placement rechecks; never add a stored
tenant field, mutate rows or rewrite caller auth/groups to repair evidence.
See `test/profileCustomerEvidence.test.js` and the exact-read contract.

Enterprise parent references are code-owned: `superEnterprise` persists a string
matching `refSchema.superEnterprise.propertyName: code`. Keep schema validation,
hierarchy reads and imports aligned; do not substitute database ObjectIds or infer
parent access. See `llm/contracts/enterprise-delegation.md` for adoption limits.

Preserve [forward bootstrap Copilot administration](llm/contracts/bootstrap-copilot-administration.md):
immutable Init history, exact assessment source pin, existing administrator scope
and independent domain/tenant authorization. Never grant Copilot administration
to ordinary employee groups or infer authority from a role name in a request.

Original-intent recovery follows
[enterprise setup continuation](llm/contracts/enterprise-setup-continuation.md).
Use existing acceptance runners, not a new public readiness API. Keep installed
evidence and inspection/private/resume adoption separate and explicit.
Uncertain Create must recover retained intent, never replace its key or replay
an ambiguous stage.

Bootstrap compatibility review follows [identity assessment](llm/contracts/identity-assessment.md).
Use exact approved installed Init provenance and fresh authenticated operator
review through the existing assessment/audit owners. Preserve all findings and
reviewRequired; never infer qualification, exempt logins, replace credential/index
proof or create a parallel review store. The default audit logger is not proof of
durable installed retention. Both assessment and review adoption default off.

Reusable journey launch inputs and independent qualification bindings belong to
Profile with false defaults. Runtime exposure references its effective selected
policy. See [launch selection and qualification](llm/contracts/identity-access-lifecycle.md#launch-selection-and-qualification).

Tenant provisioning follows [the protected namespace contract](llm/contracts/enterprise-tenant-provisioning.md).
Profile owns the policy under `profile.tenantProvisioning`, including the
neutral launch binding and its false fallback. Peers and early route gates
reference only the exact enablement leaf.
Profile projects the typed feature selection into the Team, tenant
provisioning and Employee Recovery route defaults through nConfig. A later
deployment can independently close exposure. Keep qualification separate.
Keep provenance/pins private on existing Tenant.properties, immutable approved
deployment snapshots, exact runtime proof/grants and before-provider CAS/readback.
Generic Tenant CRUD/search must not forge or erase lifecycle authority. Exposure
defaults to false. Invoke Profile locally on its owner and require verified HTTPS
from peers for provisioning and its credentials. Preserve exact grants and
namespace pins when moving or starting a runtime. Technical owner succession requires
the protected signed human review/adopt path, a fresh nDatabase peer projection, both
current deployment grants and an append-only successor receipt. Keep original pins and
creation ceilings immutable. Run `test/tenantNamespaceSuccessorContract.test.js`.
Private Communication commands and Digital coupon evidence callbacks also
require verified HTTPS and retain independent receiver admission.
[Private notification transport](llm/contracts/private-notification-transport.md)
Explicit deployment remote-only upgrades use the server-owned
`profile.tenantProvisioning.runtimeRemoteModuleExtensions` allowlist, canonical
isolated deployment projection and fresh authenticated grants. Never infer that
adoption from new package modules or change original namespace snapshots.
Profile defaults `profile.tenantProvisioning.runtimeDeploymentBootstrapEnabled`
to true. It projects the Enterprise code after an approved bind when the Tenant
has no explicit auth configuration. A false deployment override disables the
projection. Require exact persisted approvals for managed provisioning and
derived dedicated-tenant issuance at either value. Keep credential, grant and
lockout changes in their governed workflows. Preserve retained grant codes and
historical reason markers, and test both approved and denied paths.

Parent-company administration follows the [enterprise delegation contract](llm/contracts/enterprise-delegation.md).
Reuse the existing hierarchy; target-consented ancestor administration has partial,
default-disabled source, not qualified installed enforcement. Parent consent defaults false and is initialized
only at enterprise creation; later config changes never rewrite existing rights.
Immediate-parent grants require consent; higher ancestors are explicitly selected.
Separate access management from operating access, bound onward grants by approved
roles/actions/recipients, and protect the last active enterprise super administrator.
Reparenting/revocation invalidate dependent grants without automatic revival or
removing independent authority. Platform super administration remains separate.
Never turn an ancestor relationship into an access grant.
Use Enterprise's bounded fresh hierarchy owner, not recursive cached expansion,
for relationship evidence. Parent/tenant refs are code-owned; subEnterprises is
not a second authority. Creation checks the proposed parent before writes. This
does not itself establish graph mutation atomicity, consent or delegated administration.
The consent owner stores private rights and held hierarchy commands on existing
Enterprise records. Use its fixed controller/facade transport and qualified,
versioned workspace; generated reads redact provenance. Never grant authority from
a browser-selected target, assignment or relationship. Complete and qualify explicit
administration scope/ceilings, immutable grant provenance, provisioning admission,
membership and descendant/access/refresh invalidation before activation.
Keep this capability framework-owned and independent of Circa or any customer.

Canonical membership work follows the [membership contract](llm/contracts/enterprise-membership.md).
Keep original credentials/lockout state at the immutable anchor, permissions at
the selected enterprise, independent session stamps and private mutation guards.
Qualification remains off until migration, invalidation, recovery and consumer
integration gates have evidence; source availability does not authorize activation.

Persisted scope changes follow private old/new target capture and bounded pre/post
propagation. Linked Employee scope changes invalidate target memberships without
moving credential authority. Configuration-wide policy changes are not covered
by scope-record hooks. Operator recovery may finalize evidenced committed member
changes only, with fresh PASSWORD platform authority and independently false
`operatorRecoveryQualified`. Never replay an ambiguous write, steal a lease, clear
a pending handover, or infer historical reviewed input from current state.
Original-administrator Team retries must use the same exact committed evidence
and post-stamp authority/assignment revalidation as platform recovery. A matching
operation marker alone never proves completion; retain the fence on drift.

Linked Customer participation uses private terms evidence and a separate typed
participation revision; never copy staff groups or credentials. Keep
`profileCustomerParticipation` qualification false until configured terms,
authoritative eligibility and installed customer sessions are accepted. An absent
eligibility provider rejects. Generated CRUD cannot manufacture consent.

Ordinary Customer signup is independent of Employee membership/participation.
Use the existing `profileCustomerEligibility.enabled` Boolean: false preserves
ordinary signup/import without a decision receipt; true retains qualified owner,
policy and audit enforcement. Missing/malformed selection rejects. Always read
fresh exact active Enterprise/Tenant placement, including before persistence.
Do not turn qualification flags on to make reference Commerce tests pass or
make optional eligibility mandatory through an unconditional registration call.
See `llm/contracts/customer-registration-form.md` and its owner/placement tests.

Unused invitation withdrawal uses the serialized team owner, private committed
evidence and a separately false `invitationWithdrawalQualified` flag. Reject
started registration, claimed identity, accepted membership and default-admin
withdrawal. Do not reactivate withdrawn invitations through generic CRUD.
Its default-off `profileTeam` transport/task is independent of optional
membership switching. Native administrator proof reuses the canonical actor and
permission owner; linked contexts keep membership qualification. Native tasks
offer only unused-invitation withdrawal, never unqualified membership lifecycle
actions. See the current-enterprise Team workspace contract and its owner tests.

Configuration-wide authorization invalidation requires nAuth's qualified policy
epoch shared across issuing/validating runtimes. Persisted hooks do not detect
configuration changes. Never disable or roll back the epoch to reuse old proofs.

Personal membership tasks and browser context switching follow the same contract.
Keep `browserContextSwitchQualified` false until installed proof/cache/CSRF and
consumer acceptance. Switching requires matching human PASSWORD access/HttpOnly
refresh contexts, exact accepted assignment revision and immutable canonical
identity. Reuse Profile's cookie/issuer/stamp owners; do not upgrade Customer or
external proof, copy credentials, union enterprise permissions or auto-retry an
uncertain switch. Personal-task navigation must not inherit administrator-only
permissions; management routes/items retain their own checks.

Interrupted structural RECOVERING audits may resume only through the explicitly
reviewed owner command under the same stored operation fence, exact audited
pre/post facts and monotonic checkpoint CAS. Never replace the fence, clear a
lock, lower a progress count or infer canonical linking from structural recovery.

Identity inventory belongs to the existing migration service. Follow the
[read-only assessment contract](llm/contracts/identity-assessment.md): default off,
human platform-owner admission, counted bounded reads, redacted evidence and no
automatic linking. Two matching observed passes do not authorize migration apply.

Historical canonical linking is a separate staged owner within the existing migration
audit. Require fresh proof of both original human credentials; reject API-key target
artifacts and dependent histories that cannot be safely reassociated. Retire the
original local Password inactive before removing its reference; never copy credentials,
activate the target or grant membership/Customer consent as a linking side effect.
Private mutation/read guards, exact checkpoint acknowledgement and installed Team
retirement fences are mandatory. No public linking transport is implied by a service
export; logging, raw body, provider-query and APM privacy must be independently qualified.
Read [Reviewed Historical Linking Source](llm/contracts/enterprise-membership.md#reviewed-historical-linking-source)
before changing these boundaries.

Interrupted structural audits use separately qualified read-only inspection.
Never treat positional BEFORE/AFTER/DRIFT observations as replay or liveness proof.
RECOVERING retains its operation fence and admits only explicit reviewed same-fence
resumption. ROLLING_BACK stays locked for inspection. Neither operation allows
lease stealing or automatic clearing of ambiguous state.

Employee message defaults belong in `src/templates/email`, not properties or a
customer implementation. Follow Communication's template-resource contract for
safe file overrides; proof and identity authority remain unchanged. Resource-only
selection in a sending runtime must not activate Profile services.

This file gives AI coding agents mandatory guidance for this Nodics module or package boundary.

## Inheritance

- Follow the repository AGENTS contract: `../../../AGENTS.md`. The nodics.platform guidance is in `../../AGENTS.md`.
- Follow global AI/development guidance from `../../../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`.
- If a deeper child module has its own `AGENTS.md`, follow that file for changes inside the child module.

## Module Work Rules

- Treat this directory as a layered Nodics module boundary when it contains `package.json`.
- Keep capabilities stable and make implementations replaceable through the module hierarchy.
- Do not hardcode project, environment, server, node, tenant, or customer behavior into reusable framework code.
- Put configurable behavior in layered configuration, schemas, routers, services, pipelines, data, and runtime governance.
- Update the concise `README.md`, canonical documentation content, `llm/contracts`, `llm/examples`, generated context, and tests whenever behavior or extension contracts change.
- Use `llm/contracts` for exact module-local AI/developer rules, `llm/examples` for approved patterns, and `llm/generated` for source-derived facts. Do not add a module-local llm README file; this `AGENTS.md` is the AI navigation and behavior entrypoint for the module.
- Generated files must be recreated from source definitions; do not hand-maintain generated artifacts as source of truth.
- Extend reusable Profile access/ownership defaults through layered
  `schemaPolicies.profile`; do not copy full schemas or add local access-policy
  factory functions.
- Internal authentication token routes are service capabilities, not generic
  user routes. Preserve explicit route permissions and tenant/cross-tenant
  governance when changing profile authentication routers or controllers.
- Employee and customer username/password authentication routes are
  pre-authentication routes: they must resolve enterprise/tenant context before
  credential validation without requiring an existing bearer token or API key.
  Do not weaken module-to-module internal token routes when changing them.
- Profile owns separate default-closed employee and customer browser surfaces.
  Use the existing exact nRouter receiver selection through the server package's
  `runtimeConfigurationContributions`. Mere Profile, Axis or eWaste activation
  and CORS do not select either surface. Browser handlers and direct Profile
  callers use the same category. Existing explicit category overrides and
  legacy session switches retain their precedence. Public signup policy, private
  handoff permissions, CSRF and enterprise placement remain independent.
- Profile's private recipient and employee decision routes require the separate
  exact `profileInternal` receiver selection. Preserve signed caller scope and
  per-route admission even on a selected receiver.
- Browser session restoration is Profile-owned. Keep refresh credentials in a
  scoped HttpOnly cookie, return access tokens only to client memory, require
  exact credentialed-CORS origins plus double-submit CSRF for restore/logout,
  rotate refresh state on every restore, and clear/revoke it on logout. Never
  introduce browser storage, a BackOffice-owned token authority, wildcard
  credentialed CORS, or non-Secure cookies outside loopback local development.
- Enterprise management APIs must remain Profile-owned, human-access-token
  protected, action-permissioned, bounded, and explicitly projected. Reuse the
  generated enterprise service; do not expose generic schema CRUD to an AI
  tool, add a parallel search/index path, or return recursive identity data.
- Enterprise setup resolves effective writable metadata through
  `DefaultSchemaUtilityService`, independently of a Workbench service. Keep
  provisioning, principal-bound retries and response projection in Profile;
  missing or excluded metadata must fail before persistence. The existing
  `createFromModel` adapter is not a generic insertion alternative.
- Enterprise/user-management Axis workspaces must be backend component driven.
  Publish labels, tabs, form fields, listings, role choices, and endpoints from
  Profile configuration/BackOffice capability metadata; Axis may add generic
  renderers and transport plumbing, but must not hardcode the business journey.

Application/domain modules own channel-entry policy and journey continuation.
Profile owns generic proof, links and session issuance. Preserve the one-use
browser handoff and cookie boundary; never let a domain route issue or relay
refresh credentials. Generic account-form normalization and identity construction
belong in the existing Profile registration service/pipeline.

External launch proof freshness is checked at session issuance. Continuing a channel journey uses the Profile-issued opaque externalIdentityLinkCode claim plus live link/account validation; never extend proof age globally or trust body-supplied bindings.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Profile Init seeds Employee, Customer, Enterprise and Tenant through fixed-schema
`ensureBootstrapAll` wrappers. Project data may also use Address and Contact wrappers. Keep the shared admission in
the existing bootstrap owner: private nImport context, fresh exact identity reads,
no writes for retained active/inactive records, and generated insert-only creation
for missing records. Never reclassify principals, reset credentials, change
Enterprise tenant bindings or upsert a concurrent winner. Do not edit installed
release bytes or treat this operation as a public repair command.

The default Enterprise Init seed must not re-enter tenant preparation before
runtime grants exist. Defer its post-save activation event only through the
actual nImport startup execution context, never caller flags. Ordinary saves
still await owner preparation/publication; publication acknowledgement does not
prove remote runtime readiness. See `llm/contracts/enterprise-tenant-provisioning.md`.

Generated Profile reads return the canonical `{code, result}` envelope, with a
success code and result array; they do not set a Boolean `success: true`. Runtime
authorization/removal must validate that envelope and reject explicit failures.
A runtime-scope mutation completes only after the existing Employee update
acknowledges exactly one matched principal and its stamp hooks finish. Zero or
multiple matches cannot count as successful credential invalidation.

The existing `GET /enterprise/get` also serves scoped runtime bootstrap. Its
service path requires `profile` module scope, `profile.enterprise.search`, and
an exact match between authenticated enterprise/tenant and requested context.
It returns one active enterprise with only code, active state and its tenant
code/state/properties. The trusted Profile lookup stays inside Profile after
authorization; runtime tokens gain no group-based generic CRUD access. Local
startup may prepare its authority-owned tenant inventory; a remote runtime may
only discover the enterprise authorized by its retained proof and deployment
grant. Tenant properties are protected runtime configuration, not public data.

Route-category defaults belong to this capability; deployments supply only intentional overrides.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

`profileInitialization.requiredEmployeeLogins` owns initializer identity checks,
with admin/apiAdmin defaults matching Profile Init data. Runtime API-key login
metadata does not select the initializer employee. Custom identities require
matching governed Init data; partial checks never reset existing credentials.
Human bootstrap employees and the credential-bearing guest are authority-tenant
Init records, not automatic tenant administrators. Keep `profile:init-v001` pinned
to the approved permission vocabulary and only the `profile:accessGroups` and
`config:accessGroups` bootstrap groups. Select optional groups and enterprise
roles through explicit capability setup. The Init source separates service employees and uses existing layered
header `options.tenants` intersection for humans/guest. Preserve per-tenant
groups/services, configured authority selectors, retained release evidence and
the unchanged nonauthority review refusal. Never repair old clones by changing
qualification flags or silently replaying an edited same-version release.
Bootstrap assessment may inspect `saveAll` and `ensureBootstrapAll` principal
headers without executing either operation. Its selected release still requires
an exact current installation version/checksum; an older receipt does not qualify
the successor source.

Profile refresh sessions use the Profile-owned `auth` cache channel. Its module
configuration references nAuth's strict channel defaults through nConfig; do not
copy those defaults into a customer environment or redirect identity ownership.
The deployment must still enable the distributed provider. Later Profile channel
overrides use normal layering, preserving atomic consume and no local fallback.
Profile's `rateLimit` channel also requires Redis without local fallback for
registration/recovery admission. It does not inherit authentication-token events.
Keep this owner binding in Profile, not in individual customer projects, and test
effective channel resolution rather than only mocking the rate-limit service.

Browser sessions resolve credentialed origins through nRouter's existing
`resolveCorsOrigins` service. Endpoint-derived origins and explicit origin lists
share one policy; explicit denials and endpoint disables take precedence.
Profile continues to enforce cookie security, CSRF and refresh rotation.

An already-absent browser logout may acknowledge only after origin/policy
validation when both cookie names are absent and no nonempty CSRF header exists.
Return no cookie writes in this branch; do not erase a concurrent new session.
Partial/malformed cookies, stale proof and revocation errors stay fail-closed.
See `profileBrowserLogoutRecovery.test.js` and identity-access-lifecycle.
A consumed/missing refresh proof must likewise return no cookie writes: a delayed
losing restore may follow a newer rotation. Preserve the unauthenticated result,
no-store headers, Origin/CSRF validation and explicit logout cleanup; never turn
a cache miss into a replacement credential. Cover both principal namespaces.

During a governed Local reset, the provider's private authority may reach scope
cleanup after Employee deletion. Profile must prove principal absence through an
authoritative read and await nAuth shared-stamp revocation. It must reject failed
reads or revocation, and a request field cannot forge reset authority. Existing
principals and ordinary scope mutations still require exactly one acknowledged
Employee update. This rule is independent of reset inventory ordering.

For a deployment serving both an approved HTTPS origin and local HTTP development,
keep browser-session `secure: true` and opt into `allowInsecureLoopback: true` in
the appropriate customer or employee session configuration. Only exact HTTP
localhost, IPv4 loopback and IPv6 loopback requests receive non-Secure cookies;
HTTPS retains Secure. This is resolved per request without changing shared
configuration. Exact credentialed CORS, CSRF, proof freshness and refresh rotation
remain required. Non-loopback HTTP and SameSite=None with non-Secure cookies fail.

Qualified lifecycle changes preserve immutable attempt history, fresh
resubmission proof, frozen deadlines and revision/hash CAS against review decisions.
Generic CRUD must not forge/reactivate/delete application evidence. Closed stale
Process callbacks grant no access; proactive task retirement remains separate.
Read `llm/contracts/account-access-journeys.md` before modifying these commands.
Application intake reuses the existing email continuation and access-assignment
owner. SELF_APPLICATION drafts and pending review records never authorise
registration or login and must not be rewritten as administrator invitations.
Keep proof consumption bound to the immutable application, expose review lists
only through human/permission/enterprise checks, and retain pending history when
intake is disabled. Process owns workflow tasks and decisions; a Profile pending
list is not evidence of a started or approved Process instance. Read the
[application contract](llm/contracts/README.md#proof-bound-employee-application-intake)
and run its owner tests before changing policy or consumer integration.

Application review recovery retains the saved Process definition/version and
instance identity. Operator retries use explicit human permission, enterprise
scope and managed revision; they never submit a decision. Store notification
request evidence separately from the decision, freeze non-secret message inputs
and delegate delivery/reconciliation to Communication. Reuse the existing private
application record, not another queue or approval store. Read the application
review-recovery section in `llm/contracts/README.md` before modifying these paths.

Wallet auction funding selection consumes native proof for the existing
system.schema.manage vocabulary. The proof allowlist change grants no authority;
persisted native identity, active vocabulary, current stamp and reserved grants
remain mandatory. Wallet owns the exact target, CAS and selection mutation.

Service API-key scope maintenance uses the named credential/scopes command in
DefaultIdentityGovernanceMigrationService and the existing native administrator
proof and identity.credential.rotate permission. Preserve exact expected scope
and authVersion predicates, bounded registered vocabulary, private audit, generated
stamp hooks and unchanged key/password/groups. Never expose protected generic
Employee writes or repurpose release-only adoption. Bounds/defaults remain in
Profile config; see the governed service credential scope section of
llm/contracts/identity-access-lifecycle.md and its native-proof composition tests.


Coupon recipient resolution permission belongs in the existing Profile permission catalogue. Selections/preferences remain governed existing identity records; default recipient delivery stays disabled and no role or group gains the service permission implicitly.

Coupon recipient diagnostics are private fixed HTTP 403 stages. Check exact private
entry and runtime/module identity before POLICY; check permission before INPUT.
Invalid identity, private entry or permission remains generic. Keep SOURCE_RPC, SOURCE_PROOF,
SELECTION and BOUND local to the executing owner; never forward dependency error
codes, messages, metadata or causes. Pre-admission and self-inbox refusals remain
generic. See `llm/contracts/coupon-notification-recipients.md`.

Native Employee recipient selection uses the existing canonical anchor/lock proof
and exact bounded assignment lookup without enabling optional cross-enterprise
membership. Linked projections and existing assignments retain their qualification
and acceptance checks. Never interpret failed/ambiguous lookup as no assignment,
or substitute scopes for persisted permission grants.

Local evidence/credit admission requires `DefaultModuleService.isLocalModuleActive("profile")`
and explicit `runtimeRole.publication: OPERATIONAL`. Physical role codes and role
membership do not establish ownership. A loaded remote-only module must refuse.
Retain independent permissions, tenant/Enterprise scope, signed deployment pins,
private capture and policy revalidation. Recheck ownership around owner reads;
cohosting grants no authority and changes no database ownership.

Profile issues short-lived internal service tokens only after native apiAdmin API-key
proof in the requested tenant and enterprise. nConfig derives exact placement
and active/remote module scope from installed topology. Keep named permissions,
empty JWT groups, security stamps, namespace pins and domain caller checks.
The signed assignmentCode is a stable placement identifier for existing caller
pins. Issuance and renewal require one effective direct Profile assignment.
Only first-use Profile Init seeds startup access and standard owner operations
for a new service Employee. Active callers must identify the exact receiver
and service route. Check owner Init permissions and the credential ceiling.
Never widen a retained assignment or require a second Sample for standard calls.
Recompute current duties on every issuance and renewal, including when all
integrations disappear. An unmatched old grant proves no independent duty.
Only a reviewed Axis change records an independent permission within the
assignment. Exclude this provenance from token claims and imported defaults.
Use the signed Axis operator path for subsequent changes. Profile
Init includes admin, apiAdmin and the existing authority-tenant guest Customer.

Shared-tenant Employee reads must retain signed Enterprise isolation. Keep
original-selector intersection, bounded registered-assignment lookup, consistent
native bindings and provider preparation proof together in the existing Employee
read interceptor and protected-schema callback. Do not enable optional mutation
guards or move this mechanism into Kickoff. Preserve native Platform/mechanical
admission and test own/foreign reads with `employeeEnterpriseReadScope.test.js`.

Fresh management tasks must mirror the command's original Platform-context
creation boundary: scoped enterprise administrators keep registry/invitation
tasks without the unsupported creation form. Keep shared guidance in Profile
properties. Invitation commands reject invalid or elapsed expiry before storage;
normal expiry and historical assignments remain intact. Cover Platform overrides,
scoped humans and zero-write invalid dates in enterpriseManagementWorkspaceContract.
Setup inspection/resumption controls additionally require native PASSWORD human
Platform authority in the fresh workspace projection. Do not show them to scoped
administrators or external-proof contexts; command-time native/stamp checks remain
independent and mandatory.

Ordinary native identity editing follows [the identity lifecycle contract](llm/contracts/identity-access-lifecycle.md#ordinary-native-identity-editing). Keep domain-owned CAS, original actor/placement, bounded session retirement, private inspect-only receipts and governed invitation/administrator boundaries.


External application admission is Profile owner data tied to the exact Enterprise.
Use installed capability descriptors for provider and browser handoff defaults,
and derive tenant placement from Enterprise. Preserve one enrollment reader across
launch, browser handoff, session validation, delivery and masked readiness. Never
authorize from discovery alone or reintroduce application mappings or copied
launch bindings into a customer runtime's properties. See
[external customer identity](llm/contracts/external-customer-identity.md).

## Browser signup choices

Use the [registration contract](llm/contracts/customer-registration-form.md).
Keep application discovery, administrator decisions and actual registration
separate. Recheck site ownership for existing decisions without rewriting them.

## Onboarding decision identity

Follow the [owner contract](llm/contracts/README.md#onboarding-decision-identity). Bind the original customer subject and tenant throughout Enterprise placement and policy evaluation.

- [Shopper signup admission](llm/contracts/README.md#shopper-signup-admission). Bind the selected endpoints and request to the original review.

- [Customer self service and review](llm/contracts/README.md#customer-self-service-and-review). Keep the original private request through every account membership check.

- [Shopper destinations and onboarding review](llm/contracts/README.md#shopper-destinations-and-onboarding-review). Use Profile customer address codes and verify the current linked owner and active customer through the original signed private request.
