/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/test/cmsPublicationOutboxReliability.test
 * @description Exercises CMS publication outbox retries, persisted event identity and cache invalidation.
 * @layer test
 * @owner cms
 * @override Extend the cms test fixtures and expectations when this owner contract changes.
 */

/** Validates after-commit delivery, ordering, duplicate suppression, lease recovery, and startup reconciliation. */
const assert = require('assert');
const events = [];
const matches = (model, query) => Object.keys(query || {}).every(key => {
    let expected = query[key];
    if (expected && expected.$in) return expected.$in.includes(model[key]);
    return model[key] === expected;
});
const generated = {
    get: async request => ({ result: events.filter(item => matches(item, request.query)) }),
    save: async request => { events.push(Object.assign({}, request.model)); return { result: [request.model] }; },
    update: async request => {
        let item = events.find(model => matches(model, request.query));
        if (!item) return { result: { modifiedCount: 0 } };
        Object.assign(item, request.model); return { result: { modifiedCount: 1 } };
    }
};
let role = 'ONLINE';
let tenants = [];
let contributor;
let rejection;
const identity = { projectCode: 'project', environmentCode: 'qa', serverCode: 'content', instanceCode: 'replica' };
const tokens = require('../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService');
const queries = [];

let invalidations = [];
let transactionOpen = false;
global.CLASSES = { NodicsError: class extends Error {
    constructor(code, message) { super(message); this.code = code; }
} };
global.CONFIG = { get: key => key === 'cms' ? { publication: { runtimeRole: role,
    outbox: { batchSize: 100, maximumAttempts: 10, leaseMs: 100, startupReconciliation: true } } } :
    key === 'runtimeIdentity' ? identity : key === 'defaultTenant' ? 'default' : undefined };
global.NODICS = { getActiveTenants: () => tenants, getInternalAuthToken: tenant => 'fixture.' + tenant };
global.SERVICE = {
    DefaultRuntimeLifecycleService: { registerContributor(name, definition) {
        assert.equal(name, 'cmsPublicationOutbox'); assert.equal(contributor, undefined); contributor = definition;
    } },
    DefaultServiceTokenService: tokens,
    DefaultAuthorizationProviderService: { authorizeToken: async ({ authToken }) => {
        const tenant = authToken.split('.')[1];
        if (tenant === 'revoked') throw new CLASSES.NodicsError('ERR_AUTH_00003');
        const scope = { ...identity, assignmentCode: tokens.runtimeDeploymentGrantCode(identity.environmentCode, identity.serverCode) };
        if (rejection === 'other-receiver') scope.serverCode = 'different';
        if (rejection === 'other-grant') scope.assignmentCode = 'different';
        return { code: 'SUC_SYS_00000', result: { tenant: rejection === 'other-tenant' ? 'other' : tenant,
            entCode: 'principal', principalType: 'service', tokenType: 'service', serviceId: 'background',
            modules: rejection === 'missing-cms' ? ['unrelated'] : ['cms'], runtimeScope: scope,
            runtimeInstanceId: scope.instanceCode, userGroups: [] } };
    } },
    DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ isSystem: true, userGroups: ['serviceAccountUserGroup'] }) },
    DefaultCmsPublicationEventOutboxService: generated,
    DefaultCmsDeliveryCacheInvalidationService: { invalidate: async request => {
        assert.strictEqual(transactionOpen, false, 'outbox side effects must run only after the target transaction commits');
        invalidations.push(request.publicationEvent.code);
    } }
};
const service = require('../src/service/publication/defaultCmsPublicationOutboxService');
const manifest = { code: 'manifest-v2', publicationCode: 'publication-v2' };
const request = { tenant: 'default', correlationId: 'correlation-v2', publicationOperationKey: 'publication-v2:activate:7' };

