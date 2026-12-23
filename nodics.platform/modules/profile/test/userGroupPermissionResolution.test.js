/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/userGroupPermissionResolution.test
 * @description Checks group permission resolution and inherited grants through the Profile identity
 *   catalogue.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */

const assert = require("assert");
const path = require("path");
const _ = require("lodash");
const repositoryRoot = path.resolve(__dirname, "../../../..");
const authProperties = require(path.join(repositoryRoot, "nodics.foundation/modules/nAuth/config/properties"));
const identityFixture = require("./helpers/identityCatalogueFixture");
const referenceGroups = Object.fromEntries(identityFixture.records("UserGroup").map(group => [group.code, group]));

// @nodics-capability-behavior @nodics-area profile
global.CONFIG = {
  get: function (key) {
    if (key === "bootstrapIdentity") {
      return {
        source: "test",
        adminPassword: "test-admin-password-12345",
        servicePassword: "test-service-password-12345",
        serviceApiKey: "test-service-api-key-value-12345678901234567890",
      };
    }
    if (key === "authSecurity") {
      return _.merge({}, authProperties.authSecurity, {
        bootstrapIdentity: require("../config/properties").authSecurity.bootstrapIdentity,
        compatibility: {
          allowLocalBootstrapIdentity: true,
        },
      });
    }
    return undefined;
  },
};

const commonUtils = require(path.join(repositoryRoot, "nodics.foundation/modules/nCommon/src/utils/utils"));
global.UTILS = Object.assign({}, commonUtils, {
  isObject: function (value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  },
});

// Historical group grants exercise permission resolution, not current bootstrap admission.
const userGroupsData = require("./fixtures/compatibility/bootstrapGroupsLegacy.js");
const employeeData = {
  ...require("../data/init-v001/records/user/defaultEmployeeData"),
  ...require("./fixtures/unreleasedPredecessor/init-v001/records/user/defaultServiceEmployeeData"),
};
let groupTree = [
  {
    code: "runtimeConfigAdminUserGroup",
    permissions: [
      "runtime.config.cleanup.execute",
      "backoffice.contract.approve",
      "backoffice.contract.reject",
      "backoffice.contract.rollback",
    ],
    parentGroups: [
      {
        code: "runtimeConfigOperatorUserGroup",
        permissions: [
          "runtime.config.request.activate",
          "runtime.config.update",
          "runtime.config.rollback",
          "runtime.config.cleanup.preview",
        ],
        parentGroups: [
          {
            code: "runtimeConfigRequesterUserGroup",
            permissions: [
              "runtime.config.preview",
              "runtime.config.validate",
              "runtime.config.request.create",
            ],
            parentGroups: [
              {
                code: "runtimeConfigViewerUserGroup",
                permissions: [
                  "runtime.config.history.view",
                  "runtime.config.summary.view",
                  "runtime.config.request.view",
                  "system.contract.openapi.view",
                  "backoffice.registry.view",
                  "backoffice.bootstrap.view",
                  "backoffice.contract.view",
                ],
              },
            ],
          },
        ],
      },
      {
        code: "runtimeConfigApproverUserGroup",
        permissions: [
          "runtime.config.request.approve",
          "runtime.config.request.reject",
        ],
      },
    ],
  },
];

let permissions = global.UTILS.getUserGroupPermissions(groupTree);
assert(permissions.includes("runtime.config.cleanup.execute"));
assert(permissions.includes("runtime.config.cleanup.preview"));
assert(permissions.includes("runtime.config.preview"));
assert(permissions.includes("runtime.config.validate"));
assert(permissions.includes("runtime.config.update"));
assert(permissions.includes("runtime.config.request.view"));
assert(permissions.includes("system.contract.openapi.view"));
assert(permissions.includes("backoffice.registry.view"));
assert(permissions.includes("backoffice.bootstrap.view"));
assert(permissions.includes("backoffice.contract.view"));
assert(permissions.includes("backoffice.contract.approve"));
assert(permissions.includes("runtime.config.request.approve"));
assert.strictEqual(
  permissions.filter(
    (permission) => permission === "runtime.config.request.view",
  ).length,
  1,
);

