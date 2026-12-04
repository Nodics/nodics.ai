# Change Gate Contract

This contract makes Nodics development strict without applying the most
expensive review to every edit. It applies to human and AI-assisted development.

## Verification Scope Contract

Gate scope follows code ownership, not repository availability.

- In **framework-maintainer mode**, apply proportional gates to the affected
  Nodics framework modules and broaden to platform verification only when the
  change category requires it.
- In **application-developer mode**, treat the released Nodics framework as an
  immutable, previously qualified dependency. Apply all applicable acceptance
  rules to project-owned modules, overrides, configuration, generated output,
  and effective project behavior, but do not inspect, modify, regenerate, or
  requalify Nodics framework source by default.
- Follow `../contracts/customer-project-mode-contract.md`: partners cannot edit
  framework or accelerator source. Targeted read-only contract inspection grants
  no write authority. Reusable enhancements go through the separate Nodics
  contribution/request and release channel. Project tests may exercise effective
  framework behavior without opening a framework-wide audit.
- Never expand verification to the entire Nodics repository solely because its
  source is locally available. Select the smallest scope that proves the owned
  change safely.

This boundary is mandatory for token and execution efficiency. It cannot be
used to skip project-level security, tenant, compatibility, layering, or
customization checks.

## Mandatory Final Ownership, Placement And Scope Review

