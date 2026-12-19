# Nexus Accelerator

`nexus` composes the reusable Nexus website experience above WCMS. `nexusCore` supplies administrative and tooling descriptors; `nexus.web` owns reference content, renderer declarations, media assets and immutable releases. The group requires nexusCore alone. Select the web content pack explicitly on each receiver that needs its site data. Process can read the pack without activating the authoring group.

See [Nexus data and content guide](../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js) for release layout, media source confinement and source-migration verification.

The independent `nodics.nexus` frontend owns rendering. Customers extend the accelerator in their own modules and override Site, catalog, publication and deployment choices through existing layers. Configuration does not install or publish content.
