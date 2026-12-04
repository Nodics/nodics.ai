/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const reminder = require("../src/service/defaultDigitalCommerceCouponReminderService");
const reminderProcess = require("../src/service/defaultDigitalCouponReminderProcessService");
const source = require("../src/service/defaultDigitalCommerceCouponAcquisitionService");
const lifecycle = require("../src/service/defaultDigitalCommerceEntitlementService");
const properties = require("../config/properties");
const registry = require("../../../../../../nodics.process/modules/workflow/src/service/operation/defaultProcessActionAdapterRegistryService");
const delivery = require("../src/service/defaultDigitalCouponReminderDeliveryService");
const path = require("node:path"), root = path.resolve(__dirname, "../../../../../..");
const profile = require(path.join(root, "nodics.platform/modules/profile/src/service/identity/defaultProfileCouponNotificationRecipientService"));
const communication = require(path.join(root, "nodics.communication/modules/commsCore/src/service/defaultCommunicationRuntimeService"));
const scopes = require(path.join(root, "nodics.platform/modules/profile/src/service/identity/defaultPrincipalScopeGovernanceService"));
let saved;
test.beforeEach(() => { saved = Object.fromEntries(["CONFIG", "SERVICE", "CLASSES", "NODICS", "UTILS"].map(k => [k, global[k]])); });
test.afterEach(() => { Object.assign(global, saved); });
/**
 * @module digitalCore/test/digitalCouponReminder
 * @description Tests real bounded owner reads and Process adapter selection without activating a schedule or
 *   sending a message.
 * @layer test
 * @owner digitalCore
 * @override Extend the digitalCore test fixtures and expectations when this owner contract changes.
 */
