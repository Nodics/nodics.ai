# nController

Generic authoring follows effective schema publication metadata and the existing
runtime role: publishable sources are Staged-only; publication projections and
receipts are read-only to Workbench/generated HTTP CRUD. Owning publication and
approved import services retain their governed paths. Project customization and
failure cases are documented in
`nodics.foundation/modules/nDatabase/database/llm/contracts/schema-authoring-authority.md`
and the canonical Foundation schema-data-modeling guide.

`nController` owns the HTTP/controller boundary between routers and facades.

Controllers translate inbound request data into Nodics request context and call
facade contracts. They should not own persistence, tenant lookup shortcuts, or
business behavior that belongs in services or facades.

## Ownership

Controllers should:

- normalize request params, headers, query, and body;
- preserve tenant, enterprise, principal, and trace context;
- call facade contracts;
- return platform-standard responses;
- keep route behavior overrideable by later modules.

## Extension Contract

Project modules may add or replace controllers through layered modules. New or
changed controllers must document the route contract, facade dependency,
security expectation, tenant/request context behavior, and tests for positive,
negative, access-control, and override scenarios.

## Capability

`nController` provides:

- generated controller templates for schema CRUD routes;
- generated controller artifacts under `src/controller/gen`;
- controllers for cache, log and ping, plus delegation to service-owned validator and interceptor refresh extensions;
- request mapping from HTTP params, headers, query, and body into Nodics request objects;
- callback and promise-style controller execution support;
- utility, enum, and status extension slots;
- focused request-mapping tests.

Generated controllers translate route input into facade calls. They should not own business logic or persistence details.

## Runtime Flow

1. A router definition selects a controller and operation.
2. The controller reads `request.httpRequest` params, headers, body, and query.
3. The controller normalizes request fields such as `query`, `model`, `models`, `ids`, `codes`, `options`, or `searchOptions`.
4. The controller delegates to the owning facade.
5. The facade/service/pipeline layers own business behavior and data mutation.
6. The controller returns the promise result or invokes the callback used by the router runtime.

## Extension Path

Project modules may contribute controller overrides under `src/controller`. Use this layer when the change is about request mapping or transport adaptation. Put orchestration in facades and business behavior in services.

When adding a controller:

- document the route contract;
- preserve tenant, enterprise, auth, and correlation context;
- validate required params before delegation;
- return standard Nodics response/error envelopes;
- add route/controller request-mapping tests;
- update generated context after changes.

## Generated schema request safety

Generated read/update/remove envelopes now map only declared query/model/list/
search inputs and boolean `recursive`/`returnModified` options. Bodies cannot
replace secured principal, tenant, enterprise, module, trace, headers or
transaction context. Create/update model filtering delegates to the existing
nDatabase schema utility; original managed revisions remain available to CAS.

Mutations resolve active schema aliases and check the compiled schema's Staged,
read-only, business-create and explicit operation rules before mapping input.
Validated idempotency headers are forwarded without claiming durable replay.
The existing generic query/bulk APIs and outer response envelopes remain.
Consumers needing a persisted update record request `returnModified: true`.

Rebuild generated controllers when adopting this template change, then restart
selected runtimes through the normal process. Review former Workbench mutation
helper overrides and migrate them to `DefaultSchemaUtilityService`. Verify
`nDatabase/database/test/generatedMutationParityContract.test.js` alongside
schema access, concurrency, authoring, references and domain setup tests.

## Tests

Run:

```bash
node nodics.foundation/modules/nController/test/logControllerRequestMapping.test.js
npm run quality:docs
```

Generated controller behavior is also exercised by generated API and CRUD tests in the owning schema modules.

## What To Avoid

Avoid:

- placing business rules in controllers;
- bypassing facades to call database/provider APIs directly;
- losing tenant, enterprise, auth, or trace context during request mapping;
- accepting arbitrary operation names from request payloads;
- editing generated controllers manually when schema definitions should be regenerated.

## Preserve placement during generated updates

`DefaultSchemaUtilityService.buildGeneratedMutationModel` receives a trusted
create/update operation from the controller. Creation may inject authenticated
`tenant` and `enterpriseCode` defaults. Update normalization excludes these
placement fields and does not inject current-actor placement or fixed scope values.
The existing record retains its placement; authenticated request scope still
controls access, provider routing and attribution. This is not a migration API.
Body fields cannot select the normalization operation. Preserve original domain
counters and verify `schemaMutationScopePreservation.test.js` plus generated
mutation parity and Workbench contracts.

Every generated mutation, including removal by query, ID or code, rejects an
explicit enterprise header that contradicts the signed actor before dispatch.

- [Diagnostic approval transport](llm/contracts/README.md#diagnostic-approval-transport). Pass the optional approvalReference to nService without accepting actor or approval authority from the body.
