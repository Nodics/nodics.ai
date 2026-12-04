# Modular Architecture

## Module Hierarchy

Nodics loads active modules in index order. Lower-level framework modules provide default behavior. Later modules can override or extend that behavior.

The repository hierarchy includes:

- `nodics.foundation`: framework capabilities required by every Nodics runtime.
- product runtime repositories such as `nodics.platform`, `nodics.wcms`, and
  `nodics.process`, which functionally extend Core.
- independently versioned domain capability repositories where a capability
  does not belong to Core or an existing runtime product.
- customer projects, which compose product runtimes and add project-owned
  modules, environments, and servers.
- non-runtime Core packages such as `nSetup` and `nTooling`, which are present
  for governance and development but excluded from server activation.

Framework and product code must not depend on a customer-project name.

## Environment, Server, And Node

Environment, server, and node are different concepts:

- Environment: deployment context such as local, dev, QA, UAT, prod.
- Server: an application composition inside an environment.
- Node: a runtime process under a server.

Use the layers for different decisions:

- Environment modules hold deployment-wide defaults such as environment module
  groups, shared endpoint defaults, feature toggles, diagnostics posture, and
  topology test declarations.
- Server modules hold one runnable process composition, including local
  module selections from the server manifest and any `activeModules` overrides,
  the process `servers.default` endpoint, and intentional `servers.<module>`
  endpoint differences. nConfig derives peer coordinates from deployment ownership.
- Node modules hold instance-specific overrides below a selected server, such
  as node identity, node coordinates, scheduler/consumer ownership, diagnostics,
  and capacity choices.

Runtime selection must explicitly resolve a project environment and server;
framework logic must not hardcode a customer server name.

The runtime hierarchy is metadata-driven:

- the environment container such as `envs` is a `nodics.kind: "group"` package.
- each concrete environment is a `nodics.kind: "group"` package because it
  contains server modules.
- each runnable server under an environment is a `nodics.kind: "server"` package.
- each runnable node under a server is a `nodics.kind: "node"` package.

Discovery traverses the structural environment container. The selected runtime
hierarchy is project → concrete environment → server → optional node. The
initializer validates those parent relationships, activation and numeric index
ordering. Only the selected runtime layers contribute configuration. The
structural container follows the standard group file layout and stays outside
runtime load order. See the [module group participation contract](../contracts/module-group-participation-contract.md).

Do not introduce alternate metadata names for the same concept. Nodics module classification belongs in `package.json.nodics.kind`; runtime flags belong in `package.json.nodics.runtime`; ownership belongs in `package.json.nodics.owns`.

## Consolidated And Modular Runtime

Nodics supports both:

- consolidated runtime: one server runs many modules together.
- modular runtime: modules run as separate applications/processes and communicate through APIs/events.

Every runtime-capable framework or domain module must be designed so it can
participate in either style. A module may run in a consolidated server with
other modules, or in a standalone micro-service server process with only its
required local dependencies active and all other collaborators reached through
declared APIs, events, providers, or internal service contracts.

A module must not assume that another functional module is loaded in the same
process merely because the consolidated local topology does so. Cross-module
calls must preserve request, tenant, enterprise, permission, correlation,
idempotency, audit, and failure/retry context across the process boundary.
Business ownership must travel as enterprise association context, not as a
direct tenant shortcut. Domain APIs should accept role-aware enterprise filters
and references where the business relationship matters, while the receiving
runtime resolves tenant only as the technical isolation envelope.

Keep local activation separate from endpoint coordinates. `activeModules.groups`
and `activeModules.modules` decide which modules run inside the current process.
`servers.*` entries describe how to reach local or remote module endpoints and
must not be treated as local activation. In modular runtime, a server may define
`servers.profile`, `servers.nEms`, or another module endpoint so it can call that
remote process without loading that module locally.

Testing should cover both styles when behavior depends on module communication.
New capability design must include a minimal standalone-server activation story,
even when first implementation is verified in consolidated runtime.

Topology smoke reads readiness checks from the selected Native deployment.
Choose one supervised runtime for consolidated smoke or at least two for
modular smoke. Supply the selection with `--server`, or use an existing
`test.runtimeTopology.monoServer` or `modularServers` selection. Each check
uses GET or HEAD against a running child managed by the topology supervisor.

Use these checks when changing startup, module activation, server/node properties, or inter-module communication:

```bash
nodics test:suite --suite=config
npm run test:topology:consolidated -- --project="$PROJECT" --environment="$ENVIRONMENT" --server="$SERVER"
npm run test:topology:modular -- --project="$PROJECT" --environment="$ENVIRONMENT" --server="$SERVER,$PEER"
```

## Layered Override Targets

Later modules may override:

- configuration properties
- schemas
- generated models/services/routes
- handwritten services
- facades
- controllers
- routers
- pipelines
- interceptors
- validators
- import/export data
- tests
- runtime persisted configuration

Any new feature should be implemented at the correct layer so a project module can replace it without changing core.

## Service, Facade, Controller, Router Pattern

Typical flow:

1. Router defines HTTP contract.
2. Controller maps request input into Nodics request context.
3. Facade owns orchestration/policy boundary.
4. Service owns business behavior.
5. Generated service/model owns schema-driven persistence when applicable.

Do not put database details directly into controllers. Prefer service contracts so behavior remains overrideable.

## Pipelines, Hooks, Events, And Interceptors

Nodics uses dynamic behavior extension points. These are platform capabilities, not accidental complexity.

When modifying pipeline or interceptor behavior:

- preserve execution order
- preserve context propagation
- preserve error traceability
- preserve module ownership metadata
- avoid hardcoded module checks
- add tests for negative and override scenarios
