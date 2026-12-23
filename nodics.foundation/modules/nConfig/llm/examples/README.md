# nConfig AI Examples

This folder contains examples that help AI agents and developers work correctly inside the `nodics.foundation/modules/nConfig` module boundary.

Prefer small examples that show proper layered customization, configuration overrides, service extension, schema/router changes, tests, and documentation updates without modifying unrelated Nodics code.

A customer replaces a knowledge list with `{ $config: "replace", value: [] }`; a later node can select a different list. A keyed update names `key: "code"`, explicit entries and removals. Validate malformed identities and preserve unrelated tenants.

## One deployment value, explicit aliases

The owning server declares `servers.default.endpoint.httpPort: 5400`. A peer uses
`{ $config: 'runtime', name: 'apiServer', path: 'servers.default.endpoint' }` as
its endpoint and retains `remoteOnly: true` only when that routing choice is needed.
Optional `fields: ['httpPort']` preserves HTTP-only connections; host defaults
remain nRouter-owned. A target node may override one endpoint field. Later
consumer node/tenant changes still target `servers.<alias>.endpoint` directly.

An environment declares `frontends: { editor: { port: 3400 } }`. nRouter derives
`http://localhost:3400` and its standard headers from framework defaults. Another
deployment changes `host` or `protocol` only when required. Server denials refer
to the frontend code through `originEndpointOverrides`. No profile binding or
separate environment descriptor is involved. Explicit empty sources and disabled
CORS remain supported; neither origins nor credentials authorize a protected API.

The existing pre-start `readDeploymentConfiguration` entrypoint accepts optional
`inheritedProperties` from its owning tooling caller. Apply them before authored
project/environment/server/node contributions through the same binding and merge
sequence. This preserves explicit replacement/keyed semantics for framework-owned
tooling defaults; never merge defaults back into already-resolved collections.
This projection does not activate modules or alter runtime startup authority.

## Early reference to an owner default

A route gate can refer to the effective feature switch with a named owner
reference as its fallback. This works before active module configuration has
loaded. The project supplies only the intended route selection.

```js
enabled: {
  $config: "ref",
  path: "feature.enabled",
  fallback: { $config: "ref", module: "feature", path: "feature.enabled" },
},
```

An earlier explicit false wins. The framework module that implements the feature
owns the switch and its launch binding. Peers can reference that leaf
by name during ordinary configuration loading.

## Derive selected packs from package relationships

When the installed Framework group `parcel` has one project reference
content pack whose package declares `extends: ["parcel"]`, the composition
can use the same relationship for activation and Sample discovery:

```js
domains: { $config: "domainPacks", groups: ["parcel"] },
```

The registered group name supplies the selection code. To deploy a custom
code such as `freight`, declare the entry directly in the composition.

```js
domains: [{ code: "freight", frameworkGroup: "parcel", projectPack: "partner.freight" }],
```

The reference pack may also extend a required direct child of `parcel`.
Builder's `packDomains` affects the proposed starter only.

An ambiguous relationship needs an explicit domain entry. An application
descriptor can use `{ $config: "context", name: "moduleCode" }` for the
canonical name of its own contributing module.

## Runtime directory overrides

Keep defaults for ordinary startup. If one server needs dedicated storage,
its existing server properties layer can supply just these differences.

```js
module.exports = {
  servers: { default: { storage: { root: "/srv/node1" } } },
  data: { import: { directory: "jobs/incoming" } },
  media: { storage: { providers: { local: { basePath: "/mnt/assets" } } } },
};
```

File logs follow the shared root at `/srv/node1/logs`. nImport uses
`/srv/node1/jobs/incoming`. Media stays on its independent mount including
its own import and export subdirectories. See the [runtime storage contract](../contracts/configuration-inheritance-contract.md#runtime-storage).
