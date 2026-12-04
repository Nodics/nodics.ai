# media Contracts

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

media owns the complete reusable section lists at `data.dataReleases.contributionDefaults.media.accessDefinitions` and `data.dataReleases.contributionDefaults.media.processDefinitions`.
Names are scoped by the existing source module identity and purpose; they are not
runtime-role or environment names. Keep the list bounded to the intentional
feature/definition set rather than deriving all installed manifest sections.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An operational
Workflow receiver can also discover Process definitions for admitted peer actions.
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

The Media owner keeps direct customer intake and delegated byte storage in
separate private deployment decisions. Those records admit the operation for
an exact tenant and receiver. Existing customer identity, Profile verification,
service permission, file checks and folder policy still apply. Current
revocation closes new storage. An exact already-stored encoded photo keeps
its existing checksum and owner-bound replay without writing bytes again.

## Retained publication selection

For first adoption on Staged or Online, Media accepts exactly one `RETAINED` entry
in the reviewed receiver Sample. The retained source and digest continue to
govern replay and revocation.
Media's existing signed receiver approval chooses retained publication
independently on the Staged and Online hosts. Each operation still proves its
role, tenant, immutable source or target identity, exact authorization and
atomic storage where required. Missing approval keeps the existing explicit
mode during adoption. Revocation and an unavailable decision close retained
operation and physical cleanup. They never move delivery to mutable bytes. An active Staged or Online Media
receiver requires its selected decision service for reads, transfer and cleanup.
An absent service cannot establish that the deployment uses ordinary Media.

### Staged public image set Samples

An explicitly selected REFERENCE Sample may contribute one sealed `mediaImageSet.json` through `MEDIA_PUBLIC_IMAGE_SET`. Media checks the signed Enterprise and `media.set.manage`, then rechecks the current READY public image, original source checksum, purpose and format for every entry. Tenant-shared sets can reference only public images with no Enterprise restriction. Existing exact members are replayable. An unavailable, private, changed or conflicting member blocks adoption. The Sample cannot bind rights, create versions or publish.

The original signed employee may complete a proven partial image set through its existing nImport execution. Media re-reads the original set, an exhaustive set-membership page and each current authorized source image. It binds the set identity, retained member identities, source rights and filesystem-provider byte hashes to the offer. Only entries proved missing may be inserted. The owner rechecks that same binding and the completed membership before acknowledging installation.
