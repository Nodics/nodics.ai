/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module publish/test/publicationAtomicAuditContract.test
 * @description Checks that a publication transition persists its expected revision and associated audit together.
 * @layer test
 * @owner publish
 * @override Add project-specific cases in the contributing module’s test suite.
 */
/** Validates atomic publication state/journal persistence and audit-projection failure isolation. */
const assert = require('assert');

class NodicsError extends Error {
    constructor(code, message) { super(message || code); this.code = code; }
}

global.CLASSES = { NodicsError: NodicsError };
global.CONFIG = { get: key => key === 'defaultTenant' ? 'default' : undefined };

global.UTILS = { ...require('../../nDatabase/database/src/utils/utils'), isBlank: value =>
    value === undefined || value === null || (typeof value === 'object' && !Object.keys(value).length) };
const found = rows => ({ code: 'SUC_FIND_00000', result: rows, count: rows.length });

let updateRequest;
let projectionAttempts = 0;
global.SERVICE = {
    DefaultPublicationRequestService: {
        update: async request => {
            updateRequest = request;
            return { result: { modifiedCount: 1 } };
        }
    },
    DefaultPublicationAuditService: {
        save: async () => {
            projectionAttempts++;
            throw new Error('projection unavailable');
        },
        get: async () => found([])
    }
};

const repository = require('../src/service/defaultPublicationRepositoryService');

