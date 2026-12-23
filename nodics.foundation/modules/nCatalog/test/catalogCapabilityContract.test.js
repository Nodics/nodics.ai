/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nCatalog/test/catalogCapabilityContract
 * @description Verifies nCatalog schema metadata, import catalog data, sample hierarchy, and sub-catalog resolver behavior.
 * @layer test
 * @owner catalog
 * @override Project modules may add catalog types, data, and hierarchy behavior in later layers, but the framework catalog capability must keep generated schema, bootstrap data, and resolver contracts stable.
 */

const assert = require('assert');

global.ENUMS = {
    CatalogType: {
        CONTENT: { key: 'CONTENT' },
        PRODUCT: { key: 'PRODUCT' },
        GENERIC: { key: 'GENERIC' }
    }
};

global.CLASSES = {
    NodicsError: class NodicsError extends Error {
        constructor(error, message, code) {
            super(message || (error && error.message) || error);
            this.code = code;
            this.cause = error;
        }
    }
};

const calls = [];
global.UTILS = require('../../nDatabase/database/src/utils/utils');
global.CONFIG = { get: key => key === 'defaultPageSize' ? 2 : undefined };
const children = [];
global.SERVICE = { DefaultCatalogService: { get: async request => {
    calls.push(request);
    const selected = children.filter(row => Object.entries(request.query).every(([key, value]) => row[key] === value));
    const {pageNumber,pageSize} = request.searchOptions;
    return {code:'SUC_FIND_00000',count:selected.length,result:selected.slice((pageNumber-1)*pageSize,pageNumber*pageSize)};
} } };

const schemaDefinitions = require('../src/schemas/schemas');
const initHeader = require('../data/init-v001/headers/catalog/defaultCatalogHeader');
const initData = require('../data/init-v001/records/catalog/defaultCatalogData');
const sampleHeader = require('../data/sample-v001/headers/samples/defaultSamplesCatalogHeader');
const sampleData = require('../data/sample-v001/records/samples/defaultSamplesCatalogData');
const resolver = require('../src/service/interceptors/defaultSubCatalogsResolveInterceptorService');

