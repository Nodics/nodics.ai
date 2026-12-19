# Daily Change Checklist

Read this compact checklist for every coherent code-change slice. Do not repeat
the full Nodics architecture contract in prompts or status messages.

First classify the working mode. In framework-maintainer mode, validate the
affected Nodics framework boundary. In application-developer mode, treat the
released Nodics framework as immutable and already qualified: inspect, edit,
generate, and test only project-owned modules and effective project behavior.
Do not audit or rerun checks across Nodics framework source unless the developer
explicitly requests framework inspection. If mode is unstated, derive it from
the owner of the requested change and use the smallest project-owned scope.

Apply `../contracts/customer-project-mode-contract.md` to partner work: write
only to customer-owned repositories. Send reusable framework or accelerator
proposals through the separate Nodics contribution/request and release channel.
A need for framework work does not authorize partner edits to its source.

## One change assessment

Use the existing task, change description or action entry. One assessment
serves readiness, implementation and completion. Reuse it when scopes match.
For a routine correction, a sentence and a focused check can be enough.
For non-trivial work, classify the artifact owner before coding and record
the applicable decisions below. Include unresolved assumptions and residual
risks explicitly for shared behavior, security, data, operations and release.

- **Outcome:** What must the user be able to do? Identify the actor, authorized
  scope and the difference from current behavior.
- **Owner:** Where does the change belong? Name the module, layer, artifact
  type, intended files and working mode.
- **Study:** Follow the [study gate](../contracts/nodics-principles.md#pre-implementation-framework-study-gate)
  from repository guidance to the affected code, contracts, tests and relevant
  nodics.docs material. Record conflicts and the evidence used to resolve them.
- **Reuse:** How does the current loader, owner service, registry, workflow
  or data model already support the outcome?
- **Override:** Show the supported later-layer extension and invariants.
- **Impact:** Identify affected callers, tenants, permissions, data, generated
  artifacts, customer experience, operating risks and recovery. Make one
  [documentation decision](../contracts/documentation-impact-contract.md#impact-decision).
- **Proof:** Choose focused checks for the affected risks. On completion add
  results, omissions and remaining concerns to the same assessment. Preserve
  the full gate for a release.

The [review perspectives](../contracts/ai-role-and-responsibility-contract.md)
help identify omissions. No separate role reports or repeated preambles are
required. A material conflict holds only the affected decision. Continue
independent authorized work. Never guess ownership or accept risk for a user.

### Examples

A corrected label in an existing owner guide needs its source and rendering
or link check. An unchanged API requires no independent live exercise for
that correction. Regenerate any derived output that consumes the changed file.

A shared permission change must name its callers, allowed and denied actors,
tenant and Enterprise boundaries, revocation behavior, migration, rollback and
proof. These details belong in the same record even when several owners are
involved.

During implementation:

- change only affected layers
- preserve tenant, security, validation, audit, diagnostics, and compatibility contracts
- keep generated output derived from source
- keep code understandable, diagnosable, safely changeable, and reviewable by a
  developer who did not create it
- update affected `AGENTS.md`, `README.md`, canonical documentation content, `llm/contracts/`,
  `llm/examples/`, generated LLM context, and tests when behavior or extension
  guidance changes
- run focused tests after changing the relevant behavior
- for a correction, apply [recurrence prevention](../contracts/ai-coding-and-customization-contract.md#corrective-changes-and-recurrence-prevention):
  update the existing rule, owner guidance and relevant source/generator checks
  in this batch, and retain unresolved findings in the existing checklist

Load detailed guidance only when relevant:

- properties, schemas, routers, services, or generated functionality:
  `standards/artifact-definition-and-change-guide.md`
- test selection: `playbooks/testing-playbook.md`
- significant architecture/security/runtime work:
  `prompts/enterprise-architecture-quality-prompt.md`
- maintainability or layer-selection uncertainty:
  `contracts/human-maintainability-contract.md` and
  `contracts/nodics-expert-decision-contract.md`
- commit, merge/release, or periodic audit: `playbooks/change-gate-contract.md`

Evidence may be reused while the relevant files remain unchanged. Do not rerun
or restate unchanged analysis merely to satisfy ceremony.

Before calling the batch complete or going to live acceptance/release, perform
[the mandatory final review](../contracts/ai-coding-and-customization-contract.md#mandatory-ownership-placement-and-scope-review).
Account for every changed file and incidental repair, inspect semantic changes
and configuration ownership, preserve existing work, and record PASS/FAIL and
open findings in the existing checklist. Reopen an earlier completion claim if
new evidence contradicts it.
