/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fixture = require('./helpers/secureIssuanceFixture');
const secure = require('../src/service/defaultCouponSecureIssuanceService');
const seller = require('../src/service/defaultCouponSellerAuthorizationService');
const bridge = require('../src/service/defaultPromotionSellerPolicyService');
const publication = require('../src/service/defaultPromotionPublicationService');
const setup = require('../src/service/defaultPromotionSetupContributionService');
const admission = require('../src/service/defaultPromotionBudgetAdmissionService');
const operation = require('../src/service/defaultPromotionOperationService');
const distribution = require('../src/service/defaultPromotionDistributionAdmissionService');
const productDiscovery = require('../../product/src/service/defaultProductDiscoveryService');
const productEnrichment = require('../../product/src/service/defaultProductSearchEnrichmentService');
const digitalCheckout = require('../../../../digitalCommerce/modules/digitalCore/src/service/defaultDigitalCommerceCheckoutService');
const cartPorts = require('../../../../checkout/modules/cart/src/service/defaultCommerceCalculationPortsService');

/**
 * @module promotion/test/promotionSellerPolicyBridgeContract
 * @description Exercises actual issued receipt, issuer consent and canonical activated-policy readers with
 *   isolated generated persistence/Profile ports. Not installed or customer acceptance.
 * @layer test
 * @owner promotion
 * @override Extend the promotion test fixtures and expectations when this owner contract changes.
 */

/** Builds real encrypted owner stock and consent, then installs isolated exact issuer publication records for the real reader. @param {Object} t Test context. @returns {Promise<Object>} Fixture and bounded read-only owner observations. */
async function prepared(t, requirements, expiry = { mode: 'NONE' }) {
    const f = fixture.create(t);
    f.settings.promotion.couponOffers = structuredClone(require('../config/properties').promotion.couponOffers);
    f.settings.promotion.couponIssuerMembership = structuredClone(require('../config/properties').promotion.couponIssuerMembership);
    f.settings.promotion.publication.maxDependencies = require('../config/properties').promotion.publication.maxDependencies;
    f.policy.vendorEnterpriseRef = { ...f.policy.vendorEnterpriseRef, code: 'sellerB' };
    f.policy.conditions = { sourceProductCode: 'offerA' };
    if (requirements) f.policy.couponOffer = { version: 1, supply: { mode: 'LIMITED', quantity: 3 },
        expiry, terms: [], requirements };
    f.campaign.rootCode = f.policy.code;
    f.delivery.roots.storeA = [f.policy.code];
    f.campaign.policyFingerprint = publication.fingerprint(f.policy);
    f.settings.promotion.sellerAuthorization = { enabled: true, qualified: true, maximumSellers: 10 };
    f.request.authorization = 'Bearer isolated-test-context';
    SERVICE.DefaultSecuredRequestPipelineService = { getGrantedPermissions: () => ['commerce.promotion.manage', 'commerce.coupon.seller.manage'],
        isPermissionGranted: (permission, granted) => granted.includes(permission) };
    SERVICE.DefaultModuleService = { ...SERVICE.DefaultModuleService, invokeModule: async request => {
        if (f.state.onProfile) await f.state.onProfile(request);
        if (request.apiName === '/identity/scopes/me') return { principalCode: 'operatorA', deniedScopes: [],
            scopes: [{ tenantCode: f.request.tenant, scopeType: 'ENTERPRISE', scopeCode: 'issuerA' }] };
        assert.equal(request.apiName, '/references/read');
        assert.equal(request.methodName, 'POST');
        const codes = request.requestBody?.codes;
        assert.ok(Array.isArray(codes) && codes.length > 0 && codes.length <= 100);
        assert.ok(codes.every(code => ['issuerA', 'sellerB'].includes(code)));
        assert.deepEqual(request.requestBody, { type: 'enterprise', codes });
        assert.equal(request.tenant, f.request.tenant);
        assert.deepEqual(request.request, { tenant: f.request.tenant });
        assert.equal(request.header, undefined);
        return codes.map(code => ({ code, active: code !== f.state.inactive }));
    } };
    const update = SERVICE.DefaultPromotionService.update;
    SERVICE.DefaultPromotionService.update = async command => {
        SERVICE.DefaultPromotionBudgetAdmissionService.protect(command); await seller.protect(command); return update(command);
    };
    await SERVICE.DefaultPromotionBudgetAdmissionService.initialize(setup.campaignRequest(f.request, f.campaign));
    let sequence = 0;
    f.review = action => seller.manage({ ...f.request, promotionCode: f.policy.code, payload: {
        action, sellerEnterpriseCode: 'sellerB', expectedRevision: f.rows.promotion[0].revision,
        commandReference: 'owner-review-' + (++sequence),
        ...(action === 'GRANT' ? { expiresAt: '2099-01-01T00:00:00.000Z' } : {}),
    } });
    await f.review('GRANT');
    await secure.issue(f.request, f.intent, f.campaign);
    f.rows.promotion[0].budget.spent = '17'; f.rows.promotion[0].revision++;
    const owner = { tenant: f.request.tenant, enterpriseCode: 'issuerA' };
    const payload = { ...owner, rootType: 'promotion', rootCode: f.policy.code,
        records: [{ schema: 'promotion', policy: structuredClone(f.policy) }] };
    const code = publication.fingerprint(payload), root = { rootType: 'promotion', rootCode: f.policy.code };
    const pointerCode = publication.pointerCode(root, owner), operationKey = 'original-activation';
    const receiptCode = publication.fingerprint({ ...owner, pointerCode, operationKey });
    f.retained = {
        release: { ...owner, code, rootType: root.rootType, rootCode: root.rootCode, fingerprint: code, payload },
        pointer: { ...owner, code: pointerCode, rootType: root.rootType, rootCode: root.rootCode, revision: 1, version: code, receiptCode },
        receipt: { ...owner, code: receiptCode, pointerCode, operationKey, targetVersion: code, sourceVersion: code,
            expectedRevision: 0, fingerprint: code, applied: true, publicationCode: 'publicationA' },
    };
    f.reads = []; f.state.systemReads = 0;
    SERVICE.DefaultIdentityGovernanceService = { getSystemAuthData: () => {
        f.state.systemReads++; return { isSystem: true, userGroups: ['serviceAccountUserGroup'], permissions: [] };
    } };
    for (const [kind, name] of [['release', 'DefaultPromotionPolicyReleaseService'],
        ['pointer', 'DefaultPromotionPolicyPointerService'], ['receipt', 'DefaultPromotionPolicyReceiptService']])
        SERVICE[name] = { save: async () => { throw new Error('unexpected publication write'); },
            update: async () => { throw new Error('unexpected publication write'); }, get: async request => {
                f.reads.push(structuredClone({ kind, request }));
                assert.equal(request.authData.isSystem, true);
                assert.equal(request.authData.enterpriseCode, undefined);
                assert.equal(request.options.skipItemCache, true);
                if (f.state.onRead) await f.state.onRead(kind, request);
                const row = f.retained[kind];
                return { code: 'SUC_FIND_00000', result: row && Object.entries(request.query).every(([key, value]) => row[key] === value)
                    ? [structuredClone(row)] : [] };
            } };
    SERVICE.DefaultPromotionPublicationService = publication;
    SERVICE.DefaultPromotionSellerPolicyService = bridge;
    // The isolated generated port supports exact disjunctions used only for candidate narrowing.
    const get = SERVICE.DefaultPromotionService.get;
    SERVICE.DefaultPromotionService.get = async request => {
        if (!request.query?.$or) return get(request);
        const { $or, ...query } = request.query;
        const response = await get({ ...request, query });
        const result = response.result.filter(row => $or.some(branch => f.matches(row, branch)));
        return { ...response, count: result.length, result };
    };
    f.customer = { tenant: f.request.tenant, enterpriseCode: 'sellerB', storeCode: 'storeA',
        authData: { tenant: f.request.tenant, enterpriseCode: 'sellerB', tokenType: 'access', principalType: 'customer', principalId: 'buyerA' } };
    return f;
}

/** Installs actual owner orchestration with isolated index/retained-storage ports that enforce every selector. @param {Object} f Issued-stock fixture. @returns {Object} Public request and retained Product. */
function distributionOwners(f) {
    f.settings.product = structuredClone(require('../../product/config/properties').product);
    Object.assign(f.settings.product.discovery, { activationService: 'FixtureProductActivation', projectionStoreFallback: false });
    f.settings.product.publication.searchEnrichment.pricing.enabled = false;
    f.settings.digitalCore = { maximumCouponUnitsPerCheckout: 20 };
    const row = { code: 'offer-projection', tenant: 'tenantA', enterpriseCode: 'sellerB', storeCode: 'storeA', locale: 'en',
        productCode: 'offerA', status: 'STALE', publicationVersion: 'b'.repeat(64), sourceHash: 'c'.repeat(64),
        payload: { variantCodes: ['variantA'], variantSkuMap: { variantA: 'SKU-A' }, localizedAttributes: {
            productType: 'DIGITAL', digitalDeliveryType: 'COUPON_CODE', inventoryStrategy: 'COUPON_CODE_POOL' } } };
    const state = { versions: [row.publicationVersion], selections: 0, reads: 0, ownerRequests: [], contexts: [] };
    const rollout = SERVICE.DefaultPublicationDeliverySelectionService;
    SERVICE.DefaultPublicationDeliverySelectionService = { resolve: async (request, owner) => {
        if (request.tenant !== f.request.tenant) return { adopted: false };
        if (owner !== 'product') return rollout.resolve(request, owner);
        return { adopted: true, selected: request.storeCode === f.customer.storeCode, revision: 1 };
    } };
    const matches = (item, query) => Object.entries(query).every(([key, value]) =>
        Array.isArray(value) ? value.includes(item[key]) :
            value && typeof value === 'object' && Array.isArray(value.$in) ? value.$in.includes(item[key]) : item[key] === value);
    Object.assign(SERVICE, {
        DefaultPromotionDistributionAdmissionService: distribution,
        DefaultProductDiscoveryService: { ...productDiscovery, publicationSelections: new WeakMap() },
        DefaultProductSearchEnrichmentService: productEnrichment,
        FixtureProductActivation: { activeVersions: async () => { state.selections++; return [...state.versions]; } },
        DefaultProductSearchProjectionService: {
            doSearch: async request => ({ code: 'SUC_TEST', result: matches(row, request.query) ? [structuredClone(row)] : [] }),
            get: async request => {
                state.reads++;
                assert.equal(request.options.skipItemCache, true);
                const result = matches(row, request.query) ? [structuredClone(row)] : [];
                return { code: 'SUC_FIND_00000', count: result.length, result };
            },
        },
        DefaultDigitalCommerceCheckoutService: digitalCheckout,
        DefaultPromotionSellerPolicyService: { ...bridge, readProduct: async function (request, code) {
            state.ownerRequests.push(request);
            // Observe the real context owner; never resolve the private admission in a test dispatch stub.
            const result = await bridge.readProduct.call(this, request, code);
            if (state.afterProduct) await state.afterProduct(request, result);
            return result;
        } },
    });
    return { row, state, request: { tenant: 'tenantA', storeCode: 'storeA', locale: 'en', productCode: 'offerA' } };
}

