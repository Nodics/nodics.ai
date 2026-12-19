# cronjob Agent Contract

This file gives AI coding agents mandatory guidance for this Nodics module or package boundary.

## Inheritance

- Follow the repository AGENTS contract: `../../../AGENTS.md`. The nodics.process guidance is in `../../AGENTS.md`.
- Follow global AI/development guidance: `../../../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`.
- If a deeper child module has its own `AGENTS.md`, follow that file for changes inside the child module.

## Module Work Rules

- Treat this directory as a layered Nodics module boundary when it contains `package.json`.
- Keep capabilities stable and make implementations replaceable through the module hierarchy.
- Do not hardcode project, environment, server, node, tenant, or customer behavior into reusable framework code.
- Put configurable behavior in layered configuration, schemas, routers, services, pipelines, data, and runtime governance.
- Update the concise `README.md`, canonical documentation content, `llm/contracts`, `llm/examples`, generated context, and tests whenever behavior or extension contracts change.
- Use `llm/contracts` for exact module-local AI/developer rules, `llm/examples` for approved patterns, and `llm/generated` for source-derived facts. Do not add a module-local llm README file; this `AGENTS.md` is the AI navigation and behavior entrypoint for the module.
- Generated files must be recreated from source definitions; do not hand-maintain generated artifacts as source of truth.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

New job target execution requires current operational admission. Forward the authenticated runtime principal to Process; preserve already-running job completion/recovery on business deactivation.

Runtime state writes belong to `DefaultCronJobRuntimeService.persistRuntimeState`.
Only owner-created wrapper identities may use canonical system identity for the
fixed bookkeeping fields. Never pass this identity to Process/domain actions,
accept a caller-created wrapper, or allow definition/activation edits through it.
Keep tenant/code/node predicates and require an exact update acknowledgement.

Process handoff preserves configured business context but Cron owns `source`,
`cronJobCode`, `cronJobTenant`, `scheduledExpression` and `firedAt`. Apply those
trusted values last; configured context must not forge scheduler provenance or
change the verified principal. These metadata values are never authorization.

Inactive schedule provisioning is owned by `DefaultCronJobScheduleDraftService`.
Read `llm/contracts/inactive-schedule-drafts.md` before changing its APIs or Axis
renderer. Private Cron target records, scoped review, insert-only persistence, exact
acknowledgements and non-replaying inspection are mandatory. A saved draft is
not a qualified Process trigger, source assignment or activated schedule.
Optional source bindings are inert, exact policy-fingerprint associations. Validate
them against approved Process context; never treat them as a source grant or an
activation receipt. Source-aware Axis surfaces must exclude unbound/stale choices.

Startup retry timing is cronjob.processRetrySleepTime, defined by this consumer.
Only explicit Boolean true enables startup scheduling. A host without lifecycle-ready hooks uses a positive, bounded millisecond timer interval. Native lifecycle readiness and shutdown remain authoritative. It is independent of EMS retry timing; do not restore a shared global delay.

Scheduled-execution acceptance belongs to Cronjob. Register the command through
the owner tooling catalogue. Keep its timing defaults in the acceptance command.
Projects supply only reviewed schedule selections and runtime operator sessions. Use the canonical lifecycle, run and persisted job
APIs. Never create schedules, call domain work directly or treat an HTTP run
acknowledgement as execution evidence.

Manual run admission must reuse the existing pooled wrapper. Never restore a temporary manual timer or allow replacement/removal of a running wrapper. Preserve safe failure and timing evidence and the single-node SKIP/no-replay boundary. See the execution failure and overlap contract.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.cronjob.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

Keep acceptance scenarios and retained evidence in project testing inputs.
The existing projectRuntimeAcceptance API supplies them only when the owner
command is invoked and preserves explicit environment bindings. Reuse metadata
for deployment facts; generic defaults, assertions and independent execution,
approval, tenant and preflight gates remain here. See [input ownership](../../../nodics.foundation/modules/nTooling/llm/contracts/tooling-governance-contracts.md#acceptance-only-project-inputs).

Keep [inactive import admission](llm/contracts/inactive-schedule-drafts.md#recheck-the-owner-trigger) bound to the same owner trigger and current target after asynchronous checks.
