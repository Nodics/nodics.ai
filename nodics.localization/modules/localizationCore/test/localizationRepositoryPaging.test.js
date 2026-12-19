/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module localizationCore/test/localizationRepositoryPaging.test
 * @description Verifies scoped multi-page reads and malformed page refusal in the Localization repository.
 * @layer test
 * @owner localizationCore
 * @override Extend the localizationCore test fixtures and expectations when this owner contract changes.
 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const assert = require('node:assert/strict');
const recoverSource = require('../../../../nodics.foundation/modules/nTooling/test/helpers/readFrozenFixtureSource');
const priorMemberReceipts = require('./fixtures/localizationCoreSeed001/source-replay.json');
const { test } = require('node:test');
const repository = require('../src/service/defaultLocalizationRepositoryService');

test('reads more than the database default page, scopes reads and rejects overflow', async (t) => {
    const previous = global.CONFIG;
    t.after(() => {
        if (previous === undefined) delete global.CONFIG;
        else global.CONFIG = previous;
    });
    let maximumKeysPerRelease = 1200;
    global.CONFIG = { get: () => ({ authority: { maximumKeysPerRelease } }) };
    const rows = Array.from({ length: 1005 }, (_, index) => ({
        code: String(index).padStart(5, '0'), tenant: 'sample-tenant'
    }));
    const pages = [];
    const service = {
        async get({ tenant, query, searchOptions }) {
            assert.equal(tenant, 'sample-tenant');
            assert.equal(query.tenant, tenant);
            assert.deepEqual(searchOptions.sort, { code: 1 });
            assert.equal(searchOptions.pageNumber, 1);
            pages.push(query.code?.$gt);
            return { result: rows.filter(row => !query.code || row.code > query.code.$gt)
                .slice(0, searchOptions.pageSize || 10) };
        }
    };
    assert.deepEqual(await repository.list(service, { tenant: 'sample-tenant' }, {}), rows);
    assert.deepEqual(pages, [undefined, '00999']);
    maximumKeysPerRelease = 12;
    await assert.rejects(
        repository.list(service, { tenant: 'sample-tenant' }, {}),
        { code: 'ERR_LOC_00005' }
    );
    for (const invalid of [0, undefined, '', Infinity, -1, 1.5]) {
        maximumKeysPerRelease = invalid;
        await assert.rejects(repository.list({ get: () => assert.fail('invalid limit must stop before reading') },
            { tenant: 'sample-tenant' }, {}), { code: 'ERR_LOC_00005' });
    }

});

