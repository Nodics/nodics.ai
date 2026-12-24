/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module rulesEvaluation/data/docs-v001/records/documentation/rulesEvaluationDocumentationRelease002ComponentData
 * @owner rulesEvaluation
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Canonical module-owned documentation CMS component records. */
module.exports = {
  "nodicsDocsComponentrulesDeterministicEvaluation": {
    "code": "nodicsDocsComponentrulesDeterministicEvaluation",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "rules.deterministic-evaluation",
      "title": "Deterministic Rules Evaluation",
      "route": "/docs/framework/rules-deterministic-evaluation",
      "section": "pipeline-and-business-logic-orchestration",
      "sectionTitle": "Pipeline and Business Logic Orchestration",
      "group": "pipeline-and-business-logic-orchestration",
      "groupTitle": "Pipeline and Business Logic Orchestration",
      "parentId": "pipeline-and-business-logic-orchestration",
      "hierarchyPath": [
        "Pipeline and Business Logic Orchestration",
        "Deterministic Rules Evaluation"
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
        "implementation partner",
        "rulesEvaluation capability owner"
      ],
      "technicalAudience": [
        "architect",
        "developer",
        "operator",
        "qa engineer",
        "ai tool"
      ],
      "summary": "Deterministic Rules Evaluation: source-backed behavior, ownership, extension, failure handling and acceptance boundaries.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.2",
      "maturityState": "partial",
      "implementationState": "source-verified",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "copilot.rules-inspection",
        "loyalty.wallets-rewards-ledger"
      ],
      "sourceEvidence": [
        "src/service/defaultRuleEvaluationService.js",
        "src/service/defaultRuleGroupEvaluationService.js",
        "src/service/defaultRuleConditionEvaluationService.js",
        "src/service/defaultRulePropertyResolutionService.js",
        "src/service/defaultScoreBandResolutionService.js",
        "src/service/defaultRuleQualityService.js",
        "src/service/defaultRuleSimulationService.js",
        "test/ruleEvaluationContract.test.js",
        "llm/contracts/README.md",
        "../rulesCore/src/service/defaultRulePropertyCatalogueRegistryService.js",
        "../rulesApi/src/router/routers.js",
        "../rulesApi/src/service/defaultRuleManagementService.js",
        "../rulesApi/src/service/defaultRuleApprovalService.js",
        "../rulesApi/test/rulesProcessOwnerRouting.test.js",
        "../rulesApi/test/ruleAuthoringContract.test.js"
      ],
      "visualRequirements": [
        "diagram",
        "table"
      ],
      "searchKeywords": [
        "rulesEvaluation",
        "source-backed",
        "ownership",
        "operations"
      ],
      "topicKeywords": [
        "Deterministic Rules Evaluation",
        "Pipeline and Business Logic Orchestration"
      ],
      "headings": [
        {
          "text": "Deterministic Rules Evaluation",
          "anchor": "rules-deterministic-evaluation",
          "level": 1
        },
        {
          "text": "Engine ownership and business result",
          "anchor": "rulesDeterministicEvaluation-1-engine-ownership-and-business-result",
          "level": 2
        },
        {
          "text": "Availability quality and group logic",
          "anchor": "rulesDeterministicEvaluation-2-availability-quality-and-group-logic",
          "level": 2
        },
        {
          "text": "Scores bands and reproducibility",
          "anchor": "rulesDeterministicEvaluation-3-scores-bands-and-reproducibility",
          "level": 2
        },
        {
          "text": "Verification and recovery",
          "anchor": "rulesDeterministicEvaluation-4-verification-and-recovery",
          "level": 2
        },
        {
          "text": "Customize and extend safely",
          "anchor": "rules-evaluation-customize-and-extend-safely",
          "level": 2
        },
        {
          "text": "Documentation selection assets and acceptance",
          "anchor": "rulesDeterministicEvaluation-5-documentation-selection-assets-and-acceptance",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "rules-deterministic-evaluation-common-mistakes",
          "level": 2
        },
        {
          "text": "Structured authoring and exact revision review",
          "anchor": "rules-deterministic-evaluation-frozen-document-review",
          "level": 2
        },
        {
          "text": "From a proposed rule to a saved simulation",
          "anchor": "rules-api-draft",
          "level": 2
        },
        {
          "text": "How Process applies a decision",
          "anchor": "rules-api-review",
          "level": 2
        },
        {
          "text": "Recover a review without duplicating its effects",
          "anchor": "rules-api-recovery",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "heading",
          "level": 1,
          "text": "Deterministic Rules Evaluation",
          "anchor": "rules-deterministic-evaluation"
        },
        {
          "kind": "paragraph",
          "text": "For a beginner, rules evaluation means comparing declared facts with a selected policy to obtain a reproducible decision. Begin with the small fact and policy example below, inspect why it matched, and compare a nonmatching case. Evaluation does not itself save a business record, approve a workflow or choose which policy your deployment is authorized to use. The business capability remains responsible for interpreting and applying the result."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Engine ownership and business result",
          "anchor": "rulesDeterministicEvaluation-1-engine-ownership-and-business-result"
        },
        {
          "kind": "paragraph",
          "text": "Business analysts use rules to make a repeatable decision from named evidence, such as whether a verified quantity qualifies for score. Developers provide domain properties and provenance; administrators govern definitions through Rules/Process. Operators inspect groupResults to explain the result, while the owning business operation separately decides whether it may act on it."
        },
        {
          "kind": "paragraph",
          "text": "nodics.rulesEngine is a composition-only family. rulesDefinition owns versioned definitions, rulesCore owns operator and outcome registries, rulesEvaluation owns deterministic explanation and rulesApi owns secured HTTP entrypoints. Consumer capabilities own the meaning of properties, quality provenance and supported outcomes. This separation lets a business team explain why a decision was reached without making Axis an evaluator, turning a rule into arbitrary executable code or embedding customer reward formulas in the generic engine."
        },
        {
          "kind": "paragraph",
          "text": "The evaluation service requires a ruleSet and propertyProviderCode. Enabled root groups are evaluated in sequence order through the group service. The returned result includes rule-set identity and version, property-catalogue and band references, calculatedScore and finalScore, matchedRules and skippedRules arrays, group details, scoreBandCode and rewardOutcome. It returns the selected band code rather than the whole band object. The service does not write records, credit a wallet, start a Process task, call an LLM or establish caller permission. Those effects require the owning consumer operation after an independently governed decision."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Version[Version-bound rule set] --> Property[Consumer property provider]\n  Property --> Quality[Quality and confidence policy]\n  Quality --> Condition[Registered operator]\n  Condition --> Group[ALL or ANY group]\n  Group --> Score[Validated outcomes and bounded score]\n  Score --> Evidence[Explainable result and source hash]\n  Evidence -. Owning operation only .-> Effect[Governed business effect]"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Availability quality and group logic",
          "anchor": "rulesDeterministicEvaluation-2-availability-quality-and-group-logic"
        },
        {
          "kind": "paragraph",
          "text": "Property resolution preserves zero and false as available values. Undefined, null and an empty string are unavailable; missing data must not be guessed as zero. Consumer providers resolve configured fallback chains. The generic engine applies the required quality and confidence checks before an ordinary operator. FALLBACK_ALLOWED permits the consumer fallback path, not a license to substitute an arbitrary field or relax quality silently. IS_AVAILABLE and IS_NOT_AVAILABLE are explicit availability tests and are handled before the ordinary quality policy. available: true is also required; a nonempty value alone is insufficient. No minimum quality means quality passes without comparison; no minimum confidence means confidence passes. With a configured minimum, confidence accepts 0..1 or percentages through 100 and rejects invalid required thresholds. Availability operators use the provider's available flag and value without applying the ordinary quality rejection."
        },
        {
          "kind": "paragraph",
          "text": "An unavailable OPTIONAL condition is IGNORED and marked not applicable. ALL and ANY groups consider only applicable conditions and child groups. A group with no applicable members is not matched; it is not automatically true because every optional member disappeared. ALL requires every applicable member to match, while ANY requires at least one. Disabled conditions and child groups are excluded. Invalid group operators are rejected and nesting beyond the configured maximum, default five, throws. These rules prevent absent evidence from turning a fully optional group into a reward award."
        },
        {
          "kind": "table",
          "headers": [
            "Input situation",
            "Evaluation meaning",
            "Business explanation"
          ],
          "rows": [
            [
              "Value zero or false",
              "Available",
              "A real value was supplied"
            ],
            [
              "Optional value unavailable",
              "Ignored and not applicable",
              "No decision from this condition"
            ],
            [
              "All members ignored",
              "Group not matched",
              "Insufficient applicable evidence"
            ],
            [
              "Required quality fails",
              "Unavailable result",
              "Do not invent confidence"
            ],
            [
              "Nesting exceeds limit",
              "Evaluation rejected",
              "Simplify or explicitly configure supported depth"
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Scores bands and reproducibility",
          "anchor": "rulesDeterministicEvaluation-3-scores-bands-and-reproducibility"
        },
        {
          "kind": "paragraph",
          "text": "Only matched groups with outcomes contribute to flattened matched-rule evidence. Outcomes are validated through the rulesCore registry before score aggregation. ADD_SCORE amounts must be finite numeric values. The calculated score is then clamped to the configured minimum and maximum. Score-band resolution is a separate step; when bands are present its default gap behavior rejects a score with no applicable band instead of quietly choosing a neighboring reward. Consumers should verify their complete band coverage, boundaries and outcome types before publishing a definition. flattenGroups visits children even when their parent did not match. A child with its own matched outcome can therefore add score independently, and parent and child outcomes can both contribute. Put a shared prerequisite into each awarding group or use grouping-only children without outcomes when a parent must be the sole award boundary. Band endpoints are inclusive: adjacent bands sharing the same endpoint are ambiguous and reject. NO_OUTCOME permits an uncovered score to return no selected band; no scoreBands at all also returns no band."
        },
        {
          "kind": "paragraph",
          "text": "The service derives a SHA-256 source hash from selected semantic evidence. Correlation identity is retained for diagnostics but excluded from that hash, allowing equivalent evaluation inputs to retain equivalent semantic evidence across diagnostic requests. The top-level result is frozen; nested objects are not guaranteed deeply immutable by Object.freeze alone. Treat persisted published definitions as version-bound source and copy or protect nested evidence at the consuming persistence boundary. Do not claim a cryptographic signature, tamper-proof storage or replay authorization from a source hash. groupResults is the reliable place to inspect failed conditions. Group evaluation sets outcome to null for unmatched groups, while skippedRules filters unmatched results that still have an outcome; ordinary failed groups consequently do not populate skippedRules. Do not treat an empty skippedRules array as proof every rule matched. The hash uses JSON.stringify of selected result evidence, not canonicalized source bytes or the entire input snapshot."
        },
        {
          "kind": "paragraph",
          "text": "For example, a Waste consumer can expose a verified material quantity and a confidence classification through its property provider. A generic condition compares that property using a registered operator. An optional unavailable condition is ignored; it must not be filled from model text. A matched outcome may add score, and a configured band may propose a reward. Waste then decides whether its original evidence and lifecycle permit downstream Loyalty posting. The same generic evaluator can serve Commerce or other capabilities without importing Waste schemas or owning their business transitions."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification and recovery",
          "anchor": "rulesDeterministicEvaluation-4-verification-and-recovery"
        },
        {
          "kind": "paragraph",
          "text": "Exercise missing provider context, zero and false availability, optional exclusions, ALL and ANY combinations, nested-depth rejection, quality and confidence failures, invalid outcome types, nonfinite score additions, clamp boundaries and uncovered bands. Verify correlation changes do not alter semantic hashes when semantic inputs are equal. Test the consumer property provider independently and keep its evidence vocabulary versioned. When evaluation fails, correct the draft definition or source evidence through its owner; do not bypass the registry with scripts or execute a compensating reward from Axis. Separate pure evaluation proof from authorization, persisted-version lookup and actual business-effect acceptance."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customize and extend safely",
          "anchor": "rules-evaluation-customize-and-extend-safely"
        },
        {
          "kind": "paragraph",
          "text": "A business analyst can simulate a draft score policy; a partner developer supplies the property meanings and evidence through its own registered consumer provider. Keep that provider in project src/service and register it with DefaultRulePropertyCatalogueRegistryService using getCatalogue, resolveProperty and optional resolveFallback. Reuse the consumer registration path and never accept a service name from the browser. Later member overrides may refine evaluator behavior only while preserving domain neutrality, deterministic results, quality checks and separate secured execution. rulesEvaluation/config/properties.js is empty: maximumGroupDepth is a request field, defaulting to five, rather than a magic module property."
        },
        {
          "kind": "code",
          "language": "javascript",
          "text": "// Within an authorized consumer operation; provider is already registered.\nconst request = { ruleSet: approvedSnapshot,\n  propertyProviderCode: configuredProviderCode,\n  propertyCatalogueCode: catalogue.code,\n  propertyCatalogueVersion: catalogue.version,\n  input: authorizedFacts, maximumGroupDepth: 3 };\nconst result = SERVICE.DefaultRuleSimulationService.simulate(request);\n// result.simulation === true; no persistence, approval or wallet posting."
        },
        {
          "kind": "paragraph",
          "text": "Test an unavailable OPTIONAL property under ALL and ANY, an available false/zero, below-quality fallback, depth rejection and overlapping/gapped bands. Include a failed parent with a matching awarding child; it exposes the independent child contribution. If no band covers a calculated score, inspect finalScore and the immutable band version, correct a draft and simulate again before Process approval of a new version. Never rewrite a published policy or replace missing evidence with AI text. Preserve the original provider catalogue/version and groupResults when the consumer stores an assessment."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Documentation selection assets and acceptance",
          "anchor": "rulesDeterministicEvaluation-5-documentation-selection-assets-and-acceptance"
        },
        {
          "kind": "paragraph",
          "text": "Partner extension guidance: select this capability through the existing module graph and use later project configuration or a loader-visible service extension for an intentional difference. Preserve its canonical identity, independent authorization, bounded inputs and original evidence. Add a focused regression for the changed policy and run the inherited owner tests. Do not fork the framework guide into another module merely to customize branding; reference it from a project guide that explains only the real difference."
        },
        {
          "kind": "paragraph",
          "text": "This guide is canonical CMS data owned by rulesEvaluation. Its optional CONTENT_PACK lives in data/docs-v001, separate from business DATA_RELEASE sections. A partner importing business records does not need to install this guide. Axis exposes the documentation profile independently and imports its declared CMS closure plus shared scaffold into WCMS Staged. The functional group provides navigation context without owning a duplicate article body. Follow owner-qualified related references for shared behavior; a reference must not silently install another capability pack or create a second implementation."
        },
        {
          "kind": "paragraph",
          "text": "Images belong to the same documentation release as their owning Media records and declared asset files. Preserve stable Media codes, release-relative asset paths and checksums. Shared images may stay with the explicitly included documentation foundation; capability-specific images stay with that capability. Diagrams and tables are canonical content blocks, not separate Markdown authoring copies. A new screenshot must be privacy-safe, accessible and traceable to the depicted version. An image is explanatory evidence only, not proof that a runtime operation succeeded."
        },
        {
          "kind": "paragraph",
          "text": "Canonical article corrections require source editorial review before authoring records may be STAGED and the owning route made selectable for normal publication. STAGED and route.active=true express editorial readiness and selection eligibility; they do not approve a Process task, create a live version or prove public delivery. The integration owner refreshes body counts and integrity metadata, declared-file hashes and composed checksums, validates references and the selected release, then imports and follows normal review, approval and publication. Preserve empty reviewer/approver fields and existing audit evidence until the owning process records real decisions. Installed import, approval, published delivery and signed-in browser acceptance remain separate results."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "rules-deterministic-evaluation-common-mistakes"
        },
        {
          "kind": "paragraph",
          "text": "Do not confuse a helper result with a completed authorized business operation. Do not bypass the owning persistence, publication or recovery contract to clear a dashboard. Do not copy shared behavior into an accelerator or put capability data into a composition-only group. Do not treat fixture output, missing measurement or a passing source test as live qualification. Preserve original evidence and report uncertain outcomes without an automatic replay."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Structured authoring and exact revision review",
          "anchor": "rules-deterministic-evaluation-frozen-document-review"
        },
        {
          "kind": "paragraph",
          "text": "In Axis Business Rules, select a policy and prepare its next draft. Build nested All or Any groups using the property catalogue, typed comparisons and outcome fields supplied by Rules. Save incomplete drafts when needed, then correct the owner validation issues before simulation or submission."
        },
        {
          "kind": "paragraph",
          "text": "Edit score ranges and existing outcome fields in Bands. Save the draft, inspect its exact revision and confirm publication separately. Simulation uses explicit hypothetical property values and does not alter customer records or settle rewards. The saved rule revision must validate and have current simulation evidence before submission to Process."
        },
        {
          "kind": "paragraph",
          "text": "Review the saved definition, submit it explicitly and open the authorized Process task. A user with the required permissions may perform multiple stages, but each stage remains explicit. Direct policy publication cannot bypass Process. Inspect History for the resulting immutable version and audit events."
        },
        {
          "kind": "paragraph",
          "text": "An unavailable property catalogue keeps editing unavailable. Permission or revision changes stop a stale command; an uncertain response is never replayed. Reload the saved revision before another attempt. Actor or tenant changes retire private drafts and late responses. Generic limits and vocabulary remain Framework-owned; consumers contribute property and outcome metadata."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "From a proposed rule to a saved simulation",
          "anchor": "rules-api-draft"
        },
        {
          "kind": "paragraph",
          "text": "An analyst wants to change the score awarded for a verified quantity. Open Business Rules in Axis and select the Enterprise and the existing policy. Read the current definition and its version history before preparing the next draft. If the definition is missing, use the authoring choices for the active consumer to create a draft. The owner verifies the consumer, policy type and Enterprise again during creation. An empty draft has no effect on a live decision."
        },
        {
          "kind": "paragraph",
          "text": "The editor reads the property catalogue for the selected provider. It uses the returned comparison types, value shapes, allowed outcomes and limits. A list of permitted operations reflects the employee’s current access. The server checks the operation again when the user submits it. When a property or operation is missing, first check the current catalogue, Enterprise and employee permissions. Typing an unlisted field into the request cannot register it with the evaluator."
        },
        {
          "kind": "table",
          "headers": [
            "Intent",
            "Existing permission",
            "Expected evidence"
          ],
          "rows": [
            [
              "Inspect the policy and versions",
              "rules.definition.read",
              "The selected definition and its recorded versions"
            ],
            [
              "Edit or prepare a draft",
              "rules.definition.update",
              "The saved draft revision for this policy"
            ],
            [
              "Check the draft",
              "rules.definition.validate",
              "Validation results for the saved definition"
            ],
            [
              "Simulate an example",
              "rules.definition.simulate",
              "The evaluated result and current simulation evidence"
            ],
            [
              "Request review",
              "rules.definition.submit",
              "An approval tied to a specific Process instance and draft"
            ],
            [
              "Inspect decision history",
              "rules.definition.audit",
              "Audit records for the authorized scope"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "For a threshold of ten units, test nine, ten and an unavailable quantity. Verify the comparison at equality and inspect the configured quality handling for the unavailable input. A zero measurement is an available value. If the rule uses a score band, confirm the intended band version. Simulation validates the editable draft and records the draft revision, source hash and catalogue and band information against it. The result does not award a benefit to a real customer."
        },
        {
          "kind": "paragraph",
          "text": "For example, an analyst simulates revision seven with band version three, then another employee publishes band version four. The definition still says revision seven. Its saved simulation no longer answers which band applies. Open the band history, inspect the new boundaries and run the same sample values against the current version. Compare the score and the assigned outcome before requesting approval. If a band is no longer selected, a simulation that still names a band is also stale."
        },
        {
          "kind": "paragraph",
          "text": "The same check matters when the network drops during a simulation. Reload the draft and look for evidence on that revision. A result left on screen cannot prove the owner saved it. Compare the source hash and the selected band identity and version. If evidence is absent or inconsistent, simulate the current draft again before submitting it. Never copy an earlier simulation into an edited draft."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "How Process applies a decision",
          "anchor": "rules-api-review"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  A[\"Save draft\"] --> B[\"Validate and simulate\"]\n  B --> C[\"Submit the same revision\"]\n  C --> D[\"Process records the review task\"]\n  D --> E[\"Rules claims the completed action\"]\n  E --> F{\"Verified decision\"}\n  F -->|Reject| G[\"Retain the draft with the rejection\"]\n  G --> A\n  F -->|Approve| H[\"Publish the reviewed version\"]\n  H --> I[\"Read version history\"]"
        },
        {
          "kind": "paragraph",
          "text": "Submission requires a valid draft and current simulation evidence. Saving an edit increments the draft revision and clears its earlier simulation and approval. Run the examples again even when the change seems minor. If the same revision is already pending, inspect the existing task. A rejected revision must be revised before requesting a new review. The policy currently used by readers remains distinct from the work under review."
        },
        {
          "kind": "paragraph",
          "text": "The approval service starts the workflow with the original requester’s credential through the selected operational Workflow receiver. It sends the rule set code, revision, policy scope and requester context. It expects confirmation of the start and a successful update of that draft before reporting a pending approval. The reviewer works in Process. A user who can edit or simulate a rule cannot replace that review by calling the public publish operation directly."
        },
        {
          "kind": "paragraph",
          "text": "The callback uses the runtime credential to claim the exact Process action. Rules reads the decision from that execution. For an employee review, it checks the reviewer and task, Enterprise, requester, Process definition and version, and the original policy scope and revision. A contradictory approval and rejection stops processing. Rejection keeps the definition in draft and records the decision. Approval asks the lifecycle owner to publish and returns the resulting version. Read that version before announcing a policy change."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Recover a review without duplicating its effects",
          "anchor": "rules-api-recovery"
        },
        {
          "kind": "table",
          "headers": [
            "Situation",
            "Safe response"
          ],
          "rows": [
            [
              "The editor shows an old revision",
              "Reload the saved policy and compare the intended change. Simulate the revision you actually saved."
            ],
            [
              "Submission returned no confirmation",
              "Inspect the policy and its original Process instance together. Avoid starting a second instance while the first outcome is uncertain."
            ],
            [
              "A reviewer rejected the draft",
              "Read the reason, amend the draft, validate and simulate it again. A new review must identify the new revision."
            ],
            [
              "The callback reports a scope mismatch",
              "Stop and compare the original policy, employee, task and Enterprise. Never repair a mismatch by substituting identifiers in a request."
            ],
            [
              "A decision appears twice",
              "Check the recorded decision and immutable version history. A matching completed decision must not create a second publication."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "When extending the editor, contribute the new measurement and its value choices through the consumer’s registered property catalogue. Reuse the existing definition operations and the returned permissions. Leave the evaluation algorithm and the Process claim with their owners. In a project test, change the draft between simulation and submission, remove the employee’s permission and try a decision from another Enterprise. Each case should stop before publication. For the successful case, compare the saved revision, the reviewed task and the single resulting version. Keep private input values and bearer credentials out of operator logs."
        }
      ],
      "searchText": "# Deterministic Rules Evaluation\n\n# Deterministic Rules Evaluation\n\nFor a beginner, rules evaluation means comparing declared facts with a selected policy to obtain a reproducible decision. Begin with the small fact and policy example below, inspect why it matched, and compare a nonmatching case. Evaluation does not itself save a business record, approve a workflow or choose which policy your deployment is authorized to use. The business capability remains responsible for interpreting and applying the result.\n\n## Engine ownership and business result\n\nBusiness analysts use rules to make a repeatable decision from named evidence, such as whether a verified quantity qualifies for score. Developers provide domain properties and provenance; administrators govern definitions through Rules/Process. Operators inspect groupResults to explain the result, while the owning business operation separately decides whether it may act on it.\n\nnodics.rulesEngine is a composition-only family. rulesDefinition owns versioned definitions, rulesCore owns operator and outcome registries, rulesEvaluation owns deterministic explanation and rulesApi owns secured HTTP entrypoints. Consumer capabilities own the meaning of properties, quality provenance and supported outcomes. This separation lets a business team explain why a decision was reached without making Axis an evaluator, turning a rule into arbitrary executable code or embedding customer reward formulas in the generic engine.\n\nThe evaluation service requires a ruleSet and propertyProviderCode. Enabled root groups are evaluated in sequence order through the group service. The returned result includes rule-set identity and version, property-catalogue and band references, calculatedScore and finalScore, matchedRules and skippedRules arrays, group details, scoreBandCode and rewardOutcome. It returns the selected band code rather than the whole band object. The service does not write records, credit a wallet, start a Process task, call an LLM or establish caller permission. Those effects require the owning consumer operation after an independently governed decision.\n\n```mermaid\nflowchart LR\n  Version[Version-bound rule set] --> Property[Consumer property provider]\n  Property --> Quality[Quality and confidence policy]\n  Quality --> Condition[Registered operator]\n  Condition --> Group[ALL or ANY group]\n  Group --> Score[Validated outcomes and bounded score]\n  Score --> Evidence[Explainable result and source hash]\n  Evidence -. Owning operation only .-> Effect[Governed business effect]\n```\n\n## Availability quality and group logic\n\nProperty resolution preserves zero and false as available values. Undefined, null and an empty string are unavailable; missing data must not be guessed as zero. Consumer providers resolve configured fallback chains. The generic engine applies the required quality and confidence checks before an ordinary operator. FALLBACK_ALLOWED permits the consumer fallback path, not a license to substitute an arbitrary field or relax quality silently. IS_AVAILABLE and IS_NOT_AVAILABLE are explicit availability tests and are handled before the ordinary quality policy. available: true is also required; a nonempty value alone is insufficient. No minimum quality means quality passes without comparison; no minimum confidence means confidence passes. With a configured minimum, confidence accepts 0..1 or percentages through 100 and rejects invalid required thresholds. Availability operators use the provider's available flag and value without applying the ordinary quality rejection.\n\nAn unavailable OPTIONAL condition is IGNORED and marked not applicable. ALL and ANY groups consider only applicable conditions and child groups. A group with no applicable members is not matched; it is not automatically true because every optional member disappeared. ALL requires every applicable member to match, while ANY requires at least one. Disabled conditions and child groups are excluded. Invalid group operators are rejected and nesting beyond the configured maximum, default five, throws. These rules prevent absent evidence from turning a fully optional group into a reward award.\n\n| Input situation | Evaluation meaning | Business explanation |\n| --- | --- | --- |\n| Value zero or false | Available | A real value was supplied |\n| Optional value unavailable | Ignored and not applicable | No decision from this condition |\n| All members ignored | Group not matched | Insufficient applicable evidence |\n| Required quality fails | Unavailable result | Do not invent confidence |\n| Nesting exceeds limit | Evaluation rejected | Simplify or explicitly configure supported depth |\n\n## Scores bands and reproducibility\n\nOnly matched groups with outcomes contribute to flattened matched-rule evidence. Outcomes are validated through the rulesCore registry before score aggregation. ADD_SCORE amounts must be finite numeric values. The calculated score is then clamped to the configured minimum and maximum. Score-band resolution is a separate step; when bands are present its default gap behavior rejects a score with no applicable band instead of quietly choosing a neighboring reward. Consumers should verify their complete band coverage, boundaries and outcome types before publishing a definition. flattenGroups visits children even when their parent did not match. A child with its own matched outcome can therefore add score independently, and parent and child outcomes can both contribute. Put a shared prerequisite into each awarding group or use grouping-only children without outcomes when a parent must be the sole award boundary. Band endpoints are inclusive: adjacent bands sharing the same endpoint are ambiguous and reject. NO_OUTCOME permits an uncovered score to return no selected band; no scoreBands at all also returns no band.\n\nThe service derives a SHA-256 source hash from selected semantic evidence. Correlation identity is retained for diagnostics but excluded from that hash, allowing equivalent evaluation inputs to retain equivalent semantic evidence across diagnostic requests. The top-level result is frozen; nested objects are not guaranteed deeply immutable by Object.freeze alone. Treat persisted published definitions as version-bound source and copy or protect nested evidence at the consuming persistence boundary. Do not claim a cryptographic signature, tamper-proof storage or replay authorization from a source hash. groupResults is the reliable place to inspect failed conditions. Group evaluation sets outcome to null for unmatched groups, while skippedRules filters unmatched results that still have an outcome; ordinary failed groups consequently do not populate skippedRules. Do not treat an empty skippedRules array as proof every rule matched. The hash uses JSON.stringify of selected result evidence, not canonicalized source bytes or the entire input snapshot.\n\nFor example, a Waste consumer can expose a verified material quantity and a confidence classification through its property provider. A generic condition compares that property using a registered operator. An optional unavailable condition is ignored; it must not be filled from model text. A matched outcome may add score, and a configured band may propose a reward. Waste then decides whether its original evidence and lifecycle permit downstream Loyalty posting. The same generic evaluator can serve Commerce or other capabilities without importing Waste schemas or owning their business transitions.\n\n## Verification and recovery\n\nExercise missing provider context, zero and false availability, optional exclusions, ALL and ANY combinations, nested-depth rejection, quality and confidence failures, invalid outcome types, nonfinite score additions, clamp boundaries and uncovered bands. Verify correlation changes do not alter semantic hashes when semantic inputs are equal. Test the consumer property provider independently and keep its evidence vocabulary versioned. When evaluation fails, correct the draft definition or source evidence through its owner; do not bypass the registry with scripts or execute a compensating reward from Axis. Separate pure evaluation proof from authorization, persisted-version lookup and actual business-effect acceptance.\n\n## Customize and extend safely\n\nA business analyst can simulate a draft score policy; a partner developer supplies the property meanings and evidence through its own registered consumer provider. Keep that provider in project src/service and register it with DefaultRulePropertyCatalogueRegistryService using getCatalogue, resolveProperty and optional resolveFallback. Reuse the consumer registration path and never accept a service name from the browser. Later member overrides may refine evaluator behavior only while preserving domain neutrality, deterministic results, quality checks and separate secured execution. rulesEvaluation/config/properties.js is empty: maximumGroupDepth is a request field, defaulting to five, rather than a magic module property.\n\n```javascript\n// Within an authorized consumer operation; provider is already registered.\nconst request = { ruleSet: approvedSnapshot,\n  propertyProviderCode: configuredProviderCode,\n  propertyCatalogueCode: catalogue.code,\n  propertyCatalogueVersion: catalogue.version,\n  input: authorizedFacts, maximumGroupDepth: 3 };\nconst result = SERVICE.DefaultRuleSimulationService.simulate(request);\n// result.simulation === true; no persistence, approval or wallet posting.\n```\n\nTest an unavailable OPTIONAL property under ALL and ANY, an available false/zero, below-quality fallback, depth rejection and overlapping/gapped bands. Include a failed parent with a matching awarding child; it exposes the independent child contribution. If no band covers a calculated score, inspect finalScore and the immutable band version, correct a draft and simulate again before Process approval of a new version. Never rewrite a published policy or replace missing evidence with AI text. Preserve the original provider catalogue/version and groupResults when the consumer stores an assessment.\n\n## Documentation selection assets and acceptance\n\nPartner extension guidance: select this capability through the existing module graph and use later project configuration or a loader-visible service extension for an intentional difference. Preserve its canonical identity, independent authorization, bounded inputs and original evidence. Add a focused regression for the changed policy and run the inherited owner tests. Do not fork the framework guide into another module merely to customize branding; reference it from a project guide that explains only the real difference.\n\nThis guide is canonical CMS data owned by rulesEvaluation. Its optional CONTENT_PACK lives in data/docs-v001, separate from business DATA_RELEASE sections. A partner importing business records does not need to install this guide. Axis exposes the documentation profile independently and imports its declared CMS closure plus shared scaffold into WCMS Staged. The functional group provides navigation context without owning a duplicate article body. Follow owner-qualified related references for shared behavior; a reference must not silently install another capability pack or create a second implementation.\n\nImages belong to the same documentation release as their owning Media records and declared asset files. Preserve stable Media codes, release-relative asset paths and checksums. Shared images may stay with the explicitly included documentation foundation; capability-specific images stay with that capability. Diagrams and tables are canonical content blocks, not separate Markdown authoring copies. A new screenshot must be privacy-safe, accessible and traceable to the depicted version. An image is explanatory evidence only, not proof that a runtime operation succeeded.\n\nCanonical article corrections require source editorial review before authoring records may be STAGED and the owning route made selectable for normal publication. STAGED and route.active=true express editorial readiness and selection eligibility; they do not approve a Process task, create a live version or prove public delivery. The integration owner refreshes body counts and integrity metadata, declared-file hashes and composed checksums, validates references and the selected release, then imports and follows normal review, approval and publication. Preserve empty reviewer/approver fields and existing audit evidence until the owning process records real decisions. Installed import, approval, published delivery and signed-in browser acceptance remain separate results.\n\n## Common mistakes\n\nDo not confuse a helper result with a completed authorized business operation. Do not bypass the owning persistence, publication or recovery contract to clear a dashboard. Do not copy shared behavior into an accelerator or put capability data into a composition-only group. Do not treat fixture output, missing measurement or a passing source test as live qualification. Preserve original evidence and report uncertain outcomes without an automatic replay.\n\n## Structured authoring and exact revision review\n\nIn Axis Business Rules, select a policy and prepare its next draft. Build nested All or Any groups using the property catalogue, typed comparisons and outcome fields supplied by Rules. Save incomplete drafts when needed, then correct the owner validation issues before simulation or submission.\n\nEdit score ranges and existing outcome fields in Bands. Save the draft, inspect its exact revision and confirm publication separately. Simulation uses explicit hypothetical property values and does not alter customer records or settle rewards. The saved rule revision must validate and have current simulation evidence before submission to Process.\n\nReview the saved definition, submit it explicitly and open the authorized Process task. A user with the required permissions may perform multiple stages, but each stage remains explicit. Direct policy publication cannot bypass Process. Inspect History for the resulting immutable version and audit events.\n\nAn unavailable property catalogue keeps editing unavailable. Permission or revision changes stop a stale command; an uncertain response is never replayed. Reload the saved revision before another attempt. Actor or tenant changes retire private drafts and late responses. Generic limits and vocabulary remain Framework-owned; consumers contribute property and outcome metadata.\n\n## From a proposed rule to a saved simulation\n\nAn analyst wants to change the score awarded for a verified quantity. Open Business Rules in Axis and select the Enterprise and the existing policy. Read the current definition and its version history before preparing the next draft. If the definition is missing, use the authoring choices for the active consumer to create a draft. The owner verifies the consumer, policy type and Enterprise again during creation. An empty draft has no effect on a live decision.\n\nThe editor reads the property catalogue for the selected provider. It uses the returned comparison types, value shapes, allowed outcomes and limits. A list of permitted operations reflects the employee’s current access. The server checks the operation again when the user submits it. When a property or operation is missing, first check the current catalogue, Enterprise and employee permissions. Typing an unlisted field into the request cannot register it with the evaluator.\n\n| Intent | Existing permission | Expected evidence |\n| --- | --- | --- |\n| Inspect the policy and versions | rules.definition.read | The selected definition and its recorded versions |\n| Edit or prepare a draft | rules.definition.update | The saved draft revision for this policy |\n| Check the draft | rules.definition.validate | Validation results for the saved definition |\n| Simulate an example | rules.definition.simulate | The evaluated result and current simulation evidence |\n| Request review | rules.definition.submit | An approval tied to a specific Process instance and draft |\n| Inspect decision history | rules.definition.audit | Audit records for the authorized scope |\n\nFor a threshold of ten units, test nine, ten and an unavailable quantity. Verify the comparison at equality and inspect the configured quality handling for the unavailable input. A zero measurement is an available value. If the rule uses a score band, confirm the intended band version. Simulation validates the editable draft and records the draft revision, source hash and catalogue and band information against it. The result does not award a benefit to a real customer.\n\nFor example, an analyst simulates revision seven with band version three, then another employee publishes band version four. The definition still says revision seven. Its saved simulation no longer answers which band applies. Open the band history, inspect the new boundaries and run the same sample values against the current version. Compare the score and the assigned outcome before requesting approval. If a band is no longer selected, a simulation that still names a band is also stale.\n\nThe same check matters when the network drops during a simulation. Reload the draft and look for evidence on that revision. A result left on screen cannot prove the owner saved it. Compare the source hash and the selected band identity and version. If evidence is absent or inconsistent, simulate the current draft again before submitting it. Never copy an earlier simulation into an edited draft.\n\n## How Process applies a decision\n\n```mermaid\nflowchart TD\n  A[\"Save draft\"] --> B[\"Validate and simulate\"]\n  B --> C[\"Submit the same revision\"]\n  C --> D[\"Process records the review task\"]\n  D --> E[\"Rules claims the completed action\"]\n  E --> F{\"Verified decision\"}\n  F -->|Reject| G[\"Retain the draft with the rejection\"]\n  G --> A\n  F -->|Approve| H[\"Publish the reviewed version\"]\n  H --> I[\"Read version history\"]\n```\n\nSubmission requires a valid draft and current simulation evidence. Saving an edit increments the draft revision and clears its earlier simulation and approval. Run the examples again even when the change seems minor. If the same revision is already pending, inspect the existing task. A rejected revision must be revised before requesting a new review. The policy currently used by readers remains distinct from the work under review.\n\nThe approval service starts the workflow with the original requester’s credential through the selected operational Workflow receiver. It sends the rule set code, revision, policy scope and requester context. It expects confirmation of the start and a successful update of that draft before reporting a pending approval. The reviewer works in Process. A user who can edit or simulate a rule cannot replace that review by calling the public publish operation directly.\n\nThe callback uses the runtime credential to claim the exact Process action. Rules reads the decision from that execution. For an employee review, it checks the reviewer and task, Enterprise, requester, Process definition and version, and the original policy scope and revision. A contradictory approval and rejection stops processing. Rejection keeps the definition in draft and records the decision. Approval asks the lifecycle owner to publish and returns the resulting version. Read that version before announcing a policy change.\n\n## Recover a review without duplicating its effects\n\n| Situation | Safe response |\n| --- | --- |\n| The editor shows an old revision | Reload the saved policy and compare the intended change. Simulate the revision you actually saved. |\n| Submission returned no confirmation | Inspect the policy and its original Process instance together. Avoid starting a second instance while the first outcome is uncertain. |\n| A reviewer rejected the draft | Read the reason, amend the draft, validate and simulate it again. A new review must identify the new revision. |\n| The callback reports a scope mismatch | Stop and compare the original policy, employee, task and Enterprise. Never repair a mismatch by substituting identifiers in a request. |\n| A decision appears twice | Check the recorded decision and immutable version history. A matching completed decision must not create a second publication. |\n\nWhen extending the editor, contribute the new measurement and its value choices through the consumer’s registered property catalogue. Reuse the existing definition operations and the returned permissions. Leave the evaluation algorithm and the Process claim with their owners. In a project test, change the draft between simulation and submission, remove the employee’s permission and try a decision from another Enterprise. Each case should stop before publication. For the successful case, compare the saved revision, the reviewed task and the single resulting version. Keep private input values and bearer credentials out of operator logs.\n",
      "source": {
        "repository": "nodics.ai",
        "owner": "rulesEvaluation",
        "functionalModule": "nodics.rulesEngine",
        "technicalModule": "rulesEvaluation",
        "path": "data/docs-v001/records/documentation/rulesEvaluationDocumentationRelease002ComponentData.js",
        "sourcePath": "data/docs-v001/records/documentation/rulesEvaluationDocumentationRelease002ComponentData.js",
        "checksum": "d563c806e4648e5baf9012aaf43605b7b7d5e48e41893b63df7d4dcee1a6cda7",
        "wordCount": 2920
      },
      "slug": "rules-deterministic-evaluation",
      "locale": "en",
      "navigationGroup": "Deterministic Rules",
      "navigationGroupCode": "rulesEvaluation",
      "navigationGroupOrder": 70,
      "navigationOrder": 2002,
      "references": [
        {
          "documentId": "copilot.rules-inspection",
          "owner": "copilotCapability"
        },
        {
          "documentId": "loyalty.wallets-rewards-ledger",
          "owner": "loyaltyWallet"
        }
      ],
      "sourceCoverage": [
        {
          "modulePath": ".",
          "implementationState": "IMPLEMENTED",
          "anchors": [
            "rulesDeterministicEvaluation-1-engine-ownership-and-business-result",
            "rulesDeterministicEvaluation-2-availability-quality-and-group-logic",
            "rulesDeterministicEvaluation-3-scores-bands-and-reproducibility",
            "rulesDeterministicEvaluation-4-verification-and-recovery",
            "rulesDeterministicEvaluation-5-documentation-selection-assets-and-acceptance"
          ],
          "evidence": [
            "src/service/defaultRuleEvaluationService.js",
            "src/service/defaultRuleGroupEvaluationService.js",
            "src/service/defaultRuleConditionEvaluationService.js",
            "src/service/defaultRulePropertyResolutionService.js",
            "src/service/defaultScoreBandResolutionService.js"
          ]
        },
        {
          "modulePath": "../..",
          "implementationState": "COMPOSITION_ONLY",
          "anchors": [
            "rulesDeterministicEvaluation-1-engine-ownership-and-business-result",
            "rulesDeterministicEvaluation-2-availability-quality-and-group-logic",
            "rulesDeterministicEvaluation-3-scores-bands-and-reproducibility",
            "rulesDeterministicEvaluation-4-verification-and-recovery",
            "rulesDeterministicEvaluation-5-documentation-selection-assets-and-acceptance"
          ],
          "evidence": [
            "src/service/defaultRuleEvaluationService.js",
            "src/service/defaultRuleGroupEvaluationService.js",
            "src/service/defaultRuleConditionEvaluationService.js",
            "src/service/defaultRulePropertyResolutionService.js",
            "src/service/defaultScoreBandResolutionService.js"
          ]
        },
        {
          "modulePath": "../rulesApi",
          "implementationState": "IMPLEMENTED",
          "anchors": [
            "rules-api-draft",
            "rules-api-review",
            "rules-api-recovery"
          ],
          "evidence": [
            "../rulesApi/src/router/routers.js",
            "../rulesApi/src/service/defaultRuleManagementService.js",
            "../rulesApi/src/service/defaultRuleApprovalService.js",
            "../rulesApi/test/rulesProcessOwnerRouting.test.js",
            "../rulesApi/test/ruleAuthoringContract.test.js"
          ]
        }
      ]
    },
    "active": true
  }
};
