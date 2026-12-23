/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module product/test/productBundlePublication
 * @description Composes automatic bundle policy with actual nPublish transitions and isolated
 *   immutable-source/target I/O.
 * @layer test
 * @owner product
 * @override Extend the product test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test'), assert = require('node:assert/strict'), crypto = require('node:crypto');
const automatic = require('../src/service/defaultProductBundlePublicationService');
const governed = require('../src/service/defaultProductGovernedPublicationService');
const lifecycle = require('../../../../../../nodics.foundation/modules/nPublish/src/service/defaultPublicationLifecycleService');
const publishDefaults = require('../../../../../../nodics.foundation/modules/nPublish/config/properties');
const productDefaults = require('../config/properties');
const authoring = require('../src/service/defaultProductListingAuthoringService');
const workflow = require('../../../../../../nodics.foundation/modules/nPublish/src/service/defaultPublicationApprovalWorkflowService');
const { receiverFixture } = require('../../../../../test/helpers/policyRuntimeEnterprise');
const clone = structuredClone;

test('listing windows use effective Product date validation and preserve strict UTC semantics', () => {
  const authoring = require('../src/service/defaultProductListingAuthoringService');
  const seen = [];
  const effective = { ...authoring, listingDate(value) {
    seen.push(value);
    return authoring.listingDate.call(this, value);
  } };
  assert.deepEqual(effective.listingTerms({ listingWindow: {
    startsAt: '2028-02-29T00:00:00Z', endsAt: '',
  } }).listingWindow, { startsAt: '2028-02-29T00:00:00.000Z', endsAt: null });
  assert.deepEqual(seen, ['2028-02-29T00:00:00Z', '']);
  for (const value of [undefined, 0, '2026-02-30T00:00:00Z', '2026-01-01T00:00:00+00:00']) {
    assert.throws(() => authoring.listingDate(value), /Listing dates/);
  }
  assert.equal(authoring.listingDate(null), null);
  assert.throws(() => effective.listingTerms({ listingWindow: {
    startsAt: '2026-01-02T00:00:00Z', endsAt: '2026-01-01T00:00:00Z',
  } }), /end must follow/);
  effective.listingDate = () => { throw Error('Stricter effective date policy'); };
  assert.throws(() => effective.listingTerms({ listingWindow: { startsAt: null, endsAt: null } }),
    /Stricter effective date policy/);
});