test('Core source adoption repairs the original scoped pointer and preserves operator changes across retry', async (t) => {
    const path = require('node:path');
    const crypto = require('node:crypto');
    const owner = path.resolve(__dirname, '..');
    const manifests = [
        require('./fixtures/localizationCoreSeed001/manifest.json').sections['core-v001'],
        require('./evidence/release-replay/data/manifest.json').retainedRoots['core-v001'].sections['core-v001']
    ];
    const [prior, next] = manifests;
    assert.equal(prior.version, '0.0.1');
    assert.equal(next.version, '0.0.2');
    function payloadPath(release, name) {
        return release === prior && !Object.hasOwn(next.files, name)
            ? path.join(__dirname, 'fixtures/localizationCoreSeed001', name)
            : path.join(owner, 'test/evidence/release-replay/data', name);
    }
    for (const release of manifests) for (const [name, digest] of Object.entries(release.files)) {
        const file = payloadPath(release, name);
        const stored = require('node:fs').readFileSync(file);
        const retained = require('./evidence/release-replay/data/manifest.json').retainedRoots['core-v001'];
        const bytes = file === path.join(owner, 'test/evidence/release-replay/data', name)
            ? require('../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService')
                .retainedMemberBytes(stored, name, retained)
            : stored;
        const priorBytes = release === prior ? recoverSource(bytes, digest, priorMemberReceipts[name]) : bytes;
        assert.ok(priorBytes, name);
        assert.equal(crypto.createHash('sha256').update(priorBytes).digest('hex'), digest);
    }
    function content(release) {
        const header = Object.keys(release.files).find(name => name.includes('/headers/'));
        return Object.values(require(payloadPath(release, header)).localizationCore).map(({options}) => {
            const rows = Object.keys(release.files).find(name => name.endsWith('/' + options.dataFilePrefix + '.js'));
            return { ...options, rows: Object.values(require(payloadPath(release, rows))) };
        });
    }
    const previous = Object.fromEntries(['CONFIG', 'SERVICE', 'NODICS'].map(name => [name, global[name]]));
    t.after(() => { for (const [name, value] of Object.entries(previous)) {
        if (value === undefined) delete global[name]; else global[name] = value;
    } });
    const core = require('../config/properties').localization;
    const api = require('../../localizationApi/config/properties').localization.api;
    const releaseOwner = require('../src/service/defaultLocalizationReleaseManagementService');
    const bundleOwner = require('../../localizationApi/src/service/defaultLocalizationBundleService');
    global.CONFIG = { get: () => ({ ...core, api }) };
    const original = content(prior), revised = content(next);
    const partitions = { installed: {}, fresh: {} };
    const verifiedTenants = new Set();
    let ambiguous = false;
    global.NODICS = { getActiveTenants: () => Object.keys(partitions) };
    global.SERVICE = {
        DefaultLocalizationReleaseManagementService: releaseOwner,
        DefaultLocalizationMessageValidationService: require('../src/service/defaultLocalizationMessageValidationService'),
        DefaultLocalizationRepositoryService: repository,
        DefaultDatabaseConfigurationService: { getDatabaseConfiguration(module, tenant) {
            assert.equal(module, 'localizationCore');
            if (ambiguous) throw Object.assign(new Error('unverified partition'), { code: 'ERR_DATABASE_TENANT_NAMESPACE' });
            verifiedTenants.add(tenant); return { master: { databaseName: tenant } };
        } }
    };
    const match = (row, query) => Object.entries(query).every(([field, expected]) =>
        expected?.$exists === false ? row[field] === undefined : row[field] === expected);
    for (const {schemaName, rows} of original) {
        partitions.installed[schemaName] = structuredClone(rows); partitions.fresh[schemaName] = [];
        const ownerName = schemaName[0].toUpperCase() + schemaName.slice(1);
        SERVICE['Default' + ownerName + 'Service'] = {
            ...require('../src/service/default' + ownerName + 'Service'),
            get: async ({tenant, query}) => ({ result: partitions[tenant][schemaName].filter(row => match(row, query)) }),
            save: async ({tenant, options, model}) => {
                assert.equal(options.insertOnly, true);
                if (partitions[tenant][schemaName].some(row => row.code === model.code)) throw Error('duplicate');
                partitions[tenant][schemaName].push(structuredClone(model)); return {result: { acknowledged: true }};
            },
            update: async ({tenant, query, model, options}) => {
                assert.equal(options.upsert, false);
                const row = partitions[tenant][schemaName].find(item => match(item, query));
                if (row) Object.assign(row, model.$set);
                return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: Number(!!row), modifiedCount: Number(!!row) } };
            }
        };
    }
    const install = async tenant => {
        for (const {schemaName, operation, rows} of revised) {
            const name = 'Default' + schemaName[0].toUpperCase() + schemaName.slice(1) + 'Service';
            const method = SERVICE[name];
            assert.equal(operation,'ensureBootstrapAll');
            await method[operation]({tenant, models: structuredClone(rows)});
        }
    };
    ambiguous = true;
    await assert.rejects(install('installed'), {code: 'ERR_DATABASE_TENANT_NAMESPACE'});
    assert.equal(partitions.installed.localizationKey[0].tenant, undefined);
    ambiguous = false;
    partitions.installed.localizationValue[0].message = 'Human translation';
    const en = partitions.installed.localizationOnlinePointer.find(row => row.locale === 'en');
    en.revision = 8; en.releaseVersion = 'operator-version'; en.active = false;
    await install('installed');
    assert.equal(partitions.installed.localizationValue[0].message, 'Human translation');
    assert.equal(en.releaseVersion, 'operator-version'); assert.equal(en.active, false); assert.equal(en.revision, 8);
    assert.deepEqual([...verifiedTenants].sort(), ['fresh', 'installed']);
    await install('fresh');
    const snapshots = structuredClone(partitions);
    await install('installed'); await install('fresh');
    assert.deepEqual(partitions, snapshots);
    for (const [tenant, locales] of [['fresh', ['en','ar']], ['installed', ['ar']]]) for (const locale of locales) {
        const scope = { tenant, scopeCode: 'axisCmsSite', channel: 'web', locale, namespaces: ['common'] };
        const pointer = await repository.getOnline(scope.scopeCode, scope);
        const record = await repository.getRelease(pointer.version, scope);
        assert.equal(record.tenant, tenant);
        assert.equal(record.version, releaseOwner.checksum(record.entries).slice(0,16));
        const response = await bundleOwner.get(scope);
        assert.equal(response.bundle.releaseVersion, pointer.version);
        assert.equal(response.bundle.entries['common.action.save'], locale === 'en' ? 'Save' : 'حفظ');
        await assert.rejects(repository.activateRelease(record, {rootCode: 'other'}, scope), {code: 'ERR_LOC_00002'});
        await assert.rejects(repository.rollbackRelease(scope.scopeCode, record.version, {}, {...scope, channel:'other'}), {code: 'ERR_LOC_00002'});
    }
    await assert.rejects(bundleOwner.get({tenant: 'installed', scopeCode:'axisCmsSite', channel:'web', locale:'en', namespaces:['common']}), {code:'ERR_LAPI_00001'});
    const generalScope = { tenant:'fresh', models:[{code:'unknown-reference', scopeCode:'axisCmsSite', channel:'web', locale:'en', releaseVersion:'absent'}] };
    await assert.rejects(SERVICE.DefaultLocalizationOnlinePointerService.ensureBootstrapAll(generalScope), {code:'ERR_LOC_00002'});
    assert.equal(partitions.fresh.localizationOnlinePointer.some(row => row.code === 'unknown-reference'), false);
    const input = revised.find(r => r.schemaName === 'localizationRelease').rows;
    const invalidRelease = { ...input[0], code:'unapproved', version:'unapproved', checksum:'invalid' };
    await assert.rejects(SERVICE.DefaultLocalizationReleaseService.ensureBootstrapAll({tenant:'fresh',models:[invalidRelease]}), {code:'ERR_LOC_00004'});
    assert.equal(partitions.fresh.localizationRelease.some(row => row.code === 'unapproved'), false);
    const release = partitions.fresh.localizationRelease[0]; release.entries = { corrupted: true };
    await assert.rejects(SERVICE.DefaultLocalizationReleaseService.ensureBootstrapAll({tenant:'fresh', models:input}), {code:'ERR_LOC_00004'});
});

