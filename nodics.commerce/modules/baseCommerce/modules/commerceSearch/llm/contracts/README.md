# Commerce Search contracts

- Commerce Search owns business-managed ranking rules for commerce discovery, including pin, boost, and bury actions.
- nSearch owns generic search engine connectivity, index operations, query execution, and provider behavior.
- Product owns products, categories and localized discovery projections. Pricing supplies customer-safe prices and Inventory supplies availability. Product composes those owner results for the selected tenant and Store.
- Axis manages backoffice rule authoring and approval surfaces; Agora consumes ranked discovery results through Product APIs.
- If optional Commerce ranking fails, Product returns the original product sequence. The effective `product.discovery.rankingFailureBehavior` for the request tenant can select `error` to propagate the failure.
