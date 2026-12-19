# nDynamo AI Contracts

Activation decisions and claims use acknowledged exact-revision updates with
their lifecycle evidence in the same record. The policy requires the persisted
ACTIVATING actor and revision before owner execution. Never retry an uncertain
claim or completion automatically. Approved router activation and rollback
require a confirmed result for exactly one selected configuration. A saved
snapshot alone cannot establish that its routes were registered. See the
[activation lifecycle and migration guide](../examples/revision-safe-activation.md).
The active governance owner enables [durable property activation](../examples/durable-property-activation.md)
by default, with atomic override/audit storage and startup/event refresh. Request-state CAS
is not an all-node transaction. Optional due dispatch uses CronJob, not a new
scheduler. Path removal and rollback require a new reviewed durable commit;
uncertain activation can reconcile only from exact stored evidence. Distributed
live acceptance remains separate; preserve the documented deployment opt-ins.

This folder contains module-specific AI/developer contracts for `nodics.foundation/modules/nDynamo`.

Use these files for rules that are more specific than root `AGENTS.md` and the module `AGENTS.md`, especially extension boundaries, override expectations, testing rules, security constraints, and generated-artifact responsibilities.

Governance artifact reports consume loaded registries and their existing
`xNodics.overrideTrace`/`memberOrigins`. Never reconstruct runtime precedence by
scanning generated files underneath a later server module. `finalSourceModule`
is the latest artifact contributor; `memberOrigins` identifies an inherited or
replaced method's contributor. Source paths identify contributions, not a transfer
of capability ownership. Do not serialize functions or configuration secrets.

## Offline Report Target Selection

`DefaultGovernanceReportGeneratorService` reuses nTooling's argument normalizer,
project server resolver and module-root resolver. Framework-root invocation uses
the existing persistent repository-build composition. Visit each resolved root
once: the composition already declares Foundation and must not rediscover it or
the non-runtime framework repository recursively. Do not add a second topology
scanner, command registry or configuration loader.

Explicit environment/server/node arguments override inherited selection. Bind
the resolved server/environment during nConfig preparation and restore process
selection in `finally`, including failure. Missing/unknown project targets and
duplicate target options must fail. Keep server-owned output and effective loader
traces. Reporting may call `prepareBuild`, `initUtilities` and `loadModules`, not
runtime start, entity/provider initialization, data import or database operations.
Module/pre-script hooks must preserve the existing generation-only build contract.
Focused target and failure tests remain in the already registered
`test/governanceReportMaturityMatrix.test.js` entry.

## Per-node property acknowledgement

The existing secured nSystem governance summary exposes `propertyAcknowledgement` from the persistence owner. Read the committed revision without refresh/apply, compare it with this node's in-memory watermark, and return only tenant/runtime coordinates, timestamps, revisions, sequences and state. `CURRENT` establishes only the responding replica. `STALE`, `NOT_APPLIED`, `MISSING` and `INCONSISTENT` never imply convergence or permission to replay a mutation. A failed owner read remains an error. No values, private fences or secrets enter this projection.

Property authoring and rollback validate against the same retired paths used
by the configuration source audit. Restore verifies the original snapshot and
projects only supported paths into effective tenant configuration. Stored
audit entries, revisions and fences retain their original values.

## Runtime schema search activation

The approved schema activation pipeline resolves each selected tenant's logical Search model from its effective schema and owner registry. Search assigns the contributing module and schema when the adaptor omits them and rejects conflicting ownership. Model preparation and index updates each finish once, after the selected work completes. An owner failure goes to the existing activation error and audit path. Retirement bindings retain the Search owner's historical-read behavior.

## Committed revision recovery

Preserve the logical server and tenant key, sequence checks, tombstones and read fences. Only an admitted refresh or startup can install the committed snapshot. A repeated sequence with a different revision fails. Keep the approval, audit and every uncertain activation intact. Publishing an event always leaves cluster acknowledgement to observed replicas.
