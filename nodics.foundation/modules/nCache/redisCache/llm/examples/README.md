# redisCache AI Examples

This folder contains examples that help AI agents and developers work correctly inside the `nodics.foundation/modules/nCache/redisCache` module boundary.

Prefer small examples that show proper layered customization, configuration overrides, service extension, schema/router changes, tests, and documentation updates without modifying unrelated Nodics code.

Opt into the Redis engine after selecting the adapter module. Inherit its
deployment-derived prefix, connection settings and offline Auth cleanup bounds.

```js
module.exports = {
    cache: { default: { engines: { redis: { enabled: true } } } }
};
```

An environment with code `acceptanceBlue` inherits `acceptanceBlueRuntimeAuth`.
A deployment sharing Redis storage with another project that uses the same
environment code supplies a distinct `cache.default.engines.redis.options.prefix`.
Use that same property to retain an installed prefix when adopting the derived
default.
