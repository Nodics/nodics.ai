# profile AI Contracts

Principal save/update validation reads every distinct requested active group with
an explicit page bound derived from the requested union and bypasses item cache.
The generated default page of ten must not turn existing groups into false
missing-group errors. This changes no assignment authority: genuinely missing or
inactive retained groups still refuse, and the original tenant, caller, credentials,
CAS and security-stamp hooks remain unchanged. The reference Employee regression
uses more than ten groups, rejects an inactive group beyond that page, and proves
exact replay without a second write.

## Employee access and receiver selection

1. Profile verifies the session, current security stamp, membership or explicit
   delegation and the selected Enterprise. Recheck the selection on a switch.
   Use the Enterprise record to resolve its tenant. Two Enterprises sharing
   the default partition still require separate business authorization.
2. nRouter enforces the exposed route and its required permission. The owner
   checks the actual resource, role, scope, consent and lifecycle at use.
   An Axis menu, imported role definition or successful login cannot grant access.
3. Locate the owner using active modules and the applicable publication context.
   Use the registered service locally. For a peer use the supported authenticated
   HTTPS route with the original actor context and exact delegation required
   by the operation. Fail closed on missing or conflicting scope or authority.
   Moving a module changes reachability. Revalidate receiver-specific grants
   before use on another receiver.
4. Scheduled and unattended operations use their own signed machine identity,
   assignment and purpose. A human grant cannot provision a machine grant.
   A list of active tenants supplies no authorization. Preserve revocation,
   request provenance and recovery evidence across both paths.

### Enterprise and group evidence

Take the current Enterprise only from the authenticated employee. Signed
`entCode` and `enterpriseCode` must agree when both are present. Keep the
invitation or customer decision target separate, including on receipt readback.
Cross-Enterprise work requires the existing Platform administrator boundary
or the specific delegation supported by the command. A selected target cannot
supply missing placement. A technical account cannot act as a human administrator.

Use current `userGroups` for active inheritance and the same membership set
for assignment lookup and evaluation. Reject conflicting retained group codes
before filtering. A suppressed group denial could otherwise leave an individual
allow in effect. Recheck the original tenant and identity after the owner read.
Keep expiry, explicit denial and security stamp invalidation effective.

For a direct administrator check use the original active entries. When Profile
loads group records for inviter or consent verification, pass those records
to the administrator check before expanding their parents. A derived permission
list is sufficient only for the matching permission decision.

### Direct appointments in a session

On sign-in, an Enterprise switch and renewal, use the active groups of the
employee or the current Enterprise assignment. Keep ordinary effective codes.
When expansion would turn an inherited administrator, Platform or service
group into a direct appointment, sign only the active root codes and their
active parent codes in the existing `userGroups` representation. An expanded
code list alone cannot prove such an appointment. Keep permission inheritance
and scope denials effective. Issue no extra role claim or persisted grant.

Use the fresh direct records at owner rechecks. Identity catalogue and namespace
administration share Profile's administrator check, including its exclusion of
current and retained service groups. A membership or stamp change invalidates
the previous decision. For registration, use the same active group projection
for administrative exclusion and the assignment lookup.

## Business Access Presentation

Ordinary business levels are persisted enterpriseRole definitions, not a new
registry: `businessArea`, `businessAreaLabel`, `ownerModule`, and `accessLevel`
(`view`, `edit`, `fullControl`) form explicit metadata. Existing `groupCodes`
retain the sole userGroup-to-permission mapping authority. Partial metadata,
duplicate area/level mappings, conflicting owners, administrator classifications,
and unsupported scopes fail closed. No permission is inferred from a verb, role
name, label, or route. Special approval, financial, simulation, and platform
responsibilities remain outside the ordinary selector.

Module-owned `businessAccessGroups` and `businessAccessRoles` Init sections supply
reviewed definitions. Profile reads installed records fresh. Platform-governed
changes and insert-only replay retain existing narrowing and deactivation. New
source definitions alone do not install records or qualify runtime enforcement.
Full control contains only explicitly listed supported ordinary operations; it
never synthesizes delete, approval, ledger, tenant, or simulation bypass rights.

The invitation workspace publishes a typed `BUSINESS_ACCESS` field and submits
the selected canonical roleCode. Empty invitation selection is not a revocation
command. Existing employees use Profile's separate, fixed
`GET/POST /enterprise-team/business-access` transport. Inventory reads require a
complete successful owner response; failed acknowledgment, malformed success or
error markers reject even when plausible employee records accompany them.
GET supplies fresh choices,
employee area selections and an opaque review fingerprint; POST accepts only
`employeeCode`, `reviewFingerprint`, `operationId` and a bounded `changes` array
of `{businessArea, accessLevel}`. The authenticated enterprise is the scope;
callers cannot supply another tenant or enterprise in this command.

`noAccess` removes only the selected area's direct standard groups. Other areas
and advanced responsibilities remain unchanged. It is not an explicit deny of
permissions independently granted by other groups. Axis displays those retained
responsibilities rather than promising that all effective permissions vanished.
Native employees use exact generated Employee compare-and-set and existing
security-stamp hooks. Accepted linked memberships retain original invitation,
role and registration evidence; private `membership.businessAccess` records the
current group selection through the existing membership write/revision owner.
Session creation, inviter checks and group invalidation use these current groups.
Neither path changes credentials, enterprise placement, principal scope or
activation, and no second permission or identity store is introduced.

Linked changes use the existing serialized Team operation. Same-command recovery
requires the original actor and exact committed membership evidence; uncertain
writes are never replayed automatically or unlocked on a timer. Safe refusals
before the write finish the held operation explicitly. Native uncertain results
require a fresh review, not an automatic retry. Every change requires fresh human
PASSWORD authority, `profile.enterpriseAccess.assign`, a matching review and an
available nAuth audit owner. Membership qualification still applies to linked
identities; standard native employee administration does not enable membership
features implicitly.

## Persisted Identity Definitions

Profile owns the generated `permission` and `enterpriseRole` schemas. The
implementing domain owns each seed record in its explicit nImport identity
release. Both catalogues live in `CONFIG.get("defaultTenant")`; runtime module
activation does not select or hide these data dependencies. Existing `userGroup`
records remain the only group-to-permission mapping authority. Enterprise role
records select groups and assignment requirements, not a parallel permission set.

| Record | Meaning | Change owner |
| --- | --- | --- |
| `permission` | Recognised capability vocabulary and owning module | Profile generated administrative schema |
| `userGroup` | Persisted permissions and inherited groups | Existing group governance and stamp hooks |
| `enterpriseRole` | Assignable enterprise responsibility referencing groups | Profile catalogue governance |
| Employee and scope assignments | Actual independently granted access | Existing Profile assignment owners |

`DefaultIdentityCatalogueService.requirePermissions(codes)` validates vocabulary,
never authorises an action. `role(code)` and `roles()` return fresh persisted
definitions asynchronously. Group/API-key governance, invitation, registration,
applications, Team, membership, consent and setup continuation await these reads.
Failed, missing, inactive, duplicate or incomplete catalogue evidence rejects.
There is no configuration fallback. Route permission requirements remain backend
contracts, and runtime-deployment permissions remain independently governed grants.

Axis uses generated administrative schema operations. Direct catalogue reads and
writes require the authority tenant and a freshly verified human PASSWORD actor
in the configured Platform enterprise, with current persisted administrator
groups and a fresh native Platform Employee satisfying `assertPlatformPrincipal`.
Linked sessions, external identities, runtime contexts, enterprise projections,
conflicting signed enterprise aliases and caller `isSystem` flags do not admit
catalogue management, including shared group changes in the authority partition.
Private owner reads use request-object admission,
not a public bypass flag. Ordinary backend registration builds static metadata
without database access; the existing `/enterprise-access/workspace` returns
fresh role selections. Consumers must refresh that owner response for selections.

For fresh setup, read the exact prerequisites of `profile:init-v001` in
the [Profile manifest](../../data/manifest.json). Follow its default authority
partition and any separately selected capability releases. Commercial
Agreement remains an explicit capability choice. Use the selected graph
rather than maintaining a count or assuming every installed module participates.

The only bootstrap group packs are `profile:accessGroups` (base identity
groups) and `config:accessGroups` (runtime configuration groups). They follow
the requested tenant partition. A capability that needs business, participant
or specialist groups or enterprise roles selects its owner releases explicitly
during setup. Installing definitions makes them available to Profile. Assigning
a group or role to a principal requires a separate governed operation.
nImport resolves exact prerequisites and orders installation, including when a
source module is inactive on the destination. Upgrades select forward releases and retain existing Init receipts.
`ensureReferenceAll` on the three generated owners creates missing records using
`options.insertOnly: true`. Re-import preserves existing narrowing, deactivation
and credentials. Concurrent insertion failure never becomes an update or blind
retry. Supplied success/acknowledged flags must be Boolean true; a success code
cannot override a failed or malformed acknowledgement, even with valid readback.
nImport's private
`isIdentityAuthorityReleaseExecution(tenant, schemaName, operation)` context admits
only the currently awaited, immutable-header-bound operation; header groups alone
confer no authority. Permission and role seeds remain authority-partition-only.
User groups seed into each exact admitted tenant; their permissions still validate
against the authority catalogue. Public flags, copied services and another
tenant's active import cannot authorize those creates.

The generated save query builder adds the declared primary-code selector before
Profile preSave governance. Private reference-group creation therefore retains
a non-serializable snapshot of the exact service, tenant and group code for that
awaited save. Its guard admits either the original absent query or exactly the
derived `{code}` selector, with unchanged identity and `insertOnly: true`.
Extra fields, operators, dotted selectors, altered tenant/code, copied requests
and expired operations refuse. Generated atomic insertion still owns persistence
and a concurrent winner can never be overwritten.

Reference failures preserve the original error and carry a fixed
`{owner:"profile", operation:"REFERENCE_SEED", stage}` context. Stages identify
request validation, source admission, model validation, reference read,
preservation, create, acknowledgement or readback. They contain no record,
actor, tenant, provider, credentials or source-path values and confer no
authority. Failed diagnostic enrichment must not replace the original refusal.
For terminal `ERR_AUTH_00003` refusals, a registered
`ERR_PROFILE_REFERENCE_SEED_<STAGE>` wrapper retains the fixed stage through
nRouter's actual one-level public aggregate projection. The original refusal is
kept unchanged as its child for server-side diagnostics and conservative retry
classification. Other errors retain their original shape. Enrichment failure
returns the original error. Neither the wrapper nor its context asserts a
pre-write outcome, qualifies retry or permits replay of an uncertain seed.
Private nested diagnostics remain excluded by the existing router contract.

