# Product examples

## Exact Product Publication

On the qualified Staged receiver, submit
`{publicationCode: 'review-1', productCode: 'item-1', storeCode: 'store-1', versionId: 0}`
to `POST /products/publication`. The owner captures current dependencies, saves
the next immutable root through versioned update, creates/validates nPublish and
requests normal Process approval. Retry the same identity after an interrupted
response; do not increment the caller version to guess recovery. Validation
resolves only sealed references. The active route requires nRouter admission for
`productPublicationSource`. Base Commerce selects it on Staged receivers. An
explicit receiver denial takes precedence, and the caller still needs the
Product publication permission.

Reject a changed dependency hash, unqualified source model, duplicate locale,
missing category ancestor or cross-tenant record. If indexing fails, the prepared
rows remain hidden and the old pointer remains authoritative. Retry with the
same immutable operation key; a committed receipt is returned rather than
writing another lifecycle history. Rollback selects a retained graph only when
the expected active version still matches.

Later-layer transport replacement uses the existing
`product.publication.targetTransportProvider` property and preserves target
receipt fields verbatim. Select `product.discovery.activationService` only with
the qualified Online target reader. Do not enable global publication flags or
write project-owned copies of versioned schema policies to make a test pass.

For first-activation acceptance, an omitted top-level `previousOnlineVersion`
matches the nPublish typed-storage contract only when operation, ONLINE audit
details and target receipt explicitly contain null. For successors, retain the
same predecessor string throughout. Missing authoritative lineage is a failure,
not a value to fill from fixture defaults.

## Publish

Supply one active Product, a Store code, and English/Arabic `READY` localization rows to
`DefaultProductLocalizedPublicationLifecycleService`. Call `preview`, then `stage`, then
`publish`. The result contains two Product-owned search projections and immutable publication
evidence; SKU, price, and inventory remain outside the payload.

## Reject

A batch containing duplicate `tenant + productCode + locale` rows or missing a configured
mandatory locale fails preflight. A cross-tenant projection restore fails before persistence.

## Recover

If a provider fails during multi-locale indexing, Product withdraws that tenant/Product/Store
partition. Operators can call rollback with prior publication evidence and its persisted
projection snapshots to create a new audited online publication.

## Customize

A project module may override `product.localization.requiredLocales`, mandatory fields,
analyzer aliases, batch bounds, or lifecycle approval behavior. It must not copy Product
identity, move translation persistence into Axis, or select a provider in Product source.

## Source authoring customization

In a later module extending `product`, override only the intended difference:

```javascript
module.exports = { product: { authoring: { writePermission: 'catalog.author' } } };
```

Grant that permission through the existing identity owner; this property alone
does not grant it. To disable the create endpoint, override the existing
`product.authoring.create` route with `{ active: false }`. The inherited path,
controller and security metadata remain. Axis sees the disabled operation and
will not retry Workbench. Keep the Staged schema policy and generated pipeline.
A custom static route key/version is projected to Axis; Copilot's existing
`createOwnedSchemaRecord` helper can be overridden for noncanonical resource paths.
Test allowed/denied principals, disabled routes, Staged/Online writes and safe
schema extensions in `commerceSchemaApiContract.test.js` and Schema Utility tests.
