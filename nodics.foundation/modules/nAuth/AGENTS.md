# nAuth Agent Contract

This file gives AI coding agents mandatory guidance for this Nodics module or package boundary.

## Inheritance

- Follow the repository AGENTS contract: `../../../AGENTS.md`. The nodics.foundation guidance is in `../../AGENTS.md`.
- Follow global AI/development guidance: `../nSetup/llm/ai-enablement-index.md`.
- If a deeper child module has its own `AGENTS.md`, follow that file for changes inside the child module.

## Module Work Rules

- Treat this directory as a layered Nodics module boundary when it contains `package.json`.
- Keep capabilities stable and make implementations replaceable through the module hierarchy.
- Do not hardcode project, environment, server, node, tenant, or customer behavior into reusable framework code.
- Put configurable behavior in layered configuration, schemas, routers, services, pipelines, data, and runtime governance.
- Update the concise `README.md`, canonical documentation content, `llm/contracts`, `llm/examples`, generated context, and tests whenever behavior or extension contracts change.
- Use `llm/contracts` for exact module-local AI/developer rules, `llm/examples` for approved patterns, and `llm/generated` for source-derived facts. Do not add a module-local llm README file; this `AGENTS.md` is the AI navigation and behavior entrypoint for the module.
- Generated files must be recreated from source definitions; do not hand-maintain generated artifacts as source of truth.

## Authentication And Authorization Rules

- Profile owns the default for
  `profile.tenantProvisioning.runtimeDeploymentBootstrapEnabled`. Deployment
  approvals apply independently of Enterprise-code projection. The authenticated
  shared Profile principal owns internal service permissions.
  Do not infer grants or principal classification from account names, restore
  retired-key fallbacks, rewrite retained grant identities, or repair installed
  credentials/groups/lockouts on startup in any environment.

- `waste.asset.listing.intent.read` recognizes only the retained seller-intent
  proof read. Do not add default group/migration grants or substitute the broader
  marketplace-project permission. Waste retains private runtime, exact business
  delegation, tenant, Store and immutable intent checks. It cannot admit completion.

- `commerce.refund.exception.adjudicate` is catalogue recognition only, not a
  default group or migration grant. Profile owns reviewed human assignment;
  Order still requires exact Local deployment pins, original capture, unused
  units and immutable audited adjudication. It never enables financial execution
  or redeemed-benefit reversal. Run Order's exception contract regression.

- `loyalty.sampleCredit.apply` is catalogue recognition only, never a default
  group grant. Profile admits explicit reviewed human assignments; Loyalty still
  enforces Local policy, pinned instructions, original balances and atomic posting.

- `publish.setup.observe` is recognized only, not a default grant. nPublish's
  exact-plan observer checks the original signed deployment, tenant, and the receiver’s
  adopted plan. An explicit false disables observation. See the [owner contract](../nPublish/llm/contracts/setup-observation.md). Never add human groups,
  system claims or financial action grants to make an observation pass.

- `commerce.coupon.seller.manage` recognizes Promotion's existing seller-consent
  routes. Catalogue membership is not a grant: Promotion owns its explicit
  business-group definitions; do not duplicate them in nAuth/Profile. Profile owns
  reviewed assignment; Promotion retains issuer scope, consent and qualification checks. Preserve the existing
  Profile user-group permission-resolution regression for assignability and
  non-granting runtime-admin, merchant and customer inheritance.

- The shared catalogue includes Location create/update as independently
  assignable route permissions. Do not add them to default migration groups
  merely to make a client or Copilot scenario pass. Location retains execution
  validation and runtime exposure; Profile retains assignment governance.

- Copilot migration read, execute and erase are separate module-owned permission
  records, not default role grants. Profile validates fresh persisted catalogue
  rows; never compose permission vocabulary or grant targets in properties.

- Independent person security bindings validate fail-closed even under legacy
  policy exceptions. Keep shape/stamps generic; Profile owns identity and context.
  See the bounded claims contract and `test/independentSecurityBindings.test.js`.

- A bounded person session context uses independent typed bindings rather than
  the colliding legacy tenant/login stamp. Validate context shape and person
  access-token type before taking that path; Profile still owns live admission.
