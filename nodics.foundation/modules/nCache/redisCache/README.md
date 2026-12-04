# redisCache

**Maturity: Guarded provider.** Production use requires explicit connection,
secret, TLS/topology, isolation, operations, and live release validation.

The `redisCache` module implements the supported distributed cache adapter using Redis 6.2+ semantics.

Use this module when cache state must be shared across Nodics nodes. Redis is the supported distributed cache path for shared item cache, API cache, search cache, auth/session acceleration, and other cross-process cache channels that require one shared backing store.

## Capability

The Redis adapter supports:

- JSON serialization for stored values;
- positive TTL values through Redis expiration;
- explicit non-expiring entries when TTL is `0`;
- standard cache miss errors;
- atomic consume through Redis `GETDEL`;
- tenant-aware storage keys;
- explicit key deletion;
- prefix cleanup through incremental `SCAN`;
- Redis keyspace event subscription for configured expiration events.

Because all nodes share Redis, Nodics does not need redundant peer invalidation events for ordinary distributed cache writes.

## Runtime Flow

1. The cache engine resolves a channel to the Redis engine.
2. `DefaultRedisCacheEngineService.initCache` builds Redis client options from layered configuration.
3. Supported options include direct `url`, socket host/port/TLS, database,
   username, password, and client name, or Sentinel master discovery.
4. The Redis client connects before the engine is exposed to cache channels.
5. `DefaultRedisCacheService` performs put, get, consume, prefix flush, and key flush operations through the canonical cache key builder.
6. Event registration reads `notify-keyspace-events`, adds missing keyevent notification classes for selected expiry, deletion or eviction handlers, and subscribes on the configured database. It retains existing Redis notification classes. Each handler receives only keys matching its effective cache storage prefix. Modules deliberately sharing that prefix also share those notifications. Redis Pub/Sub is an advisory signal and does not recover messages lost during a disconnect.

## Source Contracts

- `src/service/engine/defaultRedisCacheEngineService.js` owns Redis client creation and event subscription.
- `src/service/cache/defaultRedisCacheService.js` owns Redis put/get/consume/flush behavior.
- `test/cacheRedisLive.test.js` owns optional live Redis qualification.
- The provider participates in the generic cache contract owned by `nodics.foundation/modules/nCache/cache`.

## Configuration

Redis connection data must come from layered configuration or secret-backed runtime configuration. Do not hardcode Redis URLs, credentials, database numbers, TLS settings, or key prefixes in services.

The adapter owns the offline Auth cleanup budgets under
`cache.default.engines.redis.authNamespaceCleanup`. The defaults cap each
inventory at 50,000 unique keys and 1 MiB of key-name material. Later deployment
layers can override individual bounds for an isolated disposable runtime
within the provider's safety ceilings.
The held client allows a single inspection or clear at a time. Each clear
consumes the original reviewed inventory, including when cleanup is incomplete.
A retry must first inspect again under the same outage and writer-exclusion
attestations. Each delete includes at most 100 previously reviewed keys.
[Offline Auth cleanup contract](llm/contracts/local-reset-maintenance.md)


redisCache owns `cache.default.engines.redis.options.prefix`. nConfig resolves
the default from the canonical environment code followed by `RuntimeAuth`
before cache setup. A load without environment metadata inherits
`localRuntimeAuth`. Runtime cache setup and offline maintenance use the same
resolved prefix and the existing channel, module and tenant keying. The
inherited engine enablement is neutral. nCache enables Redis for a module
when an enabled channel requires Redis with fallback disabled. An explicit
engine false takes precedence, and a required channel with an unavailable
engine refuses startup. A deployment can explicitly enable the engine for
an optional channel. Later layers can retain an existing physical prefix.

A deployment inherits the direct connection, namespace and 100-second engine
TTL. A channel or a specific operation can supply a different TTL. For example,
a server using a different direct Redis host and a 30-second engine TTL
extends the owner path as follows.

```js
module.exports = {
    cache: { default: { engines: { redis: {
        ttl: 30,
        options: { host: 'cache.internal.example' }
    } } } }
};
```

The enabled channel selects the engine. A Sentinel deployment extends the same
`cache.default.engines.redis.options.sentinel` path with its reviewed master
and endpoints. For example, the value at that path can be:

```js
{
    enabled: true,
    name: 'orders-primary',
    endpoints: [
        { host: 'sentinel-a.internal.example', port: 26379 },
        { host: 'sentinel-b.internal.example', port: 26379 }
    ]
}
```

