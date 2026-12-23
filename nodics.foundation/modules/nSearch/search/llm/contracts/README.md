# search AI Contracts

## Offline Native Local Bindings

`DefaultSearchConfigurationService.readLocalResetBindings` uses effective active
module configuration plus the existing layered schema/index loaders. It merges
schema-defined indexes with later physical-name overrides without engine startup,
database reads or persisted-index expansion. Return private exact bindings and
merge index contributions by `typeName || fileKey`, preserving runtime logical
override precedence and the original physical cache-lookup name. Return
configured connection handlers; nTooling owns destructive scope/outage admission
and providers own physical UUID/deletion checks. Require default tenant and
environment-prefixed names; retirement bindings fail closed. Physical reset admits
only stopped process-local search caches. Changes to names remain deployment
contributions, not project-specific framework defaults. Missing owners, ambiguous
bindings, foreign names, external caches and unsupported tenant scopes refuse.
Configuration projection and isolated fixtures never prove physical deletion.

This folder contains module-specific AI/developer contracts for `nodics.foundation/modules/nSearch/search`.

Use these files for rules that are more specific than root `AGENTS.md` and the module `AGENTS.md`, especially extension boundaries, override expectations, testing rules, security constraints, and generated-artifact responsibilities.

Database fallback defaults to false. A caller/deployment may intentionally select fallback through the existing search options. Search activation and provider selection remain explicit.

Expected startup skips with effective `options.enabled:false` log at debug.
Missing/invalid configuration or an unavailable engine while search is selected
retain warning/error visibility. Diagnostic classification never enables search,
changes provider admission, or converts a provider rejection into success.

## Logical And Physical Index Identity

The layered definition key and `typeName` identify the logical search model.
`indexName` identifies the physical provider index and may be overridden by a later
deployment layer. Implicit generated-service lookup uses the schema's `typeName`,
with `indexName` fallback for legacy definitions without a logical pointer.
Explicit request selectors remain logical; never rewrite them or introduce a
parallel physical-name registry. Model-specific contributors prefer the logical
definition key and retain the existing physical-key contributor as a compatibility
fallback. Engine creation/existence bookkeeping uses the physical lowercase name.
Tenant/module validation and provider activation remain unchanged.

A deployment that uses environment-scoped physical names may select
`nodics.searchIndexNaming: "ENVIRONMENT_PREFIX"` in its concrete environment
package. nSearch derives a missing static `indexName` from the selected
environment code and the owner definition or schema key, lowercased and
separated by an underscore. Explicit index names still win. Other environments
keep the existing fallback regardless of their deployment class. Persisted
definitions and historical retirement targets never inherit the naming rule.
Startup and offline maintenance reuse the same physical-name resolution.
Changing this selection on an existing deployment requires preserving or
explicitly migrating its physical index identities.

### Persisted schema preparation

Generated index reads use their acknowledged result and paging metadata.
Preparation awaits every selected tenant and applies the persisted definitions
after assembling the complete set. A missing index model service or inactive
engine supplies no persisted definitions. An enabled adapter must implement
`loadSearchSchemaFromDatabase`. New definitions author `moduleName`. Retained
records may be read with `moduleNane` when the canonical field is absent.
Conflicting owners and duplicate logical models fail before registration.
Do not rewrite a retained record or change its physical index during startup.
Provider normalization uses independent input per tenant and keeps explicit zero
weights or sequences.

### Historical Retirement Bindings

An explicit `retirement` field reserves a logical model for an existing physical
target. Startup registers it but must not create the physical index, apply schema
mappings or redirect an active schema pointer to that historical target. This
rule also suppresses provisioning for malformed/null declarations; such metadata
does not qualify a retirement command. The owning retirement service remains
responsible for dedicated ownership, scope, immutable UUID and command admission.
After acknowledged erasure, keep the binding to inspect original durable evidence
without recreating the removed index on restart. Ordinary definitions without
the field retain their existing provisioning behavior. Later layers may change
the registered binding only through the owner lifecycle; changed identity cannot
reuse the original review. Verify both paths with the startup retirement and
logical/physical identity tests.

## Search Readiness And Read-Source Policy

`nSearch/search` owns the canonical readiness contract for search engine health,
configured modules, initialized engines, index rebuild availability, projection
refresh availability, and database/search read-source policy. BackOffice may
aggregate and Axis may render this information, but neither should infer search
health or rendering policy from frontend route state or customer-project flags.

The owner readiness contract must expose safe operator metadata only:

- effective runtime role, engine, fallback flag, and read-source policy;
- configured module count and initialized/inactive engine counts;
- search index rebuild and projection refresh operations;
- Axis configuration visibility route;
- bounded blockers with repair operation/action labels.

Search readiness must not add custom-project configuration burden. Framework
defaults and active module/runtime configuration define the policy, while later
environment or persisted runtime configuration may override values through the
normal layered configuration model.

Policy summaries consume effective module/tenant settings through
`getSearchConfiguration`, including provider overrides. They must not select or
merge `runtimeRoleProfiles`: nConfig has already projected configuration.
`enabledModuleCount` and `enabledModuleCodes` describe configured active modules;
they replace the former role-profile counters. BackOffice projects this owner
summary without a second configuration resolver. Source loading or readiness
reporting never activates a provider or grants module ownership.

Each participating capability defines its own `search.<module>.options.enabled`
default in its framework module properties. nSearch owns generic provider and
fallback mechanics; it must not enumerate business modules under runtime role
labels. Relocation carries the owning module's defaults through ordinary
configuration layering. Customer/runtime files contain only intentional changes,
including an explicit `false` to disable participation.


Readiness is configuration and connection evidence only. It never establishes index or projection freshness from an active client, promises database fallback from the fallback flag, or enables a repair command merely by naming it. Generic search repair entries remain unavailable until an owning command exists; use the application owner refresh/rebuild contract. Missing provider activity evidence is not healthy. Source and query visibility must be verified against the selected published revision.

## File indexing workspace

File indexing uses `<server>/runtimeData/search/<run>/<index>` by default. The base
uses `search.storage.directory` (default `search`) under the runtime storage root. Each run gets its own directory so concurrent
rebuilds of one index cannot clear each other's output. Set `finalizeData` to
`false` to skip file staging. An indexer can override `target.tempRootPath`,
`target.successPath` or `target.errorPath`. Relative destinations start at
the runtime storage root. Absolute destinations select explicit storage locations.
The source path stays independent of these output settings.