let runtimeAdminGroup = Object.values(userGroupsData).find(
  (group) => group.code === "runtimeConfigAdminUserGroup",
);
let runtimeViewerGroup = Object.values(userGroupsData).find(
  (group) => group.code === "runtimeConfigViewerUserGroup",
);
let platformAdminGroup = Object.values(userGroupsData).find(
  (group) => group.code === "adminGroup",
);
let commerceOperatorGroup = Object.values(userGroupsData).find(
  (group) => group.code === "commerceOperatorUserGroup",
);
let axisViewerGroup = Object.values(userGroupsData).find(
  (group) => group.code === "axisViewerUserGroup",
);
let documentationAuthorGroup = Object.values(userGroupsData).find(
  (group) => group.code === "documentationAuthorUserGroup",
);
let customerGroup = Object.values(userGroupsData).find(
  (group) => group.code === "customerUserGroup",
);
let serviceAccountGroup = Object.values(userGroupsData).find(
  (group) => group.code === "serviceAccountUserGroup",
);
assert(
  runtimeAdminGroup,
  "Default runtime config admin group should be seeded",
);
assert(
  customerGroup,
  "Default customer group should be seeded",
);
assert(
  serviceAccountGroup,
  "Default service account group should be seeded",
);
[
  "commerce.cart.own",
  "commerce.checkout.place",
  "commerce.order.own.read",
  "commerce.shoppingList.own",
  "commerce.promotion.own",
  "commerce.digital.own.read",
  "commerce.digital.own.reveal",
  "commerce.lifecycle.own.create",
].forEach((permission) =>
  assert(
    customerGroup.permissions.includes(permission),
    "Default customers must include Agora Commerce ownership permission: " +
      permission,
  ),
);
[
  "loyalty.wallet.read",
  "loyalty.rewards.reserve",
  "loyalty.rewards.capture",
  "loyalty.rewards.release",
  "loyalty.rewards.reverse",
].forEach((permission) =>
  assert(
    serviceAccountGroup.permissions.includes(permission),
    "Default service accounts must include Loyalty internal payment permission: " +
      permission,
  ),
);
assert(
  platformAdminGroup.permissions.includes("system.schema.view"),
  "Default platform administrators should be allowed to discover the governed Schema Workbench",
);
assert(
  platformAdminGroup.permissions.includes("backoffice.registry.admin.view"),
  "Default platform administrators should be allowed to inspect sanitized module health",
);
assert(
  platformAdminGroup.permissions.includes("backoffice.registry.refresh"),
  "Default platform administrators should be allowed to request a bounded module-health refresh",
);
[
  "axis.view",
  "axis.dashboard.view",
  "axis.application.read",
  "axis.documentation.read",
  "documentation.draft.create",
  "documentation.draft.update",
  "documentation.navigation.update",
  "documentation.dashboard.update",
  "documentation.accessPolicy.update",
  "documentation.search.preview",
  "documentation.sourceEvidence.review",
  "documentation.submitReview",
  "documentation.review",
  "documentation.approve",
  "documentation.publish",
  "publish.lifecycle.create",
  "publish.lifecycle.view",
  "publish.lifecycle.validate",
  "publish.lifecycle.requestApproval",
  "publish.lifecycle.approve",
  "publish.lifecycle.reject",
  "publish.lifecycle.activate",
].forEach((permission) =>
  assert(
    platformAdminGroup.permissions.includes(permission),
    "Default platform administrators should include documentation and Axis permission: " +
      permission,
  ),
);
[
  "waste.asset.create",
  "waste.asset.own.read",
  "waste.asset.marketplace.project",
  "waste.asset.gift.transfer",
  "waste.asset.coupon.redeem",
  "waste.asset.sale.transfer",
  "waste.asset.donation.transfer",
].forEach((permission) =>
  assert(
    platformAdminGroup.permissions.includes(permission),
    "Default platform administrators should include Waste asset permission: " +
      permission,
  ),
);
[
  "waste.asset.own.read",
  "waste.asset.marketplace.project",
  "waste.asset.gift.transfer",
  "waste.asset.coupon.redeem",
  "waste.asset.donation.transfer",
].forEach((permission) =>
  assert(
    customerGroup.permissions.includes(permission),
    "Default customers should include Waste asset ownership permission: " +
      permission,
  ),
);
["commerce.promotion.manage", "commerce.promotion.approve", "commerce.inventory.operate"].forEach((permission) => {
  assert(
    platformAdminGroup.permissions.includes(permission),
    "Default platform administrators should be allowed to manage governed Commerce operations: " + permission,
  );
  assert(
    commerceOperatorGroup.permissions.includes(permission),
    "Default commerce operators should be allowed to manage governed Commerce operations: " + permission,
  );
});
[
].forEach((permission) =>
  assert(
    platformAdminGroup.permissions.includes(permission),
    "Default platform administrators should be allowed to validate Order lifecycle Axis workspaces: " + permission,
  ),
);
assert(runtimeViewerGroup.permissions.includes("system.contract.openapi.view"));
assert(
  runtimeAdminGroup.permissions.includes("runtime.config.cleanup.execute"),
);
assert(
  runtimeAdminGroup.permissions.includes(
    "backoffice.registry.diagnostics.view",
  ),
);
assert(runtimeViewerGroup.permissions.includes("backoffice.contract.view"));
[
  "backoffice.contract.approve",
  "backoffice.contract.reject",
  "backoffice.contract.rollback",
].forEach((permission) =>
  assert(
    runtimeAdminGroup.permissions.includes(permission),
    "Runtime admin must include " + permission,
  ),
);
for (const permission of ["ai.knowledge.read", "ai.knowledge.manage"]) {
  assert(runtimeAdminGroup.permissions.includes(permission), "Historical bootstrap retains its original AI grant");
}
for (const group of Object.values(referenceGroups)) {
  for (const retired of ["ai.knowledge.read", "ai.knowledge.manage", "publish.lifecycle.reject",
    "axis.view", "axis.application.read", "cms.publication.emergencyOverride"]) {
    assert(!(group.permissions || []).includes(retired), "Active groups must omit unused grants: " + retired);
  }
}
[
  "profile.backoffice.view",
  "cms.backoffice.view",
  "cronjob.backoffice.view",
  "process.backoffice.view",
  "process.definition.read",
  "process.definition.create",
  "process.definition.update",
  "process.definition.validate",
  "process.definition.publish",
  "process.definition.delete",
  "process.instance.start",
  "process.instance.cancel",
  "process.task.claim",
  "process.task.assign",
  "process.task.complete",
  "process.task.cancel",
  "process.trigger.manage",
      "process.trigger.execute",
].forEach((permission) =>
  assert(
    runtimeAdminGroup.permissions.includes(permission),
    "Runtime admin must include " + permission,
  ),
);
let contentGroup = Object.values(userGroupsData).find(
  (group) => group.code === "contentUserGroup",
);
assert(contentGroup.permissions.includes("cms.backoffice.view"));
assert(axisViewerGroup, "Default Axis Viewer group should be seeded");
assert(
  axisViewerGroup.parentGroups.includes("employeeUserGroup"),
  "Axis Viewer should inherit only employee baseline access",
);
[
  "axis.view",
  "axis.dashboard.view",
  "axis.application.read",
  "axis.documentation.read",
  "backoffice.registry.view",
  "cms.backoffice.view",
  "commerce.order.read",
  "process.definition.read",
  "dynamo.class.view",
].forEach((permission) =>
  assert(
    axisViewerGroup.permissions.includes(permission),
    "Axis Viewer should include read-only Axis permission: " + permission,
  ),
);
[
  "cms.authoring.write",
  "cms.authoring.delete",
  "commerce.inventory.operate",
  "commerce.promotion.manage",
  "documentation.draft.create",
  "documentation.navigation.update",
  "documentation.accessPolicy.update",
  "publish.lifecycle.requestApproval",
  "documentation.review",
  "documentation.approve",
  "documentation.publish",
  "publish.lifecycle.approve",
  "publish.lifecycle.activate",
  "runtime.config.request.activate",
  "system.log.level.update",
].forEach((permission) =>
  assert(
    !axisViewerGroup.permissions.includes(permission),
    "Axis Viewer must not include mutating permission: " + permission,
  ),
);
assert(
  documentationAuthorGroup,
  "Default Documentation Author group should be seeded",
);
assert(
  documentationAuthorGroup.parentGroups.includes("axisViewerUserGroup"),
  "Documentation Author should inherit read-only Axis visibility",
);
[
  "documentation.draft.create",
  "documentation.draft.update",
  "documentation.navigation.update",
  "documentation.dashboard.update",
  "documentation.accessPolicy.update",
  "documentation.search.preview",
  "documentation.sourceEvidence.review",
  "documentation.submitReview",
  "publish.lifecycle.create",
  "publish.lifecycle.validate",
  "publish.lifecycle.requestApproval",
].forEach((permission) =>
  assert(
    documentationAuthorGroup.permissions.includes(permission),
    "Documentation Author should include authoring permission: " +
      permission,
  ),
);
[
  "publish.lifecycle.approve",
  "publish.lifecycle.reject",
  "publish.lifecycle.activate",
  "publish.lifecycle.rollback",
  "documentation.review",
  "documentation.approve",
  "documentation.publish",
  "editorial.publish.execute",
  "backoffice.contract.approve",
].forEach((permission) =>
  assert(
    !documentationAuthorGroup.permissions.includes(permission),
    "Documentation Author must not include approval or publication permission: " +
      permission,
  ),
);
[
  "system.log.level.update",
  "system.schema.index.rebuild",
  "system.schema.validator.rebuild",
  "system.test.unit.run",
  "system.test.nodics.run",
  "import.init.run",
  "import.core.run",
  "import.sample.run",
  "import.local.run",
  "import.contentPack.view",
  "import.contentPack.run",
  "discovery.config.read",
  "commerce.product.publish",
  "commerce.search.publish",
  "export.run",
  "dynamo.class.view",
  "dynamo.class.snapshot.view",
  "dynamo.class.update",
  "dynamo.class.execute",
].forEach((permission) => {
  assert(
    runtimeAdminGroup.permissions.includes(permission),
    "Runtime admin group must include " + permission,
  );
});
assert(
  !runtimeAdminGroup.permissions.includes("*"),
  "Runtime admin data should avoid broad wildcard permissions",
);
const runtimeAdminMigrationPermissions =
  referenceGroups.runtimeConfigAdminUserGroup.permissions;
