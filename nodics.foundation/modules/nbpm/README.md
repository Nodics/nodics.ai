# nbpm

`nbpm` is the framework workflow/process capability. It owns workflow schemas, workflow services, activity interceptors, event handling, carrier/item data builders, and workflow route contracts.

More precisely, `nbpm` owns **generic framework workflow-to-schema lifecycle
integration**: mappings, lifecycle events/pipelines, source data builders, and
local-or-remote initialization. The application workflow family owns its
domain definitions, carriers, items, actions, channels, engine behavior, and
public commands. These layers cooperate; they must not become parallel state or
execution authorities.

**Maturity: Production-ready capability.** Framework lifecycle pipelines and
remove behavior are deterministically tested. Each consuming project must
qualify its mappings, data policies, flow behavior, and remote topology.

Use this module for generic business process behavior that belongs to the platform. Domain-specific processes should be contributed as workflow definitions and project modules layered above the framework.

Workflow changes must preserve source-of-truth definitions, validation, auditability, rollback safety, and test coverage because process behavior can coordinate multiple capabilities.

## Capability

`nbpm` provides:

- workflow schema definitions and generated CRUD/API contracts;
- workflow-to-schema mapping support;
- workflow carrier and item behavior;
- workflow lifecycle pipelines for assigned, released, blocked, paused, resumed, updated, filled, processed, action performed, channel evaluated, and error states;
- workflow event listeners and event dispatch;
- source carrier and source item data builders;
- mapping-controlled carrier release and source-property projection, allowing
  business processes to assemble versioned change sets before execution;
- workflow activity interceptors;
- workflow error handling;
- local and remote workflow initialization through `DefaultWorkflowService`.

The Process Workflow module owns stateful business workflow definitions and commands. This bridge connects their lifecycle to schema records. `nPipeline` owns ordered technical execution.

## Runtime Flow

1. A workflow definition maps a business schema or search index into workflow behavior.
2. Interceptors assign default lifecycle events for workflow-to-schema mappings.
3. A carrier/action event triggers the configured workflow listener.
4. The listener starts the matching workflow lifecycle pipeline.
5. The lifecycle pipeline updates the bound schema records for the event tenant. If the carrier supplies a list of heads or actions, it replaces that list on each item. Omitted lists and item-owned workflow fields are preserved. A partial or failed Database bulk save returns a workflow error with the item failures. The base search preparation reports that search projection is unavailable. A lifecycle event alone cannot update an index.
6. The event layer records or dispatches lifecycle transitions.
7. Project modules can layer additional workflow definitions, actions, channels, and handlers.

Persisted mappings may omit the source builders or carrier code strategy. The Workflow module supplies its effective builders and strategy parameters at publication. The default carrier uses the source item code. Time-grouped carriers use one local instant and preserve the existing month, delimiter, prefix and postfix conventions.

A deployment that uses the legacy schema association bridge supplies a compatible `initiateWorkflow` event consumer and either a local `initializeWorkflows` implementation or the remote `PUT /item/init` API. The shipped Process Workflow module handles its own governed commands. Qualify the bridge receiver before enabling a legacy mapping.

Workflow initialization requires the tenant’s internal credential and the selected OPERATIONAL authority. The service calls the local implementation when this runtime owns that authority and has the workflow module active. For another authority it sends the request through the module service over HTTPS.

Local and remote paths must preserve the same tenant, authentication,
correlation, schema, event, and failure contract. Remote dispatch is a transport
choice, not a second workflow authority. It must never fall back to human login
credentials or arbitrary request-provided endpoints.

## Extension Path

Projects extend workflow behavior by:

- contributing workflow definitions;
- adding schema-to-workflow mappings;
- adding workflow action/channel/carrier services;
- extending lifecycle pipelines;
- adding event listeners;
- adding carrier/item data builders;
- adding tenant-specific validation and access policy;
- testing lifecycle transitions, error handling, pause/resume/block/release behavior, and override paths.

Do not hardcode project-specific approval, fulfillment, enrichment, or publishing rules into the framework workflow module.

## Tests

Run:

```bash
node nodics.foundation/modules/nbpm/test/workflowLifecyclePipelineContract.test.js
node nodics.foundation/modules/nbpm/test/removeWorkflowProcessBehavior.test.js
npm run quality:docs
```

Workflow-generated contracts are also covered through generated schema/API/CRUD tests and topology gates.

Add consuming-flow tests for invalid mapping, unauthorized/cross-tenant access,
duplicate and out-of-order lifecycle events, partial model batches, remote
timeout, retry/replay, restart recovery, version compatibility, redaction, and
compensation boundaries. Generated CRUD coverage alone does not prove business
workflow correctness.

## What To Avoid

Avoid:

- mixing generic pipeline behavior and business workflow lifecycle rules;
- bypassing workflow events and lifecycle pipelines for carrier state changes;
- losing tenant/auth context when workflow initialization crosses modules;
- editing generated workflow artifacts manually;
- adding project workflow rules directly to framework source.

## Continue

- Application workflow module: [workflow](../../../nodics.process/modules/workflow/README.md)
- Runtime engine: [workflow services](../../../nodics.process/modules/workflow/src/service)
- Application data contracts: [workflow schemas](../../../nodics.process/modules/workflow/src/schemas)
- Pipeline framework: [nPipeline](../nPipeline/README.md)

This capability contributes an inert model-service inventory for [governed Local reset](../nSystem/llm/contracts/local-reset.md).
Deployment selection, environment and tenant checks, confirmation and required services remain mandatory.

## Workflow owner routing

The schema bridge retains its exact PUT /item/init API, request body, tenant
internal token and optional targetNodeId behavior. This is not Process's human
approval endpoint. nbpm owns workflowModuleName: workflow and
workflowTargetAuthority: { publication: "OPERATIONAL" } defaults. Optional exact
server/environment pins select an owner through nService/DMS. Missing publication,
retired physical-role selectors, foreign module names and absent credentials fail
closed without dispatch. No PROCESS role-code fallback remains.

Local initialization requires nService's local Workflow ownership and matching
publication/server/environment authority; mere module presence is insufficient.
Otherwise use the existing module invocation path with the unchanged token and
exact API. Cohosting or renaming a server does not authorize imports, alter signed
identity or migrate workflow/schema association records. Source-only bridge and
routing tests are offline; they do not qualify runtime workflow installation.

The [Workflow and BPM guide](data/docs-v001/records/documentation/bpmDocumentationRelease007ComponentData.js) describes selection of approved actions and the Staged CMS callback. The optional BPM pack and the full library select the same reviewed `documentation@0.0.0` section and shared Foundation release. Earlier reviewed compositions are preserved in the owner’s historical fixtures. See the [module manifest](data/manifest.json).

When a Workflow association names a module, its schema must belong to that
active module and define a code field. An omitted owner resolves only when
one active module owns the schema. Source-builder defaults and carrier release
settings follow the association or event tenant.