/** Supplies isolated canonical coupon records to the real complete source reader. */
function fixture() {
  const config = structuredClone(properties), now = Date.now(), expiresAt = new Date(now + 3600000).toISOString();
  config.runtimeRole = { publication: "OPERATIONAL" };
  config.digitalCore.couponAcquisition.sourcePageSize = 1;
  // Isolate the source/delivery functions here; remote Process claim is covered in digitalCouponReminderRemoteAction.
  config.process.actionAdapters.allowedActions = [{ moduleName: "digitalCore", operation: "couponExpirySweep",
    service: "DefaultDigitalCommerceCouponReminderService", method: "sweep" }];
  const policy = { version: 2, purchasedAt: new Date(now - 7200000).toISOString(),
    originalOwnerRef: { type: "CUSTOMER", code: "buyer" }, couponOffer: { expiryReminderEnabled: true, expiry: { mode: "FIXED", at: expiresAt } },
    finality: { refundable: false, transferable: false, singleUse: true } };
  const item = { tenant: "t", enterpriseCode: "shop", ownerId: "login", code: "e1", status: "ACTIVE", active: true,
    digitalDeliveryType: "COUPON_CODE", providerOwner: "promotion", claimStatus: "UNCLAIMED", providerCode: "coupon",
    orderCode: "order", orderEntryCode: "entry", productCode: "product", purchasedAt: policy.purchasedAt, validTo: expiresAt, purchasePolicy: policy };
  const coupon = { tenant: "t", enterpriseCode: "shop", soldTo: "login", code: "coupon", orderCode: "order", entryCode: "entry",
    productCode: "product", active: true, status: "DELIVERED", benefitStatus: "UNCLAIMED", soldAt: policy.purchasedAt,
    validTo: expiresAt, purchasePolicy: structuredClone(policy) };
  const db = { DefaultDigitalEntitlementService: [item],
    DefaultCheckoutCheckpointService: [{ tenant: "t", enterpriseCode: "shop", ownerId: "login", code: "order", orderCode: "order", status: "COMPLETED",
      evidence: { orderCode: "order", digitalDeliveryCodes: ["coupon"] } }],
    DefaultDigitalDeliveryService: [{ tenant: "t", enterpriseCode: "shop", ownerId: "login", code: "delivery", entitlementCode: "e1",
      orderCode: "order", providerCode: "coupon", deliveryType: "COUPON_CODE", status: "DELIVERED", active: true,
      deliveredAt: new Date(now - 3600000).toISOString() }] };
  const scope = { projectCode: "project", environmentCode: "unit", serverCode: "process", instanceCode: "process-1", assignmentCode: "process-grant" };
  config.digitalCore.couponReminders.sweepCallers = [{ ...scope, tenant: "t", enterpriseCode: "shop", principalEnterpriseCode: "shop", serviceId: "process" }];
  const r = { tenant: "t", authData: { tenant: "t", enterpriseCode: "shop", principalType: "service",
    serviceId: "process", runtimeScope: scope, runtimeInstanceId: scope.instanceCode,
    modules: ["workflow", "digitalCore"], permissions: ["commerce.digital.notification.read"] } };
  const context = { source: "cronjob", cronJobTenant: "t", cronJobCode: "expiry", firedAt: new Date(now).toISOString() };
  const execution = { instance: { code: "instance", tenant: "t", context }, context,
    node: { action: { moduleName: "digitalCore", operation: "couponExpirySweep" } }, payload: {} };
  const reads = [];
  global.CONFIG = { get: name => config[name] };
  global.NODICS = { getSelectedEnvironmentName: () => "unit" };
  global.CLASSES = { NodicsError: class extends Error {} };
  global.SERVICE = { DefaultRuntimeReceiverApprovalService: require("./helpers/runtimeReceiverApprovalFixture"), DefaultModuleService: { isLocalModuleActive: moduleName => ["digitalCore", "profile"].includes(moduleName), }, DefaultDigitalCommerceCouponReminderService: reminder,
    DefaultDigitalCouponReminderDeliveryService: { notify: async (_r, c) => ({ occurrenceKey: c.occurrenceKey, status: "SKIPPED", deliveryAttempted: false }) },
    DefaultDigitalCouponReminderProcessService: reminderProcess,
    DefaultDigitalCommerceCouponAcquisitionService: source, DefaultDigitalCommerceEntitlementService: lifecycle,
    DefaultCouponOfferService: { normalizeOffer: value => value },
    DefaultServiceTokenService: { requireRuntimePrincipal: input => input.authData },
    DefaultIdentityGovernanceService: { getSystemAuthData: async () => ({ isSystem: true }) },
    DefaultPromotionOperationService: { readLifecycleCoupon: async () => structuredClone(coupon) } };
  for (const name of Object.keys(db)) SERVICE[name] = { get: async input => {
    reads.push(input);
    const rows = db[name].filter(row => Object.entries(input.query).every(([k, v]) => row[k] === v)).sort((a, b) => a.code.localeCompare(b.code));
    const offset = (input.searchOptions.pageNumber - 1) * input.searchOptions.pageSize;
    return { code: "SUC_FIND_00000", count: rows.length, result: structuredClone(rows.slice(offset, offset + input.searchOptions.pageSize)) };
  } };
  return { config, r, execution, item, coupon, db, reads };
}
test("owner defaults remain inert and unselected; no source reads or schedule registration", async () => {
  const f = fixture(); f.config.digitalCore.couponReminders.sweepCallers = [];
  assert.equal(properties.process.actionAdapters.allowedActions, undefined);
  await assert.rejects(registry.execute(f.r, f.execution));
  assert.equal(f.reads.length, 0);
});

