/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/test/editorialPublicationContract.test
 * @description Checks readiness and dependency validation in the Editorial publication adapter.
 * @layer test
 * @owner editorial
 * @override Extend the editorial test fixtures and expectations when this owner contract changes.
 */

const assert = require('assert');
class NodicsError extends Error {}
global.CLASSES = { NodicsError };
global.CONFIG = { get: () => ({ publication: { maximumDependencies: 10 } }) };
global.SERVICE = {
        ...require('./helpers/editorialOwnerServices.js'),
        DefaultEditorialArticleLocalizationService: { get: async () => ({ code: 'SUC_FIND_00000', result: [] }) },
};
const adapter = require('../src/service/defaultEditorialPublicationAdapterService');
(async () => {
    let article = { code: 'article', revision: 2, status: 'APPROVED', slug: 'article', authorCodes: ['author'], taxonomyTermCodes: ['news'], siteCodes: ['main'] };
    let dependencies = await adapter.resolveDependencies({ rootCode: 'article' }, article, { tenant: 'default' });
    assert.equal(dependencies[0].version, '2');
    const row = { code: 'article-en', articleCode: article.code, revision: article.revision, status: 'READY' };
    let result = { code: 'SUC_FIND_00000', count: 1, result: [row] };
    SERVICE.DefaultEditorialArticleLocalizationService.get = async request => {
        assert.equal(request.tenant, 'private');
        assert.deepEqual(request.searchOptions, { pageNumber: 1, pageSize: 5 });
        return result;
    };
    CONFIG.get = (key, tenant) => ({ publication: { maximumDependencies: tenant === 'private' ? 5 : 10 } });
    assert.equal((await adapter.resolveDependencies({}, article, { tenant: 'private' })).length, 4);
    for (const invalid of [{ code: 'SUC_FIND_00000', failed: true, result: [row] },
        { code: 'SUC_FIND_00000', result: [row], data: [row] }, { code: 'ERR_FIND_00005', result: [] }, { code: 'SUC_FIND_00000', count: 7, result: [row] },
        { code: 'SUC_FIND_00000', result: [row, row] },
        ...[{ revision: 3 }, { status: 'DRAFT' }, { tenant: 'foreign' }].map(delta => ({ code: 'SUC_FIND_00000', result: [{ ...row, ...delta }] }))]) {
        result = invalid;
        await assert.rejects(adapter.resolveDependencies({}, article, { tenant: 'private' }));
    }
    assert.equal((await adapter.validate({ sourceVersion: 2 }, article, {}, dependencies)).valid, true);
    assert.equal((await adapter.validate({ sourceVersion: 1 }, article, {}, dependencies)).valid, false);
})();
