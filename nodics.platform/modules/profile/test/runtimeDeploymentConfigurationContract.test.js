/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/runtimeDeploymentConfigurationContract
 * @description Verifies explicit deployment selection and remote-only ceilings without provider access,
 *   credentials or persistence.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const { test, beforeEach, afterEach } = require("node:test");
const bootstrap = require("../src/service/identity/defaultMandatoryIdentityBootstrapService");
const provisioning = require("../src/service/enterprise/defaultEnterpriseTenantProvisioningService");
const authDefaults = require("../../../../nodics.foundation/modules/nAuth/config/properties");
const profileDefaults = require("../config/properties");
let previous, runtimeKey;

beforeEach(() => {
  previous = Object.fromEntries(["CONFIG", "SERVICE", "NODICS", "CLASSES"].map(key => [key, global[key]]));
  runtimeKey = process.env.NODICS_RUNTIME_API_KEY;
  delete process.env.NODICS_RUNTIME_API_KEY;
});
afterEach(() => {
  for (const [key, value] of Object.entries(previous)) {
    if (value === undefined) delete global[key];
    else global[key] = value;
  }
  if (runtimeKey === undefined) delete process.env.NODICS_RUNTIME_API_KEY;
  else process.env.NODICS_RUNTIME_API_KEY = runtimeKey;
});

function fixture() {
  const state = {
    selected: true,
    environmentClass: "LOCAL",
    apiKey: "fictional-proof-for-memory-fixture-only-32-characters",
    resolved: {
      modules: ["profile"],
      properties: {
        runtimeIdentity: { instanceCode: "worker-1", remoteModules: ["commsApi"] },
        profile: { tenantProvisioning: {
          runtimeDeploymentBootstrapEnabled: profileDefaults.profile.tenantProvisioning.runtimeDeploymentBootstrapEnabled,
          runtimeRemoteModuleExtensions: ["commsApi"],
        } },
      },
    },
  };
  global.CONFIG = { get: key => ({
    profile: { tenantProvisioning: { runtimeDeploymentBootstrapEnabled: state.selected } },
    identityGovernance: state.retiredGovernance,
    environment: { class: state.environmentClass },
    defaultAuthDetail: { apiKey: state.apiKey },
    bootstrapIdentity: { adminPassword: "fictional-password-never-installed" },
  })[key] };
  global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
  global.NODICS = { getEnvironmentName: () => "fixture.project", getSelectedEnvironmentName: () => "reviewA" };
  global.SERVICE = { DefaultMandatoryIdentityBootstrapService: {
    ...bootstrap,
    getProjectRoot: () => "/fictional/project",
    readResolvedRuntimeDeployment: coordinates => {
      assert.deepEqual(coordinates, { projectRoot: "/fictional/project", environmentCode: "reviewA", serverCode: "workerServer" });
      return state.resolved;
    },
  } };
  return {
    state,
    scope: { projectCode: "fixture.project", environmentCode: "reviewA", serverCode: "workerServer",
      instanceCode: "worker-1", modules: ["profile", "commsApi"] },
    originalModules: Object.freeze(["profile"]),
  };
}

test("Profile owns the deployment bootstrap default without a retired-key fallback", () => {
  assert.equal(Object.hasOwn(authDefaults.identityGovernance.migration || {}, "runtimeDeploymentBootstrapEnabled"), false);
  assert.equal(Object.hasOwn(profileDefaults.identityGovernance.migration || {}, "runtimeDeploymentBootstrapEnabled"), false);
  assert.equal(profileDefaults.profile.tenantProvisioning.runtimeDeploymentBootstrapEnabled, true);
  assert.equal(Object.hasOwn(authDefaults.identityGovernance.migration || {}, "localRuntimeDeploymentGrantPermissions"), false);
  assert.equal(Object.hasOwn(profileDefaults, "profileTenantProvisioning"), false);
  assert.deepEqual(profileDefaults.profile.tenantProvisioning.runtimeRemoteModuleExtensions, []);
  assert.equal(Object.hasOwn(profileDefaults.profile.tenantProvisioning, "localRuntimeRemoteModuleExtensions"), false);
});

for (const selection of [undefined, false, "true", 1, null]) {
  test("deployment bootstrap refuses a non-Boolean-true selection: " + String(selection), () => {
    const f = fixture(); f.state.selected = selection;
    assert.equal(bootstrap.isRuntimeDeploymentBootstrapEnabled(), false);
  });
}

test("explicit generic selection still requires an existing private proof", () => {
  const f = fixture();
  for (const key of [undefined, "", "short", 42]) {
    f.state.apiKey = key;
    assert.equal(bootstrap.isRuntimeDeploymentBootstrapEnabled(), false);
  }
});

