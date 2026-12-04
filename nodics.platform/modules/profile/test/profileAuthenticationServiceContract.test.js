/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.platform/modules/profile/test/profileAuthenticationServiceContract
 * @description Verifies profile password authentication, failed-login state updates, customer/employee lookup boundaries, refresh-token creation, security-stamp registration, audit events, and API-key authentication.
 * @layer test
 * @owner profile
 * @override Project authentication providers may override credential lookup or token delivery in later layers, but must preserve tenant resolution, principal policy, audit, state, and API-key boundaries.
 */

const assert = require("assert");

global.CLASSES = {
  NodicsError: class NodicsError extends Error {
    constructor(code, message) {
      if (code instanceof Error) {
        super(message || code.message);
        this.code = code.code;
        this.cause = code;
      } else {
        super(message || code);
        this.code = code;
      }
    }
  },
};

const configValues = {
  attemptsToLockAccount: 2,
  profileModuleName: "profile",
  authSecurity: {
    authorizationPolicy: { enabled: true, qualified: true, version: 7 },
    refreshToken: {
      expiresInSeconds: 900,
    },
    audit: {
      failClosed: true,
    },
  },
};

global.CONFIG = {
  get: function (key) {
    return configValues[key];
  },
};

global.UTILS = {
  compareHash: function (candidate, stored) {
    compareCalls.push({ candidate, stored });
    return Promise.resolve(candidate === stored);
  },
  getUserGroupCodes: function (groups) {
    return (groups || []).map((group) => group.code || group);
  },
  getUserGroupPermissions: function (groups) {
    return (groups || []).reduce(
      (permissions, group) => permissions.concat(group.permissions || []),
      [],
    );
  },
};

const compareCalls = [];
const auditEvents = [];
const stateSaves = [];
const tokenAdds = [];
const generatedTokens = [];
const stampRegistrations = [];
const lookups = [];

const enterprise = {
  active: true,
  code: "electronics",
  tenant: {
    code: "tenantA",
  },
};

const employee = {
  _id: "employee-id",
  enterpriseCode: "electronics",
  loginId: "employee@example.com",
  active: true,
  principalType: "human",
  authVersion: 3,
  password: {
    _id: "employee-password",
    active: true,
    password: "correct-password",
  },
  userGroups: [
    {
      code: "employeeUserGroup",
      permissions: ["profile.employee.read"],
    },
  ],
};

const customer = {
  _id: "customer-id",
  loginId: "customer@example.com",
  active: true,
  principalType: "customer",
  authVersion: 5,
  password: {
    _id: "customer-password",
    active: true,
    password: "customer-password",
  },
  userGroups: [
    {
      code: "customerUserGroup",
      permissions: ["profile.customer.read"],
    },
  ],
};

