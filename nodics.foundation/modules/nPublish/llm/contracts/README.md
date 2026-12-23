# nPublish AI Contracts

This folder contains module-specific AI/developer contracts for `nodics.foundation/modules/nPublish`.

Use these files for rules that are more specific than root `AGENTS.md` and the module `AGENTS.md`, especially extension boundaries, override expectations, testing rules, security constraints, and generated-artifact responsibilities.

- [Publication authority](publication-authority-contract.md): lifecycle ownership,
  provider selection, fallback and fail-closed approval boundaries.
- [Process approval bridge](process-approval-bridge.md): reuse of existing
  Process authority, required integration prerequisites and validation limits.

`publicationRequest` and `publicationAudit` support secured generic read/search
only. Their `backoffice` read-only contract denies generic HTTP mutations;
authoritative lifecycle/repository services retain internal updates. Never let
generic CRUD manufacture approval, Online state or transition evidence. Verify
the existing authority test and lifecycle/atomicity suites when changing this
boundary; a domain retry must read or reuse the existing publication authority.

Qualified Online request inspection checks the current target even when the
request has no retained predecessor. A superseded or withdrawn first publication
remains readable history; its stored ONLINE state is not current delivery proof.
Unknown/negative target evidence holds recovery. This read-only presentation adds
no lifecycle transition or permission. Customize provider evidence through the
existing contract, not caller flags or replacement history.

## Reconciliation selection continuity

Check the same tenant, actor, credential and optional publication code after audit, outbox, selection and each receiver call. Reject duplicate, foreign or out-of-selection records before provider dispatch. A failed item stays attributable to that item. A missing item selector after a scoped request must never start general reconciliation. Earlier effects remain with their respective owners and require inspection before recovery.

## Audit recovery

Verify the journal, publication, authority, tenant and repository across asynchronous recovery before using the recorded result.

## Ordered setup roots

Resolve dependsOn from earlier roots in the same plan. Require current Online proof before submission. Resume an existing Staged or validated request under its original identity.

## Enterprise delegation inspection

Use the active publishing receiver and `publicationLifecycle` exposure.
Keep `publish.lifecycle.withdraw` as the existing workspace permission. Apply
[nAuth selection access](../../../nAuth/llm/contracts/README.md#selection-access-and-effects)
to the Enterprise list, direct lookup and command. Intersect current Profile
placement with retained limits and recheck the snapshot, receiver and actor.
An administrator with withdrawal rights may inspect. Require both
`publish.lifecycle.activate` and `publish.lifecycle.withdraw` to manage
participation for the signed user's own active Enterprise. Only verified
Platform full access may select another active Enterprise in the same tenant.
Recheck both rights, reason, code, revision, placement and confirmed readback.
Keep execution authorization and publication review independent.
