/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotKnowledge/src/router/routers
 * @description Router definition registry for this boundary.
 * @layer router
 * @owner copilotKnowledge
 * @override Later active modules may extend or replace this registry through Nodics layering.
 */
module.exports = {
  copilotKnowledge: {
    workflowActions: {
      refreshKnowledge: {
        secured: true,
        authTokenTypes: ["service"],
        runtimeCallerModule: "workflow",
        accessGroups: ["userGroup"],
        permissionConfig: "authSecurity.internalToken.routePermission",
        apiExposure: "moduleInternal",
        requestPrivacy: { sensitive: true },
        cache: { enabled: false },
        key: "/workflow/actions/refreshKnowledge",
        method: "POST",
        controller: "DefaultCopilotKnowledgeWorkflowController",
        operation: "refresh",
      },
    },
    retirementAuthority: {
      validate: {
        secured: true,
        authTokenTypes: ["service"],
        accessGroups: ["serviceAccountUserGroup"],
        permission: "copilot.knowledge.migration.authority",
        apiExposure: "moduleInternal",
        requestPrivacy: { sensitive: true },
        cache: { enabled: false },
        key: "/internal/discovery/retirement-authority",
        method: "POST",
        controller: "DefaultCopilotRetirementAuthorityController",
        operation: "validate",
      },
    },
    legacyMigration: {
      review: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["userGroup"],
        permission: "copilot.knowledge.source.manage",
        apiExposure: "moduleInternal",
        requestPrivacy: { sensitive: true },
        cache: { enabled: false },
        key: "/knowledge/bases/migration",
        method: "GET",
        controller: "DefaultCopilotKnowledgeLegacyMigrationController",
        operation: "review",
      },
      adopt: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["userGroup"],
        permission: "copilot.knowledge.source.manage",
        apiExposure: "moduleInternal",
        requestPrivacy: { sensitive: true },
        cache: { enabled: false },
        key: "/knowledge/bases/migration",
        method: "POST",
        controller: "DefaultCopilotKnowledgeLegacyMigrationController",
        operation: "adopt",
      },
    },
  },
};

module.exports.copilotKnowledge.delegations = {
    reviewDelegation: {
        active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['adminGroup', 'platformAdministratorUserGroup'],
        permission: 'copilot.knowledge.source.manage', apiExposure: 'runtimeConfiguration', cache: { enabled: false }, requestPrivacy: { sensitive: true },
        key: '/administration/delegations', method: 'POST', controller: 'DefaultCopilotKnowledgeDelegationController', operation: 'review',
    },
};
