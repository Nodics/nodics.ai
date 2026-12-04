/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module promotion/test/couponOfferAcquisitionContract.test
 * @description Verifies the workspace response and signed buyer scope for the adopted coupon offer.
 * @layer test
 * @owner promotion
 * @override Extend the promotion test fixtures and expectations when this owner contract changes.
 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const offer = require('../src/service/defaultCouponOfferService');
const allocation = require('../src/service/defaultCouponOfferAllocationService');
const persistence = require('../src/service/defaultCouponAcquisitionPersistenceService');
const participation = require('../src/service/defaultCouponRedeemerParticipationService');
const reporting = require('../src/service/defaultCouponAcquisitionReportingService');
const operation = require('../src/service/defaultPromotionOperationService');
const secure = require('../src/service/defaultCouponSecureIssuanceService');
const publication = require('../src/service/defaultPromotionPublicationService');
const defaults = require('../config/properties');
const schemas = require('../src/schemas/schemas').promotion;
const hooks = require('../src/interceptors/interceptors');
const capability = require('../src/service/defaultPromotionBackofficeCapabilityService');
const workbench = require('../src/service/defaultPromotionBusinessWorkbenchService');
const channelContribution = require('../src/service/defaultPromotionReportChannelContributionService');
const presentation = require('../data/backoffice/promotionCouponOfferPresentationData');

const fixture = require('./helpers/couponAcquisitionFixture');

test('workspace preserves its DTO and signed scope for the exact governed reporting options', async t => {
    const f = fixture(t);
    const employee = { tenant: 't', entCode: 'issuer',
        authData: { tenant: 't', entCode: 'issuer', principalType: 'human', tokenType: 'access', loginId: 'author' } };
    const trusted = { isSystem: true };
    let checked = 0;
    SERVICE.DefaultPromotionBusinessWorkbenchService = { ...workbench,
        context: request => { checked++; return workbench.context(request); } };
    SERVICE.DefaultPromotionBackofficeCapabilityService = { ...capability };
    SERVICE.DefaultPromotionDraftService = { available: () => true };
    SERVICE.DefaultPromotionReportChannelContributionService = channelContribution;
    SERVICE.DefaultIdentityGovernanceService = { getSystemAuthData: () => trusted };
    SERVICE.DefaultSecuredRequestPipelineService = {
        hasAccessGroup: request => request.authData.loginId === 'author',
        getGrantedPermissions: () => ['commerce.promotion.read', 'commerce.promotion.manage'],
        isPermissionGranted: (permission, permissions) => permissions.includes(permission),
    };
    let rows = [];
    const empty = { code: 'SUC_FIND_00000', count: 0, result: [] };
    const owner = SERVICE.DefaultPromotionReportChannelCatalogueService = {
        get: async request => {
            assert.deepEqual(request, { tenant: 't', authData: trusted,
                query: { tenant: 't', code: 'reportChannels' }, options: { recursive: false, skipItemCache: true },
                searchOptions: { pageSize: 2, pageNumber: 1 } });
            return { ...empty, count: rows.length, result: structuredClone(rows) };
        },
    };
    const read = owner.get;
    const result = await offer.workspace(employee);
    assert.equal(checked, 2);
    assert.deepEqual(result, { ...structuredClone(presentation), limits: structuredClone(f.settings.couponOffers), reportChannels: [], canCreate: true });
    f.settings.acquisitionReporting.channelOptions = [{ code: 'partner-site', name: 'Partner website' }];
    const selected = await offer.workspace(employee);
    assert.deepEqual(selected.reportChannels, [{ code: 'partner-site', name: 'Partner website' }]);
    selected.reportChannels[0].name = 'MUTATED';
    assert.equal((await offer.workspace(employee)).reportChannels[0].name, 'Partner website');
    const record = { tenant: 't', code: 'reportChannels', active: true,
        channels: [{ code: 'web', name: 'Website' }, { code: 'shop', name: 'Shop' }] };
    rows = [record];
    const maximumStores = f.settings.couponOffers.maximumStores;
    f.settings.couponOffers.maximumStores = 1;
    assert.deepEqual((await offer.workspace(employee)).reportChannels, record.channels);
    f.settings.couponOffers.maximumStores = maximumStores;
    rows = [{ ...record, active: false }];
    assert.deepEqual((await offer.workspace(employee)).reportChannels, []);
    rows = [{ ...record, channels: [] }];
    assert.deepEqual((await offer.workspace(employee)).reportChannels, []);
    for (const invalid of [[{ ...record, tenant: 'foreign' }], [record, record], [{ ...record, channels: {} }]]) {
        rows = invalid;
        await assert.rejects(offer.workspace(employee), { code: 'ERR_PROMOTION_COUPON_OFFER_INVALID' });
    }
    for (const invalid of [{ ...empty, success: false }, { ...empty, count: 1 }, { ...empty, total: 1 }, { ...empty, code: 'SUC_SAVE_00000' }]) {
        owner.get = async () => invalid;
        await assert.rejects(offer.workspace(employee), { code: 'ERR_PROMOTION_COUPON_OFFER_INVALID' });
    }
    const changed = structuredClone(employee);
    owner.get = async () => { changed.authData.entCode = 'foreign'; return empty; };
    await assert.rejects(offer.workspace(changed));
    owner.get = read;
    rows = [];
    f.settings.acquisitionReporting.channelOptions.push({ code: 'partner-site', name: 'Duplicate' });
    await assert.rejects(offer.workspace(employee), { code: 'ERR_PROMOTION_COUPON_OFFER_INVALID' });
    f.settings.acquisitionReporting.channelOptions = [];
    assert.equal(defaults.promotion.couponOfferPresentation, undefined);
    result.labels.title = 'MUTATED';
    assert.equal((await offer.workspace(employee)).labels.title, presentation.labels.title);
    SERVICE.DefaultPromotionBackofficeCapabilityService.couponOfferPresentationData = function () {
        return { ...capability.couponOfferPresentationData(), labels: { ...presentation.labels, title: 'Partner offers' } };
    };
    assert.equal((await offer.workspace(employee)).labels.title, 'Partner offers');
    SERVICE.DefaultPromotionDraftService.available = () => false;
    assert.equal((await offer.workspace(employee)).canCreate, false);
    delete SERVICE.DefaultPromotionBackofficeCapabilityService;
    await assert.rejects(offer.workspace(employee), { code: 'ERR_PROMOTION_COUPON_OFFER_INVALID' });
});

