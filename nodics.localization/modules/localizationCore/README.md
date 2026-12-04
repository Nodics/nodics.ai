# localizationCore

Authority boundary for translation key/value/release records, ICU validation, contribution import/export, immutable release construction, and the localization adapter to generic `nPublish` lifecycle mechanics. Repository persistence remains provider-selected; this module never duplicates publication state or exposes generic schema CRUD.

Coverage counts the approved translation available for the selected tenant and project, including configured fallback locales. The work queue and side-by-side editor show the effective work in `STANDARD -> PROJECT -> TENANT` order. Analytics counts every eligible value’s audit history, including lower-precedence records. An explicit work scope narrows these views and translation export. Protected keys reject project/tenant overrides unless the caller has the configured protected-override group; a module may further narrow allowed scopes in its immutable key contribution.

Approved human translations can enter tenant-scoped translation memory. Machine translation is an optional configured service adapter and can return suggestions only; suggestions are never approved or published automatically. Runtime publication continues through `nPublish`, immutable releases, Online pointers, and content-free invalidation events.

Active modules contribute stable keys from their own `getLocalizationContribution` services. Localization validates those keys and imports them into the selected tenant. The existing `localizationContributions` extension is read from that tenant’s layered configuration for compatibility. CMS, Product, Communication templates, Process definitions, and other domains retain localized business-content ownership.

Select **Axis language setup** (`localizationCore:core-v001`) on Platform to install the shipped English and Arabic bundles. nImport first installs the manifest-pinned `bootstrapRuntimeBundles` prerequisite. Its receipt covers the immutable bundles and their authoring defaults. Continuing that same preparation activates the two Online pointers. A reader can resolve a bundle only after its pointer is current. File names and the order of declarations in a header do not establish prerequisites.

The original `core-v001@0.0.2` manifest and its six source members remain available for verified replay. On a deployment with an uncertain first-install receipt, inspect the recorded preparation and its original import run before attempting recovery. A current prerequisite alone cannot acknowledge another release’s failed or uncertain execution.

Each Online pointer selects the matching immutable release. On upgrade the owner retains tenant-authored messages, revisions, disabled references and later publication choices. It can correct the original unresolvable version-zero pointer only while the original active scope and revision still match. Tenantless predecessor rows require the database owner to verify physical isolation for every active tenant. A conflicting immutable release or ambiguous placement stops the import.

The authenticated tenant selects the repository, policy, optional translation provider and content-free event destination. Translation memory admits a unique non-internal source key, then prefers its approved tenant translation over its approved standard translation. A disabled memory policy skips that lookup.

Core checks release, parser, queue and audit bounds before returning an operation. Queue limits cover the projected key and locale combinations. Audit limits cover the inspected value rows and their individual audit entries. Repository pages retain their stable tenant-local code ordering and reject overflow.

Use this README to understand what this module is for, which capability or composition boundary it owns, how it fits its parent hierarchy, and where developers or AI tools should continue reading.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.
