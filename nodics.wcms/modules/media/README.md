# Media Management

Media owns governed asset records, folders, formats, storage providers, upload, download, delivery, publication transfer, references, and media sets.

Service-authenticated retained status supports bounded unique pointer batches
through its existing read-only API. Exact retained byte checks also use a bounded
ordered batch on the existing reconcile route, without repair or deletion.
Approval and activation remain separate owner checks; see the
[publication contract](llm/contracts/media-library-publication.md#read-only-pointer-batches).

## Governed Library

The [manifest](data/manifest.json) declares `media:mediaPublicationWorkflow`
in `init-v001`. Explicit installation uses the init catalogue's observed
version and existing nImport drift checks. Process graph version numbers are
separate; repair guidance must not pin historical data release versions.

Use Axis Media Library and All Media through backend operations. Authorized
readers see scoped metadata and actual CURRENT versions where installed.
Keep unversioned records readable without inventing versions. Exclude paths, locators and bytes.
Request nPublish approval with exact versions and references. Publication
defaults off. Authorized requesters may self-approve with actor provenance
and tenant/Enterprise checks. Activate retained versions separately.
See the [library contract](llm/contracts/media-library-publication.md).

## Canonical Staged Media Preparation

Run `nodics project:run acceptance:media-seed --manifest-modules=<module,...> --execute`
in the chosen project environment. Mutation requires `--execute`. Help
(`--help`) skips discovery and networking. Intersect the allowlist with active
Platform profiles. Fail on no matches. Reuse `MEDIA_ASSET_MANIFEST` paths
and purpose. Customer and accelerator assets retain their respective owners.

Validate paths and duplicate codes before uploading as an employee to
`WCMS_STAGED`. Require matching codes and SHA-256 checksums. Reject denials,
duplicates and malformed replies. Reconcile partial writes before retrying
the same Media save API. No automatic rollback, service credentials, approval
or Online publication.

## Responsibility

Routine setup reads can use the [persisted readiness aggregate](llm/contracts/media-lifecycle-contracts.md#persisted-readiness-aggregate)
to inspect up to 100 CURRENT metadata descriptors in one authorized request.
This is not provider-byte verification or Online publication proof; explicit
preparation and publication retain their existing integrity checks.

This module manages media metadata and storage policy. Product, CMS, engagement, and import/export modules own their domain relationship to a media code.

## Developer Notes

- Store physical artifacts through provider contracts and generated storage keys.
- Keep folder, format, source context, delivery policy, and access decisions explicit.
- An explicit unknown folder fails policy validation. Omitting the folder uses the configured default. Staged content requires authenticated preview. Anonymous published delivery resolves through the Online owner.
- Do not expose local storage roots or private provider paths through public documentation or APIs.
- Use project-layer provider configuration for local, NAS, S3, Azure, or Google Cloud style deployments.
- Customer photo orchestration may use bounded encoded intake after its own
  analysis succeeds. Media retains upload policy, original filename, private
  storage, owner identity and checksum-checked idempotent replay.

## Retained Publication (Gated)

Media now has owner-local exact-version capture, hidden target preparation and
transactional placement/receipt methods for the existing nPublish provider
contract, authenticated target routes/transport, and a fixed Process callback
binding with an explicit Media-owned workflow release. Publication providers
are **not registered or enabled**. Existing CMS transfer remains
unchanged and does not gain these guarantees automatically.

Developers and maintainers: start with [the retained publication contract](llm/contracts/README.md#retained-publication).
It defines the service interfaces, required shared integration, migration and
acceptance gates. Operators must not enable `media.publication.versionProviderEnabled`
until those gates pass. Business users continue using the existing governed
publication workflow; there is no new approval UI or public route in this batch.

Media writers resolve the effective metadata schema through nDatabase and verify the installed model for the original tenant. A receiver with versioned storage requires CURRENT reads. Physical cleanup stays blocked for retained or versioned storage, and an active owner with missing schema or model evidence refuses the operation.

Qualified Staged operators can submit an exact metadata version through secured
`POST /nodics/media/v0/publication/requests`; it captures retained content and
delegates validation and approval to nPublish. See the
[local qualification handoff](llm/contracts/README.md#local-qualification-handoff)
for composition, connection and API prerequisites.

## Documentation

Deep documentation lives in:

- `nodics.wcms/modules/media/data/docs-v001/records/documentation/mediaDocumentationRelease005ComponentData.js`

## Verification

Run media lifecycle, transfer, delivery, reference, and provider tests when behavior changes, then run:

```bash
npm --prefix nodics.docs test
npm run quality:docs
```

The [reset inventory](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md) requires explicit server selection. nRouter governs [route exposure](../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults) and enforces route authorization.

Before storing customer photos, Media verifies the bearer, tenant, Enterprise and login with [Profile](llm/contracts/media-lifecycle-contracts.md) over HTTPS. Redirects and identity mismatches fail verification.

Process prerequisite diagnostics consume nService’s preserved response-owned code and HTTP status. A confirmed missing Media definition names its explicit workflow release; transport or authorization uncertainty stays blocked.

Media Publication opens at the existing governed library picker. Choosing Inspect publication supplies the asset identity and opens the request tab for a fresh exact-version read; direct inspection handoffs use the same form. A tab choice never initiates publication.

Remote Media reference validation requires nRouter’s internal-route permission and a service identity signed for the request tenant. Co-hosted CMS validates through Media with the original caller. Customer originals require the Profile-verified customer and matching Media owner.

Media reference lookup declares nImport's bounded pre-write dependency retry only for an affirmative generated empty eligible-record read with the exact code/status query. Later phases may hydrate the Media row before CMS bindings run again. Ambiguous records, denied/provider reads, contradictory counts and malformed envelopes remain terminal; lookup never authorizes or applies the caller's write.

After Request Approval succeeds, Axis retains the approval reference, request state, asset and exact version. Review this approval opens the returned Process instance when that destination is authorized. Background metadata refresh keeps the submitted command held; use explicit fresh inspection for another intent. Approval and Online activation still follow Process and nPublish.

Physical artifacts, placements, transfer manifests, publication receipts, replication queue and cleanup candidates are operational evidence. Their effective schemas permit only search/read through generic administration and reject generated HTTP create/update/delete in every runtime. Existing Media provider, publication, replication and cleanup operations retain their own secured service writes. Schema metadata never supplies a manual way to invent checksum, approval or audit evidence.


## Exact retained review evidence

See the [exact retained review evidence reference](llm/contracts/media-library-publication.md#exact-retained-review-evidence-reference) for exact admission, failure and recovery boundaries.

## Cross-owner retained image qualification

`DefaultMediaDependencyReadinessService.inspectAssets` is the read-only owner contract for exact retained image metadata, physical byte integrity and an unchanged activated publication pointer. CMS retains responsibility for selecting assets from its sealed bundle; Editorial retains responsibility for its saved featured-image reference. Both reuse this Media service and the existing inert Media review handoff. Inspection never approves, repairs, activates or retires an asset. Missing or contradictory evidence remains unqualified.

Folder allowedExtensions and allowedMimeTypes are native arrays, matching the storage-policy owner normalization and upload eligibility checks. They remain optional, owner-validated upload policy; saving them grants no public delivery or publication. Existing non-array installed values require explicit owner review before adoption; the Local acceptance baseline contained no folder rows before its disposable fixture.
New retained uploads record the authenticated creator in the existing audit
field. Re-uploads preserve the original creator and the existing version check.

nImport derives this module's Init access selection from exact prerequisites of eligible access profiles.
Workflow matches this owner's publication reviews to verified Init definitions by code, owner and callback.
Explicit receiver selections take precedence. Installation still checks the release, tenant, destination and actor.
[Receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults)

Replication and retention receipts carry recognized failure codes and operator-safe messages. Track retries on the queue record. Media logs placement-write failures without exposing provider text, storage paths or signed URLs.

### Tenant-specific intake policies

Axis policy actions change the authenticated tenant’s in-memory upload and set-entry rules on this receiver. Folder and format records are separate. Authorized operators can inspect and reactivate inactive folders. Persist deployment defaults through layered configuration. Each folder inherits the default storage key strategy unless it specifies its own.

Media reference approval records the checksum and algorithm of the stored asset. An optional checksum supplied for review must match the stored value. If the asset changes before activation, review its current bytes and approve the reference again. Deactivation remains available for previously approved references.

### Import an editorial image set

In Axis, open **Imports and exports → Sample data** on WCMS Staged. Select the image set for the signed Enterprise and validate its current assets before installation. In **Media → Media sets**, select the set to inspect its entries. The set references the original Media codes. Asset ownership, access, versions and publication continue through Media.

Online delivery checks the active placement before and after reading retained
bytes. A missing or changed placement returns the Media delivery error. Inspect
the original publication before considering any new review.

## Reading Media readiness

Bound object and reference scans. Compare original size and checksum.
Distinguish missing bytes, incomplete pins and unverifiable content. Inspect
the referenced version and source. Storage readiness determines publication
dependencies. A scan alone cannot authorize publication or deletion.

- [Asset intake and repair review](llm/contracts/README.md#asset-intake-and-repair-review). Keep intake rights checks separate from publication.

- [Staged image inspection and repair](llm/contracts/README.md#staged-image-inspection-and-repair). Keep intake scoped to the exact human, owner, asset, use and current version.

## Local Media storage

[Storage](llm/contracts/media-lifecycle-contracts.md#local-media-storage) defaults to `runtimeData/media/`.

### Retiring an image

[Retirement](llm/contracts/media-lifecycle-contracts.md#object-retirement-and-storage-cleanup) requires `media.cleanup.manage`. Physical cleanup runs separately.