const runtimeConfigRequesterMigrationPermissions =
  referenceGroups.runtimeConfigRequesterUserGroup.permissions;
const runtimeConfigOperatorMigrationPermissions =
  referenceGroups.runtimeConfigOperatorUserGroup.permissions;
assert(
  runtimeConfigRequesterMigrationPermissions.includes("runtime.config.validate"),
  "Runtime configuration requester migration target must include runtime.config.validate",
);
assert(
  runtimeConfigOperatorMigrationPermissions.includes("runtime.config.update"),
  "Runtime configuration operator migration target must include runtime.config.update",
);
[
  "backoffice.application.initialization.view",
  "axis.dashboard.view",
  "axis.documentation.read",
  "system.schema.view",
  "system.schema.manage",
  "profile.enterprise.create",
  "profile.enterpriseAccess.search",
  "profile.enterpriseAccess.assign",
  "rules.backoffice.view",
  "rules.definition.read",
  "rules.definition.create",
  "rules.definition.update",
  "rules.definition.validate",
  "rules.definition.simulate",
  "rules.definition.submit",
  "rules.definition.approve",
  "rules.definition.publish",
  "rules.definition.audit",
  "rules.band.read",
  "rules.band.create",
  "rules.band.update",
  "rules.band.publish",
].forEach((permission) => {
  assert(
    runtimeAdminMigrationPermissions.includes(permission),
    "Runtime admin migration target must include " + permission,
  );
});
const permissionCatalog = identityFixture.records("Permission").map(permission => permission.code);
Object.values(referenceGroups).forEach((group) =>
  (group.permissions || []).forEach((permission) => {
    assert(
      permissionCatalog.includes(permission),
      "Seeded user-group permission must exist in the permission catalog: " +
        permission,
    );
  }),
);

