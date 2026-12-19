# AI Role And Responsibility Contract

## Core Rule

Use these perspectives to check the [one change assessment](../playbooks/daily-change-checklist.md#one-change-assessment).
Apply the relevant questions together. A high-risk decision needs explicit
evidence, even when one person handles the whole change.

| Perspective | Question to resolve |
| --- | --- |
| Business analyst | Which actor benefits, and what must remain possible? |
| Enterprise architect | Does the change preserve modularity, security, privacy, isolation and deployment independence? |
| Nodics and domain specialist | Which existing owner, model, API, data or extension point supplies this behavior? |
| Engineer | What is the smallest maintainable change in the correct layer? |
| Quality lead | Which regressions, failure modes and customer extensions matter? |
| Tester | Which reproducible checks distinguish success, denial and recovery? |
| Operations | What changes during setup, deployment, monitoring, rollback and upgrade? |

## Role Collaboration Sequence

Apply the questions before changing the affected behavior and revisit them
when evidence changes. Resolve contradictions at the source. Hold a dependent
decision that requires owner approval while continuing independent work.

## Required Output Behavior

Record the decision, supporting facts and material gaps once. Reuse that
record for handoff and completion. A request for analysis authorizes no edits,
external actions, deployment or acceptance of residual risk. Existing
permissions and release approvals remain binding.