/** Composes real Digital, Profile, scope resolution, template rendering and Communication delivery with isolated storage/transport only. */
function composed() {
  const f = fixture(), cfg = f.config;
  global.UTILS = { isObject: value => value !== null && typeof value === "object" };
  cfg.defaultTenant = "master";
  cfg.runtimeRole = { code: "COMMERCE", publication: "OPERATIONAL" };
  cfg.profileCouponNotifications = structuredClone(require(path.join(root, "nodics.platform/modules/profile/config/properties")).profileCouponNotifications);
  cfg.profileNotificationRecipients = structuredClone(require(path.join(root, "nodics.platform/modules/profile/config/properties")).profileNotificationRecipients);
  cfg.communication = structuredClone(require(path.join(root, "nodics.communication/modules/commsCore/config/properties")).communication);
  cfg.communication.dispatchEligibilityOwners = structuredClone(properties.communication.dispatchEligibilityOwners);
  cfg.communication.templateResources.selections.DIGITAL_COUPON_EXPIRING_IN_APP = true;
  const runtimeScope = { projectCode: "project", environmentCode: "unit", serverCode: "profile", instanceCode: "instance", assignmentCode: "grant" };
  const commerceScope = { ...runtimeScope, serverCode: "commerce", instanceCode: "commerce-1" };
  cfg.digitalCore.couponReminders.sourceCallers = [{ tenant: "t", principalEnterpriseCode: "runtime", enterpriseCode: "shop", serviceId: "profile-runtime", ...runtimeScope }];
  const privateRequests = new WeakSet(), stores = {}, calls = [];
  const customer = { code: "buyer", tenant: "t", active: true, principalType: "customer", couponReminderPreferences: { IN_APP: true } };
  const enterprise = { code: "owning-business", tenant: "t", active: true, couponReminderPreferences: { IN_APP: true }, couponReminderRecipients: [{ employeeCode: "staff" }] };
  const employee = { code: "staff", loginId: "staff-login", tenant: "t", active: true, principalType: "human", enterpriseCode: enterprise.code,
    couponReminderPreferences: { IN_APP: true }, userGroups: ["coupon-reader"] };
  const groups = [{ code: "coupon-reader", active: true, parentGroups: ["digital-reader"], permissions: [] },
    { code: "digital-reader", active: true, parentGroups: [], permissions: ["commerce.digital.own.read"] }];
  const permissions = [{ code: "commerce.digital.own.read", active: true }];
  const assignments = [{ code: "allow", active: true, status: "ACTIVE", principalType: "human", principalCode: employee.loginId,
    scopeType: "ENTERPRISE", scopeCode: enterprise.code, enterpriseCode: enterprise.code, permissionCode: "commerce.digital.own.read", capabilityCode: "digitalCore", effect: "ALLOW" }];
  const receiverApprovals = SERVICE.DefaultRuntimeReceiverApprovalService;
  Object.assign(SERVICE, {
    DefaultRuntimeReceiverApprovalService: {
      ...receiverApprovals,
      open: async (request, owner, scope) => owner === "commsSchema" && scope === "intentSources" ?
        { entries: ["digitalCore"] } : receiverApprovals.open(request, owner, scope),
    },
    DefaultDigitalCouponReminderDeliveryService: delivery,
    DefaultDeploymentModuleOwnershipService: {
      functionalModuleReceiver: () => ({ projectCode: "project", environment: "unit", server: "commerce" }),
      runtimeTopology: () => [{ ...commerceScope, runtimeRole: { publication: "OPERATIONAL" }, modules: ["digitalCore"], remoteModules: [] }],
      staticModuleReceiver: (moduleName, authority) => {
        assert.equal(moduleName, "commsApi");
        assert.deepEqual(authority, { publication: "OPERATIONAL" });
        return { connectionName: "notificationPeer" };
      },
    },
    DefaultProfileCouponNotificationRecipientService: profile,
    DefaultProfileNotificationRecipientService: require(path.join(root, "nodics.platform/modules/profile/src/service/identity/defaultProfileNotificationRecipientService")),
    DefaultIdentityCatalogueService: {
      ...require(path.join(root, "nodics.platform/modules/profile/src/service/identity/defaultIdentityCatalogueService")),
      rows: async (name, query) => {
        assert.equal(name, "DefaultPermissionService");
        return structuredClone(permissions.filter(row => query.code.$in.includes(row.code)));
      },
    },
    DefaultUserGroupGovernanceService: require(path.join(root, "nodics.platform/modules/profile/src/service/group/defaultUserGroupGovernanceService")),
    DefaultSecuredRequestPipelineService: require(path.join(root, "nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService")),
    DefaultProfileCommerceNotificationRecipientService: require(path.join(root, "nodics.platform/modules/profile/src/service/customer/defaultProfileCommerceNotificationRecipientService")),
    DefaultPrincipalScopeGovernanceService: { ...scopes, getPolicy: () => ({ maximumAssignmentsPerPrincipal: 100 }) },
    DefaultPrincipalScopeAssignmentService: { get: async () => ({ code: "SUC_FIND_00000", result: structuredClone(assignments), count: assignments.length }) },
    DefaultEnterpriseMembershipService: {
      resolve: async row => { if (f.locked) throw new Error("identity locked"); return { person: row,
        identity: { tenantCode: "t", recordKind: row.principalType === "human" ? "EMPLOYEE" : "CUSTOMER", recordId: row.code } }; },
      locator: (tenant, kind, row) => {
        assert.equal(tenant, "t"); assert.equal(kind, "EMPLOYEE"); assert.equal(row.code, employee.code);
        return { tenantCode: tenant, recordKind: kind, recordId: row.code };
      },
      anchor: async identity => {
        calls.push({ operation: "nativeAnchor", identity });
        if (f.locked) throw new Error("identity locked");
        return { identity, person: structuredClone(employee) };
      },
      read: async (name, tenant, query) => {
        assert.equal(name, "DefaultEnterpriseAccessAssignmentService"); assert.equal(tenant, "master");
        assert.deepEqual(query, { enterpriseCode: enterprise.code, "membership.identity.recordId": employee.code,
          "membership.identity.tenantCode": "t", "membership.identity.recordKind": "EMPLOYEE" });
        calls.push({ operation: "nativeAssignment" });
        if (f.assignmentFailure) throw new Error("assignment lookup unavailable");
        return undefined;
      },
      authority: () => "master", inventory: async () => { throw new Error("Native identity must use exact assignment lookup"); },
    },
    DefaultEnterpriseRegistrationService: { read: async (name, partition, query) => {
      calls.push({ name, partition, query });
      const row = name === "DefaultUserGroupService" ? groups.find(g => g.code === query.code)
        : name === "DefaultEnterpriseService" ? enterprise : name === "DefaultEmployeeService" ? employee : customer;
      assert.equal(partition, name === "DefaultEnterpriseService" ? "master" : "t");
      return row?.code === query.code ? structuredClone(row) : undefined;
    } },
    DefaultLoggerService: { runSensitiveOperation: async (r, fn) => { privateRequests.add(r); return fn(); },
      assertSensitiveRequest: r => assert(privateRequests.has(r)) },
    DefaultCommunicationRuntimeService: communication,
    DefaultCommunicationCoreService: require(path.join(root, "nodics.communication/modules/commsCore/src/service/defaultCommunicationCoreService")),
    DefaultCommunicationTemplateService: require(path.join(root, "nodics.communication/modules/commsCore/src/service/defaultCommunicationTemplateService")),
  });
  const digitalModule = { name: "digitalCore", path: path.resolve(__dirname, "..") };
  global.NODICS = { getSelectedEnvironmentName: () => "unit", getIndexedModules: () => new Map([["digitalCore", digitalModule]]), getRawModule: () => digitalModule };
  for (const schema of ["CommsTemplate", "CommsTemplateVersion", "CommsIntent", "CommsDeliveryAttempt", "CommsInboxMessage", "CommsSuppression"]) {
    stores[schema] = new Map();
    SERVICE["Default" + schema + "Service"] = {
      get: async ({ tenant, query }) => {
        const rows = [...stores[schema].values()].filter(row => row.tenant === tenant &&
        Object.entries(query).every(([k, v]) => row[k] === v)).map(row => structuredClone(row));
        return { code: "SUC_FIND_00000", result: rows, count: rows.length };
      },
      save: async ({ tenant, model }) => {
        if (schema === "CommsInboxMessage" && f.inboxFailure) throw new Error("inbox unavailable");
        const key = tenant + model.code;
        if (stores[schema].has(key)) throw new Error("duplicate");
        stores[schema].set(key, { ...structuredClone(model), tenant, revision: 1 });
        return { code: "SUC_SAVE_00000", result: structuredClone(stores[schema].get(key)) };
      },
      update: async ({ tenant, query, model }) => {
        const row = stores[schema].get(tenant + query.code);
        if (!row || row.revision !== query.revision) throw new Error("CAS failed");
        Object.assign(row, structuredClone(model), { revision: row.revision + 1 });
        return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
      },
    };
  }
  const auth = { principalType: "service", tenant: "t", entCode: "runtime", modules: ["profile", "digitalCore", "commsApi"],
    permissions: ["commerce.digital.notification.read", "profile.commerce.notification.recipient.resolve"],
    serviceId: "profile-runtime", runtimeScope, runtimeInstanceId: "instance" };
  const trusted = (body, actor = auth) => ({ tenant: "t", entCode: "runtime", authData: structuredClone(actor), body: structuredClone(body) });
  const transport = async call => {
    assert.equal(call.requireInternalAuth, true); assert.equal(call.header, undefined);
    assert.deepEqual(call.secureTransport, { required: true });
    if (call.moduleName === "profile") {
      if (f.profileFailure) throw new Error("Profile unavailable");
      const r = trusted(call.requestBody, { ...auth, runtimeScope: commerceScope, runtimeInstanceId: commerceScope.instanceCode });
      return { data: await SERVICE.DefaultLoggerService.runSensitiveOperation(r, () => profile.resolve(r)) };
    }
    if (call.moduleName === "digitalCore") {
      const r = trusted(call.requestBody);
      f.sourceReads = (f.sourceReads || 0) + 1;
      f.onSourceRead?.(f.sourceReads);
      return { data: await SERVICE.DefaultLoggerService.runSensitiveOperation(r, () => reminder.source(r)) };
    }
    assert.equal(call.moduleName, "commsApi");
    assert.equal(call.apiName, "/internal/communications");
    const result = await communication.request(trusted({}), call.requestBody);
    if (f.lostAck) throw new Error("lost acknowledgement");
    return { data: result };
  };
  SERVICE.DefaultModuleService = {isLocalModuleActive: moduleName => ["digitalCore", "profile"].includes(moduleName),  invokeModule: call => {
    if (!call.serviceName) return transport(call);
    const dms = require(path.join(root, "nodics.foundation/modules/nService/src/service/module/defaultModuleService"));
    return dms.invokeModule.call({ ...dms, invokeRemoteModule: transport }, call);
  } };
  return Object.assign(f, { customer, enterprise, employee, groups, permissions, assignments, stores, calls, trusted, transport });
}

