# nCatalog

`nCatalog` provides framework-level catalog capability support. It owns catalog schemas, generated API/CRUD contracts, catalog pipeline hooks, and sub-catalog resolution behavior.

Use this module for generic catalog behavior available to applications and customer projects. Product-specific catalog modeling belongs in project or domain modules layered above the framework.

Catalog changes must preserve schema generation, validation, access control, tenant context, and regeneration of derived artifacts.

## Catalog Capability Model

Catalog is a reusable business structure for organizing product, content, or
domain records that need consistent lookup, hierarchy, publication, search, and
tenant behavior.

Every catalog declares a `catalogType`. The type defines the catalog's business
usage, not its technical owner. Initial framework types are `CONTENT`,
`PRODUCT`, and `GENERIC`. CMS/WCMS sites must use `CONTENT` catalogs. Product
or commerce modules must use `PRODUCT` catalogs. `GENERIC` is a compatibility
and extension fallback for older or custom catalog records until a later module
introduces a more specific type.

Framework-level catalog behavior stays generic. A customer project can
define product-specific catalog types, attributes, pricing, inventory,
eligibility, or rendering behavior in project/domain modules layered above
`nCatalog`.

Catalog documentation identifies:

- catalog schema ownership;
- catalog type ownership and validation;
- hierarchy or sub-catalog behavior;
- tenant and customer visibility;
- search/index impact;
- import/export behavior;
- generated API behavior;
- validation and access policy;
- publish/versioning expectations where applicable.

## Extension Path

Projects extend catalog behavior through:

- schema definitions and schema overrides;
- catalog services and facades;
- search indexes;
- import/export data;
- route configuration;
- runtime governance for controlled activation where applicable;
- tests proving default and project-specific behavior.

Do not hardcode one project's product model into `nCatalog`.

## Capability

`nCatalog` provides:

- generated catalog schema, service, router, and CRUD/API contracts;
- catalog bootstrap data for default product and content catalogs;
- `catalogType` classification for content, product, and generic catalogs;
- sample catalog hierarchy data;
- `subCatalogs` reference metadata;
- access group defaults for content and employee users;
- sub-catalog resolution through `DefaultSubCatalogsResolveInterceptorService`;
- catalog pipeline, interceptor, utility, enum, and status extension slots;
- focused catalog capability tests.

The framework catalog is intentionally generic. It can support product catalogs, content catalogs, tenant catalogs, application catalogs, or other domain catalogs without forcing one customer data model into the framework.

## Runtime Flow

1. Catalog schema metadata generates service, router, controller, facade, and tests.
2. Init data creates default product and content catalog records.
3. Sample data can create richer catalog hierarchy for development or demos.
4. The optional resolver reads active child codes from each parent’s `subCatalogs` references in order, using the original tenant and caller. A project with an explicitly declared `superCatalog` field can use its inverse relationship when the parent has no forward list. A failed child read leaves the parent response untouched.
5. Project modules add domain-specific catalog schemas, search indexes, import/export headers, and publish/versioning behavior.

## DaaS And Catalog Use Case

Catalog is a strong foundation for Data as a Service scenarios. A project can manage a tenant-specific product or content catalog inside Nodics, import data from many sources, validate and transform it through pipelines/interceptors, index it for search, and export target-specific feeds to external systems.

For example, a product catalog information center can manage catalogs for multiple companies and applications, then export each target system's contract through governed export processors.

## Tests

Run:

```bash
node nodics.foundation/modules/nCatalog/test/catalogCapabilityContract.test.js
npm run quality:docs
```

Generated catalog API/schema/CRUD tests also validate the generated surface.

## What To Avoid

Avoid:

- hardcoding one product model, pricing model, inventory model, or rendering model into `nCatalog`;
- resolving catalog hierarchy without tenant and access context;
- editing generated catalog artifacts manually;
- mixing publish lifecycle behavior into catalog unless the business module owns it;
- bypassing import/export/search contracts for catalog data movement.

This capability contributes an inert model-service inventory for [governed Local reset](../nSystem/llm/contracts/local-reset.md).
Deployment selection, environment and tenant checks, confirmation and required services remain mandatory.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.catalog.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

- [Catalogue save estimates](llm/contracts/README.md#catalogue-save-estimates). Delegate bounded code-keyed saveAll previews to nImport through the catalogue schema.
