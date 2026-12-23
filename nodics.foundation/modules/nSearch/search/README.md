# search Module

The `search` module is the provider-neutral authority for indexing and search
behavior. Business modules define what is searchable; this module supplies the
common lifecycle and delegates engine work to the configured provider.

`search` is the provider-neutral search capability inside `nSearch`. It owns search facades, controllers, route contracts, index definitions, fallback behavior, cache policy integration, and shared search lifecycle rules.

Use this module for search behavior that should apply across engines. Engine-specific connection and query adapter behavior belongs in modules such as `nSearch/elastic`.

Search extensions should be driven by schemas, index definitions, layered configuration, and tests. Do not hardcode one project's indexing strategy into framework defaults.

Readiness reports the effective module/provider configuration through
`DefaultSearchConfigurationService`. Its `enabledModuleCodes` and
`enabledModuleCount` describe configured active modules, not deployment roles
or ownership grants. BackOffice displays this owner-provided summary without
reapplying configuration presets.

## Capability

The module contributes:

- secured schema-level search route definitions;
- secured index-level search route definitions;
- generated search service templates in `src/service/common.js`;
- provider-neutral controller and facade structure;
- `SearchEngine` runtime state for active engine options, connection options, connection, and active indexes;
- `SearchError` for normalized search failure handling;
- source-owned index definition slots in `src/search/indexes.js`;
- pipeline extension points for indexing, querying, refresh, health, remove, schema, and cache behavior;
- tests for route contracts, service pipeline dispatch, request mapping, indexing service behavior, and cache policy.

The service template maps search operations to pipeline names. Generated schema services use this structure so every schema-specific search API follows the same provider-neutral dispatch path.

Mapping updates run registered post-update validation handlers after the search engine acknowledges the update and before post-update interceptors. Stored scripts remain outside this phase.

## Runtime Flow

1. A secured search route, service, or internal process receives a search operation.
2. The request resolves module, tenant, schema model, and index name.
3. The provider-neutral service retrieves the active `SearchModel` through `NODICS.getSearchModel`.
4. The operation dispatches into the matching search pipeline.
5. The active provider adapter maps the request to engine-specific client calls.
6. Cache policy is evaluated before eligible search results are written into cache.
7. Errors are normalized as `SearchError` values.

Generated controllers take the tenant, authenticated principal, module and index from the routed request. They pass each operation’s documented body fields to its facade. Bulk accepts `models` and the documented `data` form. The selected provider checks that every bulk action targets the routed index. Bulk uses the routed index’s interceptors and the request tenant’s validators for `preDoBulk` and `postDoBulk`. A pre-hook failure stops dispatch. After the provider acknowledges the batch, Search evicts router entries for the routed schema and enabled query-cache entries for the routed index. A post-hook can then reject the result. This pipeline sends the batch once.

When an index removal returns an explicit provider acknowledgement, Search evicts the routed tenant’s schema cache and, for an index with caching enabled, its query cache. Post-processing runs after eviction. An absent or negative acknowledgement leaves those entries intact. The registered interceptor change listener rebuilds only existing Search interceptor cache entries from the System owner’s in-memory definitions. A `default` item refreshes all currently cached indexes. Tenant-specific validators retain their own registry.

After a document write, the selected Search model interprets its provider receipt. Elastic distinguishes a created, updated or deleted document from a no-op. A delete-by-query receipt reporting partial deletion invalidates the affected tenant’s cached results. A completion event also requires a successful outcome for the operation. Router invalidation uses the routed schema and Search invalidation uses the cache-enabled logical index. Both finish before the next pipeline step.

The contract test verifies pipeline dispatch for refresh, health, exists, get, search, save, bulk, remove, remove-by-query, schema, index removal, and indexing preparation.

An internal schema indexer requires the source module and its generated schema
service in the selected runtime. It reads each database page with the original
tenant and actor, and sends complete results to the indexing pipeline. A cold
source or a source that stops serving pages fails the job. The file-based
indexer reads its configured input directory through nImport. Its source must
exist and its finalize output must occupy a separate directory. It uses the same
finalize decision during output preparation and final import. For schema
indexers, the declared `schema.queryOptions` controls page size and projection.
Previously authored `schema.options` remains readable when that field is absent.
The stored target must identify the same active Search model selected by the
indexing route for the authenticated tenant. Its canonical owner flows into
both schema and file import. A missing or different owner prevents the job
from starting. A stored operation inherits Search's configured save operation
when omitted.

## Route Contract

Search routes must remain secured. The route contract currently verifies schema and index operations for:

