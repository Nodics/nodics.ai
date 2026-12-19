# copilotProvider contracts

Recurring Enterprise and Employee budgets use the same private
`copilotBudget` schema. Profile authorizes administrators and supplies the
Enterprise tenant and active Employee inventory. An Employee allocation depends
on its active Enterprise pool. `defaultLimit` is optional, bounded by `limit`,
and applies when the journal has no current-period override. A zero limit
provides zero capacity. The Framework Init uses the existing Platform owner
identity and preserves installed records.

Historical usage reads two precisely derived accounting periods and filters both
by the same trusted identity and selectors. Do not infer a tenant's history from
another enterprise's records or turn absent matching history into measured zero.
Unresolved queues are oldest-first, 25 calls per page; receipt enrichment is
bounded to that page and never mutates accounting. Calendar selection is bounded
by `accounting.historyPeriods` (1-24), not an arbitrary client-supplied date range.

Manual provider checks require an independent `copilot.provider.check` grant and
the effective selection for that check. Only qualified adapter health methods perform
transport. Never accept a browser URL/credential override, generate a prompt on
check, return raw provider errors or probe automatically on workspace load. See
the [user and operator guide](../examples/historical-usage-and-provider-checks.md).

## Usage Evidence and Inspection

`DefaultCopilotReconciliationService` owns immutable, private generated
measurement receipts and evidence-backed reconciliation. Capture only normalized
measured counters from the trusted provider wrapper before ledger settlement;
no conversation content or credentials. The receipt binds original tenant,
enterprise, principal, period and call. Read identity and digest are rechecked.
No employee API may create evidence or submit measured counts.

Reconciliation requires assistant-read, enterprise usage-read and the independent
`copilot.usage.reconcile` grant. Preview is read-only; execution rechecks evidence
and call state, then commits the measured amount and audit through the existing
period journal CAS. Unknown acknowledgements are not retried. Original-period
repair never charges a new period. Missing evidence leaves capacity held.
Receipt schema and unique-index qualification are prerequisites for opting in;
the default remains disabled. See the [operator contract](../examples/usage-insights-and-reconciliation.md).

Usage analytics aggregate only the authorized filtered ledger. Daily buckets use
the accounting timezone; ranked breakdowns have explicit bounded windows.
Neither omitted rows nor unavailable counts may be turned into zero.

`DefaultCopilotProviderService` is the canonical model-provider entrypoint.
Layered properties select adapters by handler metadata. Adapter names must not
appear in provider-neutral branching logic. Disabled providers are not probed;
credential requirements come from adapter metadata and fail closed.

Selected profiles must be own properties of the effective `profiles` map and
must be objects. Unknown profiles fail before handler invocation. Standard and
streaming paths share the same request validation. Tool declaration validation
is capability checking, never authorization or proof of complete adapter mapping.

Usage normalization preserves unknown input/output/total counts as `null`.
Only non-negative safe integer counts are measured. Derive a missing total only
from two measured components with a safe integer sum; partial input cannot
manufacture a zero. Measurement state is not a reservation/reconciliation state.
Do not log prompts, secrets, or raw provider errors when implementing recovery.

Both attributed business invocation paths reserve before dispatch and settle
through `DefaultCopilotUsageService`. Check the persisted Enterprise and Employee
budget revisions and enforce both caps through the period journal. Missing
measurements stay pending. An uncertain persistence acknowledgement preserves
the affected reservation. Generated budget and journal CRUD routes stay private.

`DefaultCopilotRecurringBudgetService` reviews exact recurring commands against
Profile authority and the persisted revision. Employee writes fence the parent
budget in the same transaction. The bulk command reviews Profile’s complete
paginated Employee roster and reads all scoped budget pages. It creates missing
allocations while preserving active and revoked records, and maintains the
reviewed roster and parent revision through confirmation.
`DefaultCopilotBudgetService` owns the current-period projection and atomic
allocation audit. Its review binds the calendar policy, recurring budget revision
and operational allocation revision. See the [budget administration contract](../examples/allocation-administration.md).

The Platform administrator budget Init belongs to the runtime that owns local
Profile. The installer reports no applicable startup scope for a receiving
composition with only remote Profile. On the local owner, it uses Profile's
canonical default Enterprise tenant resolver. Missing owner evidence and lookup
errors fail closed. Manual preflight and installation independently require the
local Profile owner and the existing authorization checks.

## Selection by purpose

Use `DefaultCopilotProviderService.selectDefaultAdapter` through the
existing effective configuration. Keep adapter defaults with the adapter.
A caller's operation-specific choice wins. Never infer permission from
an installed module, model name or successful health check.

| Caller | How selection works |
| --- | --- |
| Employee Copilot | Respect an explicit default. Otherwise derive the only enabled local process among non-embedded transports. With only in-process adapters, one enabled adapter suffices only if no local process is installed. Never substitute a mock for disabled local inference. External or competing transports need a deliberate choice. |
| Waste photo | Use [the photo owner](../../../../../../../nodics.waste/modules/wasteSubmission/llm/contracts/README.md#advisory-photo-recognition) for the exact adapter, profile and consent. An employee chat choice cannot authorize image transfer. |
| Direct invocation | Preserve its explicit execution selection and the provider's preflight. |

Core derives employee invocation admission from the selected API and
honors explicit denial. Validate the profile, handler, capabilities and
required credentials before transport. Accounted requests still require
the applicable Enterprise and Employee budgets and current access.

Trusted customer-guidance callers may set `deriveLocalChatAdapter` on the
provider invocation when they have no explicit adapter selection. The provider
uses exactly one enabled loopback process supporting chat and structured output
with remote access disabled. Zero or competing candidates hold guidance before
transport. An explicit capability adapter stays authoritative. This invocation
option leaves employee defaults and the separate evidence provider paths intact.

`describeConfiguration(options)` is the read-only configuration projection for
dashboard consumers. It reuses canonical effective configuration and handler
validation, without resolving credentials or calling a provider. It returns only
`state`, `health: NOT_CHECKED`, and a nullable model name. Configuration failures
produce `NOT_CONFIGURED`; callers must not interpret this projection as a live
health check or expose underlying errors, endpoints, profiles, or secret references.