test('report channels adopt only through the pinned private installer and retain an identical replay', async t => {
    fixture(t);
    const get = CONFIG.get;
    const role = { code: 'COMMERCE', publication: 'OPERATIONAL' };
    CONFIG.get = key => key === 'runtimeRole' ? role : get(key);
    const header = { schemaName: 'promotionReportChannelCatalogue', operation: 'saveAll',
        lifecycle: 'REFERENCE', destinationRole: 'COMMERCE' };
    assert.equal(operation.validateImportTarget(header), false);
    assert.equal(schemas.promotionReportChannelCatalogue.router.enabled, false);
    assert.equal(schemas.promotionReportChannelCatalogue.backoffice.enabled, false);
    assert.throws(() => channelContribution.guardSave({ tenant: 't', model: {} }));
    const contribution = {
        moduleName: 'projectContent', releaseCode: 'projectContent:channels', version: '0.0.1', checksum: 'a'.repeat(64),
        owningDomain: 'promotion', installer: 'PROMOTION_REPORT_CHANNEL_CATALOGUE', dataType: 'sample',
        lifecycle: 'REFERENCE', selectionPolicy: 'EXPLICIT', destinationRole: 'COMMERCE',
    };
    const request = { tenant: 't', contribution,
        authData: { tenant: 't', entCode: 'issuer', principalType: 'human', tokenType: 'access',
            loginId: 'admin', userGroups: ['adminGroup'], permissions: ['import.sample.run', 'commerce.promotion.manage'] } };
    SERVICE.DefaultSecuredRequestPipelineService = {
        getEffectiveUserGroupCodes: groups => groups,
        hasPlatformFullAccess: () => false,
        getGrantedPermissions: r => r.authData.permissions,
        isPermissionGranted: (permission, permissions) => permissions.includes(permission),
    };
    const ownerAuth = { isSystem: true };
    SERVICE.DefaultPromotionBusinessWorkbenchService = { persistenceAuth: () => ownerAuth };
    SERVICE.DefaultPromotionSetupContributionService = require('../src/service/defaultPromotionSetupContributionService');
    const channels = [{ code: 'web', name: 'Website' }];
    SERVICE.DefaultDataReleaseService = { readContributionPayload: async (selected, installer, name) => {
        assert.deepEqual(selected, contribution);
        assert.equal(installer, contribution.installer);
        assert.equal(name, 'promotionReportChannels.json');
        return { contractVersion: 1, tenant: 't', active: true, channels };
    } };
    let stored, writes = 0;
    SERVICE.DefaultPromotionReportChannelCatalogueService = {
        get: async ({ query, authData }) => {
            assert.deepEqual(query, { code: 'reportChannels', tenant: 't' });
            assert.equal(authData, ownerAuth);
            return { code: 'SUC_FIND_00000', count: Number(Boolean(stored)), result: stored ? [structuredClone(stored)] : [] };
        },
        save: async write => {
            assert.equal(channelContribution.guardSave(write), true);
            assert.equal(write.authData, ownerAuth);
            assert.equal(stored, undefined);
            stored = structuredClone(write.model);
            writes++;
            return { code: 'SUC_SAVE_00000', result: structuredClone(stored) };
        },
    };
    const options = { ...request, authData: { ...request.authData, permissions: ['import.sample.run'] } };
    await assert.rejects(channelContribution.installContribution(options));
    role.publication = 'STAGED';
    await assert.rejects(channelContribution.installContribution(request));
    role.publication = 'OPERATIONAL';
    assert.deepEqual(await channelContribution.preflightContribution(request), { ready: true, data: { status: 'READY' } });
    assert.equal(writes, 0);
    const catalogue = SERVICE.DefaultPromotionReportChannelCatalogueService, save = catalogue.save;
    for (const receipt of [{ code: 'SUC_SAVE_00000' }, { code: 'SUC_UPD_00000', result: { code: 'reportChannels' } }]) {
        catalogue.save = async () => receipt;
        await assert.rejects(channelContribution.installContribution(request), { code: 'ERR_PROMOTION_SETUP_INVALID' });
        assert.equal(writes, 0);
    }
    catalogue.save = save;
    assert.deepEqual(await channelContribution.installContribution(request), { data: { status: 'INSTALLED' } });
    assert.deepEqual(await channelContribution.installContribution(request), { data: { status: 'CURRENT' } });
    channels[0].name = 'Different';
    await assert.rejects(channelContribution.installContribution(request));
    assert.equal(stored.channels[0].name, 'Website');
    assert.equal(writes, 1);
});