function fixture(t) {
  const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS, SERVICE: global.SERVICE, CLASSES: global.CLASSES };
  t.after(() => Object.assign(global, previous));
  const productPolicy = clone(productDefaults.product), publishPolicy = clone(publishDefaults.publish);
  productPolicy.marketplaceAuthoring.bundlePublication.enabled = true;
  productPolicy.marketplaceAuthoring.catalogVersion = 'catalog';
  publishPolicy.providers.repositoryProvider = 'Repository';
  publishPolicy.providers.domainAdapters = { product: 'Adapter' };
  publishPolicy.providers.versionProviders = { product: 'Version' };
  const code = 'bundle-operation:' + 'a'.repeat(64), manifestCode = 'bundle:' + 'b'.repeat(64);
  const productCode = 'LISTING_' + crypto.createHash('sha256').update('t:digitalCore:' + manifestCode + ':' + code).digest('hex').slice(0, 24).toUpperCase();
  const proof = { confirmed: true, tenant: 't', enterpriseCode: 'market', operationCode: code, ownerRef: { module: 'profile', schema: 'customer', code: 'seller' },
    termsDigest: 'c'.repeat(64), terms: { name: 'Bundle', storeCode: 'store', saleMode: 'AUCTION', amount: '10', currency: 'POINTS',
      startsAt: null, endsAt: null, categoryCodes: [] }, manifest: { code: manifestCode, revision: 0, digest: 'd'.repeat(64) },
    product: { productCode, variantCode: productCode + '_VARIANT', sku: productCode + '_SKU', versionId: 0, catalogVersion: 'catalog' },
    price: { confirmed: true, operationCode: code, productCode, variantCode: productCode + '_VARIANT', amount: '10', currency: 'POINTS', storeCode: 'store', receiptCode: 'price' },
    release: null };
  const approval = { entries: [] };
  const productApprovals = { product: { automaticBundlePublication: () => {
    if (approval.revoked) throw new CLASSES.NodicsError("ERR_AUTH_00003");
    return approval.entries;
  } } };
  let record, current = { tenant: 't', enterpriseCode: 'market', code: productCode, versionId: 0, catalogVersion: 'catalog' },
    activated = false, badReceipt = false, loseActivation = false, loseWithdrawal = false;
  const keys = [], rows = new Map([[0, clone(current)]]), scope = { tenant: 't', productCode, storeCode: 'store' };
  const manifest = () => ({ version: 'immutable-version', scope, root: clone(current), references: [] });
  global.CONFIG = { get: key => key === 'product' ? productPolicy : key === 'publish' ? publishPolicy :
    key === 'runtimeRole' ? { publication: 'STAGED' } : undefined };
  global.NODICS = { getInternalAuthToken: () => 'runtime' };
  global.CLASSES = { NodicsError: class extends Error { constructor(code, text) { super(text); this.code = code; } } };
  const request = { tenant: 't', authData: { tenant: 't', entCode: 'market', principalType: 'service', tokenType: 'service',
    serviceId: 'runtime-service', runtimeInstanceId: 'instance-a',
    runtimeScope: { projectCode: 'project-a', environmentCode: 'local', serverCode: 'commerce',
      instanceCode: 'instance-a', assignmentCode: 'assignment-a' }, permissions: ['commerce.product.publish', 'commerce.product.read'] },
    payload: { operationCode: code, storeCode: 'store' } };
  global.SERVICE = { DefaultProductBundlePublicationService: automatic, DefaultProductGovernedPublicationService: governed,
    DefaultPublicationLifecycleService: lifecycle,
    DefaultPublicationApprovalWorkflowService: workflow,
    DefaultRuntimeReceiverApprovalService: receiverFixture({}, {}, productApprovals),
    DefaultServiceTokenService: { requireRuntimePrincipal: r => r.authData },
    DefaultLoggerService: { hasPrivateCaptureProtection: () => true },
    DefaultProductListingAuthoringService: {
      runtimeScope: authoring.runtimeScope,
      requestState: authoring.requestState, listingTerms: authoring.listingTerms, listingDate: authoring.listingDate,
      storeContext: async () => ({ contractVersion: 1, tenant: 't', store: {
        code: 'store', enterpriseCode: 'market', active: true, status: 'ACTIVE', revision: 1 } }),
    },
    DefaultDeploymentModuleOwnershipService: {
      staticModuleReceiver(moduleName, authority) {
        assert.equal(moduleName, 'digitalCore');
        assert.deepEqual(authority, { publication: 'OPERATIONAL' });
        return { connectionName: 'commerce', environment: 'environment', server: 'commerceOwner',
          runtimeRole: { publication: 'OPERATIONAL' } };
      },
    },
    DefaultModuleService: { invokeModule: async call => {
      assert.equal(call.connectionName, 'commerce');
      assert.deepEqual(call.targetAuthority, { publication: 'OPERATIONAL', environment: 'environment', server: 'commerceOwner' });
      assert.deepEqual(call.secureTransport, { required: true });
      return { data: clone(proof) };
    } },
    DefaultProductPublicationGraphService: {
      hash: value => JSON.stringify(value), publisherScope: r => automatic.admission(r).scope,
      read: async (_, ref) => clone(rows.get(ref.versionId)), current: async () => [clone(current)],
      captureReferences: async () => ({ storeCode: 'store' }),
      sealRoot: async (_, __, version, references) => { current = { ...current, versionId: version + 1, publicationReferences: references }; rows.set(current.versionId, clone(current)); },
      resolve: async () => manifest(),
    },
    Repository: {
      get: async () => record && clone(record),
      create: async value => { record ||= clone(value); return clone(record); }, appendAudit: async () => {},
      transitionWithAudit: async (_, expected, patch, audit) => {
        assert.equal(record.revision, expected); record = { ...record, ...clone(patch), revision: expected + 1,
          auditTrail: [...record.auditTrail, { ...clone(audit), revision: expected + 1 }] }; return clone(record);
      },
    },
    Adapter: { resolveDependencies: async () => [], validate: async () => ({ valid: true, manifestVersion: 'immutable-version' }) },
  };
  const receipt = publication => ({ committed: true, operationKey: publication.activationOperation.key,
    publicationCode: publication.code, sourceVersion: publication.sourceVersion, targetVersion: 'immutable-version', previousOnlineVersion: null });
  const provider = { targetReceiptContract: 'v1', assertStaged() {}, getVersion: async () => manifest(),
    getOnlineVersion: async () => activated ? 'immutable-version' : null,
    activate: async publication => {
      keys.push(publication.activationOperation.key); activated = true;
      if (loseActivation) { loseActivation = false; throw Error('Activation acknowledgement lost'); }
      return { version: 'immutable-version', receipt: receipt(publication) };
    },
    reconcile: async publication => ({ version: badReceipt ? 'foreign' : 'immutable-version', receipt: receipt(publication) }),
    operationKey: () => 'withdraw-original',
    withdraw: async () => { activated = false; if (loseWithdrawal) { loseWithdrawal = false; throw Error('Withdrawal acknowledgement lost'); }
      return { activeVersion: null, receipt: { committed: true } }; },
    transport: () => ({ getStatus: async () => ({ version: activated ? 'immutable-version' : null,
      receipt: { committed: true, operationKey: 'withdraw-original', publicationCode: code, operation: 'WITHDRAW' } }) }),
  };
  SERVICE.Version = provider; SERVICE.DefaultProductPublicationVersionProviderService = provider;
  return { request, proof, keys, publishPolicy, productPolicy, approval, productApprovals, record: () => record, badReceipt: value => { badReceipt = value; },
    loseActivation: () => { loseActivation = true; }, loseWithdrawal: () => { loseWithdrawal = true; } };
}