(async function run() {
    const catalogSchema = schemaDefinitions.catalog.catalog;
    assert.strictEqual(catalogSchema.super, 'base');
    assert.strictEqual(catalogSchema.model, true);
    assert.strictEqual(catalogSchema.service.enabled, true);
    assert.strictEqual(catalogSchema.router.enabled, true);
    assert.strictEqual(catalogSchema.refSchema.subCatalogs.schemaName, 'catalog');
    assert.strictEqual(catalogSchema.refSchema.subCatalogs.type, 'many');
    assert.strictEqual(catalogSchema.definition.name.type, 'string');
    assert.notStrictEqual(catalogSchema.definition.name.required, true);
    assert(Object.values(initData).every(record => typeof record.name === 'string'));
    const sampleRecords = Object.values(sampleData);
    assert(sampleRecords.some(record => record.name === undefined && Array.isArray(record.subCatalogs)));
    assert(sampleRecords.filter(record => record.name !== undefined).every(record => typeof record.name === 'string'));
    assert.strictEqual(catalogSchema.definition.catalogType.required, true);
    assert.strictEqual(catalogSchema.definition.catalogType.default, 'GENERIC');
    assert.deepStrictEqual(catalogSchema.definition.catalogType.enum, ['CONTENT', 'PRODUCT', 'GENERIC']);
    assert.deepStrictEqual(catalogSchema.definition.accessGroups.default, ['contentUserGroup', 'employeeUserGroup']);

    assert.strictEqual(initHeader.catalog.defaultCatalogData.options.schemaName, 'catalog');
    assert.strictEqual(initHeader.catalog.defaultCatalogData.options.operation, 'saveAll');
    assert.strictEqual(initHeader.catalog.defaultCatalogData.options.dataFilePrefix, 'defaultCatalogData');
    assert.deepStrictEqual(Object.values(initData).map(record => record.code).sort(), [
        'defaultContentCatalog',
        'defaultProductCatalog'
    ]);
    assert.strictEqual(initData.record0.catalogType, 'PRODUCT');
    assert.strictEqual(initData.record1.catalogType, 'CONTENT');

    assert.strictEqual(sampleHeader.catalog.defaultSamplesCatalog.options.schemaName, 'catalog');
    assert.strictEqual(sampleHeader.catalog.defaultSamplesCatalog.options.dataFilePrefix, 'defaultSamplesCatalogData');
    assert.deepStrictEqual(sampleData.record0.subCatalogs, ['inProductCatalog', 'uaeProductCatalog', 'deProductCatalog']);
    assert.deepStrictEqual(sampleData.record1.subCatalogs, ['inContentCatalog', 'uaeContentCatalog', 'deContentCatalog']);
    assert.strictEqual(sampleData.record2.catalogType, 'PRODUCT');
    assert.strictEqual(sampleData.record5.catalogType, 'CONTENT');

    const request = {
        tenant: 'default',
        authData: { code: 'catalogAdmin' },
        options: { recursive: true, projection: ['code'] }
    };
    children.push(...Object.values(sampleData).filter(row => row.active === true));
    const models = [structuredClone(sampleData.record0), {code:'noChildren'}];
    await resolver.loadSubCatalogs(request, { success: { result: models } });
    assert.deepStrictEqual(models[0].subCatalogs, sampleData.record0.subCatalogs.map(code => ({code})));
    assert.equal(models[1].subCatalogs,undefined);
    assert.deepEqual(calls.map(call => call.query),sampleData.record0.subCatalogs.map(code => ({code,active:true})));
    assert(calls.every(call => call.authData === request.authData && call.tenant === request.tenant &&
        call.options.recursive === false && call.options.skipItemCache === true));
    assert.equal(request.options.recursive,true);

    const extended = {...request,schemaModel:{rawSchema:{definition:{superCatalog:{type:'string'}}}}};
    children.push(...['first','second','third'].map(code=>({code,active:true,superCatalog:'custom'})));
    const custom = [{code:'custom'}];
    await resolver.loadSubCatalogs(extended,{success:{result:custom}});
    assert.deepEqual(custom[0].subCatalogs,[{code:'first'},{code:'second'},{code:'third'}]);
    const unchanged = [{code:'p1',subCatalogs:['first']},{code:'p2',subCatalogs:['second']}];
    const get = SERVICE.DefaultCatalogService.get;
    SERVICE.DefaultCatalogService.get = async input => input.query.code === 'second'
        ? {success:false,result:[children[0]]} : get(input);
    await assert.rejects(resolver.loadSubCatalogs(request,{success:{result:unchanged}}));
    assert.deepEqual(unchanged.map(parent=>parent.subCatalogs),[['first'],['second']]);
    await assert.rejects(resolver.loadSubCatalogs(request,{success:{success:false,result:unchanged}}));
    await resolver.fatchSubCatalog(request, []);

    const fs = require('node:fs');
    const path = require('node:path');
    const packageRoot = path.resolve(__dirname, '..');
    const manifestPath = require.resolve('../data/manifest.json');
    const original = require('./fixtures/preproductionCatalogSample/manifest.json');
    const current = require(manifestPath);
    const releaseOwner = require('../../nData/nImport/import/src/service/release/defaultDataReleaseService');
    const moduleOwner = { name: 'catalog', path: packageRoot, index: '1' };
    require('../../nData/nImport/import/test/helpers/releaseExecution')({ modules: { catalog: moduleOwner }, runtimeRole: 'PLATFORM' });

    // Reconstruct the two pre-release headers in a disposable fixture. nImport must verify
    // their original bytes independently of the active Release 0 manifest.
    const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'catalog-replay-'));
    try {
        const historicalPath = path.join(root, 'data/manifest.json');
        fs.mkdirSync(path.dirname(historicalPath));
        fs.copyFileSync(require.resolve('./fixtures/preproductionCatalogSample/manifest.json'), historicalPath);
        for (const [code, expected] of [
            ['init-v001', 'f10ed7a81c3d0ae017448b2e7cadee2d035f78bb436735954d2e82bcf140cadb'],
            ['sample-v001', '7a70374bd0bb57f6d4eb186d2fc2693bf97efccf313f033e233f25454b18dadd']
        ]) {
            const prior = original.sections[code];
            const section = current.sections[code];
            const header = Object.keys(prior.files).find(file => file.includes('/headers/'));
            assert.strictEqual(section.version, '0.0.0');
            assert.deepStrictEqual(section, {
                ...prior, version: '0.0.0', files: { ...prior.files, [header]: section.files[header] }
            });
            for (const file of Object.keys(prior.files)) {
                const bytes = fs.readFileSync(path.join(packageRoot, 'data', file));
                const target = path.join(root, 'data', file);
                fs.mkdirSync(path.dirname(target), { recursive: true });
                if (file === header) assert.strictEqual(bytes.at(-1), 10, 'Expected a final LF in ' + file);
                fs.writeFileSync(target, file === header ? bytes.subarray(0, -1) : bytes);
            }
            const history = releaseOwner.inspectSourceManifest({ ...moduleOwner, path: root }, historicalPath, prior, code);
            assert.strictEqual(history.version, code === 'init-v001' ? '0.0.2' : '0.0.1');
            assert.strictEqual(history.checksum, expected);
            const live = releaseOwner.inspectSourceManifest(moduleOwner, manifestPath, section, code);
            assert.notStrictEqual(live.checksum, history.checksum);
            assert.strictEqual(live.releaseCode, history.releaseCode);
            const active = releaseOwner.discoverReleases(section.dataType);
            const selected = active.filter(release => release.releaseCode === live.releaseCode);
            assert.strictEqual(selected.length, 1);
            assert.strictEqual(selected[0].version, '0.0.0');
            assert.strictEqual(selected[0].checksum, live.checksum);
            if (section.dataType === 'sample') assert.strictEqual(active.length, 1);
        }
    } finally {
        fs.rmSync(root, { recursive: true, force: true });
    }

    console.log('Catalog capability contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