test('key import preserves the first owner, the stored identity and subsequent message edits', async t => {
    const previous = global.SERVICE;
    t.after(() => { if (previous === undefined) delete global.SERVICE; else global.SERVICE = previous; });
    const request = { tenant: 'retail', authData: { code: 'editor' } };
    const entry = { namespace: 'shop', key: 'status', ownerModule: 'order', defaultMessage: 'Pending',
        parameters: [], overrideScopes: ['STANDARD'], protected: false, exposure: 'PUBLIC' };
    let rows = [], inserts = 0, updates = 0, acknowledge = true;
    const conflict = new Error('Concurrent key insertion');
    const service = {
        async get(input) {
            assert.equal(input.tenant, request.tenant);
            assert.equal(input.authData, request.authData);
            assert.deepEqual(input.query, { tenant: request.tenant, namespace: entry.namespace, key: entry.key });
            assert.equal(input.options.skipItemCache, true);
            assert.equal(input.searchOptions.pageSize, 2);
            return { result: structuredClone(rows) };
        },
        async save(input) {
            assert.equal(input.options.insertOnly, true);
            assert.equal(input.authData, request.authData);
            if (rows.length) throw conflict;
            inserts++;
            rows.push(structuredClone(input.model));
        },
        async update(input) {
            assert.equal(input.options.upsert, false);
            assert.equal(input.authData, request.authData);
            const current = rows[0];
            for (const field of ['tenant', 'code', 'namespace', 'key', 'ownerModule', 'exposure', 'parameters',
                'protected', 'overrideScopes', 'defaultMessage']) {
                assert.deepEqual(input.query[field], current[field]);
            }
            assert.deepEqual(Object.keys(input.model.$set), ['defaultMessage']);
            if (acknowledge) Object.assign(current, input.model.$set);
            updates++;
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: Number(acknowledge), modifiedCount: Number(acknowledge) } };
        }
    };
    global.SERVICE = { DefaultLocalizationKeyService: service };
    const firstUses = await Promise.allSettled([
        repository.upsertKeys([entry], request), repository.upsertKeys([{ ...entry, ownerModule: 'another' }], request)
    ]);
    assert.deepEqual(firstUses.map(result => result.status), ['fulfilled', 'rejected']);
    assert.equal(firstUses[1].reason, conflict);
    assert.equal(rows[0].ownerModule, entry.ownerModule);
    assert.equal(inserts, 1);
    await assert.rejects(repository.upsertKeys([{ ...entry, ownerModule: 'another' }], request), { code: 'ERR_LOC_00004' });
    rows[0].code = 'retained-code';
    assert.equal((await repository.upsertKeys([entry], request))[0].code, 'retained-code');
    assert.equal(updates, 0);
    const changed = { ...entry, defaultMessage: 'Processed' };
    acknowledge = false;
    await assert.rejects(repository.upsertKeys([changed], request), { code: 'ERR_LOC_00004' });
    assert.equal(rows[0].defaultMessage, entry.defaultMessage);
    acknowledge = true;
    await repository.upsertKeys([changed], request);
    assert.equal(rows[0].defaultMessage, changed.defaultMessage);
    rows.push({ ...rows[0] });
    await assert.rejects(repository.upsertKeys([changed], request), { code: 'ERR_LOC_00004' });
    rows = [{ ...rows[0], tenant: 'unrelated' }];
    await assert.rejects(repository.upsertKeys([changed], request), { code: 'ERR_LOC_00004' });
});


