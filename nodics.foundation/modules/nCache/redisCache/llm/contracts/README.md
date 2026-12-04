# redisCache AI Contracts

This folder contains module-specific AI/developer contracts for `nodics.foundation/modules/nCache/redisCache`.

Use these files for rules that are more specific than root `AGENTS.md` and the module `AGENTS.md`, especially extension boundaries, override expectations, testing rules, security constraints, and generated-artifact responsibilities.

redisCache owns `cache.default.engines.redis.options.prefix`. nConfig resolves
the default from the canonical environment code followed by `RuntimeAuth`
before cache setup. A load without environment metadata inherits
`localRuntimeAuth`. Runtime cache setup and offline maintenance use the same
resolved prefix and the existing channel, module and tenant keying. Enablement
is a separate engine setting. Later layers can set an exact prefix for custom
storage isolation or to keep the existing namespace on an installed deployment
whose prefix differs from the derived value.

The Sentinel facade exposes dynamic `isReady` and `isOpen` values from its provider lifecycle. Connecting, reconnecting and closed states must not pass shared readiness; closed clients must be observable after shutdown. Test-only cross-module clients use the provider factory with explicit options, and cleanup invokes the owning cache/registry service.

Redis script replies must confirm the requested revision or a permitted advance.
Counter replies must confirm the bounded integer operation; malformed replies and
invalid stored counters fail. Prefix invalidation uses the canonical literal
namespace and validates every selected key before deletion. A lazy Sentinel
client can close before its first connection.