test('configured Digital source requires verified HTTPS and refuses redirects for the exact signed tenant', async t => {
  const f = fixture(t), source = f.productPolicy.marketplaceAuthoring.bundlePublication.source;
  source.connectionName = 'explicitDigitalOwner';
  const expectedAuthority = { publication: 'OPERATIONAL', server: 'digitalOwner' };
  source.targetAuthority = expectedAuthority;
  source.apiVersion = 'v2';
  source.request = { ignored: true };
  const transport = require('../../../../../../nodics.foundation/modules/nService/src/service/module/defaultModuleService');
  SERVICE.DefaultModuleService.invokeModule = async call => {
    assert.equal(call.connectionName, source.connectionName);
    assert.equal(call.maxAttempts, 1);
    assert.equal(call.apiVersion, 'v2');
    assert.equal(call.request, undefined);
    assert.deepEqual(call.targetAuthority, expectedAuthority);
    assert.deepEqual(call.header, { Authorization: 'Bearer runtime', tenant: f.request.tenant });
    assert.deepEqual(call.requestBody, f.request.payload);
    assert.deepEqual(call.secureTransport, { required: true });
    assert.equal(call.followRedirects, false);
    assert.equal(call.rejectUnauthorized, true);
    transport.assertSecureTransport({ ...call, uri: 'https://digital.example.test/' });
    assert.throws(() => transport.assertSecureTransport({ ...call, uri: 'http://127.0.0.1/' }), { code: 'ERR_AUTH_00001' });
    return { data: clone(f.proof) };
  };
  assert.deepEqual(await automatic.source(f.request, f.request.payload), f.proof);
  for (const envelope of [{ failed: true, data: f.proof }, { data: f.proof, result: f.proof }]) {
    SERVICE.DefaultModuleService.invokeModule = async () => envelope;
    await assert.rejects(automatic.source(f.request, f.request.payload), /evidence failed/);
  }
  let unexpected = 0;
  SERVICE.DefaultModuleService.invokeModule = async () => { unexpected++; };
  for (const change of [{apiVersion: 'unreviewed/route'}, {connectionName:'default'}, {maxAttempts:2}]) {
    const original = clone(source);
    Object.assign(source,change);
    await assert.rejects(automatic.source(f.request, f.request.payload), /not configured/);
    for (const key of Object.keys(change)) {
      if (Object.hasOwn(original,key)) source[key]=original[key];
      else delete source[key];
    }
  }
  assert.equal(unexpected, 0);
});

test('Store-owned catalogue must match the retained receipt and exact original Product root', async t => {
  const f = fixture(t);
  delete f.productPolicy.marketplaceAuthoring.catalogVersion;
  const author = SERVICE.DefaultProductListingAuthoringService;
  const readStore = author.storeContext;
  author.storeContext = async r => ({ ...await readStore(r), authoring: { catalogVersion: 'catalog', locales: ['en'] } });
  f.proof.product.catalogVersion = 'foreign';
  await assert.rejects(automatic.execute(f.request, 'publish'), /authoring receipt/);
  assert.equal(f.record(), undefined);

  f.proof.product.catalogVersion = 'catalog';
  const graph = SERVICE.DefaultProductPublicationGraphService, read = graph.read;
  graph.read = async (...args) => ({ ...await read(...args), catalogVersion: 'foreign' });
  await assert.rejects(automatic.execute(f.request, 'publish'), /catalogue is unconfirmed/);
  assert.equal(f.record(), undefined);
  graph.read = read;
  assert.equal((await automatic.execute(f.request, 'publish')).status, 'ONLINE');
});