(async () => {
    transactionOpen = true;
    const committed = await service.enqueue('DEPLOY', manifest, request);
    assert.strictEqual(committed.status, 'PENDING');
    assert.strictEqual(committed.sequence, 7);
    assert.strictEqual(invalidations.length, 0);
    transactionOpen = false;
    await service.deliver(committed, request);
    assert.strictEqual(invalidations.length, 1);

    const duplicate = Object.assign({}, committed, { code: 'duplicate', status: 'PENDING', sequence: 8 });
    events.push(duplicate);
    await Promise.all([service.deliver(Object.assign({}, duplicate), request),
        service.deliver(Object.assign({}, duplicate), request)]);
    assert.strictEqual(invalidations.filter(code => code === 'duplicate').length, 1,
        'concurrent consumers must produce one cache invalidation');

    events.push({ code: 'later', publicationCode: 'publication-v2', manifestCode: 'manifest-v2', operation: 'ROLLBACK',
        status: 'PENDING', attempts: 0, sequence: 10 });
    events.push({ code: 'earlier', publicationCode: 'publication-v2', manifestCode: 'manifest-v2', operation: 'WITHDRAW',
        status: 'PENDING', attempts: 0, sequence: 9 });
    invalidations = [];
    await service.reconcile({ tenant: 'default' });
    assert.deepStrictEqual(invalidations, ['earlier', 'later'], 'reconciliation must preserve operation revision ordering');

    events.push({ code: 'expired-lease', publicationCode: 'publication-v2', manifestCode: 'manifest-v2', operation: 'DEPLOY',
        status: 'PROCESSING', attempts: 1, sequence: 11, leaseToken: 'old', leaseUntil: new Date(Date.now() - 1000).toISOString() });
    invalidations = [];
    await service.postInit();
    assert.deepStrictEqual(invalidations, [], 'postInit cannot query a tenant before models and credentials exist');
    const originalGet = generated.get;
    generated.get = async ctx => {
        assert.equal(ctx.authData.isSystem, true);
        assert.equal(ctx.authData.tenant, ctx.tenant);
        queries.push(ctx.tenant);
        return ctx.tenant === 'default' ? originalGet(ctx) : {result: []};
    };
    tenants = ['revoked', 'default', 'dedicated'];
    for (rejection of ['other-tenant', 'other-receiver', 'other-grant', 'missing-cms']) await contributor.ready();
    assert.deepStrictEqual(queries, [], 'invalid runtime claims must not reach tenant persistence');
    rejection = undefined;
    let indexingActors = 0;
    SERVICE.DefaultWcmsExperiencePublicationIndexingService = { async handlePublicationEvent(_event, request, actor) {
        assert.equal(request.authData.isSystem, true);
        assert.equal(actor.isSystem, undefined);
        assert.deepEqual(actor.userGroups, []);
        assert.equal(actor.tenant, request.tenant);
        assert.equal(actor.runtimeScope.instanceCode, identity.instanceCode);
        indexingActors++;
    } };
    await contributor.ready();
    assert.equal(indexingActors, 1);
    delete SERVICE.DefaultWcmsExperiencePublicationIndexingService;
    assert.deepStrictEqual(queries, ['default', 'dedicated'], 'one revoked tenant must not consume or block another tenant');
    generated.get = originalGet;
    assert.deepStrictEqual(invalidations, ['expired-lease'], 'Online startup must reclaim and redeliver expired work');
    assert.strictEqual(events.find(item => item.code === 'expired-lease').status, 'DELIVERED');

    events.push({ code: 'scoped-event', publicationCode: 'selected-cms', status: 'PENDING', attempts: 0, sequence: 12 });
    events.push({ code: 'unrelated-event', publicationCode: 'other-cms', status: 'PENDING', attempts: 0, sequence: 13 });
    invalidations = [];
    assert.deepStrictEqual(await service.reconcile({ tenant: 'default', publicationCode: 'selected-media' }),
        { selected: 0, delivered: 0, failed: 0 });
    assert.deepStrictEqual(invalidations, [], 'a Media-only request must not process unrelated CMS events');
    assert.deepStrictEqual(await service.reconcile({ tenant: 'default', publicationCode: 'selected-cms' }),
        { selected: 1, delivered: 1, failed: 0 });
    assert.deepStrictEqual(invalidations, ['scoped-event']);
    assert.strictEqual(events.find(item => item.code === 'unrelated-event').status, 'PENDING');
    for (const publicationCode of ['', ' ', null, { $ne: '' }]) {
        await assert.rejects(service.reconcile({ tenant: 'default', publicationCode }),
            error => error.code === 'ERR_PUB_00001');
    }
    assert.deepStrictEqual(invalidations, ['scoped-event'], 'invalid scope must fail before effects');

    const lost = { code: 'lease-lost', publicationCode: 'lease-race', status: 'PENDING', attempts: 2 };
    const exhausted = { code: 'exhausted', publicationCode: 'lease-race', status: 'PENDING', attempts: 10 };
    const held = { code: 'busy', publicationCode: 'lease-race', status: 'PROCESSING', attempts: 1,
        leaseToken: 'busy', leaseUntil: new Date(Date.now() + 60000).toISOString() };
    events.push(lost, exhausted, held);
    const originalUpdate = generated.update;
    generated.update = async ctx => {
        if (ctx.model.status === 'DELIVERED') {
            lost.leaseToken = 'another-worker';
            return { result: { modifiedCount: 0 } };
        }
        return originalUpdate(ctx);
    };
    invalidations = [];
    assert.deepEqual(await service.reconcile({ tenant: 'default', publicationCode: 'lease-race' }),
        { selected: 3, delivered: 0, failed: 2 });
    assert.deepStrictEqual(invalidations, ['lease-lost']);
    assert.equal(lost.status, 'PROCESSING');
    assert.equal(lost.leaseToken, 'another-worker');
    assert.equal(exhausted.attempts, 10);
    generated.update = originalUpdate;
    role = 'STAGED';
    contributor = undefined;
    events.push({ code: 'staged-pending', status: 'PENDING', attempts: 0, sequence: 12 });
    invalidations = [];
    await service.postInit();
    assert.equal(contributor, undefined);
    assert.deepStrictEqual(invalidations, [], 'Staged runtime must not consume the Online target outbox');
    console.log('CMS publication outbox reliability validated');
})().catch(error => { console.error(error); process.exit(1); });
