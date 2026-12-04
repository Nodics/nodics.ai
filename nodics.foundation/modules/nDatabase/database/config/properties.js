/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nDatabase/database/config/properties
 * @description Defines default nDatabase configuration used during module startup and layering.
 * @layer config
 * @owner database
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 */
module.exports = {
  commandReceipts: {
    enabled: false,
    owners: {},
    launchInputs: {
      enabled: {
        name: "NODICS_COMMAND_RECEIPTS_ENABLED",
        aliases: ["NODICS_LOCAL_COMMAND_RECEIPTS_ENABLED"],
        type: "boolean",
      },
    },
  },
  tooling: {
    commands: {
      'schema:version-migrate': {
        projectHome: true,
        handler: '@nTooling/node-script',
        script: 'src/service/schema/defaultInstalledVersionMigrationCommand.mjs',
      },
    },
  },
  installedVersionMigration: {
    limits: { maxRecords: 10000, pageSize: 100, maxBytes: 8388608 },
  },
  defaultPageSize: 10,
  defaultPageNumber: 1,
  queryMaxTimeMS: 1000,
  referenceIntegrity: {
    enabled: true,
    failClosed: true,
    maximumTargetRecords: 100,
    maximumRelationships: 100,
  },
  schemaApi: {
    // Profile checks these permission names against grants held by the caller.
    discoveryPermission: "system.schema.view",
    readPermission: "system.schema.view",
    writePermission: "system.schema.manage",
    form: {
      recordsLabel: "Records",
      schemaLabel: "Schema",
      createLabel: "Create record",
      createRelatedLabel: "Add",
      trueLabel: "Yes",
      falseLabel: "No",
      detailsLabel: "Details",
      relationshipsLabel: "Related records",
      additionalLabel: "Additional details",
      reviewLabel: "Review",
      nextLabel: "Continue",
      backLabel: "Back",
      editLabel: "Edit",
      discardTitle: "Discard unsaved changes?",
      discardMessage: "Your unsaved changes will be lost.",
      discardLabel: "Discard changes",
      keepEditingLabel: "Keep editing",
      emptyValueLabel: "Not provided",
      pendingLabel: "New",
      savedRelatedMessage:
        "Some related records have already been saved. Retry to finish, or keep their references before leaving. Discarding this form does not delete those records.",
    },
    moduleAliases: {},
    discoverModelsByDefault: true,
    defaultModelOperations: ["search", "read", "create", "update", "delete"],
    defaultRelationshipActions: [
      "SELECT_EXISTING",
      "CREATE_RELATED",
      "EDIT_RELATED",
      "UNLINK",
    ],
    defaultMutationMode: "GENERATED_CRUD",
    defaultPageSize: 25,
    allowedPageSizes: [10, 25, 50],
    maximumPageSize: 50,
    maximumSearchLength: 100,
    maximumFilterConditions: 20,
    maximumFilterDepth: 3,
    maximumBulkItems: 100,
  },
  schemaPolicies: {},

  accessPoints: {
    readAccessPoint: 1,
    writeAccessPoint: 2,
    removeAccessPoint: 3,
    fullAccessPoint: 10,
  },
  database: {
    transactions: {
      enabled: true,
      failClosed: true,
      maximumCommitTimeMs: 10000,
    },
    default: {
      options: {
        databaseType: "mongodb",
        cleanOrphan: true,
      },
    },
  },
};
