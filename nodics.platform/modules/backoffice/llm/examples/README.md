# BackOffice AI Examples

When extending catalogue renewal, an unchanged observation writes only
`lastObservedAt` with the existing `catalogueRevision` predicate. Do not send the
previous full metadata snapshot: a different runtime may already have added new
membership without changing that administrator decision revision. Preserve fresh
canonical/legacy reads and normal reconciliation on a CAS miss. The interleaving
and administrator-race cases in `test/functionalModuleHeartbeatWrite.test.js`
demonstrate the boundary; no timeout, lease or activation change is needed.

Future examples should show safe module registration, catalogue filtering,
client-safe connection metadata, and project overrides. Examples must not
contain usable credentials, arbitrary remote URLs, or frontend executable code.

BackOffice resolves the CMS Staged connection from the configured target module and publication using the active deployment. A deployment or profile can override the connection and timeout when it needs a different receiver. A deliberately disabled profile requires its own selection, and owner registration is required before remote dispatch.

Acceptance consumers read the selected environment through nTooling, then use
`projectRuntime(profile, { role: "WCMS_STAGED" })` (or the capability's own role).
Override an ambiguous role with an explicit server selection; reuse its port and
launch descriptor rather than repeating either in environment acceptance metadata.

Operator-triggered application and remote activation imports forward the
authenticated human bearer to the configured nImport owner. Require a human
principal and bearer before execution; do not substitute the group-free runtime
credential or add administrator groups to it. Status/preflight retains the scoped
runtime credential. nImport still enforces the operator's import permission, tenant,
release governance and schema access at the destination.
## Health-only module refresh

A callable registration may publish health coordinates without an optional
`backoffice.discovery` descriptor. An authorized explicit module refresh observes
its existing readiness endpoint and acknowledges `discoveryRequested: false`.
Do not add an OpenAPI path or enable discovery to make that operation work.
When the owner contributes discovery, the same explicit refresh uses the shared
eligibility and strict native URL checks. See the composed owner regression in
`test/backofficeHealthRefreshDiscovery.test.js` and the [contract](../contracts/backoffice-governance-contracts.md#explicit-module-health-refresh).

Customize session guidance through the existing `backofficeAxisPolicy.sessionRecoveryPresentation` source fields. Keep both bounded nonempty strings; explain saved/checkpointed work and pending-action inspection. A PUT policy update must not persist a copy of these source defaults.

For repair qualification, preview one owner target, execute with a stable idempotency key, restart the dispatcher and repeat the identical request. Confirm the same durable receipt and no second provider dispatch. A conflicting key remains locked while evidence is uncertain; owner reconciliation may close only the original effect. See `test/backofficeDurableRepairEvidence.test.js`. Generic batches stay disabled.

## Review one startup warning

Select the property path when two warnings share a code. Refresh the inspector and compare its time, owner action and receipt. A missing receipt or changed deployment requires a fresh observation. An acknowledged warning still appears. See [restart and refusal cases](../../test/backofficeReadinessEvidence.test.js).

## Read an interrupted setup

A site imports a catalogue, a reference release and its content in order. If the reference installation is current but its checkpoint remains open, inspect that original receipt. Ordinary initialization stays unavailable. Reconciliation checks the reference result without an upload, another installation or a CMS call. A later explicit action can prepare content. See [preparation receipts](../../test/applicationPreparationReceipts.test.js).

## Verify a returned review

When the task owner returns a waiting reviewer for another revision or Workflow, retain NEEDS_PROCESS_REVIEW. Confirm repair only on the exact pending review. A blocked CMS route leaves initialization unavailable. See [the application contract tests](../../test/backofficeApplicationInitializationContract.test.js).

## Per-node configuration and communication

Two instances with different expected digests show DIVERGED until their owner reads agree. A denied call needs review of the original grant. A response for one module cannot prove another. An absent response stays UNOBSERVED. Use the affected node’s secured summary for the exact tenant revisions.

## Repair authorization at dispatch

If the owner withdraws a capability during dispatch acknowledgement, leave the original target fenced. A log, alert or suggested remedy cannot initiate a competing repair.

## Incident repair binding

A retry with another blocker cannot reuse a completed receipt. Inspect the original if scope evidence is missing.

## Owner proposal checks

A changed proposal fails before acquiring a new target lock. A completed durable claim can replay after the owner record changes. Verify both in backofficeDurableRepairEvidence.

## Service access visibility

Register the same Pricing providers once. A signed pricing administrator can see the serving Enterprise choices. Only an eligible receiver administrator also sees the Staged service targets. The stored leases remain identical across both views.
