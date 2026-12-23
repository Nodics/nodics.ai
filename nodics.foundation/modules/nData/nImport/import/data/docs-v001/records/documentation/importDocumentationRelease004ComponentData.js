/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module import/data/docs-v001/records/documentation/importDocumentationRelease004ComponentData
 * @owner import
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Immutable documentation provenance correction 0.0.2; article bodies preserved, normal Staged review and Online publication required. */
module.exports = {
  "record0": {
    "code": "nodicsDocsComponentdataImportExportMigration",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "data.import-export-migration",
      "title": "Data Import, Export, and Migration",
      "route": "/docs/framework/data-import-export-migration",
      "section": "data-import-export-and-migration",
      "sectionTitle": "Data Import, Export, and Migration",
      "group": "data-import-export-and-migration",
      "groupTitle": "Data Import, Export, and Migration",
      "parentId": "data-import-export-and-migration",
      "hierarchyPath": [
        "Data Import, Export, and Migration",
        "Data Import, Export, and Migration"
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
      "summary": "Import definitions, data installation, exports, migration registers, release evidence, rollback boundaries, and customer onboarding.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.4",
      "maturityState": "operational",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "wcms.publishing-lifecycle",
        "docs.overview",
        "framework.local-verification-checklist"
      ],
      "references": [
        {
          "documentId": "docs.documentation-publishing-model",
          "owner": "nodics.docs",
          "anchor": "docsDocumentationPublishingModel-1-source-to-online-flow"
        },
        {
          "documentId": "wcms.media-import-publication",
          "owner": "media",
          "anchor": "wcmsMediaImportPublication-1-import-flow"
        },
        {
          "documentId": "wcms.publishing-lifecycle",
          "owner": "cms"
        },
        {
          "documentId": "docs.overview",
          "owner": "nodics.docs"
        },
        {
          "documentId": "framework.local-verification-checklist",
          "owner": "nTooling"
        }
      ],
      "sourceEvidence": [
        "../../../../../nodics.docs/data/manifest.json",
        "../../../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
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
        "data-import-export-and-migration",
        "data-movement-and-migration",
        "data-import-export-and-migration"
      ],
      "topicKeywords": [
        "Data Import, Export, and Migration",
        "Data Movement and Migration",
        "Data Import, Export, and Migration"
      ],
      "headings": [
        {
          "text": "Module data files and managed revisions",
          "anchor": "dataImportExportMigration-1-module-data-files-and-managed-revisions",
          "level": 2
        },
        {
          "text": "Repeated import and failure recovery",
          "anchor": "dataImportExportMigration-2-repeated-import-and-failure-recovery",
          "level": 3
        },
        {
          "text": "Customize and extend safely",
          "anchor": "dataImportExportMigration-3-customize-and-extend-safely",
          "level": 3
        },
        {
          "text": "Business context",
          "anchor": "dataImportExportMigration-4-business-context",
          "level": 2
        },
        {
          "text": "Journey and ownership",
          "anchor": "dataImportExportMigration-5-journey-and-ownership",
          "level": 2
        },
        {
          "text": "Data and configuration detail",
          "anchor": "dataImportExportMigration-6-data-and-configuration-detail",
          "level": 2
        },
        {
          "text": "Two data creation lanes",
          "anchor": "dataImportExportMigration-7-two-data-creation-lanes",
          "level": 2
        },
        {
          "text": "Module release data authoring",
          "anchor": "dataImportExportMigration-8-module-release-data-authoring",
          "level": 2
        },
        {
          "text": "Header files",
          "anchor": "dataImportExportMigration-9-header-files",
          "level": 2
        },
        {
          "text": "Record files",
          "anchor": "dataImportExportMigration-10-record-files",
          "level": 2
        },
        {
          "text": "Generated files",
          "anchor": "dataImportExportMigration-11-generated-files",
          "level": 2
        },
        {
          "text": "Release lifecycle",
          "anchor": "dataImportExportMigration-12-release-lifecycle",
          "level": 2
        },
        {
          "text": "Lifecycle and destination",
          "anchor": "dataImportExportMigration-13-lifecycle-and-destination",
          "level": 2
        },
        {
          "text": "Developer workflow",
          "anchor": "dataImportExportMigration-14-developer-workflow",
          "level": 2
        },
        {
          "text": "Guided initialization profiles",
          "anchor": "dataImportExportMigration-15-guided-initialization-profiles",
          "level": 2
        },
        {
          "text": "Provider-specific documentation rule",
          "anchor": "dataImportExportMigration-16-provider-specific-documentation-rule",
          "level": 2
        },
        {
          "text": "Media assets",
          "anchor": "dataImportExportMigration-17-media-assets",
          "level": 2
        },
        {
          "text": "Customization and extension",
          "anchor": "dataImportExportMigration-18-customization-and-extension",
          "level": 2
        },
        {
          "text": "Operations and governance",
          "anchor": "dataImportExportMigration-19-operations-and-governance",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "dataImportExportMigration-20-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "dataImportExportMigration-21-verification",
          "level": 2
        },
        {
          "text": "Current implementation coverage",
          "anchor": "dataImportExportMigration-22-current-implementation-coverage",
          "level": 2
        },
        {
          "text": "Stable JavaScript source keys",
          "anchor": "dataImportExportMigration-23-stable-javascript-source-keys",
          "level": 2
        },
        {
          "text": "Framework and project release composition",
          "anchor": "dataImportExportMigration-24-framework-and-project-release-composition",
          "level": 2
        },
        {
          "text": "Required startup releases and recovery",
          "anchor": "dataImportExportMigration-25-required-startup-releases-and-recovery",
          "level": 2
        },
        {
          "text": "Content-pack configuration defaults",
          "anchor": "dataImportExportMigration-26-content-pack-configuration-defaults",
          "level": 2
        },
        {
          "text": "Business data and documentation are separate selections",
          "anchor": "dataImportExportMigration-documentation-segregation",
          "level": 2
        },
        {
          "text": "Choose ownership before choosing a folder",
          "anchor": "dataImportExportMigration-documentation-ownership",
          "level": 2
        },
        {
          "text": "Keep strong references while preserving the hierarchy",
          "anchor": "dataImportExportMigration-documentation-references",
          "level": 2
        },
        {
          "text": "Documentation images remain governed Media",
          "anchor": "dataImportExportMigration-documentation-assets",
          "level": 2
        },
        {
          "text": "Verify segregation and recover without widening the import",
          "anchor": "dataImportExportMigration-documentation-isolation-verification",
          "level": 2
        },
        {
          "text": "Empty folders after a source refactor",
          "anchor": "dataImportExportMigration-empty-conventional-folders",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "heading",
          "level": 2,
          "text": "Module data files and managed revisions",
          "anchor": "dataImportExportMigration-1-module-data-files-and-managed-revisions"
        },
        {
          "kind": "paragraph",
          "text": "Canonical owner: `nodics.foundation`, with nImport owning file execution and nDatabase owning managed technical counters. For schemas explicitly declaring `backoffice.concurrency.managed: true`, developers omit technical counters from `data/core-v001/records`, `data/init-v001/records`, and sample data. The existing header still declares the module, schema, `saveAll` operation and stable-code query. No new configuration layer or file format is needed."
        },
        {
          "kind": "paragraph",
          "text": "For example, a Point of Service record can retain its normal business fields:"
        },
        {
          "kind": "code",
          "language": "js",
          "text": "module.exports = {\n    record0: {\n        code: 'project-web-pos', tenant: 'default',\n        storeCode: 'project-store', name: 'Web service point',\n        status: 'ACTIVE', timezone: 'UTC', active: true\n    }\n};"
        },
        {
          "kind": "paragraph",
          "text": "Supply every other field required by the effective project schema. This example illustrates omission of `revision`, not a replacement for project validation. An old source `revision: 1` is ignored only for an explicitly managed field. Business `version`, publication `versionId`, release version and checksums are not interchangeable with that technical counter and are not stripped."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n    Files[\"Module headers and records\"] --> Release[\"Existing release validation and staging\"]\n    Release --> Read[\"Owning generated read: original tokens\"]\n    Read --> Save[\"Generated saveAll: access and validation\"]\n    Save --> CAS[\"Atomic managed record write\"]\n    CAS --> Result[\"Persisted record or explicit conflict\"]"
        },
        {
          "kind": "heading",
          "level": 3,
          "text": "Repeated import and failure recovery",
          "anchor": "dataImportExportMigration-2-repeated-import-and-failure-recovery"
        },
        {
          "kind": "paragraph",
          "text": "An absent record is created at revision 1. A changed existing record advances once from its observed counter. A row identical to persisted business fields is a no-op, so re-importing it does not advance the counter. If another writer edits after the import captures a token, the import fails that write with a conflict. Retries of the same model-import request retain the first snapshot, rather than fetching a new token to overwrite the intervening change."
        },
        {
          "kind": "paragraph",
          "text": "The snapshot cache is request-local, not a durable job ledger. A partially completed file is not atomic. Inspect existing import-run results and completed records before starting a deliberate new run; that new run captures fresh tokens under the existing release/update policy. Do not promise automatic rollback or unconditional retry. Non-`saveAll` import operations for managed schemas are explicitly rejected; use approved owning operations for deletion or bulk changes."
        },
        {
          "kind": "paragraph",
          "text": "Generated `data/manifest.json` checksum entries remain audit evidence. Runtime discovery derives current files/checksums from headers and source folders, so developers do not hand-edit hash maps. Changing an installed stable release still requires a new release version according to existing policy. Counter management does not bypass immutable release validation or publish content."
        },
        {
          "kind": "heading",
          "level": 3,
          "text": "Customize and extend safely",
          "anchor": "dataImportExportMigration-3-customize-and-extend-safely"
        },
        {
          "kind": "paragraph",
          "text": "Use the existing project module's schema overlay, headers, processors and record files. A project-owned plain master-data model can select another integer/long counter through `backoffice.concurrency.field`; the importer reads that effective field automatically. Audit all writers before setting `managed: true` and keep tenant/authorization context on generated reads and writes. Domain-owned counters and versioned models retain their existing import contracts until separately reviewed; do not enable managed concurrency on `versionId`."
        },
        {
          "kind": "paragraph",
          "text": "Prove a fresh record, unchanged re-import, changed re-import, concurrent edit, legacy source counter, project-selected counter field, denied access, and stable release checksum rejection. The Store core-reference files and `nDatabase/database/test/modelConcurrencyContract.test.js` provide source-backed examples. Review per-record results rather than treating file dispatch as proof that all records were saved."
        },
        {
          "kind": "paragraph",
          "text": "Import definitions, data installation, exports, migration registers, release evidence, rollback boundaries, and customer onboarding. This page is intentionally written for beginners, business users, developers, operators, architects, QA owners, and AI tools. It explains the business problem first, then the technical ownership model, then the exact customization and verification responsibilities so nobody has to guess where a change belongs."
        },
        {
          "kind": "paragraph",
          "text": "A customer cannot trust a platform if data arrives through ad hoc scripts, undocumented dumps, or direct database writes with no validation or recovery evidence. Nodics treats data movement as governed operations: import definitions, staged validation, execution receipts, migration registers, redaction, and rollback boundaries are documented and tested."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business context",
          "anchor": "dataImportExportMigration-4-business-context"
        },
        {
          "kind": "paragraph",
          "text": "For a business user, this topic answers what decision can be made, which operational journey is supported, and what risk is reduced. The practical value is faster delivery without losing governance: teams can understand the current capability, decide whether it applies to their project, and know when Axis, Nexus, content catalog, workflow, or runtime services are involved."
        },
        {
          "kind": "paragraph",
          "text": "For beginners, the mental model is simple: the page title is the business capability, the table identifies who owns each part, and the diagram shows how a request or change flows. A reader should not need source-code knowledge to understand the journey, but the developer path is still available when customization is needed."
        },
        {
          "kind": "table",
          "headers": [
            "Business question",
            "Answer for this topic"
          ],
          "rows": [
            [
              "What problem does it solve?",
              "A customer cannot trust a platform if data arrives through ad hoc scripts, undocumented dumps, or direct database writes with no validation or recovery evidence."
            ],
            [
              "Who uses it?",
              "Business users, administrators, developers, operators, QA owners, implementation partners, and AI-assisted delivery tools."
            ],
            [
              "What changes can it support?",
              "Nodics treats data movement as governed operations: import definitions, staged validation, execution receipts, migration registers, redaction, and rollback boundaries are documented and tested."
            ],
            [
              "What must be governed?",
              "Permissions, validation, source ownership, publication state, runtime impact, audit evidence, and rollback boundaries."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Journey and ownership",
          "anchor": "dataImportExportMigration-5-journey-and-ownership"
        },
        {
          "kind": "paragraph",
          "text": "Foundation data tooling owns generic import/export behavior. Functional modules own their seed data, schema validation, lifecycle, and migration meaning. This keeps the reader-facing name friendly while preserving exact source ownership for developers and AI tools. Axis may render management screens or authenticated documentation, Nexus may render public Online content, and the backend content catalog remains authoritative for navigation, pages, access policies, and publication state."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Reader[\"Business or developer request\"] --> Axis[\"Axis or Nexus view\"]\n  Axis --> Backend[\"Owning backend capability\"]\n  Backend --> Catalog[\"Content/catalog/schema/config records\"]\n  Catalog --> Runtime[\"Runtime behavior or published page\"]\n  Runtime --> Evidence[\"Audit, validation, and support evidence\"]"
        },
        {
          "kind": "table",
          "headers": [
            "Responsibility",
            "Owner",
            "Notes"
          ],
          "rows": [
            [
              "Business capability name",
              "Data Import, Export, and Migration",
              "Used in navigation and dashboards so readers are not exposed to raw module names first."
            ],
            [
              "Source owner",
              "nodics.foundation",
              "Carries exact implementation, documentation, and validation evidence."
            ],
            [
              "Technical module",
              "nImport",
              "Holds the relevant schema, service, router, data, or contract detail where applicable."
            ],
            [
              "Axis experience",
              "Backend-declared workspace",
              "Axis renders metadata and actions but does not become the authority."
            ],
            [
              "Public experience",
              "Online content delivery",
              "Nexus renders only records approved for public access."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Data and configuration detail",
          "anchor": "dataImportExportMigration-6-data-and-configuration-detail"
        },
        {
          "kind": "paragraph",
          "text": "Every topic must explain the data that changes behavior. Some topics are schema-driven, some are configuration-driven, some are publishable content, and some are operational records. The documentation must say which category applies before showing code. That keeps production operators and developers aligned on whether a change needs publication, restart, event propagation, approval, or only a project-layer override."
        },
        {
          "kind": "table",
          "headers": [
            "Detail area",
            "What to document",
            "Verification signal"
          ],
          "rows": [
            [
              "Model or record",
              "Type code, catalog, tenant, enterprise, state, owner, and lifecycle.",
              "Schema contract or generated model test."
            ],
            [
              "Configuration key",
              "Default value, override location, environment scope, and runtime impact.",
              "Config validation and runtime refresh evidence."
            ],
            [
              "API or event",
              "Route/event name, payload boundary, permission, idempotency, and failure mode.",
              "Route, service, event, and authorization tests."
            ],
            [
              "Publication and access",
              "Staged/Online state, access mode, roles, groups, and permissions.",
              "Content-pack validation and access-policy test."
            ]
          ]
        },
        {
          "kind": "code",
          "language": "js",
          "text": "importRun: { definition: \"cms.site.seed\", source: \"content-pack\", lifecycle: \"staged\", checksum: \"sha256\" }"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Two data creation lanes",
          "anchor": "dataImportExportMigration-7-two-data-creation-lanes"
        },
        {
          "kind": "paragraph",
          "text": "Nodics has two legitimate ways to create business data. Both must converge on the same backend module contracts."
        },
        {
          "kind": "table",
          "headers": [
            "Lane",
            "Who uses it",
            "Where it starts",
            "What it is for",
            "Authority"
          ],
          "rows": [
            [
              "Module release data",
              "Developers, AI tools, release owners",
              "Module `../data` folder",
              "Bootstrap, core capability data, samples, accelerators, migrations, repeatable customer setup",
              "Owning backend module and `nImport`"
            ],
            [
              "Business-created data",
              "Business users, administrators, operators",
              "Axis BackOffice",
              "Day-to-day catalogue, product, price, inventory, page, component, media, workflow, and operational maintenance",
              "Owning backend module APIs, validation, workflow, audit, and publication"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Axis handles the business user journey, but Axis does not become the data authority. Axis renders forms, actions, imports, uploads, approvals, and status from backend contracts. The owning backend module still owns schema, validation, permission, workflow, persistence, publication, and audit."
        },
        {
          "kind": "paragraph",
          "text": "Module release data and Axis-created data should use the same schemas and validators. A product created from a module release and a product created from Axis should land in the same Product/Commerce contract. A CMS component created from a module release and a CMS component created from Axis should use the same WCMS contract. Import must not bypass validation just because the source is a release file."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Module release data authoring",
          "anchor": "dataImportExportMigration-8-module-release-data-authoring"
        },
        {
          "kind": "paragraph",
          "text": "Module release data travels with code. It is reviewed with the module, imported through `nImport`, and tracked through generated release evidence. Developers and AI tools should author release folders; Nodics tooling should generate the technical manifest."
        },
        {
          "kind": "paragraph",
          "text": "The target authoring structure is:"
        },
        {
          "kind": "code",
          "language": "text",
          "text": "modules/<module>/\n  data/\n    init-v001/\n      headers/\n      records/\n\n    core-v001/\n      headers/\n      records/\n\n    sample-v001/\n      commerce/\n        headers/\n        records/\n      content/\n        headers/\n        records/\n\n    manifest.json"
        },
        {
          "kind": "paragraph",
          "text": "The folder name is the release identity:"
        },
        {
          "kind": "table",
          "headers": [
            "Folder",
            "Meaning"
          ],
          "rows": [
            [
              "`init-v001`",
              "Initial/bootstrap setup data for a module or runtime boundary."
            ],
            [
              "`core-v001`",
              "Standard module capability data needed by the module."
            ],
            [
              "`sample-v001`",
              "Demo, reference, accelerator, or customer-project sample data."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "During a fresh-schema startup, Nodics imports active module `init-v001` data only when the runtime sets `NODICS.initRequired`. The full trigger sequence is documented in `Framework Startup Lifecycle`; this page owns the release folder, header, record, validation, and import processing contract."
        },
        {
          "kind": "paragraph",
          "text": "The prefix before `-` is the data type. The `v001` suffix is the release sequence. When one release contains multiple business areas, use named subfolders inside the release, such as `sample-v001/commerce` and `sample-v001/content`, so developers and reviewers can understand the purpose without reading every record."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Header files",
          "anchor": "dataImportExportMigration-9-header-files"
        },
        {
          "kind": "paragraph",
          "text": "Headers are the import routing contract. They tell `nImport` which module and schema should receive a record file."
        },
        {
          "kind": "code",
          "language": "js",
          "text": "module.exports = {\n  profile: {\n    exampleOfficeAddresses: {\n      options: {\n        enabled: true,\n        schemaName: 'address',\n        operation: 'saveAll',\n        tenants: ['default'],\n        dataFilePrefix: 'exampleOfficeAddressesData'\n      },\n      query: {\n        code: '$code'\n      }\n    }\n  }\n};"
        },
        {
          "kind": "paragraph",
          "text": "Header fields mean:"
        },
        {
          "kind": "table",
          "headers": [
            "Header part",
            "Meaning"
          ],
          "rows": [
            [
              "Top-level key, for example `profile`",
              "Target module where the schema exists."
            ],
            [
              "Header key, for example `exampleOfficeAddresses`",
              "Logical import unit within the header file."
            ],
            [
              "`schemaName`",
              "Target schema inside the target module."
            ],
            [
              "`operation`",
              "Persistence action such as `saveAll`, `saveOrUpdate`, `update`, or `remove`."
            ],
            [
              "`dataFilePrefix`",
              "Name used to find the matching record file."
            ],
            [
              "`query`",
              "Idempotent lookup key for existing records."
            ],
            [
              "`tenants`",
              "Optional tenant selection for tenant-specific data."
            ],
            [
              "`userGroups`",
              "Optional import execution authority for schema access policy."
            ],
            [
              "`macros`",
              "Optional relation resolution rule for referenced records."
            ],
            [
              "`finalizeData`",
              "Optional finalization control for the import pipeline."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "The target module, schema, operation, and query belong in headers. Do not duplicate them in a separate release metadata file. The release folder tells Nodics which release is being imported; the header tells Nodics where each record goes."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Record files",
          "anchor": "dataImportExportMigration-10-record-files"
        },
        {
          "kind": "paragraph",
          "text": "Record files live under `records/`. They contain the data that will be imported."
        },
        {
          "kind": "code",
          "language": "js",
          "text": "module.exports = {\n  exampleOfficeAddress: {\n    code: 'exampleOfficeAddress',\n    addressLine1: 'Nodics',\n    city: 'Dubai',\n    active: true\n  }\n};"
        },
        {
          "kind": "paragraph",
          "text": "Use stable business keys when practical. Stable keys make customer overrides, review diffs, and AI-assisted changes easier because one record can be targeted directly. Existing files that use `record0`, `record1`, and similar positional names may be migrated gradually, but new release data should prefer meaningful keys."
        },
        {
          "kind": "paragraph",
          "text": "Record files may use small local constants or helper functions to reduce duplication. They should not call runtime services, read private filesystem paths, use random values, depend on current timestamps, call external networks, or hide deployment-specific decisions. If data needs secrets or environment values, use configuration or the owning runtime service instead of embedding them in release records."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Generated files",
          "anchor": "dataImportExportMigration-11-generated-files"
        },
        {
          "kind": "paragraph",
          "text": "Developers and AI tools create:"
        },
        {
          "kind": "table",
          "headers": [
            "File or folder",
            "Required",
            "Created by",
            "Purpose"
          ],
          "rows": [
            [
              "`data/<dataType>-vNNN/headers/*.js`",
              "Yes",
              "Developer or AI",
              "Import routing metadata."
            ],
            [
              "`data/<dataType>-vNNN/records/*.js`",
              "Yes",
              "Developer or AI",
              "Actual records."
            ],
            [
              "Domain subfolders such as `sample-v001/commerce`",
              "Optional",
              "Developer or AI",
              "Keep one release understandable when it has multiple business areas."
            ],
            [
              "`../README.md` inside a release folder",
              "Optional",
              "Developer or AI",
              "Human explanation for complex releases."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Nodics tooling generates:"
        },
        {
          "kind": "table",
          "headers": [
            "File or folder",
            "Created by",
            "Purpose"
          ],
          "rows": [
            [
              "`../data/manifest.json`",
              "System",
              "Technical release index, checksums, lifecycle, destination, sensitivity, publication, and removal policy."
            ],
            [
              "Compatibility projection under `data/init`, `data/core`, or `data/sample`",
              "System during migration only",
              "Allows current import runtime to keep working until it reads release folders directly."
            ],
            [
              "Validation report",
              "System",
              "Explains missing headers, missing records, checksum drift, unsupported operations, malformed release folders, and lifecycle conflicts."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "`data/manifest.json` should be reviewed but not hand-authored during normal data work. It is the technical contract that proves exactly which files belong to a release and how the release may be imported."
        },
        {
          "kind": "paragraph",
          "text": "Documentation is CMS data maintained directly in the owning module release. Update CMS pages, article component blocks, navigation and documentation metadata under `data/docs-v001/records/documentation`, and declare their checksums in `data/manifest.json`. No separate Markdown source or prose generator is required. Keep detailed examples and source evidence when changing records. Images are Media records and release assets referenced by stable `mediaCode`; storage, access and Online delivery remain Media-owned. Import through nImport into Staged, review and approve, then publish through the existing CMS and Media publication contracts. Source validation is not proof of live publication."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Release lifecycle",
          "anchor": "dataImportExportMigration-12-release-lifecycle"
        },
        {
          "kind": "paragraph",
          "text": "Current framework and reference application data is still pre-production. Until the first production release is accepted, `v001` is the mutable baseline. Teams may keep correcting and improving `init-v001`, `core-v001`, and `sample-v001` while the framework and reference applications are being qualified."
        },
        {
          "kind": "paragraph",
          "text": "At the first production release, accepted `v001` folders become immutable. Any later data change must create a new release folder:"
        },
        {
          "kind": "code",
          "language": "text",
          "text": "data/\n  core-v001/   # frozen production baseline\n  core-v002/   # next production change\n  sample-v001/ # frozen sample baseline\n  sample-v002/ # next sample change"
        },
        {
          "kind": "paragraph",
          "text": "Do not silently edit an already accepted production release. A new release folder gives operators and customers a clear answer to what changed, why it changed, which files were imported, and how to retry or roll back."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Lifecycle and destination",
          "anchor": "dataImportExportMigration-13-lifecycle-and-destination"
        },
        {
          "kind": "paragraph",
          "text": "The release folder determines the data type. The generated manifest records the technical lifecycle and destination policy."
        },
        {
          "kind": "table",
          "headers": [
            "Concept",
            "Meaning"
          ],
          "rows": [
            [
              "`dataType`",
              "Category of data: `init`, `core`, or `sample`."
            ],
            [
              "`lifecycle`",
              "Whether the release is `PUBLISHABLE`, `OPERATIONAL_VERSIONED`, or `REFERENCE`."
            ],
            [
              "`destinationRole`",
              "Runtime role allowed to import the release, such as `PLATFORM`, `WCMS_STAGED`, `COMMERCE_STAGED`, `CRON`, `PROCESS`, or `ENGAGEMENT`."
            ],
            [
              "`publicationPolicy`",
              "Whether Staged-to-Online publication is required."
            ],
            [
              "`removalPolicy`",
              "What should happen when records are retired, unpublished, retained, or replaced."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Publishable data imports into Staged runtimes such as `WCMS_STAGED` or `COMMERCE_STAGED`. It reaches Online only through `nPublish`. Operational data, such as Cron schedules or Engagement operational configuration, stays in the owning runtime and does not enter the Staged-to-Online publication path."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Developer workflow",
          "anchor": "dataImportExportMigration-14-developer-workflow"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Choose or create the release folder, for example `core-v001` before production or `core-v002` after the production baseline is frozen.",
            "Add or update header files under `headers/`.",
            "Add or update record files under `records/`.",
            "Run the data generator so `data/manifest.json` and any compatibility projection are updated.",
            "Run validation so missing headers, missing records, checksum drift, duplicate headers, schema mismatches, unsupported operations, and lifecycle errors fail before import.",
            "Run import preflight before install.",
            "Import into the correct runtime.",
            "If the release is publishable, use `nPublish` for Online activation."
          ]
        },
        {
          "kind": "paragraph",
          "text": "This keeps the authoring experience simple while preserving enterprise evidence: the developer writes headers and records, the system generates the technical release index, and `nImport` remains the execution authority."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Guided initialization profiles",
          "anchor": "dataImportExportMigration-15-guided-initialization-profiles"
        },
        {
          "kind": "paragraph",
          "text": "Guided initialization profiles turn technical release lists into an operator journey. Axis displays the journey, but the executing backend runtime declares the profile under `data.dataReleases.initializationProfiles`. This keeps Axis friendly without making it the data authority."
        },
        {
          "kind": "code",
          "language": "js",
          "text": "data: {\n  dataReleases: {\n    allowedDestinationRoles: ['COMMERCE'],\n    initializationProfiles: {\n      localCommerceFoundation: {\n        enabled: true,\n        label: 'Local Commerce foundation',\n        description: 'Install required operational Commerce core releases.',\n        completionMessage: 'The Local Commerce foundation is ready.',\n        steps: [{ dataType: 'core' }]\n      }\n    }\n  }\n}"
        },
        {
          "kind": "paragraph",
          "text": "Profile rules:"
        },
        {
          "kind": "table",
          "headers": [
            "Rule",
            "Contract"
          ],
          "rows": [
            [
              "Backend ownership",
              "Declare the profile in the runtime that can validate and execute the releases. Axis only discovers and renders it."
            ],
            [
              "Friendly purpose",
              "Use a label and description that explain the business capability, not just the module name."
            ],
            [
              "Destination alignment",
              "The profile must use releases compatible with the runtime `allowedDestinationRoles`."
            ],
            [
              "Ordered steps",
              "Use explicit `init`, `core`, and `sample` steps in the order the operator should run them."
            ],
            [
              "Sample intent",
              "Include `sample` only when the profile is clearly for local, demo, reference, or accelerator setup."
            ],
            [
              "Optional narrowing",
              "Use `releaseCodes` when a profile should initialize a precise subset instead of every release for a data type."
            ],
            [
              "Completion message",
              "Tell the operator what is now possible after the profile completes."
            ],
            [
              "Validation evidence",
              "Add or update tests, acceptance checks, and documentation in the same change as the profile."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "The principle is simple: whenever a new runtime capability requires a first-time operator to install more than one release, or to choose a release sequence that has business meaning, add or update a guided initialization profile. Do not leave that knowledge only in a developer note, manual runbook, or UI assumption."
        },
        {
          "kind": "paragraph",
          "text": "Examples of local profiles:"
        },
        {
          "kind": "table",
          "headers": [
            "Profile",
            "Runtime owner",
            "Typical steps",
            "Purpose"
          ],
          "rows": [
            [
              "Local Platform foundation",
              "`PLATFORM`",
              "`init`, `core`",
              "Sign-in, module lifecycle, catalog, profile, authorization, and localization foundation."
            ],
            [
              "Local WCMS foundation",
              "`WCMS_STAGED`",
              "`init`, `core`",
              "Staged content authoring and publication preparation."
            ],
            [
              "Local Documentation foundation",
              "`WCMS_STAGED`",
              "narrowed `init`",
              "Prepare WCMS prerequisites before documentation packs are reviewed and published."
            ],
            [
              "Local Commerce foundation",
              "`COMMERCE`",
              "`core`",
              "Operational Commerce services and shared reference data."
            ],
            [
              "Local Commerce Staged catalog foundation",
              "`COMMERCE_STAGED`",
              "`sample`",
              "Agora storefront catalog, product search, prices, inventory, and preview data."
            ],
            [
              "Local Process and Workflow foundation",
              "`PROCESS`",
              "`init`",
              "Publication approval and governed operator workflow definitions."
            ],
            [
              "Local Engagement foundation",
              "`ENGAGEMENT`",
              "`core`, `sample`",
              "Communication, feedback, review, and notification validation data."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "A full local project foundation must not be hard-coded in Axis by combining screens or release arrays. It should be exposed as a backend orchestration contract that coordinates several runtime-owned profiles, preserves validation and audit evidence per runtime, and can fail or retry safely at each boundary."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Provider-specific documentation rule",
          "anchor": "dataImportExportMigration-16-provider-specific-documentation-rule"
        },
        {
          "kind": "paragraph",
          "text": "The import/export topic owns the generic contract, but provider implementations must still be documented with practical detail. JavaScript, JSON, CSV, Excel, media-backed import, and generated export all have different authoring and operator concerns. Each provider section or child topic must explain:"
        },
        {
          "kind": "table",
          "headers": [
            "Provider concern",
            "Required detail"
          ],
          "rows": [
            [
              "Input shape",
              "Whether the source is an object map, JSON document, CSV rows, workbook sheets, binary assets, or generated runtime export."
            ],
            [
              "Header binding",
              "How `dataFilePrefix`, schema, index, tenants, macros, and operation map to the source."
            ],
            [
              "Parser behavior",
              "How rows or objects become models, what validation runs, and how row-level errors are reported."
            ],
            [
              "Customization",
              "Parser override, validator, mapping service, field allow-list, provider adapter, and project-layer extension points."
            ],
            [
              "Safety",
              "Idempotency, checksum, path validation, secret handling, size limits, masking, and rollback boundary."
            ],
            [
              "Validation",
              "Unit tests, import run evidence, generated manifest checks, and fresh-schema import proof."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "This applies to every data topic, not only product creation. If a module has seed data, import providers, generated export, media assets, migration registers, or publication manifests, its documentation must connect back to this import/export contract and then explain the module-specific data shape."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Media assets",
          "anchor": "dataImportExportMigration-17-media-assets"
        },
        {
          "kind": "paragraph",
          "text": "Media follows the same ownership principle as other module release data, but it has a physical file step before the media record is persisted. A module or project may carry binary source files under a release-owned `assets/` folder and media records under `records/`. The media record references the source asset location; the import pipeline copies the physical file into the runtime-owned Staged media location, updates the media object's stored path or artifact reference, and then saves the media schema record through the normal module validator."
        },
        {
          "kind": "code",
          "language": "text",
          "text": "modules/<module>/\n  data/\n    sample-v001/\n      content/\n        assets/\n          media/\n        headers/\n        records/"
        },
        {
          "kind": "paragraph",
          "text": "The header still declares the target module, schema, operation, query, and data file prefix. The media record still declares business metadata such as code, folder, usage, MIME type, alt text, and the release asset reference. The record must not copy files itself, call storage APIs, generate delivery URLs, or embed business logic. Physical staging, path normalization, checksum checks, provider selection, and persistence are importer/runtime responsibilities."
        },
        {
          "kind": "paragraph",
          "text": "When a publishable media record moves Online, `nPublish` promotes the physical media from Staged-owned storage into Online-owned storage, performs any configured replication such as disaster-recovery copy, updates the Online media artifact reference, and then activates the Online metadata or content pointer. Online clients must read Online media coordinates only; they must never resolve or reuse Staged physical paths."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customization and extension",
          "anchor": "dataImportExportMigration-18-customization-and-extension"
        },
        {
          "kind": "paragraph",
          "text": "Developers should customize from the project layer first. A customer project may add properties, services, validators, pipelines, renderers, data packs, or provider configuration when the extension respects the owning capability. Business users may update governed records in Axis when the record is designed for administration. Framework source changes are reserved for improving the reusable product capability itself."
        },
        {
          "kind": "table",
          "headers": [
            "Customization type",
            "Recommended path",
            "Avoid"
          ],
          "rows": [
            [
              "Business label, navigation, or content area",
              "Axis-managed content catalog item with publication workflow.",
              "Hardcoding labels or page trees in the frontend."
            ],
            [
              "Runtime setting",
              "Module configuration with validation and governed runtime propagation.",
              "Editing node-local files on each server by hand."
            ],
            [
              "Domain behavior",
              "Extension service, validator, pipeline step, or provider adapter.",
              "Forking the standard module for customer-only logic."
            ],
            [
              "Public visibility",
              "Access policy with public/authenticated/role-based state.",
              "Exposing internal or draft pages through Nexus."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Operations and governance",
          "anchor": "dataImportExportMigration-19-operations-and-governance"
        },
        {
          "kind": "paragraph",
          "text": "For multi-node operations, check each node’s permission, run log and recovery status. Check the selected release, receiver and run receipt before retrying an import. The import processor works under runtimeData/import on the selected server. data.import.directory changes that workspace. Relative directories follow servers.default.storage.root and absolute directories select a dedicated path. For content packs the default workspace is the content-packs subdirectory. Use data.contentPacks.stagingDirectory only for a separate staging location. Keep each run’s inputs, errors and results together until recovery is complete. Media owns retained sources under runtimeData/media/import and downloads under runtimeData/media/export by default. Cleaning up a run cannot authorize deleting either."
        },
        {
          "kind": "table",
          "headers": [
            "Operational concern",
            "Required documentation detail"
          ],
          "rows": [
            [
              "Security",
              "Authentication mode, permission code, role/group, tenant and enterprise isolation."
            ],
            [
              "Audit",
              "Actor, timestamp, source record, checksum, approval, route/event, and result."
            ],
            [
              "Resilience",
              "Retry, idempotency, compensation, fallback, cache invalidation, and rollback."
            ],
            [
              "Observability",
              "Logs, metrics, dashboard cards, health checks, and support evidence."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "dataImportExportMigration-20-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Treating a friendly navigation label as the technical source owner.",
            "Writing only developer details and skipping the business decision that the page supports.",
            "Updating Axis or Nexus code when the content catalog, schema, or backend capability should own the change.",
            "Forgetting access rules for public, authenticated, role-based, group-based, or permission-based pages.",
            "Skipping diagrams, comparison tables, source maps, or troubleshooting matrices because the topic feels obvious.",
            "Changing runtime behavior without explaining production impact, cluster propagation, and rollback.",
            "Leaving CMS documentation without source evidence, validation commands, and maturity state."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "dataImportExportMigration-21-verification"
        },
        {
          "kind": "paragraph",
          "text": "Verification starts with the document itself: it must include business context, technical ownership, a visual flow, data or configuration tables, customization guidance, common mistakes, and validation evidence. Developers and AI tools maintain the page directly as backend-owned CMS data and validate its declared checksums, lifecycle, navigation, access policy, publication state, and search metadata. No separate Markdown authoring source or prose generator is required."
        },
        {
          "kind": "paragraph",
          "text": "For implementation verification, run the owning module tests and any Axis or Nexus renderer tests that consume the page. Operators should confirm that production-like runtime behavior matches the documentation: permissions reject unauthorized access, Online pages do not expose Staged data, runtime changes propagate through governed events, and troubleshooting evidence is available without exposing secrets."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Current implementation coverage",
          "anchor": "dataImportExportMigration-22-current-implementation-coverage"
        },
        {
          "kind": "paragraph",
          "text": "Data import, export, migration, and seed packs cover how framework, content, commerce, profile, media, localization, and customer-project data enter or leave the runtime with evidence. The implementation includes import definitions, import runs, data installation services, data pack manifests, headers, processors, media import source staging, migration registers, release evidence, and generated checksums. This topic is also where data installation and seed packs from the 50-item batch are covered."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Source[\"Data pack, CSV, XLSX, media source, or migration input\"] --> Header[\"Header and manifest\"]\n  Header --> Definition[\"Import definition\"]\n  Definition --> Processor[\"Import processor\"]\n  Processor --> Run[\"Import run evidence\"]\n  Run --> Model[\"Target model records\"]\n  Run --> Release[\"Release or migration evidence\"]"
        },
        {
          "kind": "table",
          "headers": [
            "Data movement area",
            "Business purpose",
            "Required documentation"
          ],
          "rows": [
            [
              "Data pack and manifest",
              "Prove exactly what seed data is included.",
              "File list, checksum, owner, layer, and lifecycle."
            ],
            [
              "Header",
              "Describe target model and import behavior.",
              "Schema, columns, tenant, references, and validation."
            ],
            [
              "Import definition",
              "Govern repeatable import behavior.",
              "Source, parser, processor, permissions, idempotency, and failure policy."
            ],
            [
              "Import run",
              "Capture execution evidence.",
              "Actor, tenant, counts, errors, correlation, and rollback notes."
            ],
            [
              "Migration register",
              "Explain source-to-target movement.",
              "Source classification, mapping, reconciliation, and retirement evidence."
            ],
            [
              "Export",
              "Move data out safely.",
              "Purpose, field allow-list, masking, retention, and audit."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Developers should add new processors, validators, headers, and data-pack entries in the owning module or project layer. Business users should see whether a run is draft, approved, failed, partially imported, published, or ready for retry. Operators should verify that an import can be replayed idempotently and that failed rows do not silently become successful records."
        },
        {
          "kind": "paragraph",
          "text": "Implementation evidence comes from import definition tests, model import process services, file import process services, tenant import interceptors, media import staging and finalization tests, data manifest services, release services, migration registers, and generated schema contracts for ImportDefinition, ImportRun, and DataInstallation."
        },
        {
          "kind": "paragraph",
          "text": "DEAP, the Data Engineering and Analytics Platform solution use case, should link back to this page whenever a data flow imports source records, validates them, stages media, exports governed data, publishes searchable projections, or records migration evidence. This page explains the data movement contract; DEAP explains how several framework capabilities compose into a customer solution."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Stable JavaScript source keys",
          "anchor": "dataImportExportMigration-23-stable-javascript-source-keys"
        },
        {
          "kind": "paragraph",
          "text": "Within one logical dataset and owning target, exported keys identify source records. A later project file can override only the fields it changes:"
        },
        {
          "kind": "code",
          "language": "js",
          "text": "// Base dataset\nmodule.exports = {\n  record0: { code: 'primary', name: 'Base name', tags: ['one', 'two'] }\n};\n// Later contribution to the same dataset and target\nmodule.exports = {\n  record0: { name: 'Project name', tags: ['three'] }\n};"
        },
        {
          "kind": "paragraph",
          "text": "The merged record inherits `code: 'primary'`, uses the new name, and replaces the complete tags array. Two different exported keys remain distinct even if they declare the same business code. Keep keys stable; new records get new keys. Changing a source code does not rename or delete persisted data. Header queries and operations retain database identity and mutation authority."
        },
        {
          "kind": "paragraph",
          "text": "The JavaScript processor merges its supplied ordered file list. System import qualifies header identity by target module and header name. It restricts each header to files from the release roots that contributed that header, so identical filenames and `record0` keys in Inventory and CMS do not collide. A later header may customize options but cannot silently change the schema/index of the same layered dataset. A contribution includes its explicit routing header; filenames alone do not authorize a target."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Framework and project release composition",
          "anchor": "dataImportExportMigration-24-framework-and-project-release-composition"
        },
        {
          "kind": "paragraph",
          "text": "Release execution follows category, versioned directory order, module index and then section order. For example, base `core-v001`, project `core-v001`, base `core-v002`, project `core-v002` apply in that order on a fresh installation. A caller reversing release selectors does not reverse this dependency order."
        },
        {
          "kind": "paragraph",
          "text": "A project JavaScript delta inherits from current lower-module releases with the same release root, matching logical record filename and explicit header target. The lower release must already be current or be selected earlier in the same validated plan. Missing/running baselines and altered installed stable checksums block the override. Import headers retain operation and query authority."
        },
        {
          "kind": "paragraph",
          "text": "Only exported keys authored by the executing delta reach persistence. If the base file defines `record0` and `record1`, and the project overrides `record0`, `record1` is a source-only input and is not rewritten by the project release. This preserves unrelated application-managed changes. A changed `code` still does not rename an old database record; the declared header decides persistence."
        },
        {
          "kind": "paragraph",
          "text": "Each release receives its own installation result. Existing current releases are skipped on later runs. Different version directories remain separate delta executions; a new project delta must provide complete records or have a matching current lower release for that version. Custom installers and non-JavaScript formats retain their owning execution contracts and do not acquire implicit source-key inheritance."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Required startup releases and recovery",
          "anchor": "dataImportExportMigration-25-required-startup-releases-and-recovery"
        },
        {
          "kind": "paragraph",
          "text": "Startup evaluates active-module `init` releases every time through nImport's release service. It skips current releases and applies new deltas before readiness, independently of whether an operator may invoke the Init route. `data.dataReleases.types.init.startupExecution` controls this startup trigger. Editing an applied Init release without changing its version fails startup; even a mutable development baseline is not silently replayed on restart."
        },
        {
          "kind": "paragraph",
          "text": "A running installation blocks another attempt. A failed release retains its failed receipt and may be retried through the existing operation; successful earlier releases remain current. Installation claims now use the database's managed revision and a unique attempt identity. Two runtimes cannot both claim the same absent or previously failed receipt, and a losing or stale attempt cannot record another attempt as failed or complete. Storage errors reject the operation before import rather than becoming an empty installation history."
        },
        {
          "kind": "paragraph",
          "text": "For example, if release A completes and release B fails, A remains current, B becomes failed, and release C has no new receipt. Retrying starts with B. If the process disappears while B is running, an operator must first establish that its importer has stopped before governed recovery changes B's state. There is no automatic timeout takeover. The receipt counter fences installation status; it does not cancel business writes already in flight or make partial data imports transactional. Provider-side atomic writes and crash recovery remain part of deployment qualification."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Content-pack configuration defaults",
          "anchor": "dataImportExportMigration-26-content-pack-configuration-defaults"
        },
        {
          "kind": "paragraph",
          "text": "nImport owns reusable content-pack defaults under `data.contentPacks.defaults`. Customer projects declare selected pack codes, manifest sections and intentional overrides. Source type defaults to `LOCAL_PROJECT`; manifest location defaults to `data/manifest.json`. Project package metadata supplies pack identity, while the selected aggregate manifest section supplies the release content path relative to the manifest directory. Existing explicit source content paths remain repository-relative overrides."
        },
        {
          "kind": "paragraph",
          "text": "Update-policy defaults reject downgrades and stable same-version checksum changes. All required presentation messages/actions inherit from nImport; a partner can override one label or policy field without repeating the rest. Built-in pack definitions inherit the same defaults. The global content-pack import gate remains disabled by default, and per-pack disablement remains effective. Unknown packs are not auto-enrolled."
        },
        {
          "kind": "paragraph",
          "text": "This resolution stays within the existing content-pack service. It preserves identity, contract-version, path-containment and checksum validation, tenant-scoped state, source-safe staging and governed import execution. A discovered folder or manifest does not authorize installation. Module documentation data and existing administrative profiles retain their site, catalogue and navigation ownership."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business data and documentation are separate selections",
          "anchor": "dataImportExportMigration-documentation-segregation"
        },
        {
          "kind": "paragraph",
          "text": "Both are data, but they have different installation intent. A partner installing a product taxonomy or creating an employee must not be forced to install explanatory CMS pages. Business release folders remain `init-v001`, `core-v001` and `sample-v001`. Documentation CMS pages, components, navigation metadata, import headers and image assets belong to the separate `docs-v001` content-pack root. The documentation section in `data/manifest.json` is `CONTENT_PACK`, not `DATA_RELEASE`. The name `docs` does not add another generic import data type: an authorized administrator selects a configured documentation pack through the existing content-pack operation."
        },
        {
          "kind": "table",
          "headers": [
            "Record or change",
            "Canonical source",
            "Execution authority",
            "Important distinction"
          ],
          "rows": [
            [
              "Employee, enterprise or group",
              "Owning project/module business release, or Profile maintenance in Axis",
              "Profile APIs and nImport for approved releases",
              "An employee record is never documentation, even when created for a training session."
            ],
            [
              "Product, price or stock-related setup",
              "Owning Commerce/project business release",
              "The relevant Commerce operation and lifecycle",
              "A guide about product authoring does not own or import the products it describes."
            ],
            [
              "Guide explaining a capability",
              "Owning backend module data/docs-v001/records/documentation",
              "Configured content pack through nImport to WCMS Staged",
              "The explanatory page and its article component are documentation data."
            ],
            [
              "Commerce landing page or customer storefront component",
              "Owning application content/business release",
              "WCMS import and publication",
              "CMS schema alone does not classify a record as documentation."
            ],
            [
              "Screenshot used by a guide",
              "Same documentation release's assets/documentation and Media records",
              "Media hydration and governed publication",
              "The article references mediaCode rather than a local filename or provider URL."
            ],
            [
              "Product photograph",
              "The product/application's business media release",
              "Media and Product publication",
              "Do not move business imagery merely because a guide mentions the product."
            ]
          ]
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  A[Classify the intended record] --> B{Does it explain a capability?}\n  B -->|No| C[Business or application content owner]\n  C --> D[Init, Core or Sample selection]\n  B -->|Yes| E[Canonical capability or accelerator owner]\n  E --> F[docs-v001 content pack]\n  D --> G[Owning schema validation and lifecycle]\n  F --> H[Explicit documentation installation]\n  H --> I[WCMS Staged review]\n  I --> J[Approved Online publication]"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Choose ownership before choosing a folder",
          "anchor": "dataImportExportMigration-documentation-ownership"
        },
        {
          "kind": "paragraph",
          "text": "For a beginner, the simplest question is: which backend capability would change if the documented behavior changed? That capability owns the detailed explanation. Location owns coordinate and arrival semantics; Commerce owns order and pricing semantics; Waste owns submission and custody semantics. An eWaste or apparel accelerator guide explains how those capabilities compose into a business journey and references their canonical detail. Sharing a capability between Circa and Agora is a reason to reference it, not a reason to duplicate its explanation. The central documentation catalogue provides reader entry points and genuinely cross-framework guidance; it must not become a second copy of every module's manual."
        },
        {
          "kind": "paragraph",
          "text": "A developer implementing a framework capability updates its owning module's documentation records with the implementation. A partner customizing that capability writes only the additional behavior, selected policy or deployment difference in their own application module. Neither a branded reference journey nor a cross-module link transfers ownership of employee records, products, stock, coupons, wallets or location data. Existing Kickoff topology instructions are deployment-specific because they describe concrete runtime composition; they are not evidence that every partner already has custom functionality."
        },
        {
          "kind": "table",
          "headers": [
            "Documentation layer",
            "What it explains",
            "What it references",
            "What it must not duplicate"
          ],
          "rows": [
            [
              "Framework capability",
              "Its business meaning, schemas, APIs, policy, failures and safe extension contract",
              "Other owning capabilities where the journey crosses a boundary",
              "Another capability's full API, security or lifecycle explanation"
            ],
            [
              "Reusable accelerator",
              "Composition, defaults, prerequisites, supported journeys and business outcomes",
              "Stable capability document IDs and specific section anchors",
              "The underlying framework manuals or application-specific business records"
            ],
            [
              "Partner application",
              "Actual customization, branding, selected policies and deployment differences",
              "Inherited accelerator and framework documentation",
              "Unchanged inherited behavior copied into another manual"
            ],
            [
              "Central documentation navigation",
              "Reader journeys, categories, discovery and cross-framework concepts",
              "Canonical owner documents",
              "Parallel article bodies maintained independently"
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Keep strong references while preserving the hierarchy",
          "anchor": "dataImportExportMigration-documentation-references"
        },
        {
          "kind": "paragraph",
          "text": "A document ID is a stable global identity, not a directory name. Moving the owning record file must preserve its document ID, CMS page/component codes, route, navigation position and existing heading anchors. Use `relatedPages` for canonical document identities. For an exact cross-module section, the article can declare a `references` entry containing `documentId`, `owner` and `anchor`; the owner must match the target's declared source owner and the anchor must exist in its headings. Visible links should use the existing public route and anchor, never a source repository's filesystem path. Source-evidence paths remain developer provenance, not public navigation."
        },
        {
          "kind": "paragraph",
          "text": "The existing documentation contract's `validateReferenceGraph` checks an explicitly supplied set of catalogues for duplicate document identities, duplicate public routes, unresolved related pages, incorrectly owned references and missing section anchors. It reads metadata and returns reference evidence only: it does not discover arbitrary sibling repositories, import records, activate modules or publish content. Selecting catalogues for this source check is not permission to install them. An absent optional documentation pack must remain absent until the operator explicitly selects it; a navigation reference cannot silently enable it. Source-valid links and installed, authorized Online delivery are separate verification responsibilities."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Catalogue[Central reader hierarchy] --> Accelerator[Accelerator journey]\n  Accelerator --> Waste[Waste lifecycle document]\n  Accelerator --> Commerce[Commerce order document]\n  Accelerator --> Location[Location arrival document]\n  Partner[Partner customization] --> Accelerator\n  Waste --> WasteOwner[One canonical Waste article]\n  Commerce --> CommerceOwner[One canonical Commerce article]\n  Location --> LocationOwner[One canonical Location article]"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Documentation images remain governed Media",
          "anchor": "dataImportExportMigration-documentation-assets"
        },
        {
          "kind": "paragraph",
          "text": "Keep the image bytes, Media descriptor and checksum declaration with the documentation pack that owns the image. An image block carries its existing stable `mediaCode` and meaningful alt text. The Media descriptor's `asset.sourceFile` points to `assets/documentation/...` relative to the selected release root, so moving the whole release does not require changing delivery identity. The generated hash map must declare the actual asset file. A diagram's editable source may travel alongside its rendered image; neither is another copy of the article. Preserve source provenance and capture context for screenshots, remove secrets and personal data, and never fabricate a screenshot as evidence of a working UI."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "sequenceDiagram\n  participant Admin as Authorized administrator\n  participant Import as nImport content pack\n  participant Stage as Server staging\n  participant Media as Media owner\n  participant CMS as WCMS Staged\n  participant Online as Online delivery\n  Admin->>Import: Explicit selected pack import\n  Import->>Import: Validate declared files and hashes\n  Import->>Stage: Copy declared bytes only\n  Stage->>Media: Hydrate declared assets\n  Stage->>CMS: Import pages and components\n  CMS-->>Admin: Reviewable content and run evidence\n  Admin->>CMS: Governed review and publication\n  CMS->>Online: Approved content and referenced media"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verify segregation and recover without widening the import",
          "anchor": "dataImportExportMigration-documentation-isolation-verification"
        },
        {
          "kind": "paragraph",
          "text": "An operator first checks the effective pack configuration and destination runtime, then the selected manifest and tenant-scoped installation status. Business release discovery must not return documentation files; documentation staging must contain only that pack's declared headers, records and assets. nImport rechecks file bytes when staging and rejects changes since inspection. A declared path outside the content root or a symlink crossing the pack boundary is invalid. Failed staging is cleaned up before importer dispatch. No business files should enter the temporary input simply because they share a parent directory. These guarantees also protect older packs that still use a shared Core root while being migrated."
        },
        {
          "kind": "table",
          "headers": [
            "Symptom",
            "Check",
            "Safe response"
          ],
          "rows": [
            [
              "Header is not discoverable",
              "Declared headers must be direct headers/*Header.js or *Headers.js files; header discovery is nonrecursive",
              "Move the owning header to the supported layout, create a new immutable pack version and import through nImport. Nested, misnamed or absent headers fail before dispatch; never treat an earlier zero-work receipt as record installation evidence."
            ],
            [
              "Business import includes documentation",
              "Section kind, release root and conventional fallback discovery",
              "Correct the source segregation; do not rely on a UI filter to hide imported records."
            ],
            [
              "Documentation import includes employees or products",
              "Selected content root and declared staging allowlist",
              "Reject the pack before dispatch; never broaden its checksum map to make the import succeed."
            ],
            [
              "Checksum changed between status and import",
              "Source edits and generated manifest evidence",
              "Finish the reviewed release change and inspect again; do not disable hash validation."
            ],
            [
              "Missing image after import",
              "Stable mediaCode, declared asset, Media hydration evidence, access and publication",
              "Repair the owning release or publication through its normal owner; do not embed base64 or raw provider URLs."
            ],
            [
              "Cross-module link fails",
              "Canonical ID, owner, anchor, selected pack availability and Online access",
              "Distinguish a bad reference from an optional uninstalled pack; do not copy the target article."
            ],
            [
              "Import is partial or uncertain",
              "Authoritative importRun and existing owner records",
              "Inspect outcomes before governed recovery; staging safety does not make business writes transactional."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "For QA and developers, the focused evidence is `import/test/contentPackIsolation.test.js`, the existing `contentPackService.test.js`, and nTooling's documentation identity/reference tests. Test both independent Docs roots and legacy shared Core roots, binary asset preservation, unauthorized or disabled selections, undeclared sibling files, changed source bytes, symlink escapes, duplicate IDs and broken anchors. Keep source checks, renderer visual review, API installation and approved Online publication as separate evidence states. Passing a file-level test never certifies a complete Circa or Agora business journey."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Empty folders after a source refactor",
          "anchor": "dataImportExportMigration-empty-conventional-folders"
        },
        {
          "kind": "paragraph",
          "text": "An undeclared conventional Init, Core or Sample folder containing only empty subdirectories is not an available data release. nImport inspects the contained source tree and rejects symlinks before omitting genuinely file-empty scaffolding. This commonly matters after documentation or identity records move to their owning release. Explicit manifest sections remain governed release declarations: missing files, malformed manifests, descriptor-only folders and unsafe sources still appear as invalid releases requiring owner repair. Do not hide those failures in Axis, install zero-work releases, edit installation receipts or replay CURRENT releases to rebuild authority. Developers add intentional headers and records through the existing owner release contract. Operators refresh the secured catalogue and inspect existing run evidence; this read-only discovery correction performs no business writes."
        }
      ],
      "searchText": "## Module data files and managed revisions\n\nCanonical owner: `nodics.foundation`, with nImport owning file execution and nDatabase owning managed technical counters. For schemas explicitly declaring `backoffice.concurrency.managed: true`, developers omit technical counters from `data/core-v001/records`, `data/init-v001/records`, and sample data. The existing header still declares the module, schema, `saveAll` operation and stable-code query. No new configuration layer or file format is needed.\n\nFor example, a Point of Service record can retain its normal business fields:\n\n```js\nmodule.exports = {\n    record0: {\n        code: 'project-web-pos', tenant: 'default',\n        storeCode: 'project-store', name: 'Web service point',\n        status: 'ACTIVE', timezone: 'UTC', active: true\n    }\n};\n```\n\nSupply every other field required by the effective project schema. This example illustrates omission of `revision`, not a replacement for project validation. An old source `revision: 1` is ignored only for an explicitly managed field. Business `version`, publication `versionId`, release version and checksums are not interchangeable with that technical counter and are not stripped.\n\n```mermaid\nflowchart LR\n    Files[\"Module headers and records\"] --> Release[\"Existing release validation and staging\"]\n    Release --> Read[\"Owning generated read: original tokens\"]\n    Read --> Save[\"Generated saveAll: access and validation\"]\n    Save --> CAS[\"Atomic managed record write\"]\n    CAS --> Result[\"Persisted record or explicit conflict\"]\n```\n\n### Repeated import and failure recovery\n\nAn absent record is created at revision 1. A changed existing record advances once from its observed counter. A row identical to persisted business fields is a no-op, so re-importing it does not advance the counter. If another writer edits after the import captures a token, the import fails that write with a conflict. Retries of the same model-import request retain the first snapshot, rather than fetching a new token to overwrite the intervening change.\n\nThe snapshot cache is request-local, not a durable job ledger. A partially completed file is not atomic. Inspect existing import-run results and completed records before starting a deliberate new run; that new run captures fresh tokens under the existing release/update policy. Do not promise automatic rollback or unconditional retry. Non-`saveAll` import operations for managed schemas are explicitly rejected; use approved owning operations for deletion or bulk changes.\n\nGenerated `data/manifest.json` checksum entries remain audit evidence. Runtime discovery derives current files/checksums from headers and source folders, so developers do not hand-edit hash maps. Changing an installed stable release still requires a new release version according to existing policy. Counter management does not bypass immutable release validation or publish content.\n\n### Customize and extend safely\n\nUse the existing project module's schema overlay, headers, processors and record files. A project-owned plain master-data model can select another integer/long counter through `backoffice.concurrency.field`; the importer reads that effective field automatically. Audit all writers before setting `managed: true` and keep tenant/authorization context on generated reads and writes. Domain-owned counters and versioned models retain their existing import contracts until separately reviewed; do not enable managed concurrency on `versionId`.\n\nProve a fresh record, unchanged re-import, changed re-import, concurrent edit, legacy source counter, project-selected counter field, denied access, and stable release checksum rejection. The Store core-reference files and `nDatabase/database/test/modelConcurrencyContract.test.js` provide source-backed examples. Review per-record results rather than treating file dispatch as proof that all records were saved.\n\nImport definitions, data installation, exports, migration registers, release evidence, rollback boundaries, and customer onboarding. This page is intentionally written for beginners, business users, developers, operators, architects, QA owners, and AI tools. It explains the business problem first, then the technical ownership model, then the exact customization and verification responsibilities so nobody has to guess where a change belongs.\n\nA customer cannot trust a platform if data arrives through ad hoc scripts, undocumented dumps, or direct database writes with no validation or recovery evidence. Nodics treats data movement as governed operations: import definitions, staged validation, execution receipts, migration registers, redaction, and rollback boundaries are documented and tested.\n\n## Business context\n\nFor a business user, this topic answers what decision can be made, which operational journey is supported, and what risk is reduced. The practical value is faster delivery without losing governance: teams can understand the current capability, decide whether it applies to their project, and know when Axis, Nexus, content catalog, workflow, or runtime services are involved.\n\nFor beginners, the mental model is simple: the page title is the business capability, the table identifies who owns each part, and the diagram shows how a request or change flows. A reader should not need source-code knowledge to understand the journey, but the developer path is still available when customization is needed.\n\n| Business question | Answer for this topic |\n| --- | --- |\n| What problem does it solve? | A customer cannot trust a platform if data arrives through ad hoc scripts, undocumented dumps, or direct database writes with no validation or recovery evidence. |\n| Who uses it? | Business users, administrators, developers, operators, QA owners, implementation partners, and AI-assisted delivery tools. |\n| What changes can it support? | Nodics treats data movement as governed operations: import definitions, staged validation, execution receipts, migration registers, redaction, and rollback boundaries are documented and tested. |\n| What must be governed? | Permissions, validation, source ownership, publication state, runtime impact, audit evidence, and rollback boundaries. |\n\n## Journey and ownership\n\nFoundation data tooling owns generic import/export behavior. Functional modules own their seed data, schema validation, lifecycle, and migration meaning. This keeps the reader-facing name friendly while preserving exact source ownership for developers and AI tools. Axis may render management screens or authenticated documentation, Nexus may render public Online content, and the backend content catalog remains authoritative for navigation, pages, access policies, and publication state.\n\n```mermaid\nflowchart LR\n  Reader[\"Business or developer request\"] --> Axis[\"Axis or Nexus view\"]\n  Axis --> Backend[\"Owning backend capability\"]\n  Backend --> Catalog[\"Content/catalog/schema/config records\"]\n  Catalog --> Runtime[\"Runtime behavior or published page\"]\n  Runtime --> Evidence[\"Audit, validation, and support evidence\"]\n```\n\n| Responsibility | Owner | Notes |\n| --- | --- | --- |\n| Business capability name | Data Import, Export, and Migration | Used in navigation and dashboards so readers are not exposed to raw module names first. |\n| Source owner | nodics.foundation | Carries exact implementation, documentation, and validation evidence. |\n| Technical module | nImport | Holds the relevant schema, service, router, data, or contract detail where applicable. |\n| Axis experience | Backend-declared workspace | Axis renders metadata and actions but does not become the authority. |\n| Public experience | Online content delivery | Nexus renders only records approved for public access. |\n\n## Data and configuration detail\n\nEvery topic must explain the data that changes behavior. Some topics are schema-driven, some are configuration-driven, some are publishable content, and some are operational records. The documentation must say which category applies before showing code. That keeps production operators and developers aligned on whether a change needs publication, restart, event propagation, approval, or only a project-layer override.\n\n| Detail area | What to document | Verification signal |\n| --- | --- | --- |\n| Model or record | Type code, catalog, tenant, enterprise, state, owner, and lifecycle. | Schema contract or generated model test. |\n| Configuration key | Default value, override location, environment scope, and runtime impact. | Config validation and runtime refresh evidence. |\n| API or event | Route/event name, payload boundary, permission, idempotency, and failure mode. | Route, service, event, and authorization tests. |\n| Publication and access | Staged/Online state, access mode, roles, groups, and permissions. | Content-pack validation and access-policy test. |\n\n```js\nimportRun: { definition: \"cms.site.seed\", source: \"content-pack\", lifecycle: \"staged\", checksum: \"sha256\" }\n```\n\n## Two data creation lanes\n\nNodics has two legitimate ways to create business data. Both must converge on the same backend module contracts.\n\n| Lane | Who uses it | Where it starts | What it is for | Authority |\n| --- | --- | --- | --- | --- |\n| Module release data | Developers, AI tools, release owners | Module `../data` folder | Bootstrap, core capability data, samples, accelerators, migrations, repeatable customer setup | Owning backend module and `nImport` |\n| Business-created data | Business users, administrators, operators | Axis BackOffice | Day-to-day catalogue, product, price, inventory, page, component, media, workflow, and operational maintenance | Owning backend module APIs, validation, workflow, audit, and publication |\n\nAxis handles the business user journey, but Axis does not become the data authority. Axis renders forms, actions, imports, uploads, approvals, and status from backend contracts. The owning backend module still owns schema, validation, permission, workflow, persistence, publication, and audit.\n\nModule release data and Axis-created data should use the same schemas and validators. A product created from a module release and a product created from Axis should land in the same Product/Commerce contract. A CMS component created from a module release and a CMS component created from Axis should use the same WCMS contract. Import must not bypass validation just because the source is a release file.\n\n## Module release data authoring\n\nModule release data travels with code. It is reviewed with the module, imported through `nImport`, and tracked through generated release evidence. Developers and AI tools should author release folders; Nodics tooling should generate the technical manifest.\n\nThe target authoring structure is:\n\n```text\nmodules/<module>/\n  data/\n    init-v001/\n      headers/\n      records/\n\n    core-v001/\n      headers/\n      records/\n\n    sample-v001/\n      commerce/\n        headers/\n        records/\n      content/\n        headers/\n        records/\n\n    manifest.json\n```\n\nThe folder name is the release identity:\n\n| Folder | Meaning |\n| --- | --- |\n| `init-v001` | Initial/bootstrap setup data for a module or runtime boundary. |\n| `core-v001` | Standard module capability data needed by the module. |\n| `sample-v001` | Demo, reference, accelerator, or customer-project sample data. |\n\nDuring a fresh-schema startup, Nodics imports active module `init-v001` data only when the runtime sets `NODICS.initRequired`. The full trigger sequence is documented in `Framework Startup Lifecycle`; this page owns the release folder, header, record, validation, and import processing contract.\n\nThe prefix before `-` is the data type. The `v001` suffix is the release sequence. When one release contains multiple business areas, use named subfolders inside the release, such as `sample-v001/commerce` and `sample-v001/content`, so developers and reviewers can understand the purpose without reading every record.\n\n## Header files\n\nHeaders are the import routing contract. They tell `nImport` which module and schema should receive a record file.\n\n```js\nmodule.exports = {\n  profile: {\n    exampleOfficeAddresses: {\n      options: {\n        enabled: true,\n        schemaName: 'address',\n        operation: 'saveAll',\n        tenants: ['default'],\n        dataFilePrefix: 'exampleOfficeAddressesData'\n      },\n      query: {\n        code: '$code'\n      }\n    }\n  }\n};\n```\n\nHeader fields mean:\n\n| Header part | Meaning |\n| --- | --- |\n| Top-level key, for example `profile` | Target module where the schema exists. |\n| Header key, for example `exampleOfficeAddresses` | Logical import unit within the header file. |\n| `schemaName` | Target schema inside the target module. |\n| `operation` | Persistence action such as `saveAll`, `saveOrUpdate`, `update`, or `remove`. |\n| `dataFilePrefix` | Name used to find the matching record file. |\n| `query` | Idempotent lookup key for existing records. |\n| `tenants` | Optional tenant selection for tenant-specific data. |\n| `userGroups` | Optional import execution authority for schema access policy. |\n| `macros` | Optional relation resolution rule for referenced records. |\n| `finalizeData` | Optional finalization control for the import pipeline. |\n\nThe target module, schema, operation, and query belong in headers. Do not duplicate them in a separate release metadata file. The release folder tells Nodics which release is being imported; the header tells Nodics where each record goes.\n\n## Record files\n\nRecord files live under `records/`. They contain the data that will be imported.\n\n```js\nmodule.exports = {\n  exampleOfficeAddress: {\n    code: 'exampleOfficeAddress',\n    addressLine1: 'Nodics',\n    city: 'Dubai',\n    active: true\n  }\n};\n```\n\nUse stable business keys when practical. Stable keys make customer overrides, review diffs, and AI-assisted changes easier because one record can be targeted directly. Existing files that use `record0`, `record1`, and similar positional names may be migrated gradually, but new release data should prefer meaningful keys.\n\nRecord files may use small local constants or helper functions to reduce duplication. They should not call runtime services, read private filesystem paths, use random values, depend on current timestamps, call external networks, or hide deployment-specific decisions. If data needs secrets or environment values, use configuration or the owning runtime service instead of embedding them in release records.\n\n## Generated files\n\nDevelopers and AI tools create:\n\n| File or folder | Required | Created by | Purpose |\n| --- | --- | --- | --- |\n| `data/<dataType>-vNNN/headers/*.js` | Yes | Developer or AI | Import routing metadata. |\n| `data/<dataType>-vNNN/records/*.js` | Yes | Developer or AI | Actual records. |\n| Domain subfolders such as `sample-v001/commerce` | Optional | Developer or AI | Keep one release understandable when it has multiple business areas. |\n| `../README.md` inside a release folder | Optional | Developer or AI | Human explanation for complex releases. |\n\nNodics tooling generates:\n\n| File or folder | Created by | Purpose |\n| --- | --- | --- |\n| `../data/manifest.json` | System | Technical release index, checksums, lifecycle, destination, sensitivity, publication, and removal policy. |\n| Compatibility projection under `data/init`, `data/core`, or `data/sample` | System during migration only | Allows current import runtime to keep working until it reads release folders directly. |\n| Validation report | System | Explains missing headers, missing records, checksum drift, unsupported operations, malformed release folders, and lifecycle conflicts. |\n\n`data/manifest.json` should be reviewed but not hand-authored during normal data work. It is the technical contract that proves exactly which files belong to a release and how the release may be imported.\n\nDocumentation is CMS data maintained directly in the owning module release. Update CMS pages, article component blocks, navigation and documentation metadata under `data/docs-v001/records/documentation`, and declare their checksums in `data/manifest.json`. No separate Markdown source or prose generator is required. Keep detailed examples and source evidence when changing records. Images are Media records and release assets referenced by stable `mediaCode`; storage, access and Online delivery remain Media-owned. Import through nImport into Staged, review and approve, then publish through the existing CMS and Media publication contracts. Source validation is not proof of live publication.\n\n## Release lifecycle\n\nCurrent framework and reference application data is still pre-production. Until the first production release is accepted, `v001` is the mutable baseline. Teams may keep correcting and improving `init-v001`, `core-v001`, and `sample-v001` while the framework and reference applications are being qualified.\n\nAt the first production release, accepted `v001` folders become immutable. Any later data change must create a new release folder:\n\n```text\ndata/\n  core-v001/   # frozen production baseline\n  core-v002/   # next production change\n  sample-v001/ # frozen sample baseline\n  sample-v002/ # next sample change\n```\n\nDo not silently edit an already accepted production release. A new release folder gives operators and customers a clear answer to what changed, why it changed, which files were imported, and how to retry or roll back.\n\n## Lifecycle and destination\n\nThe release folder determines the data type. The generated manifest records the technical lifecycle and destination policy.\n\n| Concept | Meaning |\n| --- | --- |\n| `dataType` | Category of data: `init`, `core`, or `sample`. |\n| `lifecycle` | Whether the release is `PUBLISHABLE`, `OPERATIONAL_VERSIONED`, or `REFERENCE`. |\n| `destinationRole` | Runtime role allowed to import the release, such as `PLATFORM`, `WCMS_STAGED`, `COMMERCE_STAGED`, `CRON`, `PROCESS`, or `ENGAGEMENT`. |\n| `publicationPolicy` | Whether Staged-to-Online publication is required. |\n| `removalPolicy` | What should happen when records are retired, unpublished, retained, or replaced. |\n\nPublishable data imports into Staged runtimes such as `WCMS_STAGED` or `COMMERCE_STAGED`. It reaches Online only through `nPublish`. Operational data, such as Cron schedules or Engagement operational configuration, stays in the owning runtime and does not enter the Staged-to-Online publication path.\n\n## Developer workflow\n\n1. Choose or create the release folder, for example `core-v001` before production or `core-v002` after the production baseline is frozen.\n2. Add or update header files under `headers/`.\n3. Add or update record files under `records/`.\n4. Run the data generator so `data/manifest.json` and any compatibility projection are updated.\n5. Run validation so missing headers, missing records, checksum drift, duplicate headers, schema mismatches, unsupported operations, and lifecycle errors fail before import.\n6. Run import preflight before install.\n7. Import into the correct runtime.\n8. If the release is publishable, use `nPublish` for Online activation.\n\nThis keeps the authoring experience simple while preserving enterprise evidence: the developer writes headers and records, the system generates the technical release index, and `nImport` remains the execution authority.\n\n## Guided initialization profiles\n\nGuided initialization profiles turn technical release lists into an operator journey. Axis displays the journey, but the executing backend runtime declares the profile under `data.dataReleases.initializationProfiles`. This keeps Axis friendly without making it the data authority.\n\n```js\ndata: {\n  dataReleases: {\n    allowedDestinationRoles: ['COMMERCE'],\n    initializationProfiles: {\n      localCommerceFoundation: {\n        enabled: true,\n        label: 'Local Commerce foundation',\n        description: 'Install required operational Commerce core releases.',\n        completionMessage: 'The Local Commerce foundation is ready.',\n        steps: [{ dataType: 'core' }]\n      }\n    }\n  }\n}\n```\n\nProfile rules:\n\n| Rule | Contract |\n| --- | --- |\n| Backend ownership | Declare the profile in the runtime that can validate and execute the releases. Axis only discovers and renders it. |\n| Friendly purpose | Use a label and description that explain the business capability, not just the module name. |\n| Destination alignment | The profile must use releases compatible with the runtime `allowedDestinationRoles`. |\n| Ordered steps | Use explicit `init`, `core`, and `sample` steps in the order the operator should run them. |\n| Sample intent | Include `sample` only when the profile is clearly for local, demo, reference, or accelerator setup. |\n| Optional narrowing | Use `releaseCodes` when a profile should initialize a precise subset instead of every release for a data type. |\n| Completion message | Tell the operator what is now possible after the profile completes. |\n| Validation evidence | Add or update tests, acceptance checks, and documentation in the same change as the profile. |\n\nThe principle is simple: whenever a new runtime capability requires a first-time operator to install more than one release, or to choose a release sequence that has business meaning, add or update a guided initialization profile. Do not leave that knowledge only in a developer note, manual runbook, or UI assumption.\n\nExamples of local profiles:\n\n| Profile | Runtime owner | Typical steps | Purpose |\n| --- | --- | --- | --- |\n| Local Platform foundation | `PLATFORM` | `init`, `core` | Sign-in, module lifecycle, catalog, profile, authorization, and localization foundation. |\n| Local WCMS foundation | `WCMS_STAGED` | `init`, `core` | Staged content authoring and publication preparation. |\n| Local Documentation foundation | `WCMS_STAGED` | narrowed `init` | Prepare WCMS prerequisites before documentation packs are reviewed and published. |\n| Local Commerce foundation | `COMMERCE` | `core` | Operational Commerce services and shared reference data. |\n| Local Commerce Staged catalog foundation | `COMMERCE_STAGED` | `sample` | Agora storefront catalog, product search, prices, inventory, and preview data. |\n| Local Process and Workflow foundation | `PROCESS` | `init` | Publication approval and governed operator workflow definitions. |\n| Local Engagement foundation | `ENGAGEMENT` | `core`, `sample` | Communication, feedback, review, and notification validation data. |\n\nA full local project foundation must not be hard-coded in Axis by combining screens or release arrays. It should be exposed as a backend orchestration contract that coordinates several runtime-owned profiles, preserves validation and audit evidence per runtime, and can fail or retry safely at each boundary.\n\n## Provider-specific documentation rule\n\nThe import/export topic owns the generic contract, but provider implementations must still be documented with practical detail. JavaScript, JSON, CSV, Excel, media-backed import, and generated export all have different authoring and operator concerns. Each provider section or child topic must explain:\n\n| Provider concern | Required detail |\n| --- | --- |\n| Input shape | Whether the source is an object map, JSON document, CSV rows, workbook sheets, binary assets, or generated runtime export. |\n| Header binding | How `dataFilePrefix`, schema, index, tenants, macros, and operation map to the source. |\n| Parser behavior | How rows or objects become models, what validation runs, and how row-level errors are reported. |\n| Customization | Parser override, validator, mapping service, field allow-list, provider adapter, and project-layer extension points. |\n| Safety | Idempotency, checksum, path validation, secret handling, size limits, masking, and rollback boundary. |\n| Validation | Unit tests, import run evidence, generated manifest checks, and fresh-schema import proof. |\n\nThis applies to every data topic, not only product creation. If a module has seed data, import providers, generated export, media assets, migration registers, or publication manifests, its documentation must connect back to this import/export contract and then explain the module-specific data shape.\n\n## Media assets\n\nMedia follows the same ownership principle as other module release data, but it has a physical file step before the media record is persisted. A module or project may carry binary source files under a release-owned `assets/` folder and media records under `records/`. The media record references the source asset location; the import pipeline copies the physical file into the runtime-owned Staged media location, updates the media object's stored path or artifact reference, and then saves the media schema record through the normal module validator.\n\n```text\nmodules/<module>/\n  data/\n    sample-v001/\n      content/\n        assets/\n          media/\n        headers/\n        records/\n```\n\nThe header still declares the target module, schema, operation, query, and data file prefix. The media record still declares business metadata such as code, folder, usage, MIME type, alt text, and the release asset reference. The record must not copy files itself, call storage APIs, generate delivery URLs, or embed business logic. Physical staging, path normalization, checksum checks, provider selection, and persistence are importer/runtime responsibilities.\n\nWhen a publishable media record moves Online, `nPublish` promotes the physical media from Staged-owned storage into Online-owned storage, performs any configured replication such as disaster-recovery copy, updates the Online media artifact reference, and then activates the Online metadata or content pointer. Online clients must read Online media coordinates only; they must never resolve or reuse Staged physical paths.\n\n## Customization and extension\n\nDevelopers should customize from the project layer first. A customer project may add properties, services, validators, pipelines, renderers, data packs, or provider configuration when the extension respects the owning capability. Business users may update governed records in Axis when the record is designed for administration. Framework source changes are reserved for improving the reusable product capability itself.\n\n| Customization type | Recommended path | Avoid |\n| --- | --- | --- |\n| Business label, navigation, or content area | Axis-managed content catalog item with publication workflow. | Hardcoding labels or page trees in the frontend. |\n| Runtime setting | Module configuration with validation and governed runtime propagation. | Editing node-local files on each server by hand. |\n| Domain behavior | Extension service, validator, pipeline step, or provider adapter. | Forking the standard module for customer-only logic. |\n| Public visibility | Access policy with public/authenticated/role-based state. | Exposing internal or draft pages through Nexus. |\n\n## Operations and governance\n\nFor multi-node operations, check each node’s permission, run log and recovery status. Check the selected release, receiver and run receipt before retrying an import. The import processor works under runtimeData/import on the selected server. data.import.directory changes that workspace. Relative directories follow servers.default.storage.root and absolute directories select a dedicated path. For content packs the default workspace is the content-packs subdirectory. Use data.contentPacks.stagingDirectory only for a separate staging location. Keep each run’s inputs, errors and results together until recovery is complete. Media owns retained sources under runtimeData/media/import and downloads under runtimeData/media/export by default. Cleaning up a run cannot authorize deleting either.\n\n| Operational concern | Required documentation detail |\n| --- | --- |\n| Security | Authentication mode, permission code, role/group, tenant and enterprise isolation. |\n| Audit | Actor, timestamp, source record, checksum, approval, route/event, and result. |\n| Resilience | Retry, idempotency, compensation, fallback, cache invalidation, and rollback. |\n| Observability | Logs, metrics, dashboard cards, health checks, and support evidence. |\n\n## Common mistakes\n\n- Treating a friendly navigation label as the technical source owner.\n- Writing only developer details and skipping the business decision that the page supports.\n- Updating Axis or Nexus code when the content catalog, schema, or backend capability should own the change.\n- Forgetting access rules for public, authenticated, role-based, group-based, or permission-based pages.\n- Skipping diagrams, comparison tables, source maps, or troubleshooting matrices because the topic feels obvious.\n- Changing runtime behavior without explaining production impact, cluster propagation, and rollback.\n- Leaving CMS documentation without source evidence, validation commands, and maturity state.\n\n## Verification\n\nVerification starts with the document itself: it must include business context, technical ownership, a visual flow, data or configuration tables, customization guidance, common mistakes, and validation evidence. Developers and AI tools maintain the page directly as backend-owned CMS data and validate its declared checksums, lifecycle, navigation, access policy, publication state, and search metadata. No separate Markdown authoring source or prose generator is required.\n\nFor implementation verification, run the owning module tests and any Axis or Nexus renderer tests that consume the page. Operators should confirm that production-like runtime behavior matches the documentation: permissions reject unauthorized access, Online pages do not expose Staged data, runtime changes propagate through governed events, and troubleshooting evidence is available without exposing secrets.\n\n## Current implementation coverage\n\nData import, export, migration, and seed packs cover how framework, content, commerce, profile, media, localization, and customer-project data enter or leave the runtime with evidence. The implementation includes import definitions, import runs, data installation services, data pack manifests, headers, processors, media import source staging, migration registers, release evidence, and generated checksums. This topic is also where data installation and seed packs from the 50-item batch are covered.\n\n```mermaid\nflowchart LR\n  Source[\"Data pack, CSV, XLSX, media source, or migration input\"] --> Header[\"Header and manifest\"]\n  Header --> Definition[\"Import definition\"]\n  Definition --> Processor[\"Import processor\"]\n  Processor --> Run[\"Import run evidence\"]\n  Run --> Model[\"Target model records\"]\n  Run --> Release[\"Release or migration evidence\"]\n```\n\n| Data movement area | Business purpose | Required documentation |\n| --- | --- | --- |\n| Data pack and manifest | Prove exactly what seed data is included. | File list, checksum, owner, layer, and lifecycle. |\n| Header | Describe target model and import behavior. | Schema, columns, tenant, references, and validation. |\n| Import definition | Govern repeatable import behavior. | Source, parser, processor, permissions, idempotency, and failure policy. |\n| Import run | Capture execution evidence. | Actor, tenant, counts, errors, correlation, and rollback notes. |\n| Migration register | Explain source-to-target movement. | Source classification, mapping, reconciliation, and retirement evidence. |\n| Export | Move data out safely. | Purpose, field allow-list, masking, retention, and audit. |\n\nDevelopers should add new processors, validators, headers, and data-pack entries in the owning module or project layer. Business users should see whether a run is draft, approved, failed, partially imported, published, or ready for retry. Operators should verify that an import can be replayed idempotently and that failed rows do not silently become successful records.\n\nImplementation evidence comes from import definition tests, model import process services, file import process services, tenant import interceptors, media import staging and finalization tests, data manifest services, release services, migration registers, and generated schema contracts for ImportDefinition, ImportRun, and DataInstallation.\n\nDEAP, the Data Engineering and Analytics Platform solution use case, should link back to this page whenever a data flow imports source records, validates them, stages media, exports governed data, publishes searchable projections, or records migration evidence. This page explains the data movement contract; DEAP explains how several framework capabilities compose into a customer solution.\n\n## Stable JavaScript source keys\n\nWithin one logical dataset and owning target, exported keys identify source records. A later project file can override only the fields it changes:\n\n```js\n// Base dataset\nmodule.exports = {\n  record0: { code: 'primary', name: 'Base name', tags: ['one', 'two'] }\n};\n// Later contribution to the same dataset and target\nmodule.exports = {\n  record0: { name: 'Project name', tags: ['three'] }\n};\n```\n\nThe merged record inherits `code: 'primary'`, uses the new name, and replaces the complete tags array. Two different exported keys remain distinct even if they declare the same business code. Keep keys stable; new records get new keys. Changing a source code does not rename or delete persisted data. Header queries and operations retain database identity and mutation authority.\n\nThe JavaScript processor merges its supplied ordered file list. System import qualifies header identity by target module and header name. It restricts each header to files from the release roots that contributed that header, so identical filenames and `record0` keys in Inventory and CMS do not collide. A later header may customize options but cannot silently change the schema/index of the same layered dataset. A contribution includes its explicit routing header; filenames alone do not authorize a target.\n\n## Framework and project release composition\n\nRelease execution follows category, versioned directory order, module index and then section order. For example, base `core-v001`, project `core-v001`, base `core-v002`, project `core-v002` apply in that order on a fresh installation. A caller reversing release selectors does not reverse this dependency order.\n\nA project JavaScript delta inherits from current lower-module releases with the same release root, matching logical record filename and explicit header target. The lower release must already be current or be selected earlier in the same validated plan. Missing/running baselines and altered installed stable checksums block the override. Import headers retain operation and query authority.\n\nOnly exported keys authored by the executing delta reach persistence. If the base file defines `record0` and `record1`, and the project overrides `record0`, `record1` is a source-only input and is not rewritten by the project release. This preserves unrelated application-managed changes. A changed `code` still does not rename an old database record; the declared header decides persistence.\n\nEach release receives its own installation result. Existing current releases are skipped on later runs. Different version directories remain separate delta executions; a new project delta must provide complete records or have a matching current lower release for that version. Custom installers and non-JavaScript formats retain their owning execution contracts and do not acquire implicit source-key inheritance.\n\n## Required startup releases and recovery\n\nStartup evaluates active-module `init` releases every time through nImport's release service. It skips current releases and applies new deltas before readiness, independently of whether an operator may invoke the Init route. `data.dataReleases.types.init.startupExecution` controls this startup trigger. Editing an applied Init release without changing its version fails startup; even a mutable development baseline is not silently replayed on restart.\n\nA running installation blocks another attempt. A failed release retains its failed receipt and may be retried through the existing operation; successful earlier releases remain current. Installation claims now use the database's managed revision and a unique attempt identity. Two runtimes cannot both claim the same absent or previously failed receipt, and a losing or stale attempt cannot record another attempt as failed or complete. Storage errors reject the operation before import rather than becoming an empty installation history.\n\nFor example, if release A completes and release B fails, A remains current, B becomes failed, and release C has no new receipt. Retrying starts with B. If the process disappears while B is running, an operator must first establish that its importer has stopped before governed recovery changes B's state. There is no automatic timeout takeover. The receipt counter fences installation status; it does not cancel business writes already in flight or make partial data imports transactional. Provider-side atomic writes and crash recovery remain part of deployment qualification.\n\n## Content-pack configuration defaults\n\nnImport owns reusable content-pack defaults under `data.contentPacks.defaults`. Customer projects declare selected pack codes, manifest sections and intentional overrides. Source type defaults to `LOCAL_PROJECT`; manifest location defaults to `data/manifest.json`. Project package metadata supplies pack identity, while the selected aggregate manifest section supplies the release content path relative to the manifest directory. Existing explicit source content paths remain repository-relative overrides.\n\nUpdate-policy defaults reject downgrades and stable same-version checksum changes. All required presentation messages/actions inherit from nImport; a partner can override one label or policy field without repeating the rest. Built-in pack definitions inherit the same defaults. The global content-pack import gate remains disabled by default, and per-pack disablement remains effective. Unknown packs are not auto-enrolled.\n\nThis resolution stays within the existing content-pack service. It preserves identity, contract-version, path-containment and checksum validation, tenant-scoped state, source-safe staging and governed import execution. A discovered folder or manifest does not authorize installation. Module documentation data and existing administrative profiles retain their site, catalogue and navigation ownership.\n\n## Business data and documentation are separate selections\n\nBoth are data, but they have different installation intent. A partner installing a product taxonomy or creating an employee must not be forced to install explanatory CMS pages. Business release folders remain `init-v001`, `core-v001` and `sample-v001`. Documentation CMS pages, components, navigation metadata, import headers and image assets belong to the separate `docs-v001` content-pack root. The documentation section in `data/manifest.json` is `CONTENT_PACK`, not `DATA_RELEASE`. The name `docs` does not add another generic import data type: an authorized administrator selects a configured documentation pack through the existing content-pack operation.\n\n| Record or change | Canonical source | Execution authority | Important distinction |\n| --- | --- | --- | --- |\n| Employee, enterprise or group | Owning project/module business release, or Profile maintenance in Axis | Profile APIs and nImport for approved releases | An employee record is never documentation, even when created for a training session. |\n| Product, price or stock-related setup | Owning Commerce/project business release | The relevant Commerce operation and lifecycle | A guide about product authoring does not own or import the products it describes. |\n| Guide explaining a capability | Owning backend module data/docs-v001/records/documentation | Configured content pack through nImport to WCMS Staged | The explanatory page and its article component are documentation data. |\n| Commerce landing page or customer storefront component | Owning application content/business release | WCMS import and publication | CMS schema alone does not classify a record as documentation. |\n| Screenshot used by a guide | Same documentation release's assets/documentation and Media records | Media hydration and governed publication | The article references mediaCode rather than a local filename or provider URL. |\n| Product photograph | The product/application's business media release | Media and Product publication | Do not move business imagery merely because a guide mentions the product. |\n\n```mermaid\nflowchart TD\n  A[Classify the intended record] --> B{Does it explain a capability?}\n  B -->|No| C[Business or application content owner]\n  C --> D[Init, Core or Sample selection]\n  B -->|Yes| E[Canonical capability or accelerator owner]\n  E --> F[docs-v001 content pack]\n  D --> G[Owning schema validation and lifecycle]\n  F --> H[Explicit documentation installation]\n  H --> I[WCMS Staged review]\n  I --> J[Approved Online publication]\n```\n\n## Choose ownership before choosing a folder\n\nFor a beginner, the simplest question is: which backend capability would change if the documented behavior changed? That capability owns the detailed explanation. Location owns coordinate and arrival semantics; Commerce owns order and pricing semantics; Waste owns submission and custody semantics. An eWaste or apparel accelerator guide explains how those capabilities compose into a business journey and references their canonical detail. Sharing a capability between Circa and Agora is a reason to reference it, not a reason to duplicate its explanation. The central documentation catalogue provides reader entry points and genuinely cross-framework guidance; it must not become a second copy of every module's manual.\n\nA developer implementing a framework capability updates its owning module's documentation records with the implementation. A partner customizing that capability writes only the additional behavior, selected policy or deployment difference in their own application module. Neither a branded reference journey nor a cross-module link transfers ownership of employee records, products, stock, coupons, wallets or location data. Existing Kickoff topology instructions are deployment-specific because they describe concrete runtime composition; they are not evidence that every partner already has custom functionality.\n\n| Documentation layer | What it explains | What it references | What it must not duplicate |\n| --- | --- | --- | --- |\n| Framework capability | Its business meaning, schemas, APIs, policy, failures and safe extension contract | Other owning capabilities where the journey crosses a boundary | Another capability's full API, security or lifecycle explanation |\n| Reusable accelerator | Composition, defaults, prerequisites, supported journeys and business outcomes | Stable capability document IDs and specific section anchors | The underlying framework manuals or application-specific business records |\n| Partner application | Actual customization, branding, selected policies and deployment differences | Inherited accelerator and framework documentation | Unchanged inherited behavior copied into another manual |\n| Central documentation navigation | Reader journeys, categories, discovery and cross-framework concepts | Canonical owner documents | Parallel article bodies maintained independently |\n\n## Keep strong references while preserving the hierarchy\n\nA document ID is a stable global identity, not a directory name. Moving the owning record file must preserve its document ID, CMS page/component codes, route, navigation position and existing heading anchors. Use `relatedPages` for canonical document identities. For an exact cross-module section, the article can declare a `references` entry containing `documentId`, `owner` and `anchor`; the owner must match the target's declared source owner and the anchor must exist in its headings. Visible links should use the existing public route and anchor, never a source repository's filesystem path. Source-evidence paths remain developer provenance, not public navigation.\n\nThe existing documentation contract's `validateReferenceGraph` checks an explicitly supplied set of catalogues for duplicate document identities, duplicate public routes, unresolved related pages, incorrectly owned references and missing section anchors. It reads metadata and returns reference evidence only: it does not discover arbitrary sibling repositories, import records, activate modules or publish content. Selecting catalogues for this source check is not permission to install them. An absent optional documentation pack must remain absent until the operator explicitly selects it; a navigation reference cannot silently enable it. Source-valid links and installed, authorized Online delivery are separate verification responsibilities.\n\n```mermaid\nflowchart LR\n  Catalogue[Central reader hierarchy] --> Accelerator[Accelerator journey]\n  Accelerator --> Waste[Waste lifecycle document]\n  Accelerator --> Commerce[Commerce order document]\n  Accelerator --> Location[Location arrival document]\n  Partner[Partner customization] --> Accelerator\n  Waste --> WasteOwner[One canonical Waste article]\n  Commerce --> CommerceOwner[One canonical Commerce article]\n  Location --> LocationOwner[One canonical Location article]\n```\n\n## Documentation images remain governed Media\n\nKeep the image bytes, Media descriptor and checksum declaration with the documentation pack that owns the image. An image block carries its existing stable `mediaCode` and meaningful alt text. The Media descriptor's `asset.sourceFile` points to `assets/documentation/...` relative to the selected release root, so moving the whole release does not require changing delivery identity. The generated hash map must declare the actual asset file. A diagram's editable source may travel alongside its rendered image; neither is another copy of the article. Preserve source provenance and capture context for screenshots, remove secrets and personal data, and never fabricate a screenshot as evidence of a working UI.\n\n```mermaid\nsequenceDiagram\n  participant Admin as Authorized administrator\n  participant Import as nImport content pack\n  participant Stage as Server staging\n  participant Media as Media owner\n  participant CMS as WCMS Staged\n  participant Online as Online delivery\n  Admin->>Import: Explicit selected pack import\n  Import->>Import: Validate declared files and hashes\n  Import->>Stage: Copy declared bytes only\n  Stage->>Media: Hydrate declared assets\n  Stage->>CMS: Import pages and components\n  CMS-->>Admin: Reviewable content and run evidence\n  Admin->>CMS: Governed review and publication\n  CMS->>Online: Approved content and referenced media\n```\n\n## Verify segregation and recover without widening the import\n\nAn operator first checks the effective pack configuration and destination runtime, then the selected manifest and tenant-scoped installation status. Business release discovery must not return documentation files; documentation staging must contain only that pack's declared headers, records and assets. nImport rechecks file bytes when staging and rejects changes since inspection. A declared path outside the content root or a symlink crossing the pack boundary is invalid. Failed staging is cleaned up before importer dispatch. No business files should enter the temporary input simply because they share a parent directory. These guarantees also protect older packs that still use a shared Core root while being migrated.\n\n| Symptom | Check | Safe response |\n| --- | --- | --- |\n| Header is not discoverable | Declared headers must be direct headers/*Header.js or *Headers.js files; header discovery is nonrecursive | Move the owning header to the supported layout, create a new immutable pack version and import through nImport. Nested, misnamed or absent headers fail before dispatch; never treat an earlier zero-work receipt as record installation evidence. |\n| Business import includes documentation | Section kind, release root and conventional fallback discovery | Correct the source segregation; do not rely on a UI filter to hide imported records. |\n| Documentation import includes employees or products | Selected content root and declared staging allowlist | Reject the pack before dispatch; never broaden its checksum map to make the import succeed. |\n| Checksum changed between status and import | Source edits and generated manifest evidence | Finish the reviewed release change and inspect again; do not disable hash validation. |\n| Missing image after import | Stable mediaCode, declared asset, Media hydration evidence, access and publication | Repair the owning release or publication through its normal owner; do not embed base64 or raw provider URLs. |\n| Cross-module link fails | Canonical ID, owner, anchor, selected pack availability and Online access | Distinguish a bad reference from an optional uninstalled pack; do not copy the target article. |\n| Import is partial or uncertain | Authoritative importRun and existing owner records | Inspect outcomes before governed recovery; staging safety does not make business writes transactional. |\n\nFor QA and developers, the focused evidence is `import/test/contentPackIsolation.test.js`, the existing `contentPackService.test.js`, and nTooling's documentation identity/reference tests. Test both independent Docs roots and legacy shared Core roots, binary asset preservation, unauthorized or disabled selections, undeclared sibling files, changed source bytes, symlink escapes, duplicate IDs and broken anchors. Keep source checks, renderer visual review, API installation and approved Online publication as separate evidence states. Passing a file-level test never certifies a complete Circa or Agora business journey.\n\n## Empty folders after a source refactor\n\nAn undeclared conventional Init, Core or Sample folder containing only empty subdirectories is not an available data release. nImport inspects the contained source tree and rejects symlinks before omitting genuinely file-empty scaffolding. This commonly matters after documentation or identity records move to their owning release. Explicit manifest sections remain governed release declarations: missing files, malformed manifests, descriptor-only folders and unsafe sources still appear as invalid releases requiring owner repair. Do not hide those failures in Axis, install zero-work releases, edit installation receipts or replay CURRENT releases to rebuild authority. Developers add intentional headers and records through the existing owner release contract. Operators refresh the secured catalogue and inspect existing run evidence; this read-only discovery correction performs no business writes.\n",
      "previous": {
        "title": "Scheduled Automation and Cron Triggers",
        "route": "/docs/framework/process/scheduled-automation"
      },
      "next": {
        "title": "Action Adapter Contract",
        "route": "/docs/framework/process/action-adapters"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.foundation",
        "technicalModule": "import",
        "owner": "import",
        "sourcePath": "data/docs-v001/records/documentation/importDocumentationRelease004ComponentData.js",
        "path": "data/docs-v001/records/documentation/importDocumentationRelease004ComponentData.js",
        "wordCount": 6565,
        "checksum": "1cdf102463373da1961fd2d77fb5ab1863a920f91ac11ef8f183211bb3e1eea0"
      },
      "slug": "data-import-export-migration",
      "locale": "en",
      "navigationGroup": "Data Movement and Migration",
      "navigationGroupCode": "data-movement-and-migration",
      "navigationGroupOrder": 10,
      "navigationOrder": 10
    },
    "active": true
  },
  "record1": {
    "code": "nodicsDocsComponentdataImportExportProviderGuides",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "data.import-export-provider-guides",
      "title": "Import and Export Provider Guides",
      "route": "/docs/framework/data-import-export-provider-guides",
      "section": "data-import-export-and-migration",
      "sectionTitle": "Data Import, Export, and Migration",
      "group": "data-import-export-and-migration",
      "groupTitle": "Data Import, Export, and Migration",
      "parentId": "data-import-export-and-migration",
      "hierarchyPath": [
        "Data Import, Export, and Migration",
        "Import and Export Provider Guides"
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
      "summary": "Provider-level guide for JavaScript, JSON, CSV, and Excel import/export behavior, masking, parser rules, diagnostics, and extension boundaries.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.4",
      "maturityState": "operational",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "data.import-export-migration",
        "wcms.media-operations-runbook",
        "framework.local-verification-checklist"
      ],
      "sourceEvidence": [
        "../../../../../nodics.docs/data/manifest.json",
        "../../../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        "src/service/import/defaultImportService.js",
        "src/service/header/defaultHeaderProcessService.js",
        "../../nExport/export/src/service/DataExportService.js",
        "../../nExport/jsExport/package.json",
        "test/importUtilityReleaseOrder.test.js",
        "package.json",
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
        "import",
        "export",
        "provider",
        "javascript-data",
        "csv",
        "excel"
      ],
      "topicKeywords": [
        "Data Import, Export, and Migration",
        "Data Movement and Migration",
        "Import and Export Provider Guides"
      ],
      "headings": [
        {
          "text": "Source map",
          "anchor": "dataImportExportProviderGuides-1-source-map",
          "level": 2
        },
        {
          "text": "Provider model",
          "anchor": "dataImportExportProviderGuides-2-provider-model",
          "level": 2
        },
        {
          "text": "JavaScript release data",
          "anchor": "dataImportExportProviderGuides-3-javascript-release-data",
          "level": 2
        },
        {
          "text": "JSON, CSV, and Excel",
          "anchor": "dataImportExportProviderGuides-4-json-csv-and-excel",
          "level": 2
        },
        {
          "text": "Export contract",
          "anchor": "dataImportExportProviderGuides-5-export-contract",
          "level": 2
        },
        {
          "text": "Customization and extension guidance",
          "anchor": "dataImportExportProviderGuides-6-customization-and-extension-guidance",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "dataImportExportProviderGuides-7-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "dataImportExportProviderGuides-8-verification",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Nodics import and export are provider-driven so developers can author data in the format that fits the use case while business users still get one governed operation. JavaScript object exports are preferred for module release data because they are easy to extend record by record. JSON, CSV, and Excel remain useful for integration, migration, reporting, and business-facing exchange. The authority is not the file format; the authority is the target module, schema, operation, validation, and audit trail. For beginners, choose the destination owner and schema before the file format. Work through the small parser examples and their exact results, then validate one non-sensitive record through the governed import path. For export, check the caller's read authority, selected fields, row limit and actual integrated format before requesting a Media-owned download."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Source map",
          "anchor": "dataImportExportProviderGuides-1-source-map"
        },
        {
          "kind": "paragraph",
          "text": "An operator should retain the exact run, destination, schema, release and row outcomes when diagnosing an import. Repair the owning validation or reference failure before any permitted retry, and distinguish failed rows from uncertain acknowledgements. For export, verify the intended actor, safe field policy and download retention without copying private source files or bypassing Media access."
        },
        {
          "kind": "table",
          "headers": [
            "Capability",
            "Source location"
          ],
          "rows": [
            [
              "Import core",
              "`src/service/import`"
            ],
            [
              "Header processing",
              "`src/service/header`"
            ],
            [
              "Release discovery",
              "`src/service/release`"
            ],
            [
              "Import history and diagnostics",
              "`src/service/history`, `src/service/diagnostics`"
            ],
            [
              "Media import handling",
              "`src/service/media`"
            ],
            [
              "CSV import provider",
              "`../csvImport`"
            ],
            [
              "Excel import provider",
              "`../excelImport`"
            ],
            [
              "Export core",
              "`../../nExport/export`"
            ],
            [
              "Export providers",
              "`../../nExport/csvExport`, `../../nExport/excelExport`, `../../nExport/jsExport`, `../../nExport/jsonExport`"
            ],
            [
              "Provider tests",
              "`test`, `../../nExport`"
            ],
            [
              "JS/JSON provider implementations",
              "`../jsImport/src/service/init/defaultJsFileDataProcessService.js`, `../jsonImport/src/service/init/defaultJsonFileDataProcessService.js`"
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Provider model",
          "anchor": "dataImportExportProviderGuides-2-provider-model"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  Files[\"Declared import files\"] --> Header[\"Header: owner, schema, operation, query\"]\n  Header --> Parser[\"JS / JSON / CSV / XLSX parser\"]\n  Parser --> Target[\"Validated owning schema service\"]\n  Target --> History[\"Import history and diagnostics\"]\n  Request[\"Authorized export request\"] --> Query[\"Schema Utility + bounded safe query\"]\n  Query --> Policy[\"Export access policy on copied records\"]\n  Policy --> Render[\"CSV or JSON rendering\"]\n  Render --> Media[\"Media-owned storage and download\"]"
        },
        {
          "kind": "paragraph",
          "text": "Import parsing and generated export are different paths. A parser supplies models to the header's dataHandler; it does not grant schema write authority. Generated export resolves schema metadata and reads with the original caller context, then transforms copied records before rendering. File format alone provides neither validation nor permission. Headers and target services own persistence identity, duplicate handling and business rules."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "JavaScript release data",
          "anchor": "dataImportExportProviderGuides-3-javascript-release-data"
        },
        {
          "kind": "paragraph",
          "text": "The JS provider requires a plain keyed object, with a plain object per exported record. The following are two separate files in the same selected logical dataset, in lower-to-later order. Fields shown are illustrative and must exist in the selected target schema."
        },
        {
          "kind": "code",
          "language": "js",
          "text": "// Lower layer: exampleData.js\nmodule.exports = {\n  example: { code: 'example', active: true, tags: ['a', 'b'], options: { visible: true, order: 1 } },\n  untouched: { code: 'untouched', active: true }\n};"
        },
        {
          "kind": "code",
          "language": "js",
          "text": "// Later layer: exampleData.js\nmodule.exports = {\n  example: { tags: ['c'], options: { order: 2 } }\n};"
        },
        {
          "kind": "code",
          "language": "json",
          "text": "{\"example\":{\"code\":\"example\",\"active\":true,\"tags\":[\"c\"],\"options\":{\"visible\":true,\"order\":2}},\"untouched\":{\"code\":\"untouched\",\"active\":true}}"
        },
        {
          "kind": "paragraph",
          "text": "mergeModels identifies records by export key, not business code; mergeModel deep-merges objects but replaces arrays completely. Different keys with the same code do not merge; the header query still decides persistence identity. Changing code under the same key does not delete or rename the stored old identity. Delta selection can select only keys authored by the executing release after lower fields merge. Reject array-root JS exports, non-object records and __proto__/constructor/prototype record keys. These files are required as trusted deployment JavaScript, not sandboxed uploads: keep them declarative, without service calls, filesystem reads, timestamps or environment branches."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "JSON, CSV, and Excel",
          "anchor": "dataImportExportProviderGuides-4-json-csv-and-excel"
        },
        {
          "kind": "table",
          "headers": [
            "Provider",
            "Concrete input and result",
            "Configuration and limits"
          ],
          "rows": [
            [
              "JSON",
              "[{\"code\":\"example\",\"active\":false}] streams one model. A keyed JS-style object is not the required root array.",
              "stream-json streamArray; chunks use data.readBufferSize and the header dataHandler. This buffer threshold is not a file-size admission limit."
            ],
            [
              "CSV",
              "code,active followed by example,false supplies a row object; exact boolean/number coercion depends on parser options.",
              "csvtojson(data.csvTypeParserOptions || {}); data.importDataConvertEncoding defaults utf8. Do not assume schema typing from column names."
            ],
            [
              "Excel",
              "XLSX row 1 contains code and name; row 2 contains example and Example. The result is { code: 'example', name: 'Example' }.",
              "ExcelJS workbook.xlsx.readFile; data.excelTypeParserOptions.sheet is a 1-based numeric index, not a sheet name; missing index falls back to first worksheet."
            ]
          ]
        },
        {
          "kind": "code",
          "language": "js",
          "text": "module.exports = {\n  data: {\n    importDataConvertEncoding: 'utf8',\n    csvTypeParserOptions: { delimiter: ',', checkType: false },\n    excelTypeParserOptions: { sheet: 1, omitEmptyFields: true }\n  }\n};"
        },
        {
          "kind": "paragraph",
          "text": "With checkType:false, the CSV example's active cell is the string 'false'; normalization/target validation must make any desired conversion explicit. Quote CSV delimiters/newlines using CSV syntax; malformed quoting, parser errors and stream read errors reject rather than become successful empty imports. Test the effective csvtojson options rather than inventing per-header flags."
        },
        {
          "kind": "paragraph",
          "text": "Excel trims header text, skips columns with blank headers, and skips undefined/null/empty-string cells only when omitEmptyFields is true. Rows with no resulting properties are omitted. Cells with a text property supply that text; other ExcelJS values, including formula/result objects, are passed through. This importer does not evaluate formulas, select sheets by name or stream a bounded workbook. Require trusted workbook provenance and owner normalization for dates, formulas, duplicate headers and required columns; parser presence is not a formula-safety or upload-size guarantee."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Export contract",
          "anchor": "dataImportExportProviderGuides-5-export-contract"
        },
        {
          "kind": "paragraph",
          "text": "DataExportService.export accepts request.export with moduleName, schemaName, format and bounded query search/filters/sort. It resolves DefaultSchemaUtilityService.getSchema, collects through DefaultSchemaSafeQueryService.searchGenerated with the original request descriptors/authentication, and rejects a conflicting requested enterprise. Defaults are CSV/JSON, maximumRecords:1000 and pageSize:50; the descriptor may reduce page size. Returned summary distinguishes requestedRecords, exportedRecords, totalAvailableRecords and truncated. The JSON file is an envelope with contract, label and records, not the array-root JSON import format."
        },
        {
          "kind": "paragraph",
          "text": "applyExportAccessPolicies clones records and requires DefaultSchemaReadAccessPolicyService.applyExportPolicies before rendering. A missing policy service refuses generation with ERR_EXP_00001 and creates no Media artifact. The export status also checks the export capability and asks nRouter whether this receiver admits the dataExport route. Deployment metadata can supply that admission, and an explicit denial still wins. Partners do not need to repeat a Framework default or copy a receiver flag. The export path separately checks the caller, applies field policies and refuses malformed, failed, changing or incomplete page evidence before rendering a file."
        },
        {
          "kind": "table",
          "headers": [
            "Output",
            "Implemented safety",
            "Boundary"
          ],
          "rows": [
            [
              "Generated CSV",
              "escapeCsvValue prefixes an apostrophe only when the first character is =, +, - or @; quotes commas/quotes/newlines and doubles quotes.",
              "Leading tab/carriage-return and whitespace-before-formula are not covered by that formula-prefix check. Qualify spreadsheet clients; do not describe this as universal formula protection."
            ],
            [
              "Generated JSON",
              "Serializes already policy-transformed records and non-authoritative provenance.",
              "Provenance sets importAuthorization, publicationAuthorization and onlineWriteAuthorization false. An exported file is not install or publication authority."
            ],
            [
              "Standalone Excel renderer",
              "DefaultExcelExportRenderService.render(rows, options) accepts already-authorized rows; maximumRows defaults10000; safeValue stringifies objects and neutralizes leading =,+,-,@,tab,CR.",
              "Not dispatched by DataExportService.render. Adding xlsx to allowedFormats alone does not implement XLSX export; headers/presentation and remaining formula cases need qualification."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "DataExportService creates a SHA-256 render checksum and stores through DefaultMediaUploadService.upload. Download authorization, storage and retention belong to Media, not another export binary route or a local file shortcut. A successful render does not prove authorized download or retention. Retain only safe media identity, counts/truncation and correlation evidence; never provider paths, tokens or raw sensitive cells."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customization and extension guidance",
          "anchor": "dataImportExportProviderGuides-6-customization-and-extension-guidance"
        },
        {
          "kind": "paragraph",
          "text": "Layer parser options in the owning deployment and normalizers/validators in the target owner. Preserve keyed JS overlay and array replacement semantics; a mapper must not become a second schema or authorization registry. Customize DataExportService through normal service inheritance while retaining original caller authority, bounds, pre-render policy and Media storage. The existence of jsExport/csvExport/jsonExport/excelExport packages does not establish an interchangeable renderer registry: inspect the actual dispatch before advertising a format. Excel requires a governed integration, not an allow-list toggle."
        },
        {
          "kind": "paragraph",
          "text": "Recovery starts with the import run and exact header/query/failed chunk, not blindly replaying every row. Reconcile partial writes through the existing nImport and target-owner contracts. For exports, correct authorization/policy or provider availability before creating a new artifact; do not serve a partially generated buffer or reuse a different user's download. Qualify duplicate keys/rows, malformed formats, schema rejection, policy denial, masked fields, limits/truncation and formula edge cases independently."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "dataImportExportProviderGuides-7-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Treating CSV or Excel column names as schema authority.",
            "Exporting sensitive fields without a mask or permission check.",
            "Putting rollback logic in provider files instead of import history and owning services.",
            "Losing idempotency because a header query does not include stable keys.",
            "Mixing media physical file handling into normal record persistence."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "dataImportExportProviderGuides-8-verification"
        },
        {
          "kind": "paragraph",
          "text": "Qualification should compare the two JS layers with the exact merged result above, stream array-root JSON, parse CSV with explicit typing/encoding, and read XLSX with blank/header/formula cells. For export, verify original-actor denial, policy-present versus policy-absent behavior, scalar CSV columns, JSON envelope, truncation and authorized Media delivery. Standalone renderer checks are not generated XLSX-export acceptance. Import/export, browser and download acceptance require separate owner evidence."
        }
      ],
      "searchText": "Nodics import and export are provider-driven so developers can author data in the format that fits the use case while business users still get one governed operation. JavaScript object exports are preferred for module release data because they are easy to extend record by record. JSON, CSV, and Excel remain useful for integration, migration, reporting, and business-facing exchange. The authority is not the file format; the authority is the target module, schema, operation, validation, and audit trail. For beginners, choose the destination owner and schema before the file format. Work through the small parser examples and their exact results, then validate one non-sensitive record through the governed import path. For export, check the caller's read authority, selected fields, row limit and actual integrated format before requesting a Media-owned download.\n\n## Source map\n\nAn operator should retain the exact run, destination, schema, release and row outcomes when diagnosing an import. Repair the owning validation or reference failure before any permitted retry, and distinguish failed rows from uncertain acknowledgements. For export, verify the intended actor, safe field policy and download retention without copying private source files or bypassing Media access.\n\n| Capability | Source location |\n| --- | --- |\n| Import core | `src/service/import` |\n| Header processing | `src/service/header` |\n| Release discovery | `src/service/release` |\n| Import history and diagnostics | `src/service/history`, `src/service/diagnostics` |\n| Media import handling | `src/service/media` |\n| CSV import provider | `../csvImport` |\n| Excel import provider | `../excelImport` |\n| Export core | `../../nExport/export` |\n| Export providers | `../../nExport/csvExport`, `../../nExport/excelExport`, `../../nExport/jsExport`, `../../nExport/jsonExport` |\n| Provider tests | `test`, `../../nExport` |\n| JS/JSON provider implementations | `../jsImport/src/service/init/defaultJsFileDataProcessService.js`, `../jsonImport/src/service/init/defaultJsonFileDataProcessService.js` |\n\n## Provider model\n\n```mermaid\nflowchart TD\n  Files[\"Declared import files\"] --> Header[\"Header: owner, schema, operation, query\"]\n  Header --> Parser[\"JS / JSON / CSV / XLSX parser\"]\n  Parser --> Target[\"Validated owning schema service\"]\n  Target --> History[\"Import history and diagnostics\"]\n  Request[\"Authorized export request\"] --> Query[\"Schema Utility + bounded safe query\"]\n  Query --> Policy[\"Export access policy on copied records\"]\n  Policy --> Render[\"CSV or JSON rendering\"]\n  Render --> Media[\"Media-owned storage and download\"]\n```\n\nImport parsing and generated export are different paths. A parser supplies models to the header's dataHandler; it does not grant schema write authority. Generated export resolves schema metadata and reads with the original caller context, then transforms copied records before rendering. File format alone provides neither validation nor permission. Headers and target services own persistence identity, duplicate handling and business rules.\n\n## JavaScript release data\n\nThe JS provider requires a plain keyed object, with a plain object per exported record. The following are two separate files in the same selected logical dataset, in lower-to-later order. Fields shown are illustrative and must exist in the selected target schema.\n\n```js\n// Lower layer: exampleData.js\nmodule.exports = {\n  example: { code: 'example', active: true, tags: ['a', 'b'], options: { visible: true, order: 1 } },\n  untouched: { code: 'untouched', active: true }\n};\n```\n\n```js\n// Later layer: exampleData.js\nmodule.exports = {\n  example: { tags: ['c'], options: { order: 2 } }\n};\n```\n\n```json\n{\"example\":{\"code\":\"example\",\"active\":true,\"tags\":[\"c\"],\"options\":{\"visible\":true,\"order\":2}},\"untouched\":{\"code\":\"untouched\",\"active\":true}}\n```\n\nmergeModels identifies records by export key, not business code; mergeModel deep-merges objects but replaces arrays completely. Different keys with the same code do not merge; the header query still decides persistence identity. Changing code under the same key does not delete or rename the stored old identity. Delta selection can select only keys authored by the executing release after lower fields merge. Reject array-root JS exports, non-object records and __proto__/constructor/prototype record keys. These files are required as trusted deployment JavaScript, not sandboxed uploads: keep them declarative, without service calls, filesystem reads, timestamps or environment branches.\n\n## JSON, CSV, and Excel\n\n| Provider | Concrete input and result | Configuration and limits |\n| --- | --- | --- |\n| JSON | [{\"code\":\"example\",\"active\":false}] streams one model. A keyed JS-style object is not the required root array. | stream-json streamArray; chunks use data.readBufferSize and the header dataHandler. This buffer threshold is not a file-size admission limit. |\n| CSV | code,active followed by example,false supplies a row object; exact boolean/number coercion depends on parser options. | csvtojson(data.csvTypeParserOptions || {}); data.importDataConvertEncoding defaults utf8. Do not assume schema typing from column names. |\n| Excel | XLSX row 1 contains code and name; row 2 contains example and Example. The result is { code: 'example', name: 'Example' }. | ExcelJS workbook.xlsx.readFile; data.excelTypeParserOptions.sheet is a 1-based numeric index, not a sheet name; missing index falls back to first worksheet. |\n\n```js\nmodule.exports = {\n  data: {\n    importDataConvertEncoding: 'utf8',\n    csvTypeParserOptions: { delimiter: ',', checkType: false },\n    excelTypeParserOptions: { sheet: 1, omitEmptyFields: true }\n  }\n};\n```\n\nWith checkType:false, the CSV example's active cell is the string 'false'; normalization/target validation must make any desired conversion explicit. Quote CSV delimiters/newlines using CSV syntax; malformed quoting, parser errors and stream read errors reject rather than become successful empty imports. Test the effective csvtojson options rather than inventing per-header flags.\n\nExcel trims header text, skips columns with blank headers, and skips undefined/null/empty-string cells only when omitEmptyFields is true. Rows with no resulting properties are omitted. Cells with a text property supply that text; other ExcelJS values, including formula/result objects, are passed through. This importer does not evaluate formulas, select sheets by name or stream a bounded workbook. Require trusted workbook provenance and owner normalization for dates, formulas, duplicate headers and required columns; parser presence is not a formula-safety or upload-size guarantee.\n\n## Export contract\n\nDataExportService.export accepts request.export with moduleName, schemaName, format and bounded query search/filters/sort. It resolves DefaultSchemaUtilityService.getSchema, collects through DefaultSchemaSafeQueryService.searchGenerated with the original request descriptors/authentication, and rejects a conflicting requested enterprise. Defaults are CSV/JSON, maximumRecords:1000 and pageSize:50; the descriptor may reduce page size. Returned summary distinguishes requestedRecords, exportedRecords, totalAvailableRecords and truncated. The JSON file is an envelope with contract, label and records, not the array-root JSON import format.\n\napplyExportAccessPolicies clones records and requires DefaultSchemaReadAccessPolicyService.applyExportPolicies before rendering. A missing policy service refuses generation with ERR_EXP_00001 and creates no Media artifact. The export status also checks the export capability and asks nRouter whether this receiver admits the dataExport route. Deployment metadata can supply that admission, and an explicit denial still wins. Partners do not need to repeat a Framework default or copy a receiver flag. The export path separately checks the caller, applies field policies and refuses malformed, failed, changing or incomplete page evidence before rendering a file.\n\n| Output | Implemented safety | Boundary |\n| --- | --- | --- |\n| Generated CSV | escapeCsvValue prefixes an apostrophe only when the first character is =, +, - or @; quotes commas/quotes/newlines and doubles quotes. | Leading tab/carriage-return and whitespace-before-formula are not covered by that formula-prefix check. Qualify spreadsheet clients; do not describe this as universal formula protection. |\n| Generated JSON | Serializes already policy-transformed records and non-authoritative provenance. | Provenance sets importAuthorization, publicationAuthorization and onlineWriteAuthorization false. An exported file is not install or publication authority. |\n| Standalone Excel renderer | DefaultExcelExportRenderService.render(rows, options) accepts already-authorized rows; maximumRows defaults10000; safeValue stringifies objects and neutralizes leading =,+,-,@,tab,CR. | Not dispatched by DataExportService.render. Adding xlsx to allowedFormats alone does not implement XLSX export; headers/presentation and remaining formula cases need qualification. |\n\nDataExportService creates a SHA-256 render checksum and stores through DefaultMediaUploadService.upload. Download authorization, storage and retention belong to Media, not another export binary route or a local file shortcut. A successful render does not prove authorized download or retention. Retain only safe media identity, counts/truncation and correlation evidence; never provider paths, tokens or raw sensitive cells.\n\n## Customization and extension guidance\n\nLayer parser options in the owning deployment and normalizers/validators in the target owner. Preserve keyed JS overlay and array replacement semantics; a mapper must not become a second schema or authorization registry. Customize DataExportService through normal service inheritance while retaining original caller authority, bounds, pre-render policy and Media storage. The existence of jsExport/csvExport/jsonExport/excelExport packages does not establish an interchangeable renderer registry: inspect the actual dispatch before advertising a format. Excel requires a governed integration, not an allow-list toggle.\n\nRecovery starts with the import run and exact header/query/failed chunk, not blindly replaying every row. Reconcile partial writes through the existing nImport and target-owner contracts. For exports, correct authorization/policy or provider availability before creating a new artifact; do not serve a partially generated buffer or reuse a different user's download. Qualify duplicate keys/rows, malformed formats, schema rejection, policy denial, masked fields, limits/truncation and formula edge cases independently.\n\n## Common mistakes\n\n- Treating CSV or Excel column names as schema authority.\n- Exporting sensitive fields without a mask or permission check.\n- Putting rollback logic in provider files instead of import history and owning services.\n- Losing idempotency because a header query does not include stable keys.\n- Mixing media physical file handling into normal record persistence.\n\n## Verification\n\nQualification should compare the two JS layers with the exact merged result above, stream array-root JSON, parse CSV with explicit typing/encoding, and read XLSX with blank/header/formula cells. For export, verify original-actor denial, policy-present versus policy-absent behavior, scalar CSV columns, JSON envelope, truncation and authorized Media delivery. Standalone renderer checks are not generated XLSX-export acceptance. Import/export, browser and download acceptance require separate owner evidence.\n",
      "previous": {
        "title": "Media Operations Runbook",
        "route": "/docs/framework/wcms-media-operations-runbook"
      },
      "next": {
        "title": "Commerce Data Authoring and Fulfillment",
        "route": "/docs/framework/commerce-data-authoring-fulfillment"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.foundation",
        "technicalModule": "import",
        "owner": "import",
        "sourcePath": "data/docs-v001/records/documentation/importDocumentationRelease004ComponentData.js",
        "path": "data/docs-v001/records/documentation/importDocumentationRelease004ComponentData.js",
        "wordCount": 1465,
        "checksum": "ba97097770ba79e98002302712d85163ded8e2a1be60e79c9e30167298fe29c9"
      },
      "slug": "data-import-export-provider-guides",
      "locale": "en",
      "navigationGroup": "Data Movement and Migration",
      "navigationGroupCode": "data-movement-and-migration",
      "navigationGroupOrder": 10,
      "navigationOrder": 20,
      "references": [
        {
          "documentId": "data.import-export-migration",
          "owner": "import"
        },
        {
          "documentId": "wcms.media-operations-runbook",
          "owner": "media"
        },
        {
          "documentId": "framework.local-verification-checklist",
          "owner": "nTooling"
        }
      ]
    },
    "active": true
  }
};
