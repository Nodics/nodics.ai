# nRouter

Secured requests in selected tenant-provisioning deployments await nService's
exact enterprise preparation after route admission and before dispatch. This
keeps first use of a new tenant independent of a server restart without adding
router-owned provisioning or authorization. Failure and unselected-deployment
coverage lives in `test/liveTenantPipelineContract.test.js`.

nRouter owns Nodics route metadata, generated CRUD routes, API exposure, request context, route registration, and HTTP governance.

## Responsibility

This module turns backend-owned route definitions into effective runtime APIs with explicit method, controller, operation, security, access group, and generated-route behavior.

Server-authored routes may declare `jsonBodyLimit` for bounded larger JSON
intake. The override applies only to that route; runtime parser defaults and
other routes remain unchanged.

Backend HTTPS URLs use the selected runtime or node's secure host and port.
See [backend HTTPS listeners](llm/contracts/routing-governance-contracts.md#backend-https-listeners)
for deployment key, certificate and trust inputs.

## Developer Notes

HTTP application startup and the registered JSON and text parsers require the
HTTP hardening service. Its effective policy supplies parser options for the
application and routes. Missing service wiring stops registration.

- Sensitive routes use owner-authored `requestPrivacy: { sensitive: true }`.
  See the [capture and exact-entry contract](llm/contracts/request-capture-privacy-contract.md).
  Deployment qualification remains closed by default; static source is not
  installed APM/custom-sink qualification.

- Declare routes through backend configuration or generated model contracts.
- Explicit module-owned routes bind before schema-generated routes and shared
  parameterized fallbacks. This keeps an owned path such as
  `/participants/search` from being intercepted by `/:indexName/search`.
- Keep authentication, permission, tenant, and request-context behavior explicit.
- Generated OpenAPI preserves route `apiExposure` under each operation's
  `x-nodics` metadata. Resolve that category against the selected runtime's
  exposure configuration and apply authentication/schema checks before claiming
  access. Untagged generated routes do not inherit another route's category.
- Adjust HTTP proxy trust at the receiver when it sits behind a trusted proxy.
  Rate limiting uses the address resolved by Express. A receiver can select an
  alternate identity header forwarded by its trusted proxy.
- Use project-layer route overrides for customer-specific policy changes.
- Do not make Axis or Nexus the authority for API availability.
- Keep module route keys relative to the framework base path
  `/<contextRoot>/<modulePrefix>/<apiVersion>`. A route key should describe the
  resource or capability, not the caller audience or UI shell. For example, use
  `/carts/:cartCode`, `/products/:productCode`, and `/promotions/preview`
  instead of `/customer/carts/:cartCode`, `/customer/products/:productCode`, or
  `/backoffice/promotions/preview`.
- Treat access as route metadata and runtime policy: use `secured`,
  `authTokenTypes`, `accessGroups`, `permission`, `permissionConfig`,
  `apiExposure`, and token/session ownership checks rather than URL prefixes.

## Documentation

Deep documentation lives in:

- `nodics.foundation/modules/nRouter/data/docs-v001/records/documentation/routerDocumentationRelease002ComponentData.js`

## Verification

Run router and API-governance contract tests when behavior changes, then run:

```bash
npm --prefix nodics.docs test
npm run quality:docs
```

## Selective schema routes

Enabled schemas can select `router.groups: { schemaOperations: true }` to expose
canonical metadata, bounded search and mutation contracts without broad query/by-ID
routes. Empty groups select none; keyed false removes inheritance; malformed or
unknown groups reject configuration. Omitting groups retains full defaults.
Runtime activation and OpenAPI use the same selector. Grouped mutations carry
`schemaGoverned` so generated controllers enforce selected-record identity and
schema operations. Module HTTP activation remains independently configured.

Schema-owner boundary tests reuse `test/helpers/schemaExposure.cjs` with explicit
owner fixtures. Its isolated route matrix covers disablement and invalid groups;
it does not replace live authorization or generated-service acceptance. See the
[test contract](llm/contracts/README.md#schema-exposure-tests).

Register listener cleanup before opening ports. Await all bind results; a
sibling failure closes listeners that succeeded. Missing HTTP configuration
rejects startup through the normal lifecycle. Open HTTPS only when its port is
explicitly configured. Preserve the original bind error after cleanup.

OpenAPI generation resolves the selected project environment and server through the
existing runtime metadata owner. It loads schema/router metadata without invoking
application service initialization hooks: static generation must not start runtime
resources or require operational API-key proof. Runtime startup retains all of its
credential checks. Components describe fields declared in the API schema. A nullable date, string or object retains its type. Persistence inheritance supplies additional fields to the database model and grants no additional API visibility. Persisted-schema reads remain an explicit generation option. The generator borrows an admitted Native default connection when available. Otherwise the database owner opens just the temporary master and awaits cleanup. If the optional read or cleanup fails, the contract uses file schemas and emits a credential-safe warning.

Route-category defaults belong to this capability; deployments supply only intentional overrides. Previously unknown owner categories can use `inheritUnknown: true` to preserve an existing unknown-category denial while declaring ownership.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](llm/contracts/README.md#capability-owned-exposure-defaults).

OpenAPI options retain the canonical environment/server returned by nTooling runtime metadata resolution, including short aliases. Resolve before populating runtime E/S arguments; never pass an unresolved alias into nConfig. Invalid selected servers must fail rather than fall back to a different graph.

Outbound module URLs use the existing discovered package `prefix`, matching route registration. Keep logical module identity and connection aliases unchanged; discover a remote capability source when its API prefix differs from its name.

CORS header baselines remain framework-owned. Deployments use `allowedHeaderOverrides` and `exposedHeaderOverrides` boolean maps for additions/removals; header changes do not enable CORS or authorize origins. See the [HTTP boundary contract](llm/contracts/README.md#http-boundary-defaults).

Construct browser origins from explicit CORS security endpoints through nRouter's
`originDefaults`, `originEndpoints` and `originEndpointOverrides`; inherit HTTP
and localhost defaults and select sources through existing nConfig layering.
Keep frontend identity restrictions stable across address changes. See the
[origin construction contract](llm/contracts/README.md#configured-browser-origin-construction)
and [configuration examples](llm/examples/README.md#configure-browser-origins).

Each Express application receives the common router hooks before its module hooks. A dedicated module listener inherits the same request privacy, HTTP middleware and parser configuration as the consolidated listener, including when its module contributes no hooks. Modules sharing one Express application share one installation of the common hooks.

A router owner with no Express middleware exports an empty object from `src/router/appConfig.js`. A later layer can supply only the hooks it implements under `default` or the registered module name. nRouter invokes `initProperties`, `initSession`, `initLogger`, `initCache`, `initBodyParser`, `initHeaders`, `initErrorRoutes`, and `initExtras` in that order. Define API paths and admission in `src/router/routers.js`.

nRouter supplies the shared CORS policy. Axis, Nexus and other applications
define their addresses under their own `originEndpointDefaults`. The
deployment graph derives admission from activated applications and their
locally owned receivers. Use an explicit boolean override or endpoint on a
receiver for an intentional difference. Runtime denials follow the effective
address. For a storefront that needs individual public operations, its receiver
can name the existing `group.operation` route keys in `publicRoutes`. The
mounted receiver supplies the method, path and exposure for actual requests and
browser preflights. All other routes remain closed to that origin.

Outbound routing resolves package API prefixes for explicitly declared remote
modules through existing metadata-only source discovery when they are not loaded
locally. This does not activate the target or grant service access.

## Public JSON transfer

The existing JSON response handler negotiates gzip for admitted, public GET success responses between 1 KiB and 8 MiB. Standard enablement, size bounds and compression level belong to `responseHandler.publicJsonCompression` in nRouter; projects supply only intentional overrides. Authenticated, cookie-bearing, sensitive, error, non-JSON and no-transform responses are excluded. Compression failure returns identical ordinary JSON; it never retries a domain operation or changes publication, access or cache authority. See `test/publicJsonCompressionContract.test.js` for successful, excluded and recovery cases.

Browser clients may revalidate published resources with `If-None-Match`; nRouter includes this standard header in its Framework CORS default and exposes `ETag`. Origin admission and owner authorization remain unchanged. Later deployments can remove it through `allowedHeaderOverrides` without copying the baseline header list.


Route help is available on admitted routes with a help definition through `?help`. Its default method and same-origin URL come from the registered route, including the receiver’s context root, API version and schema alias. Set an explicit `help.url` or `help.method` for a different example. To illustrate path and query values on the selected route, supply `example` on the corresponding public `help.parameters` entries. The existing help message, access information and body examples remain part of the response.
