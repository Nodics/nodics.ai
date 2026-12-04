# Process Migration Audit

## Current source inventory

- Current modular framework contains `nodics.foundation/modules/nbpm`.
- Historical archive review found a broader workflow family for schema,
  workflow-core, workflow-api, and process behavior. Those archived paths are
  evidence only; they are not current source, runtime, or navigation authority.

## Interpretation

`nbpm` is already active as a Core framework workflow/process capability. It
handles generic workflow-to-schema lifecycle integration, source data builders,
activity interceptors, workflow events, and local/remote initialization.

This is not the same responsibility as `nodics.process`. The Process group owns
business process definition governance, draft validation, visual designer
projection, publication/versioning, process instances, tasks, audit, and future
runtime execution. `nbpm` currently provides a Core bootstrap bridge that lets
schemas participate in workflow lifecycle behavior.

The current evidence shows `nbpm` must remain in Core until compatibility is
proved:

- `nodics.foundation/nodics.js` calls
  `SERVICE.DefaultWorkflow2SchemaService.buildWorkflow2SchemaAssociations()`
  during initialization when init data is required.
- `nbpm/src/schemas/schemas.js` contributes the `system.workflow2Schema`
  schema. Generated Core artifacts exist for that schema under `nService`,
  `nFacade`, and `nController`.
- `nbpm/src/interceptors`, `nbpm/src/pipelines`, and `nbpm/src/event` define
  lifecycle hooks that attach workflow behavior to schema operations.
- The [CMS publication workflow](../../../nodics.wcms/modules/cms/src/service/publication/defaultCmsPublicationWorkflowService.js)
  starts the publication approval process. Its [Staged callback](../../../nodics.wcms/modules/cms/src/service/publication/defaultCmsPublicationWorkflowCallbackService.js)
  consumes the Process decision and validates the publication revision, process
  identity and original journal on replay. The generic carrier lifecycle belongs to nbpm.
- `CONFIG.workflowModuleName` defaults to `workflow`, and `DefaultWorkflowService`
  can initialize workflows locally or through governed internal module calls.

The archived workflow family is a richer process/workflow runtime source that
should be migrated into `nodics.process` only through focused slices:

1. schema and status vocabulary;
2. definition validation service;
3. read-only API contracts;
4. draft definition CRUD;
5. publish/suspend/archive lifecycle;
6. instance runtime and task lifecycle;
7. Axis visual designer integration;
8. import/sample process packs;
9. compatibility and migration tests.

## No blind move rule

Do not physically move `nbpm` out of Core or copy legacy workflow modules into
`nodics.process` as a bulk operation. That would risk breaking the current
runtime graph, service override order, generated schema contracts, and fresh
bootstrap acceptance. Each migration slice must prove:

- module load order;
- schema/API compatibility;
- service override/customization path;
- data import behavior;
- BackOffice metadata validation;
- Axis route guarding;
- fresh database bootstrap;
- repeat bootstrap;
- rollback safety.

## Migration classification

| Area | Current owner | Current role | Future decision |
| --- | --- | --- | --- |
| `system.workflow2Schema` schema | `nodics.foundation/modules/nbpm` | Core bootstrap mapping from schema lifecycle to workflow behavior | Keep in Core until a compatibility adapter proves generated services and init flow can survive a move. |
| `DefaultWorkflow2SchemaService.buildWorkflow2SchemaAssociations` | `nodics.foundation/modules/nbpm` plus generated Core service merge | Builds runtime associations after init data import | Must stay callable during Core startup. Add a guard before any migration. |
| Workflow activity interceptors | `nodics.foundation/modules/nbpm` | Attach workflow events to schema save/update/remove behavior | Candidate for a Core bridge or a Process adapter only after schema lifecycle ownership is explicit. |
| Workflow lifecycle pipelines | `nodics.foundation/modules/nbpm` | Mutate workflow carrier/item state for assigned, released, blocked, paused, resumed, updated, filled, processed, action-performed, channel-evaluated, and error events | Candidate future `workflow` service, but only after dependent modules and generated artifacts are mapped. |
| Source carrier/item builders | `nodics.foundation/modules/nbpm` | Build carrier/item payloads from source schema records | Candidate future `workflow` service, with a compatibility wrapper left in Core if schema integration remains Core-owned. |
| Workflow events/listeners | `nodics.foundation/modules/nbpm` | Dispatch lifecycle transitions through nEvent/nPipeline | Candidate future `workflow` service, but must preserve event names, tenant/auth context, and pipeline contracts. |
| Workflow-to-schema HTTP routes | `nodics.foundation/modules/nbpm` under `system` route family | Administrative mapping surface for workflow/schema association | Candidate future `workflow` API only if route compatibility or deprecation path is provided. |
| `workflowCarrier` consumer contracts | nbpm carrier listeners and workflow artifacts | Dispatch the original generic carrier lifecycle. CMS handles its Process publication decision separately. | Catalogue the actual consumers before any schema/model rename. |
| `nbpm` package identity `bpm` | Core runtime module | Low-index core capability loaded before standard functional module groups | Keep stable until replacement load order is proven in fresh and repeat bootstrap. |

## Required guard tests before migration

Before moving or deleting any `nbpm` artifact, tests must prove:

1. Core still exposes `DefaultWorkflow2SchemaService.buildWorkflow2SchemaAssociations`.
2. `system.workflow2Schema` remains discoverable as an effective schema.
3. Generated `DefaultWorkflow2SchemaService`, facade, and controller contracts
   are still present or have an explicit compatibility replacement.
4. The nbpm carrier handlers still process their original lifecycle. The CMS Staged callback accepts only the matching Process decision and preserves committed-journal replay.
5. Process server can load `workflow` and
   `nodics.process` without requiring `nbpm` to move.

## Current recommendation

Keep `nbpm` in Core. Treat it as the compatibility bridge between Core schema
lifecycle and workflow behavior. Build `nodics.process` as the modern business
process module group beside it, then introduce explicit adapters only after the
runtime dependency graph is stable and tested.
