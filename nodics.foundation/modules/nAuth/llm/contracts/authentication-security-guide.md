# nAuth

`nAuth` answers the question, “Who or what is making this request, and can that
identity still be trusted?” It supplies the framework security contracts used
to issue and validate bounded credentials while keeping people, internal
services, and API-key principals distinct.

`nAuth` owns the framework authentication security contract. It provides JWT
issuance, bounded token defaults, secret validation, and extension points used
by `nService`, `nRouter`, and profile authentication implementations.

## Acting identity

Apply [principal authority](../../../nSetup/llm/contracts/nodics-principles.md#principal-authority-across-local-and-remote-calls) to access, API-key and service credentials.
Authenticate the credential for the intended recipient and operation. Retain
the verified subject, Enterprise, resolved tenant, current session restrictions,
expiry, revocation and security bindings. Treat workload and person evidence as
distinct. A caller-supplied identity object, module claim, header or system flag
cannot prove a person authorized a command. Never combine two credentials to
increase the effective scope. Delegation is bounded by the original authority
and the receiving operation. A separate system duty requires its own proof.

### Owner changes within one Enterprise

The owner supplies the operation and its duties to `administration`. nAuth
derives the Enterprise from the current signed actor and checks active placement.
The incoming body cannot select a second authority or provide a decision.
For an Enterprise change, Publishing requires both withdrawal and activation.
Process requires Enterprise search and definition publication. Searching alone
can show the current Enterprise. Starting an owned workflow still requires the
receiver check. Verify the original requirements again before each write.
Approval to change a business selection confers no permission to import.

## Credential Boundaries

Person access tokens may carry capability-owned independent security bindings and
an inert context coordinate. Every binding is strictly checked against shared
stamps; legacy missing-stamp/fail-open options do not bypass it. Profile continues
to own identity, membership, proof and refresh-context selection. See the
[local contract](README.md#strict-auth-cache-activation).

Bounded person contexts avoid the colliding legacy tenant/login alias by using
typed independent bindings. A separately qualified authorization-policy version
can invalidate old access/refresh proofs on governed policy replacement. Both
retain strict checks; policy activation and distributed rollout remain gated.

Nodics has separate credential purposes:

| Credential flow | Intended caller | Important boundary |
| --- | --- | --- |
| Username/password login | A human user | Profile owns login and principal lookup; credentials must not be reused by modules or jobs. |
| Human access token | An authenticated person | Authorization and tenant context still apply at every target route. |
| Internal service token | An authenticated service principal performing an admitted duty | Issued through service identity, bounded, tenant-aware, and authorized by internal route permissions. |
| API key | A governed service principal | Stored as a keyed digest with scoped policy; never place raw keys in tokens, logs, or audit. |
| Refresh token/session | A human session rotation flow | Profile persistence plus atomic single-use cache consumption prevents concurrent replay. |

Authentication proves an identity. Authorization decides whether that identity
may perform an action. API exposure decides whether the route family exists in
the active topology. These are related but separate gates.

## When To Use This Module

Change `nAuth` when the reusable JWT, API-key, security-stamp, service-token,
identity-governance, replay, revocation, or distributed authentication-state
contract changes. Keep login workflows and persisted people in `nodics.platform/modules/profile`;
keep generic token mechanics in `nToken`; keep route authorization metadata in
the owning router module.

## Configuration

nAuth already binds `authSecurity.jwt.secret` to the private launch input
`NODICS_JWT_SECRET`. Supply the secret at launch. A deployment can select a
different private binding through its existing configuration layer. Production secrets must be
at least 32 characters and must not use the development compatibility switch.
JWT issuer, audience, algorithms, access-token lifetime, and service-token
lifetime are independently overrideable beneath `authSecurity.jwt`.

The `DefaultAuthSecurityService.getBrowserAudience` extension point resolves a
target module's audience from `authSecurity.browserAccess`. Its mapping, prefix
and module-name pattern are active inputs. The separate five-minute lifetime,
disabled exchange flag and service/Cron rejection flag describe the reserved
browser token-exchange contract. This release has no built-in exchange route.
An extension implementing one must enforce its actor, audience, expiry and
revocation checks before issuing credentials.

Profile's Employee and Customer cookie login and refresh issue ordinary access
tokens under `authSecurity.jwt`. Their two cookie families retain separate
router admission, exact origins, CSRF and secure cookie policies. Each signed
runtime grant also carries its independent tenant, Enterprise, modules and
permission scope and a bounded lifetime. Explicit per-issuance duration remains
effective.

Compatibility flags live under `authSecurity.compatibility`. They are explicit
migration aids, not production defaults. Projects may replace the provider or
security utility through the normal layered module hierarchy without changing
framework source.

Profile owns the `bootstrapIdentity` credential bindings and the
`authSecurity.bootstrapIdentity` validation policy. During fresh Init, Profile
calls nAuth’s validator before creating missing `admin` and `apiAdmin` records.
Framework defaults declare the source as `environment`, bind the two passwords
to private launch inputs, and resolve the initial service key from
`defaultAuthDetail.apiKey`. Supply the private inputs at launch. A deployment
only needs a property override when it selects a different credential source
or binding. nAuth rejects local sample sources unless
`authSecurity.compatibility.allowLocalBootstrapIdentity` is explicitly enabled. The option applies to sources listed in Profile’s local-source policy. External credentials still follow Profile’s positive integer length limits. All three credential values are required during first use.

Refresh-token persistence and principal lookup remain profile capabilities.
Access tokens never contain API keys, passwords, or refresh tokens.

`authSecurity.apiKey.pepper` is mandatory outside explicit compatibility
environments. `DefaultAPIKeyCredentialService` converts client-generated keys
to keyed digests before persistence; only a non-secret prefix is retained for
operator identification. New and rotated keys must meet the current
`identityGovernance.principalPolicy.minimumServiceApiKeyLength`; its minimum
is 32 characters. Raising it preserves digest lookup for previously issued
keys until their existing expiry, revocation or rotation. Plaintext lookup exists solely behind the explicit
legacy migration flag and must be disabled after migration.

Refresh sessions are consumed through the cache engine's atomic `consume`
contract before rotation. Cache integrations must fail closed when they cannot
provide atomic single-use semantics. Redis is the supported distributed auth
engine and uses the Redis 6.2+ `GETDEL` primitive. The current `hazelcast`
module is a non-distributed compatibility placeholder and is rejected by strict
auth configuration until a real distributed adapter supplies atomic take.

## Receiver caller discovery

An owner may select an Axis delegation by its secured service operation.
Match a single admitted client in the current deployment before preview
and confirmation. Keep an explicit owner for ambiguous or business-specific
choices. Discovery supplies placement only. A receiver still verifies the
signed principal, exact Enterprise, operation and retained decision. A
withdrawal uses its saved scope even if the original client disappeared.
An existing denial takes precedence over every fallback.

## Identity governance

nAuth owns the `identityGovernance` administrative classifications, trusted
service groups and principal policy. Profile contributes customer-registration
defaults under `identityGovernance.customerRegistration`. Permission
vocabulary and enterprise roles are module-owned data packs installed into
Profile's persisted catalogue; userGroup records alone map groups to permissions.
Projects customize through those governed owners, not configuration-derived grants.

Copilot checks `copilot.assistant.read` for personal usage and additionally
`copilot.usage.read` for Enterprise totals. Repair requires the separate
`copilot.usage.reconcile` permission. No earlier AI permission grants a new duty.
The catalogue includes the baseline Axis visibility and documentation-authoring
permissions used by Profile seed groups, while approval, activation, rollback,
and publication remain separate permissions for administrators and publishing
owners.

Internal-token route authorization is also layered. The default route
permission is `authSecurity.internalToken.routePermission`, which resolves to
`auth.internal.token.read`. Profile requires the authenticated service principal,
its Enterprise and its deployment placement to match the requested tenant for
issuance and renewal. A provisioned dedicated namespace also requires its active
Profile assignment. A retained broad permission cannot authorize another tenant.

Human, customer, and service principals are distinct categories. API keys are
restricted to service principals, while group inheritance must remain active,
acyclic, and composed only from catalogued permissions.

Read current memberships from the authenticated `userGroups` field. Use
nRouter for effective groups and permissions, including active parents and
explicit restrictions. Legacy group lists cannot restore removed access.
Use nAuth's `hasDirectUserGroup` where the owner requires an explicit entry.
`isDirectServiceAccount` checks the service token class and the configured
direct group. The caller must already be authenticated and the receiver must
check the requested duty. Runtime tokens retain their own signed scope.

Security-stamp validation is enabled by `authSecurity.securityStamp`. It is
fail-closed by default and compares every human, customer, and internal service
token with the current tenant-scoped principal stamp. Internal tokens must be
issued through `DefaultServiceTokenService`, which registers the service stamp
before publishing the bounded JWT. Local development layers may permit missing
stamps only as explicit development/backward-compatibility exceptions.
Strict deployments must configure the `auth.auth` cache channel with a
distributed engine whose metadata declares atomic consume support, must keep
the global cache subsystem, auth channel, and selected engine enabled, and must
disable local fallback; startup fails otherwise. A Redis URL or engine
definition alone is not an activation signal.

Principal updates resolve persisted records before assigning stamps, ensuring
tokens and cache entries use the same stable `loginId`. Group changes invalidate
direct members and members of every descendant group in the inheritance graph.

Identity migration preserves assigned groups, never infers service/admin authority
from account names, and holds conflicting classification for separate correction.
Migration permissions are persisted catalogue records; separation-of-duties rules
remain layered under `identityGovernance`. By default, a runtime configuration requester may
not decide or activate the same request, and its approver may not activate it.
Projects may integrate a workflow engine by overriding the corresponding
services while preserving these governance outcomes.

## Distributed authentication threat and acceptance contract

The distributed authentication boundary assumes attackers may replay refresh tokens concurrently,
present a valid token in another tenant, retain a token after a principal or
group change, use an expired/revoked/unscoped API key, inspect audit output for
secrets, or exploit a partially failed migration. It also assumes modular nodes
can race against the same shared state.

Acceptance requires exactly one successful refresh exchange, tenant-keyed
security stamps, immediate human and service token rejection after a stamp
change, least-privilege API-key policy, credential-free audit records, and a
preview/apply/repeat/fail/rollback migration lifecycle that never restores a
plaintext credential.

Run `npm run test:suite -- --suite=auth-distributed` for deterministic distributed authentication contracts plus
an explicitly reported optional live Redis check. Before release, supply an
isolated Redis endpoint and run `node nodics.foundation/modules/nAuth/test/integration/authRedisLiveIntegration.test.js --require-live`; absence of the
endpoint fails that gate. Test tenant and database names must contain a `test`
marker.

## Deployment and migration order

1. Back up the dedicated tenant databases and verify restore procedures.
2. Configure strong JWT, API-key pepper, and bootstrap identity secrets through
   a later project, environment, server, node, external, or secret-manager
   layer.
3. Configure the selected auth channel to use Redis with local fallback disabled.
4. Run distributed authentication contracts and the required live Redis release test.
5. Preview identity migration and retain its correlation identifier.
6. Apply migration to one test tenant, inspect the redacted audit, and repeat to
   prove `NO_CHANGES`.
7. Rotate every service credential reported by the migration before enabling
   traffic. Never distribute keys through logs or migration responses.
8. Deploy profile first, then dependent modular nodes, and verify service-token
   rotation and authorization.
9. Roll back only through the audited change set. Rollback intentionally does
   not restore plaintext credentials; affected service keys must be rotated.

## Failure, Observability, And Performance

- Fail closed when secrets, distributed atomic state, tenant context, stamp
  state, scope, or required permission cannot be trusted.
- Record safe reason codes, tenant, principal identity, credential type,
  correlation, cache/provider state, and decision outcome without recording
  usable credentials.
- Keep access-token checks bounded and cache-backed where the strict contract
  requires shared revocation state.
- Treat cache unavailability and partial migration as security events, not as a
  reason to enable an in-memory fallback in strict deployments.
- Monitor invalid credentials, replay attempts, stamp mismatches, API-key
  expiry/revocation, authorization denial, and migration failures.

## Verification

```bash
node nodics.foundation/modules/nAuth/test/authSecurityContract.test.js
npm run test:suite -- --suite=auth-distributed
npm run quality:docs
```

Before a production release, run `node nodics.foundation/modules/nAuth/test/integration/authRedisLiveIntegration.test.js --require-live` with an isolated
Redis endpoint. Verify positive access, invalid signature, expiry, replay,
revocation, cross-tenant denial, missing permission, service identity, audit
redaction, and shared-state behavior.

## Common Mistakes

- Reusing username/password login for modules, cron jobs, or BackOffice
  registration.
- Treating a valid token as permission to perform every action.
- Enabling local auth-cache fallback in a strict modular deployment.
- Logging tokens, API keys, refresh sessions, cache keys, or bootstrap secrets.
- Hardcoding a project role or internal permission in a framework route.
- Deploying dependent modules before the profile/service-identity boundary is
  ready and verified.

## Continue

- Public security guide: [How Users, Tenants, And Permissions Work](https://github.com/Nodics/nodics.docs)
- Human and service principals: [profile](../../../../../nodics.platform/modules/profile/README.md)
- Generic token lifecycle: [nToken](../../../nToken/README.md)
- HTTP authorization: [nRouter](../../../nRouter/README.md)

Customer access tokens may carry Profile-issued `externalIdentityLinkCode`, a bounded opaque binding for verified channel sessions. Profile owns live link checks and refresh propagation; nAuth never verifies external provider proofs.

Profile checks the requested runtime scope against installed topology, verifies the native service credential and requires the bound approval for a provisioned dedicated namespace. Distributed atomic security stamps prevent stale issuance from reversing revocation.

For scoped runtime checks and action-proof boundaries, follow the
[service-token contract](README.md).

Inherit authentication policy and bind deployment credentials through the existing
nAuth/nService contract. Keep provisioning proof separate from retained runtime
proof; preserve strict shared auth state and Profile grants. See the local contract.

Scoped runtime route admission recognizes `userGroup` and
`serviceAccountUserGroup` as base route classes. These labels do not become JWT
groups or expand permissions. nRouter still enforces the approved module, explicit
action permission, accepted token type and deployment exposure. Administrator and
human-only groups remain ineligible; later deployment policy may narrow the list.

## Preparing an Enterprise-scoped receiver approval

From a project home, run `nodics auth:preview-receiver-approval <environment> <receiver> <selection.json> <new-draft.json>` with a signed Profile administrator access token on stdin. The draft requires an active receiver with a registered first-use validator. Supply `moduleName`, `scopeCode` and the exact business `entries`. For a Pricing bundle entry select Enterprise, Store, price book and phase. A Product entry also selects the exact signed caller and catalogue. Omit tenant from all business inputs.

The command reads the visible Enterprise through Operational Profile’s HTTPS administrative search. The caller Enterprise and business Enterprise must resolve to the same partition. The command passes the resulting technical entries through the existing receiver validator and computes their usual digest. When each entry selects a deployment caller, supply its logical `callerRole` alongside the business fields. The draft uses format 4 and the digest of the complete resolved claims. The receiver revalidates the unique enrolled placement and the digest before writing. A changed instance or ambiguous role requires review. Other business-only drafts use format 3. Both carry the exact partition and policy digests. The signed manifest selects the destination role. At adoption, nAuth resolves each policy module to the same unique logical server for that role within the current project and environment. A locally active module, matching publication and unambiguous deployment topology are required. Nodes of the same logical server share the receiver scope. The private approval retains its physical receiver, actor, tenant, digest and original release. Historical formats 1 and 2 still match their authored physical receiver exactly. Review the new local file through the existing EXPLICIT release process. An operator separately preflights and installs the approved immutable release through nImport.
