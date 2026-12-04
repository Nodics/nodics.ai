# cache

Cache provides the Nodics cache capability for fast runtime lookup, node-local state, invalidation, and provider-backed caching.

## Responsibility

This module owns the cache adapter boundary, cache key handling, invalidation behavior, diagnostics, and provider selection hooks used by framework and project modules.

## Developer Notes

- Keep implementation details in the owning service, adapter, configuration, and tests.
- Use project-layer configuration to switch providers or tune TTL behavior.
- Do not hardcode Redis, local memory, tenant, or node behavior in callers.
- Preserve event-aware invalidation when a cached value can change runtime behavior.

## Documentation

Deep documentation lives in:

- `nodics.foundation/modules/nCache/cache/data/docs-v001/records/documentation/cacheDocumentationRelease002ComponentData.js`

## Verification

Response caching and diagnostic policies use the request's selected tenant. The runtime owns the physical adapter and channel inventory. If reading the selected cache policy fails, responses skip the cache. A diagnostics policy read failure also suppresses metric collection for that operation. Set cross-node invalidation to a Boolean to override event-based discovery.

Run cache-focused tests when behavior changes, then run:

```bash
npm --prefix nodics.docs test
npm run quality:docs
```

Cache startup awaits configured event subscriptions. Subscriber clients belong
to their channels and are closed by central shutdown, including failed runtime
bootstrap. Redis closes a connection or subscriber that fails before registration
so an unowned reconnect loop cannot keep a failed process alive.

Cross-node invalidation defaults to automatic selection from enabled remote event publishing. Explicit true/false remains supported. Shared distributed adapters skip duplicate broadcasts; single-node deployments do not emit unnecessary peer events. Strict authentication channels never gain local fallback.

Structured search cache keys include the complete normalized query (text/vector, fields, source-policy filters, mode and bounds), raw DSL/query-string inputs, read options and current non-secret caller scope. Canonical object ordering preserves equivalent requests; credentials never enter key material. A source or permission change cannot reuse another query result. The derived digest is versioned; existing storage namespaces and TTLs remain unchanged and no retained-key migration is performed. Run `test/searchCacheKeyIsolation.test.js` with cache isolation and search pipeline coverage.
