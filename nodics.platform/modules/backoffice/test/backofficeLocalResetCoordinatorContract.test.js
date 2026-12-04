/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/BackofficeLocalResetCoordinatorContract
 * @description Checks that the BackOffice reset coordinator preflights every enrolled owner before dispatch.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const coordinator = require("../src/service/operations/defaultBackofficeLocalResetCoordinatorService");
const registry = require("../src/service/registry/defaultBackofficeRegistryService");
const contract = require("../src/service/contract/defaultBackofficeContractService");
const defaults = require("../config/properties").backofficeReset;

class NodicsError extends Error {
  constructor(code, message) { super(message || code); this.code = code; }
}

test("Local reset requires the expected enrolled owners and preflights all of them before dispatch", async () => {
  const service = { ...coordinator };
  const context = { projectCode: "partner", environmentCode: "developerLocal" };
  const environment = { code: context.environmentCode, class: "LOCAL" };
  const policy = { ...defaults, environmentAllowlist: [context.environmentCode] };
  const configuredRoles = { content: "STAGED", peer: "OPERATIONAL", workbench: "OPERATIONAL" };
  const selected = Object.entries(configuredRoles).map(([serverCode, publication]) => ({
    ...context, serverCode, nodeCode: null, instanceCode: serverCode + "-instance", modules: ["system"],
    remoteModules: [], runtimeRole: { code: serverCode.toUpperCase(), publication },
  }));
  const topology = [...selected,
    { ...selected[0], serverCode: "remote", remoteModules: ["system"] },
    { ...selected[0], serverCode: "disabled", instanceCode: "disabled-instance" },
    { ...selected[0], environmentCode: "foreign" }];
  const digest = "a".repeat(64);
  const proof = { scopeDigest: "b".repeat(64), executionDigest: "c".repeat(64) };
  const allLeases = selected.map(item => ({
    moduleName: "system", clientCallable: true, projectCode: item.projectCode, environment: item.environmentCode,
    server: item.serverCode, node: item.nodeCode, instanceId: item.instanceCode, runtimeRole: item.runtimeRole,
    expiresAt: Date.now() + 120000, state: "UP", localReset: { policyDigest: digest },
    endpoint: "http://localhost:4000/nodics/system",
  }));
  let leases = allLeases;
  const requests = [];
  const audits = [];
  let failPreflight;
  let lostAcknowledgement;
  let changeLeaseAfterPreflight;
  let credentialRefreshes = 0;
  global.CLASSES = { NodicsError };
  global.CONFIG = { get: key => ({ backofficeReset: policy, environment })[key] };
  global.NODICS = {
    getEnvironmentName: () => context.projectCode,
    getEnvironmentPath: () => "/partner",
    getSelectedEnvironmentName: () => context.environmentCode,
    getNodicsHome: () => "/framework/nodics.foundation",
    getServerName: () => "workbench",
    getInternalAuthToken: tenant => tenant === "default" && "scoped-service-token",
  };
  global.SERVICE = {
    DefaultDeploymentModuleOwnershipService: { runtimeTopology: () => topology },
    DefaultDeploymentConfigurationProjectionService: {
      readAsync: async ({ projectRoot, environment: environmentCode, server }) => {
        assert.equal(projectRoot, "/partner");
        assert.equal(environmentCode, context.environmentCode);
        const runtime = topology.find(candidate => candidate.serverCode === server);
        return {
          ownershipEvidence: { projectCode: context.projectCode, environment: environmentCode, server,
            runtimeRole: runtime.runtimeRole, registrations: [{ moduleName: "system", ownershipScope: "runtimeLocal", clientCallable: true }] },
          properties: { server, runtimeIdentity: { instanceCode: runtime.instanceCode } },
        };
      },
    },
    DefaultLocalResetProviderService: { describePolicy: ({ server }) => server === "disabled" ? undefined : { policyDigest: digest } },
    DefaultBackofficeRegistryService: {
      localResetLeases: registry.localResetLeases,
      getStore: () => ({ values: async () => leases.map(value => ({ value })) }),
      audit: async event => { audits.push(event); },
    },
    DefaultBackofficeAdministrativeSecurityService: { getAuditContext: request => ({ tenant: request.tenant, correlationId: request.correlationId }) },
    DefaultInternalAuthenticationProviderService: {
      refreshInternalAuthTokens: async () => { credentialRefreshes++; },
    },
    DefaultModuleService: {
      buildRequest: () => { throw new Error("Static fallback is forbidden"); },
      invokeModule: () => { throw new Error("Generic resolution is forbidden"); },
      buildRuntimeRegistryRequest: (options, lease, headers) => ({ options, lease, headers }),
      fetch: async ({ options, lease, headers }) => {
        const { server } = options.targetAuthority;
        assert.equal(lease.server, server);
        assert.equal(options.targetAuthority.environment, context.environmentCode);
        assert.equal(options.targetAuthority.publication, configuredRoles[server]);
        assert.equal(headers.Authorization, "Bearer scoped-service-token");
        assert.equal(options.followRedirects, false);
        assert.equal(options.maxAttempts, 1);
        assert.equal(options.requestBody.target.policyDigest, digest);
        const read = options.apiName.endsWith("/preflight");
        requests.push([server, read ? "preflight" : "execute"]);
        if (read && server === failPreflight) throw new Error("Provider unavailable");
        if (read && server === "workbench" && changeLeaseAfterPreflight) {
          leases = allLeases.map(owner => owner.server === "content" ? { ...owner, endpoint: "http://localhost:5000/nodics/system" } : owner);
        }
        return { result: read ? proof : {
          acknowledged: server !== lostAcknowledgement, executionDigest: options.requestBody.executionDigest,
        } };
      },
    },
  };

  const request = {
    tenant: "default", authData: { tokenType: "access", principalId: "local-admin", tenant: "default" },
    correlationId: "reset-contract",
    localReset: { reason: "qualified Local reset contract", confirmation: defaults.confirmation },
  };
  assert.equal((await service.status()).reason, "LOCAL_RESET_DISABLED");
  await assert.rejects(service.execute(request), { code: "ERR_BOF_00092" });
  policy.enabled = true;
  environment.class = "PRODUCTION";
  await assert.rejects(service.execute(request), { code: "ERR_BOF_00096" });
  environment.class = "LOCAL";
  await assert.rejects(service.execute({ ...request, authData: { ...request.authData, tokenType: "service" } }), { code: "ERR_BOF_00093" });
  await assert.rejects(service.execute({ ...request, localReset: { ...request.localReset, confirmation: "wrong" } }), { code: "ERR_BOF_00094" });
  policy.maximumTargets = 2;
  await assert.rejects(service.execute(request), { code: "ERR_BOF_00090" });
  policy.maximumTargets = defaults.maximumTargets;
  for (const invalid of [
    { expiresAt: Date.now() - 1 }, { projectCode: "other" }, { environment: "other" }, { localReset: undefined },
    { instanceId: "another-instance" }, { runtimeRole: { code: "OTHER", publication: "STAGED" } },
    { localReset: { policyDigest: "d".repeat(64) } },
  ]) {
    leases = [{ ...allLeases[0], ...invalid }, ...allLeases.slice(1)];
    assert.equal((await service.status()).reason, "RESET_PROVIDERS_MISSING");
    await assert.rejects(service.execute(request), { code: "ERR_BOF_00091" });
  }
  assert.equal(credentialRefreshes, 0);
  assert.deepEqual(requests, []);

  leases = allLeases;
  failPreflight = "peer";
  await assert.rejects(service.execute(request), { code: "ERR_BOF_00091" });
  assert.deepEqual(requests.splice(0), [["content", "preflight"], ["peer", "preflight"]]);
  failPreflight = undefined;
  changeLeaseAfterPreflight = true;
  await assert.rejects(service.execute(request), { code: "ERR_BOF_00095" });
  assert.equal(requests.splice(0).filter(([, phase]) => phase === "execute").length, 0);
  changeLeaseAfterPreflight = false;

  leases = allLeases;
  lostAcknowledgement = "peer";
  await assert.rejects(service.execute(request), error => {
    assert.equal(error.code, "ERR_BOF_00095");
    assert.deepEqual(error.metadata.localReset, {
      acknowledged: ["content"], unresolved: ["peer", "workbench"], correlationId: "reset-contract",
    });
    return true;
  });
  assert.deepEqual(requests.splice(0).slice(3), [["content", "execute"], ["peer", "execute"]]);
  assert(audits.some(event => event.outcome === "unresolved" && event.instanceId === "peer-instance"));

  lostAcknowledgement = undefined;
  const receipt = await service.execute(request);
  assert.deepEqual(requests, [
    ["content", "preflight"], ["peer", "preflight"], ["workbench", "preflight"],
    ["content", "execute"], ["peer", "execute"], ["workbench", "execute"],
  ]);
  assert.equal(receipt.acknowledged, true);
  assert.equal(receipt.providerCount, 3);
  assert.equal(receipt.requestedBy, "local-admin");
});

