# rulesApi Contracts

Rules API exposes governed lifecycle and simulation operations. Routes are secured, permissioned, versioned and backend-authoritative. Axis is a client, not the policy owner.

## Workflow owner routing

`rulesEngine.approval.processTarget` and `actionAuthority` select the Workflow
owner using `targetAuthority: { publication: "OPERATIONAL" }`. Rules resolves
the connection from deployment module ownership. A deployment can override
`connectionName` or add exact server and environment pins inside
`targetAuthority`. Unresolved placement prevents dispatch. Retired runtimeRole fields and
missing/malformed selectors fail before dispatch. The inert Rules action
contribution likewise targets rulesApi/OPERATIONAL and still requires an
explicit Process allowlist and a completed task.

Approval start always uses the existing nService/DMS Workflow module route and
exact POST /instances with the original requester bearer. Loading a local
Process service is not owner admission. Callback claim uses the existing runtime
principal and exact POST /instances/{instanceCode}/actions/claim, binding the
original executionCode, rulesApi.applyDecision and source runtime instance.
No decision payload, new grant, retry fallback, workflow migration or implicit
import is introduced. Existing lifecycle, simulation and maker/checker policy
remain authoritative. Isolated tests prove transport and refusals, not live
workflow adoption.

The HTTP controller preserves the original transport Authorization for Process
admission. Body/query fields never supply credentials; missing HTTP credentials
remain missing. Direct service calls retain their trusted request context.

## Structured authoring and review

Authoring catalogue responses retain catalogue and operators and add inert authoring version 1: canonical operator value shapes, current definition limits, registered outcome fields and normalized input-quality vocabulary. Definition/band details project allowedOperations through the same secured route admission used by commands, with human/tenant separation. Axis consumes this metadata without a parallel authority. The public publishDraft entry refuses direct policy publication; only the verified Process action adapter invokes the lifecycle publisher. Use ruleAuthoringContract.test.js and the Axis structured editor tests; then qualify live draft, simulation, review and immutable readback.

## Activation routing

rulesPolicyApproval uses the Workflow receiver. The existing
backofficeFunctionalModuleActivationData contribution declares the logical receiver,
with no fixed runtime name and no change to release eligibility. Missing/ambiguous
placement remains unresolved; the consuming runtime may select an actual target
through its existing keyed package override. Owner registration supplies package
facts before a routing-only descriptor can participate. Original permissions,
tenant/destination checks, source checksums, lifecycle and receipt guards remain
independent. See nService's Optional release projection contract and its
activationDataRouting.test.js for default, override, replica and refusal coverage.

## First Enterprise draft

The secured definitions list accepts the single query `authoringChoices=true`. Active registered property catalogues may expose an inert authoring choice. An eligible human receives their own Enterprise, the consumer and policy type, plus separate definition and band creation capabilities. No engine-wide list of accelerator names is maintained.

The existing creation operations accept an explicit draft provider, expected Enterprise and policy type, code and name. Rules resolves the owner again before insert. A score-based definition reserves a logical link by name only. The separate band operation verifies that the matching editable definition is present. Inspect the original draft after interruption. Empty drafts have no published effect. Existing simulation, review and publication decisions remain necessary.