Permission `active` means available vocabulary for new governed definitions; it
is not a global runtime kill switch. Referenced permission retirement is held
while groups, role requirements, API-key scopes or runtime grants still refer to
the code. Revoke actual grants through their owners, which invalidate credentials
and sessions. Do not represent a catalogue edit as deployment-grant revocation.
Role edits invalidate old/new group holders through existing pre/post stamp
propagation across registered tenant partitions. They do not rewrite existing
employee groups, role assignments or runtime grants. Membership and registration
owners independently reject responsibility drift; changed assignments require
their governed operations. Failed post-write invalidation is not successful
completion and must be inspected before retrying.

Regression coverage: `test/identityCatalogueContract.test.js`, existing identity
governance and migration suites, enterprise invitation/registration/application,
Team/membership/consent/setup suites and Employee reference import suites. These
are isolated tests, not installed import or live Axis acceptance. Later modules
extend owner data and Profile services while retaining these authority boundaries.

### Human Platform Full Access

For a current original-token proof without issuing credentials or mutating access,
use [platform administrator evidence](platform-administrator-evidence.md). That
Profile endpoint rereads native identity, reserved group ancestry and permission
catalogue state; scopes and legacy administrator flags are insufficient.

`platformAdministratorUserGroup` is a dedicated persisted human authority. Its
explicit `*` permission is an active Profile-owned catalogue record; the shared
`adminGroup` and `ENTERPRISE_ADMIN` responsibility never receive `*`. The group
inherits only `adminGroup`, avoiding a dependency cycle with nConfig's groups.
The fresh bootstrap admin retains its existing direct groups and adds this one.
Group definitions can exist in tenant Init data; assignment is restricted to
native human Employees in the configured authority tenant and Platform enterprise.
Enterprise-associated, registered, linked, retired, Customer and service
identities cannot receive it. No group may inherit it and no enterprise role may
select it. API-key scopes and runtime deployment grants cannot contain `*`.

nRouter's `hasPlatformFullAccess(request)` requires both the explicit grant and
an authenticated native human PASSWORD access-token context in the configured
Platform enterprise and authority tenant. A group name, `isSystem`, header,
cached administrator flag, service token or bare wildcard alone does not confer
human Platform authority. Existing trusted internal system permissions remain a
separate contract. Profile checks the same context before issuing refresh state.
Full access satisfies route permissions, including `rules.definition.read`, and
domain operating-group gates without enumerating newly discovered permissions.
The existing nDatabase schema access owner consumes this predicate for generated
get/save/update/remove and schema operation metadata. These owners and nRouter
retain the request target tenant; the full-access shortcut cannot cross tenants.
Token types, runtime/module restrictions, explicit property policies, tenant and
enterprise placement, approvals, ledgers, owner validation and lifecycle rules
still apply. It is not a business-operation or cross-tenant bypass.

All shared group mutations and reserved Employee assignment use fresh catalogue operator
verification and the existing generated governance/security-stamp hooks. Removing
or narrowing the actual group grant invalidates affected sessions. Catalogue
retirement alone is not revocation. Later modules customize persisted definitions
through the existing owners; they cannot assign this authority to service or
enterprise actors or derive it from startup discovery.

### Existing Administrator Adoption

Existing-account adoption is explicit, never Init replay or startup repair.
Select the reviewed Profile `permissionCatalogue`, `accessGroups`,
`runtimeEvidencePermissions` and `init-v001` sections through the existing
nImport plan. Verify each selected version, checksum and prerequisite against
the [owner manifest](../../data/manifest.json). Keep the
`init-v001` folder and retained installed receipts. These insert-only definitions
preserve installed narrowing and inactivity. Installed Employees keep all their
credentials and groups until a separate adoption command is reviewed and applied.
If the reserved group or permission already exists narrowed/inactive, resolve it
through its authorized owner; adoption does not restore it.

After the owner starts a source-qualified Profile runtime, use its existing
authenticated API client with a fresh PASSWORD access token from the installed
Platform admin. Do not fabricate `authData`, use API-key/system authority, or
expose credentials or tokens in logs. The governed HTTP commands are:

```http
POST /nodics/profile/v0/identity/migration/platform-administrator/preview
Content-Type: application/json

{"target":{"code":"admin","loginId":"admin"}}
```

Review the returned exact code/login, placement, original groups, proposed group
union, stamp and `data.reviewFingerprint`. Only after that review, invoke with
the exact fingerprint returned by this preview (not the placeholder below):

```http
POST /nodics/profile/v0/identity/migration/platform-administrator/apply
Content-Type: application/json

{"target":{"code":"admin","loginId":"admin"},"confirmed":true,"reviewFingerprint":"<reviewed 64-character SHA-256>"}
```

Both commands require the existing `runtimeConfigAdminUserGroup` and respective
`identity.migration.preview` / `identity.migration.apply` permission. Neither
requires the new full-access group: the installed native Platform admin can
install the insert-only catalogue/group successors and then adopt. Body/query
tenant or actor overrides are rejected. Controllers require the existing private
sensitive-request admission and send `Cache-Control: no-store`; deployment
request-privacy qualification is mandatory. Reauthenticate after successful
adoption because the normal security-stamp hooks invalidate old sessions.

The owner re-verifies the actor and freshly reads the exact active native target,
Platform placement, reserved group and active `*` vocabulary. The fingerprint
binds that observed state; drift rejects. Its generated Employee update carries
the original caller and exact old groups, credential reference, stamp and native
identity/placement selectors. It adds only `platformAdministratorUserGroup`,
preserves every other membership and credential, and awaits ordinary stamp hooks
and strict readback. The private `ownsPlatformAdministratorAdoption(request)`
guard admits only that exact additive in-flight command through Team's generic
mutation protection; copied requests and public flags are insufficient.

The existing `DefaultAuthAuditService` records REQUESTED and SUCCESS with actor,
immutable target ID, exact target code/login, authority placement and reviewed
fingerprint. Audit rejection stops completion. Qualify its configured durable
publisher before installed operation; the default logger is not durable audit
evidence. An uncertain write, failed post-write stamp/audit or failed readback
requires inspection of committed state, stamps and audit before any new reviewed
operation. There is no blind retry or rollback. An already-adopted target is a
no-write result after a fresh review. The old session is stale after adoption;
authenticate again before validating Rules and other administrative operations.

Regression evidence is isolated: `test/platformAdministratorFullAccess.test.js`
and nRouter's `test/platformAdministratorAccess.test.js` cover real owner/stamp
hooks, exact audit, drift/CAS rejection, tenant/service/role/inheritance rejection,
refresh issuance and the actual Rules definitions route. nDatabase's
`test/platformAdministratorSchemaAccess.test.js` covers generated CRUD admission,
schema operation metadata and preserved ownership/field/publication restrictions.
Live release installation,
durable audit qualification and signed-in acceptance remain separate operator work.

### Operator Migration

Before the next restart of an existing installation, plan an explicitly authorized
maintenance migration using nImport, not startup reconciliation:

1. Retain installed receipts, credentials, current groups and role/grant decisions.
   Inventory the authority tenant and each existing tenant requiring Profile Init.
2. Select `profile:init-v001` in the existing Init release workflow and check the version returned by source preflight.
   Its exact prerequisites include the Profile-owned customer-reference and
   tenant-binding definitions plus the Pricing and Communication Verification
   permissions consumed by reviewed runtime assignments. These releases define
   vocabulary only and never create grants.
   Preflight through `DefaultDataReleaseService.preflight` (Axis Init validation)
   with `releaseCodes: ["profile:init-v001"]`. Inspect the exact owner prerequisites,
   versions, checksums, target tenants and PLATFORM destination before execution.
3. Execute the selected plan through the existing authorized Init installation
   operation, with operator execution enabled by the deployment policy. Install
   authority definitions first, then tenant-local groups and identity records.
   Keep normal import grants and source validation; do not use startup flags or
   force-current replay to bypass missing prerequisites.
4. Verify successful receipts and current owner reads. Existing narrowed or
   inactive records must remain unchanged. Missing or conflicting evidence means
   the migration is incomplete; inspect the failed attempt before restart.

Startup intentionally refuses a successor prerequisite migration over existing
Init history. A source update, offline regression or generated documentation is
not evidence that an installed deployment completed these steps. No migration is
performed by this implementation batch.

## Current Customer Identity

The standard customer session lifecycle runs through native registration,
authentication, refresh rotation and secured token logout. The logout route
must use the secured controller pipeline so Profile revokes the authenticated
access token as well as the supplied refresh token. Duplicate native
registration returns a conflict; failed existence reads never prove absence.

`GET /nodics/profile/v0/customer/identity` resolves the signed customer's own
business reference. It requires an access token and Customer group, sensitive
request handling and no cache. No query or body selectors are accepted. Profile
validates the live actor through the existing identity owner, then resolves the
single active target Customer with fresh nonrecursive `findByLoginId`. Native
accounts do not opt into membership policy; linked contexts retain their normal
qualification and revocation checks. A linked anchor is never substituted for
the target customer projection. Tenant/enterprise aliases must agree throughout.

The response contains only `contractVersion: 1`, signed `tenant`, signed
`enterpriseCode`, and `customer: {code, loginId}`. It exposes no credentials,
contacts, groups, membership evidence or generic query authority. Commerce
forwards the original customer Authorization and validates the complete envelope;
missing customer proof must never fall back to a service token. Owner and consumer
coverage lives in `test/customerCurrentIdentity.test.js` and Bidding's contracts.

## Hierarchical Enterprise Delegation

Follow the [framework-wide delegation contract](enterprise-delegation.md) before
changing parent-company administration. The existing enterprise hierarchy is not
new. Scoped all-descendant administration is an accepted design, not implemented
access: preserve explicit employee grants, administrator role/action ceilings,
source provenance, independent sessions, revocation and hierarchy invalidation.
Do not widen exact-target checks using only an ancestor lookup.

## Account Access Journeys

Follow [application and password recovery integration](account-access-journeys.md)
for fixed opt-in routes, safe browser DTOs, approval versus readiness, task flows,
notification evidence and layered customization. Its open acceptance list is
intentional: source availability never certifies a runtime or message receipt.

