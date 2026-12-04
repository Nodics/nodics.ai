/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const assert = require('node:assert/strict');
const runtime = require('../src/service/defaultDiscoveryRuntimeService');

/**
 * @module discoveryRuntime/test/discoveryRuntimeContract
 * @description Verifies generic Discovery runtime nSearch delegation.
 * @layer test
 * @owner discoveryRuntime
 * @override Extend the discoveryRuntime test fixtures and expectations when this owner contract changes.
 */

let requestSeen;
global.SERVICE = {
    DefaultDiscoveryConfigurationResolverService: { resolveIndexConfiguration: async () => ({ indexName: 'genericindex' }) },
    DefaultDiscoveryDocumentProjectionService: { doSearch: async request => { requestSeen = request; return { result: [{ code: 'doc1' }] }; } }
};

runtime.search({ tenant: 'default', ownerType: 'PRODUCT', query: { tenant: 'default' } }).then(records => {
    assert.equal(records[0].code, 'doc1');
    assert.equal(requestSeen.indexName, 'genericindex');
    assert.deepEqual(runtime.records({ hits: { hits: [{ _source: { code: 'doc-from-hit' } }] } }), [{ code: 'doc-from-hit' }]);
    assert.deepEqual(runtime.records({ body: { hits: { hits: [{ _source: { code: 'doc-from-body-hit' } }] } } }), [{ code: 'doc-from-body-hit' }]);
    assert.deepEqual(runtime.records({ result: { body: { hits: { hits: [{ _source: { code: 'doc-from-wrapped-hit' } }] } } } }), [{ code: 'doc-from-wrapped-hit' }]);
    const searchRequest = { mode: 'LEXICAL', text: 'Nodics', fields: ['title'], filters: { ownerType: 'COPILOT_KNOWLEDGE' }, size: 5 };
    return runtime.search({ tenant: 'default', searchQuery: searchRequest }).then(() => {
        assert.deepEqual(requestSeen.searchRequest, searchRequest);
        assert.equal(Object.prototype.hasOwnProperty.call(requestSeen, 'query'), false);
        console.log('Discovery runtime contract validated');
    });
});
