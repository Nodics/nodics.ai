/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const assert = require('node:assert/strict');
const builder = require('../src/service/defaultDiscoveryQueryBuilderService');

/**
 * @module discoveryQuery/test/discoveryQueryContract
 * @description Verifies generic Discovery query building.
 * @layer test
 * @owner discoveryQuery
 * @override Extend the discoveryQuery test fixtures and expectations when this owner contract changes.
 */

global.CONFIG = { get: key => key === 'discovery' ? { query: { defaultPageSize: 10, maximumPageSize: 20 } } : undefined };
let options = builder.options({ query: { pageSize: '99', page: '2', sort: 'name-asc' } }, { sorts: [{ code: 'name-asc', sort: { name: 1 } }] });
assert.equal(options.pageSize, 20);
assert.equal(options.pageNumber, 2);
assert.deepEqual(options.sort, { name: 1 });
assert.deepEqual(builder.query({ query: { q: ' dress ' } }, { tenant: 'default' }), { tenant: 'default', text: 'dress' });

assert.equal(builder.options({ query: {} }).pageSize, 10);
assert.equal(builder.options({ query: { pageSize: 'invalid' } }, { pageSizeLimit: 3 }).pageSize, 3);
assert.equal(builder.options({ query: {} }, { pageSizeLimit: 30, defaultPageSize: 22 }).pageSize, 22);
assert.throws(() => builder.options({ query: {} }, { pageSizeLimit: 0 }), /pagination policy/);
console.log('Discovery query contract validated');

global.CONFIG = { get: (_key, tenant) => ({ query: { defaultPageSize: tenant === 'dedicated' ? 2 : 7, maximumPageSize: 9 } }) };
assert.equal(builder.options({ tenant: 'dedicated', query: {} }).pageSize, 2);
assert.equal(builder.options({ tenant: 'default', query: { limit: 50 } }).pageSize, 9);