test("the former identity-governance path has no local bootstrap authority", () => {
  const { state } = fixture();
  state.retiredGovernance = { migration: { runtimeDeploymentBootstrapEnabled: true } };
  state.selected = undefined;
  assert.equal(bootstrap.isRuntimeDeploymentBootstrapEnabled(), false);
  state.selected = false;
  assert.equal(bootstrap.isRuntimeDeploymentBootstrapEnabled(), false);
});

test("generic grant formatter preserves existing persisted runtime identities", () => {
  assert.equal(bootstrap.runtimeDeploymentGrantCode("kickoffLocal", "commerceStagedServer"), "kickoff-local-commerce-staged-runtime-deployment");
  assert.equal(bootstrap.runtimeDeploymentGrantCode("reviewA", "workerServer"), "review-a-worker-runtime-deployment");
});

test("explicit remote-only deployment adoption preserves the original module ceiling", () => {
  const f = fixture(), before = JSON.stringify(f.originalModules);
  provisioning.assertRuntimeRemoteModuleExtensions(f.scope, f.originalModules);
  assert.equal(JSON.stringify(f.originalModules), before);
  assert.deepEqual(f.scope.modules, ["profile", "commsApi"]);
});

for (const [name, change] of [
  ["current selection disabled", f => { f.state.selected = false; }],
  ["target selection disabled", f => { f.state.resolved.properties.profile.tenantProvisioning.runtimeDeploymentBootstrapEnabled = false; }],
  ["target selection missing", f => { delete f.state.resolved.properties.profile.tenantProvisioning.runtimeDeploymentBootstrapEnabled; }],
  ["target selection malformed", f => { f.state.resolved.properties.profile.tenantProvisioning.runtimeDeploymentBootstrapEnabled = "true"; }],
  ["target selection only at the former migration path", f => {
    const props = f.state.resolved.properties;
    delete props.profile.tenantProvisioning.runtimeDeploymentBootstrapEnabled;
    props.identityGovernance = { migration: { runtimeDeploymentBootstrapEnabled: true } };
  }],
  ["retired allowlist only", f => {
    const policy = f.state.resolved.properties.profile.tenantProvisioning;
    delete policy.runtimeRemoteModuleExtensions;
    policy.localRuntimeRemoteModuleExtensions = ["commsApi"];
  }],
  ["former top-level allowlist only", f => {
    const props = f.state.resolved.properties;
    props.profileTenantProvisioning = props.profile.tenantProvisioning;
    delete props.profile.tenantProvisioning;
  }],
  ["adoption absent", f => { f.state.resolved.properties.profile.tenantProvisioning.runtimeRemoteModuleExtensions = []; }],
  ["duplicate adoption", f => { f.state.resolved.properties.profile.tenantProvisioning.runtimeRemoteModuleExtensions = ["commsApi", "commsApi"]; }],
  ["sparse adoption", f => { f.state.resolved.properties.profile.tenantProvisioning.runtimeRemoteModuleExtensions = new Array(1); }],
  ["oversized adoption", f => { f.state.resolved.properties.profile.tenantProvisioning.runtimeRemoteModuleExtensions = Array.from({ length: 513 }, (_, i) => "module" + i); }],
  ["remote declaration absent", f => { f.state.resolved.properties.runtimeIdentity.remoteModules = []; }],
  ["duplicate remote declaration", f => { f.state.resolved.properties.runtimeIdentity.remoteModules = ["commsApi", "commsApi"]; }],
  ["sparse remote declaration", f => { f.state.resolved.properties.runtimeIdentity.remoteModules = new Array(1); }],
  ["sparse active module declaration", f => { f.state.resolved.modules = new Array(1); }],
  ["active module growth", f => { f.state.resolved.modules.push("commsApi"); }],
  ["different replica", f => { f.state.resolved.properties.runtimeIdentity.instanceCode = "worker-2"; }],
  ["different project", f => { f.scope.projectCode = "foreign.project"; }],
  ["different environment", f => { f.scope.environmentCode = "foreignA"; }],
  ["duplicate requested module", f => { f.scope.modules.push("commsApi"); }],
  ["sparse original module ceiling", f => { f.originalModules = new Array(1); }],
  ["sparse requested module", f => { f.scope.modules = new Array(1); }],
  ["unapproved requested module", f => { f.scope.modules.push("anotherModule"); }],
]) {
  test("remote-only deployment adoption refuses " + name + " without changing original evidence", () => {
    const f = fixture(); change(f); const original = JSON.stringify(f.originalModules);
    assert.throws(() => provisioning.assertRuntimeRemoteModuleExtensions(f.scope, f.originalModules), { code: "ERR_PROFILE_TENANT_PROVISIONING_HELD" });
    assert.equal(JSON.stringify(f.originalModules), original);
  });
}