test('automatic publication uses real nPublish audit and exact activation without a human approval task', async t => {
  const f = fixture(t), result = await automatic.execute(f.request, 'publish');
  assert.equal(result.status, 'ONLINE'); assert.equal(f.record().state, 'ONLINE');
  const approved = f.record().auditTrail.find(row => row.toState === 'APPROVED');
  assert.equal(approved.details.automatic.policy, 'HELD_BUNDLE_LISTING');
  assert.equal(approved.details.automatic.termsDigest, f.proof.termsDigest);
  assert.equal(f.record().workflowRef, undefined);
  assert.equal((await automatic.execute(f.request, 'inspect')).receiptCode, result.receiptCode);
  f.badReceipt(true); await assert.rejects(automatic.execute(f.request, 'inspect'), /activation is unconfirmed/);
});
test('lost activation retries the original immutable operation and withdrawal uncertainty retains its fence', async t => {
  const f = fixture(t); f.loseActivation();
  await assert.rejects(automatic.execute(f.request, 'publish'), /acknowledgement lost/);
  assert.equal(f.record().state, 'FAILED');
  await automatic.execute(f.request, 'publish'); assert.equal(new Set(f.keys).size, 1);
  f.proof.release = { roundCode: 'round', idempotencyKey: 'round:listing-release' }; f.loseWithdrawal();
  await assert.rejects(automatic.execute(f.request, 'withdraw'), /acknowledgement lost/);
  assert.equal(f.record().state, 'WITHDRAWING');
  assert.equal((await automatic.execute(f.request, 'withdraw')).status, 'WITHDRAWN');
});
test('first use requires the exact adopted phase and scope without a deployment switch', async t => {
  const f = fixture(t);
  f.productPolicy.marketplaceAuthoring.bundlePublication.enabled = null;
  const exact = { ...f.request.authData.runtimeScope, tenant: 't', principalEnterpriseCode: 'market',
    serviceId: 'runtime-service', enterpriseCode: 'market', storeCode: 'store', catalogVersion: 'catalog', phase: 'publish' };
  for (const entries of [[], [{ ...exact, phase: 'prepare' }], [{ ...exact, storeCode: 'other' }],
    [{ ...exact, catalogVersion: 'other' }], [{ ...exact, assignmentCode: 'other' }], [exact, exact]]) {
    f.approval.entries = entries;
    await assert.rejects(automatic.execute(f.request, 'publish'), /approval is unavailable/);
    assert.equal(f.record(), undefined);
  }
  f.approval.entries = [exact];
  assert.equal((await automatic.execute(f.request, 'publish')).status, 'ONLINE');
  await assert.rejects(automatic.execute(f.request, 'inspect'), /approval is unavailable/);
  f.approval.entries = [exact, { ...exact, phase: 'inspect' }];
  assert.equal((await automatic.execute(f.request, 'inspect')).status, 'ONLINE');
  f.productPolicy.marketplaceAuthoring.bundlePublication.enabled = false;
  await assert.rejects(automatic.execute(f.request, 'inspect'), /not configured/);
});

test('an adopted Product approval supersedes compatibility and revocation stops before graph mutation', async t => {
  const f = fixture(t);
  const exact = { ...f.request.authData.runtimeScope, tenant: 't', principalEnterpriseCode: 'market',
    serviceId: 'runtime-service', enterpriseCode: 'market', storeCode: 'store', catalogVersion: 'catalog', phase: 'publish' };
  f.approval.entries = [{ ...exact, principalEnterpriseCode: 'foreign' }];
  await assert.rejects(automatic.execute(f.request, 'publish'), /approval is unavailable/);
  f.approval.entries = [exact];
  const author = SERVICE.DefaultProductListingAuthoringService, store = author.storeContext;
  author.storeContext = async request => {
    const result = await store(request);
    f.approval.revoked = true;
    return result;
  };
  await assert.rejects(automatic.execute(f.request, 'publish'), { code: 'ERR_AUTH_00003' });
  assert.equal(f.record(), undefined);
});

test('missing original Pricing proof cannot approve or activate', async t => {
  const f = fixture(t); f.proof.price.amount = '11';
  await assert.rejects(automatic.execute(f.request, 'publish'), /Pricing/);
  assert.equal(f.record(), undefined);
});

