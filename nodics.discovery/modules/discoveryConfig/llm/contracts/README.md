# discoveryConfig Contracts

`discoveryConfig` owns generic index configuration, source mix, query profile, facet profile, ranking profile, and publication policy schemas.

Domain modules may reference these records, but domain-specific nouns and source providers stay outside this module.


## Qualified configuration reads

`DefaultDiscoveryConfigurationResolverService` uses fixed internal
`/internal/configuration/index` and `/internal/configuration/query-profile` reads through
`DefaultModuleService.invokeModule`. The implementing owner defines
`discovery.config.targetAuthority`: explicit publication from the existing context
binding, with optional server/environment deployment pins. No role label or
physical host name is embedded in reusable code.

Local reads preserve the existing actor context. Remote requests carry only the
bounded tenant/query/page-size body; DMS supplies the existing internal credential.
The two routes require service tokens, `discovery.config.read` and the existing
scoped runtime module grant. Generic schema routers are disabled, so marking this
module callable does not expose generated CRUD. The controller binds middleware
tenant/actor and the owner fixes CURRENT status and a one-record first page in
generated `searchOptions` with the original local actor. Use the generated
match count to refuse an ambiguous CURRENT selection. This adds no grant.
A consumer's loaded source is not proof of local state ownership: DMS respects
remoteOnly, active-module state and publication. Missing owner qualification,
authorization and transport failures propagate. Configured profile fallback is
allowed only after a successful empty lookup (or the existing no-profile-code
path). Reject failed, ambiguous and malformed responses. Domain callers retain their separately owned
error policies; this does not silently change those policies.

Projection writes and physical index retirement use the fixed operations owned by
[Discovery Projection](../../../discoveryProjection/llm/contracts/README.md).
Generation state and retirement receipts use the fixed operations owned by
[Discovery Publication](../../../discoveryPublication/llm/contracts/README.md).
Each owner checks its own authority and operation scope. Domain orchestration
keeps private lifecycle context with the originating caller. Stateless builders,
planners and source providers can load with that caller.


Internal routes use the shared `moduleInternal` category. nRouter supplies
its `inheritUnknown: true` default. Registration preserves nRouter's existing unknown
category denial or common default; it never enables a service, grants permissions
or qualifies a provider. Later explicit category overrides remain supported.
See nRouter's capability-owned exposure contract and
`apiExposureOwnershipContract.test.js` for default, denied and override evidence.

Discovery index records define the engine, owner and index type, and lifecycle
status through the owner schema. The configuration resolver selects the current
tenant record through the existing module authority. Compatibility profiles
apply when a qualified lookup returns no record. Transport and authorization
failures propagate through the same owner path.