test('workspace source contribution is hash-declared separately from executable releases', () => {
    const fs = require('node:fs'), path = require('node:path');
    const manifest = require('../data/manifest.json'), section = manifest.sections.couponOfferPresentation;
    assert.equal(section.kind, 'SOURCE_CONTRIBUTION');
    assert.equal(section.sourceRoot, 'backoffice');
    assert.equal(section.dataType, undefined);
    const file = 'backoffice/promotionCouponOfferPresentationData.js';
    assert.deepEqual(Object.keys(section.files), [file]);
    const currentSource = fs.readFileSync(path.join(__dirname, '../data', file));
    assert.equal(section.files[file], crypto.createHash('sha256').update(currentSource).digest('hex'));
    const readOriginal = require('../../../../../../nodics.foundation/modules/nTooling/test/helpers/readFrozenFixtureSource');
    const change = require('./fixtures/promotionDocumentationFrozen005/coupon-offer-source-replay.json');
    const beforePayment = readOriginal(currentSource, change.documentedSha256, change.beforePaymentOption);
    assert.ok(beforePayment);
    for (const historicalManifest of [
        require('./fixtures/promotionDocumentationFrozen004/manifest.json'),
        require('./fixtures/promotionDocumentationFrozen005/manifest.json')
    ]) {
        const retained = historicalManifest.sections.couponOfferPresentation.files[file];
        const originalSource = readOriginal(beforePayment, retained, change);
        assert.ok(originalSource);
        assert.equal(crypto.createHash('sha256').update(originalSource).digest('hex'), retained);
    }
});

test('explicit NONE/fixed validity and supported requirements inherit validated bounds', t => {
    const f = fixture(t);
    assert.equal(offer.validate(f.campaign.couponOffer).expiry.mode, 'NONE');
    for (const change of [{ expiry: {} }, { supply: { mode: 'UNLIMITED', quantity: 9999 } },
        { ownerLimit: 0 }, { requirements: { type: 'REWARDS', priceRef: 'price', customRule: true } }])
        assert.throws(() => offer.validate({ ...f.campaign.couponOffer, ...change }));
    const fixed = { ...f.campaign.couponOffer, expiry: { mode: 'FIXED', at: '2030-01-01T00:00:00.000Z' } };
    assert.equal(offer.validate(fixed).expiryReminderEnabled, undefined);
    assert.equal(offer.validate({ ...fixed, expiryReminderEnabled: true }).expiryReminderEnabled, true);
    assert.equal(offer.validate({ ...fixed, expiryReminderEnabled: true,
        expiryReminderLeadTimeSeconds: 1296000 }).expiryReminderLeadTimeSeconds, 1296000);
    for (const value of [0, null, '86400', 31536001])
        assert.throws(() => offer.validate({ ...fixed, expiryReminderEnabled: true, expiryReminderLeadTimeSeconds: value }));
    assert.throws(() => offer.validate({ ...fixed, expiryReminderLeadTimeSeconds: 86400 }));
    assert.throws(() => offer.validate({ ...fixed, expiryReminderEnabled: 'true' }));
    assert.throws(() => offer.validate({ ...f.campaign.couponOffer, expiryReminderEnabled: true }));
    f.settings.couponOffers.maximumCertificates = 1;
    assert.throws(() => offer.requirements({ type: 'CERTIFICATES', certificates: { quantity: 2, categoryCode: 'c', milestoneCode: 'm' } }));
    delete f.settings.couponOffers.maximumCertificates;
    assert.throws(() => offer.validate(f.campaign.couponOffer));
});

test('the signed published offer timing is frozen in the sold coupon', async t => {
    const f = fixture(t), request = f.request();
    Object.assign(f.campaign.couponOffer, {
        expiry: { mode: 'FIXED', at: '2099-01-01T00:00:00.000Z' },
        expiryReminderEnabled: true, expiryReminderLeadTimeSeconds: 1296000,
    });
    const reserved = await f.operation.reserveCouponCodeForCheckout(request);
    const sold = await f.operation.confirmCouponCodeSale({
        ...request, payload: { ...request.payload, couponCode: reserved.code },
    });
    assert.equal(sold.purchasePolicy.couponOffer.expiryReminderLeadTimeSeconds, 1296000);
    f.campaign.couponOffer.expiryReminderLeadTimeSeconds = 86400;
    assert.equal(sold.purchasePolicy.couponOffer.expiryReminderLeadTimeSeconds, 1296000);
});

