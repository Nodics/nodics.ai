# localizationCore contracts

- Key identity is `namespace:key`; the owning module controls its default message, exact parameters, and exposure.
- Contributions use format version 1 and must pass collision, namespace, key, exposure, size, ICU syntax, and exact-parameter validation before repository import.
- Key imports create through the generated insert-only save. Updating an existing default message requires the observed tenant, key identity, owner, contract and previous message to still match. Repeating an identical import leaves the existing record in place. Conditional bootstrap corrections, key and translation edits, and Online pointer changes disable upsert so that a missing match cannot create a record.
- Translation values move through repository-governed draft/review/approved state. Only approved values enter immutable releases.
- Releases are tenant, scope, channel, locale, namespace, version, and checksum bound.
- `nPublish` remains lifecycle authority. This module contributes the `localization` adapter and version provider only.
- Activation and rollback update tenant-scoped Online pointers through repository CAS/idempotency contracts and emit content-free invalidation events.
- Repository providers must enforce tenant isolation, optimistic revisions, immutable releases, audit evidence, and unique key/value/pointer indexes.

## Recovery of the original Axis language bootstrap

For a failed first installation of Core 0.0.2, nImport verifies the authenticated actor, original execution, source fingerprint and failed installation before asking Localization for read-only evidence. Localization checks both original English and Arabic dispatches against their separate pre-write failures. It verifies the installed prerequisite, its eight source records and the absence of both pointers by code and by scope, channel and locale. Changed content, a current or inactive pointer, incomplete history or an ambiguous read withholds proof. The original nImport recovery operation owns the retry and receipt. New installations use the explicit prerequisite in Core 0.0.3.

Generated reads must confirm the requested tenant and all owner selectors. Unique lookups bypass the item cache and reject duplicate matches. Online activation verifies the first pointer by reading it back. A failed service reply cannot confirm a revision change.

## Protected translation overrides

Use nRouter to resolve active groups on the authenticated employee. For
protected project and tenant drafts require a configured protected group.
Missing group resolution, an inactive group or a legacy alias alone cannot
authorize a change. Keep the key policy and exact tenant scope in force.
