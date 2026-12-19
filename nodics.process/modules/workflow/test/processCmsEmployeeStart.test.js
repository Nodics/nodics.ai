/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module workflow/test/processCmsEmployeeStart
 * @description Verifies the original signed employee and the declared CMS Staged sender on first use, new creation and pinned replay.
 * @layer test
 * @owner workflow
 * @override Keep the exact owner and employee checks on all new starts and preserve the independent reviewer decision.
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const workflow = require('../src/service/operation/defaultProcessPublicationApprovalService');
const lifecycle = require('../src/service/operation/defaultProcessRuntimeLifecycleService');
const authority = require('../../../../nodics.foundation/modules/nService/src/service/authorization/defaultAuthorizationProviderService');
const serviceTokens = require('../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService');
class NodicsError extends Error {
  constructor(...details) {
    super('Owner admission denied');
    this.code = details.at(-1);
  }
}
global.CLASSES = { NodicsError };
global.CONFIG = {};
const secret = crypto.randomBytes(32),
  revoked = new Set();
const placement = {
  projectCode: 'testProject',
  environmentCode: 'qa',
  serverCode: 'contentStaged',
  instanceCode: 'contentStaged.one',
  modules: ['cms'],
  remoteModules: [],
  runtimeRole: { publication: 'STAGED' },
};
const scope = { ...placement, assignmentCode: 'qa-content-staged-runtime-deployment' };
const sender = {
  principalType: 'service',
  tokenType: 'service',
  serviceId: 'sourceRuntime',
  entCode: 'default',
  tenant: 'business',
  runtimeScope: scope,
  runtimeInstanceId: placement.instanceCode,
  modules: ['cms'],
};
const actor = {
  tokenType: 'access',
  principalType: 'human',
  loginId: 'editor-a',
  entCode: 'retailer',
  tenant: 'business',
};
const current = {
  definitionCode: 'cmsPublicationApproval',
  version: 2,
  policy: {
    actorPolicy: {
      enterpriseContextField: 'enterpriseCode',
      requesterContextField: 'requestedBy',
      permission: 'cms.publication.approve',
    },
  },
};
const legacy = {
  definitionCode: current.definitionCode,
  version: 1,
  policy: { taskPermission: 'cms.publication.approve' },
};
let definition,
  instance,
  written = 0,
  installs = 0,
  repairs = 0;