test('offer-wide supply and lifetime owner caps commit with sale, including concurrent final units and replay', async t => {
    const f = fixture(t), first = f.request();
    const reserved = await f.operation.reserveCouponCodeForCheckout(first);
    assert.equal(reserved.status, 'RESERVED');
    assert.equal((await f.operation.reserveCouponCodeForCheckout(first)).code, reserved.code);
    await assert.rejects(f.operation.reserveCouponCodeForCheckout(f.request('buyer', 'second')));
    const sale = { ...first, payload: { ...first.payload, couponCode: reserved.code } };
    const sold = await f.operation.confirmCouponCodeSale(sale);
    assert.equal(sold.status, 'SOLD');
    assert.equal(sold.purchasePolicy.version, 2);
    assert.equal(sold.validTo, undefined);
    assert.equal((await f.operation.confirmCouponCodeSale(sale)).soldAt.getTime(), sold.soldAt.getTime());
    const results = await Promise.allSettled([f.operation.reserveCouponCodeForCheckout(f.request('two', 'two')),
        f.operation.reserveCouponCodeForCheckout(f.request('three', 'three'))]);
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
    assert.deepEqual([...f.tables.get('couponOfferSupply').values()].map(row => [row.evidence.reserved, row.evidence.completed]), [[1, 1]]);
    await assert.rejects(f.operation.revokePurchasedCoupon({ ...sale, couponCode: sold.code, orderCode: sold.orderCode, refundCode: 'refund' }));
});

test('failed receipt persistence rolls back coupon and both counters; uncertainty retains holds', async t => {
    const f = fixture(t), r = f.request();
    f.state.failNextWrite = 'couponAcquisitionReservation';
    await assert.rejects(f.operation.reserveCouponCodeForCheckout(r));
    assert.equal(f.tables.get('couponOfferSupply').size, 0);
    assert.equal([...f.tables.get('coupon').values()].filter(row => row.status === 'RESERVED').length, 0);
    const coupon = await f.operation.reserveCouponCodeForCheckout(r), command = { ...r, payload: { ...r.payload, couponCode: coupon.code } };
    await assert.rejects(f.operation.releaseCouponCodeReservation(command));
    assert.equal(f.tables.get('coupon').get(coupon.code).status, 'RESERVED');
    f.state.failure = { status: 'FAILED', orderCode: r.payload.orderCode, couponUsable: false, inputsReconciled: true };
    const released = await f.operation.releaseCouponCodeReservation(command);
    assert.equal(released.status, 'ACTIVE');
    assert.equal(released.offerAllocationCode, undefined);
    assert.equal([...f.tables.get('couponOwnerAllowance').values()][0].evidence.reserved, 0);
    await assert.rejects(f.operation.reserveCouponCodeForCheckout(r));
});

test('unlimited offers issue one real protected unit per command while preserving lifetime owner caps', async t => {
    const f = fixture(t);
    f.campaign.couponOffer.supply = { mode: 'UNLIMITED' };
    const r = f.request(), coupon = await f.operation.reserveCouponCodeForCheckout(r);
    assert.ok(coupon.protectedToken.ciphertext);
    assert.equal(f.tables.get('couponBatch').size, 1);
    assert.equal(f.state.captured.length, 1);
    assert.equal((await f.operation.reserveCouponCodeForCheckout(r)).code, coupon.code);
    assert.equal(f.state.captured.length, 1);
    await assert.rejects(f.operation.reserveCouponCodeForCheckout(f.request('buyer', 'different')));
    const availability = await allocation.availability(r, f.campaign);
    assert.equal(availability.supplyMode, 'UNLIMITED');
    assert.equal(availability.availableQuantity, null);
});

test('delegated unlimited offers refuse before holds or issuance and do not advertise availability', async t => {
    const f = fixture(t), r = f.request();
    f.campaign.couponOffer.supply = { mode: 'UNLIMITED' };
    f.campaign.issuerEnterpriseRef.code = 'other-issuer';
    await assert.rejects(allocation.reserve(r, f.campaign), { code: 'ERR_PROMOTION_COUPON_ALLOCATION_UNCONFIRMED' });
    assert.equal(f.tables.get('couponOfferSupply').size, 0);
    assert.equal(f.tables.get('couponOwnerAllowance').size, 0);
    assert.equal(f.tables.get('couponBatch').size, 0);
    assert.equal(f.state.captured.length, 0);
    const available = await allocation.availability(r, f.campaign);
    assert.equal(available.available, false);
    assert.equal(available.availableQuantity, null);
    SERVICE.DefaultCouponOfferAllocationService = { ...allocation, issuance: () => true };
    await assert.rejects(secure.issueOfferUnit({ ...r, transactionContext: {} }, f.campaign, 'allocation'),
        { code: 'ERR_PROMOTION_SECURE_ISSUANCE_UNCONFIRMED' });
    assert.equal(f.state.captured.length, 0);
});

