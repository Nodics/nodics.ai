# nRouter AI Examples

This folder contains examples that help AI agents and developers work correctly inside the `nodics.foundation/modules/nRouter` module boundary.

Prefer small examples that show proper layered customization, configuration overrides, service extension, schema/router changes, tests, and documentation updates without modifying unrelated Nodics code.

For a project-owned route contribution declaring
`apiExposure: { category: 'inventoryManagement' }`, generated OpenAPI retains
that object at `paths[path][method]['x-nodics'].apiExposure`. The request owner
resolves `apiExposure.categories.inventoryManagement.enabled`, falling back to
the configured exposure default. A disabled category rejects the request even
when the operation is present in OpenAPI. Keep route permissions, token types,
schema access and tenant checks intact. Do not add a second declaration at the
same method/path with a different exposure gate; generation must reject it.
Run `test/openapiContractGeneration.test.js` and route authorization tests when
customizing this metadata. No client-side grant can override server enforcement.

OpenAPI options retain the canonical environment/server returned by nTooling runtime metadata resolution, including short aliases. Resolve before populating runtime E/S arguments; never pass an unresolved alias into nConfig. Invalid selected servers must fail rather than fall back to a different graph.

Outbound module URLs use the existing discovered package `prefix`, matching route registration. Keep logical module identity and connection aliases unchanged; discover a remote capability source when its API prefix differs from its name.


## Extend the CORS baseline

```js
httpHardening: {
  cors: {
    allowedHeaderOverrides: { 'X-Application-Id': true }
  }
}
```

The router inherits its owner enablement, derives admitted origins from the deployment graph and applies independently configured credential policy. A later layer sets `'X-Application-Id': false` to remove it.
To clear inherited override entries, use nConfig's explicit `replace` with an
empty object. Baseline header names are matched case-insensitively; keep override
key spelling consistent across layers. Case-duplicate keys and malformed maps
reject; neither list nor map is mutated by resolution.


## Configure browser origins

An unchanged Nodics deployment needs no CORS properties. A project adds another
trusted browser origin through the existing policy, inheriting enablement and
localhost defaults from nRouter:

```js
httpHardening: {
  cors: {
    originEndpoints: {
      editor: { port: 4400 }
    }
  }
}
```

This security declaration permits `http://localhost:4400`. It contains no launch
command, repository path, readiness probe or frontend test settings. Changing it
changes API trust on the next configuration load. Frontend deployment is independent.
A later layer can set `originDefaults: { protocol: 'https', host: 'dev.example.com' }`
for structured endpoints. An endpoint can override its own host/protocol. Full
URL endpoint values instead use the host/protocol/port stated in that URL.

If all receivers in a deployment share a different address, override just that endpoint in the environment. For a single additional receiver, use its server properties:

```js
httpHardening: {
  cors: {
    originEndpoints: {
      app: { protocol: 'https', host: 'app.example.com', port: 443 },
      editor: { protocol: 'https', host: 'editor.example.com', port: 443 }
    }
  }
}
```

These two endpoints participate alongside discovered origins. Existing denials still apply.
Set `allowCredentials: true` separately if the selected browser flow needs it.
A server can set `originEndpointOverrides: { app: false }` to deny that frontend
while allowing the editor; changing the app's domain or port retains that denial.
An unknown code rejects configuration rather than silently losing the restriction.

For externally managed websites, `allowedOrigins` can hold explicit full origins.
Replace its array when removing inherited entries. Use a false override for each
normally derived endpoint that should be denied by this receiver. No port
wildcard or request-derived origin is needed.

Axis and Nexus own their localhost endpoint defaults on ports 3100 and 3200.
Apparel receivers that qualify from the deployment graph inherit its endpoint.
An additional receiver can intentionally admit the same storefront by binding
the address from the owner under `httpHardening.cors.originEndpoints`.

```js
originEndpoints: {
  agora: {
    $config: "ref",
    module: "agoraWeb",
    path: "httpHardening.cors.originEndpointDefaults.agora",
  },
}
```

This resolves the port during the normal configuration load. Deny the effective
address with `originEndpointOverrides: { agora: false }` on the receiver.


## Preserve exposure during category ownership correction

Routes using the shared `moduleInternal` category inherit its nRouter policy.
A capability introducing its own category can preserve the existing unknown-category
behavior when it declares that category:

```js
module.exports = {
  apiExposure: { categories: { partnerOperations: { inheritUnknown: true } } }
};
```

With common exposure enabled and unknown exposure disabled, this category stays
disabled. A later explicit `categories.partnerOperations.enabled` boolean is an
intentional deployment override. Malformed inheritance or enablement denies.
Service-token, permission and tenant checks remain independently mandatory.
Use `apiExposureOwnershipContract.test.js` for the neutral/default/override matrix;
source tests are not live service authorization evidence.
