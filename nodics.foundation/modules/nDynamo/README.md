# nDynamo

nDynamo lets an authorized operator preview, approve, activate, audit and roll back supported changes to effective runtime definitions.

An active nDynamo owner persists approved properties and restores them at startup.
Its secured summary reports this node’s expected and applied revision. Each replica
requires its own verification. [Durable property activation](llm/examples/durable-property-activation.md)

A private property read fence holds one committed revision for an admitted owner
operation. It requires enabled persistence, `persistence.requireDurableJournal: true`,
generated compare-and-set and primary-majority readback. Its exact-token release
clears the field to null. The consumer records its operation outcome independently.
[Property read fences](llm/examples/property-read-fences.md)

## When To Use Runtime Governance

Use `nDynamo` when supported schema, route, class, pipeline, access-policy, or
tenant-property behavior must change after deployment and the change needs
preview, approval, activation, audit, and rollback.

Runtime routes use the generated `routerConfiguration` model and its save/update listeners. The activation service evaluates policy and records its audit. Router service removal remains disabled.

Use ordinary module source and layered `properties.js` for versioned defaults.
Use an external secret manager or approved external configuration for secrets.
Do not put every product setting into runtime governance merely because it can
change; select the authority based on lifecycle, ownership, risk, and audit
needs.

## Runtime governance lifecycle

The shared runtime lifecycle supports these configuration types:

- `schemaConfiguration`
- `routerConfiguration`
- `propertyConfiguration`
- `schemaAccessPolicy`

Preview identifies changed paths, affected artifacts, warnings, and destructive
risk without changing runtime state. Activation requests capture that preview,
the requester, reason, correlation identifier, and approval state. Property and
schema access-policy requests additionally store a canonical SHA-256 digest so
the approved patch cannot be substituted before activation. Schema deactivation
previews the authored definition and its affected descendants. A runtime-only
schema is removed. Activation checks the persisted source and effective
preview again before writing. History records the original actor and tenant,
the pre-change schema and the resulting state.

Approval and activation enforce the configured authorization policy. The current
policy requires an actor, not distinct actors for each step. Revision-checked
decisions and activation claims include lifecycle evidence in the same write.
Separate activation-log persistence still has its own failure boundary.
Rollback restores the previous
snapshot through the owning service instead of bypassing its runtime contract.
Property snapshots contain only changed values and absent paths, preventing
unrelated tenant configuration from being overwritten.

Schema access-policy changes use the same preview, approval, activation, audit,
and rollback lifecycle. Developers and AI tools must treat the generated
`schemaAccessPolicy` model as the persisted policy record and the runtime
governance services as the mutation contract for control-plane changes. The resolver reads fresh, acknowledged pages from the configured policy tenant. Malformed policy scopes or an incomplete inventory stop the decision. An active policy with a custom condition requires a resolver that evaluates that condition.

Generic CRUD routers for activation requests are disabled; their model service
is an internal dependency of the dedicated permissioned endpoints. Activation-log
generic routes remain unchanged and must not be described as immutable auditing.
Read the [revision-safe activation guide](llm/examples/revision-safe-activation.md)
for request migration, concurrency and uncertain outcomes. The
[durable property guide](llm/examples/durable-property-activation.md) explains
reviewed key removal, compensating rollback, optional CronJob due dispatch and
evidence-only recovery without replay. All remain opt-in deployment operations.

Runtime schema configuration includes the standard `cache`, `event`, and
`transaction` metadata used by the effective schema. nDynamo persists and
activates the governed change, but nDatabase validates transaction eligibility.
Shared `default` schemas supply inheritance to local owners. Module-specific Search preparation runs only on receivers that include Search. Generated services, facades, controllers and HTTP routes require a concrete module owner. Activation reuses the selected server’s loaded service, facade and controller, including later module overrides. When a governed schema needs a missing generated layer, provide its owner schema through the normal server build before activation. The preflight runs before the schema writer. Live schema routing uses the same receiver, alias and group selection as startup. Previously attached generated paths check the current schema before dispatch.
A transactional schema must use a generated model and service, declare
`transaction.enabled: true` with `sideEffects: 'none'`, and keep cache and event
side effects disabled. Invalid definitions are rejected before activation.

## Security boundaries