test('ordinary priced purchases keep Pricing private and complete only from the original Payment capture', async t => {
    const f = fixture(t), r = f.request(), requirement = { type: 'PAYMENT', priceRef: 'retail-usd-row' };
    f.campaign.couponOffer.requirements = requirement;
    const offerCopy = structuredClone(f.campaign.couponOffer);
    assert.deepEqual(offer.normalizeOffer(offerCopy), offerCopy);
    assert.throws(() => offer.requirements({ type: 'PAYMENT' }, 't'));
    assert.throws(() => offer.requirements({ ...requirement, certificates: {} }, 't'));
    assert.throws(() => offer.requirements({ ...requirement, amount: '5.00' }, 't'));
    assert.deepEqual(offer.publicSupply({ available: true, purchaseRequirements: requirement, expiry: { mode: 'NONE' } }, 't'),
        { available: true, status: 'IN_STOCK', acquisitionRequirements: { type: 'PAYMENT' }, expiry: { mode: 'NONE' } });
    const source = SERVICE.DefaultDigitalCommerceCouponAcquisitionService;
    source.readCertificateEligibility = () => assert.fail('Monetary purchases do not consult certificate eligibility');
    await assert.rejects(f.operation.reserveCouponCodeForCheckout({ ...r, payload: { ...r.payload, certificateCodes: ['c1'] } }));
    const coupon = await f.operation.reserveCouponCodeForCheckout(r);
    const sale = { ...r, payload: { ...r.payload, couponCode: coupon.code } };
    const complete = source.completion;
    for (const changes of [
        { paymentCaptureReference: undefined }, { paymentCaptureReference: '   ' },
        { rewardCaptureReference: 'reward-capture' }, { certificateCodes: ['c1'] },
        { certificateCodes: undefined }, { orderCode: 'different-order' }, { ownerRef: { type: 'CUSTOMER', code: 'other' } },
    ]) {
        source.completion = async request => ({ ...await complete(request), ...changes });
        await assert.rejects(f.operation.confirmCouponCodeSale(sale));
        assert.equal(f.tables.get('coupon').get(coupon.code).status, 'RESERVED');
    }
    source.completion = complete;
    const sold = await f.operation.confirmCouponCodeSale(sale);
    assert.equal(sold.status, 'SOLD');
    assert.deepEqual(sold.purchasePolicy.couponOffer.requirements, requirement);
    const original = [...f.tables.get('couponAcquisitionReservation').values()][0].evidence;
    assert.equal(original.completion.paymentCaptureReference, 'payment-capture');
    assert.equal(original.completion.rewardCaptureReference, undefined);
    source.completion = () => assert.fail('Completed replay uses its retained original receipt');
    assert.equal((await f.operation.confirmCouponCodeSale(sale)).code, sold.code);
    assert.equal([...f.tables.get('couponOfferSupply').values()][0].evidence.completed, 1);
    const rows = f.tables.get('couponAcquisitionReservation'), [code, retained] = [...rows][0];
    const broken = structuredClone(retained);
    delete broken.evidence.completion.paymentCaptureReference;
    rows.set(code, broken);
    await assert.rejects(allocation.complete(sale, sold));
});

test('certificate-only consumes exact selected eligibility without fake capture', async t => {
    const f = fixture(t), r = f.request();
    f.campaign.couponOffer.requirements = { type: 'CERTIFICATES', certificates: { quantity: 2, categoryCode: 'phone', milestoneCode: 'RECYCLED' } };
    r.payload.certificateCodes = ['c1', 'c2'];
    f.state.eligibility = r.payload.certificateCodes.map(code => ({ code, ownerRef: r.ownerRef, valid: true, consumed: false,
        available: true, categoryCode: 'phone', milestoneCodes: ['RECYCLED'] }));
    const coupon = await f.operation.reserveCouponCodeForCheckout(r);
    const sold = await f.operation.confirmCouponCodeSale({ ...r, payload: { ...r.payload, couponCode: coupon.code } });
    assert.equal(sold.purchasePolicy.couponOffer.requirements.type, 'CERTIFICATES');
    const receipt = [...f.tables.get('couponAcquisitionReservation').values()][0];
    assert.equal(receipt.evidence.completion.rewardCaptureReference, undefined);
    const other = f.request('other', 'other'); other.payload.certificateCodes = ['c1', 'c1'];
    await assert.rejects(f.operation.reserveCouponCodeForCheckout(other));
});

test('combined acquisition requires exact selected certificates and a completed reward capture', async t => {
    const f = fixture(t), r = f.request();
    f.campaign.couponOffer.requirements = { type: 'BOTH', priceRef: 'price', certificates: {
        quantity: 1, categoryCode: 'phone', milestoneCode: 'RECYCLED' } };
    r.payload.certificateCodes = ['selected'];
    f.state.eligibility = [{ code: 'different', ownerRef: r.ownerRef, valid: true, consumed: false,
        available: true, categoryCode: 'phone', milestoneCodes: ['RECYCLED'] }];
    await assert.rejects(f.operation.reserveCouponCodeForCheckout(r));
    assert.equal(f.tables.get('couponOfferSupply').size, 0);
    f.state.eligibility[0].code = 'selected';
    const coupon = await f.operation.reserveCouponCodeForCheckout(r);
    const complete = SERVICE.DefaultDigitalCommerceCouponAcquisitionService.completion;
    SERVICE.DefaultDigitalCommerceCouponAcquisitionService.completion = async input => {
        const proof = await complete(input); delete proof.rewardCaptureReference; return proof;
    };
    const command = { ...r, payload: { ...r.payload, couponCode: coupon.code } };
    await assert.rejects(f.operation.confirmCouponCodeSale(command));
    assert.equal(f.tables.get('coupon').get(coupon.code).status, 'RESERVED');
    assert.equal([...f.tables.get('couponOfferSupply').values()][0].evidence.completed, 0);
    SERVICE.DefaultDigitalCommerceCouponAcquisitionService.completion = complete;
    assert.equal((await f.operation.confirmCouponCodeSale(command)).status, 'SOLD');
});

