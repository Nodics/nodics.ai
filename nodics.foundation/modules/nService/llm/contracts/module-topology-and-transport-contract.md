# Module Topology and Transport Contract

Follow the [employee access and receiver selection path](../../../../../nodics.platform/modules/profile/llm/contracts/identity-access-lifecycle.md#employee-access-and-receiver-selection).
Resolve placement independently of caller identity. Enforce the same business scope locally and remotely.

## Acting identity at dispatch

Apply [principal authority](../../../nSetup/llm/contracts/nodics-principles.md#principal-authority-across-local-and-remote-calls) before choosing local service or HTTPS. The caller must know
whether the operation continues a person's request, executes an independent
system duty or reads public data. Use the existing owner contract to establish
that intent. Routing cannot choose the actor. Do not infer service authority
from a missing bearer or attach a private credential to a public request.

For local execution, preserve the trusted actor and apply the owner's equivalent
operation and record checks. For remote execution, send only the accepted
evidence to the resolved, verified recipient. Keep business input distinct from
authentication context. Never serialize a whole trusted request as a substitute
for a transport contract. Retain explicit receiver requirements for independent
proof. Fail closed on missing evidence, ambiguous placement or denial.
Do not retry with a different credential, publication or local implementation.

## Projecting a remote service request

For each selected caller, retain only its operational service requests. The
owner supplies its actual method and path. A multi-purpose route needs the
owner's permission selector. Compare the effective route on every replica
with the original service contract, including its controller, operation,
service authentication, exposure, configured permission and publication.
Missing, disabled or redirected routes cannot add a duty. An internal-token
route can add a destination without adding a business permission.
Combine duplicate contributions from admitted calls. Sort the resulting module
and permission lists independently by exact code. Preserve the original module
loading sequence and every explicit restriction.
Keep the startup destinations separate. An explicit narrower selection,
Profile denial or revocation still wins.

Project the same ordered module defaults, selected owner contributions and
deployment overrides that the client reads at startup. Define pure service
clients in the calling owner's existing `src/utils/utils.js` utility surface
with [serviceClient](../../src/utils/utils.js). Invoke that builder in the
actual service or controller. Remove the builder with its last consumer.
Never maintain a parallel list in a lifecycle entry, a project or a startup
registry. Reuse the receiver's named route and the client's effective gates.
A client may return a single request or the named methods it dispatches.
For a parameterized route, use the same template with its runtime arguments
omitted. Resolve active providers through owner contributions. Keep customer
values, tokens and payloads out of discovery.

During projection, read only the installed local owner's own client exports.
Never scan source strings, invoke a command, run a lifecycle hook, start a
server or learn authority from traffic. Build only the request identities
reachable in this publication. Confirm the effective service route and the
precise permission selector. Keep recovery reachable independently of new
writes. Startup selection cannot authorize an employee or restore a revocation.

For Workflow, verify the selected action and its effective callback on every
receiver. Only the client that actually consumes a claim can request it through
its own target authority. Check review and scheduled triggers independently.
The callback's inbound permission never becomes a grant to that client.
A claim cannot start a workflow, approve an item or reinstate a revoked grant.

### Client selection and evidence

Use the named receiver API for a fixed service request. A selectable provider
must supply its own named method through the active deployment graph.
Resolve that method in both discovery and dispatch. A request parameter or
configuration URL cannot substitute another operation. Check the same
bounded transport settings before adding a duty and before making the call.

Check each entry point that can reach the client, including recovery. Match
employee routes on every replica with their original permission, role groups
and exposure. This establishes reachability only. The original caller still
needs current permission and the exact Enterprise and resource scope.
Where two clients share a request, keep their admission independent. A
conflicting receiver pin can never be bypassed by selecting another route.

## Enterprise Inventory

Enterprise inventory failures retain the canonical held status. Diagnostics may
identify only fixed startup stages: credential issuance, credential verification,
private-context admission, inventory invocation or inventory validation. Never
log upstream errors, credentials or tenant payloads. A failed diagnostic sink
must not replace the original held status or weaken readiness checks.

Default-only enterprise inventory binds the local request and remote
`x-enterprise-code` header to the enterprise in the verified runtime credential.
Forwarding a bearer token alone is insufficient: Profile independently requires
the request enterprise to match its grant. Keep proof-selected tenant inventory
on its separate bootstrap route. Both lookup paths use the registered Profile
service locally or verified HTTPS remotely. API-key exchange and the resulting
remote inventory request reject an HTTP-only receiver and refuse redirects.
The original enterprise claim and independent provisioning admission still apply.

## Module topology registry

Selected Profile namespace provisioning authenticates in the default tenant;
the target is the protected subject of that admission, not a relabelled proof.
After providers, target Init and identity reconciliation, operational completion
requires genuine target-principal authentication and a current target-enterprise
deployment grant. Retain its token only in the target slot. Native Local binding
derivation belongs to Profile's original setup provenance and preserves explicit
overrides; no default bearer fallback or new credential registry is permitted.
Unselected/default startup retains existing token scope.
`DefaultEnterpriseHandlerService.isEnterpriseRuntimeReady` observes the exact
active mapping, absence of in-flight preparation, actual target retained slot
and current namespace enforcement; it grants no execution authority or token
verification. Recovery qualification/admission remain with Profile. See
[the owner contract](../../../../../nodics.platform/modules/profile/llm/contracts/enterprise-tenant-provisioning.md#selected-subject-completion-and-credential-realm)
and `test/tenantNamespaceHandshakeContract.test.js` for actual provider/issuer
composition and rejection coverage. No target credential registry is introduced.

`DefaultModuleService.classifyTransportFailure` classifies native circuit/network
codes and actual remote HTTP 502/503/504 responses without parsing messages.
`fetch` preserves its bounded `{code,httpStatus?}` evidence as
`metadata.transportFailure` after Nodics error normalization replaces native
codes. Classification is independent of retry policy and authorizes no retry,
circuit bypass or write replay. HTTP business/auth responses take precedence;
generic ERR_SYS_00000/500 or matching English text is not outage evidence.
Consumers may map this evidence to their existing unavailable status, retaining
their own business-conflict and permission checks.

Typed remote HTTP refusals retain response-owned `{code,httpStatus}` as
`metadata.remoteHttpFailure`. Construct it only from the parsed response code
and actual HTTP status before `NodicsError.enrich`; never promote an identically
named response-body metadata field. The installed plain-object utility excludes
native Error objects, so normalization can retain an ERR code while defaulting
its responseCode to 500. Consumers requiring actual HTTP evidence must prefer
this bounded transport snapshot, not error text or the status-definition default.
It contains no message, raw response, credential or exception payload and grants
no retry, authorization or write admission.

### Capability-Owned Domain Refusals

`serviceCommunication.circuitBreaker.domainRefusals` defaults to `{}`. A
capability may contribute a logical-module map of exact error codes to numeric
HTTP 400/404 statuses. nImport contributes only `ERR_IMP_00003: 400` and
`ERR_IMP_00004: 404`. `DefaultModuleService.isExpectedDomainRefusal` requires
actual response-owned `remoteHttpFailure` evidence, the resolved logical module,
and an exact configured code/status match. Missing, malformed, foreign-module
or mismatched declarations retain the ordinary circuit penalty. No error text
or response-body metadata can qualify an exemption.

These responses still reject and increment diagnostic `failures` and
`lastFailureAt`; they grant neither replay nor successful business admission.
Repeated expected refusals do not trip the shared module circuit or erase prior
closed-state transport failures. An admitted half-open probe receiving a declared
domain response closes the transport circuit because the owner answered; the
business operation remains failed. A locally open circuit still rejects before
HTTP dispatch and retains its original recovery deadline. HTTP 401/403, 429,
5xx, network faults and timeouts keep existing penalties and retry rules. No
threshold, timeout or rate limit is raised.

Later layers may remove a declaration with `null` or change the exact owner map,
but must not declare authentication, authorization or rate-limit denials as
domain availability evidence. Do not use blanket 4xx exemptions. Offline
`test/moduleDomainRefusalCircuitContract.test.js` composes actual nService and
nImport configuration, the actual fetch owner, NodicsError and installed object
utilities; only HTTP is stubbed. It covers repeated refusals, fault accumulation,
half-open recovery, spoofed body evidence, mismatches and security/transport
failures. This is not live provider qualification.

Circuit-breaker admission rejection is not a remote transport failure. Preserve
the circuit's failure count and original `openedAt` when no request is admitted;
periodic registration attempts must not postpone recovery indefinitely. At the
configured recovery deadline, successful transport closes the circuit and a real
failed probe starts a new interval. Preserve existing diagnostics, identity,
idempotency and layered `serviceCommunication` policy; do not bypass discovery.

- `DefaultModulesConfigurationService` is the singleton authority for effective
  module, server, and node topology in one runtime process.
- `ModuleConfiguration` remains an independently constructed descriptor type;
  it is not the registry authority.
- Registry refresh must validate into an isolated candidate and replace active
  state atomically. Failed refresh must preserve the last valid registry.
- Later modules customize normalization or descriptor creation through exported
  service members, without restoring a `src/lib` container or parallel state.
- Runtime self-registration must use the router's effective module options to
  exclude `remoteOnly` consumers from local leases, authority claims and data
  package claims. Active-module membership alone does not prove local hosting.

Native business workspaces reuse the concrete module capability builder. `nativeWorkspace` projects the same common navigation fields while replacing the schema target with bounded, non-executable workspace/view keys. Ownership remains the publishing module; registration and BackOffice validation remain mandatory.

## Verified module transport

Dispatch to the service when the current runtime owns the requested authority.
For a remote call requiring verified HTTPS, use the configured HTTPS host and
port during static resolution. For a registered owner, use its advertised
`httpsEndpoint` or its primary endpoint if the primary already uses HTTPS.
The secure address comes from the selected runtime, including its module prefix.
If the registry selects an HTTP-only lease, refuse before sending credentials.
Preserve authority selection, certificate verification and redirect refusal.

Provisioning inventory and binding, its API-key credential exchange, Profile
private Communication and coupon proof calls, Digital coupon reminder delivery,
Product listing intent and Store placement reads, and remote Communication
source eligibility use this rule. These callers require verified HTTPS in
their service contracts. Operations requiring independent receiver admission
continue through their authenticated API. Source eligibility can use its local
service when the current runtime owns the requested authority.

The deployment selects any required connection and supplies listener and trust
inputs through the existing infrastructure. Receiver permissions, private
capture qualification and feature enablement remain separate.

## Runtime-local mechanics and functional owners

The existing owner package metadata may declare
`nodics.runtime.ownership: "runtimeLocal"`. Callable modules may omit the declaration
and use functional scope. After canonical schema materialization, a non-callable
registration with any schema/service claims must declare ownership explicitly in
trusted installed metadata. Missing classification rejects outgoing registration
and final admission; neither wire scope nor generic `owns` labels can satisfy it.
This keeps metadata-only planning consistent with actual authority without loading
foreign schemas under another runtime configuration. Explicit `functional` additionally declares
service-only authority even without HTTP/schema claims. Explicit `sourceOnly`
identifies a reviewed local helper and rejects any callable or persisted claims;
other values reject. The registration agent's `getModuleOwnershipScope(moduleName,
sourceModule?)` reads trusted source metadata, never the incoming lease's scope.
`getModuleOwnershipKey(coordinates, registration, sourceModule?)` uses project,
environment, module and explicit publication; runtime-local keys additionally
include the logical server. Optional source descriptors are internal loader input,
not HTTP arguments. Missing source cannot grant a runtime-local exception.

System, Token, Validator, Import, Export, Search engine mechanics and Publication
execution declare runtime-local responsibility in their own package/AGENTS files.
Their APIs and schema/service claims remain registered. Functional Product, Wallet,
Discovery and other owners are not exempted by package group, schema count or role
name. Remote-only loaded consumers remain excluded from local registration.

BackOffice applies the same trusted distinction to its atomic module and schema
claim collision checks. Runtime-local remote resolution requires an explicit
logical target server; lease freshness must not pick a different runtime's health,
configuration or installation history. This classification changes neither signed
module grants nor physical database namespaces. Source dependency loading and
qualified DefaultModuleService remote invocation retain their existing owners.


The callable system owner may attach its nSystem Local reset policy digest to
the authenticated lease. BackOffice uses it alongside the expected nConfig
placement and owner preflight. Use the existing registry endpoint builder for
that operation with exact lease pins, one attempt and redirects disabled.

## Canonical target authority

DMS `normalizeTargetAuthority` is the single selector validator reused by the
registry resolver. A supplied selector must contain explicit publication STAGED,
ONLINE or OPERATIONAL and may contain bounded environment/server/node pins only.
String roles, code fields, nested runtimeRole, null, empty selectors and unknown
fields reject. Omission means no supplied selector; it is not equivalent to an
invalid selector. Runtime role codes remain descriptive lease metadata only.
Validate before local/remote selection and even when no registry candidates exist.
BackOffice delegates to this same canonical resolver when no layered resolver is
present; it never falls back to filtering only by module and newest timestamp.
Diagnostics expose targetPublication, not a target role authority.

Before a matching registry lease is available, a typed invocation without a
connection uses the installed nConfig activation graph. Resolve one logical
module owner in the requested publication and honor explicit environment,
server and node pins. Runtime-local modules require an explicit server. A
selected server's declared connections and endpoint supply its route, and the
installed module supplies its API prefix. Reject absent or ambiguous placement,
contradictory pins and reserved connections before dispatch. A connection
recognized by the installed graph must belong to the selected peer. Existing
explicit connections outside the local graph remain supported for unpinned
compatibility calls. The typed static projection does not grant admission,
refresh a lease or authorize any fallback after a failed HTTP request.

Some capabilities use the logical module itself as their named client. Their
owner calls `getModuleClientTarget` with the fixed receiver and effective
transport settings. With an omitted `connectionName`, the outgoing descriptor
still includes the module name. This preserves a named client’s configured
endpoint and its preference among matching observed leases. A reviewed override
selects the supplied client. An invalid explicit value fails owner validation.
Capabilities that select the deployment receiver directly continue to let
nService resolve the typed peer without a named client.


Registration ownership discovery is operation-scoped. nService's
`createOwnershipSourceResolver()` prefers loaded descriptors and lazily creates
one canonical nConfig installed-source snapshot for all missing descriptors in
one single registration or validated batch, including atomic-store retries.
BackOffice binds batch child requests privately and releases the binding when
each child settles; request fields cannot select a resolver. Later operations
create fresh snapshots. Discovery errors remain failures for that operation.
Never cache grants, lease snapshots, admission decisions or source descriptors
globally. Every retry still checks current atomic lease entries and exact
project/environment/publication/logical-server boundaries. Runtime-local and
source-only classification, duplicate/missing source checks and signed module
scope remain unchanged.