test('draft edits retain an imported code and cannot recreate a concurrently removed translation', async t => {
    const lifecycle = require('../src/service/defaultLocalizationValueLifecycleService');
    const previous = global.SERVICE;
    t.after(() => { if (previous === undefined) delete global.SERVICE; else global.SERVICE = previous; });
    const scope = { tenant: 'retail', namespace: 'shop', key: 'empty', locale: 'fr', scopeType: 'TENANT', scopeCode: 'retail' };
    let stored = { ...scope, code: 'catalogEmptyFr', revision: 3, message: 'Vide', auditTrail: [] };
    let removeAfterRead = false;
    let inserts = 0;
    const values = {
        async get(input) {
            assert.deepEqual(input.query, scope);
            const result = stored && structuredClone(stored);
            if (removeAfterRead) stored = undefined;
            return { result: result ? [result] : [] };
        },
        async save({ model, options }) {
            assert.equal(options.insertOnly, true);
            inserts++;
            stored = model;
            return { result: model };
        },
        async update({ query, model, options }) {
            assert.equal(options.upsert, false);
            assert.deepEqual(query, { ...scope, code: 'catalogEmptyFr', revision: removeAfterRead ? 4 : 3 });
            if (stored) {
                Object.assign(stored, model.$set);
                stored.auditTrail.push(model.$push.auditTrail);
            }
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: Number(Boolean(stored)), modifiedCount: Number(Boolean(stored)) } };
        }
    };
    global.SERVICE = { DefaultLocalizationReleaseManagementService: { repository: () => ({ ...repository, getKey: async () => ({}) }), actor: () => 'editor' },
        DefaultLocalizationValueService: values, DefaultLocalizationMessageValidationService: { validate() {} },
        DefaultLocalizationOverridePolicyService: { validate: () => ({ scopeType: scope.scopeType, scopeCode: scope.scopeCode }) } };
    await lifecycle.saveDraft({ ...scope, expectedRevision: 3, message: 'Nouvelle traduction' });
    assert.equal(stored.code, 'catalogEmptyFr');
    assert.equal(stored.revision, 4);
    assert.equal(stored.auditTrail.length, 1);
    removeAfterRead = true;
    await assert.rejects(lifecycle.saveDraft({ ...scope, expectedRevision: 4, message: 'Après suppression' }), { code: 'ERR_LOC_00004' });
    assert.equal(inserts, 0);
    removeAfterRead = false;
    await lifecycle.saveDraft({ ...scope, expectedRevision: 0, message: 'Nouveau' });
    assert.equal(inserts, 1);
    assert.equal(stored.code, 'TENANT.retail.fr.shop.empty');
    assert.equal(stored.revision, 1);
});