## Canonical Memberships

Follow [canonical identity and enterprise membership](enterprise-membership.md)
before changing linked accounts, context sessions or team commands. Default-off
source is not rollout readiness; preserve governed recovery and qualification
boundaries as well as the later-layer customization path.

## Credential Migration

Explicit credential migration preserves each principal's exact persisted group
assignments, including empty and narrowed assignments. Account codes such as
`admin` and `apiAdmin` confer no classification or grants. Existing service
principals require an explicit service type and the service-class group; missing
or conflicting classification is held for separate reviewed correction, never
repaired by adding groups. Customer metadata backfill and credential retirement
do not replace customer groups. Rotation requires both persisted service facts.
The migration contract/integration fixtures read nAuth's owner permission records;
retired target keys appear only in clearly marked negative regression inputs.

## Read-Only Identity Inventory

The [identity assessment contract](identity-assessment.md) defines the existing
migration owner's empty-command API, strict human authority, counted inventory,
per-run redaction, customization and non-atomic evidence boundary. Do not use its
findings as an executable plan for the legacy apply route.

## Employee Message Resources

Neutral default email layouts and copy live under `src/templates/email`, with
stable existing template codes. Communication owns resolution, safe parameter
rendering and delivery. Follow its
[resource contract](../../../../../nodics.communication/modules/commsCore/llm/contracts/template-resources.md)
for project/runtime overrides. Required proof parameters have no presentation
defaults. File availability grants neither identity access nor provider activation.
`test/employeeTemplateResources.test.js` verifies all four defaults against Profile
configuration and rejects secret-bearing undeclared parameters.

## Runtime Grant Acceptance

The capability-owned runtime deployment grant suite reads existing governed
assignments; it never provisions credentials, rotates keys or repairs grants.
Imports and help are inert. Every selected runtime must have one matching active
ALLOW service assignment for its project, environment, server, instance, enterprise
and tenant. Topology supplies identity coordinates only; permissions and module
ceilings come from the retained assignment, not migration properties. Valid
narrowed grants and alternative persisted service principals remain valid without
configuration supplementation. Effective-date checks reject expired or future
grants. Modules and permissions must be bounded unique nonempty code arrays,
never strings whose substring matching could fabricate coverage. Missing,
ambiguous, malformed and denied records fail the suite. This structural grant
check does not prove every business journey has the permissions it needs.

## Authentication route governance

- Internal authentication token retrieval must remain a permissioned service
  capability. The route should use `permissionConfig` to resolve
  `authSecurity.internalToken.routePermission`. Runtime issuance additionally
  requires matching authenticated tenant, enterprise and approved deployment;
  a broad cross-tenant permission does not bypass that assignment.
- Do not weaken profile authentication routes by relying on broad `userGroup`
  access alone. Use layered identity-governance configuration when a project
  needs different permission names or service-principal policies.
- Employee and customer username/password login routes should be
  pre-authentication routes (`secured: false`) that still require enterprise
  context through the non-secured request pipeline before credential validation.
- Authentication, refresh, logout, authorization, and API-key changes must keep
  tenant isolation, reason/audit traceability, and credential-free logs.
- Keep module-to-module access separate: internal token retrieval, cron/job
  service calls, and cross-module API calls must continue to use secured API-key
  or internal-token flows.

The authenticated management workspace projects Platform-only enterprise creation
only in the original Platform administrator context, using the same admission
predicate as the command. Scoped enterprise administrators retain their registry
and employee-invitation tasks. This presentation boundary grants no authority
and the API independently repeats its original checks. Project-specific labels
remain overrides of Profile-owned presentation defaults.

## Enterprise management search

Enterprise setup obtains effective writable fields from the existing
`DefaultSchemaUtilityService`, not from a screen's service. Preserve Profile's
authorization, tenant derivation, provisioning, principal-bound idempotency,
additional-field validation and client-safe projection. Missing metadata fails
before creation. Canonical POST `/enterprises` accepts `{ model }` and a validated
`Idempotency-Key` header, then delegates to `createFromModel` through the existing
facade. No Workbench adapter remains; never replace setup with a generic insert. Metadata customizations belong on the effective shared
utility so generated and domain consumers receive one contract.

- `profile_searchenterprises` is the stable operation identity for the bounded
  `GET /enterprises/search` management intent.
- The route requires a human access token and `profile.enterprise.search`.
  Service tokens must fail even if a caller reaches the service directly.
- Accept only exact scalar `code`, `name`, and `active` filters and configured
  positive `page` and `limit` bounds. Reject unknown keys, object/operator
  filters, invalid booleans, unsafe codes, and out-of-bound pagination.
- Delegate persistence to `DefaultEnterpriseService` in the configured Profile
  enterprise tenant with `recursive: false`. Do not add an Assistant,
  BackOffice, Elasticsearch, or controller-owned search path.
- Project only the configured client-safe fields. Never expose contacts,
  addresses, credentials, secrets, API keys, or recursive tenant objects.
- Assistant policy may reference this operation by logical identity, but must
  rediscover its current method, path, and permission through BackOffice before
  every call and forward the employee bearer to Profile.

New or explicitly refreshed invitation commands require an expiry strictly in
the future, checked by the owning Profile command before persistence. Invalid
or already elapsed input is rejected without changing an assignment. Existing
invitations may naturally expire; registration continues to recheck their saved
deadline before every operation. Historical expired records are retained.

## Participant definition and assignment

Each participant owner supplies its own permission vocabulary, group, role
and exact release prerequisites. Preflight the selected version and checksum
with nImport. Keep the receipt and skip CURRENT releases. Installation assigns
nobody. Verify the persisted definitions before assignment. On mismatch,
stop for owner reconciliation without widening the role.

Use Profile's governed assignment for an actual principal. An optional
reference assignment through `addReferenceGroupsAll` preserves unrelated
groups and invalidates the security stamp. Require a fresh sign-in. Business,
financial, simulation and owner qualification checks still apply.

## Enterprise access assignments

- Profile owns `enterpriseAccessAssignment` as the pre-approved employee
  registration registry. Store assignment registry state in the configured
  Profile authority tenant and create the employee/password/scope records in
  the assigned enterprise tenant only after registration completes.
- Platform administrators may create enterprises and pre-assign users for any
  enterprise. Enterprise administrators may pre-assign users only for their own
  authenticated enterprise context.
- Use `verifyEnterpriseOperator` for a scoped human administrator acting
  under the permission selected by the owner. Revalidate the principal,
  security stamp, session, active Enterprise and tenant. Platform governance
  remains separate from ordinary Enterprise administration.
- Team, business access, recovery and original invitation receipt reads use
  `profile.enterpriseAccess.search` with those checks. Check the original
  command and any cross-Enterprise consent. Return only the permitted view.
  Withhold assignable roles and access changes from read-only operators.
- Use `verifyAdministrator` and `profile.enterpriseAccess.assign` for actual
  invitations, changes to access, suspension, resumption, revocation,
  withdrawal, handover and repair that can reapply a committed membership.
  Preserve last-administrator protection and invalidate affected sessions.
  Public registration may complete only the matching active pre-assignment.
- Recheck the original event and its recipient for `communication.delivery.retry`.
  Application recovery also needs the configured review permission. Require
  `process.instance.retry` for start or retirement and delivery retry for
  notification. Only the signed Process decision can decide an application.
- For external enrollment, deployment, lookup and evidence grants, require
  fresh native Profile governance and existing Platform full access. Compare
  the signed grant with the current direct, active Platform group and its
  persisted full-access permission. Empty or revoked rights deny the request.
  Recheck the employee and Enterprise placement before enrollment writes.
  Preserve the application, duty, placement, capture qualification, denials,
  epochs and revocations. A human never inherits a service's authority.
- Profile roles carry user permissions. A service placement supplies no
  employee rights. Use exact owner checks for delegated business actions.
- Registration must create an employee, save the password through Profile's
  password service, assign groups resolved from fresh persisted enterpriseRole records, and
  create a Profile `principalScopeAssignment` with `scopeType: ENTERPRISE`.
- Axis enterprise/user-management components must be driven by the Profile
  BackOffice `backendWorkspace` contract or the public
  `/enterprise-access/workspace` contract. Do not hardcode role labels, fields,
  tabs, columns, or operation endpoints into an enterprise-specific Axis page.

### Assignment identity and completed-registration safeguards

A new assignment code is `enterpriseAccess_` followed by the existing
`commandDigest` of `['enterpriseAccess', enterpriseCode, normalizedEmail]`.
Normalize the email through the existing Profile policy before deriving the key.
Do not erase punctuation to make an identifier: `alex.smith@example.test` and
`alex-smith@example.test` must remain different assignment identities. The tuple
also prevents enterprise/email boundary ambiguity and keeps the code bounded.
This digest is an identifier, not a secret or evidence of mailbox ownership.

Refresh a matching eligible legacy assignment under its existing persisted code.
Do not rename historic associations, credentials or principal scopes during this
change. Existing-person membership acceptance and credential/scope identity
migration retain their separate Profile lifecycle requirements.

Before pre-assignment, `findRegisteredAssignment` performs a fresh exact
enterprise/email/REGISTERED query through the generated assignment service in the
Profile authority tenant. It is deliberately independent of `activeStatuses` and
invitation expiry. Completed registration cannot become invitation-eligible
because an old expiry elapsed or because newer pending rows fill a result page.
Owner errors and malformed/explicitly failed responses block the write.
`findActiveAssignment` remains the invitation lookup; do not add REGISTERED to its
eligible states to make the management guard work.

For an authorised administrator, the observable procedure is:

1. Submit the employee email and a permitted responsibility in the existing
   enterprise-team operation.
2. If the exact enterprise/email assignment is already registered, stop without
   rewriting it as pending. Use the supported member-management journey instead
   of changing the email to evade the check.
3. If an eligible pending assignment exists, preserve its identity on refresh.
   Otherwise derive a new assignment identifier without lossy email slugs.
4. If the registry cannot establish the registration state, retain the current
   task and retry only through the owning operation after service recovery.

Later layers can still override `assignmentCode` or the effective `commandDigest`
member. They must preserve exact pair separation, stable identity and the existing
registry owner. Do not introduce another invitation table or frontend key builder.

Run `node --test nodics.platform/modules/profile/test/enterpriseAccessAssignmentSafety.test.js`.
The focused fixtures cover punctuation/boundary cases, long identifiers, legacy
refresh, completed/expired protection, more than one page of pending rows, failed
reads, cross-enterprise rejection and effective-member customization. These are
isolated generated-service fixtures, not live data tests.