/** Issues additional isolated stock through the actual issuer review and encrypted issuance owners, without publishing unrelated roots. @param {Object} f Fixture. @param {number} index Unique suffix. @returns {Promise<Object>} Original issued policy. */
async function addProductStock(f, index) {
    const policy = { ...structuredClone(f.policy), code: 'campaign' + index, conditions: { sourceProductCode: 'offer' + index } };
    const campaign = { ...f.campaign, promotionCode: policy.code, rootCode: policy.code,
        commandReference: 'admission' + index, policyFingerprint: publication.fingerprint(policy) };
    const intent = { ...f.intent, promotionCode: policy.code, batchCode: 'batch' + index, commandReference: 'issuance' + index };
    f.delivery.roots.storeA.push(policy.code);
    f.payload.campaigns.push(campaign); f.payload.couponBatches.push(intent);
    const previous = SERVICE.DefaultPromotionPublicationService;
    SERVICE.DefaultPromotionPublicationService = { ...publication, readActivated: async () => [{ schema: 'promotion', policy }] };
    try {
        await admission.initialize(setup.campaignRequest(f.request, campaign));
        await seller.manage({ ...f.request, promotionCode: policy.code, payload: { action: 'GRANT', sellerEnterpriseCode: 'sellerB',
            expectedRevision: f.rows.promotion.find(row => row.code === policy.code).revision,
            commandReference: 'owner-review-' + index, expiresAt: '2099-01-01T00:00:00.000Z' } });
        await secure.issue(f.request, intent, campaign);
    } finally { SERVICE.DefaultPromotionPublicationService = previous; }
    return policy;
}

test('canonical coupon issuer membership composes real public Product, consent and retained Promotion owners without stock or auth changes', async t => {
    const f = await prepared(t), d = distributionOwners(f), before = structuredClone(f.rows);
    const writes = f.state.writes;
    for (const authData of [undefined, { principalType: 'anonymous' }, { tenant: 'tenantA', tokenType: 'access', principalType: 'customer', principalId: 'buyer' }]) {
        const request = { ...d.request, ...(authData ? { authData } : {}) }, snapshot = structuredClone(request);
        assert.deepEqual(await operation.couponIssuerMemberships(request, ['offerA']), [{ productCode: 'offerA', issuerEnterpriseCode: 'issuerA' }]);
        assert.deepEqual(request, snapshot);
    }
    assert.deepEqual(f.rows, before); assert.equal(f.state.writes, writes);
    for (const request of d.state.ownerRequests) {
        assert.equal(distribution.resolveReadContext(request), undefined);
        assert.throws(() => distribution.resolveMembershipRead(request));
        await assert.rejects(publication.readOwnProductIssuer(structuredClone(request)));
    }
});

/** Quotes an ordinary retained Product through the real Cart policy admission, without reserving or buying it. */
function ordinaryQuote(f, d) {
    d.row.productCode = 'bundleA';
    d.row.payload.localizedAttributes = { productType: 'DIGITAL', digitalDeliveryType: 'DIGITAL_OWNERSHIP' };
    const ownerRef = { module: 'profile', schema: 'customer', code: 'buyerA' };
    const original = { ...f.customer, locale: 'en', ownerId: 'buyerA', ownerRef };
    const downstream = { tenant: 'tenantA', enterpriseCode: 'sellerB', storeCode: 'storeA', locale: 'en',
        ownerId: 'buyerA', ownerRef, productCodes: ['bundleA'], authData: { tenant: 'tenantA', enterpriseCode: 'sellerB',
            principalType: 'service', loginId: 'cartCalculation' } };
    return () => distribution.trustedPolicies(original, downstream);
}

test('ordinary Product quote validates delegated-only roots without looking up issuer policies as the marketplace', async t => {
    const f = await prepared(t), d = distributionOwners(f), quote = ordinaryQuote(f, d);
    const before = structuredClone(f.rows), writes = f.state.writes;
    assert.deepEqual(await quote(), []);
    assert.ok(f.reads.some(read => read.kind === 'release' && read.request.query.enterpriseCode === 'issuerA'));
    assert.ok(!f.reads.some(read => read.kind !== 'pointer' && read.request.query.enterpriseCode === 'sellerB'));
    assert.deepEqual(f.rows, before); assert.equal(f.state.writes, writes);
    for (const command of d.state.ownerRequests) {
        await assert.rejects(bridge.productRootOwnership(command, f.policy.code));
        await assert.rejects(bridge.productRootOwnership(structuredClone(command), f.policy.code));
    }
    await assert.rejects(bridge.productRootOwnership(f.customer, f.policy.code));
    d.row.productCode = 'offerA';
    const original = { ...f.customer, locale: 'en', ownerId: 'buyerA', ownerRef: { module: 'profile', schema: 'customer', code: 'buyerA' } };
    const policies = await distribution.trustedPolicies(original, { ...original, productCodes: ['offerA'],
        authData: { tenant: 'tenantA', enterpriseCode: 'sellerB', principalType: 'service' } });
    assert.equal(policies.length, 1); assert.equal(policies[0].code, f.policy.code);
});

test('73-root membership bounds fresh Profile reads and isolates concurrent observations', async t => {
    const f = await prepared(t), d = distributionOwners(f), quote = ordinaryQuote(f, d);
    const policies = [f.policy];
    for (let index = 1; index < 73; index++) policies.push(await addProductStock(f, index));
    const retained = { release: [], pointer: [], receipt: [] };
    for (const policy of policies) {
        const owner = { tenant: f.request.tenant, enterpriseCode: 'issuerA' };
        const root = { rootType: 'promotion', rootCode: policy.code };
        const payload = { ...owner, ...root, records: [{ schema: 'promotion', policy: structuredClone(policy) }] };
        const code = publication.fingerprint(payload), pointerCode = publication.pointerCode(root, owner);
        const operationKey = 'activate-' + policy.code;
        const receiptCode = publication.fingerprint({ ...owner, pointerCode, operationKey });
        retained.release.push({ ...owner, ...root, code, fingerprint: code, payload });
        retained.pointer.push({ ...owner, ...root, code: pointerCode, revision: 1, version: code, receiptCode });
        retained.receipt.push({ ...owner, code: receiptCode, pointerCode, operationKey, targetVersion: code,
            sourceVersion: code, expectedRevision: 0, fingerprint: code, applied: true, publicationCode: 'pub-' + policy.code });
    }
    for (const [kind, name] of [['release', 'DefaultPromotionPolicyReleaseService'],
        ['pointer', 'DefaultPromotionPolicyPointerService'], ['receipt', 'DefaultPromotionPolicyReceiptService']]) {
        SERVICE[name].get = async request => {
            assert.equal(request.options.skipItemCache, true);
            if (f.state.onRead) await f.state.onRead(kind, request);
            return { code: 'SUC_FIND_00000', result: retained[kind].filter(row =>
                Object.entries(request.query).every(([key, value]) => row[key] === value)).map(row => structuredClone(row)) };
        };
    }
    let references = 0, discoveries = 0;
    f.state.onProfile = request => {
        assert.equal(request.apiName, '/references/read');
        references++;
        assert.deepEqual([...request.requestBody.codes].sort(), ['issuerA', 'sellerB']);
    };
    const batchGet = SERVICE.DefaultCouponBatchService.get;
    SERVICE.DefaultCouponBatchService.get = request => {
        if (request.query.status === 'GENERATED') discoveries++;
        return batchGet(request);
    };
    const before = structuredClone(f.rows), writes = f.state.writes;
    assert.deepEqual(await quote(), []);
    assert.equal(references, 4, 'two fresh Profile boundaries for each independent observation pass');
    assert.equal(discoveries, 5, 'one Product candidate read plus two fresh discovery boundaries per pass');
    references = 0; discoveries = 0;
    assert.deepEqual(await Promise.all([quote(), quote()]), [[], []]);
    assert.equal(references, 8, 'concurrent commands never share reference evidence');
    assert.equal(discoveries, 10);
    assert.deepEqual(f.rows, before); assert.equal(f.state.writes, writes);
    for (const command of d.state.ownerRequests) {
        assert.equal(distribution.resolveReadContext(command), undefined);
        await assert.rejects(bridge.productRootPhase(command, () => assert.fail('expired command')));
        await assert.rejects(bridge.productRootPhase(structuredClone(command), () => assert.fail('copied command')));
    }
});

test('membership phases recheck revocation, activity, binding, scope and failures without retaining admission', async t => {
    for (const fault of ['revoked', 'inactive', 'profile-failure', 'new-binding', 'scope', 'copied-live']) await t.test(fault, async t => {
        const f = await prepared(t), d = distributionOwners(f), quote = ordinaryQuote(f, d);
        let references = 0, changed = false;
        f.state.onProfile = async request => {
            if (request.apiName !== '/references/read') return;
            references++;
            if (fault === 'profile-failure' && references === 2) throw new Error('Profile unavailable');
        };
        f.state.onRead = async kind => {
            if (kind !== 'release' || changed) return;
            changed = true;
            if (fault === 'revoked') await f.review('REVOKE');
            if (fault === 'inactive') f.state.inactive = 'issuerA';
            if (fault === 'new-binding') f.rows.couponBatch.push(structuredClone(f.rows.couponBatch[0]));
            const command = d.state.ownerRequests.at(-1);
            if (fault === 'scope') command.storeCode = 'foreignStore';
            if (fault === 'copied-live') {
                await assert.rejects(bridge.productRootPhase(structuredClone(command), () => assert.fail('copy admitted')));
                await assert.rejects(bridge.productRootOwnership(structuredClone(command), f.policy.code));
            }
        };
        if (fault === 'copied-live') assert.deepEqual(await quote(), []);
        else await assert.rejects(quote());
        for (const command of d.state.ownerRequests) {
            assert.equal(distribution.resolveReadContext(command), undefined);
            await assert.rejects(bridge.productRootPhase(command, () => assert.fail('retained authority')));
        }
        if (fault === 'profile-failure') {
            f.state.onRead = undefined; f.state.onProfile = () => { references++; };
            const count = references;
            assert.deepEqual(await quote(), []);
            assert.equal(references - count, 4, 'failure cannot seed a later request');
        }
    });
});

