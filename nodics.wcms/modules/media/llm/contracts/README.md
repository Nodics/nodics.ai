# media Contracts

Determine whether the original owner or existing reuse decision already covers the item.
Apply the [Media use checks](media-library-publication.md#staged-publication-use-inspection).

This index routes developers to Media's storage, preparation, retained publication and readiness contracts.

The [governed library and publication initiation contract](media-library-publication.md)
defines safe current-version reads and existing Axis backend-operations workspaces
without enabling schema APIs or replacing nPublish approval authority.

Media owns governed bytes, provider selection and references. Do not accept client paths, duplicate storage or expose private provider details. Retained publication and installed-provider qualification remain explicitly gated.

Detailed material is preserved in the adjacent [contract guide](media-lifecycle-contracts.md). This README is the discovery index, not a replacement authority or evidence that runtime qualification passed.

Read [owner guidance](../../AGENTS.md) before changing behavior. Customize through the established later-loaded configuration, services, providers, schemas and runtime layers described in the guide; do not copy framework owners or bypass their invariants. Verification commands and their limits are retained in the guide. This documentation-only reorganization runs no behavioral tests or operations.

## Canonical Preparation Suite

See [Canonical Preparation Suite](media-lifecycle-contracts.md#canonical-preparation-suite).

## Contract Boundary

See [Contract Boundary](media-lifecycle-contracts.md#contract-boundary).

## AI Guidance

See [AI Guidance](media-lifecycle-contracts.md#ai-guidance).

## Documentation

See [Documentation](media-lifecycle-contracts.md#documentation).

Canonical framework documentation:

- [nodics.wcms/modules/media/data/docs-v001/records/documentation/mediaDocumentationRelease005ComponentData.js](../../data/docs-v001/records/documentation/mediaDocumentationRelease005ComponentData.js)

## Verification

See [Verification](media-lifecycle-contracts.md#verification).

## Retained Publication

See [Retained Publication](media-lifecycle-contracts.md#retained-publication).

### Ownership And Readiness

See [Ownership And Readiness](media-lifecycle-contracts.md#ownership-and-readiness).

### Internal Service Contract

See [Internal Service Contract](media-lifecycle-contracts.md#internal-service-contract).

### Retained Bytes And Recovery

See [Retained Bytes And Recovery](media-lifecycle-contracts.md#retained-bytes-and-recovery).

### Enablement And Shared Integration Gaps

See [Enablement And Shared Integration Gaps](media-lifecycle-contracts.md#enablement-and-shared-integration-gaps).

### Authenticated Integration

See [Authenticated Integration](media-lifecycle-contracts.md#authenticated-integration).

### Installed Release And Qualification Checks

See [Installed Release And Qualification Checks](media-lifecycle-contracts.md#installed-release-and-qualification-checks).

### Local qualification handoff

See [Local qualification handoff](media-lifecycle-contracts.md#local-qualification-handoff).

### Source metadata migration policy

See [Source metadata migration policy](media-lifecycle-contracts.md#source-metadata-migration-policy).

### Isolated native transaction qualification

See [Isolated native transaction qualification](media-lifecycle-contracts.md#isolated-native-transaction-qualification).

## Media Readiness Diagnostics

See [Media Readiness Diagnostics](media-lifecycle-contracts.md#media-readiness-diagnostics).

An explicit unknown folder fails policy validation. Omitting the folder uses the configured default. Staged content requires authenticated preview. Anonymous published delivery resolves through the Online owner.

## Application Preparation Upload Inspection

See [Application Preparation Upload Inspection](media-lifecycle-contracts.md#application-preparation-upload-inspection).

## Publication context configuration

Ordinary module properties select publication defaults using the existing nConfig
context binding (`name: publication`). Runtime display labels never select source
providers or versioned schema policy. Staged selects source transport; Online and
Operational do not. Missing/unknown context rejects configuration. This selection
does not supply a target connection, installed qualification, actor grant or
publication approval. Later deployment overrides retain normal inheritance.


## Publication transport placement

Publication transport uses the logical owning module and explicit destination
`publication` (Online for deployment/status/rollback; Staged for Media source
proof). The calling module must be locally active in the matching source
publication context. Physical runtime role names do not select or authorize
these calls. Preserve explicit connection selection, scoped internal tokens,
original actor/tenant evidence, operation keys and exact receipt readback;
configuration alone grants no publication or mutation authority.

Media reference lookup declares nImport's bounded pre-write dependency retry only for an affirmative generated empty eligible-record read with the exact code/status query. Later phases may hydrate the Media row before CMS bindings run again. Ambiguous records, denied/provider reads, contradictory counts and malformed envelopes remain terminal; lookup never authorizes or applies the caller's write.

Library publication receipts use the shared bounded form summary and local next-step contract. Keep exact source version zero visible, retain the acknowledged publication reference across metadata refresh, and map the returned workflow reference only to an authorized Process destination. This adds no approval or publication authority.

Physical artifacts, placements, transfer manifests, publication receipts, replication queue and cleanup candidates are operational evidence. Their effective schemas permit only search/read through generic administration and reject generated HTTP create/update/delete in every runtime. Existing Media provider, publication, replication and cleanup operations retain their own secured service writes. Schema metadata never supplies a manual way to invent checksum, approval or audit evidence.

Media publication enforces the effective positive asset count, per-asset byte limit and total byte limit before accepting transfers. Replication and cleanup owners project failure evidence from registered status definitions or recognized provider codes. Queue retries and cleanup approvals use their existing scope and record identity.

## Receiver contribution defaults

nImport derives this module's Init access selection from exact prerequisites of eligible access profiles.
Workflow matches this owner's publication reviews to verified Init definitions by code, owner and callback.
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

## Customer upload intake

In Axis, open Media Management, then Media. Under Customer photo access,
check direct or delegated uploads independently for the signed Enterprise.
A signed administrator needs `media.folder.policy.manage` to inspect each path.
Media returns `canChange` for Axis and rechecks the policy permission, exact
Enterprise and selected path before saving. Record a reason to allow or block one path. Staged
checks Profile placement and the observed revision, saves the change and
verifies the result. Check again after an uncertain reply.

Both paths start closed without an existing decision. Direct uploads still
require Profile identity and photo ownership. A service needs internal route
admission, `media.customer.upload` and the delegated customer identity.
The signed service Enterprise determines which operator control applies.
Each change applies only to that Enterprise, partition and receiver.
A block stops new bytes even after an earlier grant. No control can override
a prior receiver revocation or explicit denial. Keep folder and file checks.
An exact code, content type, checksum and owner match can return the existing
photo without a second write. Return the stored checksum algorithm with the
digest so the submitting service can verify the analyzed bytes.

## Retained publication selection

Staged and Online require retained publication from their local role.
A confirmed absence of historical approval leaves this protection in force,
including in a new partition. A historical `RETAINED` selection keeps its
original scope and replay. Revocation, inconsistent role, explicit denial and
unavailable evidence block operation and cleanup. Mutable delivery is never
a fallback. Continue to require exact storage, transfer, rights and permission checks.

### Staged public image set Samples

An explicitly selected REFERENCE Sample may contribute one sealed `mediaImageSet.json` through `MEDIA_PUBLIC_IMAGE_SET`. Media checks the signed Enterprise and `media.set.manage`, then rechecks the current READY public image, original source checksum, purpose and format for every entry. Tenant-shared sets can reference only public images with no Enterprise restriction. Existing exact members are replayable. An unavailable, private, changed or conflicting member blocks adoption. The Sample cannot bind rights, create versions or publish.

The original signed employee may complete a proven partial image set through its existing nImport execution. Media re-reads the original set, an exhaustive set-membership page and each current authorized source image. It binds the set identity, retained member identities, source rights and filesystem-provider byte hashes to the offer. Only entries proved missing may be inserted. The owner rechecks that same binding and the completed membership before acknowledging installation.

## Retained Media delivery

Status reports a missing pointer as absent. An existing malformed, inactive
or mismatched pointer cannot act as readiness evidence. Resolve the same
Online placement revision, operation, publication, asset checksum and retained
manifest across the byte read. Hold delivery on change, including a rollback
to the same bytes. Keep the original access checks and existing publication
authority. Delivery failures use `ERR_MED_00012`. No new route is required.

## Rights, transfers and cleanup

Compare the reviewed use with a detached lookup. Recheck each storage binding after reading the bytes. Require complete read-only cleanup evidence with consistent counts.

## Asset intake and repair review

Keep intake rights checks separate from publication. An optional provider inspection must confirm the exact clean bytes. Keep cleanup notices, retirement and readiness plans distinct from execution.

After a confirmed removal, an uncertain metadata update requires an uncached read of the exact checksum, partition, active flag and deleted state. Failed attempts without proof that storage was never called stay held for owner reconciliation. Retained or versioned Media stays protected.

## Staged image inspection and repair

Keep intake scoped to the exact human, owner, asset, use and current version. PNG upload checks framing, dimensions and CRC. Staged draft previews use the active thumbnail format and verify original bytes, access and unchanged version. Only noninterlaced 8-bit RGB and RGBA without a transparency key are rendered. This does not establish scanner clearance. A Media intervention requires a signed Staged employee, current owner permission, one target and an unchanged proposal. Reference suspension and activation require distinct reviews. Cleanup acknowledgement is internal review only. Never infer delivery, approval or disposal.

## Evidence photo access

The customer photo endpoint verifies the signed customer and file owner or a
current employee with Media read access. Resolve active staff membership from
the current user groups with nRouter and require `media.customer.read`.
An inactive group or a retained alias cannot authorize a reviewer.
Require the same Enterprise for a
private original. A public preview must have an allowed type. A runtime
reference lookup cannot substitute for the human session. The separate
internal endpoint still requires a current runtime and its evidence duty.