test("real sweep -> Profile callback -> Communication template and inbox delivers once across scans and lost acknowledgement", async () => {
  const f = composed(), before = structuredClone([f.item, f.coupon]);
  f.lostAck = true;
  assert.equal((await registry.execute(f.r, f.execution)).output.sourceStatus, "UNCONFIRMED");
  assert.equal(f.stores.CommsInboxMessage.size, 1);
  f.lostAck = false;
  const result = await registry.execute(f.r, f.execution);
  assert.equal(result.output.outcomes[0].outcomes[0].status, "DELIVERED");
  assert.equal(f.stores.CommsIntent.size, 1); assert.equal(f.stores.CommsDeliveryAttempt.size, 1);
  const inbox = [...f.stores.CommsInboxMessage.values()][0];
  assert.equal(inbox.recipientId, "buyer"); assert.match(inbox.body, /e1/);
  assert.equal(inbox.body.includes("login"), false);
  assert.deepEqual([f.item, f.coupon], before);
});

test("Enterprise reminders target only explicitly selected currently authorized Employee inboxes, not the purchaser", async () => {
  const f = composed();
  f.item.purchasePolicy.originalOwnerRef = f.coupon.purchasePolicy.originalOwnerRef = { type: "ENTERPRISE", code: f.enterprise.code };
  const result = await registry.execute(f.r, f.execution);
  assert.equal(result.output.outcomes[0].outcomes[0].status, "DELIVERED");
  assert.equal([...f.stores.CommsInboxMessage.values()][0].recipientId, "profile-employee:staff");
  assert.ok(f.calls.some(call => call.operation === "nativeAnchor"));
  assert.ok(f.calls.some(call => call.operation === "nativeAssignment"));
  assert.equal(JSON.stringify(result).includes("staff-login"), false);
  assert.ok(f.calls.some(call => call.name === "DefaultUserGroupService" && call.query.code === "digital-reader"));
});

