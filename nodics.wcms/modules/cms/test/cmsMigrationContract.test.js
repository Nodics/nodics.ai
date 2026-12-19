/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/test/cmsMigrationContract.test
 * @description Checks CMS migration previews, manual actions and owner customization.
 * @layer test
 * @owner cms
 * @override Extend the cms test fixtures and expectations when this owner contract changes.
 */

/** Verifies CMS migration preview, idempotency, explicit-route safety, and authority reuse. */
const assert = require('assert');
const migration = require('../src/service/migration/defaultCmsMigrationService');

global.CONFIG = { get: key => key === 'cms' ? { migration: { version: 1, rendererMappings: { 'view/home.html': 'page.home' }, routeMappings: [] } } : undefined };

let state = {
    types: [{ code: 'pageType' }, { code: 'componentType', kind: 'COMPONENT', contractVersion: 0 }],
    renderers: [{ code: 'pageType', renderer: 'view/home.html' }],
    pages: [{ code: 'home', typeCode: 'pageType' }],
    components: [{ code: 'hero', typeCode: 'componentType' }],
    associations: [{ code: 'homeHero', source: 'home', target: 'hero', index: 4 }],
    routes: []
};
let preview = migration.buildPreview(state);
assert(preview.changes.some(change => change.schema === 'cmsTypeCode' && change.to.kind === 'PAGE'));
assert(preview.changes.some(change => change.schema === 'cmsTypeCode2Renderer' && change.to.renderer === 'page.home'));
assert(preview.changes.some(change => change.schema === 'cmsComponentDetail' && change.to.slot === 'default' && change.to.index === 0));
assert(preview.manualActions.some(action => action.reason === 'ROUTE_MAPPING_REQUIRED'));
assert(!preview.changes.some(change => change.schema === 'cmsPageRoute'), 'routes must never be inferred from page codes');

let migrated = {
    types: [{ code: 'pageType', kind: 'PAGE', contractVersion: 0 }, { code: 'componentType', kind: 'COMPONENT', contractVersion: 0 }],
    renderers: [{ code: 'pageType', renderer: 'page.home', contractVersion: 0 }],
    pages: state.pages,
    components: state.components,
    associations: [{ code: 'homeHero', source: 'home', target: 'hero', slot: 'default', index: 0 }],
    routes: [{ code: 'homeRoute', site: 'site', path: '/home', locale: 'default', channel: 'web', page: 'home' }]
};
assert.strictEqual(migration.buildPreview(migrated).idempotent, true);

let customized = Object.assign({}, migration, { buildTypeChanges: () => [{ schema: 'cmsTypeCode', operation: 'UPDATE', code: 'custom', from: {}, to: { kind: 'PAGE' } }] });
assert(customized.buildPreview({ types: [], renderers: [], pages: [], components: [], associations: [], routes: [] }).changes.some(change => change.code === 'custom'));
console.log('CMS migration contract validated');