- Qualified `authSecurity.authorizationPolicy` versions invalidate old access
  and refresh proofs without legacy fail-open exceptions. Keep rollout default
  off, coordinate the version across runtimes, and increase it on governed policy
  replacement. This is explicit invalidation, not automatic config-change detection.

- Authentication, authorization, token, service-token, API-key, and security-stamp behavior is security-critical.
- Do not introduce local fallback for strict distributed auth state.
- Strict auth cache state must respect layered cache activation: global cache,
  the `auth.auth` channel, and the selected distributed engine must all be
  enabled before strict token/session state can start.
- Internal-token route permissions must be defined through
  `authSecurity.internalToken.routePermission` and resolved by router metadata,
  not hardcoded into profile routers.
- Preserve tenant isolation, replay protection, revocation, audit traceability, hashed secrets, scoped permissions, and distributed-cache correctness.

Allow externalIdentityLinkCode only as a bounded opaque customer access-token claim supplied by Profile after verified channel authentication. Profile owns live identity-link validation and refresh preservation. No raw provider proof or identity belongs in this JWT claim.

Profile verifies the native service credential, checks deployment scope against installed topology and issues a short-lived JWT with a current security stamp. Provisioned dedicated namespaces also require their bound runtime approval. Strict auth state requires atomic version writes; no clock-only version allocator or stale issuer rollback is allowed.

Use the guarded runtime Redis integration to qualify actual token/stamp/
revocation/admission owners across independent processes. Keep token material on
IPC, require explicit isolated provider configuration and clean only the test's
unique cache namespace. Report synthetic local budgets separately from deployment
acceptance. See [integration contract](test/integration/README.md).

`DefaultServiceTokenService.requireRuntimePrincipal(request, moduleName)` checks
an already verified principal for service identity, exact tenant, enterprise,
bound runtime instance/scope and the required capability. It does not validate
raw JWTs: routes must still use the existing authentication/permission pipeline,
and callers checking a stored token must first use the authorization provider.
Remote business execution also requires the owning capability's current action
proof; runtime identity alone cannot authorize a caller-supplied decision.

Separate read-only inspection from adoption and control changes. Follow
[selection access](llm/contracts/README.md#selection-access-and-effects) on
local and routed calls. Scope both menus and direct reads. Keep assignment,
withdrawal, signed source and replay checks independent of the Axis display.

For adopted receiver caller scopes, use the owning domain's private
`runtimeReceiverApprovalRecord` subtype and the shared
`DefaultRuntimeReceiverApprovalService`. Declare each supported operation with
a `null` value in the owner's private `runtimeReceiverApprovalScopes`.
Configuration paths are invalid. Check the signed actor, permission, capture
and operation-specific selectors independently. An empty read grants nothing.
Use the owner's existing operation control or signed EXPLICIT nImport adoption
where supported. Bind each decision to the exact receiver, tenant and operation.
Preserve the retained record and its digest for preflight and replay.
Revocation closes the scope even if configuration or deployment changes.
Recheck the private proof at the owner's critical reads,
writes and response boundaries. Use the existing Profile-issued signed token
and independent owner evidence for every admitted operation.

Inherit authentication policy and bind deployment credentials through the existing
nAuth/nService contract. Keep provisioning proof separate from retained runtime
proof; preserve strict shared auth state and Profile grants. See the local contract.

Scoped runtime route admission recognizes `userGroup` and
`serviceAccountUserGroup` as base route classes. These labels do not become JWT
groups or expand permissions. nRouter still enforces the approved module, explicit
action permission, accepted token type and deployment exposure. Administrator and
human-only groups remain ineligible; later deployment policy may narrow the list.

Profile issues short-lived internal service tokens only after native apiAdmin API-key
proof in the requested tenant and enterprise. nConfig derives exact placement
and active/remote module scope from installed topology. Keep named permissions,
empty JWT groups, security stamps, namespace pins and domain caller checks.
The signed assignmentCode is a stable placement identifier for caller checks.
Use `DefaultServiceTokenService.runtimeDeploymentGrantCode` to share the native
identifier format with Profile. The deployment baseline uses installed topology.
Issuance and renewal for a provisioned dedicated namespace also verify the
active Profile assignment bound to its original tenant and deployment. Profile
Init includes admin, apiAdmin and the existing authority-tenant guest Customer.