test("missing or invalid persisted recipient permission evidence stays unconfirmed, never a successful empty roster", async () => {
  for (const kind of ["MISSING_GROUP", "INACTIVE_PERMISSION", "CYCLE"]) {
    const f = composed();
    f.item.purchasePolicy.originalOwnerRef = f.coupon.purchasePolicy.originalOwnerRef = { type: "ENTERPRISE", code: f.enterprise.code };
    if (kind === "MISSING_GROUP") f.groups.pop();
    if (kind === "INACTIVE_PERMISSION") f.permissions[0].active = false;
    if (kind === "CYCLE") f.groups[1].parentGroups = ["coupon-reader"];
    const result = (await registry.execute(f.r, f.execution)).output.outcomes[0];
    assert.equal(result.status, "UNCONFIRMED", kind);
    assert.equal(f.stores.CommsIntent.size, 0);
    assert.equal(f.stores.CommsInboxMessage.size, 0);
  }
});

test("no opted-in eligible recipient is a recorded skip; unavailable Profile remains uncertainty", async () => {
  for (const kind of ["CUSTOMER_OPTOUT", "NO_ROSTER", "STAFF_OPTOUT", "INACTIVE", "FOREIGN", "DENIED", "NO_ALLOW", "NO_PERMISSION", "UNAVAILABLE"]) {
    const f = composed();
    if (kind === "CUSTOMER_OPTOUT") f.customer.couponReminderPreferences.IN_APP = false;
    else {
      f.item.purchasePolicy.originalOwnerRef = f.coupon.purchasePolicy.originalOwnerRef = { type: "ENTERPRISE", code: f.enterprise.code };
      if (kind === "NO_ROSTER") delete f.enterprise.couponReminderRecipients;
      if (kind === "STAFF_OPTOUT") f.employee.couponReminderPreferences.IN_APP = false;
      if (kind === "INACTIVE") f.employee.active = false;
      if (kind === "FOREIGN") f.assignments[0].scopeCode = "other";
      if (kind === "DENIED") f.assignments.push({ ...f.assignments[0], code: "deny", effect: "DENY", permissionCode: "*" });
      if (kind === "NO_ALLOW") f.assignments.length = 0;
      if (kind === "NO_PERMISSION") f.groups[1].permissions = [];
      if (kind === "UNAVAILABLE") f.profileFailure = true;
    }
    const result = (await registry.execute(f.r, f.execution)).output.outcomes[0];
    assert.equal(result.status, kind === "UNAVAILABLE" ? "UNCONFIRMED" : "SKIPPED", kind);
    if (kind !== "UNAVAILABLE") assert.equal(result.reason, "NO_ELIGIBLE_RECIPIENT");
    assert.equal(f.stores.CommsIntent.size, 0);
  }
});

