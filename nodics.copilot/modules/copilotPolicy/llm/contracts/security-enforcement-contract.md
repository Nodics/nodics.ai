# Copilot Policy Security Enforcement Contract

`copilotPolicy` owns provider-neutral policy decisions and reasoned denials for
Nodics Copilot. It implements the mandatory parent contract at
`../../../../llm/contracts/copilot-security-governance-contract.md`; it does not
replace nAuth, tenant/enterprise authorities, source publication policy, or the
owning domain API's authorization.

The effective policy service must:

- accept only trusted, normalized identity and channel context;
- derive a least-privilege capability profile deterministically;
- return explicit decisions for source retrieval, tool exposure, field access,
  export, confirmation, and execution;
- fail closed on missing, conflicting, stale, or unsupported security context;
- use stable reason codes suitable for audit without leaking protected facts;
- prevent later module, customer, environment, provider, or prompt layers from
  weakening parent security invariants;
- remain independent of the selected LLM provider;
- expose no raw database, filesystem, repository, secret, or network bypass.

Callers remain responsible for enforcing the decision at their boundary:
Administrative proposals require independent read/manage/admin grants, scoped
delegation and fresh canonical configuration. Bind review to actor, enterprise,
reason and exact runtime preview; recheck at persistence. See
[the guide](../examples/governed-administration.md).
Business-action settings are fixed boolean tenant-runtime proposals available
only to elevated administrators. They cannot be delegated to enterprise editors,
configure owner routes/credentials/journals, or grant native operation permissions.
Enabling new standalone writes requires the corresponding configured Workbench
target; disabling writes must not force the independent recovery gate off.
Re-read effective revision, scope, editability, choices and the fixed patch after
asynchronous preview. Refresh assignment forms never grant runtime authority or
install Process definitions; preserve the exact deployment and active source/group
intersection described in [refresh assignments](../examples/refresh-assignments.md).

Execution callers retain their existing responsibilities:
`copilotKnowledge` before retrieval, `copilotCapability` before tool exposure
and invocation, `copilotWorkbench` before confirmation and mutation,
`copilotApi` before response/export delivery, and the owning domain service at
final execution.

Confirmation contract version 2 includes the enterprise and a digest covering
primary records, related records, preview and execution target. Legacy challenges
cannot authorize mutations. Approval must have a finite future expiry and match
the current tenant, enterprise, actor and complete plan; current execution grants
are checked again. A confirmed flag is never a permission grant.

Focused tests must cover public Nexus, authenticated customer, Axis employee,
administrator, service identity, cross-tenant, cross-project, field-level,
permission-change, prompt-injection, confirmation, export, cache, conversation,
and provider-switching cases. Each denial test must prove the protected source
or operation was never reached.

## Effective employee permissions

Project the authenticated employee once through nRouter for each request.
Use the same effective matcher for capabilities, descriptors, workspace access
and classified sources. A source-specific restriction can add a requirement.
Only a verified native Platform session can carry full access through policy
normalization. Copying a permission list, restoring a serialized context or
supplying provider output cannot recreate that authority. Recheck the employee
at execution and retain Enterprise, channel, budget and confirmation controls.

## Employee decisions in Copilot

Use `employeeHasPermission(request, ...permissions)` for a duty that requires
all listed rights. Resolve them together from the authenticated employee through
nRouter. Explicit empty or narrowed grants stay authoritative. A direct array
comparison misses hydrated group and namespace grants and can overstate access.
Use the same policy for capability discovery and execution. Missing policy or
channel information leaves the capability unavailable. An unknown channel
is also denied. Direct invocation must respect the policy's mutation
classification even when a capability omits its mutation flag. Presentation
hints cannot authorize an action. Recheck current rights and owner data when
it runs.

## Current employee group restrictions

Build the employee context in Copilot Policy. Resolve active groups with
nRouter from the authenticated identity. Discard group hints from request
details. A source or capability requiring a group stays unavailable after
membership is removed, even when a retained alias names that group.
Compute a presentation decision once per response. Recheck the current
actor and owner data at execution, after waits and on recovery.
