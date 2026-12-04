# Example: Adding A Provider Implementation

Use this example when a developer asks to add a new database, cache, search engine, messaging provider, storage provider, email provider, payment gateway, or infrastructure adapter.

## Scenario

Use the shipped MongoDB adapter to trace how a database provider participates in startup before adding another adapter.

## Correct Ownership

Separate the capability from the implementation.

- The provider-neutral capability remains owned by the existing framework module, such as `nDatabase`, `nSearch`, `nCache`, or `nEms`.
- The provider-specific implementation belongs in a provider module or customer project module.
- Select modules through their existing deployment metadata. Reuse the capability’s selection and override only a genuine deployment difference.
- Keep technical defaults with the adapter. Resolve deployment credentials through the existing credential path and pass authorized connection settings to that adapter.

## Correct Layering

Use this order:

1. Identify the provider-neutral capability contract.
2. Create or use a provider/project module for the implementation.
3. Add provider defaults in the provider module's `config/properties.js`.
4. Add connection lifecycle services under loader-visible `src/service` paths.
5. Add DAO, adapter, handler, exporter, indexer, cache, or messaging behavior required by the capability contract.
6. Add tenant/environment/server/node override behavior through configuration.
7. Add health, diagnostics, redaction, and failure handling.
8. Add deterministic contract tests and optional live-provider tests.
9. Update provider README, integration guidance, and generated LLM context.

## Configuration Contract

In [Database configuration](../../../nDatabase/database/config/properties.js), `database.default.options.databaseType` selects `mongodb`. The [MongoDB adapter](../../../nDatabase/mongodb/config/properties.js) contributes its handler names, supported schema options and connection defaults under `database.default.mongodb`. The [Database configuration service](../../../nDatabase/database/src/service/config/defaultDatabaseConfigurationService.js) merges default and module-specific fragments for the requested tenant, validates the selected adapter and returns its connection settings.

A runtime that needs a different database name can extend just `database.default.mongodb.master.databaseName`. It inherits the existing type, handlers and pool settings. An installation that already uses the defaults needs no customer declaration for them.

## Tests

Add tests for:

- provider selection from configuration;
- connection lifecycle success and failure;
- tenant-aware resolution;
- DAO or adapter behavior through the provider-neutral contract;
- sanitized diagnostics;
- disabled or unsupported provider behavior;
- later-module override behavior;
- live-provider behavior only behind an explicit integration/release gate.

## Verification

```bash
npm run test:suite -- --suite=config
npm run test:basic
npm run llm:generate
npm run llm:validate
npm run quality:docs
```

Run provider-specific tests when they exist. Do not require live external infrastructure for normal basic tests.

## What To Avoid

Avoid:

- changing provider-neutral business code just to call a provider library directly;
- hardcoding credentials, URLs, queue names, database names, or index prefixes;
- making a live provider required for basic tests;
- adding a second configuration file when `config/properties.js` can own the setting;
- bypassing tenant/environment/server/node override behavior;
- using MCP or external tools as hidden configuration sources.
