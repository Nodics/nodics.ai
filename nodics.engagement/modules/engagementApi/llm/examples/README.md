# engagementApi Examples

## Supported customization direction

For example, the Framework declares the contact form lookup with `secured: false` in `src/router/routers.js` and lists `getActiveForm` in `engagementApi.anonymousRouteAllowList`. Narrowing the effective allowlist prevents anonymous access to that operation. The receiver must also expose the route and the Contact owner must supply an eligible form.

For a new public operation, review its route and allowlist entry together with tenant, rate, replay, idempotency, field and audit controls. The domain gateway delegates to the owner. The API facade checks scope and projects the reviewed response fields.

## Rejected shortcut

Do not call archived/generated residue as a service authority, expose schema CRUD directly, return gateway records without projection, trust tenant or owner identifiers from URL/body input, or make a whole route family anonymous.
