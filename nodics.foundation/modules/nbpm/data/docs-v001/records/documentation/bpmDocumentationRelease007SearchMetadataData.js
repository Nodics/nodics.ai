/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module bpm/data/documentation/bpmDocumentationRelease007SearchMetadataData
 * @description Defines nbpm documentation search metadata for the selected CMS release.
 * @layer data
 * @owner bpm
 * @override Author a reviewed successor through the owning documentation content pack.
 */
module.exports = {
  "record0": {
    "code": "nodicsDocsSearchnodenodicsdocsnodepageprocessworkflowbpmsourcemap",
    "product": "nodicsDocumentationProduct",
    "targetType": "NODE",
    "targetCode": "nodicsDocsNodePageprocessWorkflowBpmSourceMap",
    "title": "Workflow and BPM Source Map",
    "summary": "How workflow definitions, transitions, human tasks, action adapters, callbacks, history, incidents, and operator visibility fit together.",
    "searchText": "Workflow and BPM Source Map How workflow definitions, transitions, human tasks, action adapters, callbacks, history, incidents, and operator visibility fit together. # Workflow and BPM Source Map\n\nFramework nbpm integrates source-schema lifecycle events/mappings and dispatches workflow initialization. nodics.process/modules/workflow owns application Process definitions, immutable versions, instances, tasks, action attempts, incidents and history. Domain owners perform their own business decisions and mutations. These cooperating layers are not interchangeable workflow stores. For beginners, start with the two-owner source map and follow one CMS approval from its Process task through the declared action adapter to the CMS owner. Compare task completion, callback acknowledgement and domain publication as separate evidence. Use the linked Process sections for definition and task authoring; a supplied approval flag or callback string cannot replace completed-task authority.\n\n## Source map\n\nA developer selects the existing Process definition and action adapter rather than writing a competing approval engine. Follow the exact source map from schema dispatch to task decision and owning-domain callback, preserving instance/task/action correlation and the stored decision authority. Test denial, callback failure and uncertain acknowledgement without directly mutating the approved domain state.\n\n| Repository-relative source / canonical section | Authority |\n| --- | --- |\n| nodics.foundation/modules/nbpm/src/service/workflow/defaultWorkflowService.js | The legacy extension's compatible local initializer or its authenticated PUT /item/init receiver. |\n| nodics.process/modules/workflow/src/service/definition/defaultProcessDefinitionLifecycleService.js | Draft validation and immutable definition versions. |\n| nodics.process/modules/workflow/src/service/operation/defaultProcessRuntimeLifecycleService.js | Operational admission, pinned instance versions, tasks, attempts/incidents, retries and detail/audit. |\n| nodics.process/modules/workflow/src/service/operation/defaultProcessActionAdapterRegistryService.js | Explicitly allowed declarative actions; no arbitrary executable graph content. |\n| nodics.process/modules/workflow/src/service/operation/defaultProcessPublicationDecisionCallbackService.js | Bounded authenticated decision delivery to configured domain authority. |\n| nodics.wcms/modules/cms/src/service/publication/defaultCmsPublicationWorkflowService.js | CMS-owned scoped request into Process approval; not nbpm's generic item initialization. |\n| nodics.foundation/modules/nPublish/src/service/defaultPublicationLifecycleService.js | Owner-provider publication lifecycle; Process decisions are not direct content activation. |\n\nUse process.runtime-lifecycle anchors processRuntimeLifecycle-2-definition-lifecycle, -3-starting-an-instance, -4-task-lifecycle, -5-instance-detail-and-audit and -6-scheduled-triggers for the operational contracts. Use process.action-adapters anchors processActionAdapters-1-safe-default, -2-what-is-not-allowed and -5-adapter-operating-contract for adapter rules. These referenced sections retain their Process owner; this article maps them rather than duplicating the engine.\n\n## Workflow model\n\n```mermaid\nflowchart TD\n  Mapping[\"nbpm schema lifecycle mapping\"] --> Dispatch[\"Local workflow initialization or authenticated module dispatch\"]\n  Definition[\"Process draft validation\"] --> Version[\"Immutable published graph version\"]\n  Version --> Instance[\"Process instance pinned to version\"]\n  Instance --> Task[\"Authorized human task\"]\n  Task --> Adapter[\"Allowlisted action / completed decision evidence\"]\n  Adapter --> Domain[\"Domain-owned decision API\"]\n  Instance --> Evidence[\"Process tasks, attempts, incidents and audit\"]\n```\n\nThe schema save and removal hooks emit the initiateWorkflow event. A deployment using this legacy integration supplies a compatible event consumer. Local initialization requires the active workflow owner to implement initializeWorkflows under the selected OPERATIONAL authority. A remote deployment supplies the corresponding PUT /item/init receiver. Before enabling a mapping, qualify the installed receiver with the same tenant and source schema. The bridge uses that tenant’s internal credential and preserves an explicitly selected server, environment or node. A database write receipt confirms the source mutation. The workflow receiver supplies separate evidence for workflow initialization. The standard Process Workflow module exposes its own governed commands. For CMS approval, requestApproval independently validates the Staged source role and signed scope before calling POST /instances/publication-approval with the publication revision and its correlation.\n\n## Contract\n\nProcess definitions are validated graphs with node codes/types and transitions. Publishing creates an immutable processDefinitionVersion; instances use a selected published version rather than a mutable draft. Task permissions/actor policy and state changes remain backend-owned. Graph metadata cannot contain JavaScript, filesystem paths, executable URLs, arbitrary handlers or credentials.\n\n```json\n{ \"moduleName\": \"cms\", \"operation\": \"applyPublicationDecision\" }\n```\n\nThe graph stores the declarative module and operation reference in node.action. Process resolves the exact declared key through the action registry. On an adopted deployment a current owner approval supplies the authorized key and exact remote authority for that tenant and deployment. The compatibility selection applies before adoption. The CMS decision action also requires a completed human task. A saved graph, a registered service and a request that says approved cannot grant that decision. Revocation prevents fresh use of the withdrawn selection.\n\nThe callback verifies the publication code, boolean decision, retained task and Process instance and definition coordinates. Its target must identify the Staged CMS owner. The connection comes from the deployment graph for that owner or from a valid intentional deployment override. Missing or ambiguous authority refuses dispatch. The owner sends POST /publication/process/decision through DefaultModuleService with the tenant’s internal identity and original operation identity. CMS validates its expected revision and applies the decision in its own lifecycle. Do not submit a browser-selected connection or write a decision field to recover a failed callback.\n\n## Customization and extension guidance\n\nAdd mappings in nbpm only for generic schema lifecycle integration; add business graphs and permitted adapters with their Process/domain owners. An adapter needs a bounded versioned input/result, trusted tenant/actor checks and owner idempotency, not arbitrary executable content. Keep connection coordinates and internal authentication with DefaultModuleService. Operator/task UI is a projection of owner APIs; a source map does not establish browser availability or a second task/audit registry.\n\n## Implementation handoff\n\nRetain definitionCode/version, instanceCode/node, task/actor decision, action adapter, attempt/incident and business correlation. On action/callback failure, inspect Process instance detail and incident evidence and the domain owner's current revision/outcome before a governed retry. Retries must preserve the original completed-task decision and pinned graph, not accept a new decision from the retry caller. Unknown adapters, missing completed-task evidence, missing target/token or stale domain revision reject; do not write approval fields directly to clear an incident. Compensation is owner-defined, not universal reversal of a completed business effect.\n\n## Evidence checklist\n\nInstance detail returns Process-owned instance, tasks and timeline; action attempts/incidents explain dependency failure separately from a waiting human task. Use the exact canonical sections above for commands and permissions. Keep audit bounded/redacted and retain original attempt identity on uncertain callback outcomes. A successful transport alone does not establish domain acceptance or publication.\n\nQualification should exercise draft validation, immutable-version pinning, unauthorized claim/complete, rejection, unknown adapter, callback failure after possible owner effect, authorized retry and deterministic duplicate handling. Link operator evidence to the actual domain decision result without copying content/secrets into Process history.\n\n## Common mistakes\n\n- Putting business mutations in workflow metadata instead of owner services.\n- Creating transitions without permission checks.\n- Losing callback failure evidence.\n- Allowing production tasks to remain stuck without an operator queue.\n- Bypassing workflow for publishable or audited changes.\n\n## Verification\n\nQualify nbpm local/remote initialization separately from Process human-task and domain publication-approval flows. Verify graph/adapter admission, task actor/revision rules, pinned history, callback target authentication, negative acknowledgements and incident/retry behavior against the owning contracts.\n\nSource-map file paths above are repository-relative. Importing this documentation never installs operational definitions, starts instances, assigns tasks or authorizes business changes.\n",
    "keywords": [
      "workflow",
      "bpm",
      "human-task",
      "callback",
      "process"
    ],
    "facets": {
      "nodeLevel": "PAGE_LINK",
      "nodeType": "PAGE",
      "audience": [
        "business",
        "architect",
        "administrator",
        "developer",
        "operator",
        "qa",
        "ai-tool"
      ]
    },
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.search.preview"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "SEARCH_METADATA_CHANGE"
    ],
    "locale": "en",
    "channel": "web",
    "accessPolicy": "nodicsDocsAccessPublic",
    "accessMode": "PUBLIC",
    "lifecycleState": "STAGED",
    "indexState": "INDEX_READY",
    "active": true
  },
  "record1": {
    "code": "nodicsDocsSearchpagenodicsdocsmetadataprocessworkflowbpmsourcemap",
    "product": "nodicsDocumentationProduct",
    "targetType": "PAGE",
    "targetCode": "nodicsDocsMetadataprocessWorkflowBpmSourceMap",
    "title": "Workflow and BPM Source Map",
    "summary": "How workflow definitions, transitions, human tasks, action adapters, callbacks, history, incidents, and operator visibility fit together.",
    "searchText": "Workflow and BPM Source Map How workflow definitions, transitions, human tasks, action adapters, callbacks, history, incidents, and operator visibility fit together. # Workflow and BPM Source Map\n\nFramework nbpm integrates source-schema lifecycle events/mappings and dispatches workflow initialization. nodics.process/modules/workflow owns application Process definitions, immutable versions, instances, tasks, action attempts, incidents and history. Domain owners perform their own business decisions and mutations. These cooperating layers are not interchangeable workflow stores. For beginners, start with the two-owner source map and follow one CMS approval from its Process task through the declared action adapter to the CMS owner. Compare task completion, callback acknowledgement and domain publication as separate evidence. Use the linked Process sections for definition and task authoring; a supplied approval flag or callback string cannot replace completed-task authority.\n\n## Source map\n\nA developer selects the existing Process definition and action adapter rather than writing a competing approval engine. Follow the exact source map from schema dispatch to task decision and owning-domain callback, preserving instance/task/action correlation and the stored decision authority. Test denial, callback failure and uncertain acknowledgement without directly mutating the approved domain state.\n\n| Repository-relative source / canonical section | Authority |\n| --- | --- |\n| nodics.foundation/modules/nbpm/src/service/workflow/defaultWorkflowService.js | The legacy extension's compatible local initializer or its authenticated PUT /item/init receiver. |\n| nodics.process/modules/workflow/src/service/definition/defaultProcessDefinitionLifecycleService.js | Draft validation and immutable definition versions. |\n| nodics.process/modules/workflow/src/service/operation/defaultProcessRuntimeLifecycleService.js | Operational admission, pinned instance versions, tasks, attempts/incidents, retries and detail/audit. |\n| nodics.process/modules/workflow/src/service/operation/defaultProcessActionAdapterRegistryService.js | Explicitly allowed declarative actions; no arbitrary executable graph content. |\n| nodics.process/modules/workflow/src/service/operation/defaultProcessPublicationDecisionCallbackService.js | Bounded authenticated decision delivery to configured domain authority. |\n| nodics.wcms/modules/cms/src/service/publication/defaultCmsPublicationWorkflowService.js | CMS-owned scoped request into Process approval; not nbpm's generic item initialization. |\n| nodics.foundation/modules/nPublish/src/service/defaultPublicationLifecycleService.js | Owner-provider publication lifecycle; Process decisions are not direct content activation. |\n\nUse process.runtime-lifecycle anchors processRuntimeLifecycle-2-definition-lifecycle, -3-starting-an-instance, -4-task-lifecycle, -5-instance-detail-and-audit and -6-scheduled-triggers for the operational contracts. Use process.action-adapters anchors processActionAdapters-1-safe-default, -2-what-is-not-allowed and -5-adapter-operating-contract for adapter rules. These referenced sections retain their Process owner; this article maps them rather than duplicating the engine.\n\n## Workflow model\n\n```mermaid\nflowchart TD\n  Mapping[\"nbpm schema lifecycle mapping\"] --> Dispatch[\"Local workflow initialization or authenticated module dispatch\"]\n  Definition[\"Process draft validation\"] --> Version[\"Immutable published graph version\"]\n  Version --> Instance[\"Process instance pinned to version\"]\n  Instance --> Task[\"Authorized human task\"]\n  Task --> Adapter[\"Allowlisted action / completed decision evidence\"]\n  Adapter --> Domain[\"Domain-owned decision API\"]\n  Instance --> Evidence[\"Process tasks, attempts, incidents and audit\"]\n```\n\nThe schema save and removal hooks emit the initiateWorkflow event. A deployment using this legacy integration supplies a compatible event consumer. Local initialization requires the active workflow owner to implement initializeWorkflows under the selected OPERATIONAL authority. A remote deployment supplies the corresponding PUT /item/init receiver. Before enabling a mapping, qualify the installed receiver with the same tenant and source schema. The bridge uses that tenant’s internal credential and preserves an explicitly selected server, environment or node. A database write receipt confirms the source mutation. The workflow receiver supplies separate evidence for workflow initialization. The standard Process Workflow module exposes its own governed commands. For CMS approval, requestApproval independently validates the Staged source role and signed scope before calling POST /instances/publication-approval with the publication revision and its correlation.\n\n## Contract\n\nProcess definitions are validated graphs with node codes/types and transitions. Publishing creates an immutable processDefinitionVersion; instances use a selected published version rather than a mutable draft. Task permissions/actor policy and state changes remain backend-owned. Graph metadata cannot contain JavaScript, filesystem paths, executable URLs, arbitrary handlers or credentials.\n\n```json\n{ \"moduleName\": \"cms\", \"operation\": \"applyPublicationDecision\" }\n```\n\nThe graph stores the declarative module and operation reference in node.action. Process resolves the exact declared key through the action registry. On an adopted deployment a current owner approval supplies the authorized key and exact remote authority for that tenant and deployment. The compatibility selection applies before adoption. The CMS decision action also requires a completed human task. A saved graph, a registered service and a request that says approved cannot grant that decision. Revocation prevents fresh use of the withdrawn selection.\n\nThe callback verifies the publication code, boolean decision, retained task and Process instance and definition coordinates. Its target must identify the Staged CMS owner. The connection comes from the deployment graph for that owner or from a valid intentional deployment override. Missing or ambiguous authority refuses dispatch. The owner sends POST /publication/process/decision through DefaultModuleService with the tenant’s internal identity and original operation identity. CMS validates its expected revision and applies the decision in its own lifecycle. Do not submit a browser-selected connection or write a decision field to recover a failed callback.\n\n## Customization and extension guidance\n\nAdd mappings in nbpm only for generic schema lifecycle integration; add business graphs and permitted adapters with their Process/domain owners. An adapter needs a bounded versioned input/result, trusted tenant/actor checks and owner idempotency, not arbitrary executable content. Keep connection coordinates and internal authentication with DefaultModuleService. Operator/task UI is a projection of owner APIs; a source map does not establish browser availability or a second task/audit registry.\n\n## Implementation handoff\n\nRetain definitionCode/version, instanceCode/node, task/actor decision, action adapter, attempt/incident and business correlation. On action/callback failure, inspect Process instance detail and incident evidence and the domain owner's current revision/outcome before a governed retry. Retries must preserve the original completed-task decision and pinned graph, not accept a new decision from the retry caller. Unknown adapters, missing completed-task evidence, missing target/token or stale domain revision reject; do not write approval fields directly to clear an incident. Compensation is owner-defined, not universal reversal of a completed business effect.\n\n## Evidence checklist\n\nInstance detail returns Process-owned instance, tasks and timeline; action attempts/incidents explain dependency failure separately from a waiting human task. Use the exact canonical sections above for commands and permissions. Keep audit bounded/redacted and retain original attempt identity on uncertain callback outcomes. A successful transport alone does not establish domain acceptance or publication.\n\nQualification should exercise draft validation, immutable-version pinning, unauthorized claim/complete, rejection, unknown adapter, callback failure after possible owner effect, authorized retry and deterministic duplicate handling. Link operator evidence to the actual domain decision result without copying content/secrets into Process history.\n\n## Common mistakes\n\n- Putting business mutations in workflow metadata instead of owner services.\n- Creating transitions without permission checks.\n- Losing callback failure evidence.\n- Allowing production tasks to remain stuck without an operator queue.\n- Bypassing workflow for publishable or audited changes.\n\n## Verification\n\nQualify nbpm local/remote initialization separately from Process human-task and domain publication-approval flows. Verify graph/adapter admission, task actor/revision rules, pinned history, callback target authentication, negative acknowledgements and incident/retry behavior against the owning contracts.\n\nSource-map file paths above are repository-relative. Importing this documentation never installs operational definitions, starts instances, assigns tasks or authorizes business changes.\n",
    "keywords": [
      "workflow",
      "bpm",
      "human-task",
      "callback",
      "process",
      "Process and Workflow Automation",
      "Workflow Runtime",
      "Workflow and BPM Source Map"
    ],
    "facets": {
      "section": "process-and-workflow-automation",
      "group": "process-and-workflow-automation",
      "navigationDepth": 2,
      "documentType": "reference",
      "audience": [
        "business",
        "architect",
        "administrator",
        "developer",
        "operator",
        "qa",
        "ai-tool"
      ],
      "maturityState": "operational"
    },
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.search.preview"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "SEARCH_METADATA_CHANGE"
    ],
    "locale": "en",
    "channel": "web",
    "accessPolicy": "nodicsDocsAccessPublic",
    "accessMode": "PUBLIC",
    "lifecycleState": "STAGED",
    "indexState": "INDEX_READY",
    "active": true
  }
};