let adminEmployee = employeeData.record0;
let apiAdminEmployee = employeeData.record1;
let documentationAuthorEmployee = Object.values(employeeData).find(
  (employee) => employee.code === "documentationAuthor",
);
let axisViewerEmployee = Object.values(employeeData).find(
  (employee) => employee.code === "axisViewer",
);
assert(adminEmployee.userGroups.includes("runtimeConfigAdminUserGroup"));
assert(adminEmployee.userGroups.includes("adminGroup"));
assert(apiAdminEmployee.userGroups.includes("serviceAccountUserGroup"));
assert(!apiAdminEmployee.userGroups.includes("runtimeConfigAdminUserGroup"));
assert.strictEqual(apiAdminEmployee.principalType, "service");
assert.strictEqual(apiAdminEmployee.apiKeyStatus, "active");
assert.strictEqual(
  apiAdminEmployee.identityMigrationVersion,
  require("../src/service/identity/defaultIdentityGovernanceMigrationService").getPolicy().version,
);
assert.equal(documentationAuthorEmployee, undefined);
assert.equal(axisViewerEmployee, undefined);
assert.deepEqual(Object.values(employeeData).map(employee => employee.loginId).sort(), ["admin", "apiAdmin"]);

let baseUserGroup = Object.values(userGroupsData).find(
  (group) => group.code === "userGroup",
);
let adminGroup = Object.values(userGroupsData).find(
  (group) => group.code === "adminGroup",
);
assert(
  !baseUserGroup.parentGroups,
  "Base userGroup must not inherit administrative groups",
);
assert(
  adminGroup.parentGroups.includes("userGroup"),
  "Administrative groups should inherit the base user capability",
);