Bind required primary credentials at `options.username` and `options.password`.
Sentinel discovery has its own optional `options.sentinel.username` and
`options.sentinel.password`. Use the deployment's existing secret binding for
each credential.

Redis supplies the Sentinel connect and command budgets (10,000 ms), ready checks, three retries per request and a 250 ms retry step capped at 5,000 ms. A deployment can set `maxRetriesPerRequest` to zero to fail the command without retries. Primary TLS uses `options.tls` or `options.socket.tls` and its trust settings. Sentinel discovery uses `options.sentinel.tls` independently. Configure both when both connections require TLS. Changing these settings takes effect on the next connection.

Invalid or partial Sentinel configuration fails before client connection. The
provider discovers the promoted primary and reconnects; security-sensitive
channels still decide whether an individual request fails closed while the
provider is unavailable.

## Release Gate

Live Redis qualification is optional during normal local development but mandatory for release pipelines that claim Redis support.

Run a guarded live test with an isolated Redis endpoint:

```bash
NODICS_CACHE_REDIS_URL=redis://127.0.0.1:6379 npm run test:suite -- --suite=cache-redis-live
```

Release and CI pipelines should fail closed with:

```bash
NODICS_CACHE_REDIS_URL=redis://127.0.0.1:6379 node nodics.foundation/modules/nCache/redisCache/test/cacheRedisLive.test.js --require-live
```

The release command must use an isolated Redis endpoint. Never point the live gate at shared developer, staging, or production data.

## Extension Path

Projects may customize Redis behavior by:

- contributing Redis engine/channel configuration in later modules;
- overriding `DefaultRedisCacheEngineService` for advanced connection handling;
- overriding `DefaultRedisCacheService` while preserving serialization, TTL, consume, and invalidation semantics;
- adding live-provider tests for project-specific Redis topology.

## Tests

The generic cache adapter contract verifies Redis operation parity through a mocked Redis client. `cacheRedisLive.test.js` verifies the same behavior against a real Redis endpoint when `NODICS_CACHE_REDIS_URL` is supplied.

Cross-module live-provider tests must obtain Redis clients through
`test/support/liveRedisClientFactory.js`. This keeps direct Redis SDK ownership
inside `redisCache` while allowing consumers to validate contracts against
independent nCache-owned provider clients. The factory is test-only and must
never become a production connection path.

Run:

```bash
node nodics.foundation/modules/nCache/cache/test/cacheAdapterContract.test.js
node nodics.foundation/modules/nCache/redisCache/test/redisSentinelConfigurationContract.test.js
npm run test:suite -- --suite=cache-redis-live
npm run quality:docs
```

## What To Avoid

Avoid:

- making Redis required for `npm run test:basic`;
- using shared Redis data for release gates;
- hardcoding Redis credentials or endpoints in source code;
- using Redis without tenant-aware key prefixes;
- replacing `GETDEL` atomic consume with non-atomic get/delete behavior;
- using blocking key scans for prefix cleanup.

## Operations, Recovery, And Performance

Define Redis availability, persistence, backup, failover, eviction, memory,
connection-pool, timeout, retry, TLS, and keyspace-notification expectations for
the deployment. Monitor connection state, command latency, misses, evictions,
memory pressure, `SCAN` cleanup duration, subscription failure, and reconnects.

Retries must not turn `consume` into replayable behavior. Test provider outage,
reconnect, atomic consume, concurrent access, tenant isolation, TTL boundaries,
prefix cleanup, and restart/failover using an isolated environment.

## Continue

- Generic cache contract: [cache](../cache/README.md)
- Release qualification: [Provider And Capability Maturity Matrix](https://github.com/Nodics/nodics.docs)
- Authentication use: [nAuth](../../nAuth/README.md)
- Public guide: [How Cache Works](https://github.com/Nodics/nodics.docs)

Cache startup awaits configured event subscriptions. Subscriber clients belong
to their channels and are closed by central shutdown, including failed runtime
bootstrap. Redis closes a connection or subscriber that fails before registration
so an unowned reconnect loop cannot keep a failed process alive.

Sentinel clients expose live connection readiness and shutdown state to the shared cache lifecycle. Member loss cannot remain healthy merely because an adapter omits the status fields. Native failover qualification must use an explicit isolated deployment and preserve tenant namespaces and auth revocation through promotion.

Versioned writes and bounded counters require exact Redis integer acknowledgments.
An inconsistent or missing reply cannot confirm a stored revision or admit a rate
limited operation. Prefix invalidation searches for a literal prefix and verifies
the whole result before removal. Closing an unopened Sentinel client discharges
the local resource without connecting.
