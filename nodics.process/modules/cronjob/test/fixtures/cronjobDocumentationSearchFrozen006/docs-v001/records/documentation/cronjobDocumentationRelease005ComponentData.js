/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module cronjob/test/fixtures/cronjobDocumentationSearchFrozen006/docs-v001/records/documentation/cronjobDocumentationRelease005ComponentData
 * @description Retains article components, ordered content blocks and their source references for historical publication comparisons.
 * @owner cronjob
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Immutable documentation provenance correction 0.0.3; scheduler execution evidence updated, normal Staged review and Online publication required. */
module.exports = {
  "record0": {
    "code": "nodicsDocsComponentcronInactiveScheduleDrafts",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "cron.inactive-schedule-drafts",
      "title": "Inactive Process Schedule Drafts",
      "route": "/docs/framework/cron/inactive-schedule-drafts",
      "section": "cron-and-scheduled-automation",
      "sectionTitle": "Cron and Scheduled Automation",
      "group": "cron-and-scheduled-automation",
      "groupTitle": "Cron and Scheduled Automation",
      "parentId": "cron-and-scheduled-automation",
      "hierarchyPath": [
        "Cron and Scheduled Automation",
        "Inactive Process Schedule Drafts"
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
      "summary": "Review deployment-approved Process targets, save inactive Cron definitions once, and inspect uncertain saves without replay or activation.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.6",
      "maturityState": "partial",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "cron.operations",
        "process.scheduled-automation",
        "copilot.knowledge-generation-recovery"
      ],
      "sourceEvidence": [
        "src/service/cronjob/defaultCronJobScheduleDraftService.js",
        "test/cronJobScheduleDraft.test.js",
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
        "cron",
        "schedule",
        "draft",
        "copilot",
        "recovery"
      ],
      "topicKeywords": [
        "Cron Operations",
        "Inactive Schedules",
        "Recovery"
      ],
      "headings": [
        {
          "text": "Business Outcome",
          "anchor": "cronInactiveScheduleDrafts-1-business-outcome",
          "level": 2
        },
        {
          "text": "Prepare the Deployment",
          "anchor": "cronInactiveScheduleDrafts-2-prepare-the-deployment",
          "level": 2
        },
        {
          "text": "Create an Inactive Draft",
          "anchor": "cronInactiveScheduleDrafts-3-create-an-inactive-draft",
          "level": 2
        },
        {
          "text": "Prepare a Draft From Knowledge Studio",
          "anchor": "cronInactiveScheduleDrafts-4-prepare-a-draft-from-knowledge-studio",
          "level": 2
        },
        {
          "text": "Recover an Uncertain Save",
          "anchor": "cronInactiveScheduleDrafts-5-recover-an-uncertain-save",
          "level": 2
        },
        {
          "text": "API and Limits",
          "anchor": "cronInactiveScheduleDrafts-6-api-and-limits",
          "level": 2
        },
        {
          "text": "Customize and Extend Safely",
          "anchor": "cronInactiveScheduleDrafts-7-customize-and-extend-safely",
          "level": 2
        },
        {
          "text": "Common Mistakes",
          "anchor": "cronInactiveScheduleDrafts-8-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification and Evidence Boundary",
          "anchor": "cronInactiveScheduleDrafts-9-verification-and-evidence-boundary",
          "level": 2
        },
        {
          "text": "Reviewed Activation and Recovery",
          "anchor": "cronInactiveScheduleDrafts-10-reviewed-activation-and-recovery",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Reviewed activation and original-command recovery are shown below using the real Axis renderer with synthetic responses. These captures do not prove a deployed timer, customer ingestion or multi-node execution. The desktop viewport is 1280x900; mobile is 390x844 with no horizontal overflow."
        },
        {
          "kind": "image",
          "alt": "Reviewed schedule activation",
          "title": "Reviewed schedule activation",
          "mediaCode": "nodicsDocsImage_184c785bf4691137f89888b7"
        },
        {
          "kind": "image",
          "alt": "Mobile schedule activation review",
          "title": "Mobile schedule activation review",
          "mediaCode": "nodicsDocsImage_17dee05ed20cf8f05b7e6da6"
        },
        {
          "kind": "paragraph",
          "text": "Functional owner: `nodics.process`. Cronjob owns the persisted schedule and its runtime lifecycle. Process owns trigger relationships and immutable workflow versions. A Copilot refresh continues to require current Knowledge source access and policy admission at execution time."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business Outcome",
          "anchor": "cronInactiveScheduleDrafts-1-business-outcome"
        },
        {
          "kind": "paragraph",
          "text": "An operator can prepare an approved automation schedule without starting work. The journey separates choosing a target, reviewing the exact schedule and saving an inactive definition. A lost response leads to original-save inspection rather than a second submission. This reduces accidental activation during setup."
        },
        {
          "kind": "paragraph",
          "text": "This is an optional inactive-draft capability, not a complete Copilot scheduling wizard. It does not create or publish a Process workflow/trigger, assign a source, prove provider readiness, enable a scheduler or grant runtime credentials. The existing generic Cron form remains a different operation: saving an active NEW job there can schedule work immediately. Use **Schedule drafts** for this flow."
        },
        {
          "kind": "paragraph",
          "text": "Beginners should complete the review without saving first and ask their Cron operator to explain the selected timing and runtime timezone. Business operators do not need database or scheduler credentials for this journey."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Prepare the Deployment",
          "anchor": "cronInactiveScheduleDrafts-2-prepare-the-deployment"
        },
        {
          "kind": "paragraph",
          "text": "Administrators and implementation partners perform these steps before operators use the form. Installation alone leaves provisioning disabled."
        },
        {
          "kind": "ordered-list",
          "items": [
            "Deploy the compatible Cron API and Axis renderer. The authoritative connection comes from authenticated BackOffice discovery, not a browser-entered URL.",
            "Qualify Cron's generated persistence provider and existing unique job-code index. Insert-only saves must reject duplicate identities, not update them. Verify generated ownership/access hooks and inactive save behavior in the target deployment. A local unit test is not live database qualification.",
            "Prepare the Process definition/version/trigger through its own governed APIs. Validate required domain grants and runtime admission independently. A valid trigger code in a draft is not proof that this step succeeded.",
            "For Copilot refresh, establish the approved source assignment and expected policy digest using the Knowledge and Process contracts. Source/policy changes can make the eventual callback reject; drafting does not bypass that check.",
            "A runtime configuration administrator with Cron lifecycle permission uses `POST /schedules/targets/approve` on the intended node to enroll an exact Process trigger, bounded context and approved timings. Cron stores that approval for the verified Enterprise in its tenant database and resolves the project, environment, runtime and node from deployment metadata.",
            "Review frequency, capacity and the scheduler runtime's timezone. Expressions use the existing Cron parser; there is no new per-draft timezone control.",
            "Enable `cronjob.scheduleDrafts.enabled` through the deployment's existing governance. Independently assign `cronjob.lifecycle.manage` to appropriate verified employees. Generated Cron access rules still apply."
          ]
        },
        {
          "kind": "paragraph",
          "text": "If the choice is missing, confirm the approval in the same Enterprise and deployment node. Disabled draft provisioning returns no choices. Use target inspection before retrying an uncertain approval."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Create an Inactive Draft",
          "anchor": "cronInactiveScheduleDrafts-3-create-an-inactive-draft"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Open the authorized **Process and Automations > Cron jobs** workspace.",
            "Find **Schedule drafts**. If no approved targets are available, ask the deployment administrator to inspect scoped configuration and current grants.",
            "Enter a new job code and a descriptive name. Codes start with a letter and allow letters, digits, periods, underscores and hyphens, up to 128 characters.",
            "Choose **Approved target**, then **Approved timing**. The node and Process trigger are supplied by the backend; the browser cannot choose another handler.",
            "Select **Review draft**. This does not persist anything. Review the displayed Process trigger, execution node, timing and name.",
            "Tick **I confirm this inactive schedule draft**, then select **Save inactive draft** once. Editing any input invalidates the old review and confirmation.",
            "Look for **Inactive draft saved. No job has been started.** The receipt is accepted only when the backend returns the exact inactive persisted record. The form stays frozen to prevent a second insertion of the same draft.",
            "Stop here for provisioning. Trigger qualification and eventual activation are separate Process/Cron administrative actions, not follow-up automatic effects."
          ]
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "sequenceDiagram\n    participant Operator\n    participant Axis\n    participant Cron\n    participant Store as Generated Cron Persistence\n    Operator->>Axis: Select approved target and timing\n    Axis->>Cron: Preview exact draft\n    Cron->>Cron: Check scope, grants and configuration\n    Cron-->>Axis: Inactive review and digest\n    Operator->>Axis: Confirm and save\n    Axis->>Cron: Draft plus original digest\n    Cron->>Cron: Recheck current review\n    Cron->>Store: Insert only, active false\n    alt Exact persisted acknowledgement\n        Store-->>Cron: One matching inactive record\n        Cron-->>Axis: SAVED_INACTIVE\n    else Lost or ambiguous acknowledgement\n        Cron-->>Axis: Outcome uncertain\n        Operator->>Axis: Inspect original save\n        Axis->>Cron: Original code and digest\n        Cron->>Store: Exact actor-scoped read, no write\n        Cron-->>Axis: Saved inactive or still unknown\n    end"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Prepare a Draft From Knowledge Studio",
          "anchor": "cronInactiveScheduleDrafts-4-prepare-a-draft-from-knowledge-studio"
        },
        {
          "kind": "paragraph",
          "text": "The same owner-controlled journey is available beside an approved knowledge source. Administrators enable this optional entry point only after completing the deployment preparation above. This entry point does not add an activation step or relax any Cron or Knowledge permission."
        },
        {
          "kind": "ordered-list",
          "items": [
            "Configure the approved Cron target with an optional `sourceBinding`. Its `moduleName` is `copilotApi`, `sourceCode` is the exact approved source code, and `policyDigest` is the current source fingerprint. Configure the same source and fingerprint in the target's Process context as `sourceCode` and `expectedPolicyDigest`. No source content or credentials belong in the binding.",
            "Enable `copilot.knowledge.studio.sourceScheduleDraftsEnabled` in the governed deployment layer. This defaults false and is independent of Cron provisioning.",
            "Give the appropriate operator both the existing source-management and Cron lifecycle permissions through the normal authorization workflow. The source must also be visible under current source/group restrictions. Axis requires an available authorized Cron navigation contribution and connection.",
            "Open **AI > Knowledge Studio**, select the approved source, then find **Schedule drafts**. Only targets with the exact current module, source and fingerprint are offered. A missing match is not a reason to use another source.",
            "Follow the review, confirmation and inactive-save steps above. Review remains bound to the approved target and current actor. The Process context is not editable from this form.",
            "After a source policy change, have its owner qualify the new assignment and update the approved target through normal configuration governance. Old target bindings disappear from the source view; they are not silently rewritten.",
            "Preserve the original receipt before switching sources or leaving an uncertain save. Source changes discard the transient form. Use original-save inspection, never another insertion, to investigate an already-dispatched command."
          ]
        },
        {
          "kind": "code",
          "language": "javascript",
          "text": "// Part of one deployment-approved Cron target; illustrative values only.\nsourceBinding: {\n    moduleName: 'copilotApi',\n    sourceCode: 'approvedDocumentationSource',\n    policyDigest: '<current 64-character lowercase source fingerprint>'\n},\ncontext: {\n    sourceCode: 'approvedDocumentationSource',\n    expectedPolicyDigest: '<the same current fingerprint>'\n}"
        },
        {
          "kind": "paragraph",
          "text": "This association does not provision a workflow, prove a trigger's published version, establish the runtime principal or replace callback source admission. Saved inactive is still the only successful persistence result of this flow."
        },
        {
          "kind": "paragraph",
          "text": "The following captures use the real Knowledge Studio and Cron components with synthetic source/target responses. They show an acknowledged inactive save, not a deployed trigger or running job. Desktop (1280 pixels) and mobile (390 pixels) checks reported no horizontal overflow or browser warnings."
        },
        {
          "kind": "image",
          "alt": "Source-linked inactive draft on desktop",
          "title": "Source-linked inactive draft on desktop",
          "mediaCode": "nodicsDocsImage_b88e17127740d6bf0e29b75f"
        },
        {
          "kind": "image",
          "alt": "Source-linked inactive draft on mobile",
          "title": "Source-linked inactive draft on mobile",
          "mediaCode": "nodicsDocsImage_509a3199e04f165b83b02db8"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Recover an Uncertain Save",
          "anchor": "cronInactiveScheduleDrafts-5-recover-an-uncertain-save"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Keep the page open. A timeout or invalid response does not prove the insert failed. Axis preserves the original code and digest in memory and locks edits.",
            "Select **Inspect original save**. This reads the original actor-scoped record; it does not resend the creation command or activate a scheduler.",
            "An unchanged inactive NEW definition can be confirmed even if provisioning was disabled after the save. Current employee authorization is still required.",
            "Missing, foreign, edited or activated records remain uncertain. Inspection is not a terminal failure verdict and never unlocks another insertion.",
            "Retain the original code/review digest through approved operator evidence if the page must be closed. Browser reload, logout or connection change discards transient review state. Do not choose a new code simply to bypass uncertainty.",
            "Escalate unresolved evidence to the owning Cron operator. Review provider acknowledgements and the original scoped definition; do not replay from logs."
          ]
        },
        {
          "kind": "paragraph",
          "text": "The fingerprint protects against accidental drift when inspecting the stored definition. It is not a tamper-proof audit record or a private durable journal. Privileged generic Cron administrators retain their own edit authority."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "API and Limits",
          "anchor": "cronInactiveScheduleDrafts-6-api-and-limits"
        },
        {
          "kind": "paragraph",
          "text": "All paths are relative to the authorized Cron module's `/v0` base. Every route is secured with the lifecycle-management grant and independent service admission."
        },
        {
          "kind": "table",
          "headers": [
            "Method and Path",
            "Input",
            "Result"
          ],
          "rows": [
            [
              "GET `/schedules/drafts/capabilities`",
              "None",
              "Versioned enterprise-scoped choices and labels"
            ],
            [
              "POST `/schedules/drafts/preview`",
              "Code, name, target code, approved expression",
              "Non-mutating review digest"
            ],
            [
              "POST `/schedules/drafts`",
              "Same input, digest, `confirmed: true`",
              "One inactive insert or uncertainty"
            ],
            [
              "POST `/schedules/drafts/inspect`",
              "Original code and digest",
              "Original inactive receipt or uncertainty"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Configuration is bounded to 100 targets, 24 unique expressions per target, 16 flat business-context entries and 256 characters per context string. Names/labels are bounded to 160 characters, expressions to 120. Credentials, provenance overrides, untrusted target nodes and executable handlers are never browser input. No automatic retry, offline queue, fallback generic save or HTTP redirect is used."
        },
        {
          "kind": "table",
          "headers": [
            "Symptom",
            "Meaning",
            "Safe Response"
          ],
          "rows": [
            [
              "No approved targets",
              "Disabled or unmatched tenant/enterprise configuration",
              "Inspect owner configuration; do not broaden scope"
            ],
            [
              "Review rejected",
              "Invalid input, denied access or malformed target",
              "Correct configuration/input, then obtain a new review"
            ],
            [
              "Save review no longer matches",
              "Actor, target or configuration changed",
              "Inspect if a save was dispatched; never silently reuse old review"
            ],
            [
              "Save response lost or malformed",
              "Insert may already exist",
              "Inspect the original code and digest"
            ],
            [
              "Inspection remains unknown",
              "No unchanged matching inactive record proven",
              "Preserve evidence and use owner-led investigation"
            ],
            [
              "Draft saved but no execution",
              "Expected: inactive provisioning only",
              "Qualify trigger and activation separately"
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customize and Extend Safely",
          "anchor": "cronInactiveScheduleDrafts-7-customize-and-extend-safely"
        },
        {
          "kind": "paragraph",
          "text": "Backend administrators and developers override only actual deployment selection in their own module or server `config/properties.js`. Keep framework defaults inherited. The following intentionally disabled example contains illustrative identifiers, not a ready-to-activate customer configuration:"
        },
        {
          "kind": "code",
          "language": "javascript",
          "text": "module.exports = {\n    cronjob: {\n        scheduleDrafts: {\n            enabled: false,\n            targets: [{\n                code: 'approvedDocumentationRefresh',\n                label: 'Documentation refresh',\n                tenantCode: 'exampleTenant',\n                enterpriseCode: 'exampleEnterprise',\n                runOnNode: 'approvedAutomationNode',\n                triggerCode: 'approvedRefreshTrigger',\n                expressions: ['0 0 * * * *'],\n                context: { sourceCode: 'approvedDocumentationSource' }\n            }],\n            presentation: { title: 'Prepared automation schedules' }\n        }\n    }\n};"
        },
        {
          "kind": "paragraph",
          "text": "For a Copilot target, add the exact policy digest required by its published action contract only after source assignment. Never store provider keys, passwords or runtime tokens in context. Configuration cannot make source access or Process publication optional. There is no wildcard enterprise target."
        },
        {
          "kind": "paragraph",
          "text": "Frontend partners can wrap the typed `CronScheduleDraftPanel` in customer-owned layout, preserving authorized connection selection, bounded text, accessible controls, scope resets and uncertainty locks. Do not move the target registry, permission decisions, persistence or scheduler into Axis or a kickoff module."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common Mistakes",
          "anchor": "cronInactiveScheduleDrafts-8-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Treating a draft as activation: inactive persistence intentionally starts no job.",
            "Using a new job code after a timeout: the original insert may already exist; inspect the original receipt instead of manufacturing a duplicate schedule.",
            "Putting service credentials in business context: use the existing verified runtime principal and target-module authorization, not stored secrets.",
            "Assuming a valid trigger code proves publication: qualify the Process version and source assignment through their owners before activation."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification and Evidence Boundary",
          "anchor": "cronInactiveScheduleDrafts-9-verification-and-evidence-boundary"
        },
        {
          "kind": "paragraph",
          "text": "These sanitized captures show the actual Axis draft renderer with a synthetic approved target, not a signed-in runtime. Desktop at 1280 pixels and mobile at 390 pixels showed no horizontal overflow. Browser verification exercised both acknowledged save and lost-response/original-save inspection. An initial empty select warning was corrected and a clean-page run reported no console errors."
        },
        {
          "kind": "image",
          "alt": "Synthetic inactive schedule review on desktop",
          "title": "Synthetic inactive schedule review on desktop",
          "mediaCode": "nodicsDocsImage_ba547872c5630a22cf7e8386"
        },
        {
          "kind": "image",
          "alt": "Synthetic inactive schedule review on mobile",
          "title": "Synthetic inactive schedule review on mobile",
          "mediaCode": "nodicsDocsImage_4fd4bebb49ed19a5864a47a7"
        },
        {
          "kind": "paragraph",
          "text": "Maintainers and QA run Cron schedule-draft, route/controller, activator/runtime and Process trigger tests. Cover unauthorized/cross-enterprise callers, modified configuration after preview, duplicate inserts, partial/negative acknowledgements, original-scope inspection, disabled provisioning and a still-running provider. Axis tests cover typed response rejection, explicit confirmation, input/session changes, offline denial and one-shot save/inspection. Exercise desktop and mobile with the synthetic fixture before signed-in acceptance."
        },
        {
          "kind": "paragraph",
          "text": "Source/fixture validation does not establish unique-index deployment, failover durability, published workflow readiness, actual scheduled callbacks or manual business acceptance. Recorded manual refresh has its own [Process-backed journey](/docs/framework/copilot/recorded-manual-refresh). Legacy refresh history and legacy-index migration remain separate from inactive provisioning. Reviewed activation is described below; saving never activates."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Reviewed Activation and Recovery",
          "anchor": "cronInactiveScheduleDrafts-10-reviewed-activation-and-recovery"
        },
        {
          "kind": "paragraph",
          "text": "The **Schedule control** section uses the existing Cron pool. Separately qualify unique job indexes, conditional updates, runtime credentials and unique owning node identity, then enable `cronjob.scheduleDrafts.activationEnabled` (default false). The original verified human, tenant and enterprise must match the saved draft. Another administrator cannot implicitly adopt its receipt."
        },
        {
          "kind": "ordered-list",
          "items": [
            "Open Schedule control in Cron jobs or below a source-linked saved draft.",
            "Enter the original job code and select **Inspect schedule**. This is read-only and remains available with activation disabled.",
            "Select **Review activation**. Cron rechecks approved timing, target context and node; Process reads the exact active trigger, published definition/version and graph without starting an instance.",
            "Review the reference, tick confirmation and select **Apply change** once. Actor, persisted revision, definition, dates, target and graph bind the review.",
            "Active status requires the matching original command and an actually active timer. It does not prove that a callback or knowledge refresh succeeded.",
            "To stop future ticks, inspect, select **Review deactivation**, confirm and apply. This remains possible after activation is disabled or the target is removed. A callback already running may finish; this is not compensation.",
            "After a lost response, inspect the original code. **Reconcile original command** only finalizes matching runtime evidence; it never dispatches a scheduler command. A missing timer cannot prove activation. An uncertain activation can instead be explicitly reviewed for deactivation. Overlapping lifecycle commands on the owning node are rejected, not queued."
          ]
        },
        {
          "kind": "paragraph",
          "text": "Fixed authenticated POST routes: `/schedules/lifecycle/preview`, `/execute`, `/inspect`, `/reconcile`. Preview accepts exactly `{code, expectedRevision, intent}`, with `ACTIVATE` or `DEACTIVATE`. Execute adds `confirmed: true` and `reviewDigest`. Inspect accepts `{code}`; reconcile accepts `{code, expectedRevision}`. Extra keys, stale reviews and contradictory responses fail closed. All routes require `cronjob.lifecycle.manage` and owner admission."
        },
        {
          "kind": "paragraph",
          "text": "Private `jobDetail.scheduleLifecycle` records revision, actor, intent, digest and timestamps before one dispatch. Lost acknowledgement retains `DISPATCHING` and public `OUTCOME_UNKNOWN` until original proof is sufficient. Actual timer state and matching definition are checked independently of generic success strings. Existing startup/failover ownership remains unchanged; a local pool is not a cross-node health assertion. Generic Cron administration is a separate trusted surface, not a tamper-proof lifecycle ledger."
        },
        {
          "kind": "paragraph",
          "text": "Customize `scheduleDrafts.lifecyclePresentation` while retaining all keys and bounded text. Tests cover concurrency, failed start pipelines, stale versions, gate/revocation changes, missing timers, reconciliation and offline refusal. Qualify actual callback execution separately before live activation."
        },
        {
          "kind": "paragraph",
          "text": "Related: [Cron operations](/docs/framework/cron-operations), [Scheduled automation](/docs/framework/process/scheduled-automation), and [Copilot knowledge recovery](/docs/framework/copilot/knowledge-generation-recovery)."
        },
        {
          "kind": "paragraph",
          "text": "Scheduled operations use the approved inactive-draft journey for new schedules. A module being available does not approve an execution target. Administrators configure bounded targets and timing under the existing Cron contract; the business workspace does not supply an active demo job, execution node or one-second timer. Existing job operations require their unchanged granular permission through BackOffice filtering and independent Cron checks. A fresh inventory needs a positive owner list with actual job identities and active flags. A lifecycle acknowledgement confirms only the request, not completed execution. Unknown responses retain the job reference for owner-led scheduler and execution-log inspection, with no automatic replay. Private actor and exact runtime changes retire old evidence. Customize labels and approved targets through the owner configuration, not a copied browser registry, permission grant or database repair."
        }
      ],
      "searchText": "Reviewed activation and original-command recovery are shown below using the real Axis renderer with synthetic responses. These captures do not prove a deployed timer, customer ingestion or multi-node execution. The desktop viewport is 1280x900; mobile is 390x844 with no horizontal overflow.\n\n![Reviewed schedule activation](media:nodicsDocsImage_184c785bf4691137f89888b7)\n\n![Mobile schedule activation review](media:nodicsDocsImage_17dee05ed20cf8f05b7e6da6)\n\nFunctional owner: `nodics.process`. Cronjob owns the persisted schedule and its runtime lifecycle. Process owns trigger relationships and immutable workflow versions. A Copilot refresh continues to require current Knowledge source access and policy admission at execution time.\n\n## Business Outcome\n\nAn operator can prepare an approved automation schedule without starting work. The journey separates choosing a target, reviewing the exact schedule and saving an inactive definition. A lost response leads to original-save inspection rather than a second submission. This reduces accidental activation during setup.\n\nThis is an optional inactive-draft capability, not a complete Copilot scheduling wizard. It does not create or publish a Process workflow/trigger, assign a source, prove provider readiness, enable a scheduler or grant runtime credentials. The existing generic Cron form remains a different operation: saving an active NEW job there can schedule work immediately. Use **Schedule drafts** for this flow.\n\nBeginners should complete the review without saving first and ask their Cron operator to explain the selected timing and runtime timezone. Business operators do not need database or scheduler credentials for this journey.\n\n## Prepare the Deployment\n\nAdministrators and implementation partners perform these steps before operators use the form. Installation alone leaves provisioning disabled.\n\n1. Deploy the compatible Cron API and Axis renderer. The authoritative connection comes from authenticated BackOffice discovery, not a browser-entered URL.\n2. Qualify Cron's generated persistence provider and existing unique job-code index. Insert-only saves must reject duplicate identities, not update them. Verify generated ownership/access hooks and inactive save behavior in the target deployment. A local unit test is not live database qualification.\n3. Prepare the Process definition/version/trigger through its own governed APIs. Validate required domain grants and runtime admission independently. A valid trigger code in a draft is not proof that this step succeeded.\n4. For Copilot refresh, establish the approved source assignment and expected policy digest using the Knowledge and Process contracts. Source/policy changes can make the eventual callback reject; drafting does not bypass that check.\n5. A runtime configuration administrator with Cron lifecycle permission uses `POST /schedules/targets/approve` on the intended node to enroll an exact Process trigger, bounded context and approved timings. Cron stores that approval for the verified Enterprise in its tenant database and resolves the project, environment, runtime and node from deployment metadata.\n6. Review frequency, capacity and the scheduler runtime's timezone. Expressions use the existing Cron parser; there is no new per-draft timezone control.\n7. Enable `cronjob.scheduleDrafts.enabled` through the deployment's existing governance. Independently assign `cronjob.lifecycle.manage` to appropriate verified employees. Generated Cron access rules still apply.\n\nIf the choice is missing, confirm the approval in the same Enterprise and deployment node. Disabled draft provisioning returns no choices. Use target inspection before retrying an uncertain approval.\n\n## Create an Inactive Draft\n\n1. Open the authorized **Process and Automations > Cron jobs** workspace.\n2. Find **Schedule drafts**. If no approved targets are available, ask the deployment administrator to inspect scoped configuration and current grants.\n3. Enter a new job code and a descriptive name. Codes start with a letter and allow letters, digits, periods, underscores and hyphens, up to 128 characters.\n4. Choose **Approved target**, then **Approved timing**. The node and Process trigger are supplied by the backend; the browser cannot choose another handler.\n5. Select **Review draft**. This does not persist anything. Review the displayed Process trigger, execution node, timing and name.\n6. Tick **I confirm this inactive schedule draft**, then select **Save inactive draft** once. Editing any input invalidates the old review and confirmation.\n7. Look for **Inactive draft saved. No job has been started.** The receipt is accepted only when the backend returns the exact inactive persisted record. The form stays frozen to prevent a second insertion of the same draft.\n8. Stop here for provisioning. Trigger qualification and eventual activation are separate Process/Cron administrative actions, not follow-up automatic effects.\n\n```mermaid\nsequenceDiagram\n    participant Operator\n    participant Axis\n    participant Cron\n    participant Store as Generated Cron Persistence\n    Operator->>Axis: Select approved target and timing\n    Axis->>Cron: Preview exact draft\n    Cron->>Cron: Check scope, grants and configuration\n    Cron-->>Axis: Inactive review and digest\n    Operator->>Axis: Confirm and save\n    Axis->>Cron: Draft plus original digest\n    Cron->>Cron: Recheck current review\n    Cron->>Store: Insert only, active false\n    alt Exact persisted acknowledgement\n        Store-->>Cron: One matching inactive record\n        Cron-->>Axis: SAVED_INACTIVE\n    else Lost or ambiguous acknowledgement\n        Cron-->>Axis: Outcome uncertain\n        Operator->>Axis: Inspect original save\n        Axis->>Cron: Original code and digest\n        Cron->>Store: Exact actor-scoped read, no write\n        Cron-->>Axis: Saved inactive or still unknown\n    end\n```\n\n## Prepare a Draft From Knowledge Studio\n\nThe same owner-controlled journey is available beside an approved knowledge source. Administrators enable this optional entry point only after completing the deployment preparation above. This entry point does not add an activation step or relax any Cron or Knowledge permission.\n\n1. Configure the approved Cron target with an optional `sourceBinding`. Its `moduleName` is `copilotApi`, `sourceCode` is the exact approved source code, and `policyDigest` is the current source fingerprint. Configure the same source and fingerprint in the target's Process context as `sourceCode` and `expectedPolicyDigest`. No source content or credentials belong in the binding.\n2. Enable `copilot.knowledge.studio.sourceScheduleDraftsEnabled` in the governed deployment layer. This defaults false and is independent of Cron provisioning.\n3. Give the appropriate operator both the existing source-management and Cron lifecycle permissions through the normal authorization workflow. The source must also be visible under current source/group restrictions. Axis requires an available authorized Cron navigation contribution and connection.\n4. Open **AI > Knowledge Studio**, select the approved source, then find **Schedule drafts**. Only targets with the exact current module, source and fingerprint are offered. A missing match is not a reason to use another source.\n5. Follow the review, confirmation and inactive-save steps above. Review remains bound to the approved target and current actor. The Process context is not editable from this form.\n6. After a source policy change, have its owner qualify the new assignment and update the approved target through normal configuration governance. Old target bindings disappear from the source view; they are not silently rewritten.\n7. Preserve the original receipt before switching sources or leaving an uncertain save. Source changes discard the transient form. Use original-save inspection, never another insertion, to investigate an already-dispatched command.\n\n```javascript\n// Part of one deployment-approved Cron target; illustrative values only.\nsourceBinding: {\n    moduleName: 'copilotApi',\n    sourceCode: 'approvedDocumentationSource',\n    policyDigest: '<current 64-character lowercase source fingerprint>'\n},\ncontext: {\n    sourceCode: 'approvedDocumentationSource',\n    expectedPolicyDigest: '<the same current fingerprint>'\n}\n```\n\nThis association does not provision a workflow, prove a trigger's published version, establish the runtime principal or replace callback source admission. Saved inactive is still the only successful persistence result of this flow.\n\nThe following captures use the real Knowledge Studio and Cron components with synthetic source/target responses. They show an acknowledged inactive save, not a deployed trigger or running job. Desktop (1280 pixels) and mobile (390 pixels) checks reported no horizontal overflow or browser warnings.\n\n![Source-linked inactive draft on desktop](media:nodicsDocsImage_b88e17127740d6bf0e29b75f)\n\n![Source-linked inactive draft on mobile](media:nodicsDocsImage_509a3199e04f165b83b02db8)\n\n## Recover an Uncertain Save\n\n1. Keep the page open. A timeout or invalid response does not prove the insert failed. Axis preserves the original code and digest in memory and locks edits.\n2. Select **Inspect original save**. This reads the original actor-scoped record; it does not resend the creation command or activate a scheduler.\n3. An unchanged inactive NEW definition can be confirmed even if provisioning was disabled after the save. Current employee authorization is still required.\n4. Missing, foreign, edited or activated records remain uncertain. Inspection is not a terminal failure verdict and never unlocks another insertion.\n5. Retain the original code/review digest through approved operator evidence if the page must be closed. Browser reload, logout or connection change discards transient review state. Do not choose a new code simply to bypass uncertainty.\n6. Escalate unresolved evidence to the owning Cron operator. Review provider acknowledgements and the original scoped definition; do not replay from logs.\n\nThe fingerprint protects against accidental drift when inspecting the stored definition. It is not a tamper-proof audit record or a private durable journal. Privileged generic Cron administrators retain their own edit authority.\n\n## API and Limits\n\nAll paths are relative to the authorized Cron module's `/v0` base. Every route is secured with the lifecycle-management grant and independent service admission.\n\n| Method and Path | Input | Result |\n| --- | --- | --- |\n| GET `/schedules/drafts/capabilities` | None | Versioned enterprise-scoped choices and labels |\n| POST `/schedules/drafts/preview` | Code, name, target code, approved expression | Non-mutating review digest |\n| POST `/schedules/drafts` | Same input, digest, `confirmed: true` | One inactive insert or uncertainty |\n| POST `/schedules/drafts/inspect` | Original code and digest | Original inactive receipt or uncertainty |\n\nConfiguration is bounded to 100 targets, 24 unique expressions per target, 16 flat business-context entries and 256 characters per context string. Names/labels are bounded to 160 characters, expressions to 120. Credentials, provenance overrides, untrusted target nodes and executable handlers are never browser input. No automatic retry, offline queue, fallback generic save or HTTP redirect is used.\n\n| Symptom | Meaning | Safe Response |\n| --- | --- | --- |\n| No approved targets | Disabled or unmatched tenant/enterprise configuration | Inspect owner configuration; do not broaden scope |\n| Review rejected | Invalid input, denied access or malformed target | Correct configuration/input, then obtain a new review |\n| Save review no longer matches | Actor, target or configuration changed | Inspect if a save was dispatched; never silently reuse old review |\n| Save response lost or malformed | Insert may already exist | Inspect the original code and digest |\n| Inspection remains unknown | No unchanged matching inactive record proven | Preserve evidence and use owner-led investigation |\n| Draft saved but no execution | Expected: inactive provisioning only | Qualify trigger and activation separately |\n\n## Customize and Extend Safely\n\nBackend administrators and developers override only actual deployment selection in their own module or server `config/properties.js`. Keep framework defaults inherited. The following intentionally disabled example contains illustrative identifiers, not a ready-to-activate customer configuration:\n\n```javascript\nmodule.exports = {\n    cronjob: {\n        scheduleDrafts: {\n            enabled: false,\n            targets: [{\n                code: 'approvedDocumentationRefresh',\n                label: 'Documentation refresh',\n                tenantCode: 'exampleTenant',\n                enterpriseCode: 'exampleEnterprise',\n                runOnNode: 'approvedAutomationNode',\n                triggerCode: 'approvedRefreshTrigger',\n                expressions: ['0 0 * * * *'],\n                context: { sourceCode: 'approvedDocumentationSource' }\n            }],\n            presentation: { title: 'Prepared automation schedules' }\n        }\n    }\n};\n```\n\nFor a Copilot target, add the exact policy digest required by its published action contract only after source assignment. Never store provider keys, passwords or runtime tokens in context. Configuration cannot make source access or Process publication optional. There is no wildcard enterprise target.\n\nFrontend partners can wrap the typed `CronScheduleDraftPanel` in customer-owned layout, preserving authorized connection selection, bounded text, accessible controls, scope resets and uncertainty locks. Do not move the target registry, permission decisions, persistence or scheduler into Axis or a kickoff module.\n\n## Common Mistakes\n\n- Treating a draft as activation: inactive persistence intentionally starts no job.\n- Using a new job code after a timeout: the original insert may already exist; inspect the original receipt instead of manufacturing a duplicate schedule.\n- Putting service credentials in business context: use the existing verified runtime principal and target-module authorization, not stored secrets.\n- Assuming a valid trigger code proves publication: qualify the Process version and source assignment through their owners before activation.\n\n## Verification and Evidence Boundary\n\nThese sanitized captures show the actual Axis draft renderer with a synthetic approved target, not a signed-in runtime. Desktop at 1280 pixels and mobile at 390 pixels showed no horizontal overflow. Browser verification exercised both acknowledged save and lost-response/original-save inspection. An initial empty select warning was corrected and a clean-page run reported no console errors.\n\n![Synthetic inactive schedule review on desktop](media:nodicsDocsImage_ba547872c5630a22cf7e8386)\n\n![Synthetic inactive schedule review on mobile](media:nodicsDocsImage_4fd4bebb49ed19a5864a47a7)\n\nMaintainers and QA run Cron schedule-draft, route/controller, activator/runtime and Process trigger tests. Cover unauthorized/cross-enterprise callers, modified configuration after preview, duplicate inserts, partial/negative acknowledgements, original-scope inspection, disabled provisioning and a still-running provider. Axis tests cover typed response rejection, explicit confirmation, input/session changes, offline denial and one-shot save/inspection. Exercise desktop and mobile with the synthetic fixture before signed-in acceptance.\n\nSource/fixture validation does not establish unique-index deployment, failover durability, published workflow readiness, actual scheduled callbacks or manual business acceptance. Recorded manual refresh has its own [Process-backed journey](/docs/framework/copilot/recorded-manual-refresh). Legacy refresh history and legacy-index migration remain separate from inactive provisioning. Reviewed activation is described below; saving never activates.\n\n## Reviewed Activation and Recovery\n\nThe **Schedule control** section uses the existing Cron pool. Separately qualify unique job indexes, conditional updates, runtime credentials and unique owning node identity, then enable `cronjob.scheduleDrafts.activationEnabled` (default false). The original verified human, tenant and enterprise must match the saved draft. Another administrator cannot implicitly adopt its receipt.\n\n1. Open Schedule control in Cron jobs or below a source-linked saved draft.\n2. Enter the original job code and select **Inspect schedule**. This is read-only and remains available with activation disabled.\n3. Select **Review activation**. Cron rechecks approved timing, target context and node; Process reads the exact active trigger, published definition/version and graph without starting an instance.\n4. Review the reference, tick confirmation and select **Apply change** once. Actor, persisted revision, definition, dates, target and graph bind the review.\n5. Active status requires the matching original command and an actually active timer. It does not prove that a callback or knowledge refresh succeeded.\n6. To stop future ticks, inspect, select **Review deactivation**, confirm and apply. This remains possible after activation is disabled or the target is removed. A callback already running may finish; this is not compensation.\n7. After a lost response, inspect the original code. **Reconcile original command** only finalizes matching runtime evidence; it never dispatches a scheduler command. A missing timer cannot prove activation. An uncertain activation can instead be explicitly reviewed for deactivation. Overlapping lifecycle commands on the owning node are rejected, not queued.\n\nFixed authenticated POST routes: `/schedules/lifecycle/preview`, `/execute`, `/inspect`, `/reconcile`. Preview accepts exactly `{code, expectedRevision, intent}`, with `ACTIVATE` or `DEACTIVATE`. Execute adds `confirmed: true` and `reviewDigest`. Inspect accepts `{code}`; reconcile accepts `{code, expectedRevision}`. Extra keys, stale reviews and contradictory responses fail closed. All routes require `cronjob.lifecycle.manage` and owner admission.\n\nPrivate `jobDetail.scheduleLifecycle` records revision, actor, intent, digest and timestamps before one dispatch. Lost acknowledgement retains `DISPATCHING` and public `OUTCOME_UNKNOWN` until original proof is sufficient. Actual timer state and matching definition are checked independently of generic success strings. Existing startup/failover ownership remains unchanged; a local pool is not a cross-node health assertion. Generic Cron administration is a separate trusted surface, not a tamper-proof lifecycle ledger.\n\nCustomize `scheduleDrafts.lifecyclePresentation` while retaining all keys and bounded text. Tests cover concurrency, failed start pipelines, stale versions, gate/revocation changes, missing timers, reconciliation and offline refusal. Qualify actual callback execution separately before live activation.\n\nRelated: [Cron operations](/docs/framework/cron-operations), [Scheduled automation](/docs/framework/process/scheduled-automation), and [Copilot knowledge recovery](/docs/framework/copilot/knowledge-generation-recovery).\n\nScheduled operations use the approved inactive-draft journey for new schedules. A module being available does not approve an execution target. Administrators configure bounded targets and timing under the existing Cron contract; the business workspace does not supply an active demo job, execution node or one-second timer. Existing job operations require their unchanged granular permission through BackOffice filtering and independent Cron checks. A fresh inventory needs a positive owner list with actual job identities and active flags. A lifecycle acknowledgement confirms only the request, not completed execution. Unknown responses retain the job reference for owner-led scheduler and execution-log inspection, with no automatic replay. Private actor and exact runtime changes retire old evidence. Customize labels and approved targets through the owner configuration, not a copied browser registry, permission grant or database repair.\n",
      "previous": {
        "title": "Recorded Manual Knowledge Refresh",
        "route": "/docs/framework/copilot/recorded-manual-refresh"
      },
      "next": {
        "title": "Copilot Knowledge Progress and Recovery",
        "route": "/docs/framework/copilot/knowledge-generation-recovery"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.process",
        "technicalModule": "cronjob",
        "owner": "cronjob",
        "sourcePath": "data/docs-v001/records/documentation/cronjobDocumentationRelease005ComponentData.js",
        "path": "data/docs-v001/records/documentation/cronjobDocumentationRelease005ComponentData.js",
        "wordCount": 2586,
        "checksum": "142a5b1b688fc2a03aa843972184a42db37d45731311e6d2b055bc9a8910fed8"
      },
      "slug": "cron-inactive-schedule-drafts",
      "locale": "en",
      "navigationGroup": "Cron Operations",
      "navigationGroupCode": "cron-operations",
      "navigationGroupOrder": 10,
      "navigationOrder": 40,
      "references": [
        {
          "documentId": "cron.operations",
          "owner": "cronjob"
        },
        {
          "documentId": "process.scheduled-automation",
          "owner": "workflow"
        },
        {
          "documentId": "copilot.knowledge-generation-recovery",
          "owner": "copilotKnowledge"
        }
      ]
    },
    "active": true
  },
  "record1": {
    "code": "nodicsDocsComponentcronOperations",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "cron.operations",
      "title": "Cron operations",
      "route": "/docs/framework/cron-operations",
      "section": "cron-and-scheduled-automation",
      "sectionTitle": "Cron and Scheduled Automation",
      "group": "cron-and-scheduled-automation",
      "groupTitle": "Cron and Scheduled Automation",
      "parentId": "cron-and-scheduled-automation",
      "hierarchyPath": [
        "Cron and Scheduled Automation",
        "Cron operations"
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
      "summary": "Scheduled job ownership, runtime placement, lifecycle commands, resilience, and production safety.",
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
        "cron.node-responsibility-tee",
        "cron.project-customization",
        "process.scheduled-automation",
        "process.process-cron-runtime"
      ],
      "sourceEvidence": [
        "../../../nodics.docs/data/manifest.json",
        "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        "package.json",
        "src/schemas",
        "src/service",
        "src/lib/cronJob.js",
        "src/service/cronjob/defaultCronJobRuntimeService.js",
        "test/cronJobSingleFlight.test.js"
      ],
      "visualRequirements": [
        "lifecycle-state-diagram",
        "troubleshooting-matrix",
        "diagram",
        "table"
      ],
      "searchKeywords": [
        "cron-and-scheduled-automation",
        "cron-operations",
        "cron-operations"
      ],
      "topicKeywords": [
        "Cron and Scheduled Automation",
        "Cron Operations",
        "Cron operations"
      ],
      "headings": [
        {
          "text": "Scheduled work model",
          "anchor": "cronOperations-1-scheduled-work-model",
          "level": 2
        },
        {
          "text": "Business perspective",
          "anchor": "cronOperations-2-business-perspective",
          "level": 2
        },
        {
          "text": "Developer perspective",
          "anchor": "cronOperations-3-developer-perspective",
          "level": 2
        },
        {
          "text": "Continue with",
          "anchor": "cronOperations-4-continue-with",
          "level": 2
        },
        {
          "text": "Operational evidence",
          "anchor": "cronOperations-5-operational-evidence",
          "level": 2
        },
        {
          "text": "Reader and implementation contract",
          "anchor": "cronOperations-6-reader-and-implementation-contract",
          "level": 2
        },
        {
          "text": "Documentation maintenance rule",
          "anchor": "cronOperations-7-documentation-maintenance-rule",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "cronOperations-8-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "cronOperations-9-verification",
          "level": 2
        },
        {
          "text": "Failure and overlap evidence",
          "anchor": "cron-operations-execution-evidence",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Cron Operations is the overview for scheduled business automation in Nodics. It explains why scheduled work is governed, where responsibility belongs, and which detailed pages to read before adding or operating jobs."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Scheduled work model",
          "anchor": "cronOperations-1-scheduled-work-model"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Job[\"Scheduled job\"] --> Owner[\"Responsible node\"]\n  Owner --> Execute[\"Business action\"]\n  Execute --> Evidence[\"Log, audit, status\"]\n  Evidence --> Axis[\"Axis operations\"]"
        },
        {
          "kind": "table",
          "headers": [
            "Concern",
            "What the documentation must explain"
          ],
          "rows": [
            [
              "Schedule",
              "Timezone, activation, retry, and pause behavior."
            ],
            [
              "Responsibility",
              "Which node owns execution and how failover works."
            ],
            [
              "Business impact",
              "Which records, systems, or customers can be affected."
            ],
            [
              "Operations",
              "How an operator sees status, failures, and retry controls."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business perspective",
          "anchor": "cronOperations-2-business-perspective"
        },
        {
          "kind": "paragraph",
          "text": "Cron is not just a timer. It runs business operations such as cleanup, export, notification, synchronization, recalculation, or escalation. Business users need to know what runs automatically, when it runs, who can pause it, and what happens when it fails."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Developer perspective",
          "anchor": "cronOperations-3-developer-perspective"
        },
        {
          "kind": "paragraph",
          "text": "For `jobDetail.processTrigger`, configured context supplies target-approved business inputs. Cron always supplies its own `source: 'cronjob'`, `cronJobCode`, `cronJobTenant`, `scheduledExpression` and `firedAt` after that context is copied. A configured or Axis-authored source label cannot override scheduler provenance. The stored definition is unchanged and the already verified runtime principal is forwarded to Process. Metadata alone grants no target authorization. For an AI knowledge refresh, configure its current source and policy fingerprint according to the Knowledge owner; do not put Copilot policy or another registry in Cron."
        },
        {
          "kind": "paragraph",
          "text": "Developers should implement scheduled work through Process and Cron contracts, not ad hoc startup timers. Project jobs must document configuration, service or pipeline ownership, idempotency, permissions, events, tests, and Axis visibility."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Continue with",
          "anchor": "cronOperations-4-continue-with"
        },
        {
          "kind": "unordered-list",
          "items": [
            "**Cron Node Responsibility and TEE** for cluster ownership, failover, transfer-back, and the Task Execution Engine use case.",
            "**Project Cron Customization** for customer-owned job definitions, configuration, permissions, and tests.",
            "**Scheduled Automation and Cron Triggers** for trigger concepts.",
            "**Process and Cronjob Shared Runtime** for the boundary between Process and Cron capabilities."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Operational evidence",
          "anchor": "cronOperations-5-operational-evidence"
        },
        {
          "kind": "paragraph",
          "text": "Cron evidence should be written for the person on call as much as the developer. Include job code, schedule, timezone, enabled state, owning node, last run, next run, current status, retry count, error summary, affected business records, and audit reference. If the job triggers a pipeline or external integration, document the downstream evidence too. This keeps automated operations understandable when the business asks whether an expected nightly or hourly action actually happened."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Reader and implementation contract",
          "anchor": "cronOperations-6-reader-and-implementation-contract"
        },
        {
          "kind": "paragraph",
          "text": "A beginner should understand that Cron is a governed automation capability. A business user should know what automatic process is running, which decision it supports, and how failure affects customers or operations. A developer should document job definition, trigger, service or pipeline, configuration keys, permissions, idempotency, and events. An operator should know current owner, last run, next run, failure reason, retry option, and audit record."
        },
        {
          "kind": "paragraph",
          "text": "Cron documentation must be updated whenever a new scheduled job is added or a project changes schedule, provider, retry, or responsibility behavior. If the job is a good TEE use case, this page should link to TEE so the business value of reliable task execution is clear."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Documentation maintenance rule",
          "anchor": "cronOperations-7-documentation-maintenance-rule"
        },
        {
          "kind": "paragraph",
          "text": "Keep this topic current whenever implementation, configuration, Axis workflow, publication behavior, or customer-facing rendering changes. The page should remain small enough to scan, but it must still carry enough business context, technical ownership, customization guidance, visual structure, operational evidence, and verification detail for a reader to act without guessing. When the detail becomes too large, create a sibling topic and link it from this page instead of turning the overview back into a long mixed article."
        },
        {
          "kind": "paragraph",
          "text": "This extension guidance must stay linked to the owning project or capability page whenever a customer customizes the behavior."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "cronOperations-8-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Starting unmanaged timers from application startup.",
            "Running the same scheduled job on multiple nodes without ownership.",
            "Hiding job state from Axis.",
            "Documenting the code path but not the business risk and retry behavior."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "cronOperations-9-verification"
        },
        {
          "kind": "paragraph",
          "text": "Verify Cron with registration, disabled state, execution, retry, failure, cluster responsibility, audit, logs, and browser-visible operator status. A beginner should understand why the job exists; a developer should know where to extend it; an operator should know how to control it."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Failure and overlap evidence",
          "anchor": "cron-operations-execution-evidence"
        },
        {
          "kind": "paragraph",
          "text": "On one execution node, manual runs and natural ticks use the same tenant/job pool wrapper. A second manual run is rejected while the full target pipeline is pending; natural ticks during work are skipped and never replayed. There is no catch-up queue or automatic scheduler retry. Stop prevents new ticks and preserves admitted completion; refresh/removal cannot replace a running wrapper. Persisted start/end times and terminal status establish completion, not a command acknowledgement. Safe failure attribution contains only a stable error code and target kind; provider payloads, credentials, URLs and stacks are not business evidence. Last skipped tick is a bounded observation, not a complete run history. A stopped or paused timer remains stopped or paused when its admitted execution ends. This is single-process exclusion, not distributed exactly-once delivery or crash-recovery certification."
        }
      ],
      "searchText": "Cron Operations is the overview for scheduled business automation in Nodics. It explains why scheduled work is governed, where responsibility belongs, and which detailed pages to read before adding or operating jobs.\n\n## Scheduled work model\n\n```mermaid\nflowchart LR\n  Job[\"Scheduled job\"] --> Owner[\"Responsible node\"]\n  Owner --> Execute[\"Business action\"]\n  Execute --> Evidence[\"Log, audit, status\"]\n  Evidence --> Axis[\"Axis operations\"]\n```\n\n| Concern | What the documentation must explain |\n| --- | --- |\n| Schedule | Timezone, activation, retry, and pause behavior. |\n| Responsibility | Which node owns execution and how failover works. |\n| Business impact | Which records, systems, or customers can be affected. |\n| Operations | How an operator sees status, failures, and retry controls. |\n\n## Business perspective\n\nCron is not just a timer. It runs business operations such as cleanup, export, notification, synchronization, recalculation, or escalation. Business users need to know what runs automatically, when it runs, who can pause it, and what happens when it fails.\n\n## Developer perspective\n\nFor `jobDetail.processTrigger`, configured context supplies target-approved business inputs. Cron always supplies its own `source: 'cronjob'`, `cronJobCode`, `cronJobTenant`, `scheduledExpression` and `firedAt` after that context is copied. A configured or Axis-authored source label cannot override scheduler provenance. The stored definition is unchanged and the already verified runtime principal is forwarded to Process. Metadata alone grants no target authorization. For an AI knowledge refresh, configure its current source and policy fingerprint according to the Knowledge owner; do not put Copilot policy or another registry in Cron.\n\nDevelopers should implement scheduled work through Process and Cron contracts, not ad hoc startup timers. Project jobs must document configuration, service or pipeline ownership, idempotency, permissions, events, tests, and Axis visibility.\n\n## Continue with\n\n- **Cron Node Responsibility and TEE** for cluster ownership, failover, transfer-back, and the Task Execution Engine use case.\n- **Project Cron Customization** for customer-owned job definitions, configuration, permissions, and tests.\n- **Scheduled Automation and Cron Triggers** for trigger concepts.\n- **Process and Cronjob Shared Runtime** for the boundary between Process and Cron capabilities.\n\n## Operational evidence\n\nCron evidence should be written for the person on call as much as the developer. Include job code, schedule, timezone, enabled state, owning node, last run, next run, current status, retry count, error summary, affected business records, and audit reference. If the job triggers a pipeline or external integration, document the downstream evidence too. This keeps automated operations understandable when the business asks whether an expected nightly or hourly action actually happened.\n\n## Reader and implementation contract\n\nA beginner should understand that Cron is a governed automation capability. A business user should know what automatic process is running, which decision it supports, and how failure affects customers or operations. A developer should document job definition, trigger, service or pipeline, configuration keys, permissions, idempotency, and events. An operator should know current owner, last run, next run, failure reason, retry option, and audit record.\n\nCron documentation must be updated whenever a new scheduled job is added or a project changes schedule, provider, retry, or responsibility behavior. If the job is a good TEE use case, this page should link to TEE so the business value of reliable task execution is clear.\n\n## Documentation maintenance rule\n\nKeep this topic current whenever implementation, configuration, Axis workflow, publication behavior, or customer-facing rendering changes. The page should remain small enough to scan, but it must still carry enough business context, technical ownership, customization guidance, visual structure, operational evidence, and verification detail for a reader to act without guessing. When the detail becomes too large, create a sibling topic and link it from this page instead of turning the overview back into a long mixed article.\n\nThis extension guidance must stay linked to the owning project or capability page whenever a customer customizes the behavior.\n\n## Common mistakes\n\n- Starting unmanaged timers from application startup.\n- Running the same scheduled job on multiple nodes without ownership.\n- Hiding job state from Axis.\n- Documenting the code path but not the business risk and retry behavior.\n\n## Verification\n\nVerify Cron with registration, disabled state, execution, retry, failure, cluster responsibility, audit, logs, and browser-visible operator status. A beginner should understand why the job exists; a developer should know where to extend it; an operator should know how to control it.\n\n## Failure and overlap evidence\n\nOn one execution node, manual runs and natural ticks use the same tenant/job pool wrapper. A second manual run is rejected while the full target pipeline is pending; natural ticks during work are skipped and never replayed. There is no catch-up queue or automatic scheduler retry. Stop prevents new ticks and preserves admitted completion; refresh/removal cannot replace a running wrapper. Persisted start/end times and terminal status establish completion, not a command acknowledgement. Safe failure attribution contains only a stable error code and target kind; provider payloads, credentials, URLs and stacks are not business evidence. Last skipped tick is a bounded observation, not a complete run history. A stopped or paused timer remains stopped or paused when its admitted execution ends. This is single-process exclusion, not distributed exactly-once delivery or crash-recovery certification.\n",
      "previous": {
        "title": "Pipeline and Business Logic Orchestration",
        "route": "/docs/framework/pipeline-business-logic-orchestration"
      },
      "next": {
        "title": "Cron Node Responsibility and TEE",
        "route": "/docs/framework/cron-node-responsibility-tee"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.process",
        "technicalModule": "cronjob",
        "owner": "cronjob",
        "sourcePath": "data/docs-v001/records/documentation/cronjobDocumentationRelease005ComponentData.js",
        "path": "data/docs-v001/records/documentation/cronjobDocumentationRelease005ComponentData.js",
        "wordCount": 813,
        "checksum": "c1107509c349e413841aeec5e947e7659c78f58cd3210cf60b0db96e373eddd8"
      },
      "slug": "cron-operations",
      "locale": "en",
      "navigationGroup": "Cron Operations",
      "navigationGroupCode": "cron-operations",
      "navigationGroupOrder": 10,
      "navigationOrder": 10,
      "references": [
        {
          "documentId": "cron.node-responsibility-tee",
          "owner": "cronjob"
        },
        {
          "documentId": "cron.project-customization",
          "owner": "cronjob"
        },
        {
          "documentId": "process.scheduled-automation",
          "owner": "workflow"
        },
        {
          "documentId": "process.process-cron-runtime",
          "owner": "workflow"
        }
      ]
    },
    "active": true
  },
  "record2": {
    "code": "nodicsDocsComponentcronNodeResponsibilityTee",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "cron.node-responsibility-tee",
      "title": "Cron Node Responsibility and TEE",
      "route": "/docs/framework/cron-node-responsibility-tee",
      "section": "cron-and-scheduled-automation",
      "sectionTitle": "Cron and Scheduled Automation",
      "group": "cron-and-scheduled-automation",
      "groupTitle": "Cron and Scheduled Automation",
      "parentId": "cron-and-scheduled-automation",
      "hierarchyPath": [
        "Cron and Scheduled Automation",
        "Cron Node Responsibility and TEE"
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
      "summary": "How scheduled work ownership, failover, responsibility transfer, recovery, and TEE references should be documented.",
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
        "process.scheduled-automation",
        "process.process-cron-runtime"
      ],
      "sourceEvidence": [
        "../../../nodics.docs/data/manifest.json",
        "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        "package.json",
        "src/schemas",
        "src/service"
      ],
      "visualRequirements": [
        "diagram",
        "table"
      ],
      "searchKeywords": [
        "cron-node-responsibility",
        "tee",
        "task-execution-engine",
        "cluster-failover"
      ],
      "topicKeywords": [
        "Cron and Scheduled Automation",
        "Cron Operations",
        "Cron Node Responsibility and TEE"
      ],
      "headings": [
        {
          "text": "Responsibility flow",
          "anchor": "cronNodeResponsibilityTee-1-responsibility-flow",
          "level": 2
        },
        {
          "text": "Business and technical model",
          "anchor": "cronNodeResponsibilityTee-2-business-and-technical-model",
          "level": 2
        },
        {
          "text": "Customization and extension",
          "anchor": "cronNodeResponsibilityTee-3-customization-and-extension",
          "level": 2
        },
        {
          "text": "Operator view",
          "anchor": "cronNodeResponsibilityTee-4-operator-view",
          "level": 2
        },
        {
          "text": "Project configuration points",
          "anchor": "cronNodeResponsibilityTee-5-project-configuration-points",
          "level": 2
        },
        {
          "text": "Reader and implementation contract",
          "anchor": "cronNodeResponsibilityTee-6-reader-and-implementation-contract",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "cronNodeResponsibilityTee-7-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "cronNodeResponsibilityTee-8-verification",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Cron Node Responsibility and TEE explain how scheduled work can remain safe when the runtime has more than one node. TEE means Task Execution Engine. It is a solution use case built on Nodics process and cron capabilities, not a separate framework product. This page belongs under Cron because node responsibility, handoff, recovery, and scheduled execution are operational concerns."
        },
        {
          "kind": "paragraph",
          "text": "For business users, the value is continuity. A scheduled business operation should not silently stop because one node went down. For developers and operators, the value is a clear contract for ownership, failover, audit, and recovery."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Responsibility flow",
          "anchor": "cronNodeResponsibilityTee-1-responsibility-flow"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  Cluster[\"Cron-capable cluster\"] --> Owner[\"Responsible node owns job\"]\n  Owner --> Down[\"Node unavailable\"]\n  Down --> Transfer[\"Another node takes responsibility\"]\n  Transfer --> Audit[\"Audit responsibility transfer\"]\n  Owner --> Return[\"Original node returns\"]\n  Return --> Restore[\"Responsibility can transfer back\"]"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business and technical model",
          "anchor": "cronNodeResponsibilityTee-2-business-and-technical-model"
        },
        {
          "kind": "table",
          "headers": [
            "Concern",
            "Required behavior"
          ],
          "rows": [
            [
              "Ownership",
              "Exactly one node should own a responsibility at a time."
            ],
            [
              "Failover",
              "Another eligible node can take responsibility when the owner is unavailable."
            ],
            [
              "Recovery",
              "Responsibility transfer must be audited and observable."
            ],
            [
              "TEE reference",
              "TEE documentation should link here as a concrete scheduled execution use case."
            ],
            [
              "Configuration",
              "Eligibility, heartbeat, retry, and timeout values must be documented."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customization and extension",
          "anchor": "cronNodeResponsibilityTee-3-customization-and-extension"
        },
        {
          "kind": "paragraph",
          "text": "Projects can add cron jobs, execution policies, node eligibility rules, and business-specific recovery behavior. Those changes should use Process/Cron contracts and project modules. A project should not create unmanaged timers that run outside the responsibility model, because operators would lose audit, retry, and failover evidence."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Operator view",
          "anchor": "cronNodeResponsibilityTee-4-operator-view"
        },
        {
          "kind": "paragraph",
          "text": "Operators need to see which node owns which responsibility, when ownership changed, which jobs are pending, which jobs failed, and whether a recovered node resumed its expected role. Dashboard, logs, audit entries, and health checks should align."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Project configuration points",
          "anchor": "cronNodeResponsibilityTee-5-project-configuration-points"
        },
        {
          "kind": "paragraph",
          "text": "Every project that relies on scheduled automation should document the configuration that controls ownership behavior. At minimum, include the node eligibility rule, heartbeat interval, timeout threshold, retry window, responsibility transfer policy, and the event or message used to notify other nodes. If the project changes the lock provider, storage provider, or cluster coordination strategy, the page must explain the business reason and the rollback path."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Reader and implementation contract",
          "anchor": "cronNodeResponsibilityTee-6-reader-and-implementation-contract"
        },
        {
          "kind": "paragraph",
          "text": "A beginner should understand that scheduled work is a governed capability, not just a timer. A business user should understand why responsibility transfer protects operations. A developer should understand the node ownership model, heartbeat or availability signal, event behavior, and job state transitions. An operator should see enough evidence to decide whether a job is healthy, transferred, stuck, failed, or ready for retry."
        },
        {
          "kind": "paragraph",
          "text": "TEE documentation should refer to this operational model because TEE is one of the strongest business use cases for reliable scheduled and task execution. If future implementations add more responsibility states, lock providers, or cluster coordination rules, this page and the TEE solution page must be updated together."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "cronNodeResponsibilityTee-7-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Treating cron as a single local timer instead of a governed runtime capability.",
            "Running the same job on multiple nodes without ownership control.",
            "Failing over without an audit record.",
            "Documenting TEE without linking back to Cron responsibility and Process task lifecycle.",
            "Hiding heartbeat and timeout configuration from operators."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "cronNodeResponsibilityTee-8-verification"
        },
        {
          "kind": "paragraph",
          "text": "Verify node responsibility with tests that simulate owner loss, takeover, recovery, and transfer-back behavior where supported. Browser or API evidence should show the current owner, job state, audit trail, and failure handling. TEE solution documentation should reference this page for scheduled execution responsibility."
        }
      ],
      "searchText": "Cron Node Responsibility and TEE explain how scheduled work can remain safe when the runtime has more than one node. TEE means Task Execution Engine. It is a solution use case built on Nodics process and cron capabilities, not a separate framework product. This page belongs under Cron because node responsibility, handoff, recovery, and scheduled execution are operational concerns.\n\nFor business users, the value is continuity. A scheduled business operation should not silently stop because one node went down. For developers and operators, the value is a clear contract for ownership, failover, audit, and recovery.\n\n## Responsibility flow\n\n```mermaid\nflowchart TD\n  Cluster[\"Cron-capable cluster\"] --> Owner[\"Responsible node owns job\"]\n  Owner --> Down[\"Node unavailable\"]\n  Down --> Transfer[\"Another node takes responsibility\"]\n  Transfer --> Audit[\"Audit responsibility transfer\"]\n  Owner --> Return[\"Original node returns\"]\n  Return --> Restore[\"Responsibility can transfer back\"]\n```\n\n## Business and technical model\n\n| Concern | Required behavior |\n| --- | --- |\n| Ownership | Exactly one node should own a responsibility at a time. |\n| Failover | Another eligible node can take responsibility when the owner is unavailable. |\n| Recovery | Responsibility transfer must be audited and observable. |\n| TEE reference | TEE documentation should link here as a concrete scheduled execution use case. |\n| Configuration | Eligibility, heartbeat, retry, and timeout values must be documented. |\n\n## Customization and extension\n\nProjects can add cron jobs, execution policies, node eligibility rules, and business-specific recovery behavior. Those changes should use Process/Cron contracts and project modules. A project should not create unmanaged timers that run outside the responsibility model, because operators would lose audit, retry, and failover evidence.\n\n## Operator view\n\nOperators need to see which node owns which responsibility, when ownership changed, which jobs are pending, which jobs failed, and whether a recovered node resumed its expected role. Dashboard, logs, audit entries, and health checks should align.\n\n## Project configuration points\n\nEvery project that relies on scheduled automation should document the configuration that controls ownership behavior. At minimum, include the node eligibility rule, heartbeat interval, timeout threshold, retry window, responsibility transfer policy, and the event or message used to notify other nodes. If the project changes the lock provider, storage provider, or cluster coordination strategy, the page must explain the business reason and the rollback path.\n\n## Reader and implementation contract\n\nA beginner should understand that scheduled work is a governed capability, not just a timer. A business user should understand why responsibility transfer protects operations. A developer should understand the node ownership model, heartbeat or availability signal, event behavior, and job state transitions. An operator should see enough evidence to decide whether a job is healthy, transferred, stuck, failed, or ready for retry.\n\nTEE documentation should refer to this operational model because TEE is one of the strongest business use cases for reliable scheduled and task execution. If future implementations add more responsibility states, lock providers, or cluster coordination rules, this page and the TEE solution page must be updated together.\n\n## Common mistakes\n\n- Treating cron as a single local timer instead of a governed runtime capability.\n- Running the same job on multiple nodes without ownership control.\n- Failing over without an audit record.\n- Documenting TEE without linking back to Cron responsibility and Process task lifecycle.\n- Hiding heartbeat and timeout configuration from operators.\n\n## Verification\n\nVerify node responsibility with tests that simulate owner loss, takeover, recovery, and transfer-back behavior where supported. Browser or API evidence should show the current owner, job state, audit trail, and failure handling. TEE solution documentation should reference this page for scheduled execution responsibility.\n",
      "previous": {
        "title": "Cron operations",
        "route": "/docs/framework/cron-operations"
      },
      "next": {
        "title": "Project Cron Customization",
        "route": "/docs/framework/cron-project-customization"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.process",
        "technicalModule": "cronjob",
        "owner": "cronjob",
        "sourcePath": "data/docs-v001/records/documentation/cronjobDocumentationRelease005ComponentData.js",
        "path": "data/docs-v001/records/documentation/cronjobDocumentationRelease005ComponentData.js",
        "wordCount": 566,
        "checksum": "3635ef9a0813975b17339e0544120fdf2ff6a2a2d53bfd45b5170718d842df00"
      },
      "slug": "cron-node-responsibility-tee",
      "locale": "en",
      "navigationGroup": "Cron Operations",
      "navigationGroupCode": "cron-operations",
      "navigationGroupOrder": 10,
      "navigationOrder": 20,
      "references": [
        {
          "documentId": "process.scheduled-automation",
          "owner": "workflow"
        },
        {
          "documentId": "process.process-cron-runtime",
          "owner": "workflow"
        }
      ]
    },
    "active": true
  },
  "record3": {
    "code": "nodicsDocsComponentcronProjectCustomization",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "cron.project-customization",
      "title": "Project Cron Customization",
      "route": "/docs/framework/cron-project-customization",
      "section": "cron-and-scheduled-automation",
      "sectionTitle": "Cron and Scheduled Automation",
      "group": "cron-and-scheduled-automation",
      "groupTitle": "Cron and Scheduled Automation",
      "parentId": "cron-and-scheduled-automation",
      "hierarchyPath": [
        "Cron and Scheduled Automation",
        "Project Cron Customization"
      ],
      "hierarchyDepth": 2,
      "documentType": "customization",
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
      "summary": "How customer projects add scheduled business work with job definitions, triggers, permissions, retry, audit, and tests.",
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
        "process.scheduled-automation",
        "process.process-cron-runtime"
      ],
      "sourceEvidence": [
        "../../../nodics.docs/data/manifest.json",
        "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        "package.json",
        "src/schemas",
        "src/service"
      ],
      "visualRequirements": [
        "diagram",
        "table"
      ],
      "searchKeywords": [
        "project-cron-customization",
        "scheduled-job-extension",
        "cron-project-module"
      ],
      "topicKeywords": [
        "Cron and Scheduled Automation",
        "Cron Operations",
        "Project Cron Customization"
      ],
      "headings": [
        {
          "text": "Project job model",
          "anchor": "cronProjectCustomization-1-project-job-model",
          "level": 2
        },
        {
          "text": "Implementation checklist",
          "anchor": "cronProjectCustomization-2-implementation-checklist",
          "level": 2
        },
        {
          "text": "Customization and extension",
          "anchor": "cronProjectCustomization-3-customization-and-extension",
          "level": 2
        },
        {
          "text": "Operator and QA impact",
          "anchor": "cronProjectCustomization-4-operator-and-qa-impact",
          "level": 2
        },
        {
          "text": "Configuration ownership",
          "anchor": "cronProjectCustomization-5-configuration-ownership",
          "level": 2
        },
        {
          "text": "Reader and implementation contract",
          "anchor": "cronProjectCustomization-6-reader-and-implementation-contract",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "cronProjectCustomization-7-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "cronProjectCustomization-8-verification",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Project Cron Customization explains how a customer project adds scheduled business work without editing reusable Process or Cron framework source. This topic is separate from cron operations because developers need a clear path for creating project-owned jobs, configuration, validation, testing, and operational evidence."
        },
        {
          "kind": "paragraph",
          "text": "For a business reader, scheduled work might mean nightly cleanup, catalog sync, email follow-up, price recalculation, analytics export, or workflow reminder. For a developer, it means a job definition, trigger, action, permission, retry behavior, logs, and tests."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Project job model",
          "anchor": "cronProjectCustomization-1-project-job-model"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Requirement[\"Business schedule\"] --> Project[\"Project cron module\"]\n  Project --> Definition[\"Job definition and trigger\"]\n  Definition --> Action[\"Action or service\"]\n  Action --> Evidence[\"Logs, audit, retry, and status\"]\n  Evidence --> Axis[\"Axis operation view\"]"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Implementation checklist",
          "anchor": "cronProjectCustomization-2-implementation-checklist"
        },
        {
          "kind": "table",
          "headers": [
            "Area",
            "What to define"
          ],
          "rows": [
            [
              "Job owner",
              "Project module and business capability."
            ],
            [
              "Trigger",
              "Schedule, timezone, activation state, and retry window."
            ],
            [
              "Action",
              "Service, adapter, or pipeline step to execute."
            ],
            [
              "Permissions",
              "Who can view, pause, resume, retry, or cancel."
            ],
            [
              "Data impact",
              "Records changed, idempotency key, and rollback behavior."
            ],
            [
              "Verification",
              "Unit tests, integration tests, logs, and browser evidence."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customization and extension",
          "anchor": "cronProjectCustomization-3-customization-and-extension"
        },
        {
          "kind": "paragraph",
          "text": "Start in the customer project. Add a project cron module or project Process extension that declares the job and points to a service or pipeline owned by the project capability. Use configuration for schedules and provider choices. Use events when the job must notify other nodes or invalidate runtime state. Use Axis metadata so administrators can see status and action buttons."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Operator and QA impact",
          "anchor": "cronProjectCustomization-4-operator-and-qa-impact"
        },
        {
          "kind": "paragraph",
          "text": "Operators need to know whether a job is active, when it last ran, what it changed, and how to retry safely. QA owners need acceptance data that proves a fresh schema can register the job, execute it, recover from failure, and avoid duplicate side effects."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Configuration ownership",
          "anchor": "cronProjectCustomization-5-configuration-ownership"
        },
        {
          "kind": "paragraph",
          "text": "Project teams should keep cron behavior configurable from the project layer wherever the schedule or provider choice can change between customers or environments. Document the configuration key, default value, accepted values, runtime reload behavior, and who is allowed to change it from Axis. If a job updates commerce, content, media, or integration data, include the target catalog, tenant, site, and approval or publishing dependency so operators can understand the business blast radius before running it."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Reader and implementation contract",
          "anchor": "cronProjectCustomization-6-reader-and-implementation-contract"
        },
        {
          "kind": "paragraph",
          "text": "A beginner should be able to recognize the difference between a business schedule and a technical execution mechanism. A business user should know who can pause, resume, retry, or inspect the job. A developer should know where to define the trigger, where the service or pipeline lives, and how to keep the job idempotent. An operator should know which dashboard, log, audit record, or API proves the job state."
        },
        {
          "kind": "paragraph",
          "text": "Project cron documentation should be updated every time a customer adds a new scheduled operation. The page must include the schedule, timezone, input data, side effects, retry policy, permission model, runtime owner, and acceptance evidence. Without those details, a scheduled operation becomes production risk instead of enterprise automation."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "cronProjectCustomization-7-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Adding a timer in application startup code.",
            "Hardcoding a schedule where a project configuration should own it.",
            "Missing idempotency for jobs that call external systems.",
            "Forgetting Axis visibility for business operators.",
            "Testing only success and not retry, cancellation, or disabled state."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "cronProjectCustomization-8-verification"
        },
        {
          "kind": "paragraph",
          "text": "Verify a project cron customization by loading the project module in the Process runtime, confirming the job registration, running the trigger or manual execution path, checking logs and audit evidence, and validating that disabled or failed jobs behave as documented."
        }
      ],
      "searchText": "Project Cron Customization explains how a customer project adds scheduled business work without editing reusable Process or Cron framework source. This topic is separate from cron operations because developers need a clear path for creating project-owned jobs, configuration, validation, testing, and operational evidence.\n\nFor a business reader, scheduled work might mean nightly cleanup, catalog sync, email follow-up, price recalculation, analytics export, or workflow reminder. For a developer, it means a job definition, trigger, action, permission, retry behavior, logs, and tests.\n\n## Project job model\n\n```mermaid\nflowchart LR\n  Requirement[\"Business schedule\"] --> Project[\"Project cron module\"]\n  Project --> Definition[\"Job definition and trigger\"]\n  Definition --> Action[\"Action or service\"]\n  Action --> Evidence[\"Logs, audit, retry, and status\"]\n  Evidence --> Axis[\"Axis operation view\"]\n```\n\n## Implementation checklist\n\n| Area | What to define |\n| --- | --- |\n| Job owner | Project module and business capability. |\n| Trigger | Schedule, timezone, activation state, and retry window. |\n| Action | Service, adapter, or pipeline step to execute. |\n| Permissions | Who can view, pause, resume, retry, or cancel. |\n| Data impact | Records changed, idempotency key, and rollback behavior. |\n| Verification | Unit tests, integration tests, logs, and browser evidence. |\n\n## Customization and extension\n\nStart in the customer project. Add a project cron module or project Process extension that declares the job and points to a service or pipeline owned by the project capability. Use configuration for schedules and provider choices. Use events when the job must notify other nodes or invalidate runtime state. Use Axis metadata so administrators can see status and action buttons.\n\n## Operator and QA impact\n\nOperators need to know whether a job is active, when it last ran, what it changed, and how to retry safely. QA owners need acceptance data that proves a fresh schema can register the job, execute it, recover from failure, and avoid duplicate side effects.\n\n## Configuration ownership\n\nProject teams should keep cron behavior configurable from the project layer wherever the schedule or provider choice can change between customers or environments. Document the configuration key, default value, accepted values, runtime reload behavior, and who is allowed to change it from Axis. If a job updates commerce, content, media, or integration data, include the target catalog, tenant, site, and approval or publishing dependency so operators can understand the business blast radius before running it.\n\n## Reader and implementation contract\n\nA beginner should be able to recognize the difference between a business schedule and a technical execution mechanism. A business user should know who can pause, resume, retry, or inspect the job. A developer should know where to define the trigger, where the service or pipeline lives, and how to keep the job idempotent. An operator should know which dashboard, log, audit record, or API proves the job state.\n\nProject cron documentation should be updated every time a customer adds a new scheduled operation. The page must include the schedule, timezone, input data, side effects, retry policy, permission model, runtime owner, and acceptance evidence. Without those details, a scheduled operation becomes production risk instead of enterprise automation.\n\n## Common mistakes\n\n- Adding a timer in application startup code.\n- Hardcoding a schedule where a project configuration should own it.\n- Missing idempotency for jobs that call external systems.\n- Forgetting Axis visibility for business operators.\n- Testing only success and not retry, cancellation, or disabled state.\n\n## Verification\n\nVerify a project cron customization by loading the project module in the Process runtime, confirming the job registration, running the trigger or manual execution path, checking logs and audit evidence, and validating that disabled or failed jobs behave as documented.\n",
      "previous": {
        "title": "Cron Node Responsibility and TEE",
        "route": "/docs/framework/cron-node-responsibility-tee"
      },
      "next": {
        "title": "Process and Cronjob Shared Runtime",
        "route": "/docs/framework/process/process-cron-runtime"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.process",
        "technicalModule": "cronjob",
        "owner": "cronjob",
        "sourcePath": "data/docs-v001/records/documentation/cronjobDocumentationRelease005ComponentData.js",
        "path": "data/docs-v001/records/documentation/cronjobDocumentationRelease005ComponentData.js",
        "wordCount": 570,
        "checksum": "afd997df573e0f3a45efeb4a089c0afc86dc680e4d333dd4494a880c187cd086"
      },
      "slug": "cron-project-customization",
      "locale": "en",
      "navigationGroup": "Cron Operations",
      "navigationGroupCode": "cron-operations",
      "navigationGroupOrder": 10,
      "navigationOrder": 30,
      "references": [
        {
          "documentId": "process.scheduled-automation",
          "owner": "workflow"
        },
        {
          "documentId": "process.process-cron-runtime",
          "owner": "workflow"
        }
      ]
    },
    "active": true
  },
  "record4": {
    "code": "nodicsDocsComponentprocessCronjobDataAuthoring",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "process.cronjob-data-authoring",
      "title": "CronJob Data Authoring",
      "route": "/docs/framework/process-cronjob-data-authoring",
      "section": "cron-and-scheduled-automation",
      "sectionTitle": "Cron and Scheduled Automation",
      "group": "cron-and-scheduled-automation",
      "groupTitle": "Cron and Scheduled Automation",
      "parentId": "cron-and-scheduled-automation",
      "hierarchyPath": [
        "Cron and Scheduled Automation",
        "CronJob Data Authoring"
      ],
      "hierarchyDepth": 2,
      "documentType": "how-to",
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
      "summary": "How CronJob records, headers, schedules, execution policy, retry, idempotency, and Process server ownership are authored and verified.",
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
        "cron.operations",
        "process.process-cron-runtime",
        "cron.project-customization"
      ],
      "sourceEvidence": [
        "../../../nodics.docs/data/manifest.json",
        "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        "package.json",
        "../../../nodics.wcms/modules/media/data/init-v001/headers/jobs/mediaCleanupRetentionJobHeader.js",
        "../../../nodics.foundation/modules/nData/nImport/import/src/service/import/defaultImportService.js",
        "src/schemas",
        "src/service"
      ],
      "visualRequirements": [
        "diagram",
        "table",
        "code-example",
        "troubleshooting-matrix"
      ],
      "searchKeywords": [
        "cronjob",
        "scheduled-job",
        "data-authoring",
        "retry",
        "idempotency"
      ],
      "topicKeywords": [
        "Cron and Scheduled Automation",
        "Scheduled Automation Triggers",
        "CronJob Data Authoring"
      ],
      "headings": [
        {
          "text": "Source map",
          "anchor": "processCronjobDataAuthoring-1-source-map",
          "level": 2
        },
        {
          "text": "Data shape",
          "anchor": "processCronjobDataAuthoring-2-data-shape",
          "level": 2
        },
        {
          "text": "Header contract",
          "anchor": "processCronjobDataAuthoring-3-header-contract",
          "level": 2
        },
        {
          "text": "Runtime behavior",
          "anchor": "processCronjobDataAuthoring-4-runtime-behavior",
          "level": 2
        },
        {
          "text": "Customization and extension guidance",
          "anchor": "processCronjobDataAuthoring-5-customization-and-extension-guidance",
          "level": 2
        },
        {
          "text": "Implementation handoff",
          "anchor": "processCronjobDataAuthoring-6-implementation-handoff",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "processCronjobDataAuthoring-7-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "processCronjobDataAuthoring-8-verification",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "CronJob release data declares a schedule and execution target for the Cron owner in the Process runtime. It does not grant target permissions or guarantee successful timer activation. Governed inactive schedule drafts are a separate, disabled-by-default owner journey. Job schema state, last execution status and reviewed lifecycle evidence have distinct meanings. For beginners, begin with the inactive job and matching import header shown below, using an approved target rather than a real production command. Validate the node, tenant, trigger and schedule before reviewed activation. Observe scheduler state and execution status separately, and practice pause/deactivation with acknowledged revisions before planning retries; a timer does not make its target operation idempotent."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Source map",
          "anchor": "processCronjobDataAuthoring-1-source-map"
        },
        {
          "kind": "paragraph",
          "text": "A developer should pair the shown job record with its matching header and test target dispatch independently of the timer. Preserve Process runtime/node/tenant admission and the target owner's idempotency contract. Add failure and uncertain-acknowledgement tests before activating a schedule; unsupported retryPolicy fields must not be treated as scheduler guarantees."
        },
        {
          "kind": "table",
          "headers": [
            "Owner-relative source",
            "Responsibility"
          ],
          "rows": [
            [
              "src/schemas/schemas.js; src/lib/cronJob.js",
              "Required fields/enums and cron package wrapper."
            ],
            [
              "src/service/cronjob/defaultCronJobRuntimeService.js",
              "Tenant/node/date admission, pool and bounded runtime bookkeeping."
            ],
            [
              "src/service/trigger/defaultCronJobTriggerHandlerService.js",
              "processTrigger/startNode/internal/external target dispatch and optional errorNode."
            ],
            [
              "src/service/interceptor/defaultStartValueValidatorInterceptorService.js; defaultJobActivatorInterceptorService.js",
              "Date normalization and best-effort activation of active NEW saves."
            ],
            [
              "src/service/cronjob/defaultCronJobScheduleDraftService.js; defaultCronJobScheduleLifecycleService.js",
              "Scoped review, inactive insert, reviewed activation/deactivation and uncertain-outcome inspection."
            ],
            [
              "data/core-v001/headers/jobs/defaultIndexerJobsHeader.js",
              "Existing cronjob/schemaName/saveAll/dataFilePrefix/query header shape."
            ],
            [
              "llm/contracts/inactive-schedule-drafts.md; canonical process.runtime-lifecycle#processRuntimeLifecycle-6-scheduled-triggers",
              "Human draft/activation contract and separate Process trigger authority."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Data shape",
          "anchor": "processCronjobDataAuthoring-2-data-shape"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Release[\"Declarative release record + header\"] --> Import[\"nImport target authorization\"]\n  Import --> Schema[\"cronJob validation / date normalization\"]\n  Schema --> Admission[\"Exact tenant/node/runtime admission\"]\n  Admission --> Timer[\"Cron-owned timer\"]\n  Timer --> Target[\"Authorized owning target / Process trigger\"]\n  Target --> Evidence[\"Execution status and owner history\"]"
        },
        {
          "kind": "code",
          "language": "js",
          "text": "// records/jobs/exampleJobsData.js\nmodule.exports = {\n  exampleSchedule: {\n    code: 'exampleSchedule',\n    name: 'Example scheduled process',\n    active: false,\n    runOnNode: 'node0',\n    runOnInit: false,\n    trigger: { expression: '0 0 1 * * *' },\n    start: '2026-10-01T00:00:00.000Z',\n    priority: 0,\n    status: 'NEW',\n    state: 'NEW',\n    jobDetail: { processTrigger: { triggerCode: 'exampleTrigger', context: {} } }\n  }\n};"
        },
        {
          "kind": "paragraph",
          "text": "This schema-shaped authoring example is deliberately inactive and has a fixed valid ISO start date; the existing start-value interceptor normalizes it to a Date. runOnNode, trigger and start are required; runOnInit defaults false, priority0 and state/status NEW. Actual deployment node0 and Process trigger exampleTrigger must exist and be authorized before activation. The expression has seconds/minutes/hours/day/month/week fields: 01:00 daily in the effective runtime timezone, not necessarily UTC. start is admission timing, not a timezone declaration."
        },
        {
          "kind": "paragraph",
          "text": "status is the last result NEW/SUCCESS/ERROR. state is scheduler state NEW/RUNNING/ACTIVE/PAUSED/STOPED/CREATED/REMOVED (STOPED is the source enum spelling). Neither is a three-attempt retry policy. cronExpression, targetService, targetOperation and retryPolicy.maximumAttempts are not the demonstrated schema/dispatcher contract. Schema validity alone does not prove target availability or timer execution."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Header contract",
          "anchor": "processCronjobDataAuthoring-3-header-contract"
        },
        {
          "kind": "paragraph",
          "text": "Use a matching header and record prefix in the owning data release. The target module key is cronjob, schemaName is cronJob, operation saveAll and query code:'$code'. Tenant selection remains in the authorized header/import context, not an arbitrary field copied from a spreadsheet."
        },
        {
          "kind": "code",
          "language": "js",
          "text": "// headers/jobs/exampleJobsHeader.js\nmodule.exports = {\n  cronjob: {\n    exampleJobs: {\n      options: {\n        enabled: true,\n        schemaName: 'cronJob',\n        operation: 'saveAll',\n        dataFilePrefix: 'exampleJobsData'\n      },\n      query: { code: '$code' }\n    }\n  }\n};"
        },
        {
          "kind": "paragraph",
          "text": "A generic active NEW save can trigger the best-effort activator asynchronously; its save acknowledgement does not prove timer creation/start. Keep released examples inactive and inspect exact tenant/code/node runtime state before any activation claim. Do not use generic save to bypass the reviewed draft journey."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Runtime behavior",
          "anchor": "processCronjobDataAuthoring-4-runtime-behavior"
        },
        {
          "kind": "paragraph",
          "text": "createJob requires a tenant and nonblank trigger, refuses a future start or expired end, and requires this node to match runOnNode or the owner's temporary responsibility node. The wrapper validates trigger.expression/jobDetail and uses the cron package, then gates ticks on active/not-paused/not-running and started server/node state. The per-wrapper running guard is not distributed exactly-once execution."
        },
        {
          "kind": "table",
          "headers": [
            "jobDetail target",
            "Implemented dispatch"
          ],
          "rows": [
            [
              "processTrigger",
              "Uses fresh Cron operational authority and canonical DMS ownership routing. A locally owned OPERATIONAL Workflow invokes DefaultProcessRuntimeLifecycleService.executeTrigger; otherwise the configured cronjob.processTriggerConnection receives one authenticated POST /internal/triggers/:triggerCode/fire. Missing code, routing authority, local executor or remote binding rejects ERR_JOB_00008; no automatic transport replay occurs."
            ],
            [
              "startNode",
              "Invokes an existing SERVICE method named Service.operation; business logic remains in that owner, not data."
            ],
            [
              "internal / external",
              "Uses existing DefaultModuleService request builders/transport with configured target metadata; these are privileged deployment targets, not browser-selected endpoints."
            ],
            [
              "errorNode (optional)",
              "Runs the configured owner error handler before recording failed execution; not a generic bounded retry engine."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "For a Process target, Cron stamps source, cronJobCode, cronJobTenant, scheduledExpression and firedAt after configured context. These fields are provenance, not authorization. Process owns trigger admission and published definition/version execution. Cron requires operational authority before target dispatch; timer bookkeeping uses only the runtime owner's private wrapper binding and exact tenant/code/runOnNode acknowledgement."
        },
        {
          "kind": "paragraph",
          "text": "Success records status SUCCESS; failure records ERROR with bounded stable owner diagnostics. After either outcome, getIdleState preserves the current wrapper scheduler state: STOPED when inactive, PAUSED when paused, otherwise ACTIVE. A one-off admitted run does not activate an inactive schedule. Manual runs and scheduled ticks share the same pooled running guard; overlap skips or rejects without an automatic replay. Optional execution-log persistence is separate and can fail. No generic maximumAttempts policy or distributed exactly-once guarantee is established. The target owner defines idempotency and recovery for uncertain effects; a new firedAt-derived correlation is not global business deduplication."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customization and extension guidance",
          "anchor": "processCronjobDataAuthoring-5-customization-and-extension-guidance"
        },
        {
          "kind": "paragraph",
          "text": "Use the Cron approval APIs for target choices and the existing Cron and Process seams for validators and owner handlers. Keep fixed deployment runtime/node choices, trusted tenant/enterprise identity and owner permissions. Inactive drafts require cronjob.scheduleDrafts.enabled (defaultfalse), an exact scoped Cron target approval and verified human cronjob.lifecycle.manage admission. Preview accepts code/name/targetCode/expression; confirmed creation rechecks the review digest, current actor and current target approval and uses insertOnly to persist active:false/runOnInit:false with NEW state/status. Browser handler/URL/node/context/version overrides are not allowed."
        },
        {
          "kind": "paragraph",
          "text": "Reviewed activation is independently off by default through activationEnabled:false. The existing lifecycle service rechecks the original scoped draft, selected Process published target and expectedRevision, records revision-CAS intent before one runtime dispatch and verifies the matching timer. Inspection/reconciliation never dispatch. Generic success text or a missing pool entry is not activation/deactivation proof. No scheduleDraft/lifecycle receipt metadata should be hand-authored into the release example."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Implementation handoff",
          "anchor": "processCronjobDataAuthoring-6-implementation-handoff"
        },
        {
          "kind": "paragraph",
          "text": "Retain purpose, exact target, schedule/timezone, tenant/node/runtime, owner idempotency, safe timeout/error classification and sanitized execution history. For failed or uncertain work, inspect target side effects and Cron execution/bookkeeping separately before authorizing another run. An inactive draft's unknown save outcome uses original code/review digest inspection; absence is not permission to insert again."
        },
        {
          "kind": "paragraph",
          "text": "For an activation/deactivation lost acknowledgement, retain original intent/revision and inspect/reconcile through the owner without redispatch. Confirm exact matching timer and persisted record. Pause a qualified running job through the existing owner only after reviewing in-flight work; use reviewed DEACTIVATE for an owner-issued schedule draft and verify INACTIVE evidence. Deactivation may remain available when new activation is disabled. Do not kill unrelated nodes, directly edit pool state or elevate Cron bookkeeping identity into business target authority."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "processCronjobDataAuthoring-7-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Using cronExpression/targetService/targetOperation or a fictitious retryPolicy instead of trigger/jobDetail.",
            "Treating save success, state ACTIVE or status SUCCESS as distributed exactly-once evidence.",
            "Activating imported defaults before target/node/tenant qualification.",
            "Replaying an uncertain insert/activation rather than inspecting its original scope/revision.",
            "Bypassing Process trigger authority or leaking credentials/recipient data in execution logs."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "processCronjobDataAuthoring-8-verification"
        },
        {
          "kind": "paragraph",
          "text": "Statically validate every required cronJob field/default/enum, fixed date normalization, cron syntax and matching header prefix/query before import. Required runtime qualification includes wrong tenant/node, future/expired dates, invalid trigger, unavailable Process target, inactive/no-runOnInit behavior, optional error handler, concurrent ticks and uncertain persistence/activation acknowledgements. Qualify owner-operation idempotency and explicit pause/deactivation recovery independently."
        }
      ],
      "searchText": "CronJob release data declares a schedule and execution target for the Cron owner in the Process runtime. It does not grant target permissions or guarantee successful timer activation. Governed inactive schedule drafts are a separate, disabled-by-default owner journey. Job schema state, last execution status and reviewed lifecycle evidence have distinct meanings. For beginners, begin with the inactive job and matching import header shown below, using an approved target rather than a real production command. Validate the node, tenant, trigger and schedule before reviewed activation. Observe scheduler state and execution status separately, and practice pause/deactivation with acknowledged revisions before planning retries; a timer does not make its target operation idempotent.\n\n## Source map\n\nA developer should pair the shown job record with its matching header and test target dispatch independently of the timer. Preserve Process runtime/node/tenant admission and the target owner's idempotency contract. Add failure and uncertain-acknowledgement tests before activating a schedule; unsupported retryPolicy fields must not be treated as scheduler guarantees.\n\n| Owner-relative source | Responsibility |\n| --- | --- |\n| src/schemas/schemas.js; src/lib/cronJob.js | Required fields/enums and cron package wrapper. |\n| src/service/cronjob/defaultCronJobRuntimeService.js | Tenant/node/date admission, pool and bounded runtime bookkeeping. |\n| src/service/trigger/defaultCronJobTriggerHandlerService.js | processTrigger/startNode/internal/external target dispatch and optional errorNode. |\n| src/service/interceptor/defaultStartValueValidatorInterceptorService.js; defaultJobActivatorInterceptorService.js | Date normalization and best-effort activation of active NEW saves. |\n| src/service/cronjob/defaultCronJobScheduleDraftService.js; defaultCronJobScheduleLifecycleService.js | Scoped review, inactive insert, reviewed activation/deactivation and uncertain-outcome inspection. |\n| data/core-v001/headers/jobs/defaultIndexerJobsHeader.js | Existing cronjob/schemaName/saveAll/dataFilePrefix/query header shape. |\n| llm/contracts/inactive-schedule-drafts.md; canonical process.runtime-lifecycle#processRuntimeLifecycle-6-scheduled-triggers | Human draft/activation contract and separate Process trigger authority. |\n\n## Data shape\n\n```mermaid\nflowchart LR\n  Release[\"Declarative release record + header\"] --> Import[\"nImport target authorization\"]\n  Import --> Schema[\"cronJob validation / date normalization\"]\n  Schema --> Admission[\"Exact tenant/node/runtime admission\"]\n  Admission --> Timer[\"Cron-owned timer\"]\n  Timer --> Target[\"Authorized owning target / Process trigger\"]\n  Target --> Evidence[\"Execution status and owner history\"]\n```\n\n```js\n// records/jobs/exampleJobsData.js\nmodule.exports = {\n  exampleSchedule: {\n    code: 'exampleSchedule',\n    name: 'Example scheduled process',\n    active: false,\n    runOnNode: 'node0',\n    runOnInit: false,\n    trigger: { expression: '0 0 1 * * *' },\n    start: '2026-10-01T00:00:00.000Z',\n    priority: 0,\n    status: 'NEW',\n    state: 'NEW',\n    jobDetail: { processTrigger: { triggerCode: 'exampleTrigger', context: {} } }\n  }\n};\n```\n\nThis schema-shaped authoring example is deliberately inactive and has a fixed valid ISO start date; the existing start-value interceptor normalizes it to a Date. runOnNode, trigger and start are required; runOnInit defaults false, priority0 and state/status NEW. Actual deployment node0 and Process trigger exampleTrigger must exist and be authorized before activation. The expression has seconds/minutes/hours/day/month/week fields: 01:00 daily in the effective runtime timezone, not necessarily UTC. start is admission timing, not a timezone declaration.\n\nstatus is the last result NEW/SUCCESS/ERROR. state is scheduler state NEW/RUNNING/ACTIVE/PAUSED/STOPED/CREATED/REMOVED (STOPED is the source enum spelling). Neither is a three-attempt retry policy. cronExpression, targetService, targetOperation and retryPolicy.maximumAttempts are not the demonstrated schema/dispatcher contract. Schema validity alone does not prove target availability or timer execution.\n\n## Header contract\n\nUse a matching header and record prefix in the owning data release. The target module key is cronjob, schemaName is cronJob, operation saveAll and query code:'$code'. Tenant selection remains in the authorized header/import context, not an arbitrary field copied from a spreadsheet.\n\n```js\n// headers/jobs/exampleJobsHeader.js\nmodule.exports = {\n  cronjob: {\n    exampleJobs: {\n      options: {\n        enabled: true,\n        schemaName: 'cronJob',\n        operation: 'saveAll',\n        dataFilePrefix: 'exampleJobsData'\n      },\n      query: { code: '$code' }\n    }\n  }\n};\n```\n\nA generic active NEW save can trigger the best-effort activator asynchronously; its save acknowledgement does not prove timer creation/start. Keep released examples inactive and inspect exact tenant/code/node runtime state before any activation claim. Do not use generic save to bypass the reviewed draft journey.\n\n## Runtime behavior\n\ncreateJob requires a tenant and nonblank trigger, refuses a future start or expired end, and requires this node to match runOnNode or the owner's temporary responsibility node. The wrapper validates trigger.expression/jobDetail and uses the cron package, then gates ticks on active/not-paused/not-running and started server/node state. The per-wrapper running guard is not distributed exactly-once execution.\n\n| jobDetail target | Implemented dispatch |\n| --- | --- |\n| processTrigger | Uses fresh Cron operational authority and canonical DMS ownership routing. A locally owned OPERATIONAL Workflow invokes DefaultProcessRuntimeLifecycleService.executeTrigger; otherwise the configured cronjob.processTriggerConnection receives one authenticated POST /internal/triggers/:triggerCode/fire. Missing code, routing authority, local executor or remote binding rejects ERR_JOB_00008; no automatic transport replay occurs. |\n| startNode | Invokes an existing SERVICE method named Service.operation; business logic remains in that owner, not data. |\n| internal / external | Uses existing DefaultModuleService request builders/transport with configured target metadata; these are privileged deployment targets, not browser-selected endpoints. |\n| errorNode (optional) | Runs the configured owner error handler before recording failed execution; not a generic bounded retry engine. |\n\nFor a Process target, Cron stamps source, cronJobCode, cronJobTenant, scheduledExpression and firedAt after configured context. These fields are provenance, not authorization. Process owns trigger admission and published definition/version execution. Cron requires operational authority before target dispatch; timer bookkeeping uses only the runtime owner's private wrapper binding and exact tenant/code/runOnNode acknowledgement.\n\nSuccess records status SUCCESS; failure records ERROR with bounded stable owner diagnostics. After either outcome, getIdleState preserves the current wrapper scheduler state: STOPED when inactive, PAUSED when paused, otherwise ACTIVE. A one-off admitted run does not activate an inactive schedule. Manual runs and scheduled ticks share the same pooled running guard; overlap skips or rejects without an automatic replay. Optional execution-log persistence is separate and can fail. No generic maximumAttempts policy or distributed exactly-once guarantee is established. The target owner defines idempotency and recovery for uncertain effects; a new firedAt-derived correlation is not global business deduplication.\n\n## Customization and extension guidance\n\nUse the Cron approval APIs for target choices and the existing Cron and Process seams for validators and owner handlers. Keep fixed deployment runtime/node choices, trusted tenant/enterprise identity and owner permissions. Inactive drafts require cronjob.scheduleDrafts.enabled (defaultfalse), an exact scoped Cron target approval and verified human cronjob.lifecycle.manage admission. Preview accepts code/name/targetCode/expression; confirmed creation rechecks the review digest, current actor and current target approval and uses insertOnly to persist active:false/runOnInit:false with NEW state/status. Browser handler/URL/node/context/version overrides are not allowed.\n\nReviewed activation is independently off by default through activationEnabled:false. The existing lifecycle service rechecks the original scoped draft, selected Process published target and expectedRevision, records revision-CAS intent before one runtime dispatch and verifies the matching timer. Inspection/reconciliation never dispatch. Generic success text or a missing pool entry is not activation/deactivation proof. No scheduleDraft/lifecycle receipt metadata should be hand-authored into the release example.\n\n## Implementation handoff\n\nRetain purpose, exact target, schedule/timezone, tenant/node/runtime, owner idempotency, safe timeout/error classification and sanitized execution history. For failed or uncertain work, inspect target side effects and Cron execution/bookkeeping separately before authorizing another run. An inactive draft's unknown save outcome uses original code/review digest inspection; absence is not permission to insert again.\n\nFor an activation/deactivation lost acknowledgement, retain original intent/revision and inspect/reconcile through the owner without redispatch. Confirm exact matching timer and persisted record. Pause a qualified running job through the existing owner only after reviewing in-flight work; use reviewed DEACTIVATE for an owner-issued schedule draft and verify INACTIVE evidence. Deactivation may remain available when new activation is disabled. Do not kill unrelated nodes, directly edit pool state or elevate Cron bookkeeping identity into business target authority.\n\n## Common mistakes\n\n- Using cronExpression/targetService/targetOperation or a fictitious retryPolicy instead of trigger/jobDetail.\n- Treating save success, state ACTIVE or status SUCCESS as distributed exactly-once evidence.\n- Activating imported defaults before target/node/tenant qualification.\n- Replaying an uncertain insert/activation rather than inspecting its original scope/revision.\n- Bypassing Process trigger authority or leaking credentials/recipient data in execution logs.\n\n## Verification\n\nStatically validate every required cronJob field/default/enum, fixed date normalization, cron syntax and matching header prefix/query before import. Required runtime qualification includes wrong tenant/node, future/expired dates, invalid trigger, unavailable Process target, inactive/no-runOnInit behavior, optional error handler, concurrent ticks and uncertain persistence/activation acknowledgements. Qualify owner-operation idempotency and explicit pause/deactivation recovery independently.\n",
      "previous": {
        "title": "Workflow and BPM Source Map",
        "route": "/docs/framework/process-workflow-bpm-source-map"
      },
      "next": {
        "title": "Release and Upgrade Compatibility",
        "route": "/docs/framework/framework-release-upgrade-compatibility"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.process",
        "technicalModule": "cronjob",
        "owner": "cronjob",
        "sourcePath": "data/docs-v001/records/documentation/cronjobDocumentationRelease005ComponentData.js",
        "path": "data/docs-v001/records/documentation/cronjobDocumentationRelease005ComponentData.js",
        "wordCount": 1320,
        "checksum": "00c31b4145ae93b2a80835759ee91215d1301bf445aa39d6c740cbd4a1fb61d7"
      },
      "slug": "process-cronjob-data-authoring",
      "locale": "en",
      "navigationGroup": "Scheduled Automation Triggers",
      "navigationGroupCode": "scheduled-automation-triggers",
      "navigationGroupOrder": 10,
      "navigationOrder": 40,
      "references": [
        {
          "documentId": "cron.operations",
          "owner": "cronjob"
        },
        {
          "documentId": "process.process-cron-runtime",
          "owner": "workflow"
        },
        {
          "documentId": "cron.project-customization",
          "owner": "cronjob"
        },
        {
          "documentId": "process.runtime-lifecycle",
          "owner": "workflow"
        }
      ]
    },
    "active": true
  }
};
