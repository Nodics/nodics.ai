# database AI Contracts

## Platform Schema Access

`DefaultSchemaAccessHandlerService.getAccessPoint(authData, accessGroups, request)`
consumes nRouter's `hasPlatformFullAccess` predicate rather than a second role
registry or a local administrator flag. The explicit persisted full-access grant
on a native human Platform PASSWORD access session yields configured
`accessPoints.fullAccessPoint` even without a domain operating group. If nRouter's
predicate is unavailable, ordinary explicit group matching remains in force;
database does not infer full access from a wildcard or group name by itself.

Generated get/save/update/remove and `DefaultSchemaUtilityService` pass the
original request so its target tenant must match the authenticated authority
tenant for this shortcut. Enterprise sessions, service/API-key/runtime identities,
linked contexts and missing wildcard grants do not qualify. This is solely schema
group admission: schema availability, ownership attribution/query constraints,
explicit schema operations, property access policies, publication authority,
approval/lifecycle hooks and provider/tenant admission remain unchanged.
An explicit field denial is not overridden by schema-level full access.

`test/platformAdministratorSchemaAccess.test.js` loads the real fresh admin seed
with isolated test credentials, exercises all four generated access guards and
schema operation metadata, and chains the actual Rules definitions route into
generated read admission. Negative cases include enterprise/service/API-key/linked
claims, absent grants, target-tenant mismatch, owner reassignment, protected fields
and Online publication. These are offline source regressions, not live adoption.

## Single-Save Failure Diagnostics

`DefaultModelSaveInitializerService.saveModel` uses its canonical `LOG.error`
boundary, never a direct console sink. Sensitivity comes only from nConfig's
`DefaultLoggerService.isSensitiveRequest(request)`, including exact private
objects outside their original async context. Sensitive failures pass only the
fixed registered `ERR_SAVE_00000` diagnostic to the logger, never the driver
Error, message, stack, model or metadata. Canonical logger ingress independently
suppresses private async records. Caller-authored privacy flags confer no proof.

Ordinary failures retain their original Error at the canonical logger and the
existing `process.error` boundary; ordinary credential redaction still applies.
Both branches preserve error identity and pipeline control flow. This correction
does not rewrite error codes, claims, persistence results or HTTP responses.
nRouter's existing private error projector remains responsible for fixed public
status diagnostics. Do not copy that projector into database or infer privacy
from `internalPersistence`, a schema name or a domain-specific caller.

`test/privateModelSaveDiagnosticsContract.test.js` exercises actual `saveModel`,
`persistModel` and the MongoDB adapter with a synthetic failing driver, real
nConfig logger ingress and nRouter private response formatting. It covers base
and merged vService compositions using their selected save initializers, exact private
objects outside async context, and acknowledged saves. Both use the Database save
diagnostic method. The base pipeline retains its original error and the vService
pipeline retains its version-aware error envelope.
Later save overrides must preserve the same logger/privacy contract. Rebuild and
restart affected runtimes through the parent/operator owner before installed
qualification; source tests do not qualify external driver sinks or deployments.

## Bulk Failure Metadata Boundary

`DefaultModelsSaveInitializerService.addFailure` preserves capability-owner error
metadata and stores a deep-cloned failed record only at `metadata.failedModel`.
The former flat diagnostic paths such as `metadata.code` now become
`metadata.failedModel.code`. Source fields are never merged into owner metadata:
an imported record's `importRetry` cannot authorize replay, and diagnostic capture
cannot erase a genuine owner's pre-write declaration. Non-object owner metadata
is retained under `metadata.ownerMetadata`; the `failedModel` namespace is reserved
for database diagnostics. Error codes, causes and normal bulk success/failure
aggregation remain unchanged. Serialization continues through the existing
error/privacy owner. Later-layer bulk owners must preserve this boundary.

## Nested Save Replacement Isolation