test('the real Core import plan dispatches and receipts the immutable bundles before either Online pointer', async t => {
    const path = require('node:path');
    const saved = Object.fromEntries(['CONFIG','NODICS','SERVICE','CLASSES'].map(key => [key, global[key]]));
    t.after(() => { for (const [key, value] of Object.entries(saved)) {
        if (value === undefined) delete global[key]; else global[key] = value;
    } });
    const importOwner = '../../../../nodics.foundation/modules/nData/nImport/import';
    const createImport = require(importOwner + '/test/helpers/releaseExecution');
    const utility = require(importOwner + '/src/service/import/defaultImportUtilityService');
    const root = path.resolve(__dirname, '..');
    const manifest = require('../data/manifest.json');
    const raw = { name: 'localizationCore', path: root, index: '10', rawSchema: {} };
    for (const name of ['localizationKey','localizationValue','localizationRelease','localizationOnlinePointer']) raw.rawSchema[name] = { model: true };
    const dispatched = [];
    const currentBundles = new Map();
    const state = createImport({ modules: { localizationCore: raw }, runtimeRole: 'PLATFORM', onImport: async request => {
        const [packet] = request.dataReleasePlan;
        const rows = Object.values(await utility.getSystemDataFiles(request.modules, 'core', request.dataReleasePlan)).flat();
        const headers = Object.values(await utility.getSystemDataHeaders(request.modules, 'core', request.dataReleasePlan)).flat();
        assert.equal(headers.length, 1);
        const definitions = Object.values(require(headers[0]).localizationCore);
        for (const file of rows) {
            const prefix = path.basename(file,'.js');
            const header = definitions.find(item => item.options.dataFilePrefix === prefix);
            assert.equal(header.options.operation, 'ensureBootstrapAll');
            assert.deepEqual(require(file), require(path.join(__dirname, 'evidence/release-replay/data', path.relative(path.join(root, 'data'), file))), 'successor payload preserves the reviewed records');
            for (const record of Object.values(require(file))) {
                if (header.options.schemaName === 'localizationRelease') currentBundles.set(record.version, record);
                if (header.options.schemaName === 'localizationOnlinePointer') {
                    const release = currentBundles.get(record.releaseVersion);
                    assert.ok(release, 'the exact immutable release must already have completed');
                    assert.deepEqual([record.scopeCode, record.channel, record.locale], [release.scopeCode, release.channel, release.locale]);
                }
            }
        }
        dispatched.push({ release: packet.releaseCode, members: rows.map(file => path.basename(file)).sort() });
    } });
    global.CLASSES = { DataImportError: class extends Error {} };
    state.publication = 'OPERATIONAL';
    const service = state.service;
    const importCore = SERVICE.DefaultImportService.importCoreData;
    SERVICE.DefaultImportService.importCoreData = async request => {
        const result = await importCore(request);
        Object.assign(request.importRun, {status: 'COMPLETED', summary: { recordsSucceeded: 1, recordsFailed: 0 }});
        return result;
    };
    const evidence = require('./evidence/release-replay/data/manifest.json');
    const historical = evidence.retainedRoots['core-v001'];
    assert.deepEqual([...service.validateRetainedRoots(path.join(__dirname, 'evidence/release-replay/data'), evidence)], ['core-v001']);
    assert.equal(service.releaseFileChecksum(historical.files, []), '3c48100fe3d340fd978ef82291cf9793d7053f111dfed3fe71aaea40a8f52894');
    const shipping = service.discoverReleases('core').find(row => row.sectionCode === 'core-v001');
    const receipt = { releaseCode: shipping.releaseCode, version: '0.0.2', checksum: service.releaseFileChecksum(historical.files, []) };
    const previousRelease = service.retainedFirstInstallSource(shipping, receipt);
    assert.equal(shipping.version, '0.0.0');
    assert.equal(service.releaseSourceOwner(previousRelease).path, path.join(__dirname, 'evidence/release-replay'));
    const snapshot = service.contributionSourceSnapshot(service.releaseSourceOwner(previousRelease), previousRelease.sourceRoot,
        previousRelease.declaredFiles, previousRelease);
    const members = Object.fromEntries([...snapshot.files].map(([name, bytes]) =>
        [name, require('node:crypto').createHash('sha256').update(bytes).digest('hex')]));
    assert.equal(service.releaseFileChecksum(members, previousRelease.prerequisites), receipt.checksum);
    assert.throws(() => service.retainedFirstInstallSource(shipping, { ...receipt, checksum: '0'.repeat(64) }), /not uniquely retained/);
    const request = { tenant:'default', releaseRequest: {dataType:'core',releaseCodes:['localizationCore:core-v001']} };
    const checked = await service.preflight(request);
    assert.equal(checked.data.selection.prerequisites.length, 1);
    const [pin] = manifest.sections['core-v001'].prerequisites;
    assert.equal(checked.data.selection.prerequisites[0].checksum, pin.checksum);
    assert.equal(checked.data.selection.prerequisites[0].version, pin.version);
    dispatched.length=0; currentBundles.clear();
    await service.execute(request);
    assert.deepEqual(dispatched, [
        {release:'localizationCore:bootstrapRuntimeBundles', members:['bootstrapLocalizationReleaseData.js','defaultLocalizationKeyData.js','defaultLocalizationValueData.js']},
        {release:'localizationCore:core-v001', members:['bootstrapLocalizationOnlinePointerData.js']}
    ]);
    assert.deepEqual([...currentBundles.keys()].sort(),['0a3f590a4a907627','b6effe65a8ebf79c']);
    await assert.rejects(service.execute(request), { code: 'ERR_IMP_00003', message: 'Selected data releases are already current' });
    assert.equal(dispatched.length, 2, 'current receipt replay performs no new import');
});