test('ordinary Product root ownership refuses missing activation, corrupt receipts and changed authority', async t => {
    for (const fault of ['no-binding', 'missing-root', 'missing-issuer-pointer', 'unapplied', 'fingerprint',
        'receipt', 'revoked', 'inactive', 'privacy', 'changed-binding', 'own-corrupt', 'root-drift',
        'own-appeared', 'second-read-corruption', 'narrowed']) await t.test(fault, async t => {
        const f = await prepared(t), d = distributionOwners(f), quote = ordinaryQuote(f, d);
        if (fault === 'no-binding') f.rows.couponBatch.length = 0;
        if (fault === 'missing-root') f.delivery.roots.storeA.push('missingRoot');
        if (fault === 'missing-issuer-pointer') f.retained.pointer = undefined;
        if (fault === 'unapplied') f.retained.receipt.applied = false;
        if (fault === 'fingerprint') f.retained.receipt.fingerprint = 'f'.repeat(64);
        if (fault === 'receipt') f.rows.couponBatch[0].secureIssuance.units[0].code = 'foreign';
        if (fault === 'revoked') await f.review('REVOKE');
        if (fault === 'inactive') f.state.inactive = 'issuerA';
        if (fault === 'privacy') f.settings.log.requestPrivacy.qualified = false;
        if (fault === 'changed-binding') f.state.onRead = kind => {
            if (kind === 'release') f.rows.couponBatch[0].secureIssuance.command.commandReference = 'changed';
        };
        if (fault === 'root-drift') f.state.onRead = kind => {
            if (kind === 'release') f.delivery.roots.storeA = ['differentRoot'];
        };
        if (fault === 'own-corrupt') {
            const get = SERVICE.DefaultPromotionPolicyPointerService.get;
            SERVICE.DefaultPromotionPolicyPointerService.get = request => request.query.enterpriseCode === 'sellerB'
                ? { code: 'SUC_FIND_00000', count: 1, result: [{ ...request.query, version: null }] } : get(request);
        }
        if (fault === 'own-appeared') {
            const get = SERVICE.DefaultPromotionPolicyPointerService.get;
            let ownReads = 0;
            SERVICE.DefaultPromotionPolicyPointerService.get = request => request.query.enterpriseCode === 'sellerB' && ++ownReads > 1
                ? { code: 'SUC_FIND_00000', count: 1, result: [{ ...request.query, version: null }] } : get(request);
        }
        if (fault === 'second-read-corruption') {
            let proofs = 0;
            SERVICE.DefaultPromotionSellerPolicyService.productRootOwnership = async function (command, rootCode) {
                if (++proofs === 2) f.retained.receipt.applied = false;
                return bridge.productRootOwnership.call(this, command, rootCode);
            };
        }
        if (fault === 'narrowed') SERVICE.DefaultPromotionSellerPolicyService.productRootOwnership = () => {
            throw new Error('later-layer ownership refusal');
        };
        const writes = f.state.writes;
        if (['no-binding', 'missing-root', 'missing-issuer-pointer'].includes(fault))
            await assert.rejects(quote(), { code: 'ERR_PROMOTION_POLICY_NOT_ACTIVE' });
        else if (fault === 'own-corrupt') await assert.rejects(quote(), /pointer is missing its version/);
        else await assert.rejects(quote());
        assert.equal(f.state.writes, writes);
        for (const command of d.state.ownerRequests) assert.equal(distribution.resolveReadContext(command), undefined);
    });
});

test('mixed own and delegated roots retain applicable own Product promotions and strict own activation', async t => {
    const f = await prepared(t), d = distributionOwners(f), quote = ordinaryQuote(f, d);
    const owner = { tenant: 'tenantA', enterpriseCode: 'sellerB' }, ref = { moduleName: 'profile', schemaName: 'enterprise', code: 'sellerB' };
    const policy = { ...structuredClone(f.policy), ...owner, code: 'ownCampaign', enterpriseRef: ref,
        issuerEnterpriseRef: ref, vendorEnterpriseRef: ref, conditions: { sourceProductCode: 'bundleA' } };
    const root = { rootType: 'promotion', rootCode: policy.code }, payload = { ...owner, ...root, records: [{ schema: 'promotion', policy }] };
    const version = publication.fingerprint(payload), pointerCode = publication.pointerCode(root, owner), operationKey = 'own-activation';
    const receiptCode = publication.fingerprint({ ...owner, pointerCode, operationKey });
    const retained = {
        release: { ...owner, ...root, code: version, fingerprint: version, payload },
        pointer: { ...owner, ...root, code: pointerCode, revision: 1, version, receiptCode },
        receipt: { ...owner, code: receiptCode, pointerCode, operationKey, targetVersion: version,
            expectedRevision: 0, fingerprint: version, applied: true },
    };
    for (const [kind, name] of [['release', 'DefaultPromotionPolicyReleaseService'],
        ['pointer', 'DefaultPromotionPolicyPointerService'], ['receipt', 'DefaultPromotionPolicyReceiptService']]) {
        const get = SERVICE[name].get;
        SERVICE[name].get = request => Object.entries(request.query).every(([key, value]) => retained[kind][key] === value)
            ? { code: 'SUC_FIND_00000', count: 1, result: [structuredClone(retained[kind])] } : get(request);
    }
    f.rows.promotion.push({ ...structuredClone(policy), budget: { ...policy.budget, spent: '9' } });
    f.delivery.roots.storeA.push(policy.code);
    const before = structuredClone(f.rows), writes = f.state.writes;
    assert.deepEqual(await quote(), [{ ...policy, budget: { ...policy.budget, spent: '9' } }]);
    assert.deepEqual(f.rows, before); assert.equal(f.state.writes, writes);
    retained.receipt.applied = false;
    await assert.rejects(quote());
});

test('seller campaign authorization refuses foreign rows, contradictory totals and unrelated success codes', async t => {
    const f = await prepared(t);
    const campaign = structuredClone(f.rows.promotion[0]);
    for (const invalid of [
        { code: 'SUC_FIND_00000', result: [{ ...campaign, tenant: 'other-tenant' }], count: 1 },
        { code: 'SUC_FIND_00000', result: [campaign], count: 2 },
        { code: 'SUC_SAVE_00000', result: [campaign], count: 1 },
    ]) {
        SERVICE.DefaultPromotionService.get = async () => invalid;
        await assert.rejects(seller.campaign(f.request, campaign.code), { code: 'ERR_PROMOTION_SELLER_UNCONFIRMED' });
    }
});

test('issuer membership refuses incomplete, over-bound, duplicate, foreign and revoked evidence as a complete batch', async t => {
    const f = await prepared(t), d = distributionOwners(f);
    assert.deepEqual(await operation.couponIssuerMemberships(d.request, []), []);
    await assert.rejects(operation.couponIssuerMemberships(d.request, ['offerA', 'offerA']));
    await assert.rejects(operation.couponIssuerMemberships(d.request, ['offerA', 'missing']));
    f.settings.promotion.couponIssuerMembership.maximumProducts = 1;
    await assert.rejects(operation.couponIssuerMemberships(d.request, ['offerA', 'second']));
    await assert.rejects(operation.couponIssuerMemberships({ ...d.request, authData: { tenant: 'foreign', principalType: 'customer' } }, ['offerA']));
    await assert.rejects(operation.couponIssuerMemberships({ ...d.request, authData: { tenant: 'tenantA', principalType: 'service' } }, ['offerA']));
    await f.review('REVOKE');
    await assert.rejects(operation.couponIssuerMemberships(d.request, ['offerA']));
    assert.equal(distribution.resolveReadContext(d.state.ownerRequests.at(-1)), undefined);
});

test('own-issuer public membership uses applied retained publication only and refuses unapplied or drifting evidence', async t => {
    const f = await prepared(t), d = distributionOwners(f);
    d.row.enterpriseCode = 'issuerA';
    const owner = { tenant: 'tenantA', enterpriseCode: 'issuerA' }, root = { rootType: 'promotion', rootCode: f.policy.code };
    const ownPolicy = { ...structuredClone(f.policy), vendorEnterpriseRef: structuredClone(f.policy.issuerEnterpriseRef) };
    const payload = { ...owner, ...root, records: [{ schema: 'promotion', policy: ownPolicy }] };
    const version = publication.fingerprint(payload);
    f.retained.release = { ...owner, code: version, ...root, fingerprint: version, payload };
    f.retained.pointer.version = version;
    f.retained.receipt.targetVersion = version; f.retained.receipt.fingerprint = version;
    const before = structuredClone(f.rows), request = structuredClone(d.request);
    assert.deepEqual(await operation.couponIssuerMemberships(request, ['offerA']), [{ productCode: 'offerA', issuerEnterpriseCode: 'issuerA' }]);
    assert.deepEqual(request, d.request); assert.deepEqual(f.rows, before);
    f.retained.receipt.applied = false;
    await assert.rejects(operation.couponIssuerMemberships(request, ['offerA']));
    f.retained.receipt.applied = true;
    let reads = 0;
    f.state.onRead = kind => { if (kind === 'release' && ++reads === 3) f.retained.receipt.applied = false; };
    await assert.rejects(operation.couponIssuerMemberships(request, ['offerA']));
});

test('issuer membership checks Product visibility and original request again after canonical policy reads', async t => {
    const f = await prepared(t), d = distributionOwners(f), request = structuredClone(d.request);
    d.state.afterProduct = async () => { d.row.sourceHash = 'd'.repeat(64); };
    await assert.rejects(operation.couponIssuerMemberships(request, ['offerA']));
    d.state.afterProduct = async () => { request.storeCode = 'different'; };
    await assert.rejects(operation.couponIssuerMemberships(request, ['offerA']));
    assert.equal(distribution.resolveReadContext(d.state.ownerRequests.at(-1)), undefined);
});

test('38 real Product coupon summaries consolidate 152 Profile references to two fresh batches without changing stock or policy checks', async t => {
    const f = await prepared(t), policies = [f.policy];
    for (let index = 1; index < 38; index++) policies.push(await addProductStock(f, index));
    const d = distributionOwners(f), projections = policies.map((policy, index) => ({ ...structuredClone(d.row),
        code: 'projection' + index, productCode: policy.conditions.sourceProductCode }));
    const tables = { release: [], pointer: [], receipt: [] }, owner = { tenant: f.request.tenant, enterpriseCode: 'issuerA' };
    for (const policy of policies) {
        const root = { rootType: 'promotion', rootCode: policy.code };
        const payload = { ...owner, ...root, records: [{ schema: 'promotion', policy: structuredClone(policy) }] };
        const code = publication.fingerprint(payload), pointerCode = publication.pointerCode(root, owner), operationKey = 'original-activation';
        const receiptCode = publication.fingerprint({ ...owner, pointerCode, operationKey });
        tables.release.push({ ...owner, ...root, code, fingerprint: code, payload });
        tables.pointer.push({ ...owner, ...root, code: pointerCode, revision: 1, version: code, receiptCode });
        tables.receipt.push({ ...owner, code: receiptCode, pointerCode, operationKey, targetVersion: code, sourceVersion: code,
            expectedRevision: 0, fingerprint: code, applied: true, publicationCode: 'publicationA' });
    }
    for (const [kind, name] of [['release', 'DefaultPromotionPolicyReleaseService'],
        ['pointer', 'DefaultPromotionPolicyPointerService'], ['receipt', 'DefaultPromotionPolicyReceiptService']]) {
        SERVICE[name].get = async request => {
            assert.equal(request.authData.isSystem, true);
            assert.equal(request.options.skipItemCache, true);
            f.reads.push({ kind });
            return { code: 'SUC_FIND_00000', result: structuredClone(tables[kind].filter(row => f.matches(row, request.query))) };
        };
    }
    const matches = (row, query) => Object.entries(query).every(([key, value]) =>
        Array.isArray(value) ? value.includes(row[key]) :
            value?.$in ? value.$in.includes(row[key]) : row[key] === value);
    SERVICE.DefaultProductSearchProjectionService.doSearch = async request => ({ code: 'SUC_TEST',
        result: structuredClone(projections.filter(row => matches(row, request.query))) });
    SERVICE.DefaultProductSearchProjectionService.get = async request => {
        const result = structuredClone(projections.filter(row => matches(row, request.query)));
        return { code: 'SUC_FIND_00000', count: result.length, result };
    };
    const profiles = [], before = structuredClone(f.rows), writes = f.state.writes;
    f.state.onProfile = request => { profiles.push(structuredClone(request)); };
    let consents = 0;
    SERVICE.DefaultCouponSellerAuthorizationService = { ...seller, authorizePolicyRead: async function (...args) {
        consents++; return seller.authorizePolicyRead.apply(this, args);
    } };
    const result = await productEnrichment.consumerSummaries(d.request, projections);
    assert.equal(Object.keys(result.availability).length, 38);
    assert.ok(Object.values(result.availability).every(value => value.available === false && value.acquisitionRequirements === null && Object.keys(value).length === 4));
    assert.equal(profiles.length, 2);
    for (const request of profiles) assert.deepEqual(request.requestBody, { type: 'enterprise', codes: ['issuerA', 'sellerB'] });
    assert.equal(consents, 76, 'Every Product keeps both fresh receipt-bound consent checks');
    assert.equal(f.reads.length, 456, 'Every Product retains all twelve canonical publication proof/readback reads');
    assert.equal(d.state.selections, 76, 'Independent canonical activation reads before and after every Product');
    assert.equal(d.state.ownerRequests.length, 38);
    assert.equal(f.state.writes, writes); assert.deepEqual(f.rows, before);
    for (const command of d.state.ownerRequests) {
        assert.equal(distribution.resolveReadContext(command), undefined);
        assert.equal(distribution.referenceReadAdmitted(command, ['issuerA', 'sellerB']), false);
    }
});