global.SERVICE = {
  DefaultPasswordSaveInterceptorService: require("../src/service/interceptors/defaultPasswordSaveInterceptorService"),
  DefaultPrincipalSecurityStampGovernanceService: require("../src/service/identity/defaultPrincipalSecurityStampGovernanceService"),
  DefaultAuthSecurityService: require("../../../../nodics.foundation/modules/nAuth/src/service/security/defaultAuthSecurityService"),
  DefaultIdentityGovernanceService: {
    getSystemAuthData: function () {
      return {
        isSystem: true,
        userGroups: ["serviceAccountUserGroup"],
        permissions: [],
      };
    },
  },
  DefaultEnterpriseService: {
    retrieveEnterprise: function (entCode) {
      lookups.push({ service: "enterprise", entCode });
      return Promise.resolve(enterprise);
    },
  },
  DefaultEmployeeService: {
    get: async function (request) {
      const failed = {
        _id: "failed-id",
        loginId: "failed-user",
        password: "failed-password",
        active: true,
        principalType: "human",
      };
      const rows = [employee, failed].filter(
        (row) =>
          String(row.password?._id || row.password) ===
          String(request.query.password),
      );
      return { code: "SUC_FIND_00000", count: rows.length, result: rows };
    },
    findByLoginId: function (request) {
      lookups.push({ service: "employeeLogin", request });
      return Promise.resolve(employee);
    },
    findByAPIKey: function (request) {
      lookups.push({ service: "employeeApiKey", request });
      return Promise.resolve({
        loginId: "service-account",
        principalType: "service",
        apiKeyStatus: "active",
        active: true,
      });
    },
  },
  DefaultCustomerService: {
    get: async function (request) {
      const rows =
        String(customer.password?._id || customer.password) ===
        String(request.query.password)
          ? [customer]
          : [];
      return { code: "SUC_FIND_00000", count: rows.length, result: rows };
    },
    findByLoginId: function (request) {
      lookups.push({ service: "customerLogin", request });
      return Promise.resolve(customer);
    },
  },
  DefaultPasswordService: {
    get: function (request) {
      lookups.push({ service: "password", request });
      const records = [
        {
          _id: "employee-password",
          loginId: employee.loginId,
          active: true,
          password: "correct-password",
        },
        {
          _id: "customer-password",
          loginId: customer.loginId,
          active: true,
          password: "customer-password",
        },
        {
          _id: "password-ref",
          loginId: employee.loginId,
          active: true,
          password: "referenced-password",
        },
        {
          _id: "failed-password",
          loginId: "failed-user",
          active: true,
          password: "correct-password",
        },
      ];
      const rows = records.filter((row) => row._id === request.query._id);
      return Promise.resolve({
        code: "SUC_FIND_00000",
        count: rows.length,
        result: rows,
      });
    },
  },
  DefaultUserStateService: {
    findUserState: function (request) {
      lookups.push({ service: "userState", request });
      return Promise.resolve({
        loginId: request.loginId,
        attempts: request.loginId === "failed-user" ? 1 : 4,
        locked: false,
      });
    },
    save: function (request) {
      stateSaves.push(request);
      return Promise.resolve({ code: "SUC_STATE_SAVED" });
    },
  },
  DefaultPrincipalSecurityStampService: {
    register: function (tenant, principalId, version) {
      stampRegistrations.push({ tenant, principalId, version });
      return Promise.resolve(true);
    },
  },
  DefaultAuthAuditService: {
    record: function (event) {
      auditEvents.push(event);
      return Promise.resolve(true);
    },
  },
};

const service = require("../src/service/authentication/defaultAuthenticationProviderService");
service.LOG = { debug: function () {}, error: function () {} };
service.addToken = function (moduleName, isExpirable, key, value, ttl) {
  tokenAdds.push({ moduleName, isExpirable, key, value, ttl });
  return Promise.resolve(true);
};
service.generateAuthToken = function (options) {
  generatedTokens.push(options);
  return "access-token-" + options.loginId;
};

function resetCalls() {
  compareCalls.length = 0;
  auditEvents.length = 0;
  stateSaves.length = 0;
  tokenAdds.length = 0;
  generatedTokens.length = 0;
  stampRegistrations.length = 0;
  lookups.length = 0;
}

