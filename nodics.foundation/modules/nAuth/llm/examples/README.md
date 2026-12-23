# nAuth AI Examples

This folder contains examples that help AI agents and developers work correctly inside the `nodics.foundation/modules/nAuth` module boundary.

Prefer small examples that show proper layered customization, configuration overrides, service extension, schema/router changes, tests, and documentation updates without modifying unrelated Nodics code.

## Strict Redis-backed authentication state

nAuth declares the auth channel in `cache.auth.channels.auth`. It selects
Redis with fallback disabled. Profile references that channel, and nCache
resolves the selected adapter from the active module registry. The redisCache
module supplies the Redis capabilities, connection settings and environment
prefix. A deployment that uses those defaults inherits them.

A different Redis host shared by the deployment belongs in its environment
override. For example:

```js
module.exports = {
    cache: {
        default: {
            engines: {
                redis: { options: { host: 'redis.internal.example' } }
            }
        }
    }
};
```

The selected Redis provider must be available. Strict authentication also
requires an enabled cache and channel, disabled local fallback, and a
distributed adapter with atomic consume and versioned writes. Startup checks
the effective configuration independent of any business user's permissions.

A Profile-issued customer session may pass a stable opaque externalIdentityLinkCode to buildPayload. Verify preservation in a signed access token, absence from ordinary password sessions, and rejection on service/human tokens. The same code must be revalidated by Profile before refresh.

`DefaultServiceTokenService.requireRuntimePrincipal(request, moduleName)` checks
an already verified principal for service identity, exact tenant, enterprise,
bound runtime instance/scope and the required capability. It does not validate
raw JWTs: routes must still use the existing authentication/permission pipeline,
and callers checking a stored token must first use the authorization provider.
Remote business execution also requires the owning capability's current action
proof; runtime identity alone cannot authorize a caller-supplied decision.

Inherit authentication policy and bind deployment credentials through the existing
nAuth/nService contract. Keep provisioning proof separate from retained runtime
proof; preserve strict shared auth state and Profile grants. See the local contract.

Scoped runtime route admission recognizes `userGroup` and
`serviceAccountUserGroup` as base route classes. These labels do not become JWT
groups or expand permissions. nRouter still enforces the approved module, explicit
action permission, accepted token type and deployment exposure. Administrator and
human-only groups remain ineligible; later deployment policy may narrow the list.

## Review one responsibility

After selecting an authorized owner, Axis sends `{ list: true }` followed by
`{ action: id }` using an ID from that response. An Enterprise administrator
reviewing reservations sees only the eligible Enterprise and reservation
operation. A sibling grant or consumption operation stays outside that view.
A read-only response includes `canChange: false`. Never submit this field back.
An add or withdrawal starts a separate preview with full command checks.

## Service access visibility

An administrator with pricing publish rights can still see Enterprise pricing choices. Shared Staged targets also require existing receiver inspection access. Losing that access immediately rules out a direct target inspection.