test('batch reference admission is exact, temporary and cannot authorize copies, other Products or purchase reads', async t => {
    const f = await prepared(t), d = distributionOwners(f), profiles = [];
    f.state.onProfile = request => { profiles.push(request); };
    let context;
    d.state.afterProduct = async command => {
        context = await SERVICE.DefaultPromotionSellerPolicyService.context(command);
        assert.equal(distribution.referenceReadAdmitted(context, ['issuerA', 'sellerB']), true);
        assert.equal(distribution.referenceReadAdmitted(structuredClone(context), ['issuerA', 'sellerB']), false);
        assert.equal(distribution.referenceReadAdmitted({ ...context, batchAdmitted: true }, ['issuerA', 'sellerB']), false);
        assert.throws(() => distribution.referenceReadAdmitted(context, ['foreign', 'sellerB']));
        assert.throws(() => distribution.assertReadPurpose(context, 'PRODUCT', 'other'));
        await assert.rejects(operation.couponPurchaseCampaign(context, f.rows.coupon[0]));
    };
    const batch = await distribution.publicAvailabilityBatch(d.request, ['offerA']);
    assert.deepEqual(batch.get('offerA'), { available: false, status: 'OUT_OF_STOCK', expiry: null, acquisitionRequirements: null });
    assert.equal(profiles.length, 2);
    assert.equal(distribution.referenceReadAdmitted(context, ['issuerA', 'sellerB']), false);
    await assert.rejects(distribution.dispatchAvailability(d.state.ownerRequests[0], context));
    delete d.state.afterProduct;
    profiles.length = 0;
    await distribution.publicAvailability(d.request);
    assert.equal(profiles.length, 4, 'Standalone browsing retains original per-policy reference checks');
    profiles.length = 0;
    await operation.couponPurchaseCampaign(f.customer, f.rows.coupon[0]);
    assert.equal(profiles.length, 4, 'Purchase selection never reuses browsing approval');
});

test('batch failures reject reference, receipt, consent, visibility, capture and original-request drift and erase every identity', async t => {
    for (const kind of ['inactive-before', 'inactive-after', 'receipt', 'consent', 'visibility', 'capture', 'scope', 'retained-failure']) {
        await t.test(kind, async t => {
            const f = await prepared(t), d = distributionOwners(f);
            let profiles = 0;
            f.state.onProfile = () => {
                profiles++;
                if (kind === 'inactive-before' || kind === 'inactive-after' && profiles === 2) f.state.inactive = 'issuerA';
                if (kind === 'scope') d.request.storeCode = 'foreign';
            };
            f.state.onRead = () => {
                if (kind === 'receipt') f.rows.couponBatch[0].secureIssuance.units[0].tokenHash = 'f'.repeat(64);
                if (kind === 'consent') f.rows.promotion[0].sellerAuthorizations[0].status = 'REVOKED';
                if (kind === 'retained-failure') throw new Error('isolated retained failure');
            };
            d.state.afterProduct = () => {
                if (kind === 'visibility') d.row.sourceHash = 'e'.repeat(64);
                if (kind === 'capture') f.settings.log.requestPrivacy.qualified = false;
            };
            await assert.rejects(distribution.publicAvailabilityBatch(d.request, ['offerA']));
            if (kind === 'inactive-before' || kind === 'scope') assert.equal(d.state.ownerRequests.length, 0);
            if (kind === 'inactive-after') assert.equal(profiles, 2);
            for (const command of d.state.ownerRequests) {
                assert.equal(distribution.resolveReadContext(command), undefined);
                assert.equal(distribution.referenceReadAdmitted(command, ['issuerA', 'sellerB']), false);
            }
        });
    }
});

test('concurrent browsing calls keep original request identity and failure cleanup independent', async t => {
    const f = await prepared(t), d = distributionOwners(f);
    const original = { ...d.request, authData: { principalType: 'anonymous', principalId: 'first' } };
    const other = { ...d.request, authData: { principalType: 'anonymous', principalId: 'second' } };
    const before = structuredClone(other);
    let arrived = 0, release;
    const ready = new Promise(resolve => { release = resolve; });
    d.state.afterProduct = async command => {
        if (++arrived === 2) release();
        await ready;
        if (command.authData.principalId === 'first') original.authData.principalId = 'changed';
    };
    const results = await Promise.allSettled([distribution.publicAvailabilityBatch(original, ['offerA']),
        distribution.publicAvailabilityBatch(other, ['offerA'])]);
    assert.equal(results[0].status, 'rejected'); assert.equal(results[1].status, 'fulfilled');
    assert.deepEqual(other, before);
    for (const command of d.state.ownerRequests) assert.equal(distribution.resolveReadContext(command), undefined);
});

test('fresh Profile reference chunks cover every code and reject incomplete, duplicated, foreign or failed replies', async t => {
    const f = await prepared(t), calls = [];
    SERVICE.DefaultModuleService.invokeModule = async request => {
        calls.push(structuredClone(request));
        return { code: 'SUC_TEST', result: request.requestBody.codes.map(code => ({ code, active: true })) };
    };
    const codes = Array.from({ length: 205 }, (_, index) => 'enterprise' + index);
    await seller.activeEnterprises(f.customer, codes);
    assert.deepEqual(calls.map(request => request.requestBody.codes.length), [100, 100, 5]);
    assert.deepEqual(calls.flatMap(request => request.requestBody.codes), codes);
    const readConfig = CONFIG.get;
    CONFIG.get = function (key, tenant) {
        if (key === 'profileReferenceRead' && tenant === f.customer.tenant) return { maximumCodes: 1 };
        return readConfig.call(this, key, tenant);
    };
    calls.length = 0;
    await seller.activeEnterprises(f.customer, codes.slice(0, 3));
    assert.deepEqual(calls.map(request => request.requestBody.codes.length), [1, 1, 1]);
    CONFIG.get = readConfig;
    for (const result of [[], [{ code: 'issuerA', active: true }, { code: 'issuerA', active: true }],
        [{ code: 'issuerA', active: true }, { code: 'foreign', active: true }],
        [{ code: 'issuerA', active: true }, { code: 'sellerB', active: false }],
        { code: 'SUC_SYS_00000', data: { failed: true, result: [{ code: 'issuerA', active: true }, { code: 'sellerB', active: true }] } },
        { code: 'ERR_FAILED', result: [{ code: 'issuerA', active: true }, { code: 'sellerB', active: true }] }]) {
        SERVICE.DefaultModuleService.invokeModule = async () => result;
        await assert.rejects(seller.activeEnterprises(f.customer, ['issuerA', 'sellerB']));
    }
});

test('batch bounds, unselected delivery and effective owner narrowing cannot create public authority', async t => {
    const f = await prepared(t), d = distributionOwners(f);
    for (const codes of [[], ['offerA', 'offerA'], ['bad code'], Array.from({ length: 1001 }, (_, index) => 'offer' + index)])
        await assert.rejects(distribution.publicAvailabilityBatch(d.request, codes));
    for (const scope of [{ tenant: 'foreign' }, { storeCode: 'foreign' }]) {
        const [outcome] = await Promise.allSettled([
            distribution.publicAvailabilityBatch({ ...d.request, ...scope, batchAdmitted: true }, ['offerA'])]);
        if (outcome.status === 'fulfilled') assert.deepEqual(outcome.value, new Map([['offerA', undefined]]));
        else assert.match(outcome.reason.code || outcome.reason.message, /ERR_PROMOTION_SELLER_UNCONFIRMED/);
        assert.equal(d.state.ownerRequests.length, 0, 'Foreign scope grants no Product supply work, including unselected Stores');
    }
    for (const scope of [{ locale: 'bad locale' },
        { authData: { tenant: 'foreign' } },
        { authData: { principalType: 'service' } }, { authData: { isSystem: true } }, { quantity: '2' }])
        await assert.rejects(distribution.publicAvailabilityBatch({ ...d.request, ...scope, batchAdmitted: true }, ['offerA']));
    assert.equal((await distribution.publicAvailabilityBatch({ ...d.request,
        authData: { tenant: d.request.tenant, enterpriseCode: 'participant', tokenType: 'access', principalType: 'customer' } }, ['offerA'])).has('offerA'), true);
    const narrowed = { ...distribution, visibleProduct: async function (request) {
        await distribution.visibleProduct.call(this, request); this.fail();
    } };
    await assert.rejects(narrowed.publicAvailabilityBatch(d.request, ['offerA']));
    assert.equal(d.state.ownerRequests.length, 1, 'Only the valid participant-scoped Product read reaches the policy owner');
    f.delivery.adopted = false;
    assert.deepEqual(await distribution.publicAvailabilityBatch(d.request, ['offerA']), new Map([['offerA', undefined]]));
});

test('exact issuer receipt and live grant read issuer policy/consumption without changing signed seller or any state', async t => {
    const f = await prepared(t), original = structuredClone(f.rows), caller = structuredClone(f.customer), writes = f.state.writes;
    const policies = await bridge.readRoot(f.customer, f.policy.code);
    assert.equal(policies.length, 1); assert.equal(policies[0].enterpriseCode, 'issuerA');
    assert.deepEqual(policies[0].budget, { limit: '100', spent: '17' });
    assert.equal(Object.hasOwn(policies[0], 'sellerAuthorizations'), false);
    assert.deepEqual(await bridge.readBudget(f.customer, policies[0]), { tenant: f.request.tenant, enterpriseCode: 'issuerA',
        promotionCode: f.policy.code, revision: f.rows.promotion[0].revision, budget: { limit: '100', spent: '17' } });
    assert.ok(f.reads.length > 0);
    assert.equal(f.reads.every(read => read.request.query.enterpriseCode === 'issuerA'), true);
    assert.deepEqual(f.customer, caller); assert.equal(f.state.writes, writes); assert.deepEqual(f.rows, original);
    assert.ok(!/secureIssuance|actorId|sellerAuthorizations|protectedToken|admissionContribution/.test(JSON.stringify(policies)));
    await assert.rejects(bridge.readBudget(f.customer, structuredClone(policies[0])));
});

