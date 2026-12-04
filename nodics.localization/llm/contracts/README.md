# nodics.localization contracts

- Stable keys and parameters are module-owned contracts; localized values are governed data.
- Localization owns lifecycle, release, override, reporting, memory, and provider ports, not domain business content.
- Override precedence is STANDARD, then PROJECT, then TENANT; protected keys fail closed.
- Draft, review, approval, release build, nPublish activation, and rollback preserve tenant scope and audit evidence.
- Machine providers return non-publishing suggestions only; human review remains mandatory.
- Axis consumes secured operations and published bundles without storing a parallel catalogue.

The group owns identity, child composition, configuration and guidance. `localizationCore` owns governed translation records and release assembly. `localizationApi` exposes secured management operations and the public Online bundle.

Domain-localized records remain in their domain. Active modules can contribute stable UI message keys and publish translations through Localization, but arbitrary module JSON folders are not a supported contract.

The Localization group declares its functional identity and required children in
its package metadata. The active Core and API modules supply their defaults.
Keys, values and published releases use the Localization records and management
operations.
