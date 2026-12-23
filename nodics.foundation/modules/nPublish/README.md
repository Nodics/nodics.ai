# nPublish

The [exact-plan setup observer](llm/contracts/setup-observation.md) requires a qualified Native request and the reviewed receiver when enablement is inherited. An explicit false disables it. The observer
separates shared/foreign read proof from human submission, approval and activation.
Recognized permission is not a grant; native adoption requires explicit review.
The baseline observer preserves pending approval, release identity and bounded
workflow diagnostics for BackOffice while independently proving every READY claim.
Raw owner context remains private; observation grants no lifecycle action authority.
The [native review recipe](llm/examples/setup-observation-native-review.md) records
how receivers derive admission from the active BackOffice coordinator and
its reviewed profile selection.

[Coordinated setup](llm/contracts/publication-setup.md) submits bounded module-owned
intents through existing domain capture and Process approvals, without approving for the operator.

[Store delivery policy](llm/contracts/publication-authority-contract.md#store-delivery-policy)
records which Stores may read published data. First approval confirms the exact
reviewed draft, and later revisions retain permanent revocation entries.

Version providers can opt into qualified target receipts while existing providers
remain compatible. Activation retains operation identity before target work;
reconciliation can inspect uncertain deployments without a target version. See
[qualified receipts and recovery](llm/contracts/publication-authority-contract.md#qualified-target-receipts-and-recovery).
Target atomicity, pointer concurrency and retained content remain provider-owned.
Operations reconciliation preserves an explicit publication scope across audit,
target and CMS outbox work; invalid supplied scopes reject before effects.
Read-only diagnostics include redacted pending references independently of the
stuck-age threshold. The [Process bridge](llm/contracts/process-approval-bridge.md)
uses native exact-instance replay without implicitly enabling optional receipts.
Approval follows actual access rights, including when the requester is also the
reviewer. Requester binding preserves audit provenance; it does not prohibit
same-user approval. Process still validates human identity, scope and permission.

nPublish owns the generic Staged-to-Online lifecycle, approval, activation, audit
and rollback. Domain adapters implement validation and target delivery. Versioned
persistence belongs to `vDatabase`, `vMongodb` and `vService`.
[Publication authority](llm/contracts/publication-authority-contract.md)

## Capability Status

- authoritative generic `publicationRequest` contract with an atomically stored
  transition journal and a query-oriented `publicationAudit` projection;
- governed Staged, validation, approval, activation, Online, failure, and rollback states;
- layered transition, dependency-bound, event, domain-adapter, version-provider,
  and workflow-provider configuration;
- executable lifecycle orchestration for create, validate, approval, activation,
  failure, and rollback flows;
- optimistic revision enforcement, idempotent terminal replays, sanitized audit
  evidence, bounded dependencies, and fail-fast provider resolution;
- a generated-service-backed repository extension point that atomically applies
  state, optimistic revision, and immutable transition evidence in one CAS write;
- bounded, tenant-scoped, idempotent reconciliation of missing audit projections
  from authoritative publication journals;
- layered configuration files;
- router, schema, pipeline, utility, enum, and status extension slots;
- publication lifecycle, approval and reconciliation tests under `test/`;
- generated LLM context.

Publication creation uses the generated service’s insert-only operation and reads
the exact stored source before returning it. A duplicate code can resume the
same publication. A different source or target requires a new code. For each
transition the expected revision, state and immutable journal are written
together. Reconciliation reads every audit page for a selected publication. A
stored projection that conflicts with the journal requires investigation.

CMS and Commerce supply domain adapters and target deployment implementations.
Versioned storage remains owned by provider variants;
workflow remains owned by `nodics.process`; business validation and dependency
rules remain in owning domain adapters. No business module may introduce a
parallel publication state machine.

The default deployment contract uses two independent runtime authorities:

- Staged activates publish/version variants and stores editable immutable versions;
- Online does not activate version variants and stores the deployed target form;
- an approved workflow invokes the domain adapter, which deploys through an
  authenticated target transport rather than writing the Online database;
- each publishable domain, including CMS or a product catalog, contributes its
  own dependency resolver, validation, manifest/export shape, and target adapter.

The persisted publication journal records the approved version, tenant and
transition history. Domain owners trigger their required export, Search and cache
updates after publication.

## Extension Path

The approval bridge inherits neutral transport and Workflow publication-selector defaults
from nPublish. With the default null connection name, the bridge resolves the unique declared Workflow receiver for the selected Operational authority. An explicit connection takes precedence. Missing or ambiguous authority refuses dispatch. See the
[configuration contract](llm/contracts/process-approval-bridge.md#configuration-contract).

A publication domain can select its immutable version service through
`publish.providers.versionProviders[domain]`. A missing domain entry inherits
`publish.providers.versionProvider`. An explicit null declines version ownership
for the receiver. Both a null entry and an unregistered service produce
`ERR_PUB_00001` before the version operation.

`publish.providers.workflowProviders[domain]` selects an owning approval provider.
Domains without an override retain `workflowProvider` as the legacy fallback.
An explicit unresolved, null or invalid override fails before approval state is
changed; it never silently uses another domain's workflow. Provider selection
does not grant approval authority or bypass the Process decision contract.

The [Process approval bridge](llm/contracts/process-approval-bridge.md) reuses
Process start/claim APIs and nPublish lifecycle operations. It remains unselected
until the documented Process idempotency, claim evidence, domain graph and
runtime integration prerequisites are qualified. Its isolated tests are not
evidence of a live approval path. See the
[publication authority contract](llm/contracts/publication-authority-contract.md)
for the ownership and reuse boundary.

Project modules can extend the domain adapters, version providers and approval
providers. Verify Staged validation, approved Online delivery, rollback and
diagnostics for each tenant. [Provider contracts](llm/contracts/publication-authority-contract.md)

## Tests

Run:

```bash
npm run structure:audit -- --fail
npm run quality:docs
```

Run the owner orchestration checks.

```bash
node nodics.foundation/modules/nPublish/test/publicationLifecycleService.test.js
node --test nodics.foundation/modules/nPublish/test/publicationWorkflowProvider.test.js
node --test nodics.foundation/modules/nPublish/test/publicationApprovalBridge.test.js
node nodics.foundation/modules/nPublish/test/publicationAtomicAuditContract.test.js
node nodics.foundation/modules/nPublish/test/publicationAuditReconciliationService.test.js
node --test nodics.foundation/modules/nPublish/test/publicationOperationsRouteContract.test.js
```

The operations route contract checks diagnostics, correlation, reconciliation, recovery and their access permissions.

## What To Avoid

Avoid:

- treating the generic lifecycle as a domain dependency resolver or target adapter;
- duplicating versioned database behavior already owned by `vDatabase` or provider variants;
- putting one project's content/product approval rules into the framework module;
- making publish activation non-auditable or non-revertible;
- changing generated artifacts manually.

This capability declares an inert model-service inventory for [governed Local reset](../nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Route-category defaults belong to this capability; deployments supply only intentional overrides.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

`publicationRequest` and `publicationAudit` support secured read and search. Mutations use the owning lifecycle service. [Publishing contracts](llm/contracts/README.md)

Approval bridge policies require ownerModule and sourcePublication: STAGED. The
DMS registration agent must prove that owner is active locally and carries module
authority; physical host role codes are irrelevant. Workflow calls select
targetAuthority: { publication: "OPERATIONAL" }, optionally with exact server and
environment pins. Retired role selectors fail closed. See the
[Process approval contract](llm/contracts/process-approval-bridge.md); original
human bearer, signed callback scope, version pins and one-use claims are retained.


Original rollback/withdrawal recovery is optional and provider-qualified through
`targetCommandReceiptContract: 'v1'`. Existing immutable transition evidence keeps
the original command identity across FAILED revisions; recovery resumes that
operation instead of activating content. Stale or missing expected revisions and
unverified original evidence are held. See the [authority contract](llm/contracts/publication-authority-contract.md#original-rollback-and-withdrawal-recovery).


Publication inspection projects nonpersistent `operatorOperations` and
`operatorGuidance` for existing retry, rollback and retained in-flight withdrawal.
Eligibility is independent of API permission and approval. The request workspace
contribution declares those existing human routes; BackOffice filters their
permissions. Axis requires a fresh read and explicit confirmation with the
inspected publication revision. Unknown completion remains held for inspection,
without automatic replay. Qualified rollback inspection reads the current target
and does not offer a historical request that would replace another deployment.

Inspection checks the current target and its original qualified receipts. Uncertain provider evidence keeps recovery on hold. [Owner contracts](llm/contracts/README.md)


A failed legacy rollback requires positive provider proof for the same activation and predecessor. CMS admits its transaction-scoped rejection only after verifying the journal and current pointer. [Qualified receipts and recovery](llm/contracts/publication-authority-contract.md#qualified-target-receipts-and-recovery)

Standard workflow copy belongs to this module in `src/service/localization/workflowMessages.json`. Its contribution exposes stable public-safe UI labels only, never records, permissions or internal errors. English definitions and Arabic reference values use the Localization contribution, draft, review, approval and release APIs; loading the module does not approve or publish translations. Later project layers may supply intentional scoped translations through the same owner workflow. Preserve exact message parameters, authorization and uncertainty guidance.

Reference plan files may be selected from their owning module's test/evidence
scope through the existing checksummed plan reference. File placement grants no
observation authority; bounded reads and independent admission remain unchanged.
See [reviewed plans](llm/contracts/setup-observation.md#reviewed-plan).

New publication requests take their initial Staged state from the publication request model. Validation uses the tenant’s configured dependency cap, including zero. Reconciliation uses that tenant’s search bound and alert thresholds. Target acknowledgements and recovery evidence remain with the publishing domain.

When resending an approval request, read the current pending revision first. Only that revision can reach the original workflow provider. A stale request requires a fresh inspection.

- [Ordered setup roots](llm/contracts/README.md#ordered-setup-roots). Resolve dependsOn from earlier roots in the same plan.

## Publishing access in Axis

An authorized administrator can inspect an eligible Enterprise on the selected
receiver without installing a Sample. The owner checks changes separately.
See [Enterprise delegation inspection](llm/contracts/README.md#enterprise-delegation-inspection).