test('coupon and Product helpers resolve only owner stock and exact approved source Product', async t => {
    const f = await prepared(t);
    const selected = await bridge.readProduct(f.customer, 'offerA');
    assert.equal(selected.batchCode, f.intent.batchCode); assert.equal(selected.campaign.code, f.policy.code);
    assert.equal(await bridge.readProduct(f.customer, 'otherProduct'), undefined);
    await assert.rejects(bridge.readProduct({ ...f.customer, productCode: 'differentProduct' }, 'offerA'));
    const result = await bridge.readCoupon(f.customer, f.rows.coupon[0]);
    assert.equal(result.activated, true); assert.equal(result.campaign.enterpriseCode, 'issuerA');
    assert.deepEqual(result.campaign, f.policy);
    assert.equal(publication.fingerprint(result.campaign), f.campaign.policyFingerprint);
    assert.equal(Object.hasOwn(result.campaign.budget, 'spent'), false);
    assert.equal(Object.hasOwn(result.campaign, 'sellerAuthorizations'), false);
    await assert.rejects(bridge.readCoupon(f.customer, { ...f.rows.coupon[0], batchCode: 'otherBatch' }));
    await assert.rejects(bridge.readCoupon(f.customer, { ...f.rows.coupon[0], promotionCode: 'otherCampaign' }));
    f.rows.coupon[0].vendorEnterpriseRef.moduleName = 'foreign';
    await assert.rejects(bridge.readCoupon(f.customer, f.rows.coupon[0]));
});

test('purchase policy stays pure and fingerprint-stable as live issuer budget consumption changes', async t => {
    const f = await prepared(t);
    const first = await bridge.readCoupon(f.customer, f.rows.coupon[0]);
    f.rows.promotion[0].budget.spent = '27'; f.rows.promotion[0].revision++;
    const second = await bridge.readCoupon(f.customer, f.rows.coupon[0]);
    assert.deepEqual(first.campaign, f.policy); assert.deepEqual(second.campaign, f.policy);
    assert.equal(publication.fingerprint(second.campaign), f.campaign.policyFingerprint);
    assert.deepEqual((await bridge.readRoot(f.customer, f.policy.code))[0].budget, { limit: '100', spent: '27' });
    assert.equal((await bridge.readBudget(f.customer, second.campaign)).budget.spent, '27');
});

test('actual Operation preview, purchase selection and Product availability use the real bridge and exact vendor batch', async t => {
    const f = await prepared(t), original = structuredClone(f.customer), writes = f.state.writes;
    assert.equal(SERVICE.DefaultPromotionOperationService, operation);
    assert.equal(SERVICE.DefaultPromotionSellerPolicyService, bridge);
    const previews = await operation.promotions(f.customer);
    assert.equal(previews.length, 1);
    assert.deepEqual(previews[0].budget, { limit: '100', spent: '17' });
    const purchase = await operation.couponPurchaseCampaign(f.customer, f.rows.coupon[0]);
    assert.equal(purchase.activated, true); assert.deepEqual(purchase.campaign, f.policy);
    assert.equal(publication.fingerprint(purchase.campaign), f.campaign.policyFingerprint);
    assert.equal(Object.hasOwn(purchase.campaign.budget, 'spent'), false);
    assert.equal(Object.hasOwn(purchase.campaign, 'sellerAuthorizations'), false);
    f.rows.promotion[0].budget.spent = '27'; f.rows.promotion[0].revision++;
    const nextPurchase = await operation.couponPurchaseCampaign(f.customer, f.rows.coupon[0]);
    assert.deepEqual(nextPurchase.campaign, f.policy);
    assert.equal(publication.fingerprint(nextPurchase.campaign), f.campaign.policyFingerprint);
    const batchGet = SERVICE.DefaultCouponBatchService.get, couponGet = SERVICE.DefaultCouponService.get;
    let vendorBatchChecks = 0, stockCounts = 0;
    SERVICE.DefaultCouponBatchService.get = async request => {
        if (request.query.status === 'GENERATED' && request.query.promotionCode) {
            vendorBatchChecks++;
            assert.deepEqual(request.query, { tenant: f.request.tenant, enterpriseCode: 'sellerB',
                promotionCode: f.policy.code, status: 'GENERATED', code: f.intent.batchCode });
            assert.equal(request.authData.enterpriseCode, 'sellerB');
            assert.equal(request.options.skipItemCache, true);
        }
        return batchGet(request);
    };
    SERVICE.DefaultCouponService.get = async request => {
        if (request.query.batchCode) {
            stockCounts++;
            assert.deepEqual(request.query, { tenant: f.request.tenant, enterpriseCode: 'sellerB',
                batchCode: f.intent.batchCode, promotionCode: f.policy.code });
            assert.equal(request.options.skipItemCache, true);
        }
        return couponGet(request);
    };
    const availability = await operation.couponPoolAvailability({ ...f.customer, productCode: 'offerA', quantity: '2' });
    assert.equal(availability.batchCode, f.intent.batchCode); assert.equal(availability.couponBatchCode, f.intent.batchCode);
    assert.equal(availability.promotionCode, f.policy.code); assert.equal(availability.available, true);
    assert.equal(availability.availableQuantity, '3'); assert.equal(availability.issuedQuantity, '3');
    assert.equal(availability.guaranteed, false); assert.equal(vendorBatchChecks, 1); assert.equal(stockCounts, 1);
    assert.deepEqual(f.customer, original); assert.equal(f.state.writes, writes);
});

test('actual Operation refuses seller-scoped consumption of delegated issuer policy before any budget read or write', async t => {
    const f = await prepared(t);
    const [delegatedPolicy] = await operation.promotions(f.customer);
    assert.equal(delegatedPolicy.enterpriseCode, 'issuerA');
    const original = structuredClone(f.rows), writes = f.state.writes;
    let reads = 0, updates = 0, ledgerWrites = 0;
    SERVICE.DefaultPromotionService = { ...SERVICE.DefaultPromotionService,
        get: async () => { reads++; throw new Error('unexpected budget read'); },
        update: async () => { updates++; throw new Error('unexpected budget update'); } };
    SERVICE.DefaultPromotionBudgetLedgerService = { ...SERVICE.DefaultPromotionBudgetLedgerService,
        save: async () => { ledgerWrites++; throw new Error('unexpected budget ledger write'); } };
    await assert.rejects(operation.consumeActivatedBudget(f.customer, delegatedPolicy, '1'), error =>
        error instanceof CLASSES.NodicsError && error.code === 'ERR_PROMOTION_SELLER_UNCONFIRMED');
    assert.equal(reads, 0); assert.equal(updates, 0); assert.equal(ledgerWrites, 0);
    assert.equal(f.state.writes, writes); assert.deepEqual(f.rows, original);
});

test('actual Operation Product availability refuses a different vendor batch before counting stock', async t => {
    const f = await prepared(t), batchGet = SERVICE.DefaultCouponBatchService.get;
    const couponGet = SERVICE.DefaultCouponService.get;
    let stockCounts = 0;
    SERVICE.DefaultCouponBatchService.get = async request => {
        const response = await batchGet(request);
        return request.query.status === 'GENERATED' && request.query.promotionCode
            ? { ...response, result: response.result.map(row => ({ ...row, code: 'differentBatch' })) }
            : response;
    };
    SERVICE.DefaultCouponService.get = async request => {
        if (request.query.batchCode) stockCounts++;
        return couponGet(request);
    };
    await assert.rejects(operation.couponPoolAvailability({ ...f.customer, productCode: 'offerA' }), /batch is missing or ambiguous/);
    assert.equal(stockCounts, 0);
});

test('actual Operation methods never turn revoked delegated consent into legacy policy or stock availability', async t => {
    const f = await prepared(t);
    await f.review('REVOKE');
    const writes = f.state.writes, before = f.state.systemReads;
    await assert.rejects(operation.promotions(f.customer), /ERR_PROMOTION_SELLER_UNCONFIRMED/);
    await assert.rejects(operation.couponPurchaseCampaign(f.customer, f.rows.coupon[0]), /ERR_PROMOTION_SELLER_UNCONFIRMED/);
    await assert.rejects(operation.couponPoolAvailability({ ...f.customer, productCode: 'offerA' }), /ERR_PROMOTION_SELLER_UNCONFIRMED/);
    assert.equal(f.state.systemReads, before); assert.equal(f.state.writes, writes);
});

test('actual Operation methods refuse missing or partial selected seller owner before any issuer policy read', async t => {
    const f = await prepared(t), before = f.state.systemReads, writes = f.state.writes;
    for (const missing of [undefined, {}, { ...bridge, readRoot: undefined },
        { ...bridge, readCoupon: undefined }, { ...bridge, readProduct: undefined }]) {
        SERVICE.DefaultPromotionSellerPolicyService = missing;
        await assert.rejects(operation.promotions(f.customer), /ERR_PROMOTION_SELLER_UNCONFIRMED/);
        await assert.rejects(operation.couponPurchaseCampaign(f.customer, f.rows.coupon[0]), /ERR_PROMOTION_SELLER_UNCONFIRMED/);
        await assert.rejects(operation.couponPoolAvailability({ ...f.customer, productCode: 'offerA' }), /ERR_PROMOTION_SELLER_UNCONFIRMED/);
    }
    assert.equal(f.state.systemReads, before); assert.equal(f.state.writes, writes);
});

test('actual Operation methods preserve unchanged self-issued policy and Product-to-stock fallback', async t => {
    const f = fixture.create(t);
    f.policy.conditions.sourceProductCode = 'ownOffer';
    f.campaign.policyFingerprint = publication.fingerprint(f.policy);
    f.settings.promotion.sellerAuthorization = { enabled: true, qualified: true, maximumSellers: 10 };
    await setup.installContribution(f.request);
    const request = { ...f.request, storeCode: 'storeA' }, fallbacks = { root: 0, coupon: 0, product: 0 };
    const reader = { ...bridge };
    for (const [method, key] of [['readRoot', 'root'], ['readCoupon', 'coupon'], ['readProduct', 'product']])
        reader[method] = async function (...args) {
            const result = await bridge[method].apply(this, args);
            assert.equal(result, undefined); fallbacks[key]++;
            return result;
        };
    SERVICE.DefaultPromotionSellerPolicyService = reader;
    const writes = f.state.writes, original = structuredClone(f.rows);
    const [preview] = await operation.promotions(request);
    assert.equal(preview.code, f.policy.code); assert.deepEqual(preview.budget, { limit: '100', spent: '0' });
    const purchase = await operation.couponPurchaseCampaign(request, f.rows.coupon[0]);
    assert.equal(purchase.activated, true); assert.equal(purchase.campaign.code, f.policy.code);
    const availability = await operation.couponPoolAvailability({ ...request, productCode: 'ownOffer' });
    assert.equal(availability.batchCode, f.intent.batchCode); assert.equal(availability.availableQuantity, '3');
    assert.ok(fallbacks.root > 0); assert.equal(fallbacks.coupon, 1); assert.equal(fallbacks.product, 1);
    assert.equal(f.state.writes, writes); assert.deepEqual(f.rows, original);
});

