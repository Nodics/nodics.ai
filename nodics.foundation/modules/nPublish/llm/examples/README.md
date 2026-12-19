# nPublish AI Examples

For a confirmed pre-fix first activation, consult the [conditional recovery procedure](policy-pointer-recovery.md).

This folder contains examples that help AI agents and developers work correctly inside the `nodics.foundation/modules/nPublish` module boundary.

Prefer small examples that show proper layered customization, configuration overrides, service extension, schema/router changes, tests, and documentation updates without modifying unrelated Nodics code.

For Store rollout, open the workspace as a permitted Platform operator. Choose
a delivery owner from `GET /delivery-policies`. Read its current rollout through
`GET /delivery-policies/:ownerModule`. With no existing rollout, save the selected
Stores and their exact roots to the paired `/draft` endpoint. The first draft
has revision zero. Send its current `expectedRevision` to correct a draft. Review
the saved selections and confirm that revision with `{"confirmed":true,"expectedRevision":0}`
for an unchanged first draft. A lost response calls for fresh readback. To revoke
a Store later, confirm the full reviewed list with that entry marked `REVOKED`
and the current revision. Every later revision retains its original scope.
No second policy import is required for first use. [Store delivery policy](../contracts/publication-authority-contract.md#store-delivery-policy)

`publicationRequest` and `publicationAudit` support secured generic read/search
only. Their `backoffice` read-only contract denies generic HTTP mutations;
authoritative lifecycle/repository services retain internal updates. Never let
generic CRUD manufacture approval, Online state or transition evidence. Verify
the existing authority test and lifecycle/atomicity suites when changing this
boundary; a domain retry must read or reuse the existing publication authority.


If a qualified withdrawal loses its target response, inspect the exact request.
For example, the original WITHDRAWING revision 6 and subsequent FAILED revision 7
retain one journal command key ending `:withdraw:6`. Send the inspected expected
revision 7 to the existing authorized retry API. nPublish resumes WITHDRAWING at
revision 8 while passing that same original key; it does not validate, approve or
activate content. A lost terminal response requires another read before action.
Do not resubmit a terminal request merely because its earlier response was lost.
Missing legacy command proof requires owner review, never a replacement journal
entry, database repair, fresh key or fabricated lifecycle revision. Permissions,
scoped runtime credentials and normal approval rules remain independently required.


For a declared retry, open the original request/source and read its current owner
inspection. Intersect `operatorOperations` with the current permission-filtered
navigation action. Prepare with another GET, review its unchanged request and
publication revision, then explicitly POST that expected revision to the declared
retry route. A VALIDATED result is revalidation, not approval or Online delivery.
For rollback, display the retained predecessor and use the same inspected CAS
revision. An older request whose version is no longer current has no qualified
rollback control. After response loss, refresh and inspect before preparing again;
never automatically POST, resubmit, approve or construct a new publication key.

Qualified Online request inspection checks the current target even when the
request has no retained predecessor. A superseded or withdrawn first publication
remains readable history; its stored ONLINE state is not current delivery proof.
Unknown/negative target evidence holds recovery. This read-only presentation adds
no lifecycle transition or permission. Customize provider evidence through the
existing contract, not caller flags or replacement history.

## Retry an approval request

Read the current pending revision after a lost reply. Resending the earlier validated revision must fail before the workflow provider is called. A confirmed pending revision can inspect the same review through its owner. See [the provider tests](../../test/publicationWorkflowProvider.test.js).

## Reconciliation selection continuity

If a single-item recovery loses its publication code during audit, stop before the outbox. Read the audit result for the original item before resuming. Never interpret the lost code as a request for the entire catalogue.

## Audit recovery

Stop reconciliation if the journal repository is replaced during the owner read.

## Ordered setup roots

Submit the dependency, wait for its separate approval and activation, then resume the dependent root.