Before completion claims, checklist closure or progression to live acceptance,
deployment, merge or release, pass
[the mandatory final review](../contracts/ai-coding-and-customization-contract.md#mandatory-ownership-placement-and-scope-review).
The review covers the full changed-file inventory and semantic diff, actual
artifact/configuration owners, preserved existing work, scope deviations and
relevant authority boundaries. Record PASS/FAIL and unresolved findings in the
existing canonical checklist. The proportional gates below and their test
results do not replace this decision.

## Gate 1: Change Slice

Run the five questions in `playbooks/daily-change-checklist.md` once per coherent change
slice, not once per file or keystroke.

Required evidence:

- owner and existing mechanism
- later-layer customization path
- affected-layer classification
- focused test selection

For configuration changes, apply
[the mandatory default ownership gate](../contracts/customer-config-classification-contract.md#mandatory-default-ownership-gate).
When retiring a setting, apply the
[rerun and restore checks](../contracts/customer-config-classification-contract.md#retiring-a-property-and-verifying-reruns).
Record the consumer and owner for each declaration, including absent framework
defaults and mixed mechanism/selection objects. Review generators, source fallbacks
and tests that could recreate customer-owned framework wiring. Keep confirmed
violations, unresolved candidates and intentional deployment deltas distinct.
If the user has held testing until refactor completion, do not run tests or live
qualification during discovery; retain their acceptance gates as pending.

Fail the gate when ownership or customization is unclear, an existing mechanism
has not been inspected, or the proposal adds an unnecessary parallel path.

Keep the result concise. A few lines are normally sufficient.

## Gate 1A: Implementation Readiness

Run before coding any non-trivial feature, fix, refactor, integration,
generated-artifact change, or framework behavior change. This gate may be
lightweight for small changes, but it must not be skipped when ownership,
security, tenancy, data, customer/API behavior, generated artifacts, tooling,
or release readiness is affected.

Required study evidence:

1. root-to-leaf README/AGENTS chain studied;
2. relevant module `llm/contracts`, `llm/examples`, and generated context
   studied;
3. relevant `nodics.foundation/modules/nSetup/llm/contracts` and available the documentation project material studied;
4. current source, tests, class/function comments, configuration, metadata,
   generated definitions, and sibling patterns inspected;
5. business outcome, owning module/layer, current implementation,
   reuse/extension path, intended files, and validation route recorded;
6. security, tenant, data, UX/API-consumer, operational, release, generated,
   and documentation impacts marked applicable or not applicable;
7. contradictions, stale documentation risk, missing docs, and unresolved
   decisions reported.

Fail the gate when the proposed implementation is based only on a local file
guess, generated summary, temporary plan, private chat memory, or unverified
documentation. Resolve conflicts through current repository contracts, source,
tests, and governed runtime behavior.

## Gate 2: Commit

Run once against the complete staged or intended commit diff before committing.
This gate does not authorize a commit; version-control actions still require the
developer's approval.

Required review:

1. Confirm the diff is one coherent change and contains no unrelated edits.
2. Apply the Change Acceptance Contract in `contracts/nodics-principles.md`.
3. Apply the change-impact matrix in `standards/artifact-definition-and-change-guide.md`.
4. Check for project/customer hardcoding, duplicate loaders, copied services,
   secrets, debug artifacts, and manually maintained generated output.
5. Confirm human readability, ownership, contracts, failure behavior, extension
   points, and configuration meaning.
6. Resolve security, access control, tenant context, validation, audit,
   diagnostics, backward compatibility, migration, and rollback impacts where
   applicable.
7. Run the focused tests and the proportional verification required by
   `playbooks/testing-playbook.md`.
8. Regenerate and validate source-derived artifacts when affected.
9. Update module, API, configuration, migration, and LLM documentation when affected.

Required completion report:

- change and reason
- ownership and customization path
- affected and unaffected layers
- tests and validation executed
- tests not executed and why
- generated, migration, rollback, and residual-risk impact

Fail the gate when a required customization test is absent, generated artifacts
are stale, applicable security/tenant/compatibility impacts are unresolved,
required verification fails, or the change is not maintainable by another
developer.

## Gate 3: Merge Or Release

Run before merging to the stable branch or preparing a release.

Required review:

- inspect the complete branch diff, not only the final commit
- run build and broader platform verification appropriate to the branch risk
- run consolidated and modular topology tests for cross-module behavior
- verify clean/build recreation for generated artifacts
- verify migrations, backfills, rollback, compatibility, and deployment order
- confirm no temporary reports, credentials, debug code, or local assumptions remain
- confirm module and LLM context validation

Fail the gate on an unexplained skipped required test, stale generated output,
unresolved migration/rollback risk, topology regression, or undocumented breaking
change.

## Gate 4: Periodic Platform Audit

Run at a milestone, after a major module refactor, before a significant release,
or on an agreed periodic schedule. Do not run this gate for every commit.

Audit:

- module structure and naming standards
- duplicate or parallel runtime mechanisms
- layered customization and override traceability
- documentation and generated LLM-context quality
- security, access-control, and tenant boundaries
- runtime activation, audit, rollback, and diagnostics
- clean/build reproducibility
- full tests and consolidated/modular topology
- deprecated and compatibility paths
- temporary/generated artifact placement

Persist reports only under the active server/node generated-report location when
a durable report is required. Do not use repository `temp` or the refactor-only
`docs` folder as a runtime report destination.

## Proportional Verification

| Change category | Minimum gate evidence |
| --- | --- |
| Documentation only | documentation validation and diff check |
| Properties/configuration | focused validation, configuration test, layered override test |
| Handwritten service | focused positive, negative, and later-layer override tests; shared basic tests when applicable |
| Schema/router/generator | clean, build, generated tests, LLM/generated validation, basic suite |
| Security/tenant/runtime governance | adversarial focused tests, governance tests, basic suite |
| Cross-module/topology | focused tests, consolidated topology, modular topology, full suite |
| Tooling/build lifecycle | tooling tests, clean/build reproduction, generated validation, basic suite |

The reviewer may require broader verification when risk crosses categories. A
developer or LLM may not silently select a weaker category to avoid a required
test.

## Token And Execution Efficiency

- Scope reads, generation, and verification to project-owned code when operating
  in application-developer mode; released framework quality is not re-audited
  without explicit developer direction.
- Load `playbooks/daily-change-checklist.md` for normal work; load this full contract only at a gate.
- Read only the relevant artifact guide, module context, and source files.
- Refer to canonical rules instead of reproducing them in every response.
- Reuse analysis and passing test evidence while affected files remain unchanged.
- Run focused checks first; run broader suites once at the appropriate gate.
- Report outcomes and exceptions, not verbose transcripts of successful commands.
- Never trade correctness for token reduction. Escalate context and verification
  when ownership, security, tenant isolation, compatibility, or runtime behavior is uncertain.
