# Operator recovery for a pre-fix policy pointer

Only Inventory, Pricing, Promotion and Tax use this procedure. Follow the
[shared pointer contract](../contracts/publication-authority-contract.md#policy-pointer-and-replay)
first. Substitute the selected domain's existing configuration namespace
for `<domain>`. A new publication needs no recovery setting.

Recovery is disabled by default in `<domain>.publication.legacyCasRecovery`.
It is not generic pointer repair. Enable only an explicitly reviewed operation
on both Staged and Online, using identical entries under `operations`:
`{tenant, enterpriseCode, publicationCode, operationKey, rootType, rootCode,
sourceVersion, reason, approvedBy, approvalReference}`. No wildcard, inferred
latest version, replacement publication or new receipt identity is accepted.
Remove the opt-in after qualification. Preserve the original failed evidence.

Resume the original FAILED publication through the existing nPublish retry API
with its latest expected revision, request renewed approval after validation,
then claim and complete the normal Process approval task. Retry preserves the
original activation operation; never impersonate a service or call activate
directly to bypass renewed approval. Independent Staged authorization grants recovery
only for the configured pinned first activation in ACTIVATING state with null
predecessor and previous revision zero. The target controller never accepts a
body/request-supplied recovery grant. Completed historical tasks are not repeated;
the renewed approval has its own normal Process evidence on the same publication.

The target requires the exact unapplied revision-zero receipt and matching
revision-zero pointer, original operation, root, retained source digest, null
predecessor, and no competing receipt history. Effective pointer/receipt models
must be ordinary managed-counter models. A single generated managed CAS adds
`legacyCasRecovery` evidence to the existing pointer, including reviewer,
approval reference, reason, timestamp and fingerprints of the prior records.
The shared concurrency service alone advances revision; owner code never assigns
or increments it. Standard settleReceipt checks remain unchanged. A lost response
must read back the identical evidence at revision one; receipt completion can
then retry normally. Later-pointer, ABA, foreign-scope and conflicting evidence
remain failures. No operational data or lifecycle journal is rewritten.

This adds an optional object on the private pointer schema only. Coordinate
generated artifacts and installed validator adoption before enabling recovery;
no source authoring schema, historical data-release checksum or version migration
is changed. Tests use the actual vService update entry point and shared managed
concurrency against an independent atomic provider double. This is source proof,
not permission to repair live records or a claim of database qualification.
