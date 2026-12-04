# database Agent Contract

Generated single-save failures must use the canonical logger, not direct console
output. Resolve sensitivity through nConfig's private request owner; pass only a
fixed status diagnostic for sensitive requests while preserving original errors
through `process.error` and ordinary canonical logging. Caller flags are not
privacy proof. Run `test/privateModelSaveDiagnosticsContract.test.js` against base
and merged vService selecting the base initializer. See
[failure diagnostics](llm/contracts/README.md#single-save-failure-diagnostics).

Private `internalPersistence: 'DURABLE_JOURNAL'` requests require qualified
provider capability, insert-only saves or exact conditional updates, and strict
acknowledgements. Preserve normal generated access/validation; reject transactions,
managed/versioned models and broad updates in this protocol. Do not forward this
selector or driver options from HTTP input. See `llm/examples/insert-only-save.md`.

Private create-once owners must use explicit generated `options.insertOnly: true`;
omitting a query still permits primary-key upsert. Follow
[insert-only saves](llm/examples/insert-only-save.md). Preserve access/validators,
exact query constraints, unique-index prerequisites and the atomic adapter create
primitive. Do not broaden update/remove behavior or managed/versioned semantics.

Opt-in generated command receipts may wrap existing single-record create, update,
and delete only after canonical controller mapping. Preserve the native operation,
current descriptor/write/authoring checks, exact one-row update/delete evidence,
private owner journal, and inspection without replay. Do not turn receipt support
into generic idempotency, a second dispatcher, or broad-query mutation authority.

Shared save/update persistence admission belongs in `persistModel` and
`persistUpdates`. Runtime variants choose provider methods through
`resolveSaveMethod`/`resolveUpdateMethod`; they must not bypass insert-only,
durable-journal or private credential-retirement admission. Read selectors must
call the shared `assertReadSafety` before selecting a provider. Qualify actual
base-plus-vService startup composition as well as the base tests.

For installed ordinary-to-versioned changes, read the
[operator contract](llm/contracts/installed-version-migration.md) and
[CLI example](llm/examples/installed-version-migration.md). Keep source flags
ordinary during maintenance; qualify variants and every affected installation
before reopening. Preserve immutable plans, strict nImport evidence and nTooling
outage checks. Never describe terminal COMPLETED rollback or automatic restart
as supported by the current command.

This file gives AI coding agents mandatory guidance for this Nodics module or package boundary.

## Inheritance

- Follow the repository AGENTS contract: `../../../../AGENTS.md`. The nodics.foundation guidance is in `../../../AGENTS.md`.
- Follow global AI/development guidance: `../../nSetup/llm/ai-enablement-index.md`.
- If a deeper child module has its own `AGENTS.md`, follow that file for changes inside the child module.

## Module Work Rules

- Keep generated get response handling in the base pipeline. Versioned variants
  customize `resolveReadMethod`, not authorization or a copied executor. Validate
  explicit read capability before cache lookup; missing variants fail closed.

- Installed-index inspection stays in the existing schema maintenance owner.
  Require authenticated human tenant-admin authority and `system.schema.view`;
  inspect one explicit module/schema in that tenant's master channel only.
  Never reuse maintenance's all-tenant fan-out for reads or treat evidence as
  permission to migrate. See `llm/contracts/README.md#installed-index-inspection`.
  Resolve administrative access through nAuth's existing identity-governance
  service and layered policy, never an implementation-owned group literal.

- Share generic HTTP/Workbench mutation-field normalization through the existing
  schema utility owner. Filter unknown/protected/read-only top-level fields,
  retain original managed counters, apply fixed values and create-only trusted scope defaults, and
  leave nested validation, access, ownership and persistence with their owners.
  Explicit schema operation restrictions apply to generated HTTP mutations.
  Idempotency-key forwarding is not a durable replay guarantee.

- `DefaultSchemaUtilityService` owns shared effective schema metadata. Keep
  generated capabilities/safe-search/delete-impact independent of Workbench.
  Workbench delegates remaining record-operation metadata to the effective utility
  service; collection/detail routes and entry points have been retired. Extend metadata helpers there so all consumers receive the same
  access-filtered fields, forms, relationships and authoring capabilities.
  Preserve the existing schema composition and configuration inputs; never
  introduce a screen-specific metadata registry or duplicate builder.

- Derive business form sections, copy and managed-create fields from the
  effective schema's existing `backoffice.form`. Append project-added fields,
  omit deleted fields and prohibit hiding required input without a declared
  owning CREATE aggregate. Preserve generic-create enforcement and the contract
  in `llm/contracts/schema-workbench-business-forms.md`.

- Resolve generic publication authoring from effective `backoffice` lifecycle
  metadata and the existing runtime role through `DefaultSchemaAuthoringPolicyService`.
  Publishable sources require Staged; owner-managed projections are read-only to
  generic APIs. Preserve owning publication/import service paths and the contract
  in `llm/contracts/schema-authoring-authority.md`. Never infer from counters.

- Generated CRUD owns technical counters only when effective
  `backoffice.concurrency.managed` is true. Preserve original tokens, scoped
  atomic provider writes, no-op behavior, and stable 409/428 errors. Never infer
  managed ownership from a field name or take over `versionId`/domain counters.

- Treat this directory as a layered Nodics module boundary when it contains `package.json`.
- Keep capabilities stable and make implementations replaceable through the module hierarchy.
- Do not hardcode project, environment, server, node, tenant, or customer behavior into reusable framework code.
- Put configurable behavior in layered configuration, schemas, routers, services, pipelines, data, and runtime governance.
- Update the concise `README.md`, canonical documentation content, `llm/contracts`, `llm/examples`, generated context, and tests whenever behavior or extension contracts change.
- Use `llm/contracts` for exact module-local AI/developer rules, `llm/examples` for approved patterns, and `llm/generated` for source-derived facts. Do not add a module-local llm README file; this `AGENTS.md` is the AI navigation and behavior entrypoint for the module.
- Generated files must be recreated from source definitions; do not hand-maintain generated artifacts as source of truth.
- Use `DefaultDatabaseTransactionService` for multi-record atomic work. Business
  modules receive only an opaque transaction context and must pass it through
  generated service requests; they must not import a database driver.
- Transaction contexts are module-, tenant-, database-, and callback-scoped.
  Reject missing capabilities, cross-database reuse, expired contexts, and
  adapters that cannot truthfully guarantee atomic commit and abort.
- Connection registration reuses an opened default wrapper/client only within
  the same tenant and with identical full resolved configuration and test-channel
  selection. Preserve pre-provider namespace admission, actual wrapper identity,
  isolated overrides and deduplicated shutdown. Never make transaction admission
  compare endpoint strings instead of wrapper identity. Run the shared-registration
  contract with generated-model and transaction qualification.
- Only schemas that explicitly declare `transaction.enabled: true` and
  `transaction.sideEffects: 'none'` may receive a transaction context. Their
  cache and event side effects must be disabled so no generated pipeline effect
  can escape before commit.
- Do not describe ordered writes, compensation, or record-level CAS as a
  multi-record transaction.
- Declare target-delete protection on the authoritative source `refSchema`
  relationship with `onTargetDelete: 'RESTRICT'`; never create a separate
  reference registry for Workbench or another client.
- Preserve fail-closed reference validation, tenant boundaries, bounded
  inspection, stable conflict semantics, and the shared generated remove
  pipeline when overriding reference-integrity behavior.
- Do not infer or implement cascading deletion from relationship metadata.
  Cascade behavior requires a module-owned business operation and explicit
  transaction or compensation rules.
- Keep every eligible model discoverable with generated Search, Read, Create,
  Update, and Delete operations by default, filtered through effective schema
  access. Treat `backoffice.enabled: false` as an explicit exclusion and use
  an explicit operations list to narrow sensitive models.
- Put reusable schema access and ownership defaults in layered
  `schemaPolicies` and reference stable capability names from schemas. Preserve
  final `accessGroups` and `ownership` as the sole runtime enforcement
  contract; named policies are composition inputs only.
- Use keyed booleans for extensible ownership group/type collections. Later
  layers add entries with `true` and remove inherited entries with `false`.
- Schema Workbench bulk actions must be schema-explicit, bounded, separately
  permissioned, idempotency-keyed, and delegated to generated CRUD or an
  owning domain service. Do not create a second mutation path.
- Derive relationship, delete-impact, concurrency, and aggregate metadata from
  effective schemas. Aggregate metadata resolves the declared owning controller operation to its
  prepared API; no generic aggregate dispatcher exists; same-database atomic work uses `DefaultDatabaseTransactionService`
  and cross-module consistency uses an owning Workflow or saga.

- Derive inert `apiOperations` from prepared matching generated-controller routes;
  do not create a second registration/configuration authority. Preserve module
  aliases, static relative paths, API versions and disabled declarations. Reject
  ambiguous operations. A projected route is neither a grant nor live validation.

- Canonical `/schemas` discovery uses the existing Schema Utility owner through
  controller/facade adapters. Keep `listSchemas` and `getSchema` authoritative for
  generated capabilities and canonical transports; never copy traversal or
  descriptor logic into the adapters. Pass the original secured request unchanged.
- Canonical collection/detail routes use `schemaApi.discoveryPermission`
  and the existing exposure gate. Retired discovery routes must not be restored. Keep
  permission/namespace migration explicit. Axis must not retry old discovery on
  missing routes, access rejection or invalid metadata. New backends precede clients.

- All Workbench runtime adapters/routes are removed. Use the canonical schema
  template group and existing domain APIs; no old-route fallback or second
  configuration namespace is permitted. The shared namespace/exposure is
  `schemaApi`, with `system.schema.view/manage` defaults.
- Selective update/delete must validate one primary identity and its original
  revision, preserving trusted request scope. Managed-counter bulk is unsupported
  and must fail before dispatch; keep ordinary schema-opted-in bulk bounded.

Require the selected server generated baseline after model preparation. Preserve
composed custom methods; never synthesize missing services at startup. See
[server build contract](llm/contracts/README.md#required-server-build).

nRouter supplies the shared categories `schemaApi`, `schemaMaintenance`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

- Handle reads and readiness must share canonical admission: default fallback
  requires identical full effective tenant configuration and matching acquisition
  evidence. Reject malformed overrides and stale handles, including the default
  tenant; retain cleanup access without reconnecting or rewriting tenant pins.
  Use `addTenantDatabase` for registration, never raw `dbs` mutation. See
  [acquired handle admission](llm/contracts/tenant-physical-namespace.md#acquired-handle-admission).

Opted-in group database destinations derive active direct members from canonical
package parent and dependency metadata. Preserve exact module precedence and use
the same membership for acquisitions, tenant pins and offline maintenance.

- Registration replacement refusal must not leak a newly opened client. The
  connection owner closes rejected unretained acquisitions, awaits completion,
  preserves shared clients, and retries failed closes at shutdown. Default
  fallback must honor the selected `getDatabaseConfiguration` override.

Public safe-query translation must retain exact call-scoped provenance through DefaultSchemaReadAccessPolicyService; never forward Express/body or invent a caller-controlled public/internal flag. Prepare domain query scope before the provider/cache guard, which precedes preGet. Preserve private owner reads and original actor binding. Run generatedHttpReadProvenance and affected domain scope tests.

Generated update normalization must receive the trusted update operation and preserve stored tenant/enterprise placement; only creation injects those defaults. Body input cannot choose the operation.

Operation-specific field metadata follows [update fields](llm/contracts/schema-workbench-business-forms.md#operation-specific-update-fields). Keep source-selected policy resolution in the shared utility, preserve creation inputs/original counters and enforce update normalization independently of the client. Never accept a policy path from HTTP input or duplicate a domain field list in Kickoff.


Synchronous namespace admission reuses resolved destinations only within its current
call, including nested peer and durable-pin checks. No approval survives a return,
exception, await or later request. Preserve selected provider/service overrides,
fresh configuration and pin refusal; never replace this with a process cache.
The tenant physical namespace regression covers fresh-call drift and failure recovery.