test("Communication retries frozen reminders without duplicate inbox and suppresses newly used coupons or revoked recipient authority", async () => {
  for (const change of ["NONE", "REDEEMED", "OPTOUT", "REMOVED", "DENIED", "PERMISSION_REVOKED", "EXPIRED"]) {
    const f = composed();
    f.item.purchasePolicy.originalOwnerRef = f.coupon.purchasePolicy.originalOwnerRef = { type: "ENTERPRISE", code: f.enterprise.code };
    f.inboxFailure = true;
    const result = (await registry.execute(f.r, f.execution)).output.outcomes[0].outcomes[0];
    assert.equal(result.status, "RETRY_PENDING");
    const intent = [...f.stores.CommsIntent.values()][0], original = structuredClone(intent.renderedContent);
    f.inboxFailure = false; intent.nextAttemptAt = new Date(0);
    if (change === "REDEEMED") f.coupon.benefitStatus = "REDEEMED";
    if (change === "OPTOUT") f.employee.couponReminderPreferences.IN_APP = false;
    if (change === "REMOVED") f.enterprise.couponReminderRecipients = [];
    if (change === "DENIED") f.assignments.push({ ...f.assignments[0], code: "deny", effect: "DENY" });
    if (change === "PERMISSION_REVOKED") f.groups[1].permissions = [];
    if (change === "EXPIRED") intent.expiresAt = new Date(0).toISOString();
    const retried = await communication.retry(f.trusted({}), result.intentCode);
    assert.equal(retried.status, change === "NONE" ? "DELIVERED" : change === "EXPIRED" ? "CANCELLED" : "SUPPRESSED", change);
    assert.equal(f.stores.CommsIntent.size, 1);
    assert.equal(f.stores.CommsInboxMessage.size, change === "NONE" ? 1 : 0);
    assert.deepEqual(intent.renderedContent, original);
  }
});

test("source and roster drift at final dispatch cannot create an inbox or readdress the frozen intent", async () => {
  const f = composed();
  f.onSourceRead = n => { if (n === 7) f.customer.couponReminderPreferences.IN_APP = false; };
  const result = await registry.execute(f.r, f.execution);
  assert.equal(f.stores.CommsInboxMessage.size, 0);
  assert.equal(result.output.outcomes[0].outcomes[0].status, "SUPPRESSED");
});