- refresh;
- cluster/index health;
- exists;
- get;
- search;
- save;
- bulk;
- remove;
- remove by query;
- schema get/update;
- index execution.

When adding or changing search routes, update route definitions, generated context, route contract tests, access groups, and documentation together.

## Index Definitions

Index definitions belong in `src/search/indexes.js` for the module that owns the searchable data. A definition should describe the owned schema/index, identity property, indexing processors, indexed properties, tenant/customer partitioning, refresh behavior, and cache expectations.

Keep provider-neutral index ownership in this module family. Engine-specific options belong in provider configuration or adapter modules.

A later `src/search/indexes.js` contribution may override a physical `indexName`
while retaining the logical definition key and `typeName`. Generated service
lookup and model customization use the logical identity; provider operations and
engine bookkeeping use the physical index. See the [identity contract](llm/contracts/README.md#logical-and-physical-index-identity).

Historical `retirement` bindings remain registered for original-result inspection
but do not create indexes, update mappings or replace active schema routing during
startup. See [retirement bindings](llm/contracts/README.md#historical-retirement-bindings).

## Engine Adapter Checklist

Offline Local maintenance reads authored bindings without starting engines or
loading persisted index overrides. It delegates physical effects to the configured
provider under nTooling admission; tenant record reset and immutable retirement
remain separate. See the [binding contract](llm/contracts/README.md#offline-native-local-bindings).

When adding a new search engine:

- keep facades, controllers, routes, cache policy, and generated search APIs
  provider-neutral;
- add engine-specific behavior in an adapter module or later project module;
- configure the active engine through layered `search` properties;
- map schema/index definitions to provider indexes without hardcoding one
  customer's model strategy;
- preserve tenant context, diagnostics, error envelopes, fallback behavior, and
  cache invalidation;
- test activation, query behavior, indexing behavior, disabled-engine behavior,
  failures, and later-module overrides.

## Tests

Run focused provider-neutral search coverage with:

```bash
node nodics.foundation/modules/nSearch/search/test/searchRouteContract.test.js
node nodics.foundation/modules/nSearch/search/test/searchServicePipelineContract.test.js
node nodics.foundation/modules/nSearch/search/test/searchControllerRequestMapping.test.js
node nodics.foundation/modules/nSearch/search/test/searchCachePolicyContract.test.js
node nodics.foundation/modules/nSearch/search/test/indexerServiceContract.test.js
npm run quality:docs
```

## What To Avoid

Avoid:

- adding Elasticsearch/OpenSearch/Solr client calls to provider-neutral services;
- creating unsecured search routes;
- resolving search models without tenant context;
- caching sensitive search payloads outside the shared cache policy;
- putting customer-specific ranking, fields, or aliases into framework defaults;
- editing generated schema search services manually.

## Consistency, Failure, And Performance

Document whether each operation is synchronous or eventually consistent, how
source changes reach the index, and what happens when indexing or querying is
unavailable. Fallback-to-database must be explicit, bounded, permission-safe,
and appropriate to query semantics; it is not a universal replacement for a
search engine.

Preserve tenant/module/schema/index context in keys, models, logs, and errors.
Measure indexer lag, batch size, query latency, result size, cache hit rate,
provider failure, and reconciliation outcome without recording sensitive query
content as unrestricted telemetry.

## Continue

- Provider selection: [nSearch](../README.md)
- Elasticsearch adapter: [elastic](../elastic/README.md)
- Cache policy: [How Cache Works](https://github.com/Nodics/nodics.docs)
- Data guide: [How To Work With Data](https://github.com/Nodics/nodics.docs)

This capability declares an inert model-service inventory for [governed Local reset](../../nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Database fallback defaults to false. A caller/deployment may intentionally select fallback through the existing search options. Search activation and provider selection remain explicit.


Readiness is configuration and connection evidence only. It never establishes index or projection freshness from an active client, promises database fallback from the fallback flag, or enables a repair command merely by naming it. Generic search repair entries remain unavailable until an owning command exists; use the application owner refresh/rebuild contract. Missing provider activity evidence is not healthy. Source and query visibility must be verified against the selected published revision.

## Reading search status

Inspect the effective policy and initialized engines for the requested tenant. A client from another tenant cannot establish availability. Verify freshness and a scoped reader query before relying on a selected search engine. Use the owning module for rebuilds and projection changes. Knowledge ingestion has a separate owner and evidence path.

## File indexing workspace

[File indexing](llm/contracts/README.md#file-indexing-workspace) uses `runtimeData/search/` by default.
Override `search.storage.directory` for a different location.