let inactiveGroup = {
  code: "inactive",
  active: false,
  permissions: ["forbidden.permission"],
};
assert.deepStrictEqual(
  global.UTILS.getUserGroupPermissions([inactiveGroup]),
  [],
);

// Resolve the actual imported role graph through the same recursive permission utility.
const operationalGroups = new Map(Object.values(userGroupsData).map(group => [group.code, group]));
/** Expands imported group references for the production permission utility and rejects broken inheritance. */
function operationalGroupTree(code, ancestry = []) {
  assert(!ancestry.includes(code), 'Operational group graph must be acyclic');
  const group = operationalGroups.get(code);
  assert(group, 'Missing imported operational group: ' + code);
  return Object.assign({}, group, { parentGroups: (group.parentGroups || []).map(parent => operationalGroupTree(parent, ancestry.concat(code))) });
}
const operationalRoleCodes = ['wasteEnterpriseAdministratorUserGroup', 'wasteCentreOperatorUserGroup', 'wasteVerifierUserGroup', 'wasteApproverUserGroup', 'wasteCouponManagerUserGroup', 'wasteMarketplaceModeratorUserGroup', 'wasteAuditorUserGroup'];
for (const code of operationalRoleCodes) {
  const grants = global.UTILS.getUserGroupPermissions([operationalGroupTree(code)]);
  for (const required of ['backoffice.bootstrap.view', 'backoffice.axis.initialization.view', 'backoffice.application.initialization.view', 'cms.delivery.authenticated.read']) assert(grants.includes(required), code + ' needs ' + required + ' to enter the published workspace');
  for (const forbidden of ['*', 'backoffice.axis.initialization.initiate', 'profile.enterpriseAccess.assign', 'runtime.config.request.activate']) assert(!grants.includes(forbidden), code + ' must not gain platform administration');
  if (code === 'wasteVerifierUserGroup') assert(!grants.includes('waste.review.approve'));
  if (code === 'wasteApproverUserGroup') assert(!grants.includes('waste.verification.record'));
  if (code === 'wasteAuditorUserGroup') assert(!grants.includes('waste.review.evidence.read') && !grants.includes('waste.review.approve'));
}
// Recognizing a native seller-consent permission must not expand default role grants.
const sellerPermission = "commerce.coupon.seller.manage";
const sellerRoutes = require(path.join(repositoryRoot,
  "nodics.commerce/modules/baseCommerce/modules/promotion/src/router/routers")).promotion.backoffice;