test('38 roots and 43 Product calls use one private discovery and one bounded candidate query per call, never full reads for unrelated policies', async t => {
    const f = await prepared(t);
    for (let index = 1; index < 38; index++) await addProductStock(f, index);
    let discoveries = 0, exactBatchReads = 0, candidateQueries = 0, profiles = 0;
    f.state.onProfile = async () => { profiles++; };
    const batchGet = SERVICE.DefaultCouponBatchService.get, campaignGet = SERVICE.DefaultPromotionService.get;
    SERVICE.DefaultCouponBatchService.get = async request => {
        if (request.query.code) exactBatchReads++; else discoveries++;
        return batchGet(request);
    };
    SERVICE.DefaultPromotionService.get = async request => {
        if (request.query.$or) {
            candidateQueries++;
            assert.equal(request.query.$or.length, 38);
            assert.equal(request.searchOptions.limit, 39);
            assert.equal(request.options.skipItemCache, true);
            assert.equal(request.query['vendorEnterpriseRef.code'], 'sellerB');
            assert.ok(request.query.$or.every(selector => selector.enterpriseCode === 'issuerA'));
            assert.equal(request.authData.enterpriseCode, 'sellerB');
        }
        return campaignGet(request);
    };
    const selected = await bridge.readProduct(f.customer, 'offerA');
    assert.equal(selected.batchCode, f.intent.batchCode);
    const reads = f.reads.length, systemReads = f.state.systemReads, profileReads = profiles;
    assert.ok(profileReads > 0); assert.equal(exactBatchReads, 2);
    for (let index = 0; index < 42; index++)
        assert.equal(await bridge.readProduct(f.customer, 'missing' + index), undefined);
    assert.equal(discoveries, 43); assert.equal(candidateQueries, 43);
    assert.equal(f.reads.length, reads); assert.equal(f.state.systemReads, systemReads);
    assert.equal(profiles, profileReads); assert.equal(exactBatchReads, 2);
});

test('candidate hints cannot authorize different pinned Products, foreign scope, duplicates or failed discovery', async t => {
    const f = await prepared(t), original = structuredClone(f.rows.promotion[0]);
    f.rows.promotion[0].conditions.sourceProductCode = 'changedProduct';
    await assert.rejects(bridge.readProduct(f.customer, 'changedProduct'));
    f.rows.promotion[0] = structuredClone(original);
    const get = SERVICE.DefaultPromotionService.get;
    for (const mutate of [
        response => ({ ...response, code: 'ERR_FAILED' }),
        response => ({ ...response, result: [...response.result, ...response.result] }),
        response => ({ ...response, result: [{ ...response.result[0], enterpriseCode: 'sellerB' }] }),
        response => ({ ...response, result: [{ ...response.result[0], code: 'notReceiptBound' }] }),
        response => ({ ...response, result: [{ ...response.result[0], vendorEnterpriseRef: { ...original.vendorEnterpriseRef, schemaName: 'other' } }] }),
    ]) {
        SERVICE.DefaultPromotionService.get = async request => {
            const response = await get(request);
            return request.query.$or ? mutate(response) : response;
        };
        const before = f.state.systemReads;
        await assert.rejects(bridge.readProduct(f.customer, 'offerA'));
        assert.equal(f.state.systemReads, before);
    }
});

test('service-principal, anonymous and body-flag availability cannot manufacture signed seller authority', async t => {
    const f = await prepared(t);
    const [policy] = await bridge.readRoot(f.customer, f.policy.code);
    for (const authData of [undefined, {}, { isSystem: true },
        { ...f.customer.authData, principalType: 'service' },
        { ...f.customer.authData, tokenType: 'service' }]) {
        const request = { ...f.customer, authData, trustedOwner: true, qualified: true, customer: f.customer.authData };
        const before = f.state.systemReads;
        await assert.rejects(bridge.readRoot(request, f.policy.code));
        await assert.rejects(bridge.readProduct(request, 'offerA'));
        await assert.rejects(bridge.readCoupon(request, f.rows.coupon[0]));
        await assert.rejects(bridge.readBudget(request, policy));
        assert.equal(f.state.systemReads, before);
    }
});

test('disabled and unselected paths retain legacy selection; unqualified selection never reads issuer state', async t => {
    const f = await prepared(t);
    f.settings.promotion.sellerAuthorization.enabled = false;
    assert.equal(await bridge.readRoot(f.customer, f.policy.code), undefined);
    await assert.rejects(bridge.readCoupon(f.customer, f.rows.coupon[0]));
    assert.equal(await bridge.readCoupon(f.customer, {}), undefined);
    f.settings.promotion.sellerAuthorization.enabled = true;
    assert.equal(await bridge.readRoot({ ...f.customer, storeCode: 'unselected' }, f.policy.code), undefined);
    await assert.rejects(bridge.readCoupon({ ...f.customer, storeCode: 'unselected' }, f.rows.coupon[0]));
    f.settings.promotion.sellerAuthorization.qualified = false;
    await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
    assert.equal(f.state.systemReads, 0);
});

test('missing or conflicting signed scope and direct/copied private envelopes fail before system owner authority', async t => {
    const f = await prepared(t);
    for (const request of [
        { ...f.customer, tenant: 'foreign' }, { ...f.customer, enterpriseCode: 'issuerA' },
        { ...f.customer, entCode: 'issuerA' }, { ...f.customer, authData: {} },
        { ...f.customer, authData: { ...f.customer.authData, entCode: 'issuerA' } },
        { ...f.customer, authData: { ...f.customer.authData, principalType: 'service' } },
        { ...f.customer, authData: { ...f.customer.authData, tokenType: 'service' } },
        { ...f.customer, authData: { ...f.customer.authData, principalId: '' } },
    ]) await assert.rejects(bridge.readRoot({ ...request, qualified: true }, f.policy.code));
    await assert.rejects(publication.readSellerPolicy({ request: f.customer, binding: {}, privateRead: true }));
    const binding = await bridge.readBinding(f.customer, f.intent.batchCode);
    await assert.rejects(bridge.readBound(f.customer, { ...binding, rootCode: 'otherRoot' }));
    await assert.rejects(bridge.readBound(f.customer, { ...binding, policyFingerprint: 'f'.repeat(64) }));
    assert.equal(f.state.systemReads, 0);
    let observed;
    SERVICE.DefaultPromotionPublicationService = { ...publication, readSellerPolicy: async command => {
        observed = command;
        await assert.rejects(publication.readSellerPolicy(structuredClone(command)));
        return publication.readSellerPolicy(command);
    } };
    await bridge.readRoot(f.customer, f.policy.code);
    await assert.rejects(publication.readSellerPolicy(observed));
});

test('revoked, regranted, expired or inactive enterprise distribution never reads issuer publication', async t => {
    const f = await prepared(t);
    await f.review('REVOKE'); await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
    await f.review('GRANT'); await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
    f.rows.promotion[0].sellerAuthorizations[0].revision = 1;
    f.rows.promotion[0].sellerAuthorizations[0].expiresAt = '2000-01-01T00:00:00.000Z';
    await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
    f.rows.promotion[0].sellerAuthorizations[0].expiresAt = '2099-01-01T00:00:00.000Z';
    for (const inactive of ['issuerA', 'sellerB']) {
        f.state.inactive = inactive; await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
    }
    assert.equal(f.state.systemReads, 0);
});

test('uncommitted, missing, foreign or corrupt activation and changed pinned policy fail without source fallback', async t => {
    const f = await prepared(t), original = structuredClone(f.retained);
    for (const mutate of [
        () => { f.retained.receipt.applied = false; },
        () => { f.retained.pointer = undefined; },
        () => { f.retained.receipt.enterpriseCode = 'sellerB'; },
        () => { f.retained.receipt.expectedRevision = 7; },
        () => { f.retained.release.payload.records[0].policy.actions = { discountAmount: '999' }; },
        () => { f.retained.release.payload.enterpriseCode = 'sellerB'; },
        () => { f.retained.release.rootCode = 'otherRoot'; },
    ]) {
        f.retained = structuredClone(original); mutate();
        await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
    }
    f.retained = structuredClone(original);
    const payload = structuredClone(original.release.payload);
    payload.records[0].policy.actions = { discountAmount: '99' };
    const next = publication.fingerprint(payload);
    f.retained.release = { ...original.release, code: next, fingerprint: next, payload };
    f.retained.pointer.version = next; f.retained.receipt.targetVersion = next; f.retained.receipt.fingerprint = next;
    await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
});

test('issuer budget and admission provenance cannot be replaced with seller scope, different counters or another release', async t => {
    const f = await prepared(t), original = structuredClone(f.rows.promotion[0]);
    for (const mutate of [
        () => { f.rows.promotion[0].enterpriseCode = 'sellerB'; },
        () => { f.rows.promotion[0].enterpriseRef.code = 'sellerB'; },
        () => { f.rows.promotion[0].budget.limit = '999'; },
        () => { delete f.rows.promotion[0].budget.spent; },
        () => { delete f.rows.promotion[0].budgetAdmission; },
        () => { f.rows.promotion[0].budgetAdmission.command.contribution.checksum = 'f'.repeat(64); },
        () => { f.rows.promotion[0].budgetAdmission.command.storeCode = 'anotherStore'; },
        () => { f.rows.promotion[0].budgetAdmission.command.policyFingerprint = 'f'.repeat(64); },
    ]) {
        f.rows.promotion[0] = structuredClone(original); mutate();
        await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
    }
});

test('grant and receipt mutations during private reads reject and private identity cannot be broadened', async t => {
    const f = await prepared(t);
    let changed = false;
    f.state.onRead = async () => {
        if (!changed) { changed = true; await f.review('REVOKE'); }
    };
    await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
    assert.equal(f.rows.couponBatch.length, 1); assert.equal(f.rows.coupon.length, 3);
    f.state.onRead = undefined;
    f.rows.promotion[0].sellerAuthorizations[0].status = 'ACTIVE'; f.rows.promotion[0].sellerAuthorizations[0].revision = 1;
    SERVICE.DefaultPromotionPublicationService = { ...publication, readSellerPolicy: async command => {
        command.binding.issuerEnterpriseCode = 'otherIssuer';
        return publication.readSellerPolicy(command);
    } };
    const before = f.state.systemReads;
    await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
    assert.equal(f.state.systemReads, before);
});

test('oversized, duplicate or failed receipt discovery cannot imply complete distribution', async t => {
    const f = await prepared(t), original = structuredClone(f.rows.couponBatch[0]);
    f.rows.couponBatch.push({ ...structuredClone(original), code: 'secondBatch' });
    await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
    f.rows.couponBatch.splice(1);
    f.settings.promotion.publication.maxDependencies = 1;
    f.rows.couponBatch.push(structuredClone(original));
    await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
    f.rows.couponBatch.splice(1);
    const get = SERVICE.DefaultCouponBatchService.get;
    SERVICE.DefaultCouponBatchService.get = async request => ({ ...await get(request), code: 'ERR_READ' });
    await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
    assert.equal(f.state.systemReads, 0);
});

test('later layer narrowing rejects distribution without creating another owner or changing legacy publication equality', async t => {
    const f = await prepared(t);
    const narrowed = { ...bridge, maximumBindings: () => 0 };
    await assert.rejects(narrowed.readRoot(f.customer, f.policy.code));
    await assert.rejects(publication.readActivated({ rootType: 'promotion', rootCode: f.policy.code },
        { ...f.customer, authData: { isSystem: true } }));
    assert.equal(f.state.systemReads, 0);
});