(async () => {
    class NodicsError extends Error { constructor(code) { super(code); this.code = code; } }
    global.CLASSES = { NodicsError };
    global.CONFIG = { get: (key, tenant) => key === 'defaultPageSize' ? 1 :
        { migration: { version: tenant === 'private' ? 7 : 1, routeMappings: [], rendererMappings: {} } } };
    const request = { tenant: 'private', authData: { tenant: 'private', loginId: 'owner' } };
    const rows = [{ code: 'a' }, { code: 'b' }];
    const calls = [];
    const service = { get: async r => {
        assert.equal(r.tenant, 'private'); assert.equal(r.authData, request.authData);
        calls.push(r.searchOptions);
        return { code: 'SUC_FIND_00000', count: 2, result: rows.slice(r.searchOptions.pageNumber - 1, r.searchOptions.pageNumber) };
    } };
    assert.deepEqual(await migration.readCollection(request, service), rows);
    assert.deepEqual(calls.map(c => c.pageNumber), [1, 2]);
    assert.equal(migration.buildPreview(state, 'private').migrationVersion, 7);
    const reject = async result => assert.rejects(migration.readCollection(request, { get: async () => result }), { code: 'ERR_CMS_00120' });
    for (const bad of [{ code: 'ERR_FIND_00005', result: [] }, { code: 'SUC_FIND_00000', count: 2, result: [] },
        { code: 'SUC_FIND_00000', count: 1, result: [{ tenant: 'other', code: 'a' }] },
        { code: 'SUC_FIND_00000', count: 2, result: [{ code: 'a' }] }]) await reject(bad);
    await assert.rejects(migration.readCollection({ ...request, tenant: 'other' }, service), { code: 'ERR_CMS_00120' });
    const old = { schema: 'cmsTypeCode', operation: 'UPDATE', code: 'a', from: { kind: 'COMPONENT' }, to: { kind: 'PAGE' } };
    let record = { code: 'a', kind: 'PAGE' };
    const history = { tenant: 'private', code: 'original', status: 'APPLIED', snapshot: { changes: [{ schema: old.schema, operation: old.operation, code: old.code, from: old.from }] }, preview: { changes: [old] } };
    const audit = { get: async () => ({ code: 'SUC_FIND_00000', count: 1, result: [history] }), update: async r => {
        assert.equal(r.query.status, history.status); Object.assign(history,r.model.$set);
        return { code: 'SUC_UPD_00000', result: { modifiedCount: 1 } };
    } };
    let updates = 0;
    global.SERVICE = { DefaultCmsMigrationAuditService: audit, DefaultCmsTypeCodeService: {
        get: async () => ({ code: 'SUC_FIND_00000', count: 1, result: [record] }),
        update: async r => {
            assert.deepEqual(r.query, { code: 'a', kind: 'PAGE' }); updates++; Object.assign(record, r.model.$set);
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, modifiedCount: 1 } };
        }
    } };
    const cmd = { ...request, cmsMigration: { auditCode: 'original' } };
    record.kind = 'LATER';
    await assert.rejects(migration.rollbackMigration(cmd), { code: 'ERR_CMS_00120' });
    assert.equal(updates, 0);
    record.kind = 'PAGE';
    await migration.rollbackMigration(cmd);
    assert.equal(record.kind, 'COMPONENT'); assert.equal(updates, 1);
    assert.equal((await migration.rollbackMigration(cmd)).data.idempotent, true);
    history.status = 'APPLIED';
    await migration.rollbackMigration(cmd);
    assert.equal(updates, 1, 'a confirmed prior restoration resumes without a second business write');
    history.status = 'FAILED';
    await assert.rejects(migration.rollbackMigration(cmd), { code: 'ERR_CMS_00120' });
    history.status = 'ROLLED_BACK'; history.tenant = 'other';
    await assert.rejects(migration.rollbackMigration(cmd), { code: 'ERR_CMS_00120' });
    await verifyPortableRoutes();
})().catch(error => { console.error(error); process.exitCode = 1; });

/** Exercises the package after the audit checks finish using their service registry. */
async function verifyPortableRoutes() {
    const old = global.SERVICE;

    const scope = { siteCode: 'site', catalogCode: 'catalog', enterpriseCode: 'company' };
    const route = { code: 'home', path: '/', page: 'homePage', channel: 'web', locale: 'en', accessMode: 'PUBLIC' };
    let existing = [{ ...route, site: 'site', routeType: 'PAGE', active: true, secret: 'private' }];
    const owner = Object.assign(Object.create(migration), { readCollection: async () => existing });
    global.SERVICE = { DefaultCmsDesignerAccessService: { scope: async () => scope, authorize() {},
        assertIdentity: async name => name === 'DefaultCmsPageService' ? [{ active: true }] : existing },
        DefaultCmsDesignerReadService: { heads: rows => rows }, DefaultCmsContractValidationService: { validateRoute() {} } };
    const call = (params, op = 'preview') => owner.routePackage({ tenant: 'private', cmsMigration: params }, op);
    const pack = await call({ routeCodes: ['home'] });
    assert.deepEqual(pack.routes, [route]);
    assert.deepEqual((await call(pack)).collisions, ['home']);
    existing = [];
    const plan = await call(pack);
    assert.equal(plan.changes[0].to.deliveryState, 'DRAFT');
    await call({ ...pack, review: plan.review }, 'apply');
    await assert.rejects(call({ ...pack, review: 'stale' }, 'apply'));
    await assert.rejects(call({ routes: [{ ...route, secret: 'private' }] }));
    global.SERVICE = old;
}
