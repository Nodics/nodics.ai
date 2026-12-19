# Recorded release preparation

The Import owner provides bounded, operator-driven continuation of one immutable release plan. It does not orchestrate publication, approval, compensation or cross-domain workflows; those retain their existing owners and Process contracts.

## API and authority

The existing POST `/{init|core|sample}/install` accepts optional `continuation: true` and `executionCode`. All native route permissions, destination, tenant, exact-release, prerequisite and installer admission still apply. The response carries the owner catalogue and execution evidence. One call dispatches at most one pending release. Existing synchronous clients retain their contract when continuation is omitted.

GET `/{type}/executions` lists the current native operator's plans for this runtime, project, environment, tenant and enterprise. GET `/{type}/executions/:executionCode` reads one same-scope receipt. Neither GET executes, creates, reconciles or retries work. The list uses `data.dataReleases.continuationHistoryLimit` (Framework default 20; validated maximum 100). A current permission projection controls presentation; every continuation reauthorizes the actual command.

The immutable plan includes ordered release codes, versions, checksums and foreign receipt-only prerequisite references. The deterministic receipt binds that plan to the authenticated scope. A caller cannot supply a plan object, persistence model, actor, execution admission or destination. A pinned execution code must match the requalified current source exactly. No credential or bearer token is persisted.

## Persistence and recovery

`dataReleaseExecutionRecord` is a router-disabled, administrator-policy generated model with a unique code and database-managed revision. Native command admission precedes internal evidence persistence. Begin is insert-only; competing starts cannot overwrite a receipt. Before an import effect, a revision-fenced intent changes exactly one pending step to RUNNING. Only a matching installation CURRENT receipt with the same execution ID, release version and checksum acknowledges completion. Custom installers may have no ordinary importRun ID; their exact installation receipt remains required.

READY permits one next stage. COMPLETED is an idempotent readback. RUNNING or UNCERTAIN never redispatches a release. A continuation in those states may reconcile a subsequently established exact owner receipt and returns without dispatching another stage. Missing, failed, foreign or mismatched receipts stay inspection-only. There is no elapsed-time takeover, queue worker, blind retry, or promise of row-level recovery from an importer killed mid-write. Explicit repair remains a separate governed owner operation.

Read-only validation can attach the original actor's existing execution without creating evidence. Dry-run impact remains the importer's actual available release/record evidence; continuation does not invent create/update counts.

## Owner-proven recovery of one failed Core first install

The original human can explicitly request one bounded repair through `POST /core/install`. Supply the original single `releaseCodes` entry, its `expectedReleases` version, `continuation: true`, the original `executionCode`, and `recoverFailedRun` containing the original `runId` and `expectedExecutionRevision`. The receiver reauthorizes the human, Enterprise, tenant, server, exact source and checksum. Direct receipt reads and ordinary continuation remain inspection-only when the result is uncertain.

The initial execution must still have its sole running step, original uncertain revision and original failed first installation. The installation claim must cover exactly one real import by the same actor and type. The original run must identify every failed dispatch by unique source record, with zero successes and zero skipped operations. nImport rechecks the selected member bytes. The active destination schema owner must independently prove zero writes for **every** failed operation against the original owner evidence and current storage. Unavailable, ambiguous or conflicting evidence stops before the repair intent. Current qualification applies to the Localization Core bootstrap pointer guard.

One compare-and-set checkpoint records the rejected run, fingerprint, correlation, original revisions and exact failure record keys before retrying the immutable plan through ordinary nImport. The original failure history is retained. The installation claim is fenced to the failed preimage. A repeated explicit repair after success, failure or loss of acknowledgement may inspect or reconcile the already dispatched attempt. A change of actor, deployment, release bytes or prior scope cannot reuse the receipt.

## Consumers

Axis reads catalogue continuation support before choosing this mode, shows recorded preparations on the same import workbench, and reloads receipts from the owner. Continue and reconciliation require explicit user actions; refresh is GET-only. An uncertain response triggers inspection, with no mutation retry. Setup preparation can select the same mode for a compatible owner group, retaining completed releases in the plan and returning after one stage. Publication remains a separate action.

## Qualification

The owner tests cover reload, a new service instance, concurrency, failed intent persistence, source changes, actor/tenant/service denials, revocation and lost acknowledgement. Live acceptance must additionally retain exact owner receipts, record identities and write timestamps before/after a real restart, plus Axis evidence. Source-only checks do not close that acceptance.

## Interrupted ordered work

Validate the scoped plan and revision on every read. Ignoring already-current members, a completed prefix may be followed by at most one running intent and then pending work. Reject duplicate members, work after a gap and inconsistent totals or states. An explicit execution code must resolve the original record. A missing record cannot start a replacement. The initial preflight must match the complete ordered plan.

Before an unfinished execution advances, each skipped or completed member needs a unique, active CURRENT installation with matching tenant where recorded, version, checksum and recorded run when present. A completed member must also belong to this execution. Recheck the next candidate's actual status before claiming its revision. A running intent needs one matching active installation before acknowledgement. If evidence is insufficient, keep it held. Leave completed history available for inspection independently of subsequent deployments.