const bindings = require("../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService");
const launchPolicies = [
  [
    "identityGovernance.migration.assessment.enabled",
    "NODICS_IDENTITY_ASSESSMENT_ENABLED"
  ],
  [
    "enterpriseManagement.teamAdministration.enabled",
    "NODICS_INVITATION_WITHDRAWAL_ENABLED"
  ],
  [
    "enterpriseManagement.teamAdministration.serializedWritesQualified",
    "NODICS_TEAM_SERIALIZATION_QUALIFIED"
  ],
  [
    "enterpriseManagement.teamAdministration.invitationWithdrawalQualified",
    "NODICS_INVITATION_WITHDRAWAL_QUALIFIED"
  ],
  [
    "enterpriseManagement.setupContinuation.inspectionQualified",
    "NODICS_ENTERPRISE_SETUP_INSPECTION_QUALIFIED"
  ],
  [
    "enterpriseManagement.setupContinuation.privateGuardsQualified",
    "NODICS_ENTERPRISE_SETUP_PRIVACY_QUALIFIED"
  ],
  [
    "enterpriseManagement.setupContinuation.resumeQualified",
    "NODICS_ENTERPRISE_SETUP_RESUME_QUALIFIED"
  ],
  [
    "enterpriseManagement.registration.enabled",
    "NODICS_ENTERPRISE_ONBOARDING_ENABLED"
  ],
  [
    "enterpriseManagement.registration.inventoryQualified",
    "NODICS_REGISTRATION_INVENTORY_QUALIFIED"
  ],
  [
    "enterpriseManagement.registration.assignmentClaimIndexQualified",
    "NODICS_REGISTRATION_CLAIM_INDEX_QUALIFIED"
  ],
  [
    "enterpriseManagement.accessAssignments.registrationVerification.enabled",
    "NODICS_ENTERPRISE_ONBOARDING_ENABLED"
  ],
  [
    "profileEmployeeRecovery.enabled",
    "NODICS_EMPLOYEE_RECOVERY_ENABLED"
  ],
  [
    "profileEmployeeRecovery.inventoryQualified",
    "NODICS_RECOVERY_INVENTORY_QUALIFIED"
  ],
  [
    "profileEmployeeRecovery.credentialWriteQualified",
    "NODICS_RECOVERY_CREDENTIAL_WRITE_QUALIFIED"
  ]
];

test("Profile launch policies default closed and require independent typed attestations", () => {
  const fields = Object.fromEntries(launchPolicies.map(([path, input]) => [
    input, path.split(".").reduce((value, key) => value[key], profileDefaults),
  ]));
  const resolve = variables => bindings.resolve(fields, {}, { environmentVariables: variables });
  const baseline = Object.fromEntries(Object.keys(fields).map(name => [name, false]));
  assert.deepEqual(resolve({}), baseline);
  for (const name of Object.keys(fields)) {
    assert.deepEqual(resolve({ [name]: "false" }), baseline);
    assert.deepEqual(resolve({ [name]: "true" }), { ...baseline, [name]: true });
    assert.throws(() => resolve({ [name]: "invalid" }), /boolean/i);
  }
  const routing = {
    apiExposure: profileDefaults.apiExposure,
    enterpriseManagement: {
      teamAdministration: { enabled: profileDefaults.enterpriseManagement.teamAdministration.enabled },
    },
    profile: { tenantProvisioning: { enabled: profileDefaults.profile.tenantProvisioning.enabled } },
    profileEmployeeRecovery: { enabled: profileDefaults.profileEmployeeRecovery.enabled },
  };
  const exposureInputs = {
    profileTeam: "NODICS_INVITATION_WITHDRAWAL_ENABLED",
    profileTenantProvisioning: "NODICS_TENANT_PROVISIONING_ENABLED",
    profileEmployeeRecovery: "NODICS_EMPLOYEE_RECOVERY_ENABLED",
  };
  const exposures = (contribution, environmentVariables) => {
    const selected = bindings.resolve(contribution, {}, { environmentVariables });
    return Object.fromEntries(Object.keys(exposureInputs).map(category => [
      category, selected.apiExposure.categories[category].enabled,
    ]));
  };
  const closed = Object.fromEntries(Object.keys(exposureInputs).map(category => [category, false]));
  assert.deepEqual(exposures(routing, {}), closed);
  for (const [category, input] of Object.entries(exposureInputs)) {
    assert.deepEqual(exposures(routing, { [input]: "true" }), { ...closed, [category]: true });
  }
  const narrowed = bindings.merge(routing, { apiExposure: { categories: { profileTeam: { enabled: false } } } });
  assert.deepEqual(exposures(narrowed, { NODICS_INVITATION_WITHDRAWAL_ENABLED: "true" }), closed);
  assert.equal(profileDefaults.enterpriseManagement.memberships.inventoryQualified, false);
});