test('original failed pointers require separate pre-write histories, unchanged prerequisites and empty coordinates', async t => {
    const fs = require('node:fs');
    const path = require('node:path');
    const crypto = require('node:crypto');
    const owner = require('../src/service/defaultLocalizationOnlinePointerService');
    const checksum = '3c48100fe3d340fd978ef82291cf9793d7053f111dfed3fe71aaea40a8f52894';
    const baseHash = 'dbc227319aa20954e847f34941e0a0c862b60b7f54952f5df56f20d5d115bf11';
    const files = new Map();
    const store = {};
    const services = { DefaultDataReleaseService: require('../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService'), DefaultLocalizationRepositoryService: { ...repository, assertBootstrapPointerTarget: async (row, scope) => {
        assert.equal(scope.tenant, 'example');
        assert.ok(store.Release.some(release => release.version === row.releaseVersion && release.locale === row.locale));
    } } };
    const hash = value => crypto.createHash('sha256').update(value).digest('hex');
    const previous = { SERVICE: global.SERVICE, UTILS: global.UTILS };
    Object.assign(global, { SERVICE: services, UTILS: { generateHash: hash } });
    t.after(() => { for (const [k, v] of Object.entries(previous)) { if (v === undefined) delete global[k]; else global[k] = v; } });
    let pointers;
    for (const [schema, dataset] of Object.entries({ Key: 'defaultLocalizationKeyData', Value: 'defaultLocalizationValueData',
        Release: 'bootstrapLocalizationReleaseData', OnlinePointer: 'bootstrapLocalizationOnlinePointerData' })) {
        const relative = 'core-v001/records/localization/' + dataset + '.js';
        const file = path.join(__dirname, 'evidence/release-replay/data', relative);
        const history = require('./evidence/release-replay/data/manifest.json').retainedRoots['core-v001'];
        files.set(relative, services.DefaultDataReleaseService.retainedMemberBytes(fs.readFileSync(file), relative, history));
        const rows = Object.values(require(file));
        if (schema === 'OnlinePointer') pointers = rows;
        store[schema] = schema === 'OnlinePointer' ? [] : rows.map(row => ({ ...structuredClone(row), tenant: 'example' }));
        services['DefaultLocalization' + schema + 'Service'] = { get: async ({ tenant, query, options }) => {
            assert.equal(tenant, 'example');
            assert.equal(options.skipItemCache, true);
            return { result: store[schema].filter(row => query.$or.some(q => Object.entries(q).every(([k,v]) => row[k] === v))) };
        } };
    }
    const release = { moduleName: 'localizationCore', releaseCode: 'localizationCore:core-v001', dataType: 'core', sourceRoot: 'core-v001', checksum, version: '0.0.2' };
    const runId = 'original';
    const failures = pointers.map((p,i) => {
        const dispatch = { layer: 'pipeline', pipelineName: 'processModelImportPipeline', pipelineId: 'original-' + i,
            tenant: 'example', importRunId: runId, owningModule: 'localizationCore', targetModule: 'localizationCore',
            schemaName: 'localizationOnlinePointer', operation: 'ensureBootstrapAll', nodeName:'insertModel', handler:'DefaultModelImportProcessService.insertModel' };
        return { tenant: 'example', owningModule: dispatch.owningModule, targetModule: dispatch.targetModule, operation: dispatch.operation,
            schemaName: dispatch.schemaName, recordKey: hash(JSON.stringify(p)), fileName: 'bootstrapLocalizationOnlinePointerData_js_0_0_js',
            error: { code: 'ERR_LOC_00002', responseCode: '403', name: 'DataImportError',
                message: 'Localization scope or exposure is not authorized: Localization release does not belong to the requested scope',
                contexts: [dispatch, { layer:'pipeline', phase:'errorEnd', pipelineName:dispatch.pipelineName, pipelineId:dispatch.pipelineId,
                    nodeName:'handleError', tenant:'example' },
                { layer:'import', runId, dataType:'core', tenant:'example', owningModule:'localizationCore', targetModule:'localizationCore',
                    fileName:'bootstrapLocalizationOnlinePointerData_js_0_0_js', recordKey:hash(JSON.stringify(p)),
                    schemaName:dispatch.schemaName, operation:dispatch.operation }] } };
    });
    const prereq = { releaseCode: 'localizationCore:bootstrapRuntimeBundles', status:'CURRENT', active:true,
        tenant:'example', version:'0.0.1', checksum:baseHash, availableVersion:'0.0.1', availableChecksum:baseHash, runId:'prerequisite' };
    const request = { tenant:'example', authData:{}, executionCode:'original-execution', release,
        installation:{ tenant:'example', status:'FAILED', executionId:'original-execution', releaseCode:release.releaseCode,
            availableVersion:release.version, availableChecksum:checksum },
        sameOwnerInstallations:[prereq], sourceSnapshot:{files},
        run:{runId, requestedBy:'actor', tenant:'example', targetTenants:['example'], modules:['localizationCore'], dataReleases:[release],
            status:'FAILED', validationOnly:false, validationErrorCount:0, failureCount:2, failures,
            summary:{recordsRead:10, recordsFinalized:10, recordsDispatched:2, recordsFailed:2, recordsSucceeded:0, recordsSkipped:0, totalRecordsHandled:2} } };
    const prove = x => owner.proveFailedBootstrapNoWrite(x);
    assert.deepEqual((await prove(request)).recordKeys, failures.map(f => f.recordKey));
    for (const changed of [
        {tenant:'other'}, {executionCode:'another'}, {release:{...release, checksum:baseHash}},
        {installation:{...request.installation, version: '0.0.1'}},
        {sameOwnerInstallations:[]}, {sameOwnerInstallations:[{...prereq, checksum:'changed'}]},
        {run:{...request.run, failures:[failures[0], failures[0]]}}, {run:{...request.run, validationOnly:true}},
        {run:{...request.run, failures:[failures[0], {...failures[1], error:{...failures[1].error, message:'another denial'}}]}},
        {sourceSnapshot:{files:new Map()}}
    ]) await assert.rejects(prove({...request,...changed}), {code:'ERR_LOC_00004'});
    for (const contexts of [failures[1].error.contexts.slice(0,2), [...failures[1].error.contexts, {layer:'extra'}],
        [...failures[1].error.contexts.slice(0,2), failures[0].error.contexts[2]]]) {
        const changed = {...failures[1], error:{...failures[1].error, contexts}};
        await assert.rejects(prove({...request, run:{...request.run, failures:[failures[0], changed]}}), {code:'ERR_LOC_00004'});
    }
    store.OnlinePointer.push({...pointers[1], code:'renamed', active:false});
    await assert.rejects(prove(request), {code:'ERR_LOC_00004'});
    store.OnlinePointer.length=0;
    store.Value[0].message='Operator change';
    await assert.rejects(prove(request), {code:'ERR_LOC_00004'});
});

