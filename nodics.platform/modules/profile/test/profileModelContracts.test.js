/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/profileModelContracts
 * @description Verifies concrete person and authority model boundaries in the Profile source registry.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const test = require("node:test");
const { ContactType } = require("../src/utils/enums");

test("Profile source separates base identities, private bindings and persisted routed model capabilities", t => {
  const previous = global.ENUMS;
  t.after(() => { if (previous === undefined) delete global.ENUMS; else global.ENUMS = previous; });
  global.ENUMS = { ...previous, ContactType: Object.fromEntries(ContactType.definition.map(key => [key, { key }])) };
  const schemas = require("../src/schemas/schemas").profile;
  for (const index of Object.values(schemas.password.indexes.individual)) {
    assert.equal(index.options.unique, true);
    assert.deepEqual(index.options.partialFilterExpression, { sampleFirstUse: true });
  }
  const privateAssignment = schemas.enterpriseAccessAssignment;
  assert.equal(privateAssignment.router.enabled, false);
  assert.equal(privateAssignment.backoffice.enabled, false);
  assert.equal(Object.hasOwn(schemas.enterprise.definition.name.searchOptions, 'default'), false);
  assert.equal(schemas.enterprise.definition.name.required, true);
  const form = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultSchemaUtilityService');
  const fields = form.buildFields('profile', privateAssignment, privateAssignment.backoffice);
  assert.ok(fields.some(field => field.name === 'code' || field.name === 'email'));
  assert.ok(fields.every(field => field.name !== 'invitationWithdrawal'));
  const routedModels = {
    address: "base", contact: "base", customer: "user", employee: "user", enterprise: "base",
    identityMigrationAudit: "base", password: "super", principalScopeAssignment: "base",
    tenant: "base", userGroup: "base", userState: "super",
  };
  const base = require('../../../../nodics.foundation/modules/nDatabase/database/src/schemas/schemas').default.base;
  assert.equal(base.definition.code.primary, true);
  assert.equal(base.definition.code.required, true);
  assert.equal(schemas.tenant.backoffice.displayProperty, 'code');
  for (const [name, parent] of Object.entries(routedModels)) {
    const schema = schemas[name];
    assert.equal(schema.super, parent, name);
    assert.equal(schema.model, true, name);
    assert.equal(schema.service.enabled, true, name);
    assert.equal(schema.router.enabled, true, name);
  }
  const { schemaRouteDefinitions } = require("../../../../nodics.foundation/modules/nRouter/test/routerContractTestUtils");
  for (const name of ["address", "contact", "customer", "employee", "enterprise", "principalScopeAssignment", "tenant", "userGroup"]) {
    const definitions = schemaRouteDefinitions("profile", name, schemas[name]);
    for (const [operation, method, permission] of [
      ["safeSearch", "post", "schemaApi.readPermission"], ["save", "put", "schemaApi.writePermission"],
      ["update", "patch", "schemaApi.writePermission"], ["remove", "delete", "schemaApi.writePermission"]
    ]) {
      const route = definitions.find(route => route.operation === operation && route.method === method && route.apiExposure === "schemaApi");
      assert.ok(route, name + "." + operation);
      assert.equal(route.controller, "Default" + name[0].toUpperCase() + name.slice(1) + "Controller");
      assert.equal(route.permissionConfig, permission);
      assert.equal(route.secured, true);
      assert.equal(route["x-nodics"].schemaOwner, "profile");
    }
  }
  for (const name of ["enterpriseAccessAssignment", "externalIdentityLink"]) {
    assert.equal(schemas[name].model, true, name);
    assert.equal(schemas[name].service.enabled, true, name);
    assert.equal(schemas[name].router.enabled, false, name);
  }
  assert.equal(schemas.user.super, "base");
  assert.equal(schemas.user.model, false);
  assert.equal(schemas.user.service.enabled, false);
  assert.equal(schemas.user.router.enabled, false);
  assert.equal(schemas.user.definition.principalType.required, true);
  assert.equal(schemas.password.definition.password.required, true);
  assert.equal(schemas.principalScopeAssignment.definition.scopeCode.required, true);
});