test('receipt membership tampering and mutation during reads cannot extend an original coupon or distribution', async t => {
    const f = await prepared(t), original = structuredClone(f.rows.coupon[0]);
    f.rows.coupon[0].issuerEnterpriseRef = structuredClone(original.vendorEnterpriseRef);
    await assert.rejects(bridge.readCoupon(f.customer, f.rows.coupon[0]));
    f.rows.coupon[0] = structuredClone(original);
    f.rows.coupon[0].code = 'anotherCoupon';
    await assert.rejects(bridge.readCoupon(f.customer, f.rows.coupon[0]));
    f.rows.coupon[0] = structuredClone(original);
    f.rows.coupon[0].tokenHash = 'f'.repeat(64);
    await assert.rejects(bridge.readCoupon(f.customer, f.rows.coupon[0]));
    f.rows.coupon[0] = structuredClone(original);
    let changed = false;
    f.state.onRead = async () => {
        if (!changed) { changed = true; f.rows.couponBatch[0].secureIssuance.units[0].tokenHash = 'f'.repeat(64); }
    };
    await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
});

test('ordinary self-issued root keeps its own reader and selected Staged cannot create private issuer authority', async t => {
    const f = await prepared(t);
    const batch = f.rows.couponBatch[0];
    f.rows.couponBatch.splice(0);
    assert.equal(await bridge.readRoot(f.customer, f.policy.code), undefined);
    f.rows.couponBatch.push(batch);
    f.settings.promotion.publication.runtimeRole = 'STAGED';
    await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
    assert.equal(f.state.systemReads, 0);
});

test('all private receipt and coupon reads retain existing capture protection and unqualified capture refuses', async t => {
    const f = await prepared(t);
    for (const name of ['DefaultCouponBatchService', 'DefaultCouponService']) {
        const get = SERVICE[name].get;
        SERVICE[name].get = async request => {
            assert.equal(SERVICE.DefaultLoggerService.isSensitiveRequest(), true);
            return get(request);
        };
    }
    await bridge.readRoot(f.customer, f.policy.code);
    await bridge.readCoupon(f.customer, f.rows.coupon[0]);
    f.settings.log.requestPrivacy.qualified = false;
    const before = f.state.systemReads;
    await assert.rejects(bridge.readRoot(f.customer, f.policy.code));
    assert.equal(f.state.systemReads, before);
});

test('real public Product admission resolves through Operation and SellerPolicy without writes or private output', async t => {
    const f = await prepared(t), d = distributionOwners(f);
    const before = structuredClone(f.rows), writes = f.state.writes;
    const original = structuredClone(d.request);
    assert.deepEqual(await distribution.publicAvailability(d.request), { available: false, status: 'OUT_OF_STOCK', expiry: null, acquisitionRequirements: null });
    assert.equal(d.state.ownerRequests.length, 1);
    assert.deepEqual(d.state.ownerRequests[0].authData, {});
    assert.equal(d.state.selections, 2);
    assert.deepEqual(d.request, original);
    assert.deepEqual(f.rows, before);
    assert.equal(f.state.writes, writes);
    assert.equal(distribution.resolveReadContext(d.state.ownerRequests[0]), undefined);
});

test('real receipt-bound finite coupon policies supply canonical requirements through public Product enrichment', async t => {
    t.mock.method(Date, 'now', () => Date.parse('2026-10-24T00:00:00.000Z'));
    const requirements = { type: 'CERTIFICATES', certificates: { quantity: 2, categoryCode: 'electronics', milestoneCode: 'verified' } };
    const expiry = { mode: 'FIXED', at: '2026-11-08T19:59:59.999Z' };
    const f = await prepared(t, requirements, expiry), d = distributionOwners(f);
    SERVICE.DefaultCouponAcquisitionPersistenceService = require('../src/service/defaultCouponAcquisitionPersistenceService');
    SERVICE.DefaultCouponOfferAllocationService = require('../src/service/defaultCouponOfferAllocationService');
    SERVICE.DefaultCouponOfferSupplyService = { get: async r => {
        SERVICE.DefaultCouponAcquisitionPersistenceService.providerRead(r, { moduleName: 'promotion', schemaName: 'couponOfferSupply' });
        return { code: 'SUC_FIND_00000', result: [], count: 0 };
    }, save: () => assert.fail('read only'), update: () => assert.fail('read only') };
    const before = structuredClone(f.rows), writes = f.state.writes;
    assert.deepEqual((await productEnrichment.consumerSummaries(d.request, [structuredClone(d.row)])).availability.offerA,
        { available: true, status: 'IN_STOCK', expiry, acquisitionRequirements: requirements });
    assert.deepEqual(f.rows, before); assert.equal(f.state.writes, writes);
});

test('integrated customer summary reflects sold/reserved stock without leaking pool evidence or reserving units', async t => {
    const f = await prepared(t), d = distributionOwners(f);
    f.rows.coupon[0].soldTo = 'another-buyer';
    f.rows.coupon[1].reservedFor = 'another-cart';
    f.rows.coupon[2].status = 'REDEEMED';
    const before = structuredClone(f.rows), writes = f.state.writes;
    const request = { ...d.request, authData: { principalType: 'anonymous' } };
    assert.deepEqual(await productEnrichment.consumerSummaries(request, [structuredClone(d.row)]),
        { prices: {}, availability: { offerA: { available: false, status: 'OUT_OF_STOCK', expiry: null, acquisitionRequirements: null } } });
    assert.deepEqual(f.rows, before);
    assert.equal(f.state.writes, writes);
});

test('real downstream publication faults expire public admission and never become stock-unavailable success', async t => {
    const f = await prepared(t), d = distributionOwners(f);
    f.state.onRead = () => { throw new Error('isolated retained-policy fault'); };
    await assert.rejects(productEnrichment.consumerSummaries(d.request, [structuredClone(d.row)]),
        /isolated retained-policy fault/);
    assert.equal(d.state.ownerRequests.length, 1);
    const retained = d.state.ownerRequests[0];
    assert.equal(distribution.resolveReadContext(retained), undefined);
    await assert.rejects(bridge.readProduct(retained, 'offerA'));
    delete f.state.onRead;
    assert.deepEqual(await distribution.publicAvailability(d.request), { available: false, status: 'OUT_OF_STOCK', expiry: null, acquisitionRequirements: null });
});

test('live public admission refuses real Root, Coupon, Budget and different Product owner escapes', async t => {
    const f = await prepared(t), d = distributionOwners(f);
    let exercised = false;
    d.state.afterProduct = async (request, result) => {
        exercised = true;
        const context = await SERVICE.DefaultPromotionSellerPolicyService.context(request);
        assert.equal(context.enterpriseCode, 'sellerB');
        assert.deepEqual(context.authData, {});
        for (const input of [request, context]) {
            await assert.rejects(bridge.readRoot(input, f.policy.code));
            await assert.rejects(bridge.readCoupon(input, f.rows.coupon[0]));
            await assert.rejects(bridge.readBudget(input, result.campaign));
            await assert.rejects(bridge.readProduct(input, 'different-product'));
            await assert.rejects(bridge.readProduct(structuredClone(input), 'offerA'));
        }
    };
    await distribution.publicAvailability(d.request);
    assert.equal(exercised, true);
});

test('public Product admission cannot escape to a copied direct-batch Operation pool request', async t => {
    const f = await prepared(t), d = distributionOwners(f);
    d.state.afterProduct = async request => {
        await assert.rejects(operation.couponPoolAvailability({ ...request,
            batchCode: f.rows.couponBatch[0].code, promotionCode: f.policy.code }));
    };
    await distribution.publicAvailability(d.request);
});

test('selected Operation supply rejects caller batch selectors and fabricated source authority before stock queries', async t => {
    const f = await prepared(t), d = distributionOwners(f);
    let stockReads = 0;
    for (const name of ['DefaultCouponService', 'DefaultCouponBatchService']) {
        const get = SERVICE[name].get;
        SERVICE[name].get = request => { stockReads++; return get(request); };
    }
    for (const request of [
        { ...d.request, enterpriseCode: 'sellerB', batchCode: f.intent.batchCode },
        { ...f.customer, productCode: 'offerA', batchCode: f.intent.batchCode },
        { ...f.customer, productCode: 'offerA', promotionCode: f.policy.code },
        { ...f.customer, productCode: 'offerA', payload: { batchCode: f.intent.batchCode } },
        { ...f.customer, productCode: 'offerA', payload: { promotionCode: f.policy.code } },
        { ...f.customer, productCode: 'offerA', authData: { ...f.customer.authData, principalType: 'service' },
            original: f.customer, distributionAdmitted: true },
    ]) await assert.rejects(operation.couponPoolAvailability(request), /ERR_PROMOTION_SELLER_UNCONFIRMED/);
    assert.equal(stockReads, 0);
    const narrowed = { ...operation, couponPoolAdmission() { throw new Error('later-layer supply refusal'); } };
    await assert.rejects(narrowed.couponPoolAvailability({ ...f.customer, productCode: 'offerA' }), /later-layer supply refusal/);
    assert.equal(stockReads, 0);
    f.delivery.adopted = false;
    assert.equal((await operation.couponPoolAvailability({ ...f.customer, batchCode: f.intent.batchCode })).available, true);
});

test('real distribution owner rejects stale consent, receipt, visibility and installed privacy protections', async t => {
    for (const kind of ['revoked', 'regranted', 'receipt', 'inactive', 'unpublished', 'product-drift', 'privacy', 'consent-drift']) {
        await t.test(kind, async t => {
            const f = await prepared(t), d = distributionOwners(f);
            if (kind === 'revoked' || kind === 'regranted') await f.review('REVOKE');
            if (kind === 'regranted') await f.review('GRANT');
            if (kind === 'receipt') f.rows.couponBatch[0].secureIssuance.units[0].code = 'foreign-unit';
            if (kind === 'inactive') f.state.inactive = 'issuerA';
            if (kind === 'unpublished') d.state.versions = [];
            if (kind === 'product-drift') d.state.afterProduct = () => { d.row.sourceHash = 'd'.repeat(64); };
            if (kind === 'privacy') f.settings.log.requestPrivacy.qualified = false;
            let revoked = false;
            if (kind === 'consent-drift') f.state.onRead = async () => {
                if (!revoked) { revoked = true; await f.review('REVOKE'); }
            };
            const before = structuredClone(f.rows), writes = f.state.writes;
            await assert.rejects(distribution.publicAvailability(d.request));
            if (kind === 'consent-drift') {
                assert.equal(revoked, true);
                assert.deepEqual(f.rows.coupon, before.coupon);
                assert.deepEqual(f.rows.couponBatch, before.couponBatch);
                assert.equal(f.rows.promotion[0].revision, before.promotion[0].revision + 1,
                    'Only the explicit fixture issuer revocation changes the campaign');
                assert.equal(f.rows.promotion[0].sellerAuthorizations[0].status, 'REVOKED');
                assert.equal(f.state.writes, writes, 'Availability never inserts or replaces stock');
            } else {
                assert.deepEqual(f.rows, before);
                assert.equal(f.state.writes, writes);
            }
        });
    }
});

