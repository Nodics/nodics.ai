/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module copilotKnowledge/data/docs-v001/records/documentation/copilotKnowledgeDocumentationRelease004ComponentData
 * @owner copilotKnowledge
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Canonical module-owned documentation CMS component records. */
module.exports = {
  "record0": {
    "code": "nodicsDocsComponentcopilotCollectionInspection",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "copilot.collection-inspection",
      "title": "Collection Inspection In Conversation",
      "route": "/docs/framework/copilot/collection-inspection",
      "section": "ai-and-developer-tooling",
      "sectionTitle": "AI and Developer Tooling",
      "group": "ai-and-developer-tooling",
      "groupTitle": "AI and Developer Tooling",
      "parentId": "ai-and-developer-tooling",
      "hierarchyPath": [
        "AI and Developer Tooling",
        "Collection Inspection In Conversation"
      ],
      "hierarchyDepth": 2,
      "documentType": "operations",
      "audience": [
        "business",
        "architect",
        "administrator",
        "developer",
        "operator",
        "qa",
        "ai-tool"
      ],
      "businessAudience": [],
      "technicalAudience": [],
      "summary": "Inspect selected native schemas, capabilities and bounded technical deletion impact through governed conversation reads.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.4",
      "maturityState": "partial",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "copilot.original-business-results"
      ],
      "sourceEvidence": [
        "src/service/defaultCopilotDatabaseSourceService.js",
        "src/service/defaultCopilotLiveConversationService.js",
        "test/copilotDatabaseSource.test.js",
        "test/copilotLiveConversation.test.js",
        "test/copilotDatabaseRuntime.live.test.js",
        "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        "package.json",
        "src/schemas",
        "src/service"
      ],
      "visualRequirements": [
        "diagram",
        "configuration-table",
        "code-example",
        "troubleshooting-matrix"
      ],
      "searchKeywords": [
        "copilot",
        "schema",
        "capabilities",
        "impact",
        "collections"
      ],
      "topicKeywords": [
        "AI Copilot",
        "Knowledge",
        "Schema Inspection"
      ],
      "headings": [
        {
          "text": "Business Outcome",
          "anchor": "copilotCollectionInspection-1-business-outcome",
          "level": 2
        },
        {
          "text": "Administrator Setup",
          "anchor": "copilotCollectionInspection-2-administrator-setup",
          "level": 2
        },
        {
          "text": "Business User Steps",
          "anchor": "copilotCollectionInspection-3-business-user-steps",
          "level": 2
        },
        {
          "text": "Technical Impact Steps",
          "anchor": "copilotCollectionInspection-4-technical-impact-steps",
          "level": 2
        },
        {
          "text": "Authority And Recording Flow",
          "anchor": "copilotCollectionInspection-5-authority-and-recording-flow",
          "level": 2
        },
        {
          "text": "Failure And Recovery",
          "anchor": "copilotCollectionInspection-6-failure-and-recovery",
          "level": 2
        },
        {
          "text": "Customize And Extend Safely",
          "anchor": "copilotCollectionInspection-7-customize-and-extend-safely",
          "level": 2
        },
        {
          "text": "Common Mistakes",
          "anchor": "copilotCollectionInspection-8-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification Boundary",
          "anchor": "copilotCollectionInspection-9-verification-boundary",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Functional owner: `nodics.copilot`. Technical owner: `copilotKnowledge`. nDatabase and each domain retain schema, permission and reference-integrity authority. Axis renders the existing conversation; it owns no operation registry."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business Outcome",
          "anchor": "copilotCollectionInspection-1-business-outcome"
        },
        {
          "kind": "paragraph",
          "text": "Before requesting a business change, inspect the selected collection's fields and available native operations without reading business records. Technical operators can also preview native deletion impact for one exact identity. These are deterministic, employee-only inspections, not AI-generated queries, mutations, exports or automatic business-operation planning. They consume no model tokens and do not send their inputs or results to an LLM."
        },
        {
          "kind": "paragraph",
          "text": "Beginners should use View fields first and read the observation without proposing any changes. Developers should follow the fixed owner-call and customization contracts below; operators should preserve the original turn when investigating a failed or lost response."
        },
        {
          "kind": "table",
          "headers": [
            "Inspection",
            "Native owner call",
            "Returned evidence"
          ],
          "rows": [
            [
              "List collections",
              "GET `/schemas`",
              "Selected eligible collection names and labels"
            ],
            [
              "View fields",
              "GET `/schemas/:schema`",
              "Visible field definitions and advertised operations"
            ],
            [
              "View capabilities",
              "Active GET `/<schema>/capabilities`",
              "Fresh minimized native descriptor"
            ],
            [
              "Technical deletion impact",
              "Active POST `/<schema>/delete-impact`",
              "Matching target count and blocked flag"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "The paths above are owner contracts, not editable form fields. All calls retain the original employee bearer, tenant and enterprise. Native route availability does not prove access; advertised operations do not prove that Copilot implements their mutation journeys. A source's inclusion never grants create/update/delete."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Administrator Setup",
          "anchor": "copilotCollectionInspection-2-administrator-setup"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Compose Copilot API, Core, Conversation, Policy and Knowledge normally. Enable `copilot.api.enabled` through the existing approved configuration layer.",
            "Register a DATABASE source under `copilot.knowledge.sourceRegistry.definitions`, with explicit module, tenant/enterprise/environment scope, classification, groups and exclusions. Keep RESTRICTED source policy and required secret inspection. Wildcard collection selection includes only current eligible native descriptors; exclusions always win. No database corpus is indexed for these reads.",
            "Assign active groups within the enterprise source ceiling. Grant existing assistant use/read, `copilot.data.query`, restricted-source access and the owning schema discovery permissions to the appropriate employees.",
            "For technical impact previews, grant `copilot.mutation.prepare` separately. The native owner must also advertise deletion to that employee. Read-only schema access remains insufficient even when the impact route exists.",
            "Deploy the backend adapters before exposing optional UI labels: `copilot.core.conversationContext.liveReads.inspectSchema` and `inspectCapabilities`. Their defaults are View fields and View capabilities. Contracts without these labels retain the previous record-search controls.",
            "Configure recording, transcript access and retention independently. Live inspection history is point-in-time evidence, not reusable authorization."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business User Steps",
          "anchor": "copilotCollectionInspection-3-business-user-steps"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Open **AI & Copilot**, then **Conversation**.",
            "Choose permitted active knowledge groups. An explicitly empty selection never falls back to every source when group selection is enabled.",
            "Select **Read live evidence**, then a Business data source.",
            "Select **List collections** to inspect selected metadata without reading rows, or choose a collection from the authorized list.",
            "Select **View fields** or **View capabilities**. Search text is not required. The dialog closes and submits one normal conversation turn.",
            "Read the observation timestamp, schema name and visible field definitions. `required`, `readOnly` and `primary` describe native metadata at that moment. No default/fixed values, business records or related collection names appear.",
            "To read records, open the form again and explicitly submit a bounded search. An inspection never automatically follows links or executes an operation."
          ]
        },
        {
          "kind": "paragraph",
          "text": "Controls wrap on narrow screens. Loading, missing selection, source errors and disabled states prevent submission. Offline clicks do not queue for reconnect."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Technical Impact Steps",
          "anchor": "copilotCollectionInspection-4-technical-impact-steps"
        },
        {
          "kind": "paragraph",
          "text": "There is no deletion form or delete command added by this capability. A technical operator can submit the following fictional typed command through the existing conversation after obtaining the exact native identity and required revision:"
        },
        {
          "kind": "code",
          "language": "json",
          "text": "{\"intent\":\"copilot.data.deleteImpact\",\"sourceCode\":\"business-data\",\"input\":{\"schemaName\":\"address\",\"identity\":{\"code\":\"office-address\"}}}"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Inspect the native schema contract. Supply the primary field, or the native display field when no primary field exists. Do not guess an identifier.",
            "If native compare-and-set concurrency requires a revision, include that exact field and current value in `identity`. Managed revisions must be non-negative safe integers. No raw query operators or extra identity keys are accepted.",
            "Submit the command explicitly. Copilot checks both source/read admission and mutation-preparation admission, then checks native delete advertisement.",
            "Read the result. `targetCount: 0` may mean the supplied identity or revision is stale. `blocked: false` is a bounded native technical observation, not an authorization, guarantee of later deletion, or complete business-impact report.",
            "No records are changed. Relationship names and reference counts are omitted. Business cancellation, deactivation, refund, publishing and similar lifecycles remain separate native commands with their own reviews and permissions."
          ]
        },
        {
          "kind": "paragraph",
          "text": "For direct clients, the other two new commands are:"
        },
        {
          "kind": "code",
          "language": "json",
          "text": "{\"intent\":\"copilot.data.schema\",\"sourceCode\":\"business-data\",\"input\":{\"schemaName\":\"address\"}}"
        },
        {
          "kind": "code",
          "language": "json",
          "text": "{\"intent\":\"copilot.data.capabilities\",\"sourceCode\":\"business-data\",\"input\":{\"schemaName\":\"address\"}}"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Authority And Recording Flow",
          "anchor": "copilotCollectionInspection-5-authority-and-recording-flow"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "sequenceDiagram\n    participant Employee\n    participant Axis\n    participant Core as Copilot Core\n    participant Knowledge\n    participant Native as Native Schema Owner\n    Employee->>Axis: Select source and inspection\n    Axis->>Core: Normal actor-bound conversation turn\n    Core->>Knowledge: Fixed typed intent and selected groups\n    Knowledge->>Knowledge: Source, scope and independent grant checks\n    Knowledge->>Native: Employee GET schemas\n    Native-->>Knowledge: Current authorized descriptor\n    Knowledge->>Knowledge: Validate exact route and recheck admission\n    Knowledge->>Native: One non-mutating inspection\n    Native-->>Knowledge: Native result\n    Knowledge->>Knowledge: Reauthorize, minimize and secret-inspect\n    Knowledge-->>Core: Inert evidence with observation time\n    Core-->>Axis: Record or request-only delivery per pinned policy"
        },
        {
          "kind": "paragraph",
          "text": "Both sides of each exchange are excluded from subsequent provider history. Recording enabled: a repeated accepted turn replays original events without repeating the owner request, including after restart. Recording disabled: results are delivered only in the active request; lost content is not reconstructed. Another explicit turn is a new observation, not recovery of a mutation."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Failure And Recovery",
          "anchor": "copilotCollectionInspection-6-failure-and-recovery"
        },
        {
          "kind": "table",
          "headers": [
            "Observation",
            "Meaning and next step"
          ],
          "rows": [
            [
              "Source unavailable",
              "Check current group assignment, source scope and grants; do not change the command's tenant or route."
            ],
            [
              "Collection excluded",
              "Ask the administrator to review the exclusion through normal governance. No alternative path is tried."
            ],
            [
              "Inspection unavailable",
              "The native contract may be inactive, incompatible or denied. Inspect owner configuration and permissions."
            ],
            [
              "Enterprise impact refused",
              "Readable enterprise metadata does not imply delete access. Preserve that boundary."
            ],
            [
              "Permission changed in flight",
              "The result is withheld. Refresh context and resolve authority before a new explicit inspection."
            ],
            [
              "Invalid identity",
              "Supply the native primary identity and required revision only; no operators or inferred values."
            ],
            [
              "Zero impact targets",
              "Identity/revision may be stale. Never report deletion, absence of dependencies or permission to delete."
            ],
            [
              "Display limit reached",
              "The response declares omitted rows. It is not a full export."
            ],
            [
              "Lost recorded response",
              "Reopen/replay the original turn. Do not infer a business operation occurred."
            ],
            [
              "Lost unrecorded response",
              "Original content cannot be reconstructed; another deliberate inspection is a new observation."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "The owner accepts at most 1,000 descriptor fields and a 256 KiB projected result. Conversation rendering applies its smaller existing event/display budget and reports omissions explicitly. No automatic page walking or model fallback occurs."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customize And Extend Safely",
          "anchor": "copilotCollectionInspection-7-customize-and-extend-safely"
        },
        {
          "kind": "paragraph",
          "text": "Presentation overrides belong in the existing customer-owned layered `config/properties.js`, not a framework fork or new UI authority:"
        },
        {
          "kind": "code",
          "language": "js",
          "text": "module.exports = {\n    copilot: {\n        core: {\n            conversationContext: {\n                liveReads: {\n                    inspectSchema: 'Inspect fields',\n                    inspectCapabilities: 'Inspect native capabilities'\n                }\n            }\n        }\n    }\n};"
        },
        {
          "kind": "paragraph",
          "text": "A later-loaded customer Knowledge extension can narrow `inspectionFields` in `src/service/defaultCopilotDatabaseSourceService.js`; the default owner invokes it through the effective mergeable service. Keep `inspect`, `authorizeInspection`, `reauthorize`, `inspectionOperation`, `inspectionIdentity` and `responseData` contracts intact. Never add defaults/secrets/related-source metadata, accept arbitrary endpoints, turn inspection into mutation or weaken permission checks. Domain-specific semantics belong to the native domain, not a Copilot fork."
        },
        {
          "kind": "paragraph",
          "text": "Frontend contributors may wrap `CopilotLiveReadComposer` with the same typed contract. Preserve fixed intents, explicit submission, selection/error/offline gates and no credential configuration in the browser. Optional labels are presentation, not authorization."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common Mistakes",
          "anchor": "copilotCollectionInspection-8-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Treating an advertised native operation as a Copilot mutation adapter or grant.",
            "Treating an unblocked impact preview or zero matching targets as deletion proof.",
            "Copying defaults, relationship names or native routes into model prompts.",
            "Removing an exclusion or switching enterprise identity inside the command.",
            "Retrying a failed inspection through another route or an LLM.",
            "Confusing synthetic UI screenshots with signed-in business acceptance."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification Boundary",
          "anchor": "copilotCollectionInspection-9-verification-boundary"
        },
        {
          "kind": "paragraph",
          "text": "Focused source tests cover allowed and denied scope, independent impact grants, route injection, invalid identities, stale policy, grant revocation, malformed native envelopes, secret scanning and later-layer field projection. Conversation tests cover all three intents, recording on/off, replay and no provider fallback. Axis tests cover explicit metadata actions, source selection, offline behavior and optional-contract compatibility."
        },
        {
          "kind": "paragraph",
          "text": "The opt-in native test composes a disposable local runtime with real Profile authentication. It checks schema/capability inspection, allowed technical address impact with zero matching targets, refused enterprise impact under read-only native access, exclusions and recorded replay after restart. Zero-target native acceptance is not evidence for every domain's populated reference graph. Synthetic browser layout evidence is not full signed-in Axis acceptance. These paths do not close the remaining Copilot mutation adapters or checkpoint 22."
        }
      ],
      "searchText": "# Collection Inspection In Conversation\n\nFunctional owner: `nodics.copilot`. Technical owner: `copilotKnowledge`. nDatabase and each domain retain schema, permission and reference-integrity authority. Axis renders the existing conversation; it owns no operation registry.\n\n## Business Outcome\n\nBefore requesting a business change, inspect the selected collection's fields and available native operations without reading business records. Technical operators can also preview native deletion impact for one exact identity. These are deterministic, employee-only inspections, not AI-generated queries, mutations, exports or automatic business-operation planning. They consume no model tokens and do not send their inputs or results to an LLM.\n\nBeginners should use View fields first and read the observation without proposing any changes. Developers should follow the fixed owner-call and customization contracts below; operators should preserve the original turn when investigating a failed or lost response.\n\n| Inspection | Native owner call | Returned evidence |\n| --- | --- | --- |\n| List collections | GET `/schemas` | Selected eligible collection names and labels |\n| View fields | GET `/schemas/:schema` | Visible field definitions and advertised operations |\n| View capabilities | Active GET `/<schema>/capabilities` | Fresh minimized native descriptor |\n| Technical deletion impact | Active POST `/<schema>/delete-impact` | Matching target count and blocked flag |\n\nThe paths above are owner contracts, not editable form fields. All calls retain the original employee bearer, tenant and enterprise. Native route availability does not prove access; advertised operations do not prove that Copilot implements their mutation journeys. A source's inclusion never grants create/update/delete.\n\n## Administrator Setup\n\n1. Compose Copilot API, Core, Conversation, Policy and Knowledge normally. Enable `copilot.api.enabled` through the existing approved configuration layer.\n2. Register a DATABASE source under `copilot.knowledge.sourceRegistry.definitions`, with explicit module, tenant/enterprise/environment scope, classification, groups and exclusions. Keep RESTRICTED source policy and required secret inspection. Wildcard collection selection includes only current eligible native descriptors; exclusions always win. No database corpus is indexed for these reads.\n3. Assign active groups within the enterprise source ceiling. Grant existing assistant use/read, `copilot.data.query`, restricted-source access and the owning schema discovery permissions to the appropriate employees.\n4. For technical impact previews, grant `copilot.mutation.prepare` separately. The native owner must also advertise deletion to that employee. Read-only schema access remains insufficient even when the impact route exists.\n5. Deploy the backend adapters before exposing optional UI labels: `copilot.core.conversationContext.liveReads.inspectSchema` and `inspectCapabilities`. Their defaults are View fields and View capabilities. Contracts without these labels retain the previous record-search controls.\n6. Configure recording, transcript access and retention independently. Live inspection history is point-in-time evidence, not reusable authorization.\n\n## Business User Steps\n\n1. Open **AI & Copilot**, then **Conversation**.\n2. Choose permitted active knowledge groups. An explicitly empty selection never falls back to every source when group selection is enabled.\n3. Select **Read live evidence**, then a Business data source.\n4. Select **List collections** to inspect selected metadata without reading rows, or choose a collection from the authorized list.\n5. Select **View fields** or **View capabilities**. Search text is not required. The dialog closes and submits one normal conversation turn.\n6. Read the observation timestamp, schema name and visible field definitions. `required`, `readOnly` and `primary` describe native metadata at that moment. No default/fixed values, business records or related collection names appear.\n7. To read records, open the form again and explicitly submit a bounded search. An inspection never automatically follows links or executes an operation.\n\nControls wrap on narrow screens. Loading, missing selection, source errors and disabled states prevent submission. Offline clicks do not queue for reconnect.\n\n## Technical Impact Steps\n\nThere is no deletion form or delete command added by this capability. A technical operator can submit the following fictional typed command through the existing conversation after obtaining the exact native identity and required revision:\n\n```json\n{\"intent\":\"copilot.data.deleteImpact\",\"sourceCode\":\"business-data\",\"input\":{\"schemaName\":\"address\",\"identity\":{\"code\":\"office-address\"}}}\n```\n\n1. Inspect the native schema contract. Supply the primary field, or the native display field when no primary field exists. Do not guess an identifier.\n2. If native compare-and-set concurrency requires a revision, include that exact field and current value in `identity`. Managed revisions must be non-negative safe integers. No raw query operators or extra identity keys are accepted.\n3. Submit the command explicitly. Copilot checks both source/read admission and mutation-preparation admission, then checks native delete advertisement.\n4. Read the result. `targetCount: 0` may mean the supplied identity or revision is stale. `blocked: false` is a bounded native technical observation, not an authorization, guarantee of later deletion, or complete business-impact report.\n5. No records are changed. Relationship names and reference counts are omitted. Business cancellation, deactivation, refund, publishing and similar lifecycles remain separate native commands with their own reviews and permissions.\n\nFor direct clients, the other two new commands are:\n\n```json\n{\"intent\":\"copilot.data.schema\",\"sourceCode\":\"business-data\",\"input\":{\"schemaName\":\"address\"}}\n```\n\n```json\n{\"intent\":\"copilot.data.capabilities\",\"sourceCode\":\"business-data\",\"input\":{\"schemaName\":\"address\"}}\n```\n\n## Authority And Recording Flow\n\n```mermaid\nsequenceDiagram\n    participant Employee\n    participant Axis\n    participant Core as Copilot Core\n    participant Knowledge\n    participant Native as Native Schema Owner\n    Employee->>Axis: Select source and inspection\n    Axis->>Core: Normal actor-bound conversation turn\n    Core->>Knowledge: Fixed typed intent and selected groups\n    Knowledge->>Knowledge: Source, scope and independent grant checks\n    Knowledge->>Native: Employee GET schemas\n    Native-->>Knowledge: Current authorized descriptor\n    Knowledge->>Knowledge: Validate exact route and recheck admission\n    Knowledge->>Native: One non-mutating inspection\n    Native-->>Knowledge: Native result\n    Knowledge->>Knowledge: Reauthorize, minimize and secret-inspect\n    Knowledge-->>Core: Inert evidence with observation time\n    Core-->>Axis: Record or request-only delivery per pinned policy\n```\n\nBoth sides of each exchange are excluded from subsequent provider history. Recording enabled: a repeated accepted turn replays original events without repeating the owner request, including after restart. Recording disabled: results are delivered only in the active request; lost content is not reconstructed. Another explicit turn is a new observation, not recovery of a mutation.\n\n## Failure And Recovery\n\n| Observation | Meaning and next step |\n| --- | --- |\n| Source unavailable | Check current group assignment, source scope and grants; do not change the command's tenant or route. |\n| Collection excluded | Ask the administrator to review the exclusion through normal governance. No alternative path is tried. |\n| Inspection unavailable | The native contract may be inactive, incompatible or denied. Inspect owner configuration and permissions. |\n| Enterprise impact refused | Readable enterprise metadata does not imply delete access. Preserve that boundary. |\n| Permission changed in flight | The result is withheld. Refresh context and resolve authority before a new explicit inspection. |\n| Invalid identity | Supply the native primary identity and required revision only; no operators or inferred values. |\n| Zero impact targets | Identity/revision may be stale. Never report deletion, absence of dependencies or permission to delete. |\n| Display limit reached | The response declares omitted rows. It is not a full export. |\n| Lost recorded response | Reopen/replay the original turn. Do not infer a business operation occurred. |\n| Lost unrecorded response | Original content cannot be reconstructed; another deliberate inspection is a new observation. |\n\nThe owner accepts at most 1,000 descriptor fields and a 256 KiB projected result. Conversation rendering applies its smaller existing event/display budget and reports omissions explicitly. No automatic page walking or model fallback occurs.\n\n## Customize And Extend Safely\n\nPresentation overrides belong in the existing customer-owned layered `config/properties.js`, not a framework fork or new UI authority:\n\n```js\nmodule.exports = {\n    copilot: {\n        core: {\n            conversationContext: {\n                liveReads: {\n                    inspectSchema: 'Inspect fields',\n                    inspectCapabilities: 'Inspect native capabilities'\n                }\n            }\n        }\n    }\n};\n```\n\nA later-loaded customer Knowledge extension can narrow `inspectionFields` in `src/service/defaultCopilotDatabaseSourceService.js`; the default owner invokes it through the effective mergeable service. Keep `inspect`, `authorizeInspection`, `reauthorize`, `inspectionOperation`, `inspectionIdentity` and `responseData` contracts intact. Never add defaults/secrets/related-source metadata, accept arbitrary endpoints, turn inspection into mutation or weaken permission checks. Domain-specific semantics belong to the native domain, not a Copilot fork.\n\nFrontend contributors may wrap `CopilotLiveReadComposer` with the same typed contract. Preserve fixed intents, explicit submission, selection/error/offline gates and no credential configuration in the browser. Optional labels are presentation, not authorization.\n\n## Common Mistakes\n\n- Treating an advertised native operation as a Copilot mutation adapter or grant.\n- Treating an unblocked impact preview or zero matching targets as deletion proof.\n- Copying defaults, relationship names or native routes into model prompts.\n- Removing an exclusion or switching enterprise identity inside the command.\n- Retrying a failed inspection through another route or an LLM.\n- Confusing synthetic UI screenshots with signed-in business acceptance.\n\n## Verification Boundary\n\nFocused source tests cover allowed and denied scope, independent impact grants, route injection, invalid identities, stale policy, grant revocation, malformed native envelopes, secret scanning and later-layer field projection. Conversation tests cover all three intents, recording on/off, replay and no provider fallback. Axis tests cover explicit metadata actions, source selection, offline behavior and optional-contract compatibility.\n\nThe opt-in native test composes a disposable local runtime with real Profile authentication. It checks schema/capability inspection, allowed technical address impact with zero matching targets, refused enterprise impact under read-only native access, exclusions and recorded replay after restart. Zero-target native acceptance is not evidence for every domain's populated reference graph. Synthetic browser layout evidence is not full signed-in Axis acceptance. These paths do not close the remaining Copilot mutation adapters or checkpoint 22.\n",
      "previous": {
        "title": "Existing Enterprise Invitations and Product Prices",
        "route": "/docs/framework/copilot/standalone-business-actions"
      },
      "next": {
        "title": "Original Business Results and Safe Continuation",
        "route": "/docs/framework/copilot/original-business-results"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.copilot",
        "technicalModule": "copilotKnowledge",
        "owner": "copilotKnowledge",
        "sourcePath": "data/docs-v001/records/documentation/copilotKnowledgeDocumentationRelease004ComponentData.js",
        "path": "data/docs-v001/records/documentation/copilotKnowledgeDocumentationRelease004ComponentData.js",
        "wordCount": 1446,
        "checksum": "dd4ddcdda77cb3f09395f6b0388a2a2a0403bd1a6579de9809046ecad6ace64a"
      },
      "slug": "copilot-collection-inspection",
      "locale": "en",
      "navigationGroup": "AI Copilot",
      "navigationGroupCode": "ai-copilot",
      "navigationGroupOrder": 20,
      "navigationOrder": 33,
      "references": [
        {
          "documentId": "copilot.original-business-results",
          "owner": "copilotWorkbench"
        }
      ]
    },
    "active": true
  },
  "record1": {
    "code": "nodicsDocsComponentcopilotRecordedManualRefresh",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "copilot.recorded-manual-refresh",
      "title": "Recorded Manual Knowledge Refresh",
      "route": "/docs/framework/copilot/recorded-manual-refresh",
      "section": "ai-and-developer-tooling",
      "sectionTitle": "AI and Developer Tooling",
      "group": "ai-and-developer-tooling",
      "groupTitle": "AI and Developer Tooling",
      "parentId": "ai-and-developer-tooling",
      "hierarchyPath": [
        "AI and Developer Tooling",
        "Recorded Manual Knowledge Refresh"
      ],
      "hierarchyDepth": 2,
      "documentType": "operations",
      "audience": [
        "business",
        "architect",
        "administrator",
        "developer",
        "operator",
        "qa",
        "ai-tool"
      ],
      "businessAudience": [],
      "technicalAudience": [],
      "summary": "Review and confirm source refreshes through Process, inspect original attempts after uncertainty, and distinguish execution evidence from physical readiness.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.4",
      "maturityState": "partial",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "copilot.knowledge-generation-recovery",
        "cron.inactive-schedule-drafts"
      ],
      "sourceEvidence": [
        "src/service/defaultCopilotKnowledgeManualRefreshService.js",
        "test/copilotKnowledgeEventRefresh.test.js",
        "../../../nodics.process/modules/workflow/src/service/operation/defaultProcessRemoteActionInspectionService.js",
        "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        "package.json",
        "src/schemas",
        "src/service"
      ],
      "visualRequirements": [
        "diagram",
        "configuration-table",
        "code-example",
        "troubleshooting-matrix"
      ],
      "searchKeywords": [
        "copilot",
        "manual",
        "refresh",
        "history",
        "recovery"
      ],
      "topicKeywords": [
        "AI Copilot",
        "Knowledge",
        "Refresh"
      ],
      "headings": [
        {
          "text": "Business Outcome",
          "anchor": "copilotRecordedManualRefresh-1-business-outcome",
          "level": 2
        },
        {
          "text": "Administrator Setup",
          "anchor": "copilotRecordedManualRefresh-2-administrator-setup",
          "level": 2
        },
        {
          "text": "Business User Steps",
          "anchor": "copilotRecordedManualRefresh-3-business-user-steps",
          "level": 2
        },
        {
          "text": "Execution And Recovery",
          "anchor": "copilotRecordedManualRefresh-4-execution-and-recovery",
          "level": 2
        },
        {
          "text": "API Contract",
          "anchor": "copilotRecordedManualRefresh-5-api-contract",
          "level": 2
        },
        {
          "text": "Customize and extend safely",
          "anchor": "copilotRecordedManualRefresh-6-customize-and-extend-safely",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "copilotRecordedManualRefresh-7-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "copilotRecordedManualRefresh-8-verification",
          "level": 2
        },
        {
          "text": "Sanitized Visual Evidence",
          "anchor": "copilotRecordedManualRefresh-9-sanitized-visual-evidence",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Functional owner: `nodics.copilot`. Technical owner: `copilotKnowledge`. Process owns starts and execution attempts. Axis renders the authorized journey; Discovery and nSearch retain publication and physical indexing ownership."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business Outcome",
          "anchor": "copilotRecordedManualRefresh-1-business-outcome"
        },
        {
          "kind": "paragraph",
          "text": "A knowledge administrator can review one registered source, explicitly confirm its refresh, and inspect the original execution after a lost response. Starting the refresh does not mean the new knowledge is ready. The source inventory still provides the independent published-generation and physical-count evidence."
        },
        {
          "kind": "paragraph",
          "text": "This journey covers static runtime code and authored documentation sources. DATABASE and EXTERNAL_LOG sources remain live, independently authorized queries. It does not load customer records into an index or invoke a model."
        },
        {
          "kind": "paragraph",
          "text": "Beginners should first inspect source scope and readiness, then ask a knowledge administrator to confirm that the source is admitted for recorded refresh. Developers should read the API and customization sections before extending the UI."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Administrator Setup",
          "anchor": "copilotRecordedManualRefresh-2-administrator-setup"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Configure the registered source, required permissions, tenant, enterprise, customer-project and environment scopes. Activate the intended knowledge groups. Admit both EMPLOYEE and SYSTEM channels explicitly; neither channel inherits the other's permissions.",
            "Install and publish the existing Copilot refresh Process contribution. Enable private attempt recording and provision its generated schema/unique index. Process action declaration and remote callback admission remain deployment responsibilities. This feature does not install or publish definitions.",
            "Configure `copilot.knowledge.workflowRefresh.assignments` for the exact source and runtime scope. Multiple unique versions of one definition are allowed; new manual starts select the highest assigned version. Competing definitions or duplicate versions are rejected.",
            "For a Knowledge-owned refresh, the published definition identifies the action owner. Nodics resolves the unique Workflow receiver with OPERATIONAL publication from deployment metadata. Set workflowRefresh.actionAuthority.connectionName only to pin a specific peer. The legacy copilotApi refresh requires its existing explicit connection. Both use nService runtime credentials.",
            "On Process, admit the source module of the selected published definition through its internal-start policy. Use copilotKnowledge for the Knowledge-owned action and copilotApi for the legacy action. Qualify the exact runtime identity, Enterprise scope and process.instance.start.internal permission before starting the selected version.",
            "On the callback runtime, qualify the current Workflow service principal, source-management and source-read permissions, source SYSTEM admission and current enterprise/group restrictions. Employee grants are never copied into a service token.",
            "Enable `workflowRefresh.enabled` and, separately, `workflowRefresh.manualEnabled` through normal runtime governance. Both default to false. No customer module implementation is required. When manual mode is enabled, the older synchronous refresh endpoint rejects calls, including calls from old clients; there is no fallback around the recorded path.",
            "Grant authorized employees `copilot.knowledge.internal.read` and `copilot.knowledge.source.manage`, plus each source's required permissions. Read-only original inspection requires source visibility and internal read, not source management. Route security independently requires an access token and the employee access group."
          ]
        },
        {
          "kind": "table",
          "headers": [
            "Setting",
            "Owner",
            "Meaning"
          ],
          "rows": [
            [
              "`workflowRefresh.manualEnabled`",
              "Knowledge",
              "Opt-in employee Process start journey"
            ],
            [
              "`workflowRefresh.assignments`",
              "Knowledge",
              "At most 100 exact source/scope/version assignments"
            ],
            [
              "`actionAuthority.timeoutMs`",
              "Knowledge/nService",
              "Explicit timeout, 1 to 30,000 ms; one attempt"
            ],
            [
              "Internal start and remote action admission",
              "Process",
              "Published definition/owner and runtime authorization"
            ],
            [
              "`studio.manualRefreshPresentation`",
              "Knowledge",
              "Inert captions and safe outcome messages"
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business User Steps",
          "anchor": "copilotRecordedManualRefresh-3-business-user-steps"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Open **Copilot > Knowledge Studio** and select a visible code/documentation source. Read its current included/excluded paths, fingerprint and readiness.",
            "Under **Recorded source refresh**, choose **Review refresh**. This is read-only: no Process instance, file scan, indexing operation or model call occurs.",
            "Review the Process reference, selected definition and published version. The review also binds the current source fingerprint and verified employee.",
            "Select **Confirm source refresh**, then **Start refresh**. Repeated clicking cannot dispatch a second start from this mounted view. Offline commands are rejected rather than queued for reconnection.",
            "A start acknowledgement means Process accepted that exact identity and recorded its start; it does not claim callback or index completion.",
            "Select **Inspect original refresh** to read attempts for exactly that original Process reference. Read the state, start time, policy match and recovery indication. Use the source's full **Refresh executions** history for all pages.",
            "Reload source inventory to inspect physical readiness. A prior-policy completion is not evidence that today's exclusions or source content are ready."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Execution And Recovery",
          "anchor": "copilotRecordedManualRefresh-4-execution-and-recovery"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "sequenceDiagram\n    participant User\n    participant Axis\n    participant Knowledge\n    participant Process\n    participant Index as Discovery and nSearch\n    User->>Axis: Review selected source\n    Axis->>Knowledge: Source fingerprint and command UUID\n    Knowledge->>Knowledge: Current employee, groups and assignment\n    Knowledge-->>Axis: Bound review and stable Process reference\n    User->>Axis: Confirm and start\n    Axis->>Knowledge: Original review and explicit confirmation\n    Knowledge->>Process: One canonical internal start\n    Process->>Process: Create-only identity and recorded attempts\n    Process->>Knowledge: Single-use source callback\n    Knowledge->>Index: Independently authorized ingestion\n    Axis->>Knowledge: Inspect original reference\n    Knowledge->>Process: Exact instance attempt query, read-only\n    Process-->>Axis: Minimized evidence through Knowledge"
        },
        {
          "kind": "table",
          "headers": [
            "Observation",
            "Meaning",
            "Next step"
          ],
          "rows": [
            [
              "Review unavailable",
              "Gate, source visibility, permissions or assignment failed",
              "Ask the owner to inspect current admission; do not widen scope blindly"
            ],
            [
              "Source changed after review",
              "The review is stale",
              "Obtain a fresh review before any new dispatch"
            ],
            [
              "Start acknowledged",
              "Exact Process start evidence exists",
              "Inspect attempts and current index readiness independently"
            ],
            [
              "Start response lost or contradictory",
              "The command may already have applied",
              "Inspect original reference; never replay based on timeout"
            ],
            [
              "No recorded attempts",
              "Process may not yet have prepared the callback, or evidence is unavailable",
              "Outcome remains unknown; inspect the original Process instance"
            ],
            [
              "Awaiting claim / In progress",
              "Recorded remote-action lifecycle only",
              "Wait or inspect Process; no automatic retry"
            ],
            [
              "Completed",
              "Process recorded callback completion",
              "Verify the current source policy and physical index readiness"
            ],
            [
              "Failed / Outcome requires inspection",
              "Recorded failure or expired nonterminal claim",
              "Process operator investigates; do not manufacture a new command as recovery"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "The command UUID is bound to tenant, enterprise, project, environment, employee and source. Its Process identity deliberately excludes mutable version and source fingerprint. Exact duplicate delivery therefore uses Process's existing start replay; changing an assignment cannot turn the same command into another run. The UI never automatically resends it. Post-dispatch errors are conservatively reported as unconfirmed, including revocation while waiting for acknowledgement."
        },
        {
          "kind": "paragraph",
          "text": "Original inspection is read-only and remains available at the API when the manual-start gate is turned off. The underlying history integration, current source visibility and Process connection must remain valid. Source/identity navigation discards transient UI state and aborts requests, not backend work. After leaving the panel, use source execution history and the displayed Process reference. There is no browser-persistent command queue. The inline inspector shows at most the newest 25 original attempts; full source history is paginated."
        },
        {
          "kind": "paragraph",
          "text": "Legacy synchronous refreshes and runs predating attempt recording are not backfilled. Absence of old history is not proof that no indexing took place."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "API Contract",
          "anchor": "copilotRecordedManualRefresh-5-api-contract"
        },
        {
          "kind": "paragraph",
          "text": "All public paths are under the existing versioned `copilotApi` owner:"
        },
        {
          "kind": "table",
          "headers": [
            "POST path",
            "Body",
            "Result"
          ],
          "rows": [
            [
              "`/knowledge/sources/:sourceCode/refresh/preview`",
              "`requestId`, `expectedPolicyDigest`",
              "V1 REVIEW, minimized identity, definition/version and review digest"
            ],
            [
              "`/knowledge/sources/:sourceCode/refresh/start`",
              "Same identity plus `reviewDigest`, `confirmed: true`",
              "V1 START_ACKNOWLEDGED with PROCESS_INSTANCE evidence"
            ],
            [
              "`/knowledge/sources/:sourceCode/refresh/inspect`",
              "Original `requestId`",
              "V1 ATTEMPTS_AVAILABLE or OUTCOME_UNKNOWN, bounded V2 history"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Extra request fields are rejected. Review and start require a lower-case UUIDv4 and the exact 64-character source fingerprint. No body-supplied actor, permissions, connection, Process context or schedule is accepted. Process history accepts an optional exact `instanceCode` only in ATTEMPTS mode, binding it in both generated query predicates and returned-row validation. History never claims an action."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customize and extend safely",
          "anchor": "copilotRecordedManualRefresh-6-customize-and-extend-safely"
        },
        {
          "kind": "paragraph",
          "text": "In a project-owned inherited Copilot configuration module's `config/properties.js`, override only intended presentation differences, for example:"
        },
        {
          "kind": "code",
          "language": "js",
          "text": "module.exports = {\n  copilot: {\n    knowledge: {\n      studio: {\n        manualRefreshPresentation: {\n          title: 'Refresh approved enterprise knowledge',\n          start: 'Start approved refresh',\n        },\n      },\n    },\n  },\n};"
        },
        {
          "kind": "paragraph",
          "text": "Existing configuration layering supplies the remaining keys. Changing copy does not enable the feature, publish a Process definition or grant permission. A project-owned Axis renderer can wrap `KnowledgeManualRefreshPanel` and the typed client while preserving explicit review/confirmation, source-scoped teardown, strict receipt parsing and the sent-command lock. Never copy source authority, job persistence, retries, credentials or context construction into the browser."
        },
        {
          "kind": "paragraph",
          "text": "Maintainers run Knowledge event/manual integration tests, Process remote-action inspection tests, Axis `KnowledgeManualRefreshPanel.test.tsx` and Studio/history regressions. Tests cover canonical duplicate starts, lost/negative acknowledgement, stale policy, access revocation, exact returned scope, offline calls and aborts. Signed-in multi-runtime persistence and actual provider qualification remain deployment acceptance; synthetic UI and isolated storage do not prove them."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "copilotRecordedManualRefresh-7-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Treating a Process start acknowledgement as completed ingestion.",
            "Restarting a refresh because the original response timed out.",
            "Granting SYSTEM source access by copying an employee's credentials.",
            "Enabling recorded-manual mode without its Process assignment and attempt store.",
            "Interpreting an empty legacy history as proof that no indexing occurred."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "copilotRecordedManualRefresh-8-verification"
        },
        {
          "kind": "paragraph",
          "text": "The owner tests listed above establish local control flow, isolated persistence and strict response handling. The responsive fixture establishes renderer behavior. Before production activation, separately verify actual generated indexes, service credentials, current employee grants, remote callback recording and physical publication evidence in the selected runtime. No test result automatically enables the gates or authorizes a real source refresh."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Sanitized Visual Evidence",
          "anchor": "copilotRecordedManualRefresh-9-sanitized-visual-evidence"
        },
        {
          "kind": "paragraph",
          "text": "Actual Axis renderer, synthetic response, 2026-10-04. No real employee, customer source or backend mutation. Desktop 1280px and mobile 390px show original-attempt inspection after a simulated lost start response, not successful indexing."
        },
        {
          "kind": "image",
          "alt": "Recorded refresh inspection on desktop",
          "title": "Recorded refresh inspection on desktop",
          "mediaCode": "nodicsDocsImage_8cecc7e44266d4cf07eda7e6"
        },
        {
          "kind": "image",
          "alt": "Recorded refresh inspection on mobile",
          "title": "Recorded refresh inspection on mobile",
          "mediaCode": "nodicsDocsImage_aed1bd7928f0346e5fb76934"
        }
      ],
      "searchText": "# Recorded Manual Knowledge Refresh\n\nFunctional owner: `nodics.copilot`. Technical owner: `copilotKnowledge`. Process owns starts and execution attempts. Axis renders the authorized journey; Discovery and nSearch retain publication and physical indexing ownership.\n\n## Business Outcome\n\nA knowledge administrator can review one registered source, explicitly confirm its refresh, and inspect the original execution after a lost response. Starting the refresh does not mean the new knowledge is ready. The source inventory still provides the independent published-generation and physical-count evidence.\n\nThis journey covers static runtime code and authored documentation sources. DATABASE and EXTERNAL_LOG sources remain live, independently authorized queries. It does not load customer records into an index or invoke a model.\n\nBeginners should first inspect source scope and readiness, then ask a knowledge administrator to confirm that the source is admitted for recorded refresh. Developers should read the API and customization sections before extending the UI.\n\n## Administrator Setup\n\n1. Configure the registered source, required permissions, tenant, enterprise, customer-project and environment scopes. Activate the intended knowledge groups. Admit both EMPLOYEE and SYSTEM channels explicitly; neither channel inherits the other's permissions.\n2. Install and publish the existing Copilot refresh Process contribution. Enable private attempt recording and provision its generated schema/unique index. Process action declaration and remote callback admission remain deployment responsibilities. This feature does not install or publish definitions.\n3. Configure `copilot.knowledge.workflowRefresh.assignments` for the exact source and runtime scope. Multiple unique versions of one definition are allowed; new manual starts select the highest assigned version. Competing definitions or duplicate versions are rejected.\n4. For a Knowledge-owned refresh, the published definition identifies the action owner. Nodics resolves the unique Workflow receiver with OPERATIONAL publication from deployment metadata. Set workflowRefresh.actionAuthority.connectionName only to pin a specific peer. The legacy copilotApi refresh requires its existing explicit connection. Both use nService runtime credentials.\n5. On Process, admit the source module of the selected published definition through its internal-start policy. Use copilotKnowledge for the Knowledge-owned action and copilotApi for the legacy action. Qualify the exact runtime identity, Enterprise scope and process.instance.start.internal permission before starting the selected version.\n6. On the callback runtime, qualify the current Workflow service principal, source-management and source-read permissions, source SYSTEM admission and current enterprise/group restrictions. Employee grants are never copied into a service token.\n7. Enable `workflowRefresh.enabled` and, separately, `workflowRefresh.manualEnabled` through normal runtime governance. Both default to false. No customer module implementation is required. When manual mode is enabled, the older synchronous refresh endpoint rejects calls, including calls from old clients; there is no fallback around the recorded path.\n8. Grant authorized employees `copilot.knowledge.internal.read` and `copilot.knowledge.source.manage`, plus each source's required permissions. Read-only original inspection requires source visibility and internal read, not source management. Route security independently requires an access token and the employee access group.\n\n| Setting | Owner | Meaning |\n| --- | --- | --- |\n| `workflowRefresh.manualEnabled` | Knowledge | Opt-in employee Process start journey |\n| `workflowRefresh.assignments` | Knowledge | At most 100 exact source/scope/version assignments |\n| `actionAuthority.timeoutMs` | Knowledge/nService | Explicit timeout, 1 to 30,000 ms; one attempt |\n| Internal start and remote action admission | Process | Published definition/owner and runtime authorization |\n| `studio.manualRefreshPresentation` | Knowledge | Inert captions and safe outcome messages |\n\n## Business User Steps\n\n1. Open **Copilot > Knowledge Studio** and select a visible code/documentation source. Read its current included/excluded paths, fingerprint and readiness.\n2. Under **Recorded source refresh**, choose **Review refresh**. This is read-only: no Process instance, file scan, indexing operation or model call occurs.\n3. Review the Process reference, selected definition and published version. The review also binds the current source fingerprint and verified employee.\n4. Select **Confirm source refresh**, then **Start refresh**. Repeated clicking cannot dispatch a second start from this mounted view. Offline commands are rejected rather than queued for reconnection.\n5. A start acknowledgement means Process accepted that exact identity and recorded its start; it does not claim callback or index completion.\n6. Select **Inspect original refresh** to read attempts for exactly that original Process reference. Read the state, start time, policy match and recovery indication. Use the source's full **Refresh executions** history for all pages.\n7. Reload source inventory to inspect physical readiness. A prior-policy completion is not evidence that today's exclusions or source content are ready.\n\n## Execution And Recovery\n\n```mermaid\nsequenceDiagram\n    participant User\n    participant Axis\n    participant Knowledge\n    participant Process\n    participant Index as Discovery and nSearch\n    User->>Axis: Review selected source\n    Axis->>Knowledge: Source fingerprint and command UUID\n    Knowledge->>Knowledge: Current employee, groups and assignment\n    Knowledge-->>Axis: Bound review and stable Process reference\n    User->>Axis: Confirm and start\n    Axis->>Knowledge: Original review and explicit confirmation\n    Knowledge->>Process: One canonical internal start\n    Process->>Process: Create-only identity and recorded attempts\n    Process->>Knowledge: Single-use source callback\n    Knowledge->>Index: Independently authorized ingestion\n    Axis->>Knowledge: Inspect original reference\n    Knowledge->>Process: Exact instance attempt query, read-only\n    Process-->>Axis: Minimized evidence through Knowledge\n```\n\n| Observation | Meaning | Next step |\n| --- | --- | --- |\n| Review unavailable | Gate, source visibility, permissions or assignment failed | Ask the owner to inspect current admission; do not widen scope blindly |\n| Source changed after review | The review is stale | Obtain a fresh review before any new dispatch |\n| Start acknowledged | Exact Process start evidence exists | Inspect attempts and current index readiness independently |\n| Start response lost or contradictory | The command may already have applied | Inspect original reference; never replay based on timeout |\n| No recorded attempts | Process may not yet have prepared the callback, or evidence is unavailable | Outcome remains unknown; inspect the original Process instance |\n| Awaiting claim / In progress | Recorded remote-action lifecycle only | Wait or inspect Process; no automatic retry |\n| Completed | Process recorded callback completion | Verify the current source policy and physical index readiness |\n| Failed / Outcome requires inspection | Recorded failure or expired nonterminal claim | Process operator investigates; do not manufacture a new command as recovery |\n\nThe command UUID is bound to tenant, enterprise, project, environment, employee and source. Its Process identity deliberately excludes mutable version and source fingerprint. Exact duplicate delivery therefore uses Process's existing start replay; changing an assignment cannot turn the same command into another run. The UI never automatically resends it. Post-dispatch errors are conservatively reported as unconfirmed, including revocation while waiting for acknowledgement.\n\nOriginal inspection is read-only and remains available at the API when the manual-start gate is turned off. The underlying history integration, current source visibility and Process connection must remain valid. Source/identity navigation discards transient UI state and aborts requests, not backend work. After leaving the panel, use source execution history and the displayed Process reference. There is no browser-persistent command queue. The inline inspector shows at most the newest 25 original attempts; full source history is paginated.\n\nLegacy synchronous refreshes and runs predating attempt recording are not backfilled. Absence of old history is not proof that no indexing took place.\n\n## API Contract\n\nAll public paths are under the existing versioned `copilotApi` owner:\n\n| POST path | Body | Result |\n| --- | --- | --- |\n| `/knowledge/sources/:sourceCode/refresh/preview` | `requestId`, `expectedPolicyDigest` | V1 REVIEW, minimized identity, definition/version and review digest |\n| `/knowledge/sources/:sourceCode/refresh/start` | Same identity plus `reviewDigest`, `confirmed: true` | V1 START_ACKNOWLEDGED with PROCESS_INSTANCE evidence |\n| `/knowledge/sources/:sourceCode/refresh/inspect` | Original `requestId` | V1 ATTEMPTS_AVAILABLE or OUTCOME_UNKNOWN, bounded V2 history |\n\nExtra request fields are rejected. Review and start require a lower-case UUIDv4 and the exact 64-character source fingerprint. No body-supplied actor, permissions, connection, Process context or schedule is accepted. Process history accepts an optional exact `instanceCode` only in ATTEMPTS mode, binding it in both generated query predicates and returned-row validation. History never claims an action.\n\n## Customize and extend safely\n\nIn a project-owned inherited Copilot configuration module's `config/properties.js`, override only intended presentation differences, for example:\n\n```js\nmodule.exports = {\n  copilot: {\n    knowledge: {\n      studio: {\n        manualRefreshPresentation: {\n          title: 'Refresh approved enterprise knowledge',\n          start: 'Start approved refresh',\n        },\n      },\n    },\n  },\n};\n```\n\nExisting configuration layering supplies the remaining keys. Changing copy does not enable the feature, publish a Process definition or grant permission. A project-owned Axis renderer can wrap `KnowledgeManualRefreshPanel` and the typed client while preserving explicit review/confirmation, source-scoped teardown, strict receipt parsing and the sent-command lock. Never copy source authority, job persistence, retries, credentials or context construction into the browser.\n\nMaintainers run Knowledge event/manual integration tests, Process remote-action inspection tests, Axis `KnowledgeManualRefreshPanel.test.tsx` and Studio/history regressions. Tests cover canonical duplicate starts, lost/negative acknowledgement, stale policy, access revocation, exact returned scope, offline calls and aborts. Signed-in multi-runtime persistence and actual provider qualification remain deployment acceptance; synthetic UI and isolated storage do not prove them.\n\n## Common mistakes\n\n- Treating a Process start acknowledgement as completed ingestion.\n- Restarting a refresh because the original response timed out.\n- Granting SYSTEM source access by copying an employee's credentials.\n- Enabling recorded-manual mode without its Process assignment and attempt store.\n- Interpreting an empty legacy history as proof that no indexing occurred.\n\n## Verification\n\nThe owner tests listed above establish local control flow, isolated persistence and strict response handling. The responsive fixture establishes renderer behavior. Before production activation, separately verify actual generated indexes, service credentials, current employee grants, remote callback recording and physical publication evidence in the selected runtime. No test result automatically enables the gates or authorizes a real source refresh.\n\n## Sanitized Visual Evidence\n\nActual Axis renderer, synthetic response, 2026-10-04. No real employee, customer source or backend mutation. Desktop 1280px and mobile 390px show original-attempt inspection after a simulated lost start response, not successful indexing.\n\n![Recorded refresh inspection on desktop](media:nodicsDocsImage_8cecc7e44266d4cf07eda7e6)\n\n![Recorded refresh inspection on mobile](media:nodicsDocsImage_aed1bd7928f0346e5fb76934)\n",
      "previous": {
        "title": "Original Business Results and Safe Continuation",
        "route": "/docs/framework/copilot/original-business-results"
      },
      "next": {
        "title": "Inactive Process Schedule Drafts",
        "route": "/docs/framework/cron/inactive-schedule-drafts"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.copilot",
        "technicalModule": "copilotKnowledge",
        "owner": "copilotKnowledge",
        "sourcePath": "data/docs-v001/records/documentation/copilotKnowledgeDocumentationRelease004ComponentData.js",
        "path": "data/docs-v001/records/documentation/copilotKnowledgeDocumentationRelease004ComponentData.js",
        "wordCount": 1503,
        "checksum": "a54624455e526f0897537d94e4880190767e4786d259d1d4bd2b146448c3d1be"
      },
      "slug": "copilot-recorded-manual-refresh",
      "locale": "en",
      "navigationGroup": "AI Copilot",
      "navigationGroupCode": "ai-copilot",
      "navigationGroupOrder": 20,
      "navigationOrder": 25,
      "references": [
        {
          "documentId": "copilot.knowledge-generation-recovery",
          "owner": "copilotKnowledge"
        },
        {
          "documentId": "cron.inactive-schedule-drafts",
          "owner": "cronjob"
        }
      ]
    },
    "active": true
  },
  "record2": {
    "code": "nodicsDocsComponentcopilotKnowledgeGenerationRecovery",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "copilot.knowledge-generation-recovery",
      "title": "Copilot Knowledge Progress and Recovery",
      "route": "/docs/framework/copilot/knowledge-generation-recovery",
      "section": "ai-and-developer-tooling",
      "sectionTitle": "AI and Developer Tooling",
      "group": "ai-and-developer-tooling",
      "groupTitle": "AI and Developer Tooling",
      "parentId": "ai-and-developer-tooling",
      "hierarchyPath": [
        "AI and Developer Tooling",
        "Copilot Knowledge Progress and Recovery"
      ],
      "hierarchyDepth": 2,
      "documentType": "operations",
      "audience": [
        "business",
        "architect",
        "administrator",
        "developer",
        "operator",
        "qa",
        "ai-tool"
      ],
      "businessAudience": [],
      "technicalAudience": [],
      "summary": "Acknowledged chunk progress, guarded writer retirement, quiescence-qualified obsolete cleanup and explicit uncertainty, with operator steps and customization boundaries.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.4",
      "maturityState": "partial",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "copilot.retention-lifecycle",
        "cron.operations"
      ],
      "sourceEvidence": [
        "src/service/defaultCopilotKnowledgePublicationService.js",
        "src/service/defaultCopilotKnowledgeMigrationService.js",
        "test/copilotKnowledgeMigration.test.js",
        "../../../nodics.discovery/modules/discoveryPublication/src/service/defaultDiscoveryIndexRetirementService.js",
        "../../../nodics.foundation/modules/nSearch/elastic/src/service/defaultElasticIndexRetirementService.js",
        "test/copilotKnowledgePublication.test.js",
        "../../../nodics.discovery/modules/discoveryPublication/src/service/defaultDiscoveryGenerationPublicationService.js",
        "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        "package.json",
        "src/schemas",
        "src/service",
        "../../../nodics.discovery/modules/discoveryPublication/test/discoveryGenerationPublication.test.js"
      ],
      "visualRequirements": [
        "diagram"
      ],
      "searchKeywords": [
        "copilot",
        "knowledge",
        "progress",
        "cleanup",
        "recovery"
      ],
      "topicKeywords": [
        "AI Copilot",
        "Knowledge",
        "Recovery"
      ],
      "headings": [
        {
          "text": "Business Outcome",
          "anchor": "copilotKnowledgeGenerationRecovery-1-business-outcome",
          "level": 2
        },
        {
          "text": "Before Starting",
          "anchor": "copilotKnowledgeGenerationRecovery-2-before-starting",
          "level": 2
        },
        {
          "text": "Inspect a Refresh",
          "anchor": "copilotKnowledgeGenerationRecovery-3-inspect-a-refresh",
          "level": 2
        },
        {
          "text": "Retire a Stalled Publication",
          "anchor": "copilotKnowledgeGenerationRecovery-4-retire-a-stalled-publication",
          "level": 2
        },
        {
          "text": "Review Obsolete Cleanup",
          "anchor": "copilotKnowledgeGenerationRecovery-5-review-obsolete-cleanup",
          "level": 2
        },
        {
          "text": "Retire a Dedicated Legacy Index",
          "anchor": "copilotKnowledgeGenerationRecovery-6-retire-a-dedicated-legacy-index",
          "level": 2
        },
        {
          "text": "Administrator Setup",
          "anchor": "copilotKnowledgeGenerationRecovery-7-administrator-setup",
          "level": 3
        },
        {
          "text": "Business and Operator Steps",
          "anchor": "copilotKnowledgeGenerationRecovery-8-business-and-operator-steps",
          "level": 3
        },
        {
          "text": "Permanently Remove a Retired Index",
          "anchor": "copilotKnowledgeGenerationRecovery-9-permanently-remove-a-retired-index",
          "level": 2
        },
        {
          "text": "Operator Prerequisites",
          "anchor": "copilotKnowledgeGenerationRecovery-10-operator-prerequisites",
          "level": 3
        },
        {
          "text": "Business User Steps",
          "anchor": "copilotKnowledgeGenerationRecovery-11-business-user-steps",
          "level": 3
        },
        {
          "text": "Customization and Failure Cases",
          "anchor": "copilotKnowledgeGenerationRecovery-12-customization-and-failure-cases",
          "level": 3
        },
        {
          "text": "Limits and Recovery",
          "anchor": "copilotKnowledgeGenerationRecovery-13-limits-and-recovery",
          "level": 2
        },
        {
          "text": "Reproduce Isolated Erasure Qualification",
          "anchor": "copilotKnowledgeGenerationRecovery-14-reproduce-isolated-erasure-qualification",
          "level": 3
        },
        {
          "text": "Authenticated Runtime and Axis Component Qualification",
          "anchor": "copilotKnowledgeGenerationRecovery-15-authenticated-runtime-and-axis-component-qualification",
          "level": 3
        },
        {
          "text": "Customize and Extend Safely",
          "anchor": "copilotKnowledgeGenerationRecovery-16-customize-and-extend-safely",
          "level": 2
        },
        {
          "text": "Common Mistakes",
          "anchor": "copilotKnowledgeGenerationRecovery-17-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "copilotKnowledgeGenerationRecovery-18-verification",
          "level": 2
        },
        {
          "text": "Visible refresh and source revision changes",
          "anchor": "copilot-knowledge-generation-recovery-search-freshness",
          "level": 2
        },
        {
          "text": "When an unchanged source can keep its published generation",
          "anchor": "knowledge-generation-reuse",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Functional owner: `nodics.copilot`. Technical owner: `copilotKnowledge`. Discovery owns publication manifests; nSearch owns physical index operations. Process owns execution history and Cronjob owns schedules."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business Outcome",
          "anchor": "copilotKnowledgeGenerationRecovery-1-business-outcome"
        },
        {
          "kind": "paragraph",
          "text": "Knowledge Studio distinguishes the published knowledge used for answers from a replacement that is still being written. Administrators can inspect progress, retire a stalled publication and review eligible obsolete-index cleanup without rerunning ingestion. These operations do not alter the source repository or business database, invoke a language model, or cancel a provider request."
        },
        {
          "kind": "paragraph",
          "text": "The controls require separate permissions and current source visibility. A source hidden by enterprise ceilings, inactive groups or revoked source access is not represented by an anonymous placeholder or hidden-source count."
        },
        {
          "kind": "paragraph",
          "text": "Beginners should start with the read-only inventory and progress explanation. An operator should qualify persistence and provider behavior before enabling retirement or cleanup; a missing button is not a reason to widen user permissions."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Before Starting",
          "anchor": "copilotKnowledgeGenerationRecovery-2-before-starting"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Provision Discovery's private `discoveryGeneration` schema and unique identity index through the normal framework lifecycle. Verify generated persistence supports the private `DURABLE_JOURNAL` protocol with journaled majority writes.",
            "Deploy compatible guarded-write implementations on every ingestion runtime. A mixed deployment is not qualified. Unguarded callers cannot modify a manifest containing guarded writer evidence. Never remove its private writer fields to make an older runtime proceed.",
            "Verify the selected nSearch provider's save, refresh, exact-count search and query-removal acknowledgements. A returned promise is not proof of a write.",
            "Enable `copilot.knowledge.generationPublication.enabled` only through existing runtime configuration governance. It defaults off. Verify source registration, classification, secret inspection and enterprise/group selection first.",
            "Provision the private `copilotKnowledgeMaintenance` receipt schema. Independently grant source management, source read, cleanup and recovery permissions to the intended operators. Installing source code grants no access."
          ]
        },
        {
          "kind": "paragraph",
          "text": "DATABASE and EXTERNAL_LOG sources are live evidence sources, not static index refresh or cleanup targets. Existing unqualified legacy chunks are excluded in generation mode; exclusion is not physical erasure or a completed migration."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Inspect a Refresh",
          "anchor": "copilotKnowledgeGenerationRecovery-3-inspect-a-refresh"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Open **AI & Copilot > Knowledge Studio** and reload the inventory.",
            "Select the authorized source. Review its configured version, includes, exclusions and runtime provenance before preparing another refresh.",
            "Read current index readiness separately from pending-writer progress. A published generation remains selected while a replacement is incomplete, provided the published source policy still matches current policy.",
            "When available, read **Acknowledged chunk writes**, shown as completed writes out of the expected number. Reload inventory for a fresh snapshot.",
            "Use the phase explanation below. Never infer worker termination from age or a lack of progress. An uncertain writer requires inspection before another run."
          ]
        },
        {
          "kind": "table",
          "headers": [
            "Phase",
            "Meaning",
            "What It Does Not Prove"
          ],
          "rows": [
            [
              "Waiting for the next write",
              "No physical write is currently claimed",
              "The process is alive or the job has finished"
            ],
            [
              "Write awaiting acknowledgement",
              "One physical write has a durable claim",
              "The provider committed, failed or stopped"
            ],
            [
              "Writes complete; publication verification pending",
              "All expected writes were acknowledged and sealed",
              "Visibility, count verification or publication succeeded"
            ],
            [
              "Indexed with durable evidence",
              "Published policy fingerprint and exact index count matched at inspection",
              "Answer quality, immutable readiness or complete source integrity"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "The bar measures acknowledged writes, not overall job completion. Empty sources have zero expected writes and can still publish an empty replacement after exact count verification. Private generation tokens, write claims and index predicates are never browser controls."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "sequenceDiagram\n    participant User as Administrator\n    participant Knowledge as Copilot Knowledge\n    participant Discovery as Discovery Publication\n    participant Search as Discovery Projection and nSearch\n    User->>Knowledge: Preview and explicitly confirm refresh\n    Knowledge->>Knowledge: Read bounded source and inspect secrets\n    Knowledge->>Discovery: Begin private generation\n    loop Each prepared chunk\n        Knowledge->>Discovery: Claim exact write before dispatch\n        Discovery-->>Knowledge: Journaled revision acknowledgement\n        Knowledge->>Search: Write generation-qualified chunk once\n        Search-->>Knowledge: Exact positive acknowledgement\n        Knowledge->>Discovery: Complete original write claim\n    end\n    Knowledge->>Discovery: Seal exact completed count\n    Knowledge->>Search: Refresh visibility and verify exact count\n    Knowledge->>Knowledge: Recheck current authority and policy\n    Knowledge->>Discovery: Publish exact sealed generation\n    User->>Knowledge: Reload scoped readiness"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Retire a Stalled Publication",
          "anchor": "copilotKnowledgeGenerationRecovery-4-retire-a-stalled-publication"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Inspect the existing Process attempt and owning runtime. Retirement is a publication fence, not process cancellation or proof of physical quiescence.",
            "Select the independent writer-recovery review for the selected source. The deployment must explicitly enable it and the minimum-age bound must pass.",
            "Check the source and expected chunk count. Cancel if the source or operation is not the intended target; do not submit private tokens manually.",
            "Confirm once. Fresh source policy, routing, permissions and manifest revision must match. The authorization receipt must persist before retirement.",
            "Reload inventory and inspect the maintenance receipt. A missing completion acknowledgement is an unknown outcome, not permission to retry automatically."
          ]
        },
        {
          "kind": "paragraph",
          "text": "Retirement prevents a guarded worker from obtaining another write claim. A write already dispatched can still finish. Its original confirmed completion is recorded even after retirement, but the worker cannot adopt another pending generation or resume dispatch. The previously published generation is unchanged."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Review Obsolete Cleanup",
          "anchor": "copilotKnowledgeGenerationRecovery-5-review-obsolete-cleanup"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Reload the source after retirement or a successful refresh with cleanup debt.",
            "Select **Review cleanup**. A currently pending generation blocks the reviewed cleanup journey. Database and log sources have no static cleanup.",
            "Compare eligible generations with the separate operator-only count. Eligibility comes from Discovery, not from the browser or the age of an operation.",
            "Confirm once only when the eligible count is positive. Every removal is scoped to the exact tenant, owner, index configuration and obsolete generation.",
            "Inspect the acknowledged result and reload inventory. Operator-only debt may remain. Never rerun ingestion just to resolve a cleanup acknowledgement."
          ]
        },
        {
          "kind": "table",
          "headers": [
            "Evidence",
            "Cleanup Eligibility"
          ],
          "rows": [
            [
              "Former completed published generation",
              "Eligible after replacement"
            ],
            [
              "Retired guarded IDLE or SEALED writer",
              "Eligible because no write is outstanding"
            ],
            [
              "Retired guarded WRITING claim",
              "Blocked until original acknowledged completion"
            ],
            [
              "Legacy or unclassified token",
              "Blocked; no retrospective proof is inferred"
            ],
            [
              "Lost write-claim or physical response",
              "Blocked; elapsed time is not completion"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Authorization and completion receipts are separate. The maintenance-history panel requires its own read grant and remains a read even when write gates are disabled. A receipt that authorized cleanup does not prove deletion completed. Search-provider timeout, conflicts, malformed counts or negative acknowledgement preserve uncertainty and do not trigger an automatic retry."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Retire a Dedicated Legacy Index",
          "anchor": "copilotKnowledgeGenerationRecovery-6-retire-a-dedicated-legacy-index"
        },
        {
          "kind": "paragraph",
          "text": "Legacy retirement is separate from abandoning one guarded writer. It places a provider write barrier on an entire old physical index after verifying replacement generations in a different index. Elasticsearch's modern promise-based client is the supported native provider. The existing nSearch connection is reused."
        },
        {
          "kind": "paragraph",
          "text": "This is **retirement with retained data, not physical cleanup**. Unknown legacy tokens remain ineligible for generation deletion. The workflow never deletes or recreates the index, removes a block, alters search roles, cancels workers or copies unscanned legacy chunks. Retaining the blocked index prevents ordinary old writes from automatically creating it again. Physical erasure uses the separate qualified workflow below; retirement never implicitly authorizes deletion."
        },
        {
          "kind": "heading",
          "level": 3,
          "text": "Administrator Setup",
          "anchor": "copilotKnowledgeGenerationRecovery-7-administrator-setup"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Provision private `discoveryIndexRetirementReceipt`, its unique `code` index and generated services with `DURABLE_JOURNAL` persistence. Keep generic CRUD, search, events and caches disabled.",
            "Keep the old logical nSearch binding registered. Its `indexDef.retirement` must declare `dedicated: true`, `immutablePhysicalName: true`, `ownerType: 'COPILOT_KNOWLEDGE'`, and exact `tenantCode` and `enterpriseCode`. These are deployment contracts, not inferred facts. The index administrator must establish exclusive ownership and prevent deletion/recreation, alias changes or name reuse during and after retirement. Shared indexes, aliases, data streams and wildcard names are rejected.",
            "Provision a separate replacement logical/physical index through nSearch. Repoint the existing Knowledge ingestion/retrieval binding and refresh all intended static sources through recorded refresh. A current policy, sealed generation, exact physical count and stable manifest revision are required.",
            "Configure `copilot.knowledge.legacyMigration.plans` in the owning runtime layer. Each stable plan code defines `label`, exact `tenantCode`, `enterpriseCode`, `legacyIndexName` and one to 100 unique `sourceCodes`. Include every intended replacement. Exclusions remain explicit policy decisions; an old index cannot reveal every historical writer or reconstruct deployment topology.",
            "Grant `copilot.knowledge.migration.read` separately from `copilot.knowledge.migration.execute`, alongside current source-management and source-read permissions. The operator must be authorized for every source. Hidden plans do not disclose labels or source counts.",
            "Before review, qualify private request capture on each runtime serving the employee command, the Discovery physical command or the Knowledge authority callback. The operator must attest that capture is disabled. Unqualified receivers refuse the request before parsing the credential. Verify whole-index barriers and missing shard acknowledgements in isolation before enabling copilot.knowledge.legacyMigration.enabled. It defaults to false and plans default to empty. Keep provider credentials in their provider owner."
          ]
        },
        {
          "kind": "table",
          "headers": [
            "Configuration",
            "Purpose"
          ],
          "rows": [
            [
              "`legacyMigration.enabled`",
              "Admits new reviews and retirement commands"
            ],
            [
              "`legacyMigration.plans.<code>`",
              "Server-owned exact scope, old logical binding and replacement sources"
            ],
            [
              "`legacyMigration.presentation`",
              "Labels, impact notice and retained/uncertain-result copy"
            ],
            [
              "`indexDef.retirement`",
              "nSearch-owned dedicated, immutable physical-index qualification"
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 3,
          "text": "Business and Operator Steps",
          "anchor": "copilotKnowledgeGenerationRecovery-8-business-and-operator-steps"
        },
        {
          "kind": "paragraph",
          "text": "Before starting, sign in to the selected local or deployed Axis environment and open Copilot Workspace. Knowledge Studio is separately permissioned: workspace access alone does not grant knowledge access or migration authority. A hidden Knowledge Studio entry is not evidence of an empty index or completed migration. Use the existing Profile access-management process to assign the intended operator's scoped grants, then sign in again and refresh module discovery. Do not automatically grant permanent removal to every administrator."
        },
        {
          "kind": "paragraph",
          "text": "If Workspace fails with a confirmation/action lookup error, rebuild the selected backend from the corrected Copilot route declarations. Route names must be unique across the entire module; groups do not isolate repeated names such as `get`. The registered-route regression exercises each HTTP path with its intended operation, permission and privacy metadata, including the erasure endpoints."
        },
        {
          "kind": "ordered-list",
          "items": [
            "Open **AI & Copilot > Knowledge Studio**. Fully authorized plans appear beneath the source workspace.",
            "Select **Review replacement** on the intended plan. This performs reads only.",
            "Review the verified source count and whole-index impact notice. Cancel if the plan is wrong. Physical names, UUIDs and provider credentials stay private.",
            "Select **Retire legacy writes** once. Current source/routing checks run again, then a unique durable original claim precedes one provider barrier with transport retries disabled. Completion requires positive index/shard evidence followed by an exact-UUID blocked readback.",
            "Read the result. **Retired** means the barrier was acknowledged and remains present at inspection. It is not a physical-erasure report or a current replacement-readiness lease. Legacy bytes remain.",
            "After a timeout, select **Inspect original retirement**. Reads remain available with new mutation disabled. Missing or STARTED receipts remain uncertain even when current metadata says blocked. Metadata alone cannot reconstruct whether the original barrier acknowledged completion of in-flight writes.",
            "Escalate uncertainty to the index operator. Never clear receipts, replace UUIDs, repeat the command, or change actors to bypass the unique claim. A lost response after durable completion can be recovered by inspection without another barrier."
          ]
        },
        {
          "kind": "code",
          "language": "text",
          "text": "source authority + replacement generation/count\n                       |\n                exact reviewed fingerprint\n                       |\n              unique durable original claim\n                       |\n           nSearch whole-index write barrier (once)\n                       |\n       shard acknowledgement + same UUID blocked readback\n                       |\n          original receipt RETIRED; old data RETAINED"
        },
        {
          "kind": "paragraph",
          "text": "Private POST APIs are `/knowledge/migrations/:migrationCode/preview`, `/retire` and `/inspect` under the Copilot API base. Preview and inspect accept `{}`. Retire accepts exactly `{ confirmed: true, reviewDigest }`. Results explicitly include `retainedLegacyData: true` and `physicalCleanupComplete: false`. See the [Elasticsearch add-index-block contract](https://www.elastic.co/docs/api/doc/elasticsearch/operation/operation-indices-add-block) for native acknowledgement semantics. Custom providers must implement equivalent qualification through nSearch, not optimistic success in Copilot."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Permanently Remove a Retired Index",
          "anchor": "copilotKnowledgeGenerationRecovery-9-permanently-remove-a-retired-index"
        },
        {
          "kind": "paragraph",
          "text": "This is a separate irreversible operation. The implementation supports dedicated indexes with an explicitly complete **API-key-only historical writer inventory**. Unknown writers, password-based/mixed credentials, shared indexes and deployments without security are not qualified. Do not declare the inventory complete merely to make the command available. The index administrator must verify it against deployment/credential records and exclude concurrent manual recreation/name reuse."
        },
        {
          "kind": "paragraph",
          "text": "Here, physical cleanup means removal of the live index through the provider API. It does not certify disk sanitization, removal from snapshots/backups, or expiry of independently retained audit records. Apply the relevant storage-retention process separately; `ERASED` is not a claim of forensic or backup erasure."
        },
        {
          "kind": "heading",
          "level": 3,
          "text": "Operator Prerequisites",
          "anchor": "copilotKnowledgeGenerationRecovery-10-operator-prerequisites"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Complete the acknowledged retirement above. A STARTED or uncertain barrier does not qualify, even when current metadata shows a write block.",
            "Have the credential owner invalidate every historical writer API key through its normal approved security process. Copilot does not revoke or change keys. The provider must still return each exact key with `invalidated: true`; missing/expired-only keys do not count as revocation evidence. Retention of invalidated keys is bounded by Elasticsearch, so qualify before that evidence expires. See [Elastic API-key invalidation](https://www.elastic.co/guide/en/elasticsearch/reference/current/security-api-invalidate-api-key.html).",
            "Configure the existing nSearch model's `indexDef.retirement.erasure` in its owning deployment layer, using IDs only, never API-key secrets:"
          ]
        },
        {
          "kind": "code",
          "language": "js",
          "text": "   erasure: {\n     writerInventoryComplete: true,\n     writerCredentialMode: \"API_KEY_ONLY\",\n     writerApiKeyIds: [\"historical_writer_key_id\"]\n   }"
        },
        {
          "kind": "paragraph",
          "text": "One to 100 unique exact IDs are accepted. The declared list must be exhaustive; this is a deployment qualification, not automatic discovery of historical users."
        },
        {
          "kind": "ordered-list",
          "items": [
            "The effective cluster `action.auto_create_index` must be `false`. The provider checks transient, persistent and default precedence without changing settings. This conservative supported profile prevents ordinary automatic recreation; it does not prevent an administrator from explicitly creating a new index. Keep immutable-name ownership in force throughout the migration. See [Elastic index management settings](https://www.elastic.co/docs/reference/elasticsearch/configuration-reference/index-management-settings).",
            "Keep the original private Discovery receipt and its unique index. Adopt the optional `erasure` field through the normal schema build/deployment lifecycle. Never remove this receipt or reset its erasure claim to retry a command.",
            "Grant `copilot.knowledge.migration.erase` separately, alongside existing migration read/execute and current source permissions. Explicitly enable `copilot.knowledge.legacyMigration.erasureEnabled` and the existing migration gate only after qualification. Both default disabled. Enabling a flag does not qualify the provider or grant any user access."
          ]
        },
        {
          "kind": "heading",
          "level": 3,
          "text": "Business User Steps",
          "anchor": "copilotKnowledgeGenerationRecovery-11-business-user-steps"
        },
        {
          "kind": "ordered-list",
          "items": [
            "In **Knowledge Studio**, find the configured migration plan's permanent-removal section. Check that the source migration and retirement have been completed.",
            "Select **Review permanent removal**. No deletion occurs. Copilot verifies current source authority, replacements, original UUID and provider writer evidence.",
            "Read the irreversible-impact notice and verified source count. Cancel if this is not the intended migration. Index names, keys and receipt identities remain backend-private.",
            "Select **Permanently remove legacy index** once. The original retirement receipt is conditionally claimed before one exact native deletion. Current scope and replacement checks run again; transport retries remain disabled.",
            "`ERASED` requires native positive acknowledgement, exact absence and durable original completion. A timeout or `OUTCOME_UNKNOWN` never authorizes another delete. Select **Inspect original removal** instead.",
            "Inspection remains available with write gates off. Lost response after durable completion can show ERASED. Missing acknowledgement before completion remains unknown even if bytes are absent; contact the owner rather than clearing the claim. A recreated index with a different UUID is rejected, never deleted."
          ]
        },
        {
          "kind": "paragraph",
          "text": "The following captures show the actual Axis component with synthetic owner responses, not a signed-in runtime or proof that any live index was erased."
        },
        {
          "kind": "image",
          "alt": "Desktop permanent-removal review",
          "title": "Desktop permanent-removal review",
          "mediaCode": "nodicsDocsImage_91cc1b69cb5d6ebeb913567a"
        },
        {
          "kind": "image",
          "alt": "Mobile original-removal result",
          "title": "Mobile original-removal result",
          "mediaCode": "nodicsDocsImage_dbc7b15d00f19bf72e35eed1"
        },
        {
          "kind": "code",
          "language": "text",
          "text": "acknowledged retirement + complete revoked writer inventory + replacements\n                               |\n                     separate reviewed digest\n                               |\n                    durable erasure STARTED CAS\n                               |\n                exact blocked UUID delete, no retry\n                               |\n          native acknowledgement + absence + durable completion\n                               |\n                  original erasure ERASED receipt"
        },
        {
          "kind": "paragraph",
          "text": "Private POST endpoints under the Copilot base: `/knowledge/migrations/:migrationCode/erasure-preview` and `/erasure-inspect` accept `{}`; `/erase` accepts exactly `{ confirmed: true, reviewDigest }`. `ERASED` returns `physicalCleanupComplete: true`, `retainedLegacyData: false`. Unknown erasure returns `physicalCleanupComplete: false`, `retainedLegacyData: null`: it asserts neither retention nor completed removal. Reads never retry deletion."
        },
        {
          "kind": "heading",
          "level": 3,
          "text": "Customization and Failure Cases",
          "anchor": "copilotKnowledgeGenerationRecovery-12-customization-and-failure-cases"
        },
        {
          "kind": "paragraph",
          "text": "Presentation belongs to `legacyMigration.presentation.erase*` in layered properties. Axis renders those labels and the existing one-shot review component. A later nSearch provider can override native qualification/deletion only while preserving exact scope, immutable UUID, fresh guards, no retry and original durable evidence. Do not implement provider calls in Axis or Copilot, or substitute a checkbox for native decommissioning evidence. Test allowed and denied credentials, scope drift, failed claims, lost acknowledgements, competing attempts and restart inspection before admitting another provider or credential mechanism."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Limits and Recovery",
          "anchor": "copilotKnowledgeGenerationRecovery-13-limits-and-recovery"
        },
        {
          "kind": "heading",
          "level": 3,
          "text": "Reproduce Isolated Erasure Qualification",
          "anchor": "copilotKnowledgeGenerationRecovery-14-reproduce-isolated-erasure-qualification"
        },
        {
          "kind": "paragraph",
          "text": "Framework maintainers can run the real-provider acceptance test without changing an existing Elasticsearch cluster or deleting business data. Prerequisites are an installed Elasticsearch distribution with its bundled JDK, the framework's optional Elastic client, and an explicitly selected loopback MongoDB replica set. The tested local combination is Elasticsearch 7.17.4 with the installed 8.x client; this is compatibility evidence for these operations, not a production-version or security-support recommendation."
        },
        {
          "kind": "ordered-list",
          "items": [
            "From the framework repository, select the installed distribution's absolute home and the loopback replica-set URI. Do not supply a business database name.",
            "Run the opt-in test:"
          ]
        },
        {
          "kind": "code",
          "language": "bash",
          "text": "   NODICS_ERASURE_LIVE=1 \\\n   NODICS_ERASURE_ES_HOME=/absolute/path/to/elasticsearch \\\n   NODICS_ERASURE_MONGO_URI='mongodb://127.0.0.1:27017/?replicaSet=yourReplicaSet' \\\n   node --test nodics.discovery/modules/discoveryPublication/test/discoveryErasure.live.test.js"
        },
        {
          "kind": "ordered-list",
          "items": [
            "The fixture starts a separate loopback-only secured Elastic node on ephemeral ports, with generated credentials and its own data/configuration directories. It uses HTTP only on loopback for disposable test credentials; it does not validate production TLS. Shared Elasticsearch configuration is never altered.",
            "MongoDB's provider fixture creates a random `nodics_erasure_test_*` database, installs the private receipt's unique identity index and uses the actual generated save/read/update initializers and provider model. Receipt writes request majority+journal acknowledgement and reads use primary-majority state.",
            "Verify every scenario passes: live writer rejection, key invalidation and denied subsequent write, acknowledged retirement/removal, concurrent claim exclusion, lost claim/delete/completion responses, changed UUID rejection and original evidence in a fresh Node process. The fresh inspection process has no inherited in-memory receipt state and cannot write through its journal.",
            "Normal completion stops the owned node and removes its generated directories and disposable database. An externally killed test may require operator cleanup of its exact owned resources; never sweep shared data by wildcard."
          ]
        },
        {
          "kind": "paragraph",
          "text": "This runner does not authenticate a Profile employee or exercise signed-in Axis. Its domain authorization callbacks are explicit test declarations, and replacement evidence uses disposable provider counts/UUIDs, not a real customer's source publication. Customer source completeness, exhaustive historical writers, deployment grants/gates and signed-in acceptance must still be qualified before using the feature on an existing index. Unit tests additionally exercise Copilot source/grant and review binding through the actual durable-update initializer."
        },
        {
          "kind": "paragraph",
          "text": "The generated persistence regression is important: embedded-object or `$exists` predicates are rejected by the durable journal contract. Erasure uses null/scalar predicates, and retirement isolates its insert payload from provider-added `_id`."
        },
        {
          "kind": "heading",
          "level": 3,
          "text": "Authenticated Runtime and Axis Component Qualification",
          "anchor": "copilotKnowledgeGenerationRecovery-15-authenticated-runtime-and-axis-component-qualification"
        },
        {
          "kind": "paragraph",
          "text": "A second, stronger local workflow now exercises actual Profile employees, registered Copilot HTTP endpoints, current source policy, generated-schema publication and a complete runtime restart. Its detailed contributor guide is `copilotKnowledge/llm/examples/authenticated-erasure-acceptance.md`."
        },
        {
          "kind": "ordered-list",
          "items": [
            "Select an installed secured-provider distribution and loopback MongoDB replica set using the same explicit fixture variables described above. Add `NODICS_COPILOT_RUNTIME_ACCEPTANCE=1` and run `node --test nodics.copilot/modules/copilotKnowledge/test/copilotErasureRuntime.live.test.js`.",
            "The fixture creates its own runtime composition, Redis process, database, operator, reader and synthetic source through the framework's normal owners. It must not alter existing administrator grants or shared search settings.",
            "Verify the test acknowledges real source publication before retirement, denies an active writer, revokes only its fixture key, removes once, and recovers the original result after restarting with both write gates disabled.",
            "For browser verification, start Axis independently and use the guide's `runtimeSession.js` coordinator. Open Axis's `/test/assistant/knowledge-migration.live.html` on `127.0.0.1:3100` and sign in with the temporary manifest's credentials. Keep that manifest private.",
            "Use Preview ingestion, Refresh source index and Confirm source refresh. Reload inventory and check published-generation evidence. Review/cancel before explicitly retiring. Confirm removal is unavailable before entering `revoke` in the backend fixture terminal. Obtain a fresh removal review and confirm.",
            "Enter `restart-read-only`, reload, sign in again and inspect original removal. Write controls must be absent while the original ERASED result survives. The reader must not acquire the operator's original result. Enter `close` and await cleanup after capturing sanitized evidence."
          ]
        },
        {
          "kind": "paragraph",
          "text": "The 2026-10-04 browser run used production Axis components and clients, real Profile sessions, MongoDB persistence and an isolated secured Elastic node. The captures below show original inspection after runtime restart, with both gates disabled. The mobile viewport was 390px with no horizontal overflow. These are authenticated component captures, not synthetic responses and not full Axis BackOffice bootstrap/navigation acceptance."
        },
        {
          "kind": "image",
          "alt": "Authenticated component inspection after restart, desktop",
          "title": "Authenticated component inspection after restart, desktop",
          "mediaCode": "nodicsDocsImage_ab6b107350b8b49452ff7188"
        },
        {
          "kind": "image",
          "alt": "Authenticated component inspection after restart, mobile",
          "title": "Authenticated component inspection after restart, mobile",
          "mediaCode": "nodicsDocsImage_aff9774aa47e791b0915e55e"
        },
        {
          "kind": "paragraph",
          "text": "This qualification found three integration contracts worth retaining: nAuth must recognize the three migration permissions without granting them by default; Discovery's two generation slots must accept explicit null values; and startup must register historical retirement bindings without recreating their physical indexes or replacing the active schema's search binding. Retirement success copy describes that historical step; only separate acknowledged removal reports erasure."
        },
        {
          "kind": "paragraph",
          "text": "Expected chunks are bounded to 100,000; obsolete tokens and retained writer evidence are bounded to 100. Reaching the obsolete bound prevents another claim until eligible cleanup is resolved. Do not enlarge these limits to hide a stuck writer. No lease expiry, TTL takeover, caller-supplied index selector or broad source deletion is supported."
        },
        {
          "kind": "paragraph",
          "text": "Recorded manual refresh uses Process-owned history; legacy mode retains bounded synchronous ingestion. History does not backfill old manual or legacy runs. Dedicated legacy retirement and qualified API-key-only erasure have separate provider-backed original evidence. Unknown/mixed historical writers, a barrier whose acknowledgement was never recorded and uncertain erasure cannot be repaired by assuming completion. Provider/source tests are not live deployment acceptance."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customize and Extend Safely",
          "anchor": "copilotKnowledgeGenerationRecovery-16-customize-and-extend-safely"
        },
        {
          "kind": "paragraph",
          "text": "Administrators use existing runtime governance for enablement and source rules. Partner developers can override presentation in their project-owned module's `config/properties.js`, for example:"
        },
        {
          "kind": "code",
          "language": "javascript",
          "text": "module.exports = {\n    copilot: {\n        knowledge: {\n            studio: {\n                presentation: {\n                    progress: 'Confirmed index writes',\n                },\n            },\n        },\n    },\n};"
        },
        {
          "kind": "paragraph",
          "text": "Preserve all sibling defaults through Nodics layering. Axis may customize the typed progress renderer, but cannot change eligibility, produce write proofs, invent grants or hold search credentials. Provider changes remain in the existing Discovery/nSearch owners and must retain exact acknowledgements and scoped removal. No customer module should copy the framework persistence implementation."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common Mistakes",
          "anchor": "copilotKnowledgeGenerationRecovery-17-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Treating all acknowledged chunks as published knowledge: visibility, count and publication still need to succeed after the writer is sealed.",
            "Treating retirement as process cancellation: an already dispatched write can finish and must retain its original claim until acknowledgement.",
            "Clearing private writer fields or retrying after a timeout: both discard the evidence needed to avoid unsafe dispatch or deletion.",
            "Deleting by source name alone: cleanup must use exact recorded generation predicates through Discovery, never a caller-built search query."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "copilotKnowledgeGenerationRecovery-18-verification"
        },
        {
          "kind": "paragraph",
          "text": "The legacy-retirement captures below use the actual Axis panel with synthetic responses only. Its reviewed whole-index impact, explicit retained-data notice, confirmation lock and original inspection were checked at 1280x900 and 390x844. No provider block or deletion was performed during these checks."
        },
        {
          "kind": "image",
          "alt": "Synthetic legacy retirement review on desktop",
          "title": "Synthetic legacy retirement review on desktop",
          "mediaCode": "nodicsDocsImage_8f5462ab0e003398df390590"
        },
        {
          "kind": "image",
          "alt": "Synthetic legacy retirement review on mobile",
          "title": "Synthetic legacy retirement review on mobile",
          "mediaCode": "nodicsDocsImage_84178c7f2e7641296cd71d28"
        },
        {
          "kind": "paragraph",
          "text": "Run `copilotKnowledge/test/copilotKnowledgeMigration.test.js` for actual owner integration with isolated transport/persistence: same-key concurrency, foreign scope, denied grants, incomplete replacements, stale revisions, UUID changes, revocation, partial shard acknowledgements and lost claim/completion responses. Axis migration tests reject foreign or contradictory receipts and never expose another command after a sent retirement. These checks do not qualify a real index, search credential or distributed persistence deployment."
        },
        {
          "kind": "paragraph",
          "text": "The following sanitized Axis captures use the actual Studio renderer with a synthetic generation-status fixture. They show 24 acknowledged writes out of 76, not a real ingestion or signed-in acceptance result. Desktop and 390-pixel mobile checks found no horizontal overflow or browser console errors."
        },
        {
          "kind": "image",
          "alt": "Synthetic Knowledge Studio acknowledged-write progress on desktop",
          "title": "Synthetic Knowledge Studio acknowledged-write progress on desktop",
          "mediaCode": "nodicsDocsImage_5fa68e753381183d60be33c0"
        },
        {
          "kind": "image",
          "alt": "Synthetic Knowledge Studio acknowledged-write progress on mobile",
          "title": "Synthetic Knowledge Studio acknowledged-write progress on mobile",
          "mediaCode": "nodicsDocsImage_e49d2214c5ed59384fb0f7e6"
        },
        {
          "kind": "paragraph",
          "text": "Framework maintainers and AI tools run Discovery generation tests, Knowledge publication/cleanup/writer-recovery tests and Axis Studio tests. Cover retirement before dispatch, retirement during dispatch, original late completion, unknown acknowledgements, negative envelopes, source revocation, stale revision and another source's preservation. Verify desktop/mobile layouts and private-field projection. These local fixtures are not deployed multi-node, signed-in or real index-provider acceptance. Deployment gates remain disabled until qualified."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Visible refresh and source revision changes",
          "anchor": "copilot-knowledge-generation-recovery-search-freshness"
        },
        {
          "kind": "paragraph",
          "text": "A successful write acknowledgement alone does not prove that a search can see the new source. Legacy refresh now awaits the existing Discovery and nSearch visibility acknowledgement before reporting PROJECTED. A missing acknowledgement, failed shard or unavailable provider fails the refresh without automatically replaying writes. Generation-mode publication retains its sealed-writer and exact-count checks."
        },
        {
          "kind": "paragraph",
          "text": "Governed Discovery projections use current index reads by default. Source-policy fingerprints, tenant and channel restrictions, and public Online content digests remain mandatory before and after retrieval. An approved source revision excludes its old chunks until an explicit refresh succeeds. An empty authorized source selection, a stale revision and an unavailable provider are separate states; a count or reachable model is not readiness evidence."
        },
        {
          "kind": "paragraph",
          "text": "An operator can qualify recovery by querying known approved content, changing the reviewed source revision, checking stale exclusion, then refreshing and immediately querying the same words. A foreign tenant must not see the source, and a provider outage must return an unavailable response rather than a guessed answer. Defaults belong to Framework; source selection, exact approved revisions and deployment activation remain governed runtime decisions."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "When an unchanged source can keep its published generation",
          "anchor": "knowledge-generation-reuse"
        },
        {
          "kind": "paragraph",
          "text": "An operator sees the same number of records after correcting a paragraph. The count cannot distinguish the new text from the previous text. Knowledge supplies the current source selection and content evidence. Discovery compares both digests and the expected count with the published generation for the same tenant, logical index, index configuration and source partition. A pending writer requires inspection first. An empty source can have a valid published generation with exactly zero records."
        },
        {
          "kind": "paragraph",
          "text": "If the descriptor matches, Discovery checks the exact physical count, reads the manifest revision again and checks current authority. A lower bound from the search provider is insufficient. A concurrent change invalidates the observation. When evidence is missing or has changed, follow the owner’s refresh path. Check whether the approved revision is visible to the intended reader before relying on a previous result. This read neither claims a writer nor deletes obsolete records."
        },
        {
          "kind": "table",
          "headers": [
            "Refresh evidence",
            "Operator decision"
          ],
          "rows": [
            [
              "The count matches, but the content digest differs",
              "Refresh the approved source. Compare the corrected paragraph with the visible result."
            ],
            [
              "A provider reports at least the expected number",
              "Inspect the provider response. Require an exact count before relying on unchanged evidence."
            ],
            [
              "Another writer appears during inspection",
              "Reload the current generation and progress. Do not publish or retire from the stale observation."
            ],
            [
              "The published source contains zero records",
              "Verify the approved selection is empty and the provider confirms zero. Check source access separately."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "For a guarded refresh, the worker records a claim before each physical write and confirms that specific write before sealing the generation. Retirement prevents the next claim. It cannot cancel a write already sent. Keep a retired writer with an outstanding write out of cleanup until its original completion is confirmed. Use the latest review before deleting any eligible obsolete generation. A provider timeout leaves the result uncertain. Preserve the receipt and inspect the owner’s record before taking another action."
        }
      ],
      "searchText": "# Copilot Knowledge Progress and Recovery\n\nFunctional owner: `nodics.copilot`. Technical owner: `copilotKnowledge`. Discovery owns publication manifests; nSearch owns physical index operations. Process owns execution history and Cronjob owns schedules.\n\n## Business Outcome\n\nKnowledge Studio distinguishes the published knowledge used for answers from a replacement that is still being written. Administrators can inspect progress, retire a stalled publication and review eligible obsolete-index cleanup without rerunning ingestion. These operations do not alter the source repository or business database, invoke a language model, or cancel a provider request.\n\nThe controls require separate permissions and current source visibility. A source hidden by enterprise ceilings, inactive groups or revoked source access is not represented by an anonymous placeholder or hidden-source count.\n\nBeginners should start with the read-only inventory and progress explanation. An operator should qualify persistence and provider behavior before enabling retirement or cleanup; a missing button is not a reason to widen user permissions.\n\n## Before Starting\n\n1. Provision Discovery's private `discoveryGeneration` schema and unique identity index through the normal framework lifecycle. Verify generated persistence supports the private `DURABLE_JOURNAL` protocol with journaled majority writes.\n2. Deploy compatible guarded-write implementations on every ingestion runtime. A mixed deployment is not qualified. Unguarded callers cannot modify a manifest containing guarded writer evidence. Never remove its private writer fields to make an older runtime proceed.\n3. Verify the selected nSearch provider's save, refresh, exact-count search and query-removal acknowledgements. A returned promise is not proof of a write.\n4. Enable `copilot.knowledge.generationPublication.enabled` only through existing runtime configuration governance. It defaults off. Verify source registration, classification, secret inspection and enterprise/group selection first.\n5. Provision the private `copilotKnowledgeMaintenance` receipt schema. Independently grant source management, source read, cleanup and recovery permissions to the intended operators. Installing source code grants no access.\n\nDATABASE and EXTERNAL_LOG sources are live evidence sources, not static index refresh or cleanup targets. Existing unqualified legacy chunks are excluded in generation mode; exclusion is not physical erasure or a completed migration.\n\n## Inspect a Refresh\n\n1. Open **AI & Copilot > Knowledge Studio** and reload the inventory.\n2. Select the authorized source. Review its configured version, includes, exclusions and runtime provenance before preparing another refresh.\n3. Read current index readiness separately from pending-writer progress. A published generation remains selected while a replacement is incomplete, provided the published source policy still matches current policy.\n4. When available, read **Acknowledged chunk writes**, shown as completed writes out of the expected number. Reload inventory for a fresh snapshot.\n5. Use the phase explanation below. Never infer worker termination from age or a lack of progress. An uncertain writer requires inspection before another run.\n\n| Phase | Meaning | What It Does Not Prove |\n| --- | --- | --- |\n| Waiting for the next write | No physical write is currently claimed | The process is alive or the job has finished |\n| Write awaiting acknowledgement | One physical write has a durable claim | The provider committed, failed or stopped |\n| Writes complete; publication verification pending | All expected writes were acknowledged and sealed | Visibility, count verification or publication succeeded |\n| Indexed with durable evidence | Published policy fingerprint and exact index count matched at inspection | Answer quality, immutable readiness or complete source integrity |\n\nThe bar measures acknowledged writes, not overall job completion. Empty sources have zero expected writes and can still publish an empty replacement after exact count verification. Private generation tokens, write claims and index predicates are never browser controls.\n\n```mermaid\nsequenceDiagram\n    participant User as Administrator\n    participant Knowledge as Copilot Knowledge\n    participant Discovery as Discovery Publication\n    participant Search as Discovery Projection and nSearch\n    User->>Knowledge: Preview and explicitly confirm refresh\n    Knowledge->>Knowledge: Read bounded source and inspect secrets\n    Knowledge->>Discovery: Begin private generation\n    loop Each prepared chunk\n        Knowledge->>Discovery: Claim exact write before dispatch\n        Discovery-->>Knowledge: Journaled revision acknowledgement\n        Knowledge->>Search: Write generation-qualified chunk once\n        Search-->>Knowledge: Exact positive acknowledgement\n        Knowledge->>Discovery: Complete original write claim\n    end\n    Knowledge->>Discovery: Seal exact completed count\n    Knowledge->>Search: Refresh visibility and verify exact count\n    Knowledge->>Knowledge: Recheck current authority and policy\n    Knowledge->>Discovery: Publish exact sealed generation\n    User->>Knowledge: Reload scoped readiness\n```\n\n## Retire a Stalled Publication\n\n1. Inspect the existing Process attempt and owning runtime. Retirement is a publication fence, not process cancellation or proof of physical quiescence.\n2. Select the independent writer-recovery review for the selected source. The deployment must explicitly enable it and the minimum-age bound must pass.\n3. Check the source and expected chunk count. Cancel if the source or operation is not the intended target; do not submit private tokens manually.\n4. Confirm once. Fresh source policy, routing, permissions and manifest revision must match. The authorization receipt must persist before retirement.\n5. Reload inventory and inspect the maintenance receipt. A missing completion acknowledgement is an unknown outcome, not permission to retry automatically.\n\nRetirement prevents a guarded worker from obtaining another write claim. A write already dispatched can still finish. Its original confirmed completion is recorded even after retirement, but the worker cannot adopt another pending generation or resume dispatch. The previously published generation is unchanged.\n\n## Review Obsolete Cleanup\n\n1. Reload the source after retirement or a successful refresh with cleanup debt.\n2. Select **Review cleanup**. A currently pending generation blocks the reviewed cleanup journey. Database and log sources have no static cleanup.\n3. Compare eligible generations with the separate operator-only count. Eligibility comes from Discovery, not from the browser or the age of an operation.\n4. Confirm once only when the eligible count is positive. Every removal is scoped to the exact tenant, owner, index configuration and obsolete generation.\n5. Inspect the acknowledged result and reload inventory. Operator-only debt may remain. Never rerun ingestion just to resolve a cleanup acknowledgement.\n\n| Evidence | Cleanup Eligibility |\n| --- | --- |\n| Former completed published generation | Eligible after replacement |\n| Retired guarded IDLE or SEALED writer | Eligible because no write is outstanding |\n| Retired guarded WRITING claim | Blocked until original acknowledged completion |\n| Legacy or unclassified token | Blocked; no retrospective proof is inferred |\n| Lost write-claim or physical response | Blocked; elapsed time is not completion |\n\nAuthorization and completion receipts are separate. The maintenance-history panel requires its own read grant and remains a read even when write gates are disabled. A receipt that authorized cleanup does not prove deletion completed. Search-provider timeout, conflicts, malformed counts or negative acknowledgement preserve uncertainty and do not trigger an automatic retry.\n\n## Retire a Dedicated Legacy Index\n\nLegacy retirement is separate from abandoning one guarded writer. It places a provider write barrier on an entire old physical index after verifying replacement generations in a different index. Elasticsearch's modern promise-based client is the supported native provider. The existing nSearch connection is reused.\n\nThis is **retirement with retained data, not physical cleanup**. Unknown legacy tokens remain ineligible for generation deletion. The workflow never deletes or recreates the index, removes a block, alters search roles, cancels workers or copies unscanned legacy chunks. Retaining the blocked index prevents ordinary old writes from automatically creating it again. Physical erasure uses the separate qualified workflow below; retirement never implicitly authorizes deletion.\n\n### Administrator Setup\n\n1. Provision private `discoveryIndexRetirementReceipt`, its unique `code` index and generated services with `DURABLE_JOURNAL` persistence. Keep generic CRUD, search, events and caches disabled.\n2. Keep the old logical nSearch binding registered. Its `indexDef.retirement` must declare `dedicated: true`, `immutablePhysicalName: true`, `ownerType: 'COPILOT_KNOWLEDGE'`, and exact `tenantCode` and `enterpriseCode`. These are deployment contracts, not inferred facts. The index administrator must establish exclusive ownership and prevent deletion/recreation, alias changes or name reuse during and after retirement. Shared indexes, aliases, data streams and wildcard names are rejected.\n3. Provision a separate replacement logical/physical index through nSearch. Repoint the existing Knowledge ingestion/retrieval binding and refresh all intended static sources through recorded refresh. A current policy, sealed generation, exact physical count and stable manifest revision are required.\n4. Configure `copilot.knowledge.legacyMigration.plans` in the owning runtime layer. Each stable plan code defines `label`, exact `tenantCode`, `enterpriseCode`, `legacyIndexName` and one to 100 unique `sourceCodes`. Include every intended replacement. Exclusions remain explicit policy decisions; an old index cannot reveal every historical writer or reconstruct deployment topology.\n5. Grant `copilot.knowledge.migration.read` separately from `copilot.knowledge.migration.execute`, alongside current source-management and source-read permissions. The operator must be authorized for every source. Hidden plans do not disclose labels or source counts.\n6. Before review, qualify private request capture on each runtime serving the employee command, the Discovery physical command or the Knowledge authority callback. The operator must attest that capture is disabled. Unqualified receivers refuse the request before parsing the credential. Verify whole-index barriers and missing shard acknowledgements in isolation before enabling copilot.knowledge.legacyMigration.enabled. It defaults to false and plans default to empty. Keep provider credentials in their provider owner.\n\n| Configuration | Purpose |\n| --- | --- |\n| `legacyMigration.enabled` | Admits new reviews and retirement commands |\n| `legacyMigration.plans.<code>` | Server-owned exact scope, old logical binding and replacement sources |\n| `legacyMigration.presentation` | Labels, impact notice and retained/uncertain-result copy |\n| `indexDef.retirement` | nSearch-owned dedicated, immutable physical-index qualification |\n\n### Business and Operator Steps\n\nBefore starting, sign in to the selected local or deployed Axis environment and open Copilot Workspace. Knowledge Studio is separately permissioned: workspace access alone does not grant knowledge access or migration authority. A hidden Knowledge Studio entry is not evidence of an empty index or completed migration. Use the existing Profile access-management process to assign the intended operator's scoped grants, then sign in again and refresh module discovery. Do not automatically grant permanent removal to every administrator.\n\nIf Workspace fails with a confirmation/action lookup error, rebuild the selected backend from the corrected Copilot route declarations. Route names must be unique across the entire module; groups do not isolate repeated names such as `get`. The registered-route regression exercises each HTTP path with its intended operation, permission and privacy metadata, including the erasure endpoints.\n\n1. Open **AI & Copilot > Knowledge Studio**. Fully authorized plans appear beneath the source workspace.\n2. Select **Review replacement** on the intended plan. This performs reads only.\n3. Review the verified source count and whole-index impact notice. Cancel if the plan is wrong. Physical names, UUIDs and provider credentials stay private.\n4. Select **Retire legacy writes** once. Current source/routing checks run again, then a unique durable original claim precedes one provider barrier with transport retries disabled. Completion requires positive index/shard evidence followed by an exact-UUID blocked readback.\n5. Read the result. **Retired** means the barrier was acknowledged and remains present at inspection. It is not a physical-erasure report or a current replacement-readiness lease. Legacy bytes remain.\n6. After a timeout, select **Inspect original retirement**. Reads remain available with new mutation disabled. Missing or STARTED receipts remain uncertain even when current metadata says blocked. Metadata alone cannot reconstruct whether the original barrier acknowledged completion of in-flight writes.\n7. Escalate uncertainty to the index operator. Never clear receipts, replace UUIDs, repeat the command, or change actors to bypass the unique claim. A lost response after durable completion can be recovered by inspection without another barrier.\n\n```text\nsource authority + replacement generation/count\n                       |\n                exact reviewed fingerprint\n                       |\n              unique durable original claim\n                       |\n           nSearch whole-index write barrier (once)\n                       |\n       shard acknowledgement + same UUID blocked readback\n                       |\n          original receipt RETIRED; old data RETAINED\n```\n\nPrivate POST APIs are `/knowledge/migrations/:migrationCode/preview`, `/retire` and `/inspect` under the Copilot API base. Preview and inspect accept `{}`. Retire accepts exactly `{ confirmed: true, reviewDigest }`. Results explicitly include `retainedLegacyData: true` and `physicalCleanupComplete: false`. See the [Elasticsearch add-index-block contract](https://www.elastic.co/docs/api/doc/elasticsearch/operation/operation-indices-add-block) for native acknowledgement semantics. Custom providers must implement equivalent qualification through nSearch, not optimistic success in Copilot.\n\n## Permanently Remove a Retired Index\n\nThis is a separate irreversible operation. The implementation supports dedicated indexes with an explicitly complete **API-key-only historical writer inventory**. Unknown writers, password-based/mixed credentials, shared indexes and deployments without security are not qualified. Do not declare the inventory complete merely to make the command available. The index administrator must verify it against deployment/credential records and exclude concurrent manual recreation/name reuse.\n\nHere, physical cleanup means removal of the live index through the provider API. It does not certify disk sanitization, removal from snapshots/backups, or expiry of independently retained audit records. Apply the relevant storage-retention process separately; `ERASED` is not a claim of forensic or backup erasure.\n\n### Operator Prerequisites\n\n1. Complete the acknowledged retirement above. A STARTED or uncertain barrier does not qualify, even when current metadata shows a write block.\n2. Have the credential owner invalidate every historical writer API key through its normal approved security process. Copilot does not revoke or change keys. The provider must still return each exact key with `invalidated: true`; missing/expired-only keys do not count as revocation evidence. Retention of invalidated keys is bounded by Elasticsearch, so qualify before that evidence expires. See [Elastic API-key invalidation](https://www.elastic.co/guide/en/elasticsearch/reference/current/security-api-invalidate-api-key.html).\n3. Configure the existing nSearch model's `indexDef.retirement.erasure` in its owning deployment layer, using IDs only, never API-key secrets:\n\n```js\n   erasure: {\n     writerInventoryComplete: true,\n     writerCredentialMode: \"API_KEY_ONLY\",\n     writerApiKeyIds: [\"historical_writer_key_id\"]\n   }\n```\n\nOne to 100 unique exact IDs are accepted. The declared list must be exhaustive; this is a deployment qualification, not automatic discovery of historical users.\n\n1. The effective cluster `action.auto_create_index` must be `false`. The provider checks transient, persistent and default precedence without changing settings. This conservative supported profile prevents ordinary automatic recreation; it does not prevent an administrator from explicitly creating a new index. Keep immutable-name ownership in force throughout the migration. See [Elastic index management settings](https://www.elastic.co/docs/reference/elasticsearch/configuration-reference/index-management-settings).\n2. Keep the original private Discovery receipt and its unique index. Adopt the optional `erasure` field through the normal schema build/deployment lifecycle. Never remove this receipt or reset its erasure claim to retry a command.\n3. Grant `copilot.knowledge.migration.erase` separately, alongside existing migration read/execute and current source permissions. Explicitly enable `copilot.knowledge.legacyMigration.erasureEnabled` and the existing migration gate only after qualification. Both default disabled. Enabling a flag does not qualify the provider or grant any user access.\n\n### Business User Steps\n\n1. In **Knowledge Studio**, find the configured migration plan's permanent-removal section. Check that the source migration and retirement have been completed.\n2. Select **Review permanent removal**. No deletion occurs. Copilot verifies current source authority, replacements, original UUID and provider writer evidence.\n3. Read the irreversible-impact notice and verified source count. Cancel if this is not the intended migration. Index names, keys and receipt identities remain backend-private.\n4. Select **Permanently remove legacy index** once. The original retirement receipt is conditionally claimed before one exact native deletion. Current scope and replacement checks run again; transport retries remain disabled.\n5. `ERASED` requires native positive acknowledgement, exact absence and durable original completion. A timeout or `OUTCOME_UNKNOWN` never authorizes another delete. Select **Inspect original removal** instead.\n6. Inspection remains available with write gates off. Lost response after durable completion can show ERASED. Missing acknowledgement before completion remains unknown even if bytes are absent; contact the owner rather than clearing the claim. A recreated index with a different UUID is rejected, never deleted.\n\nThe following captures show the actual Axis component with synthetic owner responses, not a signed-in runtime or proof that any live index was erased.\n\n![Desktop permanent-removal review](media:nodicsDocsImage_91cc1b69cb5d6ebeb913567a)\n\n![Mobile original-removal result](media:nodicsDocsImage_dbc7b15d00f19bf72e35eed1)\n\n```text\nacknowledged retirement + complete revoked writer inventory + replacements\n                               |\n                     separate reviewed digest\n                               |\n                    durable erasure STARTED CAS\n                               |\n                exact blocked UUID delete, no retry\n                               |\n          native acknowledgement + absence + durable completion\n                               |\n                  original erasure ERASED receipt\n```\n\nPrivate POST endpoints under the Copilot base: `/knowledge/migrations/:migrationCode/erasure-preview` and `/erasure-inspect` accept `{}`; `/erase` accepts exactly `{ confirmed: true, reviewDigest }`. `ERASED` returns `physicalCleanupComplete: true`, `retainedLegacyData: false`. Unknown erasure returns `physicalCleanupComplete: false`, `retainedLegacyData: null`: it asserts neither retention nor completed removal. Reads never retry deletion.\n\n### Customization and Failure Cases\n\nPresentation belongs to `legacyMigration.presentation.erase*` in layered properties. Axis renders those labels and the existing one-shot review component. A later nSearch provider can override native qualification/deletion only while preserving exact scope, immutable UUID, fresh guards, no retry and original durable evidence. Do not implement provider calls in Axis or Copilot, or substitute a checkbox for native decommissioning evidence. Test allowed and denied credentials, scope drift, failed claims, lost acknowledgements, competing attempts and restart inspection before admitting another provider or credential mechanism.\n\n## Limits and Recovery\n\n### Reproduce Isolated Erasure Qualification\n\nFramework maintainers can run the real-provider acceptance test without changing an existing Elasticsearch cluster or deleting business data. Prerequisites are an installed Elasticsearch distribution with its bundled JDK, the framework's optional Elastic client, and an explicitly selected loopback MongoDB replica set. The tested local combination is Elasticsearch 7.17.4 with the installed 8.x client; this is compatibility evidence for these operations, not a production-version or security-support recommendation.\n\n1. From the framework repository, select the installed distribution's absolute home and the loopback replica-set URI. Do not supply a business database name.\n2. Run the opt-in test:\n\n```bash\n   NODICS_ERASURE_LIVE=1 \\\n   NODICS_ERASURE_ES_HOME=/absolute/path/to/elasticsearch \\\n   NODICS_ERASURE_MONGO_URI='mongodb://127.0.0.1:27017/?replicaSet=yourReplicaSet' \\\n   node --test nodics.discovery/modules/discoveryPublication/test/discoveryErasure.live.test.js\n```\n\n1. The fixture starts a separate loopback-only secured Elastic node on ephemeral ports, with generated credentials and its own data/configuration directories. It uses HTTP only on loopback for disposable test credentials; it does not validate production TLS. Shared Elasticsearch configuration is never altered.\n2. MongoDB's provider fixture creates a random `nodics_erasure_test_*` database, installs the private receipt's unique identity index and uses the actual generated save/read/update initializers and provider model. Receipt writes request majority+journal acknowledgement and reads use primary-majority state.\n3. Verify every scenario passes: live writer rejection, key invalidation and denied subsequent write, acknowledged retirement/removal, concurrent claim exclusion, lost claim/delete/completion responses, changed UUID rejection and original evidence in a fresh Node process. The fresh inspection process has no inherited in-memory receipt state and cannot write through its journal.\n4. Normal completion stops the owned node and removes its generated directories and disposable database. An externally killed test may require operator cleanup of its exact owned resources; never sweep shared data by wildcard.\n\nThis runner does not authenticate a Profile employee or exercise signed-in Axis. Its domain authorization callbacks are explicit test declarations, and replacement evidence uses disposable provider counts/UUIDs, not a real customer's source publication. Customer source completeness, exhaustive historical writers, deployment grants/gates and signed-in acceptance must still be qualified before using the feature on an existing index. Unit tests additionally exercise Copilot source/grant and review binding through the actual durable-update initializer.\n\nThe generated persistence regression is important: embedded-object or `$exists` predicates are rejected by the durable journal contract. Erasure uses null/scalar predicates, and retirement isolates its insert payload from provider-added `_id`.\n\n### Authenticated Runtime and Axis Component Qualification\n\nA second, stronger local workflow now exercises actual Profile employees, registered Copilot HTTP endpoints, current source policy, generated-schema publication and a complete runtime restart. Its detailed contributor guide is `copilotKnowledge/llm/examples/authenticated-erasure-acceptance.md`.\n\n1. Select an installed secured-provider distribution and loopback MongoDB replica set using the same explicit fixture variables described above. Add `NODICS_COPILOT_RUNTIME_ACCEPTANCE=1` and run `node --test nodics.copilot/modules/copilotKnowledge/test/copilotErasureRuntime.live.test.js`.\n2. The fixture creates its own runtime composition, Redis process, database, operator, reader and synthetic source through the framework's normal owners. It must not alter existing administrator grants or shared search settings.\n3. Verify the test acknowledges real source publication before retirement, denies an active writer, revokes only its fixture key, removes once, and recovers the original result after restarting with both write gates disabled.\n4. For browser verification, start Axis independently and use the guide's `runtimeSession.js` coordinator. Open Axis's `/test/assistant/knowledge-migration.live.html` on `127.0.0.1:3100` and sign in with the temporary manifest's credentials. Keep that manifest private.\n5. Use Preview ingestion, Refresh source index and Confirm source refresh. Reload inventory and check published-generation evidence. Review/cancel before explicitly retiring. Confirm removal is unavailable before entering `revoke` in the backend fixture terminal. Obtain a fresh removal review and confirm.\n6. Enter `restart-read-only`, reload, sign in again and inspect original removal. Write controls must be absent while the original ERASED result survives. The reader must not acquire the operator's original result. Enter `close` and await cleanup after capturing sanitized evidence.\n\nThe 2026-10-04 browser run used production Axis components and clients, real Profile sessions, MongoDB persistence and an isolated secured Elastic node. The captures below show original inspection after runtime restart, with both gates disabled. The mobile viewport was 390px with no horizontal overflow. These are authenticated component captures, not synthetic responses and not full Axis BackOffice bootstrap/navigation acceptance.\n\n![Authenticated component inspection after restart, desktop](media:nodicsDocsImage_ab6b107350b8b49452ff7188)\n\n![Authenticated component inspection after restart, mobile](media:nodicsDocsImage_aff9774aa47e791b0915e55e)\n\nThis qualification found three integration contracts worth retaining: nAuth must recognize the three migration permissions without granting them by default; Discovery's two generation slots must accept explicit null values; and startup must register historical retirement bindings without recreating their physical indexes or replacing the active schema's search binding. Retirement success copy describes that historical step; only separate acknowledged removal reports erasure.\n\nExpected chunks are bounded to 100,000; obsolete tokens and retained writer evidence are bounded to 100. Reaching the obsolete bound prevents another claim until eligible cleanup is resolved. Do not enlarge these limits to hide a stuck writer. No lease expiry, TTL takeover, caller-supplied index selector or broad source deletion is supported.\n\nRecorded manual refresh uses Process-owned history; legacy mode retains bounded synchronous ingestion. History does not backfill old manual or legacy runs. Dedicated legacy retirement and qualified API-key-only erasure have separate provider-backed original evidence. Unknown/mixed historical writers, a barrier whose acknowledgement was never recorded and uncertain erasure cannot be repaired by assuming completion. Provider/source tests are not live deployment acceptance.\n\n## Customize and Extend Safely\n\nAdministrators use existing runtime governance for enablement and source rules. Partner developers can override presentation in their project-owned module's `config/properties.js`, for example:\n\n```javascript\nmodule.exports = {\n    copilot: {\n        knowledge: {\n            studio: {\n                presentation: {\n                    progress: 'Confirmed index writes',\n                },\n            },\n        },\n    },\n};\n```\n\nPreserve all sibling defaults through Nodics layering. Axis may customize the typed progress renderer, but cannot change eligibility, produce write proofs, invent grants or hold search credentials. Provider changes remain in the existing Discovery/nSearch owners and must retain exact acknowledgements and scoped removal. No customer module should copy the framework persistence implementation.\n\n## Common Mistakes\n\n- Treating all acknowledged chunks as published knowledge: visibility, count and publication still need to succeed after the writer is sealed.\n- Treating retirement as process cancellation: an already dispatched write can finish and must retain its original claim until acknowledgement.\n- Clearing private writer fields or retrying after a timeout: both discard the evidence needed to avoid unsafe dispatch or deletion.\n- Deleting by source name alone: cleanup must use exact recorded generation predicates through Discovery, never a caller-built search query.\n\n## Verification\n\nThe legacy-retirement captures below use the actual Axis panel with synthetic responses only. Its reviewed whole-index impact, explicit retained-data notice, confirmation lock and original inspection were checked at 1280x900 and 390x844. No provider block or deletion was performed during these checks.\n\n![Synthetic legacy retirement review on desktop](media:nodicsDocsImage_8f5462ab0e003398df390590)\n\n![Synthetic legacy retirement review on mobile](media:nodicsDocsImage_84178c7f2e7641296cd71d28)\n\nRun `copilotKnowledge/test/copilotKnowledgeMigration.test.js` for actual owner integration with isolated transport/persistence: same-key concurrency, foreign scope, denied grants, incomplete replacements, stale revisions, UUID changes, revocation, partial shard acknowledgements and lost claim/completion responses. Axis migration tests reject foreign or contradictory receipts and never expose another command after a sent retirement. These checks do not qualify a real index, search credential or distributed persistence deployment.\n\nThe following sanitized Axis captures use the actual Studio renderer with a synthetic generation-status fixture. They show 24 acknowledged writes out of 76, not a real ingestion or signed-in acceptance result. Desktop and 390-pixel mobile checks found no horizontal overflow or browser console errors.\n\n![Synthetic Knowledge Studio acknowledged-write progress on desktop](media:nodicsDocsImage_5fa68e753381183d60be33c0)\n\n![Synthetic Knowledge Studio acknowledged-write progress on mobile](media:nodicsDocsImage_e49d2214c5ed59384fb0f7e6)\n\nFramework maintainers and AI tools run Discovery generation tests, Knowledge publication/cleanup/writer-recovery tests and Axis Studio tests. Cover retirement before dispatch, retirement during dispatch, original late completion, unknown acknowledgements, negative envelopes, source revocation, stale revision and another source's preservation. Verify desktop/mobile layouts and private-field projection. These local fixtures are not deployed multi-node, signed-in or real index-provider acceptance. Deployment gates remain disabled until qualified.\n\n## Visible refresh and source revision changes\n\nA successful write acknowledgement alone does not prove that a search can see the new source. Legacy refresh now awaits the existing Discovery and nSearch visibility acknowledgement before reporting PROJECTED. A missing acknowledgement, failed shard or unavailable provider fails the refresh without automatically replaying writes. Generation-mode publication retains its sealed-writer and exact-count checks.\n\nGoverned Discovery projections use current index reads by default. Source-policy fingerprints, tenant and channel restrictions, and public Online content digests remain mandatory before and after retrieval. An approved source revision excludes its old chunks until an explicit refresh succeeds. An empty authorized source selection, a stale revision and an unavailable provider are separate states; a count or reachable model is not readiness evidence.\n\nAn operator can qualify recovery by querying known approved content, changing the reviewed source revision, checking stale exclusion, then refreshing and immediately querying the same words. A foreign tenant must not see the source, and a provider outage must return an unavailable response rather than a guessed answer. Defaults belong to Framework; source selection, exact approved revisions and deployment activation remain governed runtime decisions.\n\n## When an unchanged source can keep its published generation\n\nAn operator sees the same number of records after correcting a paragraph. The count cannot distinguish the new text from the previous text. Knowledge supplies the current source selection and content evidence. Discovery compares both digests and the expected count with the published generation for the same tenant, logical index, index configuration and source partition. A pending writer requires inspection first. An empty source can have a valid published generation with exactly zero records.\n\nIf the descriptor matches, Discovery checks the exact physical count, reads the manifest revision again and checks current authority. A lower bound from the search provider is insufficient. A concurrent change invalidates the observation. When evidence is missing or has changed, follow the owner’s refresh path. Check whether the approved revision is visible to the intended reader before relying on a previous result. This read neither claims a writer nor deletes obsolete records.\n\n| Refresh evidence | Operator decision |\n| --- | --- |\n| The count matches, but the content digest differs | Refresh the approved source. Compare the corrected paragraph with the visible result. |\n| A provider reports at least the expected number | Inspect the provider response. Require an exact count before relying on unchanged evidence. |\n| Another writer appears during inspection | Reload the current generation and progress. Do not publish or retire from the stale observation. |\n| The published source contains zero records | Verify the approved selection is empty and the provider confirms zero. Check source access separately. |\n\nFor a guarded refresh, the worker records a claim before each physical write and confirms that specific write before sealing the generation. Retirement prevents the next claim. It cannot cancel a write already sent. Keep a retired writer with an outstanding write out of cleanup until its original completion is confirmed. Use the latest review before deleting any eligible obsolete generation. A provider timeout leaves the result uncertain. Preserve the receipt and inspect the owner’s record before taking another action.\n",
      "previous": {
        "title": "Inactive Process Schedule Drafts",
        "route": "/docs/framework/cron/inactive-schedule-drafts"
      },
      "next": {
        "title": "Copilot Conversation Retention and Recovery",
        "route": "/docs/framework/copilot/retention-lifecycle"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.copilot",
        "technicalModule": "copilotKnowledge",
        "owner": "copilotKnowledge",
        "sourcePath": "data/docs-v001/records/documentation/copilotKnowledgeDocumentationRelease004ComponentData.js",
        "path": "data/docs-v001/records/documentation/copilotKnowledgeDocumentationRelease004ComponentData.js",
        "wordCount": 4432,
        "checksum": "f6fe109c92d55616a4e92dde446436891bdc086816adab475a392288f7d182ea"
      },
      "slug": "copilot-knowledge-generation-recovery",
      "locale": "en",
      "navigationGroup": "AI Copilot",
      "navigationGroupCode": "ai-copilot",
      "navigationGroupOrder": 20,
      "navigationOrder": 20,
      "references": [
        {
          "documentId": "copilot.retention-lifecycle",
          "owner": "copilotConversation"
        },
        {
          "documentId": "cron.operations",
          "owner": "cronjob"
        }
      ],
      "sourceCoverage": [
        {
          "modulePath": "../../../nodics.discovery/modules/discoveryPublication",
          "implementationState": "IMPLEMENTED",
          "anchors": [
            "copilotKnowledgeGenerationRecovery-3-inspect-a-refresh",
            "copilotKnowledgeGenerationRecovery-4-retire-a-stalled-publication",
            "copilotKnowledgeGenerationRecovery-5-review-obsolete-cleanup",
            "copilotKnowledgeGenerationRecovery-6-retire-a-dedicated-legacy-index",
            "copilot-knowledge-generation-recovery-search-freshness",
            "knowledge-generation-reuse"
          ],
          "evidence": [
            "../../../nodics.discovery/modules/discoveryPublication/src/service/defaultDiscoveryGenerationPublicationService.js",
            "../../../nodics.discovery/modules/discoveryPublication/src/service/defaultDiscoveryIndexRetirementService.js",
            "../../../nodics.discovery/modules/discoveryPublication/test/discoveryGenerationPublication.test.js"
          ]
        }
      ]
    },
    "active": true
  }
};