test('Enterprise cap is canonical across employee actors and owner object key order', async t => {
    const f = fixture(t), first = f.request('enterprise', 'first'), second = f.request('enterprise', 'second');
    SERVICE.DefaultDigitalParticipationService = { couponUnit: async () => {} }; // Digital admission is separately composed in its owner tests.
    first.ownerRef = { type: 'ENTERPRISE', code: 'enterprise' };
    second.ownerRef = { code: 'enterprise', type: 'ENTERPRISE' };
    first.authData = { tenant: 't', principalType: 'employee', loginId: 'employee-one' };
    second.authData = { tenant: 't', principalType: 'employee', loginId: 'employee-two' };
    await f.operation.reserveCouponCodeForCheckout(first);
    await assert.rejects(f.operation.reserveCouponCodeForCheckout(second));
    assert.equal(f.tables.get('couponOwnerAllowance').size, 1);
    assert.deepEqual([...f.tables.get('couponOwnerAllowance').values()][0].evidence.ownerRef, first.ownerRef);
});

test('fixed rights do not slide with purchase time or mutable campaign edits', async t => {
    const f = fixture(t), r = f.request(), purchasedAt = new Date('2026-10-18T10:00:00Z');
    f.campaign.couponOffer.expiry = { mode: 'FIXED', at: '2027-01-01T00:00:00.000Z' };
    const coupon = f.tables.get('coupon').get('coupon1');
    const patch = await offer.capture(r, f.campaign, coupon, purchasedAt);
    const saved = { ...coupon, ...patch, soldAt: purchasedAt };
    assert.equal(patch.validTo.toISOString(), '2027-01-01T00:00:00.000Z');
    assert.equal(offer.retained(saved, { ...f.campaign, actions: { discountAmount: '999' } }).actions.discountAmount, '5');
    assert.throws(() => offer.retained({ ...saved, validTo: new Date('2028-01-01') }));
    const none = { ...saved, purchasePolicy: structuredClone(saved.purchasePolicy) };
    none.purchasePolicy.couponOffer.expiry = { mode: 'NONE' };
    assert.throws(() => offer.retained(none));
});

test('private records refuse generic reads/writes and unqualified topology', async t => {
    const f = fixture(t);
    await assert.rejects(SERVICE.DefaultCouponOwnerAllowanceService.get({ query: {} }));
    await assert.rejects(SERVICE.DefaultCouponOwnerAllowanceService.save({ model: {} }));
    SERVICE.DefaultDatabaseTransactionService.capabilities = () => ({ multiRecordAtomic: false });
    await assert.rejects(f.operation.reserveCouponCodeForCheckout(f.request()));
    assert.equal(f.tables.get('couponOfferSupply').size, 0);
});

test('benefit/supply edits and imported replacements cannot change existing offers; prefill removes identities', async t => {
    const f = fixture(t), r = f.request();
    for (const model of [{ actions: { discountAmount: '9' } }, { couponOffer: { ...f.campaign.couponOffer, supply: { mode: 'UNLIMITED' } } }])
        await assert.rejects(offer.protect({ ...r, query: { code: 'offer' }, model }));
    const cosmetic = { ...r, query: { code: 'offer' }, model: { name: 'Corrected' } };
    await offer.protect(cosmetic); assert.equal(cosmetic.query.revision, 0);
    await assert.rejects(offer.protect({ ...r, query: { code: 'offer', revision: 99 }, model: { name: 'Stale correction' } }),
        { code: 'ERR_PROMOTION_COUPON_OFFER_INVALID' });
    SERVICE.DefaultPromotionDraftService = { scope: () => ({ tenant: 't', enterpriseCode: 'issuer' }) };
    SERVICE.DefaultPromotionBusinessWorkbenchService = { context: () => ({ tenant: 't', enterpriseCode: 'issuer' }),
        persistenceAuth: () => r.authData };
    const prefill = await offer.prefill({ ...r, promotionCode: 'offer' });
    assert.deepEqual(Object.keys(prefill).sort(), ['actions', 'conditions', 'couponOffer', 'name', 'vendorEnterpriseRef']);
    assert.deepEqual(prefill.vendorEnterpriseRef, f.campaign.vendorEnterpriseRef);
});

test('offer inspection and prefill read scoped inactive drafts without borrowing active sales admission', async t => {
    const f = fixture(t), r = { ...f.request(), promotionCode: 'offer' };
    const scope = { tenant: 't', enterpriseCode: 'issuer' };
    SERVICE.DefaultPromotionBusinessWorkbenchService = { context: () => structuredClone(scope), persistenceAuth: () => r.authData };
    SERVICE.DefaultPromotionDraftService = { scope: () => structuredClone(scope) };
    const campaign = f.tables.get('promotion').get('offer');
    campaign.active = false; campaign.status = 'DRAFT';
    SERVICE.DefaultCouponSellerAuthorizationService.campaign = async () => { throw new Error('Sales admission is not draft inspection'); };
    assert.equal((await offer.inspect(r)).status, 'DRAFT');
    assert.equal((await offer.prefill(r)).couponOffer.version, 1);
    campaign.enterpriseCode = 'foreign';
    await assert.rejects(offer.inspect(r), { code: 'ERR_PROMOTION_COUPON_OFFER_INVALID' });
    campaign.enterpriseCode = 'issuer';
    const get = SERVICE.DefaultPromotionService.get;
    SERVICE.DefaultPromotionService.get = async input => {
        assert.deepEqual(input.query, { tenant: 't', enterpriseCode: 'issuer', code: 'offer' });
        const result = await get(input); scope.enterpriseCode = 'changed'; return result;
    };
    await assert.rejects(offer.inspect(r), { code: 'ERR_PROMOTION_COUPON_OFFER_INVALID' });
});