test("registration admits reset evidence only for the callable system owner", () => {
  const registration = {
    moduleName: "system", displayName: "System", canonicalIdentity: "system", instanceId: "owner-instance",
    clientCallable: true, localReset: { policyDigest: "a".repeat(64) },
  };
  assert.equal(contract.validateRegistration(registration), true);
  assert.equal(contract.validateRegistration({ ...registration, clientCallable: false }), false);
  assert.equal(contract.validateRegistration({ ...registration, moduleName: "peer", canonicalIdentity: "peer" }), false);
  assert.equal(contract.validateRegistration({ ...registration, localReset: { ...registration.localReset, extra: true } }), false);
});

test("replicas are coalesced only after both scoped owners pass preflight", async () => {
  const digest = "a".repeat(64);
  const providers = ["nodeA", "nodeB"].map((nodeCode, index) => ({
    target: { serverCode: "content", nodeCode, publication: "STAGED" },
    owner: { endpoint: "http://localhost:" + (4050 + index) + "/nodics/system" },
  }));
  const service = { ...coordinator, invokeProvider: async () => ({ scopeDigest: digest, executionDigest: digest }) };
  assert.equal((await service.preflight(providers, {}, "token")).length, 1);
  providers[1].owner.endpoint = "http://different:4051/nodics/system";
  await assert.rejects(service.preflight(providers, {}, "token"), /replica scope is ambiguous/);
});
