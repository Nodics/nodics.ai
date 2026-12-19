# wasteVerification Contracts

Waste Verification owns reviewer decisions and verified facts. It must not
overwrite submitted facts.

The distinct evidence-only rejection command records unusable-evidence decisions
without physical verification or downstream effects. It retains the existing
approval grant, scoped assignment, exact command identity and bounded absence
proofs. This exception is a separate command, not a relaxation of ordinary review
requirements. See [admission and recovery](review-workspace.md#evidence-only-rejection).


Permission-based verification uses a durable `wasteVerification` record and preserves submitted facts. For new reviews, the saved collection point selects its active verification policy and can inherit its point type’s policy. An unbound new review requires verification by default. An explicit legacy `requireVerification: true` enforces verification even if the selected policy allows an exception. Exact retries use the verification decision recorded with their original command. Review and approval require their own grants. A reviewer with approval permission, including an administrator, may approve the same submission. The default `requireDifferentApprover: false` preserves this behavior. The optional `requireDifferentApprover: true` restriction applies only when a project explicitly requires separate actors. Approvers cannot alter verified facts. Verification requires confirmation, revision and idempotency; it does not earn rewards. Approval/rejection and audit retain actor and settlement references. Run `test/wasteOperationalRolesContract.test.js` for success, role/scope denial, stale facts, combined-role approval and explicitly configured separation coverage.

- [Review workspace and recovery](review-workspace.md)

## Module-owned review views

`waste.reviewWorkspace.views` is a keyed map contributed by core and each active accelerator. `viewCode` selects an existing key; unknown keys fail. Modes are OVERVIEW, SUBMISSIONS and REVIEW_QUEUE. Fixed family scope cannot be overwritten by caller filters; review queues allow only pending/under-review states. These filters do not grant access: normal Profile operational scope still applies.

## Receiver contribution defaults

wasteVerification owns the complete reusable section lists at `data.dataReleases.contributionDefaults.wasteVerification.accessDefinitions`.
Names are scoped by the existing source module identity and purpose; they are not
runtime-role or environment names. Keep the list bounded to the intentional
feature/definition set rather than deriving all installed manifest sections.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers.
Peer discovery uses enabled placements in the same project and environment.
An explicit keyed receiver contribution takes precedence for its source. To omit a
derived recipe, replace its section list with an empty array on that receiver.
Keep release installation and operation authorization on their existing paths.
Invalid/missing source references and invalid selected sections fail through the
existing nConfig/nImport contracts. Source release definitions, EXPLICIT policy,
headers, checksums, prerequisites, destination/schema ownership, tenant and
permissions remain authoritative. Keep Sample and actual reference choices out
of these generic defaults. See [nImport's contract](../../../../../nodics.foundation/modules/nData/nImport/import/llm/contracts/import-release-contracts.md#receiver-contribution-defaults) for successful,
rejected, narrowing/removal and no-execution examples.

## Assignment evidence

Use Waste Core to resolve review access across all assignment pages. Preserve direct restrictions.

## Point authorization coverage

Exercise the core point scope checks with canonical and conflicting owner references.

## Point ownership before review

Use Waste Core ownership checks for every scoped point. An unowned row cannot satisfy a broad grant. Keep an empty query selector distinct from an actual directory record.
