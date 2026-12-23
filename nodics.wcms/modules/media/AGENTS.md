# media Agent Contract

This file gives AI coding agents mandatory guidance for the Nodics WCMS media capability.

## Inheritance

- Follow the repository AGENTS contract: `../../../AGENTS.md`.
- Follow the framework contract: `../../AGENTS.md`.
- Follow global AI/development guidance: `../../../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`.

## Ownership

`nodics.wcms/media` is the framework authority for media lifecycle:

- media metadata;
- media folders and formats;
- storage provider selection;
- backend-owned storage key/path generation;
- media set and variant grouping;
- media references that other modules can use without owning files;
- media access, stream, lifecycle, and cleanup contracts.

Every successful upload must create a governed `media` model record. The record
must retain the original filename, generated stored filename, provider code,
folder/format, `storageKey`, readable relative path, backend full path or
provider locator, access URL when resolvable, MIME type, extension, file size,
checksum, access mode, and lifecycle status. Downstream modules process media
through `media.code`, not raw paths.

`media` does not own product, CMS, import, documentation, or storefront business meaning. Those modules reference media or media sets when they need assets.

Product-specific relationships such as primary image, thumbnail, gallery order,
swatch image, product manual, or product video belong to the Product/Catalog
owning module. `media` owns the reusable set of files and variants; Product
owns why that set is attached to a product.

## Non-Negotiable Boundaries

Media approval follows Process access-rights checks. An authorized requester can
also approve; do not introduce requester exclusion, admin-login special cases,
or a separate Media approval implementation. Retain exact-version publication,
native identity, tenant/enterprise scope and decision audit.

Select explicit workflow releases through the existing init catalogue and retain
expected-version drift checks. Do not embed historical release numbers in repair
messages or confuse executable data releases with numeric Process graph versions.

- Do not let frontend clients provide raw filesystem paths, NAS paths, cloud bucket paths, or public URLs as authoritative storage locations.
- Do not duplicate media storage under CMS, Product, Import, Documentation, Axis, or project modules.
- Do not add a provider directly to a caller module. Add a provider implementation behind the `media` provider contract.
- Do not place production provider credentials in `package.json`, sample data, tests, generated docs, or frontend repositories.
- Do not add a new upload parser or router-level body parser from inside `media`. HTTP request parsing belongs to `nodics.foundation/modules/nRouter`; `media` may consume parsed file descriptors.
- Domain modules must use the `media` reference lookup contract when they need to validate a `mediaCode` or `mediaSetCode`; they must not read generated media CRUD services directly as a shortcut.

## Configuration Contract

Reusable defaults belong in [the Media module’s properties](config/properties.js).

Project, environment, server, node, tenant, or customer layers may override:

- active/default storage provider;
- provider enablement;
- provider base path, base URL, and internal/private URL policy;
- root fallback path for local runtime storage;
- folder policy;
- folder-to-key-strategy mapping and key strategy service mapping;
- allowed extensions and MIME types;
- maximum file size;
- generated key strategy;
- retention and cleanup behavior.
- reference lookup active status policies for media items and media sets.

Later layers must override only the values they intentionally change. Do not copy the full OOTB provider configuration into server or environment properties as placeholders.

Default local storage resolves to `<server>/runtimeData/media` through
`servers.default.storage.root` and `media.storage.providers.local.basePath`.
Relative provider paths use that root. Absolute paths select a separate mount. Only the default placement may resolve
an existing key in the same server's previous `temp/media` tree. Refuse
ambiguous keys and preserve retained objects and published references. Provider
services own storage mechanics only; key strategy services own logical path
shape such as `{purpose}/{tenant}/{enterprise}/{schema}/{yyyy}/{mm}/{mediaCode}.{extension}`.
The OOTB purpose prefix is folder-policy driven: `import` for import
sources, `export` for export files, `media/content` for CMS assets,
`media/product` for product assets, and `media/utility` for general media.

For import uploads, Axis must collect the business destination first, then the
target model/schema, then the file. The selected schema comes from the governed
model picker and must be passed as upload context. Never infer the target
schema from the uploaded file name.

Provider-specific configuration rules:

- local storage is implemented and should use server-path fallback for local
  development unless a trusted layer overrides it;
- NAS, S3, Azure Blob, Google Cloud Storage, FTP, SFTP, CDN, or partner storage
  integrations must be provider services behind `media`;
- credentials, connection strings, certificates, access keys, SAS tokens,
  private keys, bucket names that are not safe to disclose, and signed URLs
  must stay backend-only;
- public callers may receive a safe media identity and delivery descriptor
  only through an media-owned contract;
- media delivery must go through `/nodics/media/v0/content/{mediaCode}` or a
  later media-owned delivery route. Never expose local filesystem paths,
  provider storage keys, object-store URLs, or signed URLs as caller-owned
  authority;
- public delivery may serve only policy-allowed `PUBLIC` media. `SIGNED` and
  `PRIVATE` delivery must remain blocked until a real media access policy is
  implemented and tested;