test('bilateral participation requires acceptance, retains scopes after withdrawal, and refuses stale commands', async t => {
    const f = fixture(t);
    SERVICE.DefaultStoreMerchantReadService = { read: async (_r, code) => ({ code, enterpriseRef: { code: 'redeemer' } }) };
    const r = { tenant: 't', promotionCode: 'offer', enterpriseCode: 'issuer', authData: { enterpriseCode: 'issuer', loginId: 'issuer-staff' },
        payload: { action: 'AUTHORIZE', redeemerEnterpriseCode: 'redeemer', scope: { mode: 'SELECTED', storeCodes: ['outlet'] }, expectedRevision: 0, commandReference: 'invite' } };
    await participation.decide(r);
    assert.equal((await participation.capture(r, f.campaign)).length, 1);
    const accept = { ...r, enterpriseCode: 'redeemer', authData: { enterpriseCode: 'redeemer', loginId: 'redeemer-staff' },
        payload: { action: 'ACCEPT', redeemerEnterpriseCode: 'redeemer', expectedRevision: 0, commandReference: 'accept' } };
    await participation.decide(accept);
    const retained = await participation.capture(r, f.campaign);
    assert.equal(retained.length, 2);
    await assert.rejects(participation.decide({ ...accept, payload: { ...accept.payload, commandReference: 'stale' } }));
    await participation.decide({ ...accept, payload: { action: 'WITHDRAW', redeemerEnterpriseCode: 'redeemer', expectedRevision: 1, commandReference: 'withdraw' } });
    assert.equal((await participation.capture(r, f.campaign)).length, 1);
    assert.deepEqual(retained[1].scope.storeCodes, ['outlet']);
});

test('report refresh pages complete history, uses event time and actual redeemer, protects all related cells and retains failed watermark', async t => {
    const f = fixture(t); f.settings.acquisitionReporting.enabled = true; f.settings.acquisitionReporting.pageSize = 1;
    const base = { kind: 'REDEMPTION', promotionCode: 'offer', issuerEnterpriseCode: 'issuer', redeemerEnterpriseCode: 'redeemer',
        storeCode: 'outlet', ownerRef: { type: 'ENTERPRISE', code: 'buyer-enterprise' }, channel: 'circa', confirmed: true, historyKnown: true };
    let events = [{ ...base, sourceId: 'later', confirmedAt: '2026-10-16T00:00:00.000Z' },
        { ...base, sourceId: 'earlier', confirmedAt: '2026-10-15T00:00:00.000Z' }];
    const coverageThrough = '2026-10-17T00:00:00.000Z';
    SERVICE.DefaultDigitalCommerceCouponAcquisitionService.reportingEvents = async r => {
        const index = r.cursor ? Number(r.cursor) : 0;
        return { tenant: 't', snapshotId: 'snapshot', historyComplete: true, coverageThrough, events: [events[index]],
            complete: index === events.length - 1, nextCursor: index === events.length - 1 ? null : String(index + 1) };
    };
    const request = { tenant: 't', channelCode: 'circa', authData: { tenant: 't', principalType: 'service', tokenType: 'internal' } };
    await reporting.refresh(request);
    const projection = [...f.tables.get('couponAcquisitionProjection').values()][0];
    assert.equal(projection.evidence.events[0].sourceId, 'earlier');
    assert.equal(projection.evidence.events[0].classification, 'NEW_THROUGH_CHANNEL');
    assert.equal(projection.evidence.events[1].classification, 'RETURNING_THROUGH_CHANNEL');
    const result = reporting.aggregate(projection.evidence.events, 5, 'REDEEMER');
    assert.equal(result.protected, true); assert.ok(Object.values(result.counts).every(value => value === null));
    const issuer = reporting.aggregate(projection.evidence.events, 5, 'ISSUER');
    assert.equal(issuer.counts.newThroughChannel, null);
    events = [events[0], { ...events[0], confirmedAt: '2026-10-14T00:00:00.000Z' }];
    await assert.rejects(reporting.refresh(request));
    assert.deepEqual([...f.tables.get('couponAcquisitionProjection').values()][0], projection);
});

