# database

Generated CRUD and schema metadata pass the target tenant to nRouter’s native human Platform full-access check. Record, field and publication policies apply independently. [Platform schema access](llm/contracts/README.md#platform-schema-access)

Single-save failures preserve the original pipeline error. Sensitive requests log only the fixed status through the canonical logger. [Failure diagnostics and merged-layer regression](llm/contracts/README.md#single-save-failure-diagnostics)

Private create-once records use [explicit insert-only generated saves](llm/examples/insert-only-save.md).

After `vService` loads, provider selection still enforces journal qualification, insert-only claims and private credential retirement. Check the merged layer. A missing query still permits primary-key upsert.

Qualified private journals use `internalPersistence: 'DURABLE_JOURNAL'` for insert-only saves, exact conditional updates and bounded first-page reads. Adapter qualification, authorization and validation apply. The contract excludes public, side-effecting, managed/versioned and credential schemas, arbitrary driver options and transactions. Acknowledgements compare schema-normalized values, including dates. Native receipts keep scalar claim predicates independent of generated defaults. Opted-in update and delete require exactly one affected row. [Native command receipts and recovery](llm/contracts/native-command-receipts.md)

Generated nested saves isolate CMS replacement by schema owner. Incomplete primary identities follow ordinary insert and preSave key generation. Replacement requires the complete canonical identity. [Nested saves and import-to-Mongo regression](llm/contracts/README.md#nested-save-replacement-isolation)

Operators migrate installed ordinary records to versioned storage during an outage. Only RUNNING attempts qualify for recovery. The [operator contract](llm/contracts/installed-version-migration.md) and [CLI example](llm/examples/installed-version-migration.md) cover immutable plans, index transitions, source adoption and rollback limits.

Generic authoring follows effective schema publication metadata and the existing
runtime role: publishable sources are Staged-only; publication projections and
receipts are read-only to Workbench/generated HTTP CRUD. Owning publication and
approved import services retain their governed paths. Project customization and
failure cases are documented in
`nodics.foundation/modules/nDatabase/database/llm/contracts/schema-authoring-authority.md`
and the canonical Foundation schema-data-modeling guide.

Reference schemas may additionally restrict generic authoring through strict
`backoffice.mutationPolicy.allowedStages` metadata. This intersects existing
publishable/read-only restrictions; it never relaxes them. For example, Editorial
content-type policy remains Staged-only reference data, so its governed reference
initialization is admissible without pretending it is a public article release.

Database owns Nodics model registration, provider-neutral data access, tenant/module database configuration, schema workbench support, and database adapter boundaries.

## Responsibility

This module converts module schemas and configuration into runtime models, data access behavior, transaction semantics, cache coherence, and schema maintenance APIs.

Fully identical resolved module configurations share their tenant's opened
default master/test wrapper and client. Distinct configurations and tenants stay
isolated; transaction admission still requires actual wrapper identity, never
matching URI strings. See the [transaction contract](llm/contracts/README.md#transaction-contract)
and source-only shared-registration regression before customizing connection lifecycle.

Module-wide index and validator rebuilds return ordered per-model results on success. When a provider rejects, the module or all-module command returns its first failure as an array, retaining individual provider errors and keyed Mongo results. Other model updates may already have started. Inspect the affected models before retrying. [Maintenance behavior](test/schemaIndexServiceContract.test.js)

## Canonical schema APIs

`DefaultSchemaUtilityService` owns discovery and safe effective metadata;
`DefaultSchemaSafeQueryService` owns bounded query translation. Generated
controller/facade/service templates own resource capabilities, search, create,
update, delete-impact, delete and opt-in bulk. All Workbench HTTP routes and
runtime adapters are removed; current clients use the canonical module APIs.

Declare `router: { enabled: true, groups: { schemaOperations: true } }` to expose
these selective operations without broad raw-query/by-ID APIs. Effective access,
authoring and original-revision checks remain mandatory. `schemaApi` owns the
shared configuration; discovery/read/write defaults use `system.schema.view`
and `system.schema.manage`, with exposure category `schemaApi`.

Customize schema `backoffice` metadata first, then existing Utility helpers through
module inheritance when needed. No second schema registry or loader is permitted.
Relationship selectors inherit the same field's configured label and description;
an explicit relationship label or description remains the higher-priority override.
Generated controllers protect the secured request and project writable fields.
Selective update/delete accept one primary identity and its required revision.
Missing/malformed/stale managed tokens keep 428/400/409 semantics. Counts are not
saved records; clients validate persisted responses and never retry another API.

Bulk DELETE is explicit, bounded, keyed and routed through generated removal;
managed-counter multi-record CAS is unsupported and fails before dispatch.
Enterprise setup remains Profile's `/enterprises` command. Copilot and other
clients retain their domain confirmation, authorization and recovery boundaries.

See `llm/contracts/README.md`, `llm/examples/README.md` and the canonical
schema-data-modeling guide for migration, customization, API shapes and validation.
No source migration rewrites stored records or refreshes persisted grants.

## Developer Notes

- `DefaultModelConcurrencyService` owns opt-in technical counters through the
  existing effective `backoffice.concurrency: { field: 'revision', managed: true }`
  contract. Generated single-record writes retain authorization and perform an
  atomic compare-and-set; clients reuse returned records, never increment tokens.
  Store, Sales Channel, and Point of Service are the initial migrated schemas.
  Domain counters and versioned schemas are not automatically migrated.

- Keep MongoDB-specific details behind provider and adapter boundaries.
- Use tenant and module configuration for connection selection.
- Use `database.transactions` for the runtime-wide atomic transaction policy.
  The Framework enables it, requires fail-closed execution, and supplies a
  10-second commit limit. See the [transaction contract](llm/contracts/README.md#transaction-contract).
- Preserve save interceptors, schema versioning, reference checks, and model generation evidence.
- Add future database providers through adapter contracts rather than direct caller changes.

The governed Local reset is a separate maintenance operation. Its existing
provider-issued opaque authority permits bulk removal of configured local
models, including managed-counter schemas, through the generated remove
pipeline. Caller-supplied flags or lookalike authority objects cannot enable
this path. Ordinary generated deletes still require a scalar identity and the
original revision; no client or project may disable these checks for editing.

## Documentation

Deep documentation lives in:

- `nodics.foundation/modules/nDatabase/database/data/docs-v001/records/documentation/databaseDocumentationRelease003ComponentData.js`

## Verification

Tenant administrators can inspect one installed model through
`GET /nodics/system/v0/schema/indexes/module/:owner/schema/:schema`, using the
existing `system.schema.view` permission and schema-maintenance exposure policy.
This returns provider index metadata and record/version-presence counts, never
records, connection credentials or a migration authorization. It does not rebuild
indexes or read another tenant/channel. See the
[inspection contract](llm/contracts/README.md#installed-index-inspection).

Run database, schema, and model-generation tests when behavior changes, then run:

```bash
npm --prefix nodics.docs test
npm run quality:docs
```

Schema descriptors also project selective generated API routes from the prepared
router through `apiOperations`. See the [projection contract](llm/contracts/README.md#prepared-schema-api-projection).
Axis follows published paths/versions once and preserves disabled declarations;
legacy fallback remains only for operations without published routes.


## Canonical discovery migration

Axis uses the module-relative v0 collection/detail routes with no Workbench
fallback. Explicitly advertised capability routes remain authoritative for detail
reads, including disabled declarations. Deploy the backend API before the client.
Move former Workbench `list` / `get` overrides to Schema Utility `listSchemas` /
`getSchema`; metadata helpers remain with that same owner. See the
[discovery contract](llm/contracts/README.md#canonical-schema-discovery) and
[customization example](llm/examples/README.md#canonical-discovery-customization).
No old discovery route is retained for backward compatibility in this unreleased
framework. Governed exports also use this metadata owner. Remaining record/bulk
and domain operations are outside this discovery migration.

Require the selected server generated baseline after model preparation. Preserve
composed custom methods; never synthesize missing services at startup. See
[server build contract](llm/contracts/README.md#required-server-build).

nRouter supplies the shared categories `schemaApi`, `schemaMaintenance`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

## Tenant Physical Isolation

The database owner exposes non-secret namespace intent for existing
`Tenant.properties`; each runtime resolves against its own base. Aliases reject
before connections, and retained cleanup is independent of write admission.
DERIVED access now requires an exact deployment/server pin in existing
`Tenant.properties.database.tenantNamespaceBindings`; missing pins and effective
base/provider/endpoint drift reject before provider dispatch. Pure helpers build
the candidate; Profile owns trusted persistence/readback. Installed integration
and physical cluster qualification remain pending. See [the exact DTO and evidence boundary](llm/contracts/tenant-physical-namespace.md).

## Bulk Failure Diagnostics

See the [bulk failure diagnostics](llm/contracts/README.md#bulk-failure-diagnostics) for exact admission, failure and recovery boundaries.

## Preserve placement during generated updates

`DefaultSchemaUtilityService.buildGeneratedMutationModel` receives a trusted
create/update operation from the controller. Creation may inject authenticated
`tenant` and `enterpriseCode` defaults. Update normalization excludes these
placement fields and does not inject current-actor placement or fixed scope values.
The existing record retains its placement; authenticated request scope still
controls access, provider routing and attribution. This is not a migration API.
Body fields cannot select the normalization operation. Preserve original domain
counters and verify `schemaMutationScopePreservation.test.js` plus generated
mutation parity and Workbench contracts.

## Generated save values

A schema can attach a property validator to a stored field. MongoDB collects these references for the selected tenant when it builds the schema. Single-save and bulk-save validate supplied values, including `false`, zero and an empty string. Each validator finishes before the next one runs. A thrown error or rejected promise stops the save. Optional null or missing values retain their existing treatment.

Virtual fields are computed for reads. Save removes them before storage, including values supplied on nested records. A stored field with the same value is preserved.

## Operation-specific update fields

See the [operation-specific update fields reference](llm/contracts/schema-workbench-business-forms.md#operation-specific-update-fields-reference) for exact admission, failure and recovery boundaries.

Generated delete previews and enforcement resolve `referenceIntegrity` for the
target tenant. The provider reads up to the target cap plus one and probes one
row for each restricted relationship. An incomplete target page or inconsistent
reference count stops the operation before removal.