- storage provider changes must not require changes in Axis, CMS, Product,
  nImport, Documentation, or project modules.

## Implementation Order

Read-only target pointer batches reuse the existing service-only status route,
validate the complete bounded unique selection before reads and return only
ordered identity/version/revision evidence. They do not approve, activate or
verify bytes; CMS still requires physical integrity and an unchanged reread.
Exact integrity batches reuse service-only reconciliation and existing cleanup
authority. Validate the full bounded unique selection before reads; reject mixed
operation fields and require complete ordered non-repaired/non-deleted evidence.
Never relax router rate limits or cache READY to mask request amplification.

Retained publication uses owner role registrations but remains qualification-gated. Read
`llm/contracts/README.md#retained-publication` before modifying capture, target
preparation, delivery or rollback. Reuse transfer manifests, placements,
publication receipts, provider storage and nDatabase transactions. Never route
retained preparation through `importReferenced` or `upload`: those can make
mutable Media rows deliverable before activation. Never reinterpret a passing
mock transaction test as installed database/Process/transport qualification.
Do not relax `schemaMaintenance` to inspect or deploy Online Media.
Retained target routes use the existing Media controller/facade and scoped
runtime principal check. Process callbacks must always pass the fixed Media
domain/action to nPublish's claimed-decision bridge. Install the owner workflow
only through its EXPLICIT PROCESS contribution; never auto-install or accept a
callback's decision payload. Manifest reconciliation is read-only and protects
inactive rollback versions; it does not authorize orphan deletion.

For every media change:

1. Reuse the `media` provider, folder, format, media, media set, and reference contracts.
2. Customize behavior through `properties.js`, provider services, schema overrides, or later-layer services.
3. Create a new schema/service/provider only after checking that existing contracts cannot express the requirement.

## Documentation and Test Expectations

Media owns the complete `acceptance:media-seed` preparation and integrity suite.
Applications supply existing manifest descriptors and explicit module selections,
not alternate implementations of its assertions. Resolve profiles through actual
nConfig and module paths through existing discovery. Preflight must reject path
and symlink escape, ambiguous ownership and conflicting media codes. Only employee
uploads to Staged are permitted; never restore direct Online import or service
credential fallback in this command. Test independent partner fixtures, denial,
integrity failures, inactive selections and inert import/help.

Every media lifecycle change must update:

- `README.md` for human entry guidance;
- `llm/contracts/README.md` for AI/developer rules;
- focused tests for provider resolution, storage key safety, folder policy, and forbidden path behavior;
- canonical documentation content when the behavior is visible to administrators, developers, operators, business users, or Axis.

Tests must cover positive, negative, boundary, contract, integration-ready, and regression behavior without relying on production cloud services unless a live-provider test is explicitly marked and guarded.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

nRouter supplies the shared category `moduleInternal`.
This module also contributes category policy through its own `config/properties.js`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

Publication defaults use nConfig's explicit publication-context binding in this
module's ordinary properties, not runtime role profiles. Keep Staged source and
Online target behavior isolated when changing runtime placement. Connections,
installed qualification and approvals remain independently required. Run
`nodics.wcms/test/wcmsPublicationConfiguration.test.js` from Framework root.

Cross-owner image readiness belongs to `DefaultMediaDependencyReadinessService`; do not duplicate its pointer/immutable-version/byte checks in consumers. The legacy `cmsMedia_` publication identity remains unchanged. Consumer selection and source-revision checks remain with their domain owner.

nImport derives this module's Init access selection from exact prerequisites of eligible access profiles.
Workflow matches this owner's publication reviews to verified Init definitions by code, owner and callback.
Explicit receiver selections take precedence. Installation still checks the release, tenant, destination and actor.
[Receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

## Reference rights and the reviewing employee

Use the signed Media operator and the route reference. Recheck the asset and reference scope separately. Keep approval, activation, withdrawal and disposal distinct. See [the owner contract](llm/contracts/media-lifecycle-contracts.md).

## Publication and cleanup evidence

Use the [library publication proof](llm/contracts/media-library-publication.md) for exact uses. Preserve actor and destination through verification. Use the shared retention clock for physical cleanup and confirm a matching deletion receipt before claiming success. Follow [object retirement and storage cleanup](llm/contracts/media-lifecycle-contracts.md#object-retirement-and-storage-cleanup) for permission checks, protected references and the separate worker.

Follow [ownership across referenced media transfer](llm/contracts/media-library-publication.md#ownership-across-referenced-media-transfer). Both referenced export paths require fresh, acknowledged READY evidence in the selected partition before reading storage.

- [Rights, transfers and cleanup](llm/contracts/README.md#rights-transfers-and-cleanup). Compare the reviewed use with a detached lookup.

- [Asset intake and repair review](llm/contracts/README.md#asset-intake-and-repair-review). Keep intake rights checks separate from publication.

- [Staged image inspection and repair](llm/contracts/README.md#staged-image-inspection-and-repair). Keep intake scoped to the exact human, owner, asset, use and current version.