Read the full owner contract in
[Nested Save Replacement Isolation](generated-save-and-index-inspection.md#nested-save-replacement-isolation).
Preserve its authorization, scope, failure and customization guarantees.

## Installed Version Migration

The [operator contract](installed-version-migration.md) owns generic orchestration,
source/variant sequencing, native-local CLI scope and interrupted RUNNING recovery.
Use the [scoped example](../examples/installed-version-migration.md), not a copied
project script or startup import. Terminal completion is not restart approval.

## Generated Read Dispatch

Declared prepared-schema read owners guard standard query/count and cache
boundaries independently of rollout qualification. See
[Protected Schema Provider Reads](protected-schema-provider-reads.md) for fixed
interfaces, independent privacy composition, cache exclusion and installed gates.

The generated get pipeline validates `resolveReadMethod` before progressing to
cache lookup and dispatches `readItems` inside its existing error/response path.
The base supports unchanged ordinary/HISTORY reads; a selected CURRENT policy
requires the vService capability and a supporting versioned provider. Variants
must not copy permission, record ownership, tenant, cache or response machinery.

## Installed Index Inspection

Read the full owner contract in
[Installed Index Inspection](generated-save-and-index-inspection.md#installed-index-inspection).
Preserve its authorization, scope, failure and customization guarantees.

## Governed Local reset

The governed Local reset is a separate maintenance operation. Its existing
provider-issued opaque authority permits bulk removal of configured local
models, including managed-counter schemas, through the generated remove
pipeline. Caller-supplied flags or lookalike authority objects cannot enable
this path. Ordinary generated deletes still require a scalar identity and the
original revision; no client or project may disable these checks for editing.

## Managed-counter contract

- Opt in through effective `backoffice.concurrency: { managed: true, field: 'revision' }`.
  The declared field must be `int` or `long`; `versionId` and versioned schemas
  are rejected. No automatic ownership inference from property names.
- Create initializes at 1. Update/save-existing/delete require the original
  nonnegative integer token, from the query or original model. Query takes
  precedence. Defaults cannot manufacture a missing edit token.
- Generated writes require a scalar primary-key selector, preserve ownership
  filters and tenant-resolved model selection, and delegate to provider
  `compareAndSetItem`. Reject update operators and dotted paths. Do not bypass
  access, validation, reference integrity, or transaction-context enforcement.
- Compare-and-set returns the persisted record. A missing match is 409;
  missing edit token is 428; malformed/unsupported requests are 400.
- Legacy records without a counter use original token 0 and an atomic
  missing-field predicate. Never reset a populated counter.
- Unchanged business fields do not increment the counter or emit post-write
  mutation effects. Audit timestamps alone are not business changes.
- This is single-record optimistic concurrency, not a multi-record transaction.
  Audit all generated and domain writes before migrating a schema. Domain-owned
  counters, operational observations and nPublish keep their own authorities.
- Tests: `test/modelConcurrencyContract.test.js` and the MongoDB adapter's
  `test/mongodbManagedConcurrencyContract.test.js`.

## Transaction contract

- The `database.transactions` policy applies across the runtime. It defaults to
  enabled, fail-closed execution with a 10,000 ms commit limit. nDatabase validates
  the policy and passes the limit to the active adapter. MongoDB applies it to
  commit. The `transactions` key is reserved for policy and is excluded from
  database connection enrollment and fragment inheritance. Deployment layers
  override only a measured difference.
- The connection lifecycle registers inherited, fully identical resolved module
  configurations against the tenant's opened default master/test wrappers. This
  shares the actual client, not merely endpoint strings. Private weak provenance
  binds reuse to the configuration at opening and the selected test-channel mode;
  the existing database registry remains authoritative. Different effective
  provider, database, credentials, options, tenant or channel remains isolated.
  Namespace/binding admission still runs before opening or reusing handles;
  shutdown closes each shared client once. Later layers customize the existing
  connection owner, not a parallel pool or transaction identity fallback.
- Use `DefaultDatabaseTransactionService`, never a driver session in business code.
- Pass the opaque context unchanged through generated service requests.
- Keep all records in the same resolved module/tenant database.
- Fail closed when `multiRecordAtomic` is absent.
- Prove commit, abort, expired context, wrong database, concurrency conflict,
  and live-provider topology before activation.
- `test/databaseSharedRegistrationContract.test.js` joins real configuration,
  connection registration, generated MongoDB model wrappers and opaque transaction
  validation using a connection double. It is source evidence, not live topology
  or posting acceptance. Rebuild/restart affected servers through the operator
  owner before installed qualification; this change requires no data migration.

## Reference-integrity contract

- The source schema's effective `refSchema` is the relationship authority.
- Use `onTargetDelete: 'RESTRICT'` to prevent deletion of a referenced target.
- Enforce the rule in the shared generated remove lifecycle, never in Axis or
  a Workbench-only persistence path.
- Fail closed when an explicitly declared source cannot be validated.
- Preserve tenant context and configured relationship/record bounds.
- Keep conflict responses client-safe; never expose database queries, records,
  tokens, credentials, contexts, or stacks.
- A distributed replacement may use remote checks or a governed reference
  index, but must not become a separately managed relationship authority.
- Do not implement cascade implicitly. Use a module-owned business operation
  with explicit transaction or compensation semantics. The generated remove service refuses an active `options.deepRemove` selection before deleting the parent.

## Canonical mutation and metadata ownership

- Utility owns active schema resolution, safe descriptors, writable-field and
  identity projection. Safe Query owns bounded query translation. Generated
  controller/facade/service templates retain normal data access and integrity.
- All Workbench HTTP routes and runtime adapters are removed. Current consumers
  use canonical schema APIs or an existing domain command. Never restore an old
  route, copied service or second registration layer for an unreleased interface.
- Configure the existing `schemaApi` namespace. Discovery/read/write defaults use
  `system.schema.view/manage`; exposure category is `schemaApi`. Update current
  grants/configuration together; source edits do not refresh persisted grants.
- Select `router.groups: { schemaOperations: true }` on an enabled model to expose
  canonical resource operations without broad query/by-ID routes. Empty groups
  select none; keyed false disables inheritance. Unknown/malformed groups fail.
  Global module HTTP enablement and inactive-module checks remain independent.
- Selective mutations intersect effective schema operations and require one
  scalar primary identity with its original revision. Excluded/inaccessible
  schemas, read-only/Online source writes and generic domain-setup substitutes
  fail before persistence. Explicit broad-query APIs keep their own contract.
- Allowlist transport fields; body values cannot replace secured tenant,
  enterprise, principal, schema, transaction, trace or non-enumerable authority.
  Apply fixed fields and safe writable metadata. Reject operator/dotted models.
- Keep original managed tokens and existing 428/400/409 errors. Never fabricate
  a returned record or revision. Clients validate single persisted responses;
  invalid success does not authorize another request because a write may exist.
- Bulk DELETE is schema-explicit, bounded and requires a valid idempotency key.
  Preserve each identity/revision and delegate to generated removal/reference
  protection. Managed-counter multi-record CAS is unsupported: do not advertise
  it and fail before dispatch. Maintenance uses its distinct opaque authority.
- Forwarding a key is not durable replay. Domain commands keep their existing
  principal-bound key, input digest, transaction or recovery ownership.
- Discover eligible models through effective access and operations; explicit
  `backoffice.enabled: false` excludes a model. Project safe fields only.
- Aggregate metadata names an existing controller/operation and resolves its
  prepared route. No generic aggregate dispatcher or client-selected service
  name is allowed. Profile provisioning remains the `/enterprises` domain API.
- Use the existing transaction owner for supported local atomic work and the
  owning Workflow/saga for cross-module consistency. Metadata grants no access.
- Tests exercise real generated templates with persistence doubles and distinct
  access/ownership/concurrency services. Prepared routes are not live auth proof.

## Named schema-policy composition

- Reusable access/ownership defaults live in layered `schemaPolicies`.
- Namespace policies under the schema-owning module.
- Schemas reference stable policy names through `schemaPolicies`.
- Materialize policies before inheritance; final `accessGroups` and
  `ownership` remain the only runtime enforcement contract.
- Use keyed booleans for ownership collections: `true` includes and `false`
  removes an inherited entry.
- Reject unknown policy names and never call policy configuration directly
  from CRUD, authorization, ownership, Workbench, or frontend code.

## Prepared schema API projection

`buildApiOperations` projects capabilities/search/create/update/delete/deleteImpact/
bulk from prepared matching generated controllers. Preserve active aliases,
static relative paths, API versions and disabled declarations. Reject ambiguity
and unsafe paths. Use canonical standard resource paths when optional metadata is
absent; an error never triggers another API or runtime. Explicit inactive routes
send no request. Customize existing routes and Utility, not a second registry.

## Canonical schema discovery

GET `/schemas` and `/schemas/:schema` use Utility `listSchemas/getSchema` through
existing controller/facade layers. Generated capabilities and exports share this
owner. Preserve trusted request identity and pass route-selected schema separately.
Retain collection/detail envelopes, access filtering, aliases, authoring and
callback behavior. Missing owners fail closed.

Use `schemaApi.discoveryPermission`, secured `userGroup` access and the `schemaApi`
exposure category. Axis never retries a removed route. See the detailed
[schema API guide](../../data/docs-v001/records/documentation/databaseDocumentationRelease003ComponentData.js)
for shapes, customization, provider limitations, rollout and verification.

## Required server build

Runtime model preparation requires the selected server's generated services.
`ensureGeneratedSchemaServices` verifies the built baseline and preserves its
already composed custom methods. It must not recreate a service from a copied
runtime CRUD implementation. Missing baseline/service errors require rebuilding
the selected server, including newly introduced runtime model definitions.

### Generated public read provenance

SafeQuery retains the exact generated HTTP read in SchemaReadAccessPolicy's private, call-scoped provenance map. It forwards translated query/options and the original actor/tenant, never the Express request body. Copies, request flags, changed actor/tenant and expired calls confer no provenance. Missing policy fails closed for HTTP translation; private owner reads keep their existing admission. Profile uses this origin only to apply its own Enterprise query scope, not as permission. Prepare that scope before the provider/cache guard, then retain it through preGet. Run generatedHttpReadProvenance and Profile employeeEnterpriseReadScope regressions. Later modules may extend these existing owners while preserving exact lifetime, translated selectors, independent record/privacy guards and private-owner compatibility.

## Independently inspectable schemas with disabled record APIs

An authorized effective schema remains inspectable when its explicit `router.enabled` or `router.groups.schemaOperations` is false. The shared descriptor emits `recordApi: {available:false, reason:"SCHEMA_ROUTERS_DISABLED", message}` and no record operations; mutation mode and authoring become read-only, with no aggregate/bulk execution. This is derived from the effective owning schema, never a browser flag or permission grant. It does not enable a domain internal API. Consumers preserve fields, show the bounded owner notice, withhold counts/search/create and retain Schema inspection. Missing optional status keeps the existing enabled-router contract. Partner schema/router overrides remain subject to ordinary authorization and routing. Run `test/schemaUtilityContract.test.js`.

## Bulk Failure Diagnostics

Bulk-save errors retain capability-owner metadata. The failed record is cloned
under `metadata.failedModel`, not flattened into the error's authority fields.
Consumers previously reading `metadata.code` for the failed record must use
`metadata.failedModel.code`. See the [metadata boundary contract](README.md#bulk-failure-metadata-boundary).

Database reads and readiness share a default handle only when the requested
module's complete effective configuration matches that tenant's default and the
handle's acquisition configuration. Malformed overrides and stale handles fail
closed, including for the default tenant. Configuration drift never authorizes
automatic reconnection or migration; retained handles remain available for cleanup.
See [acquired handle admission](tenant-physical-namespace.md#acquired-handle-admission)
for registration, customization, recovery and isolated test evidence.

The [Database manifest](../../data/manifest.json) selects the current `documentation@0.0.0`. Prior versions and their integrity records remain in the owner’s [historical test manifest](../../test/fixtures/preproductionDocumentationReview/manifest.json). Installing in Staged and publishing Online use the respective owner approvals.

Public safe-search retains [private generated-read provenance](README.md#generated-public-read-provenance) through the existing read policy owner. This keeps domain scope checks effective after translation without forwarding HTTP body fields or changing private business-owner authority.

## Runtime schema activation

The database owner merges a proposed definition with the selected module declarations and resolves the same parent, versioning, transaction and named policies used at startup. A shared default affects only active local owners. The owner validates every affected declaration before updating either registry. A rejected parent, inheritance cycle or unsupported policy leaves the previous definitions available. An admitted replacement refreshes descendants, preserves active model references and keeps each tenant’s provider options available during the model rebuild.
