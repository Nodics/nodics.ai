# Declare the smallest supported difference

An already active Product capability supplies its catalogue defaults. A custom
server that needs a smaller candidate budget declares only the changed budget:

```js
module.exports = {
    product: { discovery: { catalogue: { maximumCandidates: 800 } } }
};
```

This is a tuning example, not a new server's complete topology. Preserve its
existing module selection, port, database and required deployment inputs.
`readPageSize` and other Product values remain inherited. Verify the prepared
configuration before tuning production traffic; a lower budget can limit the number of matching records considered.

For shared customer defaults, select the owning customer module explicitly and
place its index before the environment/server overrides. A later node may
change the budget again without copying the rest of the server properties.
Do not add a helper loader. Arrays retain the existing Lodash merge semantics;
`{ values: [] }` is not a general removal operation.

For a keyed provider selection, disable only the inherited entry:

```js
module.exports = {
    database: { default: { mongodb: { options: {
        schemaProperties: { pattern: false }
    } } } }
};
```

This intentionally disables MongoDB pattern projection; use it only when the
application supplies the required validation through its governed schema policy.
Other keyword selections remain inherited.


For an existing unique deployment alias, project target facts without copying a
second target catalogue:

```js
{ $config: 'runtime', name: 'inventoryPeer', path: 'runtimeIdentity.serverCode' }
{ $config: 'runtime', name: 'inventoryPeer', path: 'runtimeRole.code' }
```

The selected project declares its actual alias in the existing runtime metadata.
Ambiguity, missing/retired peers and identity contradictions reject; neither this
projection nor a role label grants API access or installs a release.

For a selected replica, put only its `nodeId`, `runtimeIdentity.instanceCode` and endpoint/node coordinates in the node module. Profile verifies the native service credential and exact installed placement at issuance. Provisioned dedicated namespaces also require their bound runtime approval. All reusable behavior stays with Framework owners.


For a deliberate deployment-specific authority override, an existing reviewed
selection may be reused through its deployment alias. Standard authority
contexts come from installed owner package metadata and publication placement.
This example keeps a consumer-specific module exception and context:

```js
module.exports = {
    runtimeAuthorityContexts: {
        default: 'catalogue.operational',
        modules: {
            $config: 'runtime',
            name: 'selectedPublisher',
            path: 'runtimeAuthorityContexts.modules',
            overrides: { rewards: 'rewards.operational' }
        }
    }
};
```

The alias belongs to existing runtime package metadata. Only the source's
explicit membership is shared; its default context and other policy are not.
Adding an active module does not enroll it in this selection. A deployment
wanting different membership overrides the consumer's modules map at its later
layer. Schema-specific authority remains authoritative, and qualification and
API exposure keep their separate owner gates. The normal object/collection merge
applies to `overrides`; invalid or unavailable projections reject before use.

### Server topology with an isolated database

A server can declare `nodics.activeModules.modules` and
`nodics.runtimeRole` in its own package while keeping the database name and
listening ports in its ordinary properties. Its package `extends` provides
the inherited groups. `requiredModules` provides mandatory dependencies.
When a particular node needs a different capability selection, use the
existing collection override at that node. The peer reader sees the same
declared role and node differences as startup.
