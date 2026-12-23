# nRouter AI Contracts

Follow the [employee access and receiver selection path](../../../../../nodics.platform/modules/profile/llm/contracts/identity-access-lifecycle.md#employee-access-and-receiver-selection).
Exposure, actor permission and owner authorization each answer a different question.

This folder contains module-specific AI/developer contracts for `nodics.foundation/modules/nRouter`.

Use these files for rules that are more specific than root `AGENTS.md` and the module `AGENTS.md`, especially extension boundaries, override expectations, testing rules, security constraints, and generated-artifact responsibilities.

## Schema Exposure Tests

Schema owners reuse `test/helpers/schemaExposure.cjs` for the common selective
route-projection matrix. Fixtures and explicit exposed/service-only decisions
remain with the schema owner. The harness opens no listeners, performs no
persistence and restores caller globals and string helpers on success/failure.
`schemaRouteGroupContract.test.js` validates it with independent fixtures.
Projection checks complement, rather than replace, authorization, schema access
policy and effective-runtime generation tests. Keep invariant checks here instead
of duplicating the router harness into every functional module.

## Configurable route permissions

A server-authored route may declare `jsonBodyLimit` for a bounded JSON intake
that requires a different limit from the runtime default. The JSON handler
copies the default parser options before applying this route-only limit;
other routes and URL-encoded intake retain their existing restrictions.
Never derive this limit from request bodies, headers or query parameters.

- Prefer `permissionConfig` for route action permissions that projects,
  environments, servers, nodes, or tenants may customize.
- `permissionConfig` values must resolve through layered `properties.js` or
  runtime governance. Literal `permission` values are acceptable only for
  non-negotiable platform constants.
- Resolve every declared permission path in the authenticated tenant's effective
  properties when this receiver hosts that tenant. Missing or malformed
  requirements deny the route. An unhosted forwarding receiver uses its
  deployment requirements. A signed runtime caller must also satisfy the
  receiver's deployment requirement for the same route.
- Tests for secured routes should assert the configuration path when a route
  uses configurable permission metadata.

## Token-type boundaries

Principal authority comes from authenticated claims or persisted hydrated group
records. The router does not add permissions or parent groups from migration
`groupTargets` or route `groupPermissions`. Configuration selects the route's
required permission, not the caller's grants. Removing persisted permissions or
parent relationships must remain effective even while old configuration exists.
Runtime-bound tokens retain their explicit module/permission ceilings. Trusted
system contexts retain their explicit grants; a system marker alone grants none.
See `test/routeActionAuthorization.test.js` for persisted-parent removal,
inactive-parent, configuration-fallback denial and system-claim regressions.

A human command hint needs the original human access token context, matching
tenant and Enterprise, and admission under both the owner declaration and
the active receiver route. Respect route alternatives, group membership,
token type and exposure. For a remote hint every selected node must agree.
Withhold the hint if a node or its permission binding cannot be resolved.
The command owner still authorizes the actual request and checks revocation.

OpenAPI projects the effective route declarations. Public operations explicitly
set `security: []` so they do not inherit document-wide authentication. Their
permission labels describe the catalogue and grant no access. Preserve both string and object `apiExposure` values in
operation `x-nodics` metadata. Keep absence distinct from an explicit category;
never infer a Workbench, public or internal category from a schema or URL.
Duplicate method/path declarations with different exposure metadata must fail
generation rather than silently choose one security contract. Category presence
does not prove it is enabled or that the current principal can use the route.
Runtime exposure and permission checks remain in the existing request owners.

- Use `authTokenTypes: ['service']` for module-to-module routes that must reject
  human access tokens and API-key identities.
- Token-type acceptance is enforced independently from access groups and
  permissions; do not use a permission grant as a substitute for token type.
- Leave `authTokenTypes` absent only when the route intentionally supports the
  normal authenticated credential types.

## Resource-oriented route keys

- `nRouter` exposes configured routes as
  `/<contextRoot>/<modulePrefix>/<apiVersion><route.key>`. Because the module
  prefix is already part of the public URL, `route.key` must start with the
  resource, schema, or capability owned by that module.
- Do not place human audience, client shell, or access-channel markers such as
  `/customer`, `/employee`, `/operator`, or `/backoffice` at the start of a
  module route key. These terms are not ownership boundaries and create stale
  coupling when the same capability is used by storefronts, Axis, employees,
  service agents, automation, or integrations.
- Encode audience/security through `secured`, `authTokenTypes`, `accessGroups`,
  `permission`, `permissionConfig`, `apiExposure`, request context, and
  token/session ownership checks.
- Acceptable examples: `/carts`, `/carts/:cartCode`, `/products/discovery`,
  `/products/:productCode`, `/promotions/preview`, `/promotions/:promotionCode/approve`.
- Avoid examples: `/customer/carts`, `/customer/products/:productCode`,
  `/operator/products/publication/search`, `/backoffice/promotions/drafts`.

## Route registration precedence

Explicit routes declared by the owning module bind before schema-generated
routes. Shared common routes with parameter segments bind last and act only as
fallbacks. For example, `POST /participants/search` must reach Profile's
participant-directory controller even when nSearch also contributes
`POST /:indexName/search` to the same runtime.

Keep this precedence in nRouter. Do not rename an owned resource route, disable
a reusable fallback, or add a customer override to work around registration
order. A route-precedence change requires a focused registration-order test and
a fresh-runtime API probe because an already running Express stack retains its
original binding order.

OpenAPI can report multiple names for one route when the method and path reach
the same controller or special handler and operation. The admission rules,
caller, privacy, parser, response and cache choices must also agree. A shared
help message describes the route and cannot establish that equivalence.

## HTTP boundary defaults

The receiver's Express proxy trust policy determines the address used for rate
limiting. A selected alternate identity header is accepted only from a trusted
immediate proxy. Express resolves the forwarded address across trusted hops.
`servers.options` supplies the default context root and endpoint hosts. The
concrete `servers.default` paths remain available to bindings and support an
explicit listener override.

`httpHardening.cors.allowedHeaderOverrides` and `exposedHeaderOverrides` default
to empty maps. A true entry includes a header; false removes it from the resolved
baseline. Matching against baseline names is case-insensitive. Use the same key
spelling across layers: conflicting case variants reject rather than guessing
merge order. Invalid token names, non-boolean choices and non-map values reject
in the owning CORS consumer. The baseline arrays remain supported for intentional
complete selections; ordinary nConfig array semantics do not change.

Only the declared differences belong in deployment properties. Header additions
never grant origin access, enable CORS, allow credentials or bypass request
authorization. Empty overrides inherit; use explicit map replacement to clear
inherited overrides, and keyed false to remove a previously included header.
Test permitted/disallowed origins, later additions/removals, malformed input and
unchanged source declarations. See `test/httpHardeningContract.test.js`.


- nRouter enables CORS with empty origin collections. Only eligible applications and receivers supply derived origins. A receiving deployment may add an exact endpoint or deny an origin. Never use wildcard origins with credentials.
- Because layered origin arrays may merge, use server-layer `deniedOrigins` to
  subtract inherited origins. Explicit denial always takes precedence.
- Default API responses to the standard CSP/clickjacking/nosniff/referrer
  headers and `Cache-Control: no-store`; a capability may replace caching only
  through an explicit response contract.
- Keep JSON parsing strict and bounded. Larger route-specific payloads require
  a named body-parser handler and a configured maximum.
- Internal module routes require service-token metadata even when browser CORS
  would already block a caller; origin policy is not authentication.

## Principal and owner admission

Apply [principal authority](../../../nSetup/llm/contracts/nodics-principles.md#principal-authority-across-local-and-remote-calls) independently of route visibility. Validate one accepted
credential, its current scope and the required operation permission before
dispatch. Preserve the owner check for target records, Enterprise, resolved
tenant, publication, state and any required review. Full access does not turn a
customer-only self-service operation into an administrator command. A trusted
service caller still needs authority for the specific effect. A module claim
may constrain delivery but cannot replace an action permission. Local entry
points must reach equivalent owner authorization without fabricating an HTTP
request or trusting client-supplied claims.

### One decision per admission

Use a single synchronous grant read for the group and action checks on the
same request. An owner needing both current grants and full Platform access
can use `getAuthorizationView(request)`. Still check the operation's own duty,
Enterprise, target and state. An explicit empty grant list stays empty.

Never accept a precomputed view from the request or attach one to a token,
session or request. Recheck after asynchronous work, a change of subject,
staff resolution or a new command. Keep the independent group, permission
and Platform predicates available for callers checking one condition.

## Deployment-bound service access

Runtime-bound credentials require receiver admission. The normal check names
the requested module. The existing owner-verified caller exception applies only
to its exact protected internal operation and still requires independent actor
and permission checks. Route eligibility uses the configured
`authSecurity.internalToken.runtimeAccessGroups` while restricted groups and `authTokenTypes` continue to
limit eligible routes. Issued runtime JWTs contain no identity groups; nRouter
must not hydrate group permissions for them. Every declared action is mandatory. A missing or empty resolved permission list
denies the request. Token class, permitted group, action and owner scope are
independent checks. API key scopes belong to key authentication. A runtime
principal cannot inherit an employee grant or claim platform full access.
Generated record and Search operations distinguish schema reads, writes and
index maintenance. The record owner still enforces tenant and Enterprise scope.
Liveness and token verification confer no business permission. Do not use this mechanism to
bypass a domain's principal-type, tenant, ownership or mutation checks.

OpenAPI generation resolves the selected project environment and server through the
existing runtime metadata owner. It loads schema/router metadata without invoking
application service initialization hooks: static generation must not start runtime
resources or require operational API-key proof. Runtime startup retains all of its
credential checks. Persisted-schema reads remain an explicit generation option.

## Capability-owned exposure defaults

An owner with a category policy declares it under `apiExposure.categories.<category>`. A secured route that only inherits the common default can instead declare `apiExposure: { category, requireAdmission: false }` on its own definition. HTTP and co-located dispatch pass the effective route to nRouter. This replaces an empty registration only on that matching route. Explicit policies win. An unknown category, a detached string lookup or an admission-required operation cannot use this exception. An omitted `enabled` inherits nRouter's common `apiExposure.default.enabled`; an explicit boolean overrides that default. Loading another functional group must not be needed to declare the category. nRouter owns enforcement and the common `schemaApi` policy; category enablement never replaces authentication, token type, permission, tenant, runtime-role or record authorization.

The framework common default is enabled. Unknown categories inherit that default unless `apiExposure.unknown.enabled` explicitly overrides it. Missing or nonboolean effective enablement is denied; an explicit category denial cannot be undone by the common default. Deployment/node/tenant overrides remain authoritative. Declare customer categories in their actual customer capability even when inheriting the default. Do not copy every category into each project, infer categories from URLs, or change exposure when merely selecting internal provider/knowledge modules. Exposure is route availability, not permission to import, initialize or publish data.

A capability that previously used an unknown category can declare the complete
neutral policy `{ inheritUnknown: true }` in its own category default. nRouter
validates this boolean and inherits `apiExposure.unknown.enabled` when present,
otherwise the common default. This prevents ownership registration from silently
bypassing an existing unknown-category denial. An explicit category `enabled`
boolean remains authoritative; invalid explicit values deny rather than fall
through. Ordinary declared categories without neutral inheritance keep their
existing common-default behavior. This declaration never grants service tokens,
permissions, source access or execution qualification.

A capability can declare a route with
`apiExposure: { category, requireAdmission: true }`. For this route nRouter
requires a declared category with explicit enablement or an exact receiver
selection from the category owner's `receiverSelectable: true` declaration.
Absent and neutral categories fail closed regardless of the common and unknown
defaults. An existing compatibility switch may be read only through the
owner's `compatibilityEnabledConfig` path. An explicit category value wins,
then any configured compatibility value, then exact receiver selection.
Direct service callers that need the same admission use the same nRouter check
with `requireAdmission: true`. The exposure gate runs before special handlers.

A standard Framework composition can select a bounded set of owner-declared
receiver categories through existing nConfig metadata bindings. Base Commerce
selects its five named source and authoring categories in the semantic Staged
publication context. An unselected category remains closed even when its
owner is loaded. A deployment can deny any selected category independently.

Keep standard admissions and read-only delivery denials in the owning Framework
composition. A private surface whose receiver remains a deployment decision can
use an exact owner path in the server's existing
`nodics.runtimeConfigurationContributions`. Apply the same nRouter decision in
status, qualification and request paths when they describe that surface.
Retain authentication, permissions and governed operation checks separately.

OpenAPI options retain the canonical environment/server returned by nTooling runtime metadata resolution, including short aliases. Resolve before populating runtime E/S arguments; never pass an unresolved alias into nConfig. Invalid selected servers must fail rather than fall back to a different graph.

Outbound module URLs use the existing discovered package `prefix`, matching route registration. Keep logical module identity and connection aliases unchanged; discover a remote capability source when its API prefix differs from its name.


## Configured browser-origin construction

nRouter owns `httpHardening.cors.originDefaults` (`protocol: 'http'`,
`host: 'localhost'`), enabled CORS, and empty endpoint and override collections.
Later layers may disable or extend this policy. Changing endpoints or headers
does not override explicit disablement.
No request Host/Origin/forwarded header, bound listener, frontend workspace scan,
DNS result or running-process inspection can create an allowed endpoint.
The configured sources are browser-facing frontend addresses, including the
published port seen through a proxy or container mapping.

`originEndpoints` accepts either a map keyed by frontend code or an array of
objects with unique `code` values. A value is an exact HTTP(S) origin URL or an
object with an integer `port` in 1..65535 and optional `host`/`protocol` overrides.
Structured values inherit `originDefaults`; a full URL already supplies its own
host, protocol and port. Standard ports normalize to an origin without a port.
Wildcards, unspecified bind addresses, credentials, paths, query strings,
fragments and malformed endpoints reject. Explicit legacy origin lists retain
their existing matching behavior; the strict construction contract applies to
configured endpoint sources.

Explicit `originEndpoints` entries are included by default. Axis, Nexus, Apparel and eWaste contribute their browser endpoint definitions
through their owning module properties. Each application declares browser-facing
module/publication receivers under `nodics.storefrontCors` in its package
metadata. Use `endpointCodes` for an untyped list or set `frontend` with an exact
`packageName` and `endpoints.browser` and optional `endpoints.telegram` codes.
These forms are exclusive and endpoint codes stay unique. The frontend roles
identify the existing owner endpoint definitions for launch and link consumers.
The receiver list determines admission. A receiver may declare a bounded
`publicRoutes` list of exact `group.operation` keys from that module's router
definitions. nRouter resolves the active local owner through the deployment
graph. For each browser request and preflight it matches the requested method
and path against the listener's mounted routes in dispatch order. The selected
operation must be public, active, and admitted by its current exposure category.
Unlisted operations remain closed, including others in the same public category.
An explicit endpoint or origin denial closes the scoped operations as well.
Nexus uses this contract for its two public Engagement reads and two submissions. An application can use the reusable receiver list of an
exact installed `receiverOwner`. The administration experience can alternatively
declare `registeredReceivers: true` to use local module ownership and the same
`nodics.runtime.router` metadata as the BackOffice client-callable registrations.

nConfig provides its existing validated deployment graph at startup, after
layering properties. nRouter selects locally deployed application capabilities,
explicitly selected application groups, and application groups directly adopted
by active data packs. A group inherited through another accelerator does not
activate its browser origin. A named receiver must locally own the declared API
and match its publication. A receiver marked `localOwner: true` also requires
the application selection on that receiver. For registry-routed Axis operations,
the receiver needs a locally owned routable functional module or a routable
runtime-local module. An omitted application contributes no derived origins.
Live registry leases and frontend process state provide no admission authority.

nRouter resolves the selected owner's endpoint values through nConfig’s
[named module reference](../../../nConfig/llm/contracts/configuration-inheritance-contract.md#declarative-property-bindings)
and applies layered address differences. A receiver can use that same binding in
`originEndpoints` to select a deliberate additional origin. An explicit
`originEndpoints` entry takes precedence over the default for its code.

A known code mapped to false in `originEndpointOverrides` denies its effective
address and follows it as the host or port changes. Explicit `deniedOrigins` entries
continue to win. Unknown codes, non-boolean overrides, duplicate codes and invalid
collection shapes reject. Explicit `allowedOrigins` entries remain additive.
Partners can extend a normally inherited definition in `originEndpointDefaults`.
For a referenced endpoint, override the changed fields of that `originEndpoints`
entry in a later layer. A new code may use a full origin such as
`https://shop.customer.example`.

The development port bindings are shared deployment inputs. Start the backend and
the storefront with the same `VITE_AGORA_APPAREL_PORT` or `VITE_CIRCA_PORT` input for
the chosen app. The viewer-facing origin may differ from the local listener
through an explicitly configured proxy. Storefront repositories carry a generated
copy of their public binding for standalone Vite launch. The frontend workspace
can regenerate or check those copies from the owner definition.

Inherit the standard origins and declare differences through the existing layered
`httpHardening.cors` policy. Runtime-specific application restrictions belong in
the customer server properties, not framework runtime-role profiles. For example,
a deployment that excludes Nexus sets only
`httpHardening.cors.originEndpointOverrides.nexus: false`. Preserve that explicit
denial when regrouping modules; neither a module dependency nor a runtime role
label supplies or removes browser authorization.
Never derive API trust or CORS enablement from frontend lifecycle configuration.
A frontend repository, process or health response is not required for backend
startup, readiness or API acceptance. Frontends own rendering, outage/retry UI,
and UI tests. Backend browser-session/CORS tests send HTTP requests directly.

Use nConfig `replace` to replace authored endpoint collections or inherited lists
and overrides. Use `keyed` with key `code` for array endpoints. Use a keyed
`false` override to withdraw a metadata-derived admission from one receiver.
An override whose code has neither an explicit entry nor a known owner
definition rejects.

Validation lives in `test/httpHardeningContract.test.js`: defaults/closure,
Local ports, custom HTTPS hosts, port changes, negative frontend selection,
explicit-origin compatibility, empty collections, normalization, malformed
rejection, independent declarations and initialization rejection. This capability
changes browser reachability only; request authorization remains independently
enforced by the route/authentication owners.

Axis and Nexus supply owner-defined endpoint defaults. An active application and an eligible receiver derive admission from the deployment graph. Environment properties can
override a shared endpoint address. The receiving server owns deliberate
additional admissions and denials. Route authorization remains independent of
the exact browser-origin allowlist.

## Backend HTTPS listeners

Reuse the selected module, runtime and node endpoint metadata for HTTPS URLs.
Select the HTTPS host and port together with the same context root and discovered
package prefix used when mounting the API. When nRouter terminates TLS, supply
the private key and certificate chain as absolute paths through
`NODICS_HTTPS_KEY_FILE` and `NODICS_HTTPS_CERT_FILE`. nRouter binds these
inputs under `servers.options.tls`. With both paths absent, nRouter starts its
HTTP listener. A partial or unreadable pair fails startup. The listener must
be bound before its API URL can be advertised to the runtime registry. Peers
must trust the issuing certificate, including when a private local certificate
requires a process-level `NODE_EXTRA_CA_CERTS` bundle.

A browser endpoint that uses the same launch certificate may select
`useLaunchTls: true` alongside its existing host and port. nRouter uses
HTTPS for that exact origin when both launch paths are configured. An explicit
endpoint protocol wins. Other endpoint selections retain their protocol and
admission policy. Browser TLS readiness and certificate trust are verified on
the actual browser-facing listener.

## Public JSON transfer

The existing JSON response handler negotiates gzip for admitted, public GET success responses between 1 KiB and 8 MiB. Standard enablement, size bounds and compression level belong to `responseHandler.publicJsonCompression` in nRouter; projects supply only intentional overrides. Authenticated, cookie-bearing, sensitive, error, non-JSON and no-transform responses are excluded. Compression failure returns identical ordinary JSON; it never retries a domain operation or changes publication, access or cache authority. See `test/publicJsonCompressionContract.test.js` for successful, excluded and recovery cases.

The request handler passes its trusted registered route as the fourth success-handler argument. Omitted metadata fails closed for compression. Size/level policy is validated before allocation; invalid policy preserves ordinary JSON. Accept-Encoding negotiation honors gzip exclusions and identity preference, and Vary preserves prior headers. Existing content encodings, Set-Cookie, range responses and private request capture contexts are never compressed by this path. Framework tests use a real HTTP listener and verify decompressed JSON byte semantics and transport-failure fallback; Native acceptance separately records the installed response.

## Publication lifecycle hints

For an employee hint bound to an owner operation, use `allowsReceiverCommand`
with the selected server. Match the lifecycle action against the owner route
and check exposure and admission for every node with the same employee.
Deny the hint on missing or inconsistent evidence. Discovery grants no rights.
The receiving route must authenticate and authorize each request again.

## Signed identity across routes and local calls

When both spellings of the signed tenant or Enterprise are present, they must agree.
Reject a conflict before returning permissions, including wildcard access. Keep a
separately authorized operation target distinct from the employee's own Enterprise.
Use nAuth's existing service-group exclusion for both current and retained groups,
including after a configured rename. An explicit empty permission set ends inheritance.
