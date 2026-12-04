# nExport Module

**Maturity: Guarded capability.** Runtime-local CSV/JSON generation uses shared
schema, safe-query, export-policy and Media owners. HTTP generation is disabled
by default. The Excel module supplies a separate workbook renderer for already admitted rows. The standard HTTP command offers CSV and JSON. Production delivery providers require their own qualification.

`nExport` is the data export module family under `nData`. It defines the export capability boundary, the shared executable export engine, and format-specific extension modules.

Use this module family when implementing outbound data flows such as catalog feeds, tenant-specific content exports, reporting extracts, integration handoff files, or Data-as-a-Service delivery contracts. Keep export behavior definition-driven, tenant-aware, auditable, and safe for operational use.

## Module Family

The export family is split by responsibility:

- `export` owns shared export request handling, facade/service delegation, access-policy application, and cross-format lifecycle contracts.
- The shared `DataExportService` renders CSV and JSON for the standard export command.
- `excelExport` renders previously authorized rows as an in-memory XLSX workbook.
- `csvExport`, `jsonExport`, and `jsExport` provide extension slots. None adds another format to the standard command by itself.

The export engine passes each generated artifact to Media. A project adding another destination uses the selected owner service and qualifies its delivery behavior.

## Capability

`nExport` should own:

- export definitions and outbound data contracts;
- query and selection contracts;
- formatter and writer contracts;
- destination and delivery/provider integration points;
- export access-policy enforcement;
- export diagnostics, audit, retry, and failure behavior where applicable;
- tests for default behavior and project-level overrides.

Exports must be driven by active module definitions and layered configuration. A customer project should be able to decide what data is exported, which tenant owns it, what shape the target system expects, and which delivery policy applies without editing out-of-the-box Nodics code.

## Runtime Flow

A typical export flow should follow this shape:

1. A route, scheduled job, integration process, or internal service requests an export.
2. The request selects a governed export definition, format, tenant context, query, and destination policy.
3. The shared export engine validates the request and delegates to the active export service.
4. Schema/property access policy is applied before data leaves the platform.
5. The standard command renders one of its configured CSV or JSON formats. A format extension must provide a renderer and prove its integration with that command before advertising it.
6. Delivery behavior writes to the governed destination, records diagnostics, and exposes traceable results.

HTTP generation stays disabled until a deployment intentionally enables its
`dataExport` exposure category. The shared engine still requires its configured
formats and runtime collaborators. Read-only workspace availability does not
activate generation or qualify a production delivery provider.

The detailed shared engine contract is documented in
Export Process Framework (canonical documentation: `capability.data-exchange.technical-reference`).

## Configuration

The `export` module owns `dataExport` format and record limits and its Media folder and format defaults. The command obtains schema and field authority from Schema Workbench and the read/export policy, tenant and Enterprise from the authorized request, and artifact storage from Media. Projects override an owner default only when their deployment requires another supported value. A request may choose an admitted schema, filter and output format.

Do not hardcode customer destinations, credentials, file paths, tenant mappings, or target-system contracts in framework source files.

## Extension Contract

Projects add formats, destinations, filters, providers, and delivery policies through later active modules and layered configuration.

When adding a new export capability:

- keep shared orchestration in `nData/nExport/export`;
- keep format-only behavior in the relevant format module;
- create a new format/provider module when behavior does not belong to an existing format;
- implement services under `src/service` using Nodics `module.exports` service style;
- keep credentials and external endpoints in governed configuration;
- add tests for request normalization, access policy, tenant isolation, rendering, delivery, and failure behavior;
- regenerate generated context after changing definitions or contracts.

## What To Avoid

Avoid:

- exporting data before schema/property access policy is applied;
- allowing requests to provide arbitrary external URLs, file paths, or credentials;
- mixing import behavior into export modules;
- placing format-specific rendering in the shared export engine;
- hand-editing generated export artifacts;
- treating the current format modules as completed production writers without implementation and release tests.

## Tests

Run:

```bash
node nodics.foundation/modules/nData/nExport/export/test/dataExportCapabilityBehavior.test.js
npm run test:suite -- --suite=export
npm run quality:docs
```

## Production Completion Gate

A production export requires source-backed definitions, tenant and schema
access policy, deterministic format rendering, governed destination aliases,
streaming/batching limits, run history, checksums where applicable, retry and
idempotency, partial-failure handling, retention/cleanup, sanitized diagnostics,
and live delivery-provider tests. Keep the base service fail closed until those
contracts are active.

## Continue

- Shared engine: [export](export/README.md)
- Data family: [nData](../README.md)
- Public data guide: [How To Work With Data](https://github.com/Nodics/nodics.docs)
- Maturity matrix: [Provider And Capability Maturity Matrix](https://github.com/Nodics/nodics.docs)