test("private source callback rejects foreign runtime assignment, source body authority, aliases and absent grant", async () => {
  for (const mutation of [r => { r.authData.runtimeScope.assignmentCode = "other"; }, r => { r.body.ownerRef = { type: "CUSTOMER", code: "other" }; },
    r => { r.enterpriseCode = "shop"; }, r => { r.body.enterpriseCode = "other"; }, r => { r.authData.permissions = []; }]) {
    const f = composed(), candidate = (await reminder.candidates({ tenant: "t", enterpriseCode: "shop" }, Date.now(), reminder.settings()))[0];
    const r = f.trusted({ enterpriseCode: "shop", entitlementCode: "e1", occurrenceKey: candidate.occurrenceKey, channel: "IN_APP" });
    mutation(r);
    await assert.rejects(SERVICE.DefaultLoggerService.runSensitiveOperation(r, () => reminder.source(r)));
    assert.equal(f.stores.CommsIntent.size, 0);
  }
});
test("selected Process action scans persisted units and returns stable typed source identities, never contacts or delivery success", async () => {
  const f = fixture();
  const first = await registry.execute(f.r, f.execution), second = await registry.execute(f.r, f.execution);
  assert.equal(first.status, "COMPLETED"); assert.equal(first.output.deliveryAttempted, false);
  assert.deepEqual(first.output.candidates, second.output.candidates);
  assert.deepEqual(first.output.candidates[0].ownerRef, { type: "CUSTOMER", code: "buyer" });
  assert.equal("recipientAddressReference" in first.output.candidates[0], false);
  assert.ok(f.reads.every(r => r.query.tenant === "t" && r.query.enterpriseCode === "shop" && r.authData.isSystem));
  f.item.purchasePolicy.originalOwnerRef = f.coupon.purchasePolicy.originalOwnerRef = { type: "ENTERPRISE", code: "owner-enterprise" };
  assert.equal((await registry.execute(f.r, f.execution)).output.candidates[0].ownerRef.code, "owner-enterprise");
});
test("a retained offer must expressly select expiry reminders", async () => {
  for (const choice of [undefined, false, "true"]) {
    const f = fixture();
    for (const item of [f.item, f.coupon]) {
      if (choice === undefined) delete item.purchasePolicy.couponOffer.expiryReminderEnabled;
      else item.purchasePolicy.couponOffer.expiryReminderEnabled = choice;
    }
    assert.deepEqual((await registry.execute(f.r, f.execution)).output.candidates, []);
  }
});
test("a purchased offer supplies the reminder timing while legacy offers retain the configured window", async () => {
  const f = fixture();
  const now = Date.now(), at = new Date(now + 2 * 86400000).toISOString();
  const scope = { tenant: "t", enterpriseCode: "shop" };
  for (const item of [f.item, f.coupon]) {
    item.validTo = at;
    item.purchasePolicy.couponOffer.expiry.at = at;
  }
  assert.deepEqual(await reminder.candidates(scope, now, reminder.settings()), []);
  for (const item of [f.item, f.coupon]) item.purchasePolicy.couponOffer.expiryReminderLeadTimeSeconds = 1296000;
  const [candidate] = await reminder.candidates(scope, now, reminder.settings());
  assert.equal(candidate.expiresAt, at);
  f.coupon.purchasePolicy.couponOffer.expiryReminderLeadTimeSeconds = 345600;
  await assert.rejects(reminder.candidates(scope, now, reminder.settings()));
  f.item.purchasePolicy.couponOffer.expiryReminderLeadTimeSeconds = 0;
  await assert.rejects(reminder.candidates(scope, now, reminder.settings()));
});