(async function run() {
  const stateOwner = require("../src/service/user/defaultUserStateService");
  const memberIds = require("../src/service/enterprise/defaultEnterpriseMembershipService");
  const inventory = require("../src/service/identity/defaultPrincipalSecurityStampGovernanceService");
  const oldServices = global.SERVICE;
  try {
    global.SERVICE = { DefaultEnterpriseMembershipService: memberIds, DefaultPrincipalSecurityStampGovernanceService: inventory,
      DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ isSystem: true }) } };
    const request = { tenant: "tenantA", loginId: "employee", _id: "p1" };
    const row = { _id: "state1", personId: "p1", loginId: "employee", attempts: 2, active: true, locked: true };
    let result = [], count = 0;
    const reader = { get: async query => {
      assert.equal(query.tenant, request.tenant);
      assert.deepEqual(query.query, { $and: [{ loginId: "employee" }, { personId: "p1" }] });
      assert.deepEqual(query.options, { recursive: false, skipItemCache: true });
      return { code: "SUC_FIND_00000", result, count };
    } };
    const read = () => stateOwner.findUserState.call(reader, request);
    assert.deepEqual(await read(), { loginId: "employee", personId: "p1", attempts: 0, active: true });
    count = 1; result = [row]; assert.equal((await read()).locked, true);
    for (const patch of [{ active: false }, { locked: 1 }, { personId: "p2" }, { loginId: "other" }, { attempts: -1 }]) {
      result = [{ ...row, ...patch }]; await assert.rejects(read);
    }
    count = 2; result = [row, { ...row, _id: "state2", locked: false }]; await assert.rejects(read);
    result = []; await assert.rejects(read);
  } finally {
    global.SERVICE = oldServices;
  }
  const threshold = configValues.attemptsToLockAccount;
  for (const invalid of [0, -1, null, 1.5, "2", Number.NaN]) {
    configValues.attemptsToLockAccount = invalid;
    const state = { attempts: 1, locked: false };
    assert.throws(() => service.updateFailedAuthData({ state }), { code: "ERR_AUTH_00000" });
    assert.deepEqual(state, { attempts: 1, locked: false });
  }
  delete configValues.attemptsToLockAccount;
  const thresholdOwner = require("../config/properties").attemptsToLockAccount;
  const defaults = { ...service, updateAuthData: value => value.state };
  assert.equal(defaults.updateFailedAuthData({ state: { attempts: thresholdOwner - 2, locked: false } }).locked, false);
  assert.equal(defaults.updateFailedAuthData({ state: { attempts: thresholdOwner - 1, locked: false } }).locked, true);
  configValues.attemptsToLockAccount = threshold;
  // Exercise real module bindings and the cache consumer before mocked authentication.
  const previousConfig = global.CONFIG,
    previousNodics = global.NODICS,
    previousLodash = global._;
  try {
    global._ = require("lodash");
    const binding = require("../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService");
    const cacheDefaults = require("../../../../nodics.foundation/modules/nCache/cache/config/properties");
    const redisDefaults = require("../../../../nodics.foundation/modules/nCache/redisCache/config/properties");
    const authDefaults = require("../../../../nodics.foundation/modules/nAuth/config/properties");
    const profileDefaults = require("../config/properties");
    const inherited = [cacheDefaults, redisDefaults, { cache: authDefaults.cache }]
      .reduce((effective, layer) => binding.merge(effective, binding.resolve(layer, effective)), {});
    const resolved = binding.merge(
      inherited,
      binding.resolve({ cache: profileDefaults.cache }, inherited),
    );
    global.CONFIG = { get: (key) => resolved[key] };
    global.NODICS = { getModules: () => ({ profile: { name: "profile" } }) };
    const owner = require("../../../../nodics.foundation/modules/nCache/cache/src/service/config/defaultCacheConfigurationService");
    const consumer = { ...owner, channels: {}, engines: {} };
    await consumer.loadCacheConfiguration();
    assert.strictEqual(consumer.channels.profile.auth.engine, "redis");
    assert.strictEqual(consumer.channels.profile.auth.enabled, true);
    assert.strictEqual(consumer.channels.profile.auth.fallback, false);
    assert.strictEqual(consumer.channels.profile.rateLimit.engine, "redis");
    assert.strictEqual(consumer.channels.profile.rateLimit.enabled, true);
    assert.strictEqual(consumer.channels.profile.rateLimit.fallback, false);
    assert.strictEqual(consumer.channels.profile.rateLimit.events, undefined,
      "Rate-limit expiry must not inherit authentication token events");
    assert.strictEqual(resolved.cache.default.engines.redis.enabled, null,
      "Profile keeps the provider's neutral deployment setting");
    assert.strictEqual(consumer.engines.profile.redis.enabled, true,
      "Required authentication and rate-limit channels select neutral Redis");
    resolved.cache.default.engines.redis.enabled = false;
    await consumer.loadCacheConfiguration();
    assert.strictEqual(consumer.engines.profile.redis.enabled, false,
      "An explicit provider denial takes precedence over required channels");
    resolved.cache.profile.channels.auth.ttl = 75;
    await consumer.loadCacheConfiguration();
    assert.strictEqual(
      consumer.channels.profile.auth.ttl,
      75,
      "Later module channel overrides remain effective",
    );
    assert.strictEqual(
      resolved.cache.auth.channels.auth.ttl,
      0,
      "Profile overrides must not mutate nAuth defaults",
    );
  } finally {
    global.CONFIG = previousConfig;
    global.NODICS = previousNodics;
    global._ = previousLodash;
  }

  resetCalls();
  const employeeResult = await service.authenticateEmployee({
    entCode: "electronics",
    loginId: "employee@example.com",
    password: "correct-password",
  });
  assert.strictEqual(employeeResult.code, "SUC_AUTH_00001");
  assert.strictEqual(
    employeeResult.result.authToken,
    "access-token-employee@example.com",
  );
  assert(
    employeeResult.result.refreshToken,
    "Employee authentication must return a refresh token",
  );
  assert.deepStrictEqual(
    lookups.slice(0, 3).map((item) => item.service),
    ["enterprise", "employeeLogin", "userState"],
  );
  assert.deepStrictEqual(lookups[1].request, {
    tenant: "tenantA",
    loginId: "employee@example.com",
    options: { recursive: false, skipItemCache: true },
  });
  assert.strictEqual(stateSaves[0].tenant, "tenantA");
  assert.deepStrictEqual(stateSaves[0].authData, {
    isSystem: true,
    userGroups: ["serviceAccountUserGroup"],
    permissions: [],
  });
  assert.strictEqual(stateSaves[0].model.attempts, 0);
  assert.strictEqual(tokenAdds[0].moduleName, "profile");
  assert.strictEqual(tokenAdds[0].isExpirable, true);
  assert.strictEqual(tokenAdds[0].value.loginId, "employee@example.com");
  assert.strictEqual(tokenAdds[0].value.type, "Employee");
  assert.strictEqual(tokenAdds[0].value.authVersion, 3);
  assert.strictEqual(tokenAdds[0].value.authorizationPolicyVersion, 7);
  assert.strictEqual(
    SERVICE.DefaultAuthSecurityService.getAuthorizationPolicyVersion(),
    7,
  );
  assert.strictEqual(
    SERVICE.DefaultAuthSecurityService.validateAuthorizationPolicy(
      tokenAdds[0].value,
    ),
    true,
  );
  assert.deepStrictEqual(tokenAdds[0].value.userGroups, ["employeeUserGroup"]);
  assert.deepStrictEqual(tokenAdds[0].value.permissions, [
    "profile.employee.read",
  ]);
  assert.strictEqual(tokenAdds[0].ttl, 900);
  assert.strictEqual(generatedTokens[0].tenant, "tenantA");
  assert.strictEqual(generatedTokens[0].loginId, "employee@example.com");
  assert.strictEqual(generatedTokens[0].authorizationPolicyVersion, 7);
  assert.deepStrictEqual(generatedTokens[0].permissions, [
    "profile.employee.read",
  ]);
  assert.deepStrictEqual(stampRegistrations[0], {
    tenant: "tenantA",
    principalId: "employee@example.com",
    version: 3,
  });
  assert.strictEqual(auditEvents[0].eventType, "password.authentication");
  assert.strictEqual(auditEvents[0].outcome, "success");

  resetCalls();
  const customerResult = await service.authenticateCustomer({
    entCode: "electronics",
    loginId: "customer@example.com",
    password: "customer-password",
  });
  assert.strictEqual(customerResult.code, "SUC_AUTH_00001");
  assert.strictEqual(
    customerResult.result.authToken,
    "access-token-customer@example.com",
  );
  assert.deepStrictEqual(
    lookups.slice(0, 3).map((item) => item.service),
    ["enterprise", "customerLogin", "userState"],
  );
  assert.strictEqual(tokenAdds[0].value.type, "Customer");
  assert.strictEqual(tokenAdds[0].value.authorizationPolicyVersion, 7);
  assert.strictEqual(generatedTokens[0].authorizationPolicyVersion, 7);
  assert.deepStrictEqual(tokenAdds[0].value.userGroups, ["customerUserGroup"]);
  assert.deepStrictEqual(tokenAdds[0].value.permissions, [
    "profile.customer.read",
  ]);

  const currentSession = { ...tokenAdds[0].value };
  configValues.authSecurity.authorizationPolicy.version = 8;
  resetCalls();
  assert.throws(
    () =>
      SERVICE.DefaultAuthSecurityService.validateAuthorizationPolicy(
        currentSession,
      ),
    (error) => error.code === "ERR_AUTH_00001",
  );
  // The refresh owner intentionally normalizes synchronous policy refusals to its public creation error.
  await assert.rejects(
    () => service.createRefreshToken(currentSession),
    (error) => error.code === "ERR_AUTH_00000",
  );
  assert.strictEqual(
    tokenAdds.length,
    0,
    "Stale policy proof must not write retained refresh state",
  );
  assert.strictEqual(
    generatedTokens.length,
    0,
    "Stale policy proof must not issue access tokens",
  );
  assert.throws(
    () =>
      SERVICE.DefaultAuthSecurityService.validateAuthorizationPolicy({
        ...currentSession,
        authorizationPolicyVersion: undefined,
      }),
    (error) => error.code === "ERR_AUTH_00001",
  );
  configValues.authSecurity.authorizationPolicy.qualified = false;
  assert.throws(
    () => SERVICE.DefaultAuthSecurityService.getAuthorizationPolicyVersion(),
    (error) => error.code === "ERR_AUTH_00001",
  );
  configValues.authSecurity.authorizationPolicy = {
    enabled: true,
    qualified: true,
    version: 7,
  };

  resetCalls();
  const originalReference = employee.password;
  employee.password = "password-ref";
  const referencedPasswordResult = await service.authenticate({
    request: { password: "referenced-password" },
    enterprise,
    person: Object.assign({}, employee, { password: "password-ref" }),
    type: "Employee",
  });
  assert.strictEqual(
    referencedPasswordResult.authToken,
    "access-token-employee@example.com",
  );
  assert.deepStrictEqual(
    lookups.slice(0, 2).map((item) => item.service),
    ["userState", "password"],
  );
  assert.deepStrictEqual(lookups[1].request.query, {
    _id: "password-ref",
  });
  assert.strictEqual(compareCalls[0].stored, "referenced-password");
  employee.password = originalReference;

  resetCalls();
  await assert.rejects(
    () =>
      service.authenticate({
        request: {
          password: "wrong-password",
        },
        enterprise: enterprise,
        person: Object.assign({}, employee, {
          _id: "failed-id",
          loginId: "failed-user",
          password: {
            _id: "failed-password",
            active: true,
            password: "correct-password",
          },
        }),
        type: "Employee",
      }),
    (error) => error.code === "ERR_AUTH_00002",
  );
  assert.strictEqual(stateSaves[0].model.attempts, 2);
  assert.strictEqual(stateSaves[0].authData.isSystem, true);
  assert.strictEqual(stateSaves[0].model.locked, true);
  assert(stateSaves[0].model.lockedTime instanceof Date);
  assert.strictEqual(auditEvents[0].eventType, "password.authentication");
  assert.strictEqual(auditEvents[0].outcome, "failure");
  assert.strictEqual(auditEvents[0].reasonCode, "INVALID_CREDENTIALS");

  resetCalls();
  await assert.rejects(
    () =>
      service.authenticate({
        request: {},
        enterprise: enterprise,
        person: employee,
        type: "Employee",
      }),
    (error) => error.code === "ERR_LIN_00002",
  );
  assert.strictEqual(
    compareCalls.length,
    0,
    "Malformed password requests must not reach bcrypt",
  );

  resetCalls();
  const apiKeyResult = await service.authenticateAPIKey({
    entCode: "electronics",
    apiKey: "client-generated-key-value-1234567890",
  });
  assert.strictEqual(apiKeyResult.tenant, "tenantA");
  assert.strictEqual(apiKeyResult.enterprise.code, "electronics");
  assert.strictEqual(apiKeyResult.person.loginId, "service-account");
  assert.deepStrictEqual(
    lookups.map((item) => item.service),
    ["enterprise", "employeeApiKey"],
  );
  assert.deepStrictEqual(lookups[1].request, {
    tenant: "tenantA",
    apiKey: "client-generated-key-value-1234567890",
  });
  assert.strictEqual(auditEvents[0].eventType, "api_key.authentication");
  assert.strictEqual(auditEvents[0].outcome, "success");
  assert.strictEqual(auditEvents[0].principalId, "service-account");

  console.log("Profile authentication service contract validated");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