let credentialApproved = true;
function token(claims = actor, key = secret, jti = crypto.randomUUID()) {
  return jwt.sign({ ...claims, jti }, key, {
    algorithm: 'HS256',
    audience: 'local-tests',
    issuer: 'nodics-test',
    expiresIn: '2m',
  });
}
function command(changes = {}) {
  return {
    tenant: 'business',
    authData: sender,
    privateEntry: true,
    httpRequest: { headers: {}, body: {authToken: token()} },
    publicationApproval: {
      publicationCode: 'first-catalogue',
      publicationRevision: 3,
      sourceVersion: 's3',
      enterpriseCode: 'retailer',
      tenantCode: 'business',
      requestedBy: 'editor-a',
      correlationId: 'request-3',
    },
    ...changes,
  };
}
const lifecycleFixture = {
  requireVersion: async (_request, _code, pin) => (pin === 1 ? legacy : current),
  startInstance: async (request) => {
    if (workflow.requiresEmployeeStart(current)) await workflow.assertEmployeeStart(request);
    for (const projection of [request.httpRequest?.body, request.body, request.runtimeOperation]) {
      assert.equal(Object.hasOwn(projection || {}, 'authToken'), false);
    }
    written++;
    return { code: 'SUC_PROCESS_00007', data: { instance: { version: 2 } } };
  },
};
global.SERVICE = {
  DefaultLoggerService: { assertSensitiveRequest: (r) => assert.equal(r.privateEntry, true) },
  DefaultServiceTokenService: serviceTokens,
  DefaultAuthorizationProviderService: authority,
  DefaultAuthSecurityService: {
    getVerifyOptions: () => ({
      algorithms: ['HS256'],
      audience: 'local-tests',
      issuer: 'nodics-test',
    }),
    getJwtSecret: () => secret,
    getSecurityConfiguration: () => ({ jwt: { requireJti: true } }),
    validateAuthorizationContext: async () => credentialApproved,
  },
  DefaultAuthenticationProviderService: { isTokenRevoked: async (id) => revoked.has(id) },
  DefaultPrincipalSecurityStampService: { validate: async () => true },
  DefaultDeploymentModuleOwnershipService: {
    runtimeTopology: () => [placement],
    functionalModulePlacements: () => [
      {
        publication: 'STAGED',
        environment: placement.environmentCode,
        server: placement.serverCode,
      },
    ],
  },
  DefaultProcessInstanceService: { get: async () => ({ code: 'SUC_FIND_00000', result: instance ? [instance] : [] }) },
  DefaultProcessDefinitionService: {
    get: async () => ({ code: 'SUC_FIND_00000', result: definition ? [definition] : [] }),
  },
  DefaultProcessRuntimeLifecycleService: lifecycleFixture,
  DefaultProcessTaskService: {
    get: async () => {
      repairs++;
      return { code: 'SUC_FIND_00000', result: [{ code: 'retained-task', instanceCode: instance.code, status: 'OPEN' }] };
    },
  },
  DefaultModuleRegistrationAgentService: { assertModuleOperational: async () => true },
};
const fixed = Object.assign({}, workflow, {
  ensureDefinition: async () => {
    installs++;
    definition = { code: current.definitionCode };
  },
});
(async () => {
  const invoke = (req) => fixed.withPrivateStartInput(req, () => {
    assert.equal(Object.hasOwn(req.httpRequest.body, 'authToken'), false);
    return fixed.start(req);
  });
  const badSignature = token(actor, crypto.randomBytes(32));
  for (const req of [
    command({ privateEntry: false }),
    command({ httpRequest: { headers: {}, body: {} } }),
    command({ httpRequest: { headers: {}, body: {authToken: badSignature} } }),
    command({ httpRequest: { headers: {accesstoken: 'retired'}, body: {} } }),
    command({ httpRequest: { headers: {accesstoken: 'retired'}, body: {authToken: token()} } }),
    command({ httpRequest: { headers: {}, body: [] } }),
    command({ httpRequest: { headers: {}, body: {authToken: ['malformed']} } }),
    command({ httpRequest: { headers: {}, body: {authToken: 'x'.repeat(32769)} } }),
    command({ httpRequest: { headers: {}, body: {authToken: 'Bearer not-a-native-value'} } }),
    command({ runtimeOperation: {authToken: token()} }),
    ...[
      { tenant: 'other' },
      { entCode: 'other' },
      { loginId: 'other' },
      { principalType: 'service' },
      { isSystem: true },
      { tokenType: 'service' },
    ].map((delta) =>
      command({
        httpRequest: { headers: {}, body: {authToken: token({ ...actor, ...delta })} },
      }),
    ),
    command({ authData: { ...sender, modules: ['workflow'] } }),
    command({ authData: { ...sender, runtimeScope: { ...scope, serverCode: 'other' } } }),
  ]) {
    await assert.rejects(invoke(req));
    assert.equal(installs, 0);
    assert.equal(written, 0);
  }
  placement.runtimeRole.publication = 'ONLINE';
  await assert.rejects(invoke(command()));
  placement.runtimeRole.publication = 'STAGED';
  placement.remoteModules = ['cms'];
  await assert.rejects(invoke(command()));
  placement.remoteModules = [];
  const revokedId = crypto.randomUUID();
  revoked.add(revokedId);
  await assert.rejects(
    invoke(
      command({
        httpRequest: { headers: {}, body: {authToken: token(actor, secret, revokedId)} },
      }),
    ),
  );
  credentialApproved = false;
  await assert.rejects(invoke(command()));
  credentialApproved = true;
  assert.equal(installs, 0);
  assert.equal(written, 0);
  const valid = command();
  const proof = valid.httpRequest.body.authToken;
  valid.body = valid.httpRequest.body;
  await invoke(valid);
  assert.equal(JSON.stringify(valid).includes(proof), false);
  await assert.rejects(fixed.start(valid));

  assert.equal(installs, 1);
  assert.equal(written, 1);
  const facade = Object.assign({}, lifecycle, {
    getTenant: (r) => r.tenant,
    instanceService: () => ({}),
    readOwnedStartRecord: async () => undefined,
    resolveStartVersion: async () => current,
  });
  const generic = {
    ...command(),
    runtimeOperation: {
      definitionCode: current.definitionCode,
      instanceCode: 'generic-start',
      context: command().publicationApproval,
    },
  };
  await assert.rejects(facade.startInstance(generic));
  facade.resolveStartVersion = async () => legacy;
  await assert.rejects(facade.startInstance(generic));
  const official = command();
  instance = {
    code: fixed.instanceCode('first-catalogue', 3),
    definitionCode: current.definitionCode,
    version: 2,
    status: 'WAITING',
    context: official.publicationApproval,
  };
  await assert.rejects(invoke(command({ httpRequest: { headers: {}, body: {} } })));
  assert.equal(repairs, 0);
  const changed = command();
  changed.publicationApproval.sourceVersion = 'different';
  await assert.rejects(invoke(changed));
  assert.equal(repairs, 0);
  assert.equal((await invoke(official)).data.replay, true);
  assert.equal(repairs, 1);
  assert.equal(written, 1);
  instance.version = 1;
  await invoke(command({ httpRequest: { headers: {}, body: {} } }));
  assert.equal(repairs, 2);
  assert.equal(lifecycle.taskDecisionContract(legacy.policy), undefined);
  assert.equal(lifecycle.taskDecisionContract(current.policy).kind, 'APPROVAL');
  console.log(
    'CMS employee start, owner placement, revoked proofs, first use, generic start denial and pinned replay verified',
  );
})().catch((error) => {
  console.error(error.name, error.message);
  process.exitCode = 1;
});