test("no-expiry, used, expired and outside-window coupons never produce reminders", async () => {
  for (const mode of ["NONE", "USED", "EXPIRED", "LATER"]) {
    const f = fixture();
    if (mode === "USED") f.coupon.benefitStatus = "REDEEMED";
    else if (mode === "NONE") {
      for (const value of [f.item, f.coupon]) { value.purchasePolicy.couponOffer.expiry = { mode: "NONE" }; delete value.validTo; }
    } else {
      const at = new Date(Date.now() + (mode === "EXPIRED" ? -10000 : 172800000)).toISOString();
      for (const value of [f.item, f.coupon]) { value.validTo = at; value.purchasePolicy.couponOffer.expiry.at = at; }
    }
    assert.deepEqual((await registry.execute(f.r, f.execution)).output.candidates, []);
  }
});
test("an expired retained offer stays ineligible after retiring its legacy reminder override", async () => {
  const f = fixture();
  const now = Date.now(), at = new Date(now - 1000).toISOString();
  for (const item of [f.item, f.coupon]) {
    item.validTo = at;
    item.purchasePolicy.couponOffer.expiry.at = at;
  }
  const scope = { tenant: "t", enterpriseCode: "shop" };
  const ownerSettings = reminder.settings();
  assert.deepEqual(await reminder.candidates(scope, now, { ...ownerSettings, leadTimeSeconds: 1296000 }), []);
  assert.deepEqual(await reminder.candidates(scope, now, ownerSettings), []);
});
test("wrong actor, tenant, scope, forged provenance and arbitrary payload reject before persistence", async () => {
  for (const mutate of [f => { f.r.authData.principalType = "human"; }, f => { f.r.enterpriseCode = "other"; },
    f => { f.execution.context.cronJobTenant = "other"; }, f => { f.execution.context.firedAt = new Date(0).toISOString(); },
    f => { f.r.authData.permissions = []; }, f => { f.execution.payload = { service: "Injected" }; }]) {
    const f = fixture(); mutate(f); await assert.rejects(registry.execute(f.r, f.execution)); assert.equal(f.reads.length, 0);
  }
});
test("missing committed proof, mismatched owners and failed generated envelopes do not become an empty successful scan", async () => {
  for (const mutate of [f => { f.db.DefaultCheckoutCheckpointService[0].status = "PENDING"; },
    f => { f.db.DefaultDigitalDeliveryService = []; }, f => { f.coupon.soldTo = "foreign"; },
    () => { SERVICE.DefaultDigitalEntitlementService.get = async () => ({ code: "ERR_READ", count: 0, result: [] }); }]) {
    const f = fixture(); mutate(f); await assert.rejects(registry.execute(f.r, f.execution));
  }
});
test("bounded pagination includes later pages, refuses truncation, and catches lifecycle drift before returning", async () => {
  let f = fixture();
  f.db.DefaultDigitalEntitlementService.push({ ...structuredClone(f.item), code: "e2", status: "REVOKED" });
  assert.equal((await registry.execute(f.r, f.execution)).output.candidates.length, 1);
  assert.ok(f.reads.some(r => r.searchOptions.pageNumber === 2));
  f.config.digitalCore.couponAcquisition.maximumSourcePages = 1;
  await assert.rejects(registry.execute(f.r, f.execution));
  f = fixture(); let calls = 0;
  SERVICE.DefaultPromotionOperationService.readLifecycleCoupon = async () => {
    if (++calls === 2) f.coupon.benefitStatus = "REDEEMED";
    return structuredClone(f.coupon);
  };
  await assert.rejects(registry.execute(f.r, f.execution));
});
test("invalid and missing framework defaults reject rather than enabling fallback values", async () => {
  const f = fixture(); delete f.config.digitalCore.couponReminders.maximumCandidates;
  await assert.rejects(registry.execute(f.r, f.execution));
});


test("native recipient lock or uncertain assignment lookup cannot queue an Enterprise reminder", async () => {
  for (const failure of ["locked", "assignmentFailure"]) {
    const f = composed();
    f.item.purchasePolicy.originalOwnerRef = f.coupon.purchasePolicy.originalOwnerRef = { type: "ENTERPRISE", code: f.enterprise.code };
    f[failure] = true;
    const result = (await registry.execute(f.r, f.execution)).output.outcomes[0];
    assert.equal(result.status, "UNCONFIRMED", failure);
    assert.equal(f.stores.CommsIntent.size, 0);
    assert.equal(f.stores.CommsInboxMessage.size, 0);
  }
});

test("a Process sweep rechecks the original execution after its last recipient handoff", async () => {
  const f = fixture();
  const notify = SERVICE.DefaultDigitalCouponReminderDeliveryService.notify;
  SERVICE.DefaultDigitalCouponReminderDeliveryService = {
    ...SERVICE.DefaultDigitalCouponReminderDeliveryService,
    notify: async function (...args) {
      const result = await notify.apply(this, args);
      f.execution.context.cronJobCode = "another-job";
      return result;
    },
  };
  await assert.rejects(registry.execute(f.r, f.execution), /Coupon expiry source is unconfirmed/);
});