Runtime property governance rejects secret-bearing paths and prototype-mutating
keys. Secrets remain owned by external layered configuration or a customer
secret-manager integration. All control-plane routes are secured and carry
action permissions defined by the profile runtime-configuration groups.
Dynamic class inspection, snapshot, update, and execute routes use
`dynamo.class.view`, `dynamo.class.snapshot.view`, `dynamo.class.update`, and
`dynamo.class.execute`. They also declare the `dynamicClass` `apiExposure`
category so local or support topologies can enable them deliberately while
production-like servers keep them unavailable by default. Sensitive paths are
matched by the layer-overridable `runtimePropertyGovernance.sensitivePathPatterns`
property.

The Framework denies generic method invocation through the execute route. Its action
permission controls access to that route. The shipped class schema has no reviewed
operation binding that would authorize a call to a particular method. The route and
service extension point retain their identities. Inspection and save accept the four
registry types declared by the existing class schema. Reading an authored definition
returns its original text, including quotes and newlines.

Persisted class reads require the generated find receipt and unique record codes in the requested tenant. Startup reads every fresh page before applying any definition. Selected event and single-class reads must report a complete result. A rejected or malformed read stops restoration before applying the returned definitions. Startup and event restoration select explicitly active records. A provider response that returns a disabled or unqualified record stops before any definition in that response is applied. A successful empty result has no definitions to restore. A runtime without a generated class model skips this optional source.

## Customization contract

Later-loaded project modules may override preview, policy, activation-request,
audit, cleanup, or rollback services. Extensions must preserve configuration
type compatibility, tenant scoping, immutable approval intent, traceability, and
rollback semantics. Add a new configuration type to the existing lifecycle; do
not create a parallel activation channel.

Externally reachable property changes follow the `propertyConfiguration` lifecycle.
The active owner checks the approved patch and routed tenant before activation.

## Tests

Run `npm run test:suite -- --suite=runtime-overrides` for focused governance coverage. The full
release gate is `npm run test:full`.

Also run generated schema/API contracts when a persisted configuration type or
route changes. Validate positive preview/activation, unauthorized access,
missing authenticated actor, patch substitution, sensitive/prototype path
rejection, stale revision, partial failure, audit correlation, cleanup, and
rollback boundaries.

## Integration And Authority Boundaries

`nConfig` remains authoritative for normal layered configuration and startup.
`nDynamo` governs only the supported runtime-mutable contract. `nRouter` owns
route exposure and authorization enforcement. `nSystem` exposes selected
control-plane APIs. The owning runtime service applies an approved change and
restores its previous snapshot; MCP, BackOffice, CLI, or AI tooling may call
those contracts but must not become another mutation authority.

## Observability, Performance, And Operations

- Correlate preview, request, decision, activation, audit, cleanup, and rollback
  without logging sensitive values.
- Make preview side-effect free and make activation fail closed on digest,
  revision, actor identity, tenant, or policy mismatch.
- Keep activation off high-volume request paths; refresh effective registries
  through their existing events/services.
- Monitor pending age, rejected and failed decisions, activation duration,
  rollback outcome, cleanup backlog, and repeated conflicts.
- Back up governed persistence and verify restoration before high-risk changes.

## Common Mistakes

- Adding a direct property or database mutation endpoint.
- Storing secrets in runtime property configuration.
- Assuming different actors are required without a configured separation policy.
- Recomputing or replacing the approved patch after approval.
- Creating a new lifecycle for one configuration type instead of extending the
  existing governance contract.
- Treating a BackOffice or MCP view as the source of configuration truth.

## Continue

- System control plane: [nSystem](../nSystem/README.md)
- Configuration guide: [How Configuration Works](https://github.com/Nodics/nodics.docs)
- Operations: [Production Operating Model](https://github.com/Nodics/nodics.docs)
- Framework map: [nodics.foundation](../README.md)

## Offline Governance Report

Run `npm run governance:report` from the Framework checkout. From a customer
project, use `npm exec -- nodics governance:report --env <environment> --server <server>`
and add `--node <node>` for a selected node. The report identifies each artifact
member’s contributing source and writes to the selected server’s `generated/governance/`.
[Report target selection](llm/contracts/README.md#offline-report-target-selection) ·
[Invocation examples](llm/examples/README.md#governance-report-invocation)

This capability contributes an inert model-service inventory for [governed Local reset](../nSystem/llm/contracts/local-reset.md).
Deployment selection, environment and tenant checks, confirmation and required services remain mandatory.

Route-category defaults belong to this capability; deployments supply only intentional overrides.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).