test('real Product customer summaries preserve anonymous and signed authority and reject service substitution', async t => {
    const f = await prepared(t), d = distributionOwners(f);
    for (const authData of [{}, { principalType: 'anonymous' },
        { tokenType: 'access', principalType: 'customer', tenant: 'tenantA', principalId: 'buyerA' }, f.customer.authData]) {
        const request = { ...d.request, authData: structuredClone(authData) }, original = structuredClone(request);
        const summaries = await productEnrichment.consumerSummaries(request, [structuredClone(d.row)]);
        assert.deepEqual(summaries, { prices: {}, availability: { offerA: { available: false, status: 'OUT_OF_STOCK', expiry: null, acquisitionRequirements: null } } });
        assert.deepEqual(request, original);
        assert.deepEqual(d.state.ownerRequests.at(-1).authData, authData);
    }
    await assert.rejects(productEnrichment.consumerSummaries({ ...d.request, authData: {
        tenant: 'tenantA', enterpriseCode: 'sellerB', principalType: 'service' } }, [structuredClone(d.row)]));
});

test('actual Product discovery route keeps missing eligible distribution unavailable without signed-policy fallback', async t => {
    for (const kind of ['eligible', 'no-batch', 'other-product', 'other-root', 'expired-original']) await t.test(kind, async t => {
        const f = await prepared(t), d = distributionOwners(f);
        const previous = Object.getOwnPropertyDescriptor(global, 'FACADE');
        t.after(() => previous ? Object.defineProperty(global, 'FACADE', previous) : delete global.FACADE);
        global.FACADE = { DefaultProductDiscoveryFacade: require('../../product/src/facade/defaultProductDiscoveryFacade') };
        const controller = require('../../product/src/controller/defaultProductDiscoveryController');
        const route = require('../../product/src/router/routers').product.customer;
        assert.ok(Object.values(route).some(item => item.key === '/products/discovery' && item.operation === 'list'));
        if (kind === 'no-batch') f.rows.couponBatch.length = 0;
        if (kind === 'other-product') f.rows.promotion[0].conditions.sourceProductCode = 'other-product';
        if (kind === 'other-root') f.delivery.roots.storeA = ['other-root'];
        if (kind === 'expired-original') f.rows.promotion[0].sellerAuthorizations[0].expiresAt = '2000-01-01T00:00:00.000Z';
        const before = structuredClone(f.rows), writes = f.state.writes;
        let fallback = 0, couponReads = 0;
        SERVICE.DefaultPromotionOperationService = { ...operation, promotions: async function (request) {
            fallback++; return operation.promotions.call(this, request);
        } };
        const get = SERVICE.DefaultCouponService.get;
        SERVICE.DefaultCouponService.get = request => { couponReads++; return get(request); };
        const authorities = [{}, { principalType: 'anonymous' },
            { tenant: 'tenantA', tokenType: 'access', principalType: 'customer', principalId: 'buyerA' }];
        if (kind === 'eligible') authorities.push(f.customer.authData);
        for (const authData of authorities) {
            const request = { tenant: 'tenantA', authData: structuredClone(authData),
                httpRequest: { query: { storeCode: 'storeA', locale: 'en', pageSize: '100' } } };
            const originalAuth = structuredClone(authData);
            const result = await controller.list(request);
            assert.equal(result.data.products.length, 1);
            assert.deepEqual(result.data.products[0].availability, {
                available: false, status: 'OUT_OF_STOCK', expiry: null, acquisitionRequirements: null,
            });
            assert.deepEqual(request.authData, originalAuth);
            assert.ok(!/sellerAuthorizations|protectedToken|secureIssuance|private-batch/.test(JSON.stringify(result)));
            if (kind === 'expired-original') {
                const detail = await controller.detail({ tenant: 'tenantA', authData: structuredClone(authData), httpRequest: {
                    params: { productCode: 'offerA' }, query: { storeCode: 'storeA', locale: 'en' },
                } });
                assert.deepEqual(detail.data.product.availability, result.data.products[0].availability);
                assert.ok(!/sellerAuthorizations|protectedToken|secureIssuance|private-batch/.test(JSON.stringify(detail)));
            }
        }
        assert.equal(fallback, 0, 'A Product-only read cannot enumerate signed/root policy');
        if (kind !== 'eligible') assert.equal(couponReads, 0, 'No eligible binding grants no coupon-unit read');
        if (kind === 'expired-original') assert.equal(f.reads.length, 0, 'Expired consent grants no issuer publication access');
        assert.deepEqual(f.rows, before); assert.equal(f.state.writes, writes);
    });
});

test('actual discovery route does not turn foreign authority or broken owner proof into unavailable success', async t => {
    for (const kind of ['revoked', 'corrupt-receipt', 'failed-publication', 'foreign-enterprise', 'foreign-tenant',
        'service-principal', 'expired-revoked', 'expired-new-revision', 'expired-corrupt-receipt', 'expired-unqualified',
        'malformed-expiry', 'generic-seller-fault'])
        await t.test(kind, async t => {
            const f = await prepared(t), d = distributionOwners(f);
            const previous = Object.getOwnPropertyDescriptor(global, 'FACADE');
            t.after(() => previous ? Object.defineProperty(global, 'FACADE', previous) : delete global.FACADE);
            global.FACADE = { DefaultProductDiscoveryFacade: require('../../product/src/facade/defaultProductDiscoveryFacade') };
            const controller = require('../../product/src/controller/defaultProductDiscoveryController');
            const request = { tenant: 'tenantA', authData: {},
                httpRequest: { query: { storeCode: 'storeA', locale: 'en', pageSize: '100' } } };
            if (kind === 'revoked' || kind === 'expired-revoked') await f.review('REVOKE');
            if (kind.startsWith('expired-')) f.rows.promotion[0].sellerAuthorizations[0].expiresAt = '2000-01-01T00:00:00.000Z';
            if (kind === 'expired-new-revision') f.rows.promotion[0].sellerAuthorizations[0].revision++;
            if (kind === 'corrupt-receipt' || kind === 'expired-corrupt-receipt')
                f.rows.couponBatch[0].secureIssuance.units[0].code = 'foreign-unit';
            if (kind === 'expired-unqualified') f.settings.log.requestPrivacy.qualified = false;
            if (kind === 'malformed-expiry') f.rows.promotion[0].sellerAuthorizations[0].expiresAt = 'invalid';
            if (kind === 'generic-seller-fault') f.state.onRead = () => {
                throw new CLASSES.NodicsError('ERR_PROMOTION_SELLER_UNCONFIRMED', 'Issuer seller consent is unavailable or expired');
            };
            if (kind === 'failed-publication') f.state.onRead = () => { throw new Error('retained-policy fault'); };
            if (kind === 'foreign-enterprise') request.authData = { ...f.customer.authData, enterpriseCode: 'foreign' };
            if (kind === 'foreign-tenant') d.row.tenant = 'foreign';
            if (kind === 'service-principal') request.authData = { ...f.customer.authData, principalType: 'service' };
            const before = structuredClone(f.rows), auth = structuredClone(request.authData), writes = f.state.writes;
            if (kind === 'foreign-tenant') {
                assert.deepEqual((await controller.list(request)).data.products, [], 'Foreign catalogue rows are not delivered');
                assert.equal(d.state.ownerRequests.length, 0);
            } else await assert.rejects(controller.list(request));
            assert.deepEqual(request.authData, auth); assert.deepEqual(f.rows, before); assert.equal(f.state.writes, writes);
            for (const retained of d.state.ownerRequests) assert.equal(distribution.resolveReadContext(retained), undefined);
        });
});

test('only private public availability consumes exact original expiry while Cart and issuer membership still refuse', async t => {
    const f = await prepared(t), d = distributionOwners(f);
    f.rows.promotion[0].sellerAuthorizations[0].expiresAt = '2000-01-01T00:00:00.000Z';
    const expected = { available: false, status: 'OUT_OF_STOCK', expiry: null, acquisitionRequirements: null };
    const before = structuredClone(f.rows), writes = f.state.writes;
    assert.deepEqual(await distribution.publicAvailability(d.request), expected);
    assert.deepEqual(await distribution.publicAvailabilityBatch(d.request, ['offerA']), new Map([['offerA', expected]]));
    await assert.rejects(operation.couponIssuerMemberships(d.request, ['offerA']), /ERR_PROMOTION_SELLER_UNCONFIRMED/);
    const cart = { tenant: 'tenantA', enterpriseCode: 'sellerB', storeCode: 'storeA', locale: 'en', ownerId: 'buyerA' };
    const original = { ...f.customer, ownerId: 'buyerA' }, originalBefore = structuredClone(original);
    await assert.rejects(cartPorts.create(cart, original).inventory({
        ...cart, productCode: 'offerA', sku: 'SKU-A', quantity: '2',
    }), /ERR_PROMOTION_SELLER_UNCONFIRMED/);
    assert.deepEqual(original, originalBefore);
    assert.equal(f.reads.length, 0);
    assert.deepEqual(f.rows, before);
    assert.equal(f.state.writes, writes);
    for (const request of d.state.ownerRequests) assert.equal(distribution.resolveReadContext(request), undefined);
});

test('real trusted Cart read without eligible receipt returns zero supply without root enumeration or auth changes', async t => {
    const f = await prepared(t); distributionOwners(f); f.rows.couponBatch.length = 0;
    const cart = { tenant: 'tenantA', enterpriseCode: 'sellerB', storeCode: 'storeA', locale: 'en', ownerId: 'buyerA' };
    const original = { ...f.customer, ownerId: 'buyerA' }, before = structuredClone(original);
    let fallback = 0;
    SERVICE.DefaultPromotionOperationService = { ...operation, promotions: async function (request) {
        fallback++; return operation.promotions.call(this, request);
    } };
    const result = await cartPorts.create(cart, original).inventory({ ...cart, productCode: 'offerA', sku: 'SKU-A', quantity: '2' });
    assert.equal(result.available, false); assert.equal(result.availableQuantity, '0');
    assert.equal(result.issuedQuantity, undefined, 'Unavailable eligible supply is not a claim about total issued stock');
    assert.equal(fallback, 0); assert.deepEqual(original, before);
});

test('real Cart to Digital to Promotion forwards detached signed authority and does not grant absent origin', async t => {
    const f = await prepared(t), d = distributionOwners(f);
    const cart = { tenant: 'tenantA', enterpriseCode: 'sellerB', storeCode: 'storeA', locale: 'en', ownerId: 'buyerA' };
    const original = { ...f.customer, ownerId: 'buyerA' }, snapshot = structuredClone(original);
    const ports = cartPorts.create(cart, original);
    original.authData.enterpriseCode = 'foreign';
    const input = { ...cart, productCode: 'offerA', sku: 'SKU-A', quantity: '2' };
    const result = await ports.inventory(input);
    assert.equal(result.available, true);
    assert.equal(result.availableQuantity, '3');
    assert.equal(d.state.ownerRequests.at(-1).authData.principalType, 'service');
    d.state.afterProduct = async request => {
        const context = await SERVICE.DefaultPromotionSellerPolicyService.context(request);
        assert.deepEqual(context.authData, snapshot.authData);
        assert.notEqual(context.authData, snapshot.authData);
    };
    await ports.inventory(input);
    await assert.rejects(cartPorts.create(cart).inventory(input));
    await assert.rejects(cartPorts.create(cart, { ...snapshot, authData: { ...snapshot.authData, principalType: 'service' } }).inventory(input));
    f.delivery.adopted = false;
    delete d.state.afterProduct;
    assert.equal(await distribution.selected(input), false);
    assert.equal(await distribution.publicAvailability(d.request), undefined);
    await assert.rejects(cartPorts.create(cart).inventory(input), /Coupon Product policy is missing or ambiguous/);
});
