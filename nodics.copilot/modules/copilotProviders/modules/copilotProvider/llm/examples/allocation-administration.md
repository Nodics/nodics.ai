# Current-Period Allocation Administration

## Scope

Current-period administration narrows or restores Enterprise and Employee
token limits beneath persisted recurring ceilings. At the next DAY or MONTH
reset the recurring values apply again. Employee limits draw from the same
Enterprise pool. Period edits and their audit live in the private generated
`copilotUsagePeriod` journal.

## Business User Journey

1. Sign in to Axis in the intended enterprise context.
2. Open AI & Copilot, then Usage and budgets, then Manage allocations.
3. Check the enterprise identifier, reset timestamp and timezone. The page shows
   current limits, maximum allowed values, consumed tokens and reserved tokens.
4. Select the settings icon beside the enterprise or employee. Only separately
   authorized targets have an edit control.
5. Enter a whole-number token limit from zero through the displayed maximum.
   Enter a short reason without credentials, personal content or transcript data.
6. Select Review change. This reads the current period again; it does not save.
7. Review the before/after values and committed tokens. A limit below commitments
   blocks new calls when capacity is exhausted; it does not undo spending.
8. Select Confirm allocation once. Acknowledged changes refresh the allocation
   projection and appear in Allocation history with actor, timestamp and reason.
9. Return to Usage to reload current usage. At the next configured reset, normal
   persisted recurring values apply. Period-specific allocations do not roll forward.

Read-only administrators can inspect allocations and history but cannot edit.
An enterprise cap reduction may leave an existing employee limit above the new
shared cap. That is intentional: the employee's cap is retained, but the shared
pool limits actual availability. Subsequent employee edits cannot exceed the
current enterprise cap.

## Permissions and Deployment

| Operation | Required trusted permissions |
| --- | --- |
| Read current enterprise budgets/history | copilot.assistant.read and copilot.usage.read |
| Preview or change enterprise limit | Both read grants plus copilot.budget.enterprise.manage |
| Preview or change employee limit | Both read grants plus copilot.budget.user.manage |

Build Copilot Provider, Core and the secured API with both private generated
schemas. Verify unique budget and journal codes and exact revision writes in the
target adapter. Provision current-period grants through Profile. The existing
Axis workflow manages the authenticated Enterprise's current period.

## API and Persistence Contract

| Method and relative route | Behavior |
| --- | --- |
| GET /budgets | Authorized current-period amounts, grants, copy and newest 50 changes |
| POST /budgets/preview | Read-only normalized command and impact |
| POST /budgets/allocations | Confirmed atomic allocation plus audit |

Command fields: `target` (ENTERPRISE or USER), `principalCode` (null for enterprise),
`limit` (nonnegative safe integer), `reason` (nonblank, at most 500 characters),
`changeId` (stable bounded identity), `periodKey`, `policyDigest` and
`expectedRevision`. The write additionally requires `confirmed: true`.
Extra fields are rejected. The browser sends the same change identity as its
idempotency header, but service-level journal identity is authoritative.

The policy digest binds the calendar settings and the exact persisted budget revisions and limits. The allocation revision is that enterprise's
latest change ID. Other enterprises and ordinary model calls do not invalidate
an edit, but another allocation change in the same enterprise does. Consumption
can change after preview; saving rechecks current commitments and capacities.

```mermaid
sequenceDiagram
    participant U as Administrator
    participant A as Axis Usage
    participant B as Budget owner
    participant J as Generated period service
    U->>A: Edit limit and reason
    A->>B: Preview bound command
    B->>J: Read trusted tenant period
    B-->>A: Current impact, no write
    U->>A: Confirm
    A->>B: Same command plus confirmed
    B->>B: Verify grants, policy, period and revision
    B->>J: CAS allocation plus audit, preserve calls
    alt Acknowledged
        J-->>B: Exact revision matched
        B-->>A: Updated scoped projection
    else Acknowledgement uncertain
        B-->>A: Safe failure
        A-->>U: Refresh before another change
    end
```

The journal preserves `items` (calls), `allocations` and `allocationChanges` in
one atomic transition. Reserve and settle retain both allocation arrays. A
definite revision conflict re-reads and retries within the configured bound.
Unknown save/update acknowledgement exits without another write. An exact
duplicate command can recover its acknowledged projection without another audit
entry; reusing its identity for a different actor/scope/payload is rejected.

The journal permits at most 500 allocation changes per tenant period; reads show
the current enterprise's newest 50 and an explicit truncation notice. Reaching
the change bound blocks further allocation changes, not valid reserve/settle
operations. Existing call bounds still apply separately. No entries are silently
dropped. Higher-volume deployments need a separately designed transaction-backed
partition contract before raising these bounds.

## Failure and Recovery

| Symptom | Next step |
| --- | --- |
| Edit control absent | Check exact owner-issued target grant; do not edit browser state |
| Review unavailable | Refresh to obtain the current revision, period and policy |
| Limit exceeds maximum | Reduce it, or have an authorized administrator review the recurring ceiling |
| Usage exceeds new cap | Keep usage evidence; accept blocked new calls or raise within the ceiling |
| Save outcome uncertain | Refresh; inspect amount, actor, time and reason before a new command |
| Offline | Reconnect, reload and explicitly submit; commands are not queued |
| History bound reached | Escalate to the owner; do not delete audit rows or manufacture a new period |
| Malformed journal or unavailable persistence | Fail closed and investigate the generated persistence owner |

If a save outcome is uncertain, inspect the persisted limit and audit before
submitting a new command. Measurement reconciliation uses separate evidence
and permissions.

## Recurring Budgets

Use the existing Copilot API namespace. Profile verifies the human Enterprise
administrator and the relevant `copilot.budget.enterprise.manage` or
`copilot.budget.user.manage` right. A verified Platform
Super Admin may additionally select an explicit Enterprise. The server gets
its tenant from the Enterprise record.

| Method and relative route | Behavior |
| --- | --- |
| POST /budgets/recurring/preview | Read-only review of the exact records and proposed limits |
| POST /budgets/recurring | Applies the reviewed change and records actor, reason and timestamp |

Send `target` as `ENTERPRISE`, `EMPLOYEE` or `ALL_EMPLOYEES`, a nonnegative
integer `limit`, a bounded `reason` and a unique `changeId` of 16–128 letters,
digits, underscores or hyphens. Supply `principalCode` for one employee.
A verified Platform Super Admin can supply `enterpriseCode` for a different
Enterprise. The Enterprise record may also select `adapters` and `profiles`
from its runtime's provider configuration. Use `active: false` to suspend an
existing budget. `defaultLimit` optionally sets a recurring allowance beneath
`limit`. Ordinary calls and period edits re-evaluate these records as data
changes.

Send the same command with `confirmed: true` and the returned `previewDigest`
to apply it. Review again if the roster or a budget revision changes. The bulk
review uses Profile’s existing membership pagination for the complete eligible
Employee roster, including native default-Enterprise employees and qualified
linked members. Copilot checks all existing Employee budget pages, including
inactive records. The same confirmation inserts only missing allocations and
preserves existing limits and revocations. An incomplete or changing roster
requires a new review. Employee changes require the owning database connection’s
qualified transaction support.

A missing or inactive Enterprise pool prevents new business model calls and
Employee allocations. A missing or inactive Employee budget also prevents that
employee from making new model calls. Existing journal evidence is retained.
The initial Framework pool and Super Admin allocation install through the
immutable default Init release after Profile identity Init.

Run the provider budget and usage suites for scoped admission, stale reviews,
and journal interoperability. Qualify the generated database connection and
transaction behavior during authenticated runtime acceptance.
