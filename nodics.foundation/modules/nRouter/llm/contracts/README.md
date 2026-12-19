# nRouter AI Contracts

## Sensitive Request Capture

See the [private capture and entry contract](request-capture-privacy-contract.md).
Trusted metadata, pre-parser suppression and exact-object proof are independent
of domain authorization; upstream APM/custom sinks remain deployment gates.

This index routes developers to nRouter's schema exposure, token admission, route permissions and HTTP boundary contracts.

Keep capability-owned exposure separate from permission and token admission. Layered configuration may narrow policy; discovery and OpenAPI do not authorize execution.

Detailed material is preserved in the adjacent [contract guide](routing-governance-contracts.md). This README is the discovery index, not a replacement authority or evidence that runtime qualification passed.

Read [owner guidance](../../AGENTS.md) before changing behavior. Customize through the established later-loaded configuration, services, providers, schemas and runtime layers described in the guide; do not copy framework owners or bypass their invariants. Verification commands and their limits are retained in the guide. This documentation-only reorganization runs no behavioral tests or operations.

## Schema Exposure Tests

See [Schema Exposure Tests](routing-governance-contracts.md#schema-exposure-tests).

## Configurable route permissions

See [Configurable route permissions](routing-governance-contracts.md#configurable-route-permissions).

## Token-type boundaries

See [Token-type boundaries](routing-governance-contracts.md#token-type-boundaries).

## Resource-oriented route keys

See [Resource-oriented route keys](routing-governance-contracts.md#resource-oriented-route-keys).

## HTTP boundary defaults

See [HTTP boundary defaults](routing-governance-contracts.md#http-boundary-defaults).

## Deployment-bound service access

See [Deployment-bound service access](routing-governance-contracts.md#deployment-bound-service-access).

## Capability-owned exposure defaults

See [Capability-owned exposure defaults](routing-governance-contracts.md#capability-owned-exposure-defaults).

## Configured browser-origin construction

See [Configured browser-origin construction](routing-governance-contracts.md#configured-browser-origin-construction).

## Declared remote module API prefixes

Static outbound URL construction retains a capability's package prefix even when
its implementation is not in the local raw module graph. For an exact module in
`runtimeIdentity.remoteModules`, `prepareUrl` reuses nConfig's bounded
`resolveInstalledSourceDescriptor` only when raw metadata is absent. It reads
package metadata without registering modules, loading configuration/services or
activating schemas. Missing/ambiguous selected source fails before URL assembly;
never return a partial URL or guess its prefix. Existing endpoint selection and
service-token/permission checks remain separate. No runtime registry snapshot is
required for this static path. See `test/declaredRemoteModulePrefix.test.js`.

Conditional published-resource reads use the Framework-owned `If-None-Match` request header and exposed `ETag` response header. CORS must admit this header only for already-approved origins; it grants no business permission. Retain override removal and denied-origin coverage in `httpHardeningContract.test.js`.

## Purpose-restricted routes

When signed accessRestriction is present require the same explicit restrictedPurpose on the selected operation before permission and compatibility checks. An omitted purpose denies restricted access. Ordinary role, owner and scope checks still apply.
