# backoffice

[Governed application setup](llm/contracts/governed-application-setup.md) coordinates
full-catalogue publication approvals before opening stock and coupon contributions.
Guided release validation and installation use the active nImport service
when the current runtime owns the target. Peer calls use verified HTTPS. Both
paths retain the original signed human.

BackOffice owns backend registry, discovery, compatibility, readiness projection and bootstrap for the separate Axis frontend.

Bootstrap receiver placement and the standard Staged setup target come from
nConfig ownership. BackOffice derives the default registry lease namespace from
the deployment environment. [Registry contract](llm/contracts/capability-registry-contract.md#configuration-boundary)

Request diagnostics use the module-owned status definitions and field-specific
validation details. A rejected bootstrap option is an invalid BackOffice request;
it is not a module-registration attempt or permission to start setup.

Business APIs remain with their capability owners. Registry observations do not activate runtimes or grant authority; repairs retain explicit permission, revision, publication and data-completion gates.

See the [implementation and operations guide](llm/contracts/backoffice-operations-guide.md)
for verification commands, customization and qualification limits.

For documentation installation, CMS Staged verifies the fixed BackOffice caller,
preserves the human identity, pins the configured pack and delegates to nImport.
System reports status. Approval and Online publication remain separate.

The `docs-backoffice` baseline keeps current operator admission and frozen reviewer guidance. It selects one `0.0.0` version per canonical record.
Tests pin earlier payloads and reviewer guidance. Source validation grants
no installation, review or publication.

Read [owner guidance](AGENTS.md). Extend configuration, services, providers,
schemas and runtime layers through the guide’s extension points. Preserve owner checks.

## Responsibilities

For dependent imports on one runtime, select `batchBoundaryBefore: true`
(default false). Preserve original authority and separate replay keys.
See [batch boundaries](llm/contracts/governed-application-setup.md#preparation-import-batch-boundaries).

[BEFORE observation](llm/contracts/governed-application-setup.md) uses
`backofficeApplicationInitialization.readinessWorkers` (default 4, range 1–16)
for independent reads. Preserve order, fresh authorization and separate write admission.

Aggregate Media readiness failures remain visible without fabricated asset
dependencies or repair actions. Exact asset evidence retains owner handoffs;
see [Media readiness projection](llm/contracts/backoffice-governance-contracts.md#stored-preparation-and-separate-media-approval).

[Operational inventory](llm/contracts/backoffice-governance-contracts.md#operational-readiness-aggregate)
requires valid counts from every relevant Media provider. A measured zero is
valid. Missing evidence stays unavailable, even with an application manifest.

[Bootstrap readiness](llm/contracts/capability-registry-contract.md#bounded-readiness-composition)
reuses profile results within one authenticated request and reads bounded Media
CURRENT metadata. Profiles and documentation share the composition budget.
Nested BEFORE checks run serially. Direct reads use the stage budget.
Each request retains independent queues, result order and admission.

Import readiness requires a verified deployment binding and current nService
publication selector. Hold unresolved or ambiguous targets. Media and publication
owners handle their own preparation.

See [Responsibilities](llm/contracts/backoffice-operations-guide.md#responsibilities).

## Explicit Exclusions

See [Explicit Exclusions](llm/contracts/backoffice-operations-guide.md#explicit-exclusions).

## Runtime Interaction

Module Health's explicit refresh always uses the existing availability observer.
Contract discovery additionally requires an enabled discovery policy and an
advertised module-owned discovery descriptor. A module without that optional
descriptor still refreshes health; `discoveryRequested` remains false. No System
path is inferred. See the [observer contract](llm/contracts/backoffice-governance-contracts.md#explicit-module-health-refresh)
and `test/backofficeHealthRefreshDiscovery.test.js`. Missing or malformed observation
limits hold work and leave health unknown. Worker and queue capacities must
both be positive. Administrative refresh requires a human and a
tenant-consistent principal before it can consume its configured allowance. Setup,
Media preparation and readiness forward credentials only over verified HTTPS
and refuse redirects. Media uploads use the secure endpoint of the selected lease.

[Batched lease snapshots](llm/contracts/backoffice-governance-contracts.md#batched-lease-snapshot-work)
retain per-item authority and partial failure handling. Secured diagnostics
report numeric bootstrap and readiness timings without caching authority or requests.

See [Runtime Interaction](llm/contracts/backoffice-operations-guide.md#runtime-interaction).

## Operational Readiness Timeline

See [Operational Readiness Timeline](llm/contracts/backoffice-operations-guide.md#operational-readiness-timeline).

## Go-Live Recovery Matrix

See [Go-Live Recovery Matrix](llm/contracts/backoffice-operations-guide.md#go-live-recovery-matrix).

## Guided Repair Execution

See [Guided Repair Execution](llm/contracts/backoffice-operations-guide.md#guided-repair-execution).

## Runtime Communication Diagnostics

See [Runtime Communication Diagnostics](llm/contracts/backoffice-operations-guide.md#runtime-communication-diagnostics).

## Customization

See [Customization](llm/contracts/backoffice-operations-guide.md#customization).

## Application Bootstrap Acceptance

See [Application Bootstrap Acceptance](llm/contracts/backoffice-operations-guide.md#application-bootstrap-acceptance).

Registration shares source discovery only within one operation and its atomic
retries. Check signed scope and ownership per lease.

Group reconciliation pages the complete tenant/project catalogue once per runtime
batch. Stop before writing on page failure. Preserve canonical/legacy order,
serial revision checks and fresh functional observations. Never reuse snapshots
across operations or infer activation.

Unchanged heartbeats write only `lastObservedAt` against the current decision
revision after fresh canonical/legacy reads. Reconcile changed metadata normally.
Heartbeat success proves neither activation nor installation or approval.
See `test/functionalModuleHeartbeatWrite.test.js`.

Backend operation forms may declare bounded receipt fields and a local next-step link. Axis shows only acknowledged scalar values and destinations in the current authorized navigation. Presentation metadata grants no operation or destination access; domain owners retain validation and approval authority.

Lifecycle action projection preserves the established ACTIVE default when an admitted owner omits its state, and retains explicit PREVIEW, DISABLED and HIDDEN states. Runtime aggregation and permission filtering remain separate; visible metadata never authorizes execution.

Normal Axis admission may request `includeOperationalReadiness=false` on the existing
secured bootstrap. Only the optional diagnostic sweep is omitted; documentation,
functional eligibility, employee policy and Axis baseline admission remain fresh
and awaited. The default remains the complete report. See [projection and
on-demand observation](llm/contracts/capability-registry-contract.md#diagnostic-projection-and-admission)
for compatibility, failure handling and focused verification.

Assurance fixtures retain current owner contracts: a publication target declares
`publication: STAGED`, and its resolved binding carries explicit canonical
`targetAuthority.publication`; reviewed observation plans retain their separate
diagnostic runtime-role evidence. Registration fixtures expose effective module
schemas through `NODICS.getModule` as well as source metadata. Never bypass owner
validators or widen production authority to repair a mock. Evidence, contribution,
Profile-registration and Media-retry tests protect these boundaries (Media retry
and status-fanout suites require their declared Mocha runner).

Navigation tests separate documentation metadata from primary navigation.
Media review presentation preserves empty workspace defaults and cannot register
workspaces or grant access.


Navigation candidate validation retains exact inherited route shortcuts from the
fresh authorized effective composition. Presentation such as labels and order may differ
for these shared routes; stable identities, permissions, state, parents and
execution descriptors must match. New, foreign-scope or changed conflicting
shortcuts and repeated identities refuse. The Framework owner supplies this
behavior without project-specific alias lists or weaker runtime admission. See
`test/navigationCandidateInheritedAliases.test.js` and the registry contract.

## Source-owned session recovery guidance

For the disabled-by-default Local reset, BackOffice projects system owners
from deployment topology, reconciles current leases and preflights the exact
scope before dispatch. See the [Local reset discovery contract](llm/contracts/backoffice-governance-contracts.md#local-reset-discovery).

See the [source-owned session recovery guidance reference](llm/contracts/backoffice-governance-contracts.md#source-owned-session-recovery-guidance-reference) for exact admission, failure and recovery boundaries.

Owner-qualified preparation releases can also define explicitly selected
ordered blocks. Expand them before hashing/normalizing a profile; keep leaf
defaults with their capabilities and reusable journey composition with its
accelerator. Resolve omitted target roles from existing deployment metadata only
for selected blocks. Preserve cycles/size refusal, variants, exact stage order
and independent owner authority. See [module-owned preparation blocks](llm/contracts/governed-application-setup.md#module-owned-preparation-blocks).

Activation package routing reuses nService's canonical metadata resolver after
observed source facts and actual project differences are merged. A named receiver
without a resolved server is not local to this host. Preserve source-owned
required/USER/ACTIVATION semantics, exact target receipts, original authorization
and ordinary nImport completion checks. See
[activation target discovery](llm/contracts/backoffice-governance-contracts.md#activation-target-discovery).

Keep acceptance scenarios and retained evidence in project testing inputs.
The existing projectRuntimeAcceptance API supplies them only when the owner
command is invoked and preserves explicit environment bindings. Reuse metadata
for deployment facts; generic defaults, assertions and independent execution,
approval, tenant and preflight gates remain here. See [input ownership](../../../nodics.foundation/modules/nTooling/llm/contracts/tooling-governance-contracts.md#acceptance-only-project-inputs).

## Readiness receipt checks

Opening the Axis readiness inspector checks the current owner state. A saved receipt matches one observation. Missing proof leaves an actionable failure. Review a specific warning by code and property path. See the [readiness contract](llm/contracts/backoffice-governance-contracts.md#durable-readiness-observations-and-startup-review).

## Follow an interrupted setup

Review the ordered import steps in Axis. A release can be current while an earlier acknowledgement is missing. Review that preparation with the original account. Continue checks the outstanding result first and keeps later groups waiting. If the owner cannot confirm it, use the original import history. Refresh never restarts the group. Site publication requires its own readiness checks and authorized action.

A blocked Online publication keeps setup unavailable. Review the CMS diagnostic before continuing. An approval repair is confirmed only when the same publication, revision and Workflow return an actionable review task.

## Reading operational status

Use the recovery action for the affected section. Documentation navigation requires a matching Online profile and a positive or unnecessary Media decision. If delivery is unclear, inspect the original publication and reader access before scheduling another operation. Knowledge source counts describe indexing. Verify an answer with the intended reader and check the citations separately.

A repair that loses its reply holds its original target. Repeat the exact authorized request to reconcile the recorded result. A different key, a restart or elapsed time cannot release that claim. Use the owner workspace for any remaining work after partial success. Batch plans do not dispatch repairs.

## Per-node configuration and communication

Technical Overview shows configuration observations by enrolled instance. Compare replicas of the same logical server. A missing, expired or inconsistent observation needs investigation. Check the source and receiver separately when a call fails.

- [Incident repair binding](llm/contracts/README.md#incident-repair-binding). Bind the incident blocker and signed Enterprise to the existing durable repair intent.

- [Owner proposal checks](llm/contracts/README.md#owner-proposal-checks). Pass a single reviewed Media target and digest through the existing readiness contract.

## Service access visibility

BackOffice filters each registered workspace for the signed user. See [service access navigation](llm/contracts/capability-registry-contract.md#service-access-navigation).
