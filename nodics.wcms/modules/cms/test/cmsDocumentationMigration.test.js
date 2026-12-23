/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/test/cmsDocumentationMigration.test
 * @description Checks scoped documentation migration, interrupted writes and exact reversal.
 * @layer test
 * @owner cms
 * @override Extend the cms test fixtures and expectations when this owner contract changes.
 */

const assert = require('node:assert/strict');
const test = require('node:test');
const migration = require('../src/service/migration/defaultCmsMigrationService');

/** Simulate only the generated service envelopes and conditional updates. */
function records(rows) {
    return {
        get: async function ({ query }) {
            const result = rows.filter(row => Object.entries(query).every(([key, expected]) => {
                const actual = key.split('.').reduce((r, k) => r?.[k], row);
                return expected?.$in ? expected.$in.includes(actual) : actual === expected;
            }));
            return { result: structuredClone(result), count: result.length, code: 'SUC_FIND_00000' };
        },
        save: async function ({ model, options }) {
            assert.ok(options.insertOnly);
            assert.ok(!rows.some(row => row.code === model.code));
            rows.push(structuredClone(model));
            return { code: 'SUC_SAVE_00000', result: model };
        },
        update: async function ({ query, model }) {
            const row = rows.find(value => value.code === query.code);
            for (const [key, expected] of Object.entries(query)) {
                const actual = key.split('.').reduce((r, k) => r?.[k], row);
                assert.deepEqual(actual, expected?.$exists === false ? undefined : expected);
            }
            Object.assign(row, model.$set);
            return { code: 'SUC_UPD_00000', result: { modifiedCount: 1 } };
        }
    };
}

test('source and actor drift, interrupted resume, evidence and rollback remain owner-scoped', async () => {
    const journal = [], pages = ['one', 'two'].map(code => ({ code, product: 'docs', sourceChecksum: 'a'.repeat(64),
        documentId: code, sourcePath: code + '.md', targetPage: code, targetRoute: code, ownerFunctionalModule: 'docs',
        managedInAxis: false, lifecycleState: 'STAGED', active: true, workflowRequired: true,
        workflowTriggers: ['CONTENT_CHANGE', 'SOURCE_EVIDENCE_CHANGE', 'ACCESS_POLICY_CHANGE'] }));
    const input = { kind: 'documentation', siteCode: 'site', catalogCode: 'catalog' };
    const request = { tenant: 'customer', authorization: 'Bearer test', authData: { tenant: 'customer', loginId: 'operator',
        enterpriseCode: 'org', userGroups: ['employeeUserGroup'], tokenType: 'access', principalType: 'human' }, cmsMigration: input };
    global.CLASSES = { NodicsError: Error };
    global.CONFIG = { get: key => ({ runtimeIdentity: { projectCode: 'project', environmentCode: 'env', serverCode: 'server' },
        defaultPageSize: 50, runtimeRole: { publication: 'STAGED' }, cms: { migration: { version: 1 } } })[key] };
    const grants = new Set(['cms.migration.preview', 'cms.migration.apply', 'cms.migration.rollback', 'cms.backoffice.view']);
    global.SERVICE = {
        DefaultCmsDesignerAccessService: require('../src/service/designer/defaultCmsDesignerAccessService'),
        DefaultSecuredRequestPipelineService: { getAuthorizationView: () => ({ permissions: grants, platform: false }), getEffectiveUserGroupCodes: groups => groups,
            isPermissionGranted: permission => grants.has(permission) },
        DefaultCmsSiteService: { get: async read => {
            read.schemaModel = { tenant: read.tenant };
            return { code: 'SUC_FIND_00000', count: 1, query: read.query,
                result: [{ code: 'site', catalog: 'catalog', enterpriseCode: 'org', active: true }] };
        } },
        DefaultCmsDocumentationProductService: records([{ code: 'docs', site: 'site', contentCatalog: 'catalog', active: true }]),
    DefaultCmsDocumentationPageService: records(pages), DefaultCmsMigrationAuditService: records(journal) };
    const { checksum, auditCode } = (await migration.previewMigration(request)).data;
    Object.assign(input, { checksum, auditCode });
    await assert.rejects(migration.applyMigration(request));
    input.confirmed = true;
    grants.delete('cms.migration.apply');
    await assert.rejects(migration.applyMigration(request), /ERR_AUTH/);
    grants.add('cms.migration.apply');
    request.authData.enterpriseCode = 'other';
    await assert.rejects(migration.applyMigration(request), /ERR_AUTH/);
    request.authData.enterpriseCode = 'org';
    request.authData.loginId = 'other';
    await assert.rejects(migration.applyMigration(request));
    request.authData.loginId = 'operator';
    input.tenant = 'foreign';
    await assert.rejects(migration.applyMigration(request));
    delete input.tenant;
    pages[0].title = 'unreviewed';
    await assert.rejects(migration.applyMigration(request));
    delete pages[0].title;
    pages[0].targetRoute = 'other';
    await assert.rejects(migration.applyMigration(request));
    pages[0].targetRoute = 'one';
    assert.equal(journal.length, 0);
    const service = SERVICE.DefaultCmsDocumentationPageService, update = service.update;
    service.update = async args => {
        if (args.query.code === 'two') throw Error('interrupted');
        return update(args);
    };
    await assert.rejects(migration.applyMigration(request), /interrupted/);
    assert.deepEqual((await migration.previewMigration(request)).data.items.map(row => row.status), ['APPLIED', 'PENDING']);
    service.update = update;
    assert.equal((await migration.applyMigration(request)).data.status, 'APPLIED');
    assert.equal(journal.length, 1);
    await assert.rejects(migration.rollbackMigration({ ...request, cmsMigration: { auditCode } }));
    const oldProduct = pages[0].product;
    pages[0].product = 'foreign';
    await assert.rejects(migration.rollbackMigration(request));
    pages[0].product = oldProduct;
    pages[0].sourceChecksum = 'b'.repeat(64);
    await assert.rejects(migration.rollbackMigration(request));
    pages[0].sourceChecksum = 'a'.repeat(64);
    assert.equal((await migration.rollbackMigration(request)).data.status, 'ROLLED_BACK');
    assert.ok(pages.every(row => row.managedInAxis === false));
    await assert.rejects(migration.applyMigration(request));
});
