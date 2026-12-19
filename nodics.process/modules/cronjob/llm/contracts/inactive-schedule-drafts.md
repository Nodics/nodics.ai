# Inactive Schedule Draft Contract

Reviewed lifecycle is independently enabled through `activationEnabled: false`
by default. `DefaultCronJobScheduleLifecycleService` rechecks the exact original
actor/draft, approved target and Process-published version, persists revision-CAS
intent before one runtime dispatch, then verifies the actual matching timer.
Never infer activation from a generic success string or missing pool entry.
Inspection/reconciliation never dispatch; explicit deactivation remains possible
with new activation disabled. Preserve local command exclusion so deactivation
cannot race a still-starting activation, while durable CAS remains authority.
Read the [activation guide](../../data/docs-v001/records/documentation/cronjobDocumentationRelease005ComponentData.js#reviewed-activation-and-recovery)
and run `test/cronJobScheduleLifecycle.test.js` plus wrapper/runtime contracts.

Timer pipelines persist bookkeeping through the Cron runtime owner's bounded
`persistRuntimeState(job, model)` method. Its private wrapper binding is not a
browser marker or serializable grant. The method fixes tenant, code and node,
allowlists bookkeeping fields, uses canonical internal identity and requires one
matched native record. Human lifecycle intent/definition updates retain human
authority; Process targets retain fresh scoped runtime authority. Completion must
not acquire a new-work gate that would prevent draining jobs from recording results.

Functional owner: `nodics.process`; runtime owner: `cronjob`. Process retains
definition/version/trigger authority. Copilot retains source and policy admission.
Axis is an authorized renderer, never a scheduler or alternate target registry.

## Admission and Configuration

`cronjob.scheduleDrafts.enabled` binds `NODICS_CRON_SCHEDULE_DRAFTS_ENABLED`
and defaults false. `activationEnabled` independently binds
`NODICS_CRON_SCHEDULE_ACTIVATION_ENABLED` and defaults false. Launch settings
enable the respective operation. Cron reads approved targets from private
`cronJobScheduleTargetRecord` rows in the verified tenant's database. Its
scope is the verified Enterprise and the resolved project, environment, server and node
metadata on the executing runtime. Its target includes an inert `code` and
`label`, exact Process `triggerCode`, approved `expressions` and bounded
flat `context`. No wildcard scope, caller-supplied placement, URL, handler,
credentials, instance identity or version override is accepted. The existing
`cron` parser validates expressions. Deployment operators govern frequency
and runtime timezone independently.

Limits are 100 active choices per scope, 24 unique expressions per target
(120 characters each), 16 flat context entries, 256-character context strings
and 160-character names/labels. Codes follow the canonical letter-led
128-character bound. Cron provenance and principal/credential fields are
forbidden context keys. Keep secrets out of approval records. Capability
responses omit context.

### Target approval

Under the normal Cron v0 API, use the following target management operations.
They require a verified human with `cronjob.lifecycle.manage` plus the governed
runtime configuration administrator group or explicit Platform full access
within its existing scope. The request uses the administrator's verified
Enterprise/tenant and the selected runtime's node. Run it on the intended node.
All three routes use the existing `processManagement` exposure gate. Standalone
Cron inherits nRouter's unknown-category policy and its common default. When
Workflow also loads, its explicit category enablement applies. A later
`apiExposure.categories.processManagement.enabled: false` closes the routes in
either composition. The same human, permission and scope checks apply when open.

| Method | Relative Path | Input and effect |
| --- | --- | --- |
| POST | `/schedules/targets/approve` | `code`, `label`, `triggerCode`, `expressions`, optional `context` and `sourceBinding`, and `confirmed: true`. Inserts one immutable target approval. |
| POST | `/schedules/targets/revoke` | `code` and `confirmed: true`. Revokes the exact target and retains the original evidence. |
| POST | `/schedules/targets/inspect` | `code`. Returns the original scope's target and decision, or `OUTCOME_UNKNOWN`. |

Prepare replacements under a new target code. Revocation takes the target out
of new draft and activation decisions. Deactivate an existing timer through its
separate reviewed lifecycle path. After an uncertain write, inspect the same
target on the original runtime and scope before making any new decision.
There are no startup writes, automatic approvals, public model CRUD or
configuration fallbacks. Start with scoped choices. Reuse an existing active approval that admits the
exact trigger, expression, node, Enterprise and source context for this
request. Do not enter the target again. Configuration alone supplies no
approved record. If none exists, an authorized operator must review the
target once on the intended receiver. A prior draft keeps its target digest.

Every entry point requires a verified human access principal, exact tenant,
nonempty enterprise/login identity and canonical `cronjob.lifecycle.manage`
permission evaluation. The controller forwards verified identity separately from
the body and marks responses no-store. The private target schema relies on Cron's
scoped admission and its read/write interceptors for generated persistence. The
router and BackOffice model surfaces stay disabled. Keep the common generated
save access and ownership checks in place without adding a separate group policy
for this private record.

An approved target may additionally declare `sourceBinding` with exactly
`moduleName`, `sourceCode` and a 64-character lowercase SHA-256 `policyDigest`.
Its source and digest must equal `context.sourceCode` and
`context.expectedPolicyDigest`; malformed or extra binding keys reject the target.
The binding is included in scoped choices, review and the review identity. It is
an inert association, not source authorization or runtime callback qualification.
Unbound targets remain compatible with the general Cron workspace.

Knowledge's `copilot.knowledge.studio.sourceScheduleDraftsEnabled` defaults false.
When enabled, its inventory contributes the Cron surface only for current source
managers. Axis additionally requires authorized available Cron navigation and
connection, a manageable selected source with a fingerprint, and an exact
module/source/digest match. Unbound, foreign and stale targets are excluded in
this surface. No matching choice means no draft, not fallback to general targets.
Changing source or authenticated scope discards the transient review. Cron still
independently authorizes every request. Enabling this surface never activates a
job or enables provisioning in Cron.

## Review and Persistence

Under the normal Cron v0 API:

| Method | Relative Path | Effect |
| --- | --- | --- |
| GET | `/schedules/drafts/capabilities` | Approved scoped choices and owner copy |
| POST | `/schedules/drafts/preview` | Non-mutating review |
| POST | `/schedules/drafts` | One explicit inactive insert |
| POST | `/schedules/drafts/inspect` | Original save inspection, never replay |

Review accepts only `code`, `name`, `targetCode`, `expression`. Creation adds
`confirmed: true` and `reviewDigest`. Recompute the review from the current approved target and verified actor before save. The digest is a change detector,
not a signature, grant, durable approval record or activation token.

Use `DefaultCronJobService.save` with `options.insertOnly: true`. Persist NEW state
and status, `active: false`, `runOnInit: false`, zero priority, current start time,
fixed Process target/context and owner receipt metadata inside `jobDetail`.
Pass a distinct model copy so hook mutation cannot change the expected receipt.
Confirm the generated `SUC_SAVE_00000` and the original saved row. Inspection
requires `SUC_FIND_00000` for the original actor, tenant, enterprise and draft.
Activation and revocation check that the generated update changed the single
expected record. Contradictory responses leave the outcome unresolved. No scheduler call, Process
execution, automatic retry, upsert or fallback to generic HTTP save is allowed.

The deployment must qualify the existing generated adapter and unique Cron code
index before enabling provisioning. This public schema cannot use the private
`DURABLE_JOURNAL` protocol. Insert-only semantics are not proof of failover
durability, distributed exactly-once execution or multi-record atomicity.

## Uncertain Outcomes

Any exception or malformed acknowledgement after save dispatch returns stable
`ERR_JOB_00011`; it never means the insert definitely failed. Inspect using the
original code and review digest. Read through the canonical generated owner with
exact receipt tenant, enterprise and actor predicates, bypassing item cache and
bounding the result to two records. Recheck the returned scope and immutable
definition fingerprint, not just the response code. Inspection remains available
after provisioning is disabled, but not after the actor loses authorization.

Only the original unchanged NEW inactive record yields `SAVED_INACTIVE`. Missing,
foreign, changed or activated definitions remain `OUTCOME_UNKNOWN`; malformed or
negative persistence results fail. Absence is not permission to insert again.
The fingerprint is stored owner evidence, not tamper-proof audit history. Existing
generic Cron administrators retain their separately governed edit authority.

Axis clears confirmation at dispatch, freezes a saved/uncertain draft, rejects
offline commands, and offers only original-save inspection after uncertainty.
Transient state is scoped to the credential, enterprise and exact connection;
it is not persisted in browser storage. Leaving/reloading the page loses that
transient review, so operators must retain the original receipt through approved
operational evidence before leaving an unresolved save.

## Verification and Extension

Cron owns the standard draft and lifecycle captions in `data/backoffice/schedulePresentation.json`. The two existing configuration paths remain available for individual text overrides. Complete object replacement preserves the optional timing block: Axis displays it only when all six fields are supplied.

Use the owner's scoped approval operations for targets and layer only reusable
presentation and launch options through the configuration loader. Keep the
service in Cron. Preserve all denials,
limits and protocol versions in alternate implementations. Run
`test/cronJobScheduleDraft.test.js`, route/controller/runtime Cron tests and
Process trigger tests. Axis coverage lives in `test/cron/CronScheduleDraftPanel.test.tsx`.
Test target revocation or approval drift, a lost acknowledgement, negative/multiple/count
responses, real inactive activator behavior and original-scope inspection.

See the canonical [operator and customization guide](../../data/docs-v001/records/documentation/cronjobDocumentationRelease005ComponentData.js).

Current lifecycle inspection returns the stored Cron expression, scheduler time
zone and the next eligible tick only when the exact timer is active. Inactive
schedules have no next run. An unavailable next tick does not invalidate the
lifecycle receipt. Axis presents this owner evidence without calculating ticks.

## First target in Axis

When the operator has no eligible target, the general schedule panel can offer a first target. Cron checks the active approval and inspection routes, exposure, manager permission and group. The optional capability contains the node and an opaque digest over the signed actor, tenant, Enterprise and exact deployment binding. Axis echoes the digest in `expectedScopeDigest`. It supplies one exact trigger and expression after confirmation. The owner rejects a changed scope and derives placement itself. Other callers retain the existing request contract.

An unconfirmed write offers inspection only. Axis requires the same target, label, node, trigger and expression with empty context and no source binding. Source-specific schedules keep their own review. The target does not prove a Process trigger exists or is active. Init import, inactive draft creation, activation and a real tick each keep their separate checks.

The historical indexer Core section is explicit for inspection and recovery.
An ordinary Core import must never create its old jobs. A selection cannot
restore a retired owner or turn a callable or internal HTTP job into a Process
trigger. Compare the action and owning module before considering the cadence.

## Recheck the owner trigger

Distinguish these paths before reserving a job code.

| Starting point | Next action |
| --- | --- |
| Approved target, no job | Choose the target for draft preview. Verify the original actor, tenant, Enterprise, node, expression and source. Save the confirmed digest once. |
| Existing reviewed draft | Inspect the original draft receipt and current target. Use the distinct lifecycle command for activation. |
| First signed Init import | Cron binds the same draft receipt as manual review to the original inactive job. Inspect the saved job before separate activation. |
| Previously imported job without a draft receipt | Keep it inactive. Admission checked the target and trigger but did not establish a signed draft. Do not insert a second job, overwrite the row or invent an acknowledgement. |
| Uncertain save, activation or tick | Inspect the original job, revision and execution outcome. Never start a second firing to test the first. Revoking a target does not prove the timer stopped. |

On the signed operational Process path, Cron reviews the owner-authored
definition for the employee who selected the Init release. The original
actor, Enterprise, tenant, target and both digests travel in the existing
`jobDetail.scheduleDraft` on the first insert. The authored start, priority
and logging choice remain intact. Preview writes nothing. A later target
match cannot supply a missing original receipt.

For an inactive Init draft, require the exact inactive DRAFT Process CRON trigger, its owning module and job code. Require one reviewed target matching that trigger, node and expression without source binding or added context. After Process resolves, recheck management permission and scope, input rows and unique unchanged target before admission. Import cannot activate a schedule.

## Job results

Accept a direct or internal job outcome only when its transport and owner reply agree. Preserve bounded progress and owner recovery counts. A refused or contradictory result must reach failure handling. An inactive definition cannot activate a timer or select a different receiver.
