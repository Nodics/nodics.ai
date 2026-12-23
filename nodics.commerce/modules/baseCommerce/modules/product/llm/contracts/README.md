# Product contracts

## Enterprise participation

An active Store administrator with `commerce.product.publish` can pause or
resume only the approved inspection for that Store. Verify the exact caller,
Store owner, current Staged catalogue and handoff revision. A changed handoff
requires a new review. Creation, publication and service grants remain separate.

For selective delivery use the [nPublish Store rollout](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#store-delivery-policy).
Product resolves the exact active version only for an admitted Store. An image placement alone cannot authorize publication of the asset.
Apply the [Media use checks](../../../../../../../nodics.wcms/modules/media/llm/contracts/media-library-publication.md#staged-publication-use-inspection).

## Ordinary Product Roots

Read [ordinary Product authoring](ordinary-product-authoring.md) for signed
enterprise View/Edit/Full control, scoped Workbench discovery, generated
versioned persistence and source-only archive. This grants no child-schema
CRUD, generic schema access or publication authority.

Native Product create receipts use private `productCommandReceipt` storage and
the existing generated controller path. Explicit `commandReceipts` admission
requires a stable key and qualified durable journal. Inspection preserves schema
write and Staged authoring policy and never creates a product. See
[original business results](../../data/docs-v001/records/documentation/productDocumentationRelease004ComponentData.js).

This is the concise contract index. The complete, unchanged owner guidance is in [product lifecycle and publication](product-lifecycle-and-publication.md). Existing heading anchors below remain compatible with previous links; the guide retains its original relative-link context.

## Exact Product Graph And Activation

Read the [complete contract section](product-lifecycle-and-publication.md#exact-product-graph-and-activation).

## Public Coupon Browsing

Consumer enrichment sends distinct selected public coupon codes to Promotion's
internal `publicAvailabilityBatch`, preserving original authentication rather
than synthetic Product service auth. Pass selectors only, never indexed/retained
rows as admission. Require a complete Map with every selected value containing
exactly own data fields `available` (Boolean), its matching `IN_STOCK` or
`OUT_OF_STOCK` status, Promotion-validated `acquisitionRequirements` (safe
typed DTO or explicit null), and `expiry` (FIXED canonical UTC `at`, explicit
NONE, or null). Null requirements or expiry means unavailable. Product cards
and detail preserve these fields inside availability, not localized attributes.
Coupon localized `expiresAt` and `expiry` are removed from customer cards;
they are never authoritative. Coupon validThrough and expiry sorting consume
only the owner DTO: NONE passes a validity date filter, unknown does not,
and both sort after fixed dates. Listing windows retain their separate meaning.
No prose, Product code, current time offset or sale window supplies missing rights.
Detach those safe fields before further awaits. Undefined,
inert, malformed, accessor or extra-field values reject before any Digital call;
an initially selected Product never falls back when selection changes during
the batch await. Missing/broken selected ownership rejects without per-item or
Digital fallback. Physical Inventory remains one
batch, scoped customers retain Digital's existing path and unselected delivery
is unchanged. Promotion independently verifies every Product before/after and
consolidates only fresh bounded Profile activity references. No cross-request
reuse, approval cache, limit/grant change or financial authority is introduced.
See [Promotion's exact contract](../../../promotion/llm/contracts/trusted-distribution-read-admission.md#bounded-public-browsing-batch).
Run Product's digital availability suite with Promotion's distribution/bridge
and DigitalCore suites; isolated source tests do not prove native latency.

### Owner Integration And Deployment Selection

Read the [complete contract section](product-lifecycle-and-publication.md#owner-integration-and-deployment-selection).

## Offline publication test ownership

Read the [complete contract section](product-lifecycle-and-publication.md#offline-publication-test-ownership).

## Commerce Publication Acceptance

Read the [complete contract section](product-lifecycle-and-publication.md#commerce-publication-acceptance).

### Current implementation limitation

Read the [complete contract section](product-lifecycle-and-publication.md#current-implementation-limitation).

## Source authoring APIs

Read the [complete contract section](product-lifecycle-and-publication.md#source-authoring-apis).

### Local publication target ownership

The Product target's `assertOnline` requires DMS local Product ownership and
explicit ONLINE or OPERATIONAL runtime publication. The configured transport
target role remains a remote selector, not evidence that this process owns
Product. STAGED, missing publication and remoteOnly Product sources refuse;
physical cohosting labels do not change admission. Graph, tenant, approval,
receipt and pointer checks remain unchanged. See the governed-publication test.

## Publication context defaults

Standard publication providers and schema policies live in ordinary module
properties. nConfig selects context-conditioned values from explicit STAGED,
ONLINE or OPERATIONAL metadata, never a host role name. Missing or unknown context
rejects configuration. Source/target credentials, connections, installed storage
qualification, grants and approvals remain independent. Runtime overrides contain
only intentional differences. The Commerce publication configuration test covers
these boundaries and later overrides without starting providers.

## Public Coupon Requirements

Product cards and detail preserve Promotion's canonical `acquisitionRequirements`
inside `availability`. The safe REWARDS/CERTIFICATES/BOTH DTO excludes priceRef,
stock and campaign evidence. Missing policy is explicit null and unavailable;
localized attributes are not an alternative authority. See
[public coupon browsing](README.md#public-coupon-browsing).

`acceptance:coupon-catalogue-availability --execute` is Product's read-only E08
acceptance. It requires reviewed available and sold-out Product codes, verifies
each sold-out detail has canonical `OUT_OF_STOCK` availability, and proves the
code is absent from the complete `AVAILABLE_SHOP` result. It accepts no entitlement
identifiers and calls no Digital or Checkout API: already purchased coupon rights
remain entirely with their owning capability and are not cancelled by catalogue
omission.

Publishable sample releases declare `selectionPolicy: EXPLICIT`. Operators select and validate these releases through nImport or Axis before Staged preparation; they are never implicit startup or default selections. Publication approval remains separate.

## Receiver contribution defaults

Workflow matches this owner's publication reviews to verified Init definitions by code, owner and callback.
nImport derives this owner's Profile access sections from the required functional-group activation packages and their verified same-owner prerequisites.
Peer discovery uses enabled placements in the same project and environment.
An explicit keyed receiver contribution takes precedence for its source. To omit a
derived recipe, replace its section list with an empty array on that receiver.
Keep release installation and operation authorization on their existing paths.
Invalid/missing source references and invalid selected sections fail through the
existing nConfig/nImport contracts. Source release definitions, EXPLICIT policy,
headers, checksums, prerequisites, destination/schema ownership, tenant and
permissions remain authoritative. Keep Sample and actual reference choices out
of these generic defaults. See [nImport's contract](../../../../../../../nodics.foundation/modules/nData/nImport/import/llm/contracts/import-release-contracts.md#receiver-contribution-defaults) for successful,
rejected, narrowing/removal and no-execution examples.

Keep acceptance scenarios and retained evidence in project testing inputs.
The existing projectRuntimeAcceptance API supplies them only when the owner
command is invoked and preserves explicit environment bindings. Reuse metadata
for deployment facts; generic defaults, assertions and independent execution,
approval, tenant and preflight gates remain here. See [input ownership](../../../../../../../nodics.foundation/modules/nTooling/llm/contracts/tooling-governance-contracts.md#acceptance-only-project-inputs).
Product accepts a complete publications.product receipt array through the existing
API. Require one approved tuple for every independent expected root; one tuple
cannot stand in for a multi-product catalogue. Source metadata cannot manufacture
receipt versions, approval or Online readiness.

## Managed image dependencies

For a new standalone publication, collect the managed primary, secondary and
gallery codes on the Product and its selected localizations. Resolve each
distinct code through Staged Media with the signed employee and Enterprise.
Use the local service on that owner or the deployment graph and HTTPS for
a remote receiver. Never follow a supplied image URL to establish readiness.

Capture the Media version ID, checksum and active Online version in the sealed
Product selection. Recheck the same set before deployment. An unavailable
owner, unapproved use, missing bytes, changed selection or missing employee
proof holds publication. A Media operator must complete any outstanding rights
and publication steps. Product cannot submit or approve them implicitly.
Image-free Products retain their original path. Existing Online receipts are
left intact. An older unpinned image selection cannot authorize a new activation.

## Publication callback and listing evidence

Process delivers the original reviewed decision through nPublish's exact
action claim. The internal token alone cannot approve a publication.
Deployment, rollback and withdrawal keep their authoring requirements.
A listing preview uses Digital's bounded Online evidence for its exact
Store and Product. This gives no Staged read or publication authority.