test('a release lookup requires a unique confirmed match in the requested tenant', async () => {
    const row = { tenant: 'retail', version: 'v1' };
    const lookup = response => repository.first({ get: async input => {
        assert.equal(input.options.skipItemCache, true);
        assert.equal(input.searchOptions.pageSize, 2);
        return response;
    } }, { tenant: 'retail' }, { version: 'v1' });
    assert.equal(await lookup({ result: [] }), undefined);
    assert.equal(await lookup({ result: [row] }), row);
    for (const reply of [{ code: 'ERR_FIND', result: [] }, { result: [], totalCount: 1 },
        { result: [row, row] }, { result: [{ ...row, version: 'v2' }] },
        { result: [{ ...row, tenant: 'foreign' }] }, { result: [row], data: [] }]) {
        await assert.rejects(lookup(reply), { code: /^ERR_LOC_/ });
    }
});

test('publication refuses out-of-scope translations and unconfirmed pointer changes', async t => {
    const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
    t.after(() => {
        for (const [key, value] of Object.entries(previous)) {
            if (value === undefined) delete global[key];
            else global[key] = value;
        }
    });
    global.CONFIG = { get: () => ({ authority: { maximumKeysPerRelease: 10 } }) };
    const request = { tenant: 'retail', locale: 'ar', scopeCode: 'store', channel: 'web', namespaces: ['app'] };
    const row = { ...request, code: 'title', namespace: 'app', state: 'APPROVED' };
    let page = { result: [row] };
    let saved;
    const pointer = { get: async () => ({ result: saved ? [saved] : [] }), save: async () => ({ result: {} }) };
    global.SERVICE = { DefaultLocalizationValueService: { get: async () => page },
        DefaultLocalizationOnlinePointerService: pointer };
    assert.deepEqual(await repository.listApprovedValues(request), [row]);
    for (const change of [{ tenant: 'other' }, { locale: 'en' }, { namespace: 'other' }, { state: 'DRAFT' }]) {
        page = { result: [{ ...row, ...change }] };
        await assert.rejects(repository.listApprovedValues(request), { code: 'ERR_LOC_00003' });
    }
    const activate = () => repository.activateRelease({ ...request, version: 'v1' }, { rootCode: 'store' }, request);
    await assert.rejects(activate(), { code: 'ERR_LOC_00004' });
    pointer.save = async ({ model }) => ({ result: (saved = model) });
    assert.deepEqual(await activate(), { version: 'v1' });
    saved = { ...saved, releaseVersion: 'v0' };
    for (const reply of [{ code: 'ERR_UPDATE', result: { modifiedCount: 1 } },
        { code: 'SUC_UPD_00000', result: { modifiedCount: 1, nModified: 0 } },
        { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1, writeErrors: [{}] } },
        { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1, upsertedCount: 1 } }]) {
        pointer.update = async () => reply;
        await assert.rejects(activate(), { code: 'ERR_LOC_00004' });
    }
});