test('selected Store Enterprise publishes under unchanged deployment identity through real runtimeScope and nPublish', async t => {
  const f = fixture(t);
  f.request.authData.entCode = 'deployment';
  f.request.authData.enterpriseCode = 'deployment';
  f.request.enterpriseCode = 'deployment';
  SERVICE.DefaultRuntimeReceiverApprovalService = receiverFixture({ entries: ['market'] }, {}, f.productApprovals);
  const original = clone(f.request);
  SERVICE.DefaultProductListingAuthoringService.create = async r => {
    assert.deepEqual(automatic.admission(r).scope, { tenant: 't', enterpriseCode: 'market' });
    assert.deepEqual(r.authData, original.authData);
    assert.equal(r.enterpriseCode, 'deployment');
    return clone(f.proof.product);
  };
  await automatic.execute(f.request, 'prepare');
  assert.equal((await automatic.execute(f.request, 'publish')).status, 'ONLINE');
  assert.equal(f.record().enterpriseCode, 'market');
  assert.deepEqual(f.request, original);
});

test('unselected cross-Enterprise automatic publication refuses before authoring', async t => {
  const f = fixture(t);
  f.request.authData.entCode = 'deployment';
  for (const [adoption, code] of [[{}, 'ERR_AUTH_00003'], [{ entries: ['market'], revoked: true }, 'ERR_AUTH_00003'],
    [{ entries: ['other'] }, 'ERR_PUB_00004']]) {
    SERVICE.DefaultRuntimeReceiverApprovalService = receiverFixture(adoption, {}, f.productApprovals);
    await assert.rejects(automatic.execute(f.request, 'publish'), { code });
    assert.equal(f.record(), undefined);
  }
});

test('Store tenant and independent Digital business scope must match before publication', async t => {
  const f = fixture(t);
  f.proof.enterpriseCode = 'other';
  await assert.rejects(automatic.execute(f.request, 'publish'), /Store placement/);
  f.proof.enterpriseCode = 'market';
  const placement = SERVICE.DefaultProductListingAuthoringService.storeContext;
  SERVICE.DefaultProductListingAuthoringService.storeContext = async r => ({ ...await placement(r), tenant: 'foreign' });
  await assert.rejects(automatic.execute(f.request, 'publish'), /Store placement/);
  assert.equal(f.record(), undefined);
});

test('Product refuses signed alias and deployment selection drift across Store proof', async t => {
  const f = fixture(t), author = SERVICE.DefaultProductListingAuthoringService;
  f.request.authData.entCode = 'deployment';
  SERVICE.DefaultRuntimeReceiverApprovalService = receiverFixture({ entries: ['market'] }, {}, f.productApprovals);
  f.publishPolicy.approvalWorkflow.runtimeEnterpriseScope = { enabled: true };
  f.request.enterpriseCode = 'market';
  await assert.rejects(automatic.execute(f.request, 'publish'), /Scoped Product/);
  delete f.request.enterpriseCode;
  const placement = author.storeContext;
  author.storeContext = async r => { const value = await placement(r); r.authData.enterpriseCode = 'market'; return value; };
  await assert.rejects(automatic.execute(f.request, 'publish'), /Scoped Product/);
  delete f.request.authData.enterpriseCode;
  author.storeContext = async r => { const value = await placement(r);
    f.publishPolicy.approvalWorkflow.runtimeEnterpriseScope.enabled = false; return value; };
  await assert.rejects(automatic.execute(f.request, 'publish'), /command changed/);
  assert.equal(f.record(), undefined);
});

test('Product authoring and automatic publication honor the original tenant policy through proof readback', async t => {
  const f = fixture(t), get = CONFIG.get;
  const original = clone(f.productPolicy);
  const dedicated = clone(original);
  dedicated.marketplaceAuthoring.bundlePublication.enabled = false;
  dedicated.marketplaceAuthoring.enabled = false;
  CONFIG.get = (key, tenant) => key === 'product' && tenant === f.request.tenant ? dedicated : get(key, tenant);
  const author = require('../src/service/defaultProductListingAuthoringService');
  assert.equal(author.authoringAvailable(author.authoringSettings(f.request.tenant)), false);
  await assert.rejects(automatic.execute(f.request,'prepare'), /not configured/);
  dedicated.marketplaceAuthoring.bundlePublication.enabled = true;
  SERVICE.DefaultModuleService.invokeModule = async call => {
    assert.equal(call.tenant, f.request.tenant);
    dedicated.marketplaceAuthoring.bundlePublication.enabled = false;
    return {data:clone(f.proof)};
  };
  await assert.rejects(automatic.source(f.request,f.request.payload), /not configured/);
});
