/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/** @module database/test/schemaWorkbenchLimitContract @description Exercises invalid and overridden limits at the generated schema entry points. @layer test @owner database
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const owner = require('../config/properties').schemaApi;
const safeQuery = require('../src/service/schema/defaultSchemaSafeQueryService');
const utility = require('../src/service/schema/defaultSchemaUtilityService');
const settings = require('../src/service/schema/defaultSchemaWorkbenchSettingsService');

test('Workbench consumes the layered controls before reading records or accepting bulk operations', t => {
    const prior = { CONFIG: global.CONFIG, CLASSES: global.CLASSES, SERVICE: global.SERVICE };
    t.after(() => Object.assign(global, prior));
    const policy = {};
    global.CONFIG = { get: key => key === 'schemaApi' ? policy : undefined };
    global.SERVICE = { DefaultSchemaWorkbenchSettingsService: settings };
    global.CLASSES = { NodicsError: class extends Error {
        constructor(code, message) { super(message); this.code = code; }
    } };
    const capability = { queryCapabilities: { defaultPageSize: 10, maximumPageSize: 10, allowedPageSizes: [10],
        defaultSort: { field: 'code', direction: 'ASC' }, sortableFields: ['code'], searchableFields: ['code'],
        groupOperators: ['AND'], filterFields: [] } };
    assert.equal(utility.buildBulkCapabilities({}).maximumItems, owner.maximumBulkItems);
    assert.deepEqual(settings.pageSizes(policy), owner.allowedPageSizes);
    policy.maximumSearchLength = 2;
    assert.throws(() => safeQuery.buildSearchInput({ search: 'long' }, capability), /too long/);
    for (const invalid of [0, -1, 'bad', null, Infinity]) {
        policy.maximumSearchLength = invalid;
        assert.throws(() => safeQuery.buildSearchInput({ search: 'a' }, capability), /maximumSearchLength/);
        policy.maximumBulkItems = invalid;
        assert.throws(() => utility.buildBulkCapabilities({}), /maximumBulkItems/);
    }
    policy.maximumFilterDepth = 'unbounded';
    assert.throws(() => safeQuery.buildFilterQuery({}, capability.queryCapabilities), /maximumFilterDepth/);
    policy.maximumFilterDepth = 1;
    policy.maximumFilterConditions = -1;
    assert.throws(() => safeQuery.buildFilterQuery({}, capability.queryCapabilities), /maximumFilterConditions/);
    policy.maximumBulkItems = 2;
    assert.equal(utility.buildBulkCapabilities({}).maximumItems, 2);
    assert.throws(() => settings.pageSizes({ allowedPageSizes: [null] }), /page sizes/);
    assert.deepEqual(settings.pageSizes({ allowedPageSizes: [] }), []);
});

test('tenant query ceilings and form captions follow the admitted tenant; standalone calls retain runtime defaults', t => {
    const prior = { CONFIG: global.CONFIG, CLASSES: global.CLASSES, SERVICE: global.SERVICE };
    t.after(() => Object.assign(global, prior));
    global.SERVICE = { DefaultSchemaWorkbenchSettingsService: settings };
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    const reads = [], tenant = 'tenantOne', scoped = { ...owner, maximumSearchLength: 2, maximumBulkItems: 2, maximumPageSize: 10,
        allowedPageSizes: [10], defaultPageSize: 10, maximumFilterDepth: 0, form: { detailsLabel: 'Tenant details' } };
    global.CONFIG = { get(key, selected) { reads.push([key,selected]); return selected === tenant ? scoped : owner; } };
    const schema = { definition: { code: {type:'string'} } };
    assert.equal(utility.buildBulkCapabilities({}, tenant).maximumItems, 2);
    const query = utility.buildQueryCapabilities(schema, {}, 'code', tenant);
    assert.deepEqual(query.allowedPageSizes, [10]); assert.equal(query.maximumPageSize, 10);
    assert.throws(() => safeQuery.buildSearchInput({ search:'three' }, {queryCapabilities:query}, tenant), /too long/);
    assert.throws(() => safeQuery.buildFilterQuery({}, query, tenant), /maximumFilterDepth/);
    const formOwner = { ...utility, buildFields:()=>[{name:'code'}], buildAggregateOperations:()=>[] };
    assert.deepEqual(formOwner.buildForm('domain',schema,{},tenant).copy, scoped.form);
    assert.ok(reads.every(([key,selected]) => key === 'schemaApi' && selected === tenant));
    assert.deepEqual(utility.buildQueryCapabilities(schema, {}, 'code').allowedPageSizes, owner.allowedPageSizes);
    assert.equal(formOwner.buildForm('domain',schema,{}).copy.detailsLabel, owner.form.detailsLabel);
});
