# Product

Native Super Admin can manage an explicit same-tenant Enterprise's ordinary
Product roots and create bounded new coupon catalogue graphs through Product's
administrative commands. Original identity is preserved; CURRENT Staged storage,
fresh Profile proof and separate publication gates remain mandatory. Partial
graphs require explicit readback, never automatic retry. See the
[administrative API and recovery contract](llm/contracts/ordinary-product-authoring.md#native-administrator-targeted-authoring).

Held Digital bundles have a separate default-disabled automatic publication
policy with actual nPublish audit and exact Online receipt checks. Human approval
remains unchanged. See [automatic bundle publication](llm/contracts/automatic-bundle-publication.md)
for persisted recovery, explicit dates and owner boundaries.

Ordinary Product access now has owner-scoped root reads, Staged create/update
and a separate Full control archive command. The existing Workbench consumes
Product's scoped descriptor and routes; generic schema ACLs remain unchanged.
Archive creates a source successor and does not remove an existing Online
publication. See [the root-only command contract](llm/contracts/ordinary-product-authoring.md).

Selected public coupon browsing uses Promotion's bounded availability batch,
preserving original caller authority and independent canonical Product checks.
Only duplicate Profile activity references are consolidated, freshly before and
after each batch. Physical Inventory and scoped customer/Cart behavior stay
unchanged. See [browsing delivery](llm/contracts/README.md#public-coupon-browsing).

Opt-in native create receipts retain original command identity without changing
Product authoring authority. See [original results and continuation](data/docs-v001/records/documentation/productDocumentationRelease004ComponentData.js).

Private listing authoring preserves original source/owner/terms across partial
recovery. Ordinary storage uses insert-only; qualified versioned storage uses
canonical immutable version-zero creation, never ordinary upsert. Explicit
digital ownership attributes survive localized projection without implying
available supply or a qualified binding. See [admitted listing persistence](llm/contracts/product-lifecycle-and-publication.md#admitted-listing-persistence).

An authorized publisher selects a retained listing intent for one Store Enterprise. Product verifies that proof and resolves the Operational Store through `marketplaceAuthoring.storeSource`, using its own runtime credential for both reads. Pricing and settlement remain with their owners. [Retained listing handoff](llm/contracts/product-lifecycle-and-publication.md#retained-listing-handoff)

## Governed Catalogue Publication

The [Product workflow manifest](data/manifest.json) selects the approval definition consumed by Process and Axis. Existing instances retain their pinned policy; source adoption
does not upgrade waiting tasks. See [human publication decisions](llm/contracts/product-lifecycle-and-publication.md#human-publication-decisions).

Customer delivery can be rolled out to exact tenant/store pairs with
`product.discovery.activationScopes` alongside the existing `activationService`.
Unselected stores retain legacy delivery; selected stores never fall back to it.
See the [delivery qualification contract](llm/contracts/README.md#exact-product-graph-and-activation)
for bounds, failure behavior and isolated-store approval/rollback proof.

Product implements source-graph resolution, an unregistered nPublish adapter/version
provider, hidden version-qualified projections and a managed-revision activation
pointer with durable receipts.
See [the integration contract](llm/contracts/README.md#exact-product-graph-and-activation)
and [developer example](llm/examples/README.md#exact-product-publication).
Installed data migration and Online activation require independent qualification.
The six sources share a disabled owner policy until migration and runtime
dependencies qualify together. Deployments select provider variants. Governed
create, secured target transport and fixed Process callbacks await live qualification.

Legacy localized publication writes projections. Governed Staged-to-Online
publication requires separate approval and activation evidence.

The protected `acceptance:commerce-publication --execute --approve-publications` command verifies
existing Online approvals without publishing. Customer cards and PDPs must agree
on primary, alternate and ordered gallery references. Public reads omit employee
credentials. Verify each asset’s SHA-256 on WCMS Online. Delivery checks confer
no Media approval or activation. `--legacy-projection-qualification` writes only
Staged projections. Resolve missing adapters or approved receipts before proceeding.
Never bypass them through internal ingestion. First activation may omit a storage
predecessor only when the operation, audit and committed target receipt all
record null lineage. See [the acceptance contract](llm/contracts/README.md#commerce-publication-acceptance).

Generic authoring follows effective schema publication metadata and the existing
runtime role: publishable sources are Staged-only; publication projections and
receipts are read-only to Workbench/generated HTTP CRUD. Owning publication and
approved import services retain their governed paths. Project customization and
failure cases are documented in
`nodics.foundation/modules/nDatabase/database/llm/contracts/schema-authoring-authority.md`
and the canonical Foundation schema-data-modeling guide.

Product owns tenant-scoped sellable Product, Variant, Category, publication,
localized business content, and locale-specific search-projection contracts.
It does not own price, tax, promotion, inventory, fulfillment, or Media asset
lifecycle.

One Product, Category, and Variant remains the commercial identity. Localized
names, descriptions, slugs, SEO, display attributes, and media text live in
separate tenant-plus-owner-plus-locale records. SKU, catalogue version, shared
variant attributes, and lifecycle state stay on the shared records. Search publication
uses the selected tenant's READY localization. A shared Product name remains on
the original record. Only the locale and field requirements in the effective
Product owner policy govern readiness.

`DefaultProductLocalizationPolicyService` canonicalizes locales, enforces
tenant isolation and configured readiness, resolves exact then fallback values,
and can be overridden by later-loaded modules. Incomplete policy rejects publication. Configure supported, fallback,
required locales and mandatory fields through layered
`product.localization` properties. `DefaultProductPublicationPolicyService`
adds localized completeness evidence before staging, and
`DefaultProductLocalizedProjectionBuilderService` builds deterministic Store-and-locale
records without copying price or inventory into Product authority.
`DefaultProductSearchPublicationService` persists those records through the
generated `productSearchProjection` schema service and delegates provider-specific
indexing to nSearch. Locale analyzer aliases remain layered configuration; Product
does not bind itself to Elasticsearch, OpenSearch, or another search provider.

`DefaultProductDiscoveryService` exposes customer-safe Home, PLP/Search, and
PDP projections from `productSearchProjection`. It requires tenant, Store, and
locale context and projects a fixed public card or detail. Discovery inherits the
Product localization index and default locale. A governed index selection or an
explicit discovery override can select a different index. Product accepts an
independent discovery locale override. Price and availability summaries use
their Commerce owners. Internal SKU mappings, supplier details and operator
audit records stay outside the public response.

`DefaultProductLocalizedPublicationLifecycleService` provides the complete operator
lifecycle. Preview creates no writes. Stage persists readiness and projection evidence
without changing the online index. Publish synchronizes all ready locales and supersedes
prior evidence. Automatic publish and rollback verify the retained Product, catalogue,
Store, revision and exact projection values before changing the index. Earlier receipts
that record only locale identities remain readable. An operator with independently
retained snapshots can use the scoped snapshot restore route. Rollback appends a new
publication. Partial indexing failures invoke scoped withdrawal compensation.
`DefaultProductCatalogPublicationOrchestrationService` loads persisted Products,
localizations, and variants for one Store and invokes the same Product search publication
boundary so projects do not duplicate publication rules.

nImport and nExport own bulk language-file transport. Product supplies the schemas and Sample release.
Custom integrations can invoke `DefaultProductLocalizationBulkService.preflight` to check the batch
size, tenant, unique owner and locale, canonical locale tags and optional mandatory-locale completeness.
The standard file transport does not invoke this helper automatically. Axis links operators to those governed workspaces and renders
a read-only English/Arabic preview from Workbench records.

Operational boundaries:

- Success: one Product is staged and published into isolated English and Arabic projections.
- Rejection: cross-tenant, duplicate, oversized, incomplete, or non-`READY` input fails before publication.
- Recovery: partial index writes are withdrawn; a prior evidenced projection set can be restored.
- Cache: Product enables the provider-neutral search cache; tenant, index, Store, locale, query, and search options participate in isolation/invalidation contracts.
- Customization: later modules may add locales, required fields, analyzer aliases, batch bounds, approval policy, and search/cache providers through layered configuration and service overrides. They must preserve Product identity and dependency direction.

Run `node --test nodics.commerce/modules/baseCommerce/modules/product/test/productLocalizationContract.test.js`
and `node --test nodics.commerce/modules/baseCommerce/modules/product/test/productLocalizedSearchPublicationContract.test.js`
plus `productDiscoveryApiContract.test.js` and `productLocalizationPhase5Qualification.test.js`
with the generated schema and nSearch pipeline tests after changes. Archived gComm is reference-only.

For reference catalogues, `product.discovery.catalogue.enabled` opts into a
bounded, complete Product projection query. It applies configured facet paths,
price ranges, sale collections and stable sorting before pagination, and returns
`total` plus whole-query facet counts. Configure `maximumCandidates` (default
1000, hard ceiling 10000) and `readPageSize`; exceeding the bound or receiving
duplicate pages fails instead of returning a truncated catalogue. Staged uses provider-paged discovery by default. Online and Operational use the complete query. Larger deployments should replace
`DefaultProductCatalogueQueryService` with their search provider's aggregation
implementation. Published price summaries are used only for display ordering;
checkout still resolves price, tax, stock and payment through their owners.

## Selective source authoring APIs

The consolidated owner CMS guide in `data/docs-v001` includes automatic
held-bundle publication, dates, auction projection and recovery.
It is Staged content, not an installed or approved publication. See
[automatic bundle publication](llm/contracts/automatic-bundle-publication.md)
and `test/productBundleDocumentation.test.js` for source and checksum evidence.

`GET /product/capabilities`, `POST /product/safe-search`, `PUT /product` and
`PATCH /product` reuse the generated schema controllers. Broad generated CRUD,
delete and bulk routes remain disabled. Source create/update requires Staged;
Online publication/ingestion continues through the owning domain operation.
The module prefix and API version come from the selected runtime.
See [the authoring contract](llm/contracts/README.md#source-authoring-apis) and
[customization example](llm/examples/README.md#source-authoring-customization).

This capability declares an inert model-service inventory for [governed Local reset](../../../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Commerce supplies the shared categories `commerceCustomer`, `commerceManagement`, `commercePublicationIngestion`.
This module also contributes category policy through its own `config/properties.js`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

## Public Coupon Requirements

See the [public coupon requirements](llm/contracts/README.md#public-coupon-requirements) for exact admission, failure and recovery boundaries.

nImport derives Profile access from activation packages and verified Product prerequisites. Workflow matches the publication binding to the Init manifest. Imports require receiver selection and operator permission. [Receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults)

Keep acceptance scenarios and retained evidence in project testing inputs.
The existing projectRuntimeAcceptance API supplies them only when the owner
command is invoked and preserves explicit environment bindings. Reuse metadata
for deployment facts; generic defaults, assertions and independent execution,
approval, tenant and preflight gates remain here. See [input ownership](../../../../../nodics.foundation/modules/nTooling/llm/contracts/tooling-governance-contracts.md#acceptance-only-project-inputs).
