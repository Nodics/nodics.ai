# Usage and Budgets

## Scope and Readiness

Every Employee-attributed model call reserves capacity before dispatch and settles measured usage through the private generated `copilotUsagePeriod` service. Axis shows the Employee's allocation, the Enterprise pool and the personal or Enterprise usage view permitted by the current grants.
[Budget administration](allocation-administration.md) covers recurring Enterprise and Employee assignments and current-period changes. [Call inspection and reconciliation](usage-insights-and-reconciliation.md) covers verified measurements and outstanding reservations. The accounting calendar and bounded history window determine which periods a user can inspect.

The accounting record is one tenant/calendar-period aggregate, with an explicit
maximum of 5,000 call entries. Capacity exhaustion of this journal blocks new
model calls; it never drops old entries or silently starts another budget. This
boundary needs a transaction-backed partitioned implementation before use at a
higher volume. Private generic CRUD routes are disabled. Generated-service and
unique-index deployment must be verified before admitting Employee-attributed model calls.

## Business Journey

1. Open AI & Copilot, then Copilot Workspace.
2. Inspect Assigned limit, Consumed, In progress, Available and Pending
   reconciliation. Pending is part of In progress, not another charge.
3. Check the explicit reset timestamp and budget timezone. Available is bounded
   by both the personal cap and shared Enterprise pool within this tenant.
4. Open Usage and budgets to inspect the current period's call attribution.
5. Use exact Model or Purpose filters and Apply filters. The displayed totals
   apply to the filtered period; the call list is limited to its newest 100 rows.
6. An employee with `copilot.usage.read` may select Enterprise and filter an exact
   employee identifier within the current enterprise. Ordinary read permission
   does not expose this view.
7. When capacity is exhausted, inspect existing results/history without another
   model call. A provider switch or fresh conversation does not refill the pool.

An assigned cap bounds one employee’s spending from the shared Enterprise pool. For example, a 100,000 personal cap with 40,000 measured and 10,000
reserved leaves at most 50,000 available. If the shared pool has only 8,000 left,
Available is 8,000. No other employee's usage rows are included in that personal
projection.

## Operator Setup

1. Build the active Copilot runtime to generate both private budget and period
   services. Framework Init adds the default Enterprise pool and the existing
   Platform administrator's allocation.
2. Select and qualify the runtime's provider and profiles through their
   deployment owners.
3. Review and create Enterprise pools and Employee allocations through the
   [recurring budget API](allocation-administration.md#recurring-budgets).
   Give existing customized deployments explicit persisted assignments as part
   of cutover.
4. Verify that the intended employee can call the provider and that a peer
   without an allocation is denied before model dispatch.

The module owns the default period, timezone, storage bounds and presentation.
`DAY` and `MONTH` use calendar boundaries in the configured IANA timezone. A
zero cap prevents calls. An employee without an active assignment is Unassigned.
Changing the calendar in a live period changes the accounting partition and
requires a separate governed cutover. Current-period edits expire at reset.

## Accounting Contract

```mermaid
sequenceDiagram
    participant C as Core
    participant P as Provider
    participant L as Generated period service
    participant A as Model adapter
    C->>P: Trusted request, call ID, purpose, minimized prompt
    P->>P: Validate profile and output bound
    P->>P: Read persisted Enterprise pool and Employee allocation
    P->>L: Read period commitments
    P->>L: Insert unique period or update exact revision
    alt Reservation acknowledged
        P->>A: Dispatch once with bounded output profile
        A-->>P: Response and optional measured usage
        P->>L: Settle original period or retain pending reservation
        P-->>C: Normalized response and accounting state
    else Denied or acknowledgement unknown
        P-->>C: Safe failure without adapter dispatch
    end
```

The reservation is an estimate based on serialized request bytes plus the
bounded output allowance. It is not a universal tokenizer or guaranteed exact
maximum bill. Measured overruns are charged in full and reduce future capacity;
missing measurements retain the full reservation. Prices and token subcategories
are not added together. The provider output profile is clamped to the same
allowance used for reservation, including adapters which read the profile rather
than the top-level input.

Standard and streaming paths use the same wrapper. The wrapper never retries
dispatch. Each call requires a unique stable ID and a trusted purpose. Axis
conversation calls use their turn code. Other call sites must supply an explicit
owning identity and purpose when they invoke the business-accounting path. Supporting an `INDEXING` or `EVALUATION` purpose does not mean all such
framework workflows are integrated or shared preparation is correctly assigned.

The generated record keeps identifiers, adapter/model/profile/purpose, estimated
reservation, measured total, state and timestamps. It never stores prompts,
responses, credentials or source content. All capacity dimensions are checked
inside one optimistic revision transition, not independent process-local locks.

## Failure and Recovery

| Situation | Behavior |
| --- | --- |
| Missing assignment or disallowed adapter/profile | No storage reservation or model dispatch |
| Competing requests exceed available capacity | Only an acknowledged fitting reservation may dispatch |
| Same call ID submitted again | Rejected; no automatic model replay |
| Missing usage or provider exception | Full reservation remains pending |
| Save/update acknowledgement lost | Fail closed; do not infer rollback or retry dispatch |
| Settlement unavailable after provider response | Reservation remains; response delivery may fail, never claim free usage |
| Calendar resets while a call is running | Settlement updates its original period |
| Configuration reduces a cap below current spending | Available becomes zero; existing evidence remains |
| Journal bound reached | New calls blocked; no deletion or implicit rollover |
| Accounting read unavailable | Workspace says unavailable, not zero |

`RESERVED` after a restart may itself require reconciliation; it is never timed
out into free capacity. A verified trusted service can settle a pending entry
with authoritative usage. There is deliberately no employee API for inventing
measurements or releasing reservations. A governed administrative repair command
with private measured receipts is available through the linked reconciliation
guide. It is explicit, permissioned and audited, not automated reconciliation
or authority to invent missing measurements.

## Customization

Provider-neutral methods are loader-visible mergeable services. A later layer
may narrow assignments, limits, warnings and window bounds, or customize
presentation. A persistence replacement must preserve atomic multi-cap claims,
stable call identity, scope rechecks and ambiguous acknowledgements. Never add
a parallel browser ledger, copy a raw database driver into Copilot, or fall back
to in-memory accounting when generated services are missing.

Run `copilotUsage.test.js` for concurrency, lost acknowledgements, isolation,
policy customization, resets, standard/streaming parity and bounded capacity.
The opt-in command below uses the real local model but isolated generated-service
fixtures; it does not validate a deployed enterprise ledger:

```sh
NODICS_COPILOT_LIVE_OLLAMA=1 node --test nodics.copilot/modules/copilotProviders/modules/copilotProvider/test/copilotUsage.test.js
```

Axis owns typed clients, navigation admission, filter interactions and visual
fixtures. Test malformed/foreign responses, unavailable states, keyboard controls,
mobile wrapping and context switches. Source tests, synthetic screenshots, local
provider tests and authenticated generated-persistence acceptance are separate
evidence categories.