(async () => {
    let publication = { code: 'page-home', state: 'APPROVED', revision: 4, auditTrail: [{ revision: 4 }] };
    let updated = await repository.transitionWithAudit(publication, 4, { state: 'ACTIVATING' }, {
        publicationCode: publication.code,
        fromState: 'APPROVED',
        toState: 'ACTIVATING',
        actor: 'publisher-a'
    }, { tenant: 'tenant-a' });

    assert.strictEqual(updated.state, 'ACTIVATING');
    assert.strictEqual(updated.revision, 5);
    assert.strictEqual(updated.auditTrail.length, 2);
    assert.strictEqual(updated.auditTrail[1].revision, 5);
    assert.strictEqual(updateRequest.query.revision, 4, 'state/journal write must retain optimistic compare-and-set');
    assert.strictEqual(updateRequest.tenant, 'tenant-a', 'publication CAS must remain scoped to the authenticated tenant');
    assert.strictEqual(updateRequest.model.state, 'ACTIVATING');
    assert.strictEqual(updateRequest.model.auditTrail[1].toState, 'ACTIVATING');
    assert.strictEqual(projectionAttempts, 1, 'projection must be attempted after the authoritative atomic write');

    SERVICE.DefaultPublicationRequestService.update = async () => ({ result: { modifiedCount: 0 } });
    await assert.rejects(repository.transitionWithAudit(publication, 3, { state: 'ACTIVATING' }, {
        publicationCode: publication.code, fromState: 'APPROVED', toState: 'ACTIVATING'
    }, { tenant: 'tenant-a' }), /revision conflict/);
    assert.strictEqual(projectionAttempts, 1, 'a failed CAS must not emit an audit projection');

    SERVICE.DefaultPublicationRequestService.get = async request => found([{ code: 'shared-code', tenantEvidence: request.tenant }]);
    assert.strictEqual((await repository.get('shared-code', { tenant: 'tenant-a' })).tenantEvidence, 'tenant-a');
    assert.strictEqual((await repository.get('shared-code', { tenant: 'tenant-b' })).tenantEvidence, 'tenant-b');

    const exact = { code: 'home', domain: 'cms', rootType: 'pageRoute',
        rootCode: 'home', sourceVersion: '0', siteCode: 'site-a', catalogCode: 'catalog-a' };
    SERVICE.DefaultPublicationRequestService.get = async () => found([exact]);
    assert.strictEqual(await repository.create({ ...exact }), exact);
    await assert.rejects(repository.create({ ...exact, siteCode: 'site-b' }), { code: 'ERR_PUB_00004' });
    await assert.rejects(repository.create({ ...exact, catalogCode: 'catalog-b' }), { code: 'ERR_PUB_00004' });
    const { siteCode, ...olderRequest } = exact;
    assert.strictEqual(await repository.create(olderRequest), exact);

    const request = { tenant: 'tenant-a', authData: { tenant: 'tenant-a' } };
    const owner = SERVICE.DefaultPublicationRequestService;
    await assert.rejects(repository.get('home', { ...request, tenant: 'tenant-b' }));
    assert.equal(repository.getTenant({ authData: request.authData }), request.tenant);
    for (const bad of [{ result: [] }, { ...found([exact]), count: 2 }, found([{ ...exact, code: 'other' }]),
        { ...found([exact]), acknowledged: false }, found([{ ...exact, tenantCode: 'tenant-b' }])]) {
        owner.get = async () => bad;
        await assert.rejects(repository.get('home', request));
    }
    owner.get = async () => found([]);
    owner.save = async input => { assert.equal(input.options.insertOnly, true); return { result: exact }; };
    await assert.rejects(repository.create(exact, request), /could not be confirmed/);
    let winning;
    owner.get = async () => found(winning ? [winning] : []);
    owner.save = async input => {
        assert.equal(input.options.insertOnly, true);
        winning = { ...exact, rootCode: 'different' };
        throw new Error('duplicate');
    };
    await assert.rejects(repository.create(exact, request), { code: 'ERR_PUB_00004' });
    assert.equal(winning.rootCode, 'different');
    winning = undefined;
    owner.save = async () => { winning = { ...exact, revision: 0 }; throw new Error('unknown completion'); };
    assert.deepEqual(await repository.create(exact, request), winning);
    for (const bad of [{ success: false, result: { modifiedCount: 1 } },
        { code: 'ERR_UPD_00001', result: { modifiedCount: 1 } },
        { result: { matchedCount: 1, modifiedCount: 0 } },
        { result: { result: { acknowledged: false, modifiedCount: 1 } } },
        { result: { writeErrors: [{}], modifiedCount: 1 } }]) {
        owner.update = async () => bad;
        await assert.rejects(repository.transition(publication, 4, {}, request), /revision conflict/);
    }
    const audits = [0, 1, 2].map(revision => ({
        publicationCode: 'home', revision, toState: 'STAGED', actor: 'reviewer-a' }));
    const projected = audits.map(entry => repository.auditModel(entry));
    const auditOwner = SERVICE.DefaultPublicationAuditService;
    let pages = [];
    auditOwner.get = async input => {
        assert.equal(input.tenant, request.tenant);
        assert.equal(input.authData, request.authData);
        assert.equal(input.options.skipItemCache, true);
        if (input.query.code) return found(projected.filter(row => row.code === input.query.code));
        pages.push(input.searchOptions.pageNumber);
        return { ...found(projected.slice(input.searchOptions.pageNumber - 1, input.searchOptions.pageNumber)), count: 3 };
    };
    assert.equal((await repository.getAuditCodes('home', request, audits, 1)).size, 3);
    assert.deepEqual(pages, [1, 2, 3]);
    auditOwner.save = async input => { assert.equal(input.options.insertOnly, true); throw new Error('duplicate'); };
    assert.equal(await repository.appendAudit(audits[2], request), projected[2]);
    await assert.rejects(repository.appendAudit({ ...audits[2], actor: 'different' }, request), { code: 'ERR_PUB_00004' });
    await assert.rejects(repository.getAuditCodes('home', request, [{ ...audits[1], actor: 'different' }], 1));
    await assert.rejects(repository.getAuditCodes('home', request, [{ ...audits[0], publicationCode: 'different' }], 1));
    assert.equal(projected[2].actor, 'reviewer-a');
    auditOwner.get = async () => found([]);
    const databaseModel = require('../../nDatabase/mongodb/src/schemas/model').default;
    let stored = { ...updated, previousOnlineVersion: 'stale', activationOperation: { key: 'retained-operation' } };
    SERVICE.DefaultPublicationRequestService.update = request => databaseModel.updateItems.call(Object.assign({}, databaseModel, {
        dataBase: { getOptions: () => ({}) },
        updateMany: async (query, update) => {
            assert.strictEqual(query.revision, stored.revision);
            const next = { ...stored, ...update.$set };
            Object.keys(update.$unset || {}).forEach(key => { delete next[key]; });
            assert.ok(!Object.hasOwn(next, 'previousOnlineVersion') || typeof next.previousOnlineVersion === 'string');
            assert.ok(!Object.hasOwn(next, 'activationOperation') || next.activationOperation !== null);
            stored = next;
            return { modifiedCount: 1 };
        }
    }), request);
    const receipt = { operationKey: 'retained-operation', previousOnlineVersion: null };
    const completed = await repository.transitionWithAudit(stored, stored.revision,
        { state: 'ONLINE', previousOnlineVersion: null },
        { publicationCode: stored.code, fromState: 'ACTIVATING', toState: 'ONLINE', details: { receipt } },
        { tenant: 'tenant-a' });
    assert.strictEqual(Object.hasOwn(stored, 'previousOnlineVersion'), false);
    assert.strictEqual(Object.hasOwn(completed, 'previousOnlineVersion'), false);
    assert.strictEqual(stored.activationOperation.key, receipt.operationKey);
    assert.strictEqual(stored.auditTrail.at(-1).details.receipt.previousOnlineVersion, null);
    const fresh = await repository.transition(stored, stored.revision,
        { state: 'VALIDATING', activationOperation: null }, { tenant: 'tenant-a' });
    assert.strictEqual(Object.hasOwn(stored, 'activationOperation'), false);
    assert.strictEqual(Object.hasOwn(fresh, 'activationOperation'), false);
    console.log('nPublish atomic audit contract validated');
})().catch(error => { console.error(error); process.exit(1); });
