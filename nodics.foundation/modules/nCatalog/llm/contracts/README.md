# nCatalog AI Contracts

This folder contains module-specific AI/developer contracts for `nodics.foundation/modules/nCatalog`.

Use these files for rules that are more specific than root `AGENTS.md` and the module `AGENTS.md`, especially extension boundaries, override expectations, testing rules, security constraints, and generated-artifact responsibilities.

## Catalog Type Contract

- `nCatalog` owns the reusable `CatalogType` enum and the `catalog.catalogType`
  schema field.
- `catalogType` describes business usage, not repository, server, runtime, or
  module ownership.
- Framework-seeded content catalogs use `CONTENT`; framework-seeded product
  catalogs use `PRODUCT`; older or custom records may use `GENERIC` until a
  later module introduces a more specific type.
- Consumer modules must validate their expected type at their own boundary.
  For example, CMS Site records should only bind to `CONTENT` catalogs, while
  commerce/product modules should only bind to `PRODUCT` catalogs.
- Axis may display or filter catalog types returned by Workbench, but it must
  not define its own catalog type list or infer type from catalog code/name.

## Receiver contribution defaults

catalog owns the complete reusable section lists at `data.dataReleases.contributionDefaults.catalog.accessDefinitions`.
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
of these generic defaults. See [nImport's contract](../../../nData/nImport/import/llm/contracts/import-release-contracts.md#receiver-contribution-defaults) for successful,
rejected, narrowing/removal and no-execution examples.

## Catalogue save estimates

Delegate bounded code-keyed saveAll previews to nImport through the catalogue schema. Execution still uses the generated owner service.