const groupGovernance = require("../src/service/group/defaultUserGroupGovernanceService");
const routeSecurity = require(path.join(repositoryRoot,
  "nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService"));
const originalConfig = global.CONFIG;
const originalClasses = global.CLASSES;
const originalServices = global.SERVICE;
require("node:test")("persisted group definitions constrain independently assignable permissions", async () => {
try {
  global.CONFIG = { get: key => authProperties[key] };
  global.CLASSES = {
    NodicsError: class extends Error {
      constructor(code, message) { super(message || code); this.code = code; }
    },
  };
  global.SERVICE = { ...originalServices, DefaultIdentityCatalogueService: identityFixture.catalogue(undefined, permissionCatalog) };
  for (const route of [sellerRoutes.inspectSellers, sellerRoutes.manageSeller]) {
    assert.strictEqual(route.permission, sellerPermission);
    await assert.doesNotReject(() => groupGovernance.validatePermissions([
      { permissions: [route.permission] },
    ]), "Existing seller-authorization route permission must be assignable through Profile");
  }
  const management = ["communication.template.manage", "commerce.fulfillment.method.manage"];
  await groupGovernance.validatePermissions([{ permissions: management }]);
  for (const permission of management) {
    assert.strictEqual(permissionCatalog.filter(code => code === permission).length, 1, permission);
  }
  for (const group of Object.values(referenceGroups)) {
    assert(!(group.permissions || []).some(code => management.includes(code)), group.code);
  }
  const sampleCreditPermission = "loyalty.sampleCredit.apply";
  await assert.doesNotReject(() => groupGovernance.validatePermissions([{ permissions: [sampleCreditPermission] }]),
    "Reviewed sample-credit permission must be independently assignable through Profile");
  for (const [code, group] of Object.entries(referenceGroups)) {
    assert(!(group.permissions || []).includes(sampleCreditPermission), code + " must not receive a default sample-credit grant");
  }
  await assert.rejects(() => groupGovernance.validatePermissions([
    { permissions: ["commerce.coupon.seller.unknown"] },
  ]), /Unknown permission/);
  const hydrate = (code, seen = []) => {
    assert(!seen.includes(code), "Reference group ancestry must remain acyclic");
    const group = referenceGroups[code];
    assert(group, "Missing canonical group: " + code);
    return { ...group, parentGroups: (group.parentGroups || []).map(parent => hydrate(parent, [...seen, code])) };
  };
  for (const code of ["runtimeConfigAdminUserGroup", "commerceMerchantUserGroup", "customerUserGroup"]) {
    assert(referenceGroups[code], "Missing canonical role: " + code);
    const grants = routeSecurity.getGrantedPermissions({ authData: { userGroups: [hydrate(code)] } });
    assert(!grants.includes(sellerPermission), code + " must not gain seller-consent administration, including through inheritance");
    assert(!grants.includes(sampleCreditPermission), code + " must not gain sample-credit permission through inheritance");
  }
} finally {
  global.CONFIG = originalConfig;
  global.CLASSES = originalClasses;
  global.SERVICE = originalServices;
}
console.log("Profile user group permission resolution validated");
});
