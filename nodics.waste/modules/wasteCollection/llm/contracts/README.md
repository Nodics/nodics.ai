# wasteCollection Contracts

Location enrichment normalizes generated read envelopes after module invocation.
The local service path does not run the remote response selector; both paths must
produce the same referenced Location record before joining coordinates. This is
a read projection and must never recreate or modify the collection network.

Collection-point create receipts use private `wasteCollectionCommandReceipt`
storage under default-disabled `commandReceipts` admission. The existing native
generated create retains location/reference and current schema authority.
Inspection never infers original success from an existing centre. See
[original business results](../../../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js).

`wasteCollectionPoint.commandReceipt.insertOnly: true` narrows the existing
generated HTTP create to insertion. nDatabase sets the generated save option;
Waste adds no driver or duplicate persistence path. Preserve the unique primary
identity index. A fresh command key or approval cannot update an existing centre.
Receipt recording remains independently default-disabled; creation stays
insert-only in either mode. Existing PATCH and internal import contracts remain
unchanged. Failed/unconfirmed creation does not prove original success merely
because the centre exists. Current Copilot receipt recovery keeps that case
unknown and prohibits replay.

Waste Collection owns collection point semantics and accepted material rules.
Location owns map, coordinates, search, and materialization workflow.

## Collection centre API

Waste Collection owns collection-centre business filtering by collection type,
operator enterprise, operating status, visibility, and Waste status. API
exposure should be routed through Waste API, but behavior remains in
Waste Collection services.

Collection-centre records must carry `operatorEnterpriseRef`; tenant remains
runtime context only. Location coordinates and Profile address/contact facts
stay referenced through `locationRef` and the Location/Profile APIs.

Collection-centre search accepts a boolean `active` filter. Public discovery
requires `active: true` in addition to public visibility and operating status.
Authorized operational searches may explicitly request `active: false`.

## Receiver contribution defaults

wasteCollection owns the complete reusable section lists at `data.dataReleases.contributionDefaults.wasteCollection.accessDefinitions`.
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
# Collection centre arrival policy

The collection centre record can supply a positive whole-metre
`arrivalRadiusMetres`. The implementing journey reads it from the current
qualified centre, with its inherited deployment policy used only for an
omitted value. A malformed stored distance does not admit arrival.

## Handling decisions

An explicitly inactive acceptance rule cannot participate, even with ACTIVE
business status. Omitted active markers on historical rules keep their original
status semantics. Matching active rejections win. No matching active decision
means unsupported. Neither a directory listing nor an intake request supplies
permission to handle material. Cover each branch in wasteAcceptancePolicyContract.