**Scope limit:** this sequential pre-assignment guard is not a transaction across
concurrent registration and invitation refresh. Atomic provisioning/recovery,
email-proof enforcement, global identity linking and existing-person membership
acceptance need their own owner-level tests and acceptance before enabling the
complete onboarding journey. Do not infer those guarantees from this helper.

## Principal and deployment boundaries

Follow [principal authority](../../../../../nodics.foundation/modules/nSetup/llm/contracts/nodics-principles.md#principal-authority-across-local-and-remote-calls).
Resolve permissions for the authenticated principal in the current Enterprise.
Enterprise determines tenant placement. Sharing storage gives no additional
record rights. Permission definitions belong to the implementing capability.
A service assignment limits a service principal and cannot stand in for a
customer's or employee's authorization. A beneficiary is never an implicit
actor. Preserve separate decisions for review and execution.

Keep enrollment, token issue, refresh, scope changes and withdrawal distinct.
Preserve exact signed scope, deny precedence, time bounds, security stamps and
dedicated tenant bindings. Module activation, restart and import cannot expand
an existing assignment or recreate withdrawn rights. Check the current actor
and selected record again before a new effect or recovery command.

## Principal authorization scopes

- Profile owns the `principalScopeAssignment` schema and
  `DefaultPrincipalScopeGovernanceService`.
- Scope assignments model which principal or group can operate a tenant,
  enterprise, catalog, channel, store, region, business unit, or global scope.
- Do not put this relationship directly into tenant or enterprise schemas.
  Enterprise keeps its tenant reference, and Profile-owned scope assignments
  answer "who can operate what".
- Scope assignment can optionally narrow by `permissionCode` or
  `capabilityCode`; target modules still enforce their own route permission,
  schema policy, tenant rules, and business validation.
- `DENY` overrides matching `ALLOW`, inactive or expired assignments do not
  apply, and group assignments are resolved from the principal's known direct
  and expanded group codes.
- Project modules may add scope types, effects, statuses, and inheritance modes
  through layered `principalAuthorizationScopes` configuration or replace the
  service in a later module. Do not create an Axis-only or capability-local
  parallel registry.
- Validate changes with
  `node nodics.platform/modules/profile/test/principalAuthorizationScopeContract.test.js`.

### Current human Enterprise display

`GET /identity/scopes/me` keeps its existing human access, route permission and
uncached self-read boundary. `DefaultPrincipalScopeController.mine` delegates to
`DefaultPrincipalScopeGovernanceService.getCurrentPrincipalScopes`; internal
`getEffectiveScopes` consumers retain their scope-only contract. The self-read
adds only `enterprise: { code, displayName }` for the signed `authData.entCode`.
Empty plain or null-prototype query/body maps are valid, including Express query
getters; every nonempty selector map is refused. No query/body selector can select
another principal, Enterprise or tenant.

Use `DefaultEnterpriseMembershipService.verifyAuthenticatedActor` and its
`enterprise` resolver both before and after scope resolution. On each pass
read the persisted Enterprise and its referenced Tenant without cached results.
Recheck membership and native registration against that pass's fresh records.
A move, suspension, inactive Tenant or uncertain result ends the request.
Return only the current confirmed display. An authorized owner can confirm the
signed employee's placement through [nService](../../../../../nodics.foundation/modules/nService/llm/contracts/README.md#runtime-enterprise-placement)
without authorizing a service. Preserve exact signed tenant placement, active records, native
Employee binding/registration gates and current linked membership context. Native
sessions work while optional membership features are disabled; this self-read
never enables those features. Same-tenant placement grants no foreign Enterprise
selection. Dependency failures and asynchronous context drift refuse with the
existing authentication error, without private owner details.

Project only canonical Enterprise `name` as `displayName`; missing, blank or
invalid names stay null. The name bound inherits the existing Profile-owned
`enterpriseManagement.search.maximumNameLength` default and later-layer override;
missing/invalid policy refuses rather than substituting a code-local default.
Never use the code as a business name, humanize a private
native identifier, expose tenant properties/contacts/credentials, broaden
`/enterprise/get`, or assign directory access to make a header render. Consumers
keep the exact code as a reference and use a generic label when the name is null.
A later Profile service may customize canonical display behind these same
identity, placement and allowlist invariants. No new configuration/default,
identity record, role, permission or import is required.

Run `node --test nodics.platform/modules/profile/test/currentPrincipalEnterpriseDisplay.test.js`
plus scope-lifetime, native registration-session and membership contracts. These
isolated owner fixtures and real Express parser/header requests prove source
behavior, not installed/native acceptance. `PROFILE_TEST_EXPRESS_PATH` optionally
selects an isolated Express 5 package to exercise its real query getter alongside
the repository's installed Express request/parser.
After coordinated backend/frontend adoption, main verifies existing Retail login,
restore and any already-qualified membership switch, matching the name to the
canonical record and retaining the signed reference; `/enterprise/get` must remain
forbidden and no identity/grant/data repair is part of this acceptance.

## Address and contact authority

- Profile `address` is the canonical reusable address schema for customer,
  employee, enterprise, billing, shipping, office, and reusable physical
  addresses.
- Reusable postal fields, address type/default flags, contact references,
  landmark hints, access or delivery notes, address geocoding latitude and
  longitude, geocoding confidence, verification metadata, and privacy-safe
  display/redaction policy belong here.
- Location may reference Profile address through `addressRef`, but must not
  duplicate Profile address fields. Location keeps only its operational map
  point as separate `latitude` and `longitude` because a place marker can differ
  from the address geocode.
- Business modules such as Store, Sales Channel, POS, and Waste Collection Point
  should use `locationRef` or `primaryLocationRef` for physical-place behavior
  and Profile `address`/`contact` references for address/contact authority.
- Validate changes with
  `node nodics.platform/modules/profile/test/profileAddressContract.test.js`.

## Enterprise seed ownership

- Profile init data owns only global enterprise seed records, including the
  default platform owner enterprise.
- Capability-specific enterprises must live in the owning module's `data`
  folder and target Profile's `enterprise` schema through the import header.
  Do not seed Waste, Loyalty, Commerce, or other capability demo enterprises in
  Profile global init data.
- Enterprise records may carry `roleCodes` and `capabilityScopes` so the
  business graph can show what roles the enterprise can play without adding
  every possible role reference to every business schema.
- Keep Enterprise as the business graph authority. Business schemas should use
  explicit enterprise association references when ownership, operation, issuer,
  seller, partner, or visibility matters; do not use tenant as business owner.

- [External customer identity](external-customer-identity.md)

## Application recovery projections

Profile's employee access stages, registration checkpoints, application states
and controller operation keys are declared in `src/utils/enums.js` and consumed
through the existing layered `ENUMS` loader. These are stable wire strings, not
policy enablement or allowed-transition configuration. Later enum contributions
must preserve existing keys; adding a key alone grants no operation or transition.
HTTP errors remain in `statusDefinitions.js`, whose loader requires response-code
and message metadata. Do not insert untyped lifecycle arrays into that registry.

Registration, intake, review and recovery services remain mergeable exports.
Shared recovery helpers execute with the effective recovery receiver; later
policy, clock, cache-key and projection overrides must not bypass admission,
purpose separation, original continuation lifetime or acknowledgement checks.
`enterpriseLifecycleCustomization.test.js` exercises this dispatch with real
owner methods. Customize behavior through later modules, not copied services.

Submitted application projections include terminal `REGISTERED` history. Operator
notification recovery must return that state without resending setup instructions
or rewriting the decision. Projection is not transition authorization: intake,
review and registration retain their existing independent guards. Drafts and
unsupported states still fail closed. Keep this behavior in Profile, not Axis or
customer adapters; `enterpriseApplicationReviewRecovery.test.js` covers it through
the recovery command and excludes private assignment fields.

## Runtime deployment grants

Profile owns every deployment decision in `principalScopeAssignment`.
A `RUNTIME_DEPLOYMENT` row binds the direct service principal, tenant,
Enterprise, project, environment, server, instance, modules and permissions.
Use nAuth's sorted copies of module names and permission codes for previews,
scope comparisons, readback and token issuance. A change in enumeration order
alone cannot rotate a credential or restore a grant. For conditional writes
match the exact record as read, including its original arrays and revision.
Only the first confirmed insert of the standard service Employee in Profile
Init can seed standard default-tenant assignments through private nImport.
The Employee must exist first because grants invalidate its credential stamp.
Local modules, Profile lookup, enabled BackOffice registration, token read and
Enterprise search form the startup minimum. Add only active caller operations
matched to a unique published receiver and its exact service route. Profile
validates their permissions against the installed owner Init catalogues. The
service credential and direct assignment must both admit each permission.
Workflow owns its internal start permission and still checks the source and
definition. Neither namespace binding nor dedicated authority follows from Init.
No deployment Sample or second administrator approval is needed for first use.

Use **Service access → Runtime access** on the Operational Profile receiver.
A human with verified Platform full access reviews the
exact first enrollment or a single module or permission change and
confirms with a reason. The owner checks the actor and current record again.
A stale preview, changed placement, denied or inactive grant cannot save.
After a fresh operator check, include explicit `canChange` on the action read
and confirmed result. Present required startup entries and optional standard
integrations separately on first use. Bind that distinction to the preview.
On enrollment, refresh the list to replace the startup action. Show only the
requested change for later edits, remaining choices for additions and a
withdrawal control only for optional grants. The server enforces the startup
minimum even if a client sends its identifier directly.
Keep historical rows intact. A node can have its own stored assignment key
while the signed server assignment code and exact instance remain unchanged.

Before upgrading an installed authority without assignments, explicitly
enroll each instance through Profile while the prior authority is available.
An interrupted first insert after Employee creation needs the same owner
path for missing grants. Restart never restores rows. Reconcile returns
no changes. A missing grant prevents issuance even on the default tenant.
On issuance and renewal, require one current direct ALLOW, intersect the
authenticated permissions with the grant, limit modules to current placement
and retain the earlier expiry. Signed groups remain empty. Keep dedicated
namespace pins, credential scopes and owner checks in force.

Axis changes remain persisted authority: removing a grant permission, module,
API-key scope, group membership or parent group survives restart in every
environment. Valid narrowed grants are not compared with a configured ceiling.
Inactive, denied and revoked records remain retained history. Malformed active
assignments or incomplete inventories fail validation without attempted repair.
Missing assignments are not synthesized; normal token issuance refuses absent
authority. Explicit approved changes use existing Profile commands and their
invalidation/audit hooks, not a startup exception.

The deployment bootstrap selection flag remains a tenant-provisioning admission
selector, not a role or permission source. Topology supplies placement and eligible targets only. Deployments continue to use exact signed
proof, persisted assignments and immutable namespace pins. First-install data
must not become an upgrade-time authority fallback: changing seed bytes or
replaying an already installed release is not a grant migration. Retained
deterministic grant codes and historical reason markers are not rewritten.

Focused regression coverage lives in `test/mandatoryIdentityBootstrapService.test.js`.
The password ownership pipeline suite independently proves that governed Init
preserves existing credentials while still initializing new principals.
Live deployment adoption and the full demo remain separate acceptance scopes.

Forward Profile Init headers may use `operation: "ensureBootstrapAll"` for
Employee, Customer, Address, Contact, Enterprise and Tenant. Fixed-schema service
wrappers delegate to `DefaultMandatoryIdentityBootstrapService.ensureBootstrapAll`.
Only nImport's private awaited exact tenant/schema/`ensureBootstrapAll` capability
admits this operation, for startup or explicit migration. Broad startup context,
public
request markers, an `isSystem` field or caller options cannot establish provenance.
All reads remain fresh, tenant-scoped and bounded. The complete batch is checked
for identity collisions before the first creation. Existing active or inactive
records produce code-only receipts without save/update calls: credentials,
API-key state, groups, lockouts, names and other installed values stay unchanged.
Code/login conflicts, principal-type changes, linked/retired principal identities
and changed Enterprise tenant bindings reject. Humans and the bootstrap Customer
remain authority-tenant-only; service employees may initialize tenant-local data.

Missing records use ordinary generated `save` with `insertOnly: true`,
`recursive: false` and `returnModified: false`, never an upsert or a
caller-selected bypass. Enterprise mutation interceptors preserve these explicit
false values and supply their expanded-response defaults only when an ordinary
caller omits them. Existing validators, nested credential owners and provider
uniqueness checks remain mandatory. A concurrent creator may cause
a safe duplicate-key failure; the importer must not overwrite that winner.
Failed batches are resumable, not transactional. Source files and installed
receipts remain immutable; a forward header/version is required to adopt this
operation. Re-executing a completed release is not an account-repair mechanism.
`test/bootstrapRecordPreservation.test.js` exercises actual private nImport
provenance, header operation dispatch and the generated insert-only persistence
primitive with isolated providers. It does not prove installed deployment adoption.
The successor-header tests in `passwordOwnershipPipelineContract.test.js` also
exercise the generated nested credential pipeline and Mongo insertion adapter
against an in-memory driver: first installation hashes a new credential, while
existing inactive principals receive zero writes. Historical evidence checks
remain active on insertion; only update-only query fences are omitted because
the atomic insert primitive cannot replace an existing principal.

Explicit deployment packs use the fixed PrincipalScopeAssignment operation
`ensureDeploymentAll`. `DefaultRuntimeAuthorizationService` requires the existing
identity-authority release/human admission through
`DefaultIdentityCatalogueGovernanceService.authorizeSeed`, validates each exact
deployment binding and permission vocabulary, then saves missing records through
generated insert-only persistence. Existing records retain all permission/module
reductions, inactive/revoked status and denial effects. A conflicting code,
principal, tenant, enterprise or deployment coordinate rejects before writes;
an alternate-code binding cannot be shadowed. This is not startup repair and
cannot infer bindings or authority from configuration. Another environment needs
an explicitly reviewed Profile binding. Catalogue admission must be available;
there is no fallback when private release provenance is absent.

A dedicated Enterprise tenant can adopt a missing deployment assignment from a
checksummed Profile-owned `EXPLICIT` Init reference release. Its single-tenant
header selects `principalScopeAssignment.ensureDeploymentAll`; the operation
must receive the exact rows from its own declared dataset on the privately
bound import run. Profile rechecks the active Enterprise, namespace binding,
original project/environment/server/instance, service principal and the current
authority assignment's module and permission ceilings. The generated write is
insert-only. Replay preserves a narrower, inactive, revoked or denied assignment.
This capability confers no permission or role catalogue administration.

Assignment save/update/removal captures old and new affected principals and
awaits their existing Employee update path. That path allocates the security
version in `preparePrincipalUpdate` and registers it after persistence. Callers
request invalidation through an Employee/Customer update containing authVersion;
they do not allocate their own version or call a process-local clock. Assignment
reads bypass item caching. Failed invalidation cannot be acknowledged as success.

The initial authority and every tenant use the same proof/grant authorization as renewal. `DefaultMandatoryIdentityBootstrapService.prepareTenant` first awaits governed Init release completion and then validates retained assignments read-only. It never derives approvals from requested modules or generates runtime credentials.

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

`profileInitialization.requiredEmployeeLogins` owns initializer identity checks,
with admin/apiAdmin defaults matching Profile Init data. Runtime API-key login
metadata does not select the initializer employee. Custom identities require
matching governed Init data; partial checks never reset existing credentials.

Initializer identity placement is authority-owned. Human bootstrap accounts and
credential-bearing guest accounts must not be copied into every runtime tenant
merely because that tenant needs model, group and service initialization. Profile
uses the existing finalized import-header tenant selectors for this boundary;
the configured authority tenant is not a hardcoded deployment name. Runtime
service principals and group definitions remain tenant-local. Later-layer
customization must preserve explicit selector intersection and governed release
provenance, not derive human access from startup or a service API key. See
[tenant-safe initialization and customization](identity-assessment.md#tenant-safe-bootstrap-initialization).

Forward Init may contain a new random guest password while the authority tenant
already retains that same original Customer. The selected
`DefaultPasswordSaveInterceptorService.preserveStartupCustomerCredential`
preserves the existing Password reference and Customer `authVersion` only
inside nImport's private, tenant-bound awaited startup Init context. It requires
unchanged code/login, an unlinked/non-retired Customer and fresh sole credential
ownership through generated inventory. It adds an original-ID/reference/version
parent selector fence with explicit `upsert: false` and never copies a retained
hash or dispatches a Password write. Mongo save honors this narrowing and rejects
an acknowledged no-match: concurrent owner removal or password/version drift
must not resurrect the Customer or report a successful current import. Missing
Customers still initialize through the ordinary nested writer.
Ordinary requests, body/options startup markers, other-tenant execution,
linked/shared/wrong-owner/retired credentials do not authorize preservation.
This is not credential repair, retirement recovery or import replay authority.
Later Profile layers may override the helper to narrow admission; the canonical
credential guard still executes. The actual import/generated-writer regression
is `test/passwordOwnershipPipelineContract.test.js`; source fixtures do not
constitute installed restart acceptance.

The matching `preserveStartupEmployeeCredential` hook uses the same private
preservation owner for existing Employee Init records. Human employees remain
authority-tenant-only; tenant-local service employees require unchanged service
principal type. The conditional parent selector also fences principal type,
canonical-link and retirement metadata, so concurrent changes cannot be erased
even when the caller's version has not advanced. Neither hook rotates a password;
restart does not rotate it either. Explicit credential changes use the existing
governed credential owner, never bootstrap configuration.
Fresh employees still use the ordinary credential-creation pipeline. Public
markers, changed principal types, linked/shared identities and later-layer
refusal retain fail-closed behavior.

Profile refresh sessions use the Profile-owned `auth` cache channel. Its module
configuration references nAuth's strict channel defaults through nConfig; do not
copy those defaults into a customer environment or redirect identity ownership.
The deployment must still enable the distributed provider. Later Profile channel
overrides use normal layering, preserving atomic consume and no local fallback.

Browser sessions resolve credentialed origins through nRouter's existing
`resolveCorsOrigins` service. Endpoint-derived origins and explicit origin lists
share one policy; explicit denials and endpoint disables take precedence.
Profile continues to enforce cookie security, CSRF and refresh rotation.

During a governed Local reset, the provider's private authority may reach scope
cleanup after Employee deletion. Profile must prove principal absence through an
authoritative read and await nAuth shared-stamp revocation. It must reject failed
reads or revocation, and a request field cannot forge reset authority. Existing
principals and ordinary scope mutations still require exactly one acknowledged
Employee update. This rule is independent of reset inventory ordering.

## Internal registration-verification transport

`DefaultEnterpriseManagementService.invokeRegistrationVerification` is a narrow
Profile adapter to the existing Communication API. It is not a public onboarding
controller and does not make the existing employee-registration command proof-aware.
It preserves separate runtimes rather than silently invoking a local verifier.
Only the existing Module transport resolves the endpoint and runtime credential.
No new connection registry, HTTP client, OTP store or credential issuer is created.

Configuration is read from the existing
`enterpriseManagement.accessAssignments.registrationVerification` namespace.
An absent/disabled declaration fails closed. For a qualified target, the owning
layer must explicitly declare enabled true, mode REMOTE, connectionName, purpose,
timeoutMilliseconds and maximumResponseBytes. ConnectionName references an actual
existing governed connection; it is not a URL. Timeout is a positive safe integer
up to 60000 milliseconds. Response size is a safe integer from 1024 to 65536 bytes.
These are bounds, not new recommended deployment values. Keep actual environment
choices with their existing project/runtime owner. Do not add credentials or
repeat complete inherited defaults here.

The input must already carry authorised internal service context for the Profile
assignment-authority tenant. An employee bearer or browser body cannot be promoted
into that context. The adapter requires explicit verification permission and both
Profile/Communication module scopes; sourceModule and purpose are Profile-owned.
It rejects body-selected routing, tenant, auth, service and clock fields. Public
origin validation, admission/rate limits, email resolution and continuation custody
remain prerequisites for the later public onboarding adapter.

The Module call sets local false, requireInternalAuth true, followRedirects false,
maxAttempts 1 and the configured timeout/response bound. It forwards no browser
credential/header map. The normal governed runtime endpoint resolver remains in
charge. A timeout/transport failure propagates without a second attempt or a
co-located verification fallback. A successful versioned result is not an employee
session or proof of email delivery.

### Example and recovery

1. The authorised purpose owner forms ISSUE from its current invitation context,
   normalised destination and a private random continuation binding.
2. The adapter sends that command to Communication. Fresh issuance returns a
   transient code to the internal owner; the qualified delivery path still has to
   send it. Axis must not receive that secret in the ISSUE response.
3. The purpose owner later calls VERIFY with the applicant's submitted code.
4. The owner binds the resulting proof to one business command and calls CONSUME.
5. A lost consumption response is reconciled with RECEIPT using the exact original
   command/proof. executionGranted false never becomes a provisioning grant.
6. The purpose owner reads its own persisted outcome and performs only separately
   authorised, recoverable completion. It does not create another password.

This internal adapter does not wire the public registration route, create a new
administrator, resolve global customer/employee identity, resume incomplete
provisioning or implement the Axis journey. Public integration must combine this transport with current identity and
continuation authority, qualified proof enforcement and safe provisioning recovery.
Do not describe this adapter as acceptance of the full lifecycle.

See the Communication API contract at
`nodics.communication/modules/commsApi/llm/contracts/README.md` and the existing
verification contract. The composition tests use those actual sources and an
injected Module call; actual runtime grant, route, TLS/logging, schema, middleware,
mailbox and browser checks remain pending. Later modules may override documented
adapter members or tighten approved configuration, but may not introduce an
alternative connection/authentication authority or weaken the result checks.

## Invited employee registration continuation and recovery

The Profile-owned invited-new-employee journey uses the existing Communication
verification API, Profile authentication cache, enterprise access assignment,
Password/Employee/Scope generated services and normal login/session owner. It is
opt-in and must fail closed until the deployment qualifies its identity inventory,
assignment claim index, distributed cache, runtime grants and delivery provider.
Do not use a feature flag as evidence that qualification occurred.

Public HTTP owns fixed START, VERIFY, RESEND, STATUS and COMPLETE DTOs in the
existing enterprise-access family. The legacy GET resolution returns only a
neutral verification-required result. The legacy unverified register payload is
not a fallback. Public workspace metadata and Axis must be installed together;
a mixed-version deployment is not a supported migration path.

A random continuation is bound to the exact allowed origin, root authority,
verified email, challenge and lifetime. Axis retains its handle in memory only.
Profile's existing auth cache atomically consumes each operation's handle and
restores only the remaining lifetime. An absent/uncertain cache entry requires
fresh email proof. Never store passwords or OTPs as browser drafts. Never forward
the service-only verification API or its execution proof directly to Axis.

The existing enterpriseAccessAssignment contains a private registration checkpoint.
Its responsibilities and submitted profile details are immutable for that operation.
The partial unique normalizedEmail/identityClaimed index reserves new invited
employee creation across this flow. It is not a new global identity authority and
is not proof against another account-creation route that bypasses the claim.
Qualify all participating identity paths before broader enablement.

Credential creation is insert-only. A lost acknowledgement is resolved by exact
owner reads, never a credential upsert. A recovered credential must match the
original submitted password through Profile's existing hash-comparison utility.
New employees are initially inactive. Scope and activation updates use their
normal invalidation hooks. An explicit employee disable is distinguished from
initial inactive registration using registrationSuspended; only in-process owner
commands can bypass that interceptor's ordinary suspension marking.

Every resumed step rechecks the current assignment, enterprise and relevant
saved artifacts. A consumed-proof receipt is inspection evidence, not another
operation grant. The immutable checkpoint is what allows the same operation to
finish missing work. Fresh OTP verification after cache/proof expiry can reconnect
to incomplete work without creating a second credential. A revoked assignment,
changed responsibility, changed submitted details or suspended employee blocks
resumption. No password is retained in the checkpoint.

Session issuance and refresh must call the registration-readiness gate for
principals carrying registrationAssignmentCode. It reads the fresh employee,
security stamp, completed assignment and scope. An active employee flag alone is
not proof of completed registration. Native employees without a registration
assignment must match their persisted `enterpriseCode` and/or
`metadata.enterpriseCode`; contradictory or malformed bindings refuse. An
unbound native employee may authenticate only in the configured default
Enterprise, never an arbitrary Enterprise sharing the same tenant. The common
issuer and refresh gate enforces this before credentials are returned. This
does not synthesize memberships from scopes or enable membership switching;
qualified linked contexts retain the existing membership owner checks. Keep
the accepted-context resolver ahead of native fallback admission: an independently
accepted parent/sibling Enterprise assignment may authorize its exact target
even when the original native employee is bound elsewhere. Issue and refresh
must use that assignment's current groups and independent security bindings,
not union the home Enterprise's roles. Hierarchy or shared tenant alone does not
constitute an accepted context. Refused restoration must issue no replacement
credentials; logout remains Origin/CSRF-protected refresh revocation and cookie
cleanup, independent of admission to the old Enterprise.
An already-absent browser session is an idempotent logout outcome only after
the same configured Origin/cookie-policy validation, with neither the refresh
nor CSRF cookie present and no nonempty CSRF header. Profile returns success
with no revocation and no Set-Cookie writes, so an old no-cookie request cannot
erase a concurrently issued session. A remaining cookie (including an empty
cookie), supplied stale proof or malformed cookie still follows strict CSRF
validation. Revocation errors are not successful logout.

A consumed or missing refresh proof returns the existing unauthenticated
`restored:false` result with `Cache-Control:no-store` and no `Set-Cookie` writes.
Expiry, restart and a concurrent successful rotation can all produce that miss;
a delayed losing response must not erase a newer session's cookies. This grants
no replacement credentials. Axis rejects the result as a restored identity and
retains normal sign-in recovery. Explicit Origin/CSRF-protected logout remains
the cookie cleanup owner. The Employee and Customer race regressions live in
`profileBrowserLogoutRecovery.test.js`.

Employee browser cookies are shared by clients using the same host, name and
path; ports do not partition them. Axis and Circa Employee mode therefore may
replace or end the same browser refresh session on localhost. Customer cookies
remain separately named and scoped. This is not an Enterprise-switch authority
or a grant: current authentication/restore still enforces the native binding.
Clients must obtain the normal owner acknowledgement before retiring local
session state; never clear storage to conceal uncertain logout. The isolated
`profileBrowserLogoutRecovery.test.js` covers absence, partial proof, origin
denial, shared-session retry and revocation failure.
Keep `enterpriseRegistrationSessionGate.test.js` coverage for foreign selection,
binding drift on refresh, default-Enterprise bootstrap and later-layer admission.
Do not ship the activation path without the session gate.

After completed registration, Profile may disclose the non-secret sign-in
enterprise selector to that verified person. Axis uses its existing authentication
client and runtime context for the same configured project. Routing hints confer
no permission, may not select a different endpoint/project and must not contain
email, password, OTP, bearer or continuation. Login and restore still require
Profile credentials/cookie proof. Clear cached user data and the hint on the
appropriate confirmed logout/restoration-failure boundaries.

### Verification and qualification

`test/enterpriseRegistrationJourney.test.js` exercises the actual Profile
controller, facade, management, registration, verification RPC and verifier with
explicit storage/cache/mail/hash/origin fixtures. It covers success, failures at
several provisioning stages, response loss, renewed proof, scope/role changes,
suspension, shared-email claims and safe responses. It is not a deployed-router,
actual database, SMTP, full browser, installed index or nontechnical-user test.
Existing search/delegation tests must migrate their obsolete unverified form
assertions; do not delete the rest of their management coverage.

Keep the complete business guide with the canonical framework documentation owner.
Author source, validate the source/import catalogue, regenerate with the existing
pipeline and publish only under the appropriate authorisation. Source diagrams
and draft UI-labelled instructions are not evidence of a live user walkthrough.

### Exact session-readiness evidence

For a newly registered human, the fresh principal must retain the same credential
reference, registration assignment and security stamp as the authentication
snapshot. Readiness requires the original ACTIVE ALLOW direct ENTERPRISE scope
for the exact human, tenant and enterprise, with no group substitution. A future,
expired or malformed effective window rejects. A matching `scopeCode` alone is
not sufficient. The registration gate proves its provisioned relationship; it is
not a replacement for normal per-request authorization or other explicit denials.

`enterpriseRegistrationJourney.test.js` includes negative cases for each scope
coordinate/window and changed persisted principal/credential state. These cases
must fail before token readiness. Customization may narrow policy but cannot
relax the identity, tenant or credential bindings. Normal generated storage and
stamp hooks still require isolated installed-runtime qualification.

Axis must receive the configured/discovered Profile connection from its bootstrap
contract. Profile registration operations do not imply that BackOffice proxies
those paths. Business copy for resumed credential entry is separate from new
credential copy; the original password is checked, never replaced by resumption.

## Authoritative scope lifetimes and read outcomes

The existing principal-scope owner validates every supplied effective boundary,
including a one-sided boundary. The interval includes its start and excludes its
end. Invalid dates and invalid stored effects cause an authorization failure
rather than silently dropping a DENY. Read-time normalization must not supply
ACTIVE for a missing stored status. Explicitly inactive records cannot grant access.

Fresh scope resolution bypasses item caches and requires a successful generated
service result array. Failure, malformed output and missing owner evidence are
not empty valid scope lists. Keep normal permission matching, DENY precedence,
enterprise/tenant boundaries and the existing scope registry unchanged.

Run `principalScopeLifetimeContract.test.js` alongside the existing
`principalAuthorizationScopeContract.test.js`. The fixtures exercise real owner
code but do not qualify live generated persistence or multi-enterprise sessions.
Existing-person acceptance, customer linking and session context remain separate
lifecycle work. Do not infer their completion from scope validation.

## Proof-bound employee application intake

`DefaultEnterpriseApplicationService` extends the existing Profile registration
continuation and `enterpriseAccessAssignment`; it is not another identity or
approval registry. `enterpriseManagement.applications.enabled` defaults to false.
An enterprise is discoverable only when its persisted `employeeApplicationPolicy`
explicitly enables a supported method and a permitted configured initial role.
Default absence is disabled. Choices and application status require fresh mailbox
proof; existing employees/customers still use existing-account authentication.

A public APPLY command permits only continuation, enterprise, first/last names
and an optional bounded note. Role, tenant, approval, reviewer, password and raw
proof are not request fields. The saved `SELF_APPLICATION` record starts as
`APPLICATION_DRAFT`. Consuming the existing proof for the immutable request hash
and an exact managed-revision readback moves it to `AWAITING_REVIEW`. Neither
state creates a credential, employee, scope or login. A receipt reconciles the
same consumed operation; it is not another execution grant. Conflicting inputs
and existing invitations cannot be overwritten. Ordinary pre-assignment preserves
application history even when further application intake is disabled.

The review-list API requires the existing human access-token, permission and
enterprise boundaries. Platform context permits explicit cross-enterprise reads;
other administrators cannot substitute a different enterprise. Returned rows are
scope-checked and projected without private hashes, proof, tenant or credentials.
This list is not a Process task or approval decision. Process launch, claimed
decision integration, notifications and post-approval onboarding must be separately
wired through their existing owners before an end-to-end application is accepted.

Qualified withdrawal/fresh-attempt/expiry source follows
[account access lifecycle](account-access-journeys.md#withdrawal-fresh-attempts-and-expiry).
Preserve attempt history and hashes, mailbox proof, frozen deadlines and private
generated-write admission. Generic CRUD is not a lifecycle command.

An inactive application is retained as history, not re-exposed as pending or as
a fresh choice for the same enterprise. A continuation whose proof was consumed
for one immutable request cannot create another draft for a different request;
reject before that write and require fresh verification. Identical retries remain
read-only. These invariants are covered by the intake's final-review regressions.

## Application-review recovery and notification evidence

The existing application-review owner separates a Process decision from its
Communication request. `resumeStart` is an internal operation called only after
verified intake or the permissioned administrative `manage` operation. It retains
the persisted definition/version and deterministic instance identity; changing a
later default must not retarget an in-flight review. An incomplete Process start
is not permission to create another workflow or re-enter nodes.

The `manage` route accepts only `RETRY_REVIEW_START` or `RETRY_NOTIFICATION` plus
the displayed managed revision. Its application path is an opaque existing code.
It reuses the human-token, enterprise/platform scope and nRouter permission owners.
It never accepts a decision, role, recipient, template, raw proof or credentials.
A stale revision or another enterprise rejects. A successful recovery response is
not an approval, account activation, completed registration or inbox-delivery claim.

Decision notification preparation stores the non-secret template/locale/variable
snapshot inside the existing private application review. Retries use its unchanged
Communication idempotency key. The source decision stays authoritative if message
preparation, transport or evidence persistence fails. A retained intent is not
submitted to a provider again by Profile; Communication owns delivery recovery.
An already registered applicant is not sent obsolete account-setup instructions.
Malformed intent evidence returns an unconfirmed result, not fabricated success.

The internal `notify(record, message)` method returns `{intentCode, status}`;
`requestNotification(record)` retains the safe status contract for its callers.
Later overlays must adopt that distinction and preserve the exact message snapshot.

## Governed service credential scope updates

`POST /profile/v0/identity/credential/scopes` is the standard scope-only command
(the deployment supplies its usual `/nodics` prefix). It uses the existing
`identity.credential.rotate` permission and native Platform administrator access.
The original human PASSWORD session is revalidated through
DefaultProfilePlatformAdministratorEvidenceService, including current persisted
reserved groups, permission vocabulary, tenant/Enterprise, stamp and lockout.
Neither adminGroup alone nor a service/system/linked identity qualifies.
The route uses the existing adminGroup admission pattern and the Profile-owned
serviceScopeManagement.permission path; admission does not replace native proof.

The exact body contains `principalCode`, `loginId`, `expectedAuthVersion`,
`expectedScopeCodes`, `scopeCodes`, and `confirmed: true`. Both scope arrays are
complete, duplicate-free, nonempty sets of registered active permission
codes. Reject wildcards. Compare sorted copies to verify exact membership
regardless of storage order. The expected version must match current owner
readback. `scopeCodes` replaces
the ceiling, so callers retain all permissions they intend to preserve. A stale
command is not retried automatically. An exact confirmed no-op returns NO_CHANGES.
Technical bounds and the command permission are defined only in Profile's
identityGovernance.serviceScopeManagement properties; missing/invalid bounds fail.
No new role, credential, grant, runtime profile or customer configuration is used.

The owner reads the target freshly by both code and loginId, rejects ambiguity,
and requires an active native service principal with an active hashed API key and
the existing service group. It validates both arrays against the persisted
catalogue. The existing identityMigrationAudit owner records a redacted APPLYING
intent before mutation. A generated Employee update predicates exact physical
identity, code/login, current scopes, authVersion, service type, active state,
key status and groups. Its model contains only apiKeyScopes. Existing pre/post
security-stamp interceptors reserve and persist the new authVersion and invalidate
credential stamps; the command does not set or bypass those hooks.

Readback must confirm the requested scopes, advanced authVersion, unchanged key
hash/prefix/status/expiry, password reference, groups and identity fields before
the audit becomes APPLIED. Responses include only principalCode, loginId,
authVersion, scopeCodes, status and (for a mutation) auditCode. Request logging is
private and responses are no-store. No raw key, hash, password or principal
snapshot enters the audit or response. Normal runtime authentication renewal uses
the retained key; no rotation is required. Deployment assignments remain separate
ceilings and require their own existing governed operation.

After an ambiguous response, inspect the principal's current scope/authVersion and
the existing audit, without repeating the stale command or assuming no write.
An APPLYING audit can mean a failed CAS, interrupted update, failed readback or
unconfirmed audit completion; it is not proof of mutation or permission to replay.
A new update requires freshly observed expected state and explicit confirmation.
Manual Init-release scope adoption stays release-only; generic Employee HTTP CRUD
continues to strip protected credential scope fields. The focused service-scope
cases in profilePlatformAdministratorEvidence.test.js compose the real proof,
catalogue, audit and stamp owners over generated storage doubles; they make no
network, database, credential or deployment changes.


Service scope failures after owner entry use registered `ERR_PROFILE_SERVICE_SCOPE_`
stages: POLICY, INPUT, BINDING, NATIVE_PROOF, TARGET, CURRENT_STATE, VOCABULARY,
AUDIT_PREPARE, WRITE, READBACK, AUDIT_FINALIZE. These retain HTTP 403 and expose
only static stages, never upstream messages, identities, tokens, or payloads.
Router admission failures retain their existing auth codes. A failure at WRITE
or later is unconfirmed: inspect existing principal/audit evidence before retrying.

Native proof treats Express `header(name)` as an accessor, never a header map or
an authority source. Actual outer headers/header maps and HTTP headers are
normalized and pinned on every fresh-proof check, including null-prototype maps.
Malformed maps, conflicting Enterprise headers and changed maps remain rejected.

The service-scope command derives its native-proof envelope using
`DefaultLoggerService.inheritRequestPrivacy(proofRequest, request)` from the
already admitted original request. Object spreading cannot carry the logger's
private object identity. Keep original command/actor binding checks and never
replace this derivation with caller flags or relaxed capture qualification.

### Deployment duties at issuance and renewal

Profile intersects the current service Employee, the direct assignment and
the exact deployment on every request for a token. Check startup access
against nAuth and Profile routes. Resolve standard operations only for
selected targets. A shared duty survives while any selected client still
needs it. Removing the final operation also removes that duty on renewal.
The selected setup coordinator may observe its approved plan. Namespace
binding requires enabled provisioning and the selected Profile target.

Axis can approve an independent service permission outside the current
standard operations. Profile stores that decision as a subset of the same
assignment's permissions in `runtimeScope.independentPermissions`. Withdrawing
a permission removes its marker. An imported assignment, a request header
and an unmatched historical duty cannot supply this decision. The marker
never enters a signed token. An active operation still needs its target.
Dedicated deployments also require the exact bound tenant and direct key
scope. Expiration, suspension and withdrawal still take precedence.

### Local delegated evidence ownership

Both delegated readers require a locally active OPERATIONAL Profile owner,
their independent enablement, exact runtime proof and named route permission.

A runtime lookup for another Enterprise uses a direct service `RUNTIME_ENTERPRISE_RESOLUTION`
`principalScopeAssignment`. Use `scopeCode` for the target Enterprise and
`permissionCode: "profile.enterprise.search"`. `tenantCode` and
`enterpriseCode` match the original service credential's context.
`runtimeScope` holds the canonical project, environment, server and instance.
nAuth supplies the expected assignment identifier from that deployment. The
lookup reads one active, effective ALLOW with cache bypass and rechecks it
after the placement reads. The target Enterprise determines its single
tenant. The caller's authentication remains unchanged. The response contains
only the active Enterprise and Tenant codes and active flags.

Use the existing Profile scope assignment owner to create an approval and
update its lifecycle with fresh native Platform full-access evidence. The grant identity is immutable. Revoke
by deactivating the record or setting DENY so future lookups refuse it
immediately. The approval cannot establish general principal scope or issue
a service token. The optional `RUNTIME_ENTERPRISE_LOOKUP` installer uses the
existing explicit Sample release review. It derives the selected caller from
functional ownership and inserts only missing records. A later application
can register its enterprises and approve scopes as data while the runtime is
running.

Private customer evidence uses its own `RUNTIME_CUSTOMER_EVIDENCE`
assignment and `profile.customer.reference.read` permission. The scope
identity fields follow the same format and the target Enterprise must
belong to the credential's tenant. Approval and revocation take effect on
the next request. Profile checks private capture separately before and after
each read. The final response requires the same effective approval and
fresh Enterprise/Tenant placement. The optional `RUNTIME_CUSTOMER_EVIDENCE`
Sample installer has its own reviewed release and preserves the lifecycle
of retained approvals. Cohosting and physical labels cannot enlarge either
capability.

## Same-tenant Employee read isolation

A shared tenant is not permission to read every Enterprise's staff. Generated
Employee reads by non-Platform human actors intersect their original selector
with the signed Enterprise: native `enterpriseCode` / `metadata.enterpriseCode`
bindings must agree, and registered assignment references must belong to that
Enterprise and tenant in the existing bounded assignment owner. Unbound legacy
native rows are eligible only in the configured default Enterprise. Body or
header selectors, system flags and query expressions cannot replace signed
placement. Failed or incomplete assignment inventory never becomes an unscoped
fallback. The original native Platform full-access and authorized mechanical
service paths retain their existing independent admission.

The ordinary Employee preGet hook prepares the scoped query before cache/provider
access. The shared protected-schema provider callback requires the same prepared
request and retained scope constraint for human reads, including export/provider
entry. Copied requests, removed constraints, changed actor/tenant or an unprepared
provider call fail closed. No new identity store, customer role catalogue or
qualification flag is introduced, and this does not enable the separate optional
administrator-mutation or membership rollout guards.

Use `employeeEnterpriseReadScope.test.js`, protected-provider and current
Business-access/registration/recovery owner regressions, followed by live
same-tenant own/foreign Employee reads and retained staff workspace checks.

Public generated Employee scope is prepared at the provider boundary, before cache access and before preGet. SafeQuery retains original HTTP provenance privately in the existing Database read-policy owner; raw HTTP keeps its original request. Neither path may forward the original body over translated selectors. Private business-owner reads retain independent admission even when carrying human claims augmented with system context. Preparation is idempotent and refuses changed actor/tenant during assignment resolution.

## Ordinary native identity editing

Generated human PATCH requests use the existing Profile management and update
interceptor owners. Employee edits compare the original `authVersion`; Enterprise
edits compare `updated`. Both counters remain domain-owned (`managed: false`).
The Framework `enterpriseManagement.lifecycle` policy declares the ordinary
editable fields and bounded principal/group inventory. Kickoff selects deployment
inputs only. Login identity, grants, placement and security stamps are read-only;
Employee creation uses the invitation owner; Enterprise creation retains its
declared aggregate. Public physical removal of either retains history and refuses.

An ordinary operator status change uses current persisted actor and group ancestry.
Self-disable and native administrator status changes require their governed owner.
Enterprise deactivation requires fresh Platform authority and an exclusive,
nondefault native tenant. Complete preflight precedes normal generated session-stamp
updates for Employees and Customers. Shared/default or linked contexts refuse.
This is conservative ordered retirement, not a multi-record transaction: a partial
failure can retire sessions while leaving the Enterprise active. Inspect state
before another intent; never automatically retry or revive credentials.

Generated command receipts use the existing private Profile journal when explicitly
selected. They attribute the original actor/input and support inspection, not
replay. Local qualification must separately verify allowed edits, protected/self/
foreign/stale refusals, session retirement and normal access after reactivation.
Run `publicIdentityLifecycleContract.test.js` with native session, scope and receipt
regressions. Source tests alone do not qualify installed or distributed behavior.

Public lifecycle preUpdate admission runs before the existing historical/private selector fences. It validates the original exact identity and CAS, then those existing owners add their atomic retirement/provenance predicates. Do not move it after the historical selector wrapper or remove that wrapper. Fresh Employee target reads reuse DefaultEmployeeGetInterceptorService with the genuine originating HTTP request and signed actor, so shared-tenant enterprise boundaries cannot be lost during private validation. Missing scope ownership refuses. Preserve the actual lifecycle/historical composition regression.

Employee and Enterprise `backoffice.updateFields` reference the existing lifecycle configuration lists. The shared utility projects update-only field protection; required Enterprise creation identity and initial nomination remain available to the aggregate form. Axis must not offer ordinary edits to fields that this native lifecycle refuses. Domain guards and shared normalization remain independent.

### Inspect-only credential and lockout schemas

Profile exposes Credential metadata and Account lockout status for authorised inspection only. Their generated HTTP schemas admit search/read and refuse create/update/delete before persistence. These internal records have no public primary reference suitable for ordinary Workbench edits, and credential values remain excluded. Authentication, recovery, lockout and private credential-retirement owners retain their native persistence paths; this is not a new reset, unlock, import or grant mechanism. Customise labels through owner schema metadata, preserving this authority boundary. The publicIdentityLifecycleContract uses the actual authoring gate to protect it; live acceptance additionally checks visible controls and API refusals.

## Ordinary native identity editing reference

Generated human PATCH requests use the existing Profile management and update
interceptor owners. Employee edits compare the original `authVersion`; Enterprise
edits compare `updated`. Both counters remain domain-owned (`managed: false`).
The Framework `enterpriseManagement.lifecycle` policy declares the ordinary
editable fields and bounded principal/group inventory. Kickoff selects deployment
inputs only. Login identity, grants, placement and security stamps are read-only;
Employee creation uses the invitation owner; Enterprise creation retains its
declared aggregate. Public physical removal of either retains history and refuses.

An ordinary operator status change uses current persisted actor and group ancestry.
Self-disable and native administrator status changes require their governed owner.
Enterprise deactivation requires fresh Platform authority and an exclusive,
nondefault native tenant. Complete preflight precedes normal generated session-stamp
updates for Employees and Customers. Shared/default or linked contexts refuse.
This is conservative ordered retirement, not a multi-record transaction: a partial
failure can retire sessions while leaving the Enterprise active. Inspect state
before another intent; never automatically retry or revive credentials.

Generated command receipts use the existing private Profile journal when explicitly
selected. They attribute the original actor/input and support inspection, not
replay. Local qualification must separately verify allowed edits, protected/self/
foreign/stale refusals, session retirement and normal access after reactivation.
Run `publicIdentityLifecycleContract.test.js` with native session, scope and receipt
regressions. Source tests alone do not qualify installed or distributed behavior.

Enterprise deactivation events inspect remaining active enterprises using native
system authority and a fresh bounded existence read. Missing or failed inventory
holds tenant cleanup and peer notification; it never implies an empty tenant.
Post-persistence failure requires command/status inspection before a new intent.
See `test/tenantNamespaceBindingAdmissionContract.test.js`.

Credential metadata and Account lockout status are inspect-only generated schema workspaces. Use Profile authentication/recovery and identity lifecycle owners to change protected state; no generic credential or lockout editor is advertised. See the inspect-only section of the [identity lifecycle contract](identity-access-lifecycle.md).

The inspect-only credential and lockout views advertise Login ID for quick search. This is a Profile-owned presentation/query default; it adds no mutation or credential authority and never includes secret values in searchable fields.

## Launch selection and qualification

Profile owns the typed Boolean launch bindings for its identity journeys and
installed-owner attestations. Each input below defaults to false. Supply an
explicit true only for its selected capability or independently established
qualification. Later configuration layers can override the individual existing
property. The former environment-specific launch names migrate to these neutral
inputs when adopting this configuration.

| Existing property | Launch input |
| --- | --- |
| `identityGovernance.migration.assessment.enabled` | `NODICS_IDENTITY_ASSESSMENT_ENABLED` |
| `enterpriseManagement.teamAdministration.enabled` | `NODICS_INVITATION_WITHDRAWAL_ENABLED` |
| `enterpriseManagement.teamAdministration.serializedWritesQualified` | `NODICS_TEAM_SERIALIZATION_QUALIFIED` |
| `enterpriseManagement.teamAdministration.invitationWithdrawalQualified` | `NODICS_INVITATION_WITHDRAWAL_QUALIFIED` |
| `enterpriseManagement.setupContinuation.inspectionQualified` | `NODICS_ENTERPRISE_SETUP_INSPECTION_QUALIFIED` |
| `enterpriseManagement.setupContinuation.privateGuardsQualified` | `NODICS_ENTERPRISE_SETUP_PRIVACY_QUALIFIED` |
| `enterpriseManagement.setupContinuation.resumeQualified` | `NODICS_ENTERPRISE_SETUP_RESUME_QUALIFIED` |
| `enterpriseManagement.registration.enabled` | `NODICS_ENTERPRISE_ONBOARDING_ENABLED` |
| `enterpriseManagement.registration.inventoryQualified` | `NODICS_REGISTRATION_INVENTORY_QUALIFIED` |
| `enterpriseManagement.registration.assignmentClaimIndexQualified` | `NODICS_REGISTRATION_CLAIM_INDEX_QUALIFIED` |
| `enterpriseManagement.accessAssignments.registrationVerification.enabled` | `NODICS_ENTERPRISE_ONBOARDING_ENABLED` |
| `profileEmployeeRecovery.enabled` | `NODICS_EMPLOYEE_RECOVERY_ENABLED` |
| `profileEmployeeRecovery.inventoryQualified` | `NODICS_RECOVERY_INVENTORY_QUALIFIED` |
| `profileEmployeeRecovery.credentialWriteQualified` | `NODICS_RECOVERY_CREDENTIAL_WRITE_QUALIFIED` |

The onboarding input supplies both registration and its configured verifier.
Profile binds its Team, tenant provisioning and recovery route defaults to
their corresponding typed feature choices. With no launch selection each route
stays closed. A deployment can explicitly close its category independently.
Inventory, write, privacy, serialization and continuation evidence each
require their own attestation.
Qualification inputs confer no permission or persisted grant.

The inert `platformFoundation` template under
`data.dataReleases.initializationProfileDefaults` owns Platform foundation
copy and references nImport's existing foundation steps. A deployment selects
the profile explicitly and supplies only its intended differences.

## Identity reference estimates

Profile advertises a read-only estimate for ensureReferenceAll on permission, enterpriseRole and userGroup. Recheck the current Platform administrator with the existing catalogue governance service. Read exact codes in bounded uncached pages in the authority partition. Preserve installed definitions, including disabled ones. A different declared owner is a conflict. Missing codes are prospective inserts. This path cannot create or update definitions, grant access, activate a principal, or approve execution. Incomplete reads supply no estimate.

## Effective rights and placement

Evaluate employee roles from the active assignment and inherited groups.
An authenticated, registered employee with completed enrollment can receive
the employee base group. A customer never acquires it by selecting an employee
endpoint. Viewer access conveys no Enterprise assignment right. Recurring budget
administration still requires its Copilot action and administrator evidence.
A permission catalogue defines vocabulary. It creates no grant.

For technical principals combine verified key rights with assigned duties only
within the current Profile deployment scope. Narrow the duties when narrowing
the requested targets. Reject missing or revoked grants. Neither discovery nor
a service group is evidence that an employee made a business decision.
Keep the personal session separate from scoped runtime Enterprise resolution.

The runtime Enterprise lookup requires service proof and `profile.enterprise.search`.
Directory inventory through `/tenant/get` requires an authorized administrator
access session and the configured inventory permission. Customer existence
checks and structured signup require service registration authority. Only
the login identifier is taken from the existence form. Browser registration
keeps its own origin and enrollment checks.

## Initial duties and effective rights

Only a new default deployment can take eligible owner duties during private
Init. Preserve the smaller startup minimum for subsequent changes. Check the
current service Employee, key, exact assignment, module selection and tenant
binding on issuance. Existing denials and narrower selections survive changes
to owner metadata. A qualified communication command, Workflow start and
review retirement are independent. Reference reads select one type, bounded
fields, active rows and the correct Enterprise for private addresses.
Customer evidence and notifications retain their receiver checks.