test('reporting reconciles over one thousand facts and counts a known Enterprise once across employee events', async t => {
    const f = fixture(t); f.settings.acquisitionReporting.enabled = true;
    const events = Array.from({ length: 1001 }, (_, index) => ({ sourceId: 'source-' + String(index).padStart(4, '0'),
        kind: 'REDEMPTION', promotionCode: 'offer', issuerEnterpriseCode: 'issuer', redeemerEnterpriseCode: 'redeemer',
        storeCode: 'outlet', ownerRef: index % 2 ? { code: 'enterprise', type: 'ENTERPRISE' } : { type: 'ENTERPRISE', code: 'enterprise' },
        confirmedAt: new Date(Date.UTC(2026, 9, 1, 0, 0, index)).toISOString(), channel: 'circa', confirmed: true, historyKnown: index !== 0 }));
    let pages = 0;
    SERVICE.DefaultDigitalCommerceCouponAcquisitionService.reportingEvents = async r => {
        pages++; const offset = Number(r.cursor || 0), next = offset + r.pageSize;
        return { tenant: 't', snapshotId: 'snapshot-large', coverageThrough: '2026-10-17T00:00:00.000Z', historyComplete: true,
            events: events.slice(offset, next), complete: next >= events.length, nextCursor: next >= events.length ? null : String(next) };
    };
    await reporting.refresh({ tenant: 't', channelCode: 'circa', authData: { tenant: 't', principalType: 'service', tokenType: 'internal' } });
    assert.equal(pages, 6);
    const rows = [...f.tables.get('couponAcquisitionProjection').values()][0].evidence.events;
    assert.equal(rows.length, 1001);
    assert.equal(rows[0].classification, 'UNKNOWN');
    assert.equal(rows[1].classification, 'RETURNING_THROUGH_CHANNEL');
    assert.equal(rows.filter(row => row.classification === 'NEW_THROUGH_CHANNEL').length, 0);
    assert.equal(reporting.aggregate(rows, 5, 'REDEEMER').protected, true);
});


test('private Coupon acquisition checks installed tenant transactions and one original complete receipt', async t => {
    const f = fixture(t), r = f.request(), policy = SERVICE.DefaultCouponAcquisitionPersistenceService;
    const owner = SERVICE.DefaultCouponOwnerAllowanceService, model = f.models.couponOwnerAllowance;
    const record = { tenant: r.tenant, code: 'allowance' };
    for (const response of [{ code: 'SUC_SAVE_00000', count: 1, result: [record] },
        { code: 'SUC_FIND_00000', count: 1, total: 2, result: [record] }]) {
        owner.get = async command => { policy.providerRead(command,model); return response; };
        await assert.rejects(policy.read('couponOwnerAllowance',r,record.code));
    }
    owner.get = async command => {
        assert.equal(policy.providerRead(command,model),true);
        assert.throws(() => policy.providerRead(command,f.models.couponOfferSupply));
        return { code:'SUC_FIND_00000', count:1, result:[record] };
    };
    assert.deepEqual(await policy.read('couponOwnerAllowance',r,record.code),record);
    const get = CONFIG.get;
    CONFIG.get = (key,tenant) => key === 'database' && tenant === r.tenant ? {transactions:{enabled:false}} : get(key,tenant);
    await assert.rejects(policy.installed(r,['couponOwnerAllowance']));
});


test('new reservations inherit their tenant duration and replay keeps the original expiry', async t => {
    const f = fixture(t), r = f.request(), get = CONFIG.get;
    let seconds = 17;
    CONFIG.get = (key,tenant) => key === 'promotion' && tenant === r.tenant
        ? { ...f.settings, couponOffers:{ ...f.settings.couponOffers,reservationSeconds:seconds } } : get(key,tenant);
    const first = await f.operation.reserveCouponCodeForCheckout(r);
    assert.equal(new Date(first.reservedUntil) - new Date(first.reservedAt),seconds*1000);
    seconds = 4;
    const replay = await f.operation.reserveCouponCodeForCheckout(r);
    assert.equal(new Date(replay.reservedUntil).getTime(),new Date(first.reservedUntil).getTime());
});


test('narrower tenant intake bounds refuse new offers and preserve the original sold terms, replay and withdrawal', async t => {
    const f = fixture(t), request = f.request(), initial = CONFIG.get;
    const limits = { ...f.settings.couponOffers };
    CONFIG.get = (key, tenant) => key === 'promotion' && tenant === request.tenant
        ? { ...f.settings, couponOffers: limits } : initial(key, tenant);
    const coupon = await f.operation.reserveCouponCodeForCheckout(request);
    const sale = { ...request, payload: { ...request.payload, couponCode: coupon.code } };
    const original = await f.operation.confirmCouponCodeSale(sale);
    limits.maximumTermLength = 2;
    assert.throws(() => offer.validate(original.purchasePolicy.couponOffer, request.tenant));
    assert.deepEqual(offer.retained(original).couponOffer, original.purchasePolicy.couponOffer);
    assert.equal((await f.operation.confirmCouponCodeSale(sale)).soldAt.getTime(), original.soldAt.getTime());
    assert.equal((await f.operation.reserveCouponCodeForCheckout(request)).code, coupon.code);
    await assert.rejects(f.operation.reserveCouponCodeForCheckout(f.request('other', 'new')));

    const issuer = { tenant: request.tenant, promotionCode: f.campaign.code, enterpriseCode: 'issuer',
        authData: { enterpriseCode: 'issuer', loginId: 'issuer-admin' } };
    const revision = () => f.tables.get('couponRedeemerAgreement').get(participation.code(issuer, f.campaign.code)).revision;
    for (const [index, code] of ['first', 'second'].entries()) await participation.decide({ ...issuer,
        payload: { action: 'AUTHORIZE', redeemerEnterpriseCode: code, scope: { mode: 'ALL_ELIGIBLE' },
            expectedRevision: revision(), commandReference: 'invite-' + index } });
    limits.maximumParticipants = 1;
    assert.equal((await participation.decide({ ...issuer, payload: { action: 'WITHDRAW', redeemerEnterpriseCode: 'first',
        expectedRevision: revision(), commandReference: 'withdraw-first' } })).status, 'WITHDRAWN');
});
