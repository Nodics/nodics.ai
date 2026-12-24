/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nms/data/docs-v001/records/documentation/nmsDocumentationRelease006ComponentData
 * @owner nms
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Canonical module-owned documentation CMS component records. */
module.exports = {
  "record0": {
    "code": "nodicsDocsComponentfoundationNmsRuntimeMonitoring",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "foundation.nms-runtime-monitoring",
      "title": "NMS Runtime Monitoring",
      "route": "/docs/framework/foundation-nms-runtime-monitoring",
      "section": "operations-monitoring-and-recovery",
      "sectionTitle": "Operations, Monitoring, and Recovery",
      "group": "operations-monitoring-and-recovery",
      "groupTitle": "Operations, Monitoring, and Recovery",
      "parentId": "operations-monitoring-and-recovery",
      "hierarchyPath": [
        "Operations, Monitoring, and Recovery",
        "NMS Runtime Monitoring"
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
      "businessAudience": [
        "business user",
        "administrator",
        "implementation partner"
      ],
      "technicalAudience": [
        "architect",
        "developer",
        "operator",
        "qa engineer",
        "ai tool"
      ],
      "summary": "How NMS captures node health, runtime roles, responsibility, capability state, degraded conditions, and operator recovery evidence.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.6",
      "maturityState": "operational",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "framework.devops-runtime",
        "framework.local-verification-checklist",
        "process.runtime-lifecycle"
      ],
      "sourceEvidence": [
        "../../../nodics.docs/data/manifest.json",
        "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        "package.json",
        "src/schemas",
        "src/service",
        "src/service/node/defaultNodeManagerService.js",
        "src/service/config/defaultNodeConfigurationService.js",
        "src/service/node/defaultNodeUpHandlerService.js",
        "src/service/node/defaultNodeDownHandlerService.js",
        "test/nodeMonitoringRoutes.test.js"
      ],
      "visualRequirements": [
        "diagram",
        "table",
        "troubleshooting-matrix"
      ],
      "searchKeywords": [
        "nms",
        "monitoring",
        "node",
        "runtime-health",
        "operator"
      ],
      "topicKeywords": [
        "Operations, Monitoring, and Recovery",
        "Runtime Health and Support",
        "NMS Runtime Monitoring"
      ],
      "headings": [
        {
          "text": "Source map",
          "anchor": "foundationNmsRuntimeMonitoring-1-source-map",
          "level": 2
        },
        {
          "text": "Monitoring model",
          "anchor": "foundationNmsRuntimeMonitoring-2-monitoring-model",
          "level": 2
        },
        {
          "text": "Health contract",
          "anchor": "foundationNmsRuntimeMonitoring-3-health-contract",
          "level": 2
        },
        {
          "text": "Customization and extension guidance",
          "anchor": "foundationNmsRuntimeMonitoring-4-customization-and-extension-guidance",
          "level": 2
        },
        {
          "text": "Implementation handoff",
          "anchor": "foundationNmsRuntimeMonitoring-5-implementation-handoff",
          "level": 2
        },
        {
          "text": "When a peer stops responding",
          "anchor": "nms-recovery-observation",
          "level": 2
        },
        {
          "text": "Customize and extend safely",
          "anchor": "nms-monitor-extension",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "foundationNmsRuntimeMonitoring-6-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "foundationNmsRuntimeMonitoring-7-verification",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "nNms provides configured peer notification, ping-based node state, responsibility negotiation and node up/down event hooks. Its state is process-local coordination context, not a durable monitoring lake, capability readiness verdict or proven operations dashboard. An active flag means only the current manager's node-state rule; it does not prove required dependencies or business journeys are healthy. For beginners, identify the local node and one configured peer, then follow the configuration and observed-state walkthrough without changing their identities. Compare a ping observation with the runtime's separate readiness evidence. Check which monitor saw the failure before choosing a recovery action. Stopping a check only clears its timer."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Source map",
          "anchor": "foundationNmsRuntimeMonitoring-1-source-map"
        },
        {
          "kind": "paragraph",
          "text": "Developers can trace a failed node from its monitored module through the peer System route and its responsibility receipt. Verify the configured peer connection, original signed runtime identity and node inventory before beginning recovery. The volatile grant and service readiness have separate evidence."
        },
        {
          "kind": "table",
          "headers": [
            "Owner-relative source",
            "Responsibility"
          ],
          "rows": [
            [
              "src/service/node/defaultNodeManagerService.js",
              "notifyNodeStarted, checkActiveNodes/checkActiveNode, requestResponsibility, stopHealthCheck."
            ],
            [
              "src/service/config/defaultNodeConfigurationService.js",
              "module.nms.nodes active/inactive/granted state."
            ],
            [
              "src/router/routers.js; config/properties.js",
              "Secured system routes and disabled-by-default ping configuration."
            ],
            [
              "src/service/node/defaultNodeManagerService.js and Foundation runtime lifecycle",
              "nNms registers a ready and drain contributor. Ready sends enabled peer notifications after listeners start. Drain clears the owned monitoring timers."
            ],
            [
              "Canonical configuration.runtime-behavior-management, framework.devops-runtime, process.runtime-lifecycle",
              "Separate configuration, topology and business execution evidence."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Monitoring model",
          "anchor": "foundationNmsRuntimeMonitoring-2-monitoring-model"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  Config[\"Pingable active router-enabled modules\"] --> Nodes[\"Router server node configuration\"]\n  Nodes --> Notify[\"Peer startup notification\"]\n  Notify --> Checks[\"Periodic ping of eligible peers\"]\n  Checks --> State[\"Volatile module.nms.nodes\"]\n  State --> Events[\"Node up/down owner hooks\"]"
        },
        {
          "kind": "code",
          "language": "js",
          "text": "module.exports = {\n  activateNodePing: true,\n  nodePingTimeout: 10000,\n  nodePingableModules: { cronjob: { enabled: true } }\n};"
        },
        {
          "kind": "paragraph",
          "text": "The selected runtime must load the monitored module, enable its router and declare its peer nodes in the effective deployment. The nNms lifecycle contributor starts peer notification after the runtime listeners are ready. The ready hook returns immediately. Monitoring is disabled by default and requires activateNodePing and a selected module contribution. The nodePingTimeout value is the monitoring interval in milliseconds. Its Framework default is 10000. A selected timer requires a positive integer in the supported Node timer range. An invalid interval fails before scheduling and does not set a separate request or readiness deadline."
        },
        {
          "kind": "paragraph",
          "text": "Consider a monitor on node A checking node B. A missing entry makes B eligible for its first check. A transport outage classified by the shared service client marks B inactive. An authorization refusal or other request failure preserves its previous state. The monitor visits the remaining eligible peers before reporting the first refusal. A later check can probe B again when this monitor recorded the outage against the same state and peer. An inactive entry alone cannot qualify for recovery. Restarting the process clears the observation history."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Health contract",
          "anchor": "foundationNmsRuntimeMonitoring-3-health-contract"
        },
        {
          "kind": "table",
          "headers": [
            "Observation",
            "What the source supports",
            "What it does not establish"
          ],
          "rows": [
            [
              "module.nms.nodes[nodeId].active",
              "updateNodeActive/updateNodeInActive and isNodeActive; absent entry is treated as active.",
              "Last heartbeat timestamp, durable history, required dependency readiness or failover success."
            ],
            [
              "granted/responsibleNode",
              "grantNodeResponsibility records a grant and active:false; manager uses existing request/precedence checks.",
              "Distributed lease, exactly-once business work or ownership of a Cron/Process operation."
            ],
            [
              "nodeUpEvent/nodeDownEvent",
              "State-change handler dispatch to owning reactions.",
              "Installed dashboard, persistent metrics, alerts or BackOffice availability."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Keep nSystem readiness and runtime lifecycle contributors, BackOffice registration/availability, and heavy monitoring/history with their existing owners. Correlate their evidence with selected project/environment/server/node/tenant; do not promote an NMS flag into a combined healthy status."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customization and extension guidance",
          "anchor": "foundationNmsRuntimeMonitoring-4-customization-and-extension-guidance"
        },
        {
          "kind": "paragraph",
          "text": "Customize the existing node up/down handlers and layered ping/module configuration. Keep checks bounded and credentials private; preserve module/router selection and exact peer identity. Dependency, queue, publication and business-health contributors belong to their respective lifecycle/readiness owners, not an invented NMS contributor API. Any operations UI must use a separately implemented secured projection and state its evidence age."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Implementation handoff",
          "anchor": "foundationNmsRuntimeMonitoring-5-implementation-handoff"
        },
        {
          "kind": "table",
          "headers": [
            "Secured system route (POST)",
            "Intended action and recovery boundary"
          ],
          "rows": [
            [
              "/node/active/:nodeId",
              "Announces startup over the authenticated System connection. An incoming announcement cannot release responsibility or establish recovery for a different monitor."
            ],
            [
              "/node/request/responsibility/:nodeId",
              "POST to System on each eligible peer through the monitored module’s configured connection. The receiver verifies the original signed runtime, tenant, enrolled module, server and configured node. A refusal or missing acknowledgement prevents the node-down pipeline."
            ],
            [
              "/node/health/check/stop",
              "Clears the timer held by the routed module on this process. An absent timer is already stopped. Other modules retain their timers and in-flight checks may still finish."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "At startup the local node addresses the existing System activation route on the configured peer for each monitored module. It sends a secured HTTPS POST using its internal bearer credential and the selected node connection. An acknowledgement updates the sender’s in-memory observation for that peer and module. The receiver handles the System node event. These are separate observations. A missing System route, unavailable TLS endpoint or rejected credential does not make the peer active. Later liveness probes use the secured GET ping route of the monitored module. Neither request follows redirects. For responsibility negotiation the sender skips itself, the failed node and peers already marked inactive. Each remaining peer must return SUC_RES_00001 without a conflicting failure. A receiver records only its own in-memory grant. Verify durable work ownership with the business owner before acting on that grant."
        },
        {
          "kind": "paragraph",
          "text": "During an incident, retain the monitored module, peer identity, last sanitized failure and observation time. Inspect the process and dependency owners before restoring activity. The stop operation clears only the routed module’s local timer and can be repeated. Monitoring uses the effective positive nodePingTimeout, which defaults to 10 seconds in the owner configuration. A missing contribution starts no timer. Runtime drain clears every timer owned by this process, including a module removed from the current list. A late activation reply cannot restart monitoring after drain. In-flight work may finish. Stopping observation can leave stale state and does not repair a process or transfer business work."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "When a peer stops responding",
          "anchor": "nms-recovery-observation"
        },
        {
          "kind": "paragraph",
          "text": "Start with the module and the two node identities. A timer on another process has its own observations. Record the time, the selected connection and the sanitized failure category. Compare the result with service readiness and the business owner’s work history before transferring any work. A failed request for one module cannot establish that every service on that host is unavailable."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  A[\"Monitor detects a transport outage\"] --> B[\"Record inactive peer\"]\n  B --> C[\"Request responsibility from eligible peers\"]\n  B --> D[\"Probe the same peer on a later check\"]\n  D --> E{\"Confirmed secure ping?\"}\n  E -->|No| F[\"Keep inactive\"]\n  E -->|Yes| G[\"Await node-up handler and release\"]\n  G -->|Unconfirmed| F\n  G -->|Confirmed| H[\"Return peer to active state\"]"
        },
        {
          "kind": "table",
          "headers": [
            "Observation",
            "What the monitor can conclude",
            "Operator action"
          ],
          "rows": [
            [
              "A peer refuses authorization",
              "The request failed. Its previous state stands.",
              "Verify the signed caller, module and selected connection. Keep existing work assignments."
            ],
            [
              "A peer is down and no independent peer can grant responsibility",
              "Normal takeover cannot proceed.",
              "Inspect the other eligible peers. Never appoint the caller by changing its local state."
            ],
            [
              "A successful ping is followed by a failed release",
              "The peer is reachable. Its return to service is incomplete.",
              "Keep the peer inactive and inspect the original handler failure before retrying."
            ],
            [
              "The monitor restarted",
              "Its local evidence has expired.",
              "Recheck readiness and obtain fresh observations. Consult the business owner for unfinished work."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "The monitor permits one probe in flight per peer object. For a return to service it checks the positive ping receipt, including SUC_SYS_00000, and rejects an error or an inconsistent response code. It binds the original local event to the observed module and endpoints. The listener must consume that event, complete the release and return the successful event acknowledgement. Only then does the monitor restore active state. A copied event or a node announcement cannot stand in for that sequence."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customize and extend safely",
          "anchor": "nms-monitor-extension"
        },
        {
          "kind": "paragraph",
          "text": "For a deployment that needs a slower check, set nodePingTimeout to 30000 in the affected server’s config/properties.js and inherit the remaining settings. This changes the interval to thirty seconds when monitoring is enabled. Check the effective module selection and the peer addresses first. Avoid changing a shared environment when only one server needs this interval. A later module may extend an existing node handler to record a sanitized incident reference. Let the owner finish responsibility handling and propagate any failure before reporting success."
        },
        {
          "kind": "paragraph",
          "text": "Test the change with one refused peer and one reachable peer, then with a classified outage, a repeated unsuccessful probe and a successful probe whose release fails. Confirm the second peer is still checked and responsibility is never granted twice for one observation. Stop monitoring twice for the selected module and verify another module keeps its timer. Remove the override to restore the Framework interval. Keep the separate job record when investigating a task that was already running."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "foundationNmsRuntimeMonitoring-6-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Treating a running process as proof that every capability is healthy.",
            "Showing raw dependency exceptions to business users.",
            "Adding expensive health checks that harm production traffic.",
            "Hiding node responsibility for scheduled jobs.",
            "Failing to carry correlation ids through setup or publication errors."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "foundationNmsRuntimeMonitoring-7-verification"
        },
        {
          "kind": "paragraph",
          "text": "Qualify disabled monitoring, an inactive or routerless module, a previously unknown peer, failed peer contact, competing responsibility and state after restart. Exercise activation on the peer System route, its certificate trust and credentials, plus a ping on the monitored module. Verify the stop operation and repeated timer setup independently from business failover. A positive activation reply or a running interval cannot certify readiness, BackOffice availability or multi-node work ownership."
        }
      ],
      "searchText": "NMS Runtime Monitoring How NMS captures node health, runtime roles, responsibility, capability state, degraded conditions, and operator recovery evidence. # NMS Runtime Monitoring\n\nnNms provides configured peer notification, ping-based node state, responsibility negotiation and node up/down event hooks. Its state is process-local coordination context, not a durable monitoring lake, capability readiness verdict or proven operations dashboard. An active flag means only the current manager's node-state rule; it does not prove required dependencies or business journeys are healthy. For beginners, identify the local node and one configured peer, then follow the configuration and observed-state walkthrough without changing their identities. Compare a ping observation with the runtime's separate readiness evidence. Check which monitor saw the failure before choosing a recovery action. Stopping a check only clears its timer.\n\n## Source map\n\nDevelopers can trace a failed node from its monitored module through the peer System route and its responsibility receipt. Verify the configured peer connection, original signed runtime identity and node inventory before beginning recovery. The volatile grant and service readiness have separate evidence.\n\n| Owner-relative source | Responsibility |\n| --- | --- |\n| src/service/node/defaultNodeManagerService.js | notifyNodeStarted, checkActiveNodes/checkActiveNode, requestResponsibility, stopHealthCheck. |\n| src/service/config/defaultNodeConfigurationService.js | module.nms.nodes active/inactive/granted state. |\n| src/router/routers.js; config/properties.js | Secured system routes and disabled-by-default ping configuration. |\n| src/service/node/defaultNodeManagerService.js and Foundation runtime lifecycle | nNms registers a ready and drain contributor. Ready sends enabled peer notifications after listeners start. Drain clears the owned monitoring timers. |\n| Canonical configuration.runtime-behavior-management, framework.devops-runtime, process.runtime-lifecycle | Separate configuration, topology and business execution evidence. |\n\n## Monitoring model\n\n```mermaid\nflowchart TD\n  Config[\"Pingable active router-enabled modules\"] --> Nodes[\"Router server node configuration\"]\n  Nodes --> Notify[\"Peer startup notification\"]\n  Notify --> Checks[\"Periodic ping of eligible peers\"]\n  Checks --> State[\"Volatile module.nms.nodes\"]\n  State --> Events[\"Node up/down owner hooks\"]\n```\n\n```js\nmodule.exports = {\n  activateNodePing: true,\n  nodePingTimeout: 10000,\n  nodePingableModules: { cronjob: { enabled: true } }\n};\n```\n\nThe selected runtime must load the monitored module, enable its router and declare its peer nodes in the effective deployment. The nNms lifecycle contributor starts peer notification after the runtime listeners are ready. The ready hook returns immediately. Monitoring is disabled by default and requires activateNodePing and a selected module contribution. The nodePingTimeout value is the monitoring interval in milliseconds. Its Framework default is 10000. A selected timer requires a positive integer in the supported Node timer range. An invalid interval fails before scheduling and does not set a separate request or readiness deadline.\n\nConsider a monitor on node A checking node B. A missing entry makes B eligible for its first check. A transport outage classified by the shared service client marks B inactive. An authorization refusal or other request failure preserves its previous state. The monitor visits the remaining eligible peers before reporting the first refusal. A later check can probe B again when this monitor recorded the outage against the same state and peer. An inactive entry alone cannot qualify for recovery. Restarting the process clears the observation history.\n\n## Health contract\n\n| Observation | What the source supports | What it does not establish |\n| --- | --- | --- |\n| module.nms.nodes[nodeId].active | updateNodeActive/updateNodeInActive and isNodeActive; absent entry is treated as active. | Last heartbeat timestamp, durable history, required dependency readiness or failover success. |\n| granted/responsibleNode | grantNodeResponsibility records a grant and active:false; manager uses existing request/precedence checks. | Distributed lease, exactly-once business work or ownership of a Cron/Process operation. |\n| nodeUpEvent/nodeDownEvent | State-change handler dispatch to owning reactions. | Installed dashboard, persistent metrics, alerts or BackOffice availability. |\n\nKeep nSystem readiness and runtime lifecycle contributors, BackOffice registration/availability, and heavy monitoring/history with their existing owners. Correlate their evidence with selected project/environment/server/node/tenant; do not promote an NMS flag into a combined healthy status.\n\n## Customization and extension guidance\n\nCustomize the existing node up/down handlers and layered ping/module configuration. Keep checks bounded and credentials private; preserve module/router selection and exact peer identity. Dependency, queue, publication and business-health contributors belong to their respective lifecycle/readiness owners, not an invented NMS contributor API. Any operations UI must use a separately implemented secured projection and state its evidence age.\n\n## Implementation handoff\n\n| Secured system route (POST) | Intended action and recovery boundary |\n| --- | --- |\n| /node/active/:nodeId | Announces startup over the authenticated System connection. An incoming announcement cannot release responsibility or establish recovery for a different monitor. |\n| /node/request/responsibility/:nodeId | POST to System on each eligible peer through the monitored module’s configured connection. The receiver verifies the original signed runtime, tenant, enrolled module, server and configured node. A refusal or missing acknowledgement prevents the node-down pipeline. |\n| /node/health/check/stop | Clears the timer held by the routed module on this process. An absent timer is already stopped. Other modules retain their timers and in-flight checks may still finish. |\n\nAt startup the local node addresses the existing System activation route on the configured peer for each monitored module. It sends a secured HTTPS POST using its internal bearer credential and the selected node connection. An acknowledgement updates the sender’s in-memory observation for that peer and module. The receiver handles the System node event. These are separate observations. A missing System route, unavailable TLS endpoint or rejected credential does not make the peer active. Later liveness probes use the secured GET ping route of the monitored module. Neither request follows redirects. For responsibility negotiation the sender skips itself, the failed node and peers already marked inactive. Each remaining peer must return SUC_RES_00001 without a conflicting failure. A receiver records only its own in-memory grant. Verify durable work ownership with the business owner before acting on that grant.\n\nDuring an incident, retain the monitored module, peer identity, last sanitized failure and observation time. Inspect the process and dependency owners before restoring activity. The stop operation clears only the routed module’s local timer and can be repeated. Monitoring uses the effective positive nodePingTimeout, which defaults to 10 seconds in the owner configuration. A missing contribution starts no timer. Runtime drain clears every timer owned by this process, including a module removed from the current list. A late activation reply cannot restart monitoring after drain. In-flight work may finish. Stopping observation can leave stale state and does not repair a process or transfer business work.\n\n## When a peer stops responding\n\nStart with the module and the two node identities. A timer on another process has its own observations. Record the time, the selected connection and the sanitized failure category. Compare the result with service readiness and the business owner’s work history before transferring any work. A failed request for one module cannot establish that every service on that host is unavailable.\n\n```mermaid\nflowchart TD\n  A[\"Monitor detects a transport outage\"] --> B[\"Record inactive peer\"]\n  B --> C[\"Request responsibility from eligible peers\"]\n  B --> D[\"Probe the same peer on a later check\"]\n  D --> E{\"Confirmed secure ping?\"}\n  E -->|No| F[\"Keep inactive\"]\n  E -->|Yes| G[\"Await node-up handler and release\"]\n  G -->|Unconfirmed| F\n  G -->|Confirmed| H[\"Return peer to active state\"]\n```\n\n| Observation | What the monitor can conclude | Operator action |\n| --- | --- | --- |\n| A peer refuses authorization | The request failed. Its previous state stands. | Verify the signed caller, module and selected connection. Keep existing work assignments. |\n| A peer is down and no independent peer can grant responsibility | Normal takeover cannot proceed. | Inspect the other eligible peers. Never appoint the caller by changing its local state. |\n| A successful ping is followed by a failed release | The peer is reachable. Its return to service is incomplete. | Keep the peer inactive and inspect the original handler failure before retrying. |\n| The monitor restarted | Its local evidence has expired. | Recheck readiness and obtain fresh observations. Consult the business owner for unfinished work. |\n\nThe monitor permits one probe in flight per peer object. For a return to service it checks the positive ping receipt, including SUC_SYS_00000, and rejects an error or an inconsistent response code. It binds the original local event to the observed module and endpoints. The listener must consume that event, complete the release and return the successful event acknowledgement. Only then does the monitor restore active state. A copied event or a node announcement cannot stand in for that sequence.\n\n## Customize and extend safely\n\nFor a deployment that needs a slower check, set nodePingTimeout to 30000 in the affected server’s config/properties.js and inherit the remaining settings. This changes the interval to thirty seconds when monitoring is enabled. Check the effective module selection and the peer addresses first. Avoid changing a shared environment when only one server needs this interval. A later module may extend an existing node handler to record a sanitized incident reference. Let the owner finish responsibility handling and propagate any failure before reporting success.\n\nTest the change with one refused peer and one reachable peer, then with a classified outage, a repeated unsuccessful probe and a successful probe whose release fails. Confirm the second peer is still checked and responsibility is never granted twice for one observation. Stop monitoring twice for the selected module and verify another module keeps its timer. Remove the override to restore the Framework interval. Keep the separate job record when investigating a task that was already running.\n\n## Common mistakes\n\n- Treating a running process as proof that every capability is healthy.\n- Showing raw dependency exceptions to business users.\n- Adding expensive health checks that harm production traffic.\n- Hiding node responsibility for scheduled jobs.\n- Failing to carry correlation ids through setup or publication errors.\n\n## Verification\n\nQualify disabled monitoring, an inactive or routerless module, a previously unknown peer, failed peer contact, competing responsibility and state after restart. Exercise activation on the peer System route, its certificate trust and credentials, plus a ping on the monitored module. Verify the stop operation and repeated timer setup independently from business failover. A positive activation reply or a running interval cannot certify readiness, BackOffice availability or multi-node work ownership.\n",
      "previous": {
        "title": "Shopping List Commerce Boundary",
        "route": "/docs/framework/commerce-shopping-list-commerce-boundary"
      },
      "next": {
        "title": "Service Runtime and Override Precedence",
        "route": "/docs/framework/foundation-service-runtime-overrides"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.foundation",
        "technicalModule": "nms",
        "owner": "nms",
        "sourcePath": "data/docs-v001/records/documentation/nmsDocumentationRelease006ComponentData.js",
        "path": "data/docs-v001/records/documentation/nmsDocumentationRelease006ComponentData.js",
        "wordCount": 1587,
        "checksum": "618473da60c11ce6e85d6ac0fbe5dd7fef0d7e3f597871af3c9c24d789454135"
      },
      "slug": "foundation-nms-runtime-monitoring",
      "locale": "en",
      "navigationGroup": "Runtime Health and Support",
      "navigationGroupCode": "runtime-health-and-support",
      "navigationGroupOrder": 40,
      "navigationOrder": 10,
      "references": [
        {
          "documentId": "framework.devops-runtime",
          "owner": "nTooling"
        },
        {
          "documentId": "framework.local-verification-checklist",
          "owner": "nTooling"
        },
        {
          "documentId": "process.runtime-lifecycle",
          "owner": "workflow"
        },
        {
          "documentId": "configuration.runtime-behavior-management",
          "owner": "config"
        }
      ],
      "sourceCoverage": [
        {
          "modulePath": ".",
          "implementationState": "IMPLEMENTED",
          "anchors": [
            "foundationNmsRuntimeMonitoring-2-monitoring-model",
            "foundationNmsRuntimeMonitoring-3-health-contract",
            "foundationNmsRuntimeMonitoring-5-implementation-handoff",
            "nms-recovery-observation",
            "nms-monitor-extension"
          ],
          "evidence": [
            "src/service/node/defaultNodeManagerService.js",
            "src/service/config/defaultNodeConfigurationService.js",
            "src/service/node/defaultNodeUpHandlerService.js",
            "src/service/node/defaultNodeDownHandlerService.js",
            "test/nodeMonitoringRoutes.test.js"
          ]
        }
      ]
    },
    "active": true
  }
};
