/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';

/**
 * @module localization/test/localizationTenantPolicyContract
 * @description Exercises trusted tenant policy through public bundles, authoring, translation suggestions and publication recovery.
 * @layer test
 * @owner nodics.localization
 * @override Repository and translation ports may vary while preserving exact authenticated scope.
 */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const bundle = require('../modules/localizationApi/src/service/defaultLocalizationBundleService');
const controller = require('../modules/localizationApi/src/controller/defaultLocalizationApiController');
const release = require('../modules/localizationCore/src/service/defaultLocalizationReleaseManagementService');
const repository = require('../modules/localizationCore/src/service/defaultLocalizationRepositoryService');
const message = require('../modules/localizationCore/src/service/defaultLocalizationMessageValidationService');
const importer = require('../modules/localizationCore/src/service/defaultLocalizationImportExportService');
const contribution = require('../modules/localizationCore/src/service/defaultLocalizationContributionService');
const memory = require('../modules/localizationCore/src/service/defaultLocalizationTranslationMemoryPortService');
const machine = require('../modules/localizationCore/src/service/defaultLocalizationMachineTranslationService');
const publication = require('../modules/localizationCore/src/service/defaultLocalizationPublicationAdapterService');
const version = require('../modules/localizationCore/src/service/defaultLocalizationPublicationVersionProviderService');
const api = require('../modules/localizationApi/config/properties').localization.api;
const authority = require('../modules/localizationCore/config/properties').localization.authority;

/** Installs only the implementing services required for this test and restores the previous tenant authority. */
function install(t, configuration, services) {
    for (const [name, value] of Object.entries({ CONFIG: { get: configuration }, SERVICE: services, FACADE: {},
        UTILS: require('../../nodics.foundation/modules/nDatabase/database/src/utils/utils') })) {
        const previous = global[name];
        global[name] = value;
        t.after(() => { if (previous === undefined) delete global[name]; else global[name] = previous; });
    }
}
const request = { tenant: 'retail', scopeCode: 'store', channel: 'web', locale: 'ar', namespaces: ['app'], authData: { principalId: 'editor' } };

test('the request tenant selects its repository, public exposure, binding limits, release validation and content-free event destination', async t => {
    const policy = { api: { ...api, maximumNamespaces: 1, compressionThresholdBytes: 0 }, authority: {
        ...authority, repositoryService: 'RetailRepository', eventService: 'RetailEvent', publicExposures: [], maximumMessageLength: 8
    } };
    const model = { tenant: request.tenant, scopeCode: request.scopeCode, channel: request.channel, locale: request.locale, version: 'v1',
        entries: { 'app:show': { message: 'Visible', parameters: [], exposure: 'PUBLIC' } } };
    model.checksum = release.checksum(model.entries);
    const events = [];
    const imported = [];
    const port = {
        getOnline: async (site, scope) => { assert.equal(site, 'store'); assert.equal(scope.tenant, request.tenant); return { version: 'v1' }; },
        getRelease: async (selected, scope) => { assert.equal(selected, 'v1'); assert.equal(scope.tenant, request.tenant); return model; },
        upsertKeys: (keys, scope) => { assert.strictEqual(scope, request); imported.push(...keys); }
    };
    install(t, (key, tenant) => { assert.equal(key, 'localization'); assert.equal(tenant, request.tenant); return policy; }, {
        RetailRepository: port, DefaultLocalizationReleaseManagementService: release, DefaultLocalizationMessageValidationService: message,
        DefaultLocalizationContributionService: contribution, RetailEvent: { publish: entry => events.push(entry) }
    });
    assert.deepEqual((await bundle.get(request)).bundle.entries, {});
    const tag = (await bundle.get(request)).etag;
    policy.authority.publicExposures = ['PUBLIC', 'INTERNAL'];
    const visible = await bundle.get(request);
    assert.notEqual(visible.etag, tag);
    assert.deepEqual(visible.bundle.entries, { 'app.show': 'Visible' });
    assert.equal((await bundle.get({ ...request, acceptsGzip: true })).contentEncoding, 'gzip');
    await assert.rejects(bundle.get({ ...request, namespaces: ['app', 'extra'] }), { code: 'ERR_LAPI_00000' });
    assert.strictEqual(await version.getVersion({ sourceVersion: 'v1' }, request), model);
    assert.equal(publication.validate({}, model, request).entryCount, 1);
    await publication.afterActivate({ rootCode: 'store' }, { version: 'v1' }, request);
    assert.deepEqual(events, [{ tenant: request.tenant, scopeCode: 'store', type: 'LOCALIZATION_RELEASE_PUBLISHED', releaseVersion: 'v1', correlationId: undefined }]);
    const document = { formatVersion: 1, ownerModule: 'app', entries: [{ namespace: 'app', key: 'show', exposure: 'PUBLIC', defaultMessage: 'Good' }] };
    await importer.importContribution(document, request);
    assert.equal(imported.length, 1);
    policy.authority.maximumMessageLength = 2;
    await assert.rejects(importer.importContribution(document, request), { code: 'ERR_LOC_00001' });
    assert.throws(() => publication.validate({}, model, request), { code: 'ERR_LOC_00001' });
    assert.equal(imported.length, 1);
});

test('only an exact approved translation from the admitted scope can satisfy a suggestion and disabled memory performs no reads', async t => {
    const policy = { ...authority };
    const queries = [];
    let source = { code: 'approved-key', tenant: 'retail', defaultMessage: 'Hello', exposure: 'PUBLIC', namespace: 'app', key: 'welcome', ownerModule: 'app' };
    let match = 'TENANT';
    let translation = {};
    const hint = { sourceMessage: 'Hello', targetLocale: 'ar', namespace: 'app', key: 'welcome', parameters: [] };
    install(t, (name, tenant) => { assert.equal(tenant, 'retail'); return { authority: policy }; }, {
        DefaultLocalizationTranslationMemoryPortService: memory, DefaultLocalizationMessageValidationService: message,
        DefaultLocalizationKeyService: { get: async input => {
            assert.equal(input.tenant, 'retail'); assert.strictEqual(input.authData, request.authData);
            assert.equal(input.query.defaultMessage, 'Hello'); assert.equal(input.searchOptions.pageSize, 2);
            queries.push(input.query); return { code: 'SUC_FIND_00000', result: [source] };
        } },
        DefaultLocalizationValueService: { get: async input => {
            assert.equal(input.tenant, 'retail'); assert.strictEqual(input.authData, request.authData); queries.push(input.query);
            if (input.query.scopeType !== match) return { code: 'SUC_FIND_00000', result: [] };
            return { code: 'SUC_FIND_00000', result: [{ ...input.query, code: 'approved-value', message: 'مرحبا', revision: 2, ...translation }] };
        } }
    });
    FACADE.DefaultLocalizationApiFacade = { suggest: input => machine.suggest(input) };
    const execute = () => controller.suggest({ tenant: request.tenant, authData: request.authData, httpRequest: { body: { ...hint, tenant: 'other' } } });
    assert.equal((await execute()).result.source, 'MEMORY');
    assert.equal(queries.at(-1).scopeCode, request.tenant);
    match = 'STANDARD';
    assert.equal((await execute()).result.publishable, false);
    assert.deepEqual(queries.slice(-2).map(row => row.scopeType), ['TENANT', 'STANDARD']);
    for (const invalid of [{ tenant: 'other' }, { state: 'DRAFT' }, { scopeType: 'PROJECT' }]) {
        translation = invalid; await assert.rejects(execute(), { code: 'ERR_LOC_00007' });
    }
    source = { ...source, exposure: 'INTERNAL' };
    await assert.rejects(execute(), { code: 'ERR_LOC_00007' });
    policy.translationMemoryEnabled = false;
    policy.machineTranslationEnabled = true;
    policy.machineTranslationProviderService = 'RetailMachine';
    SERVICE.RetailMachine = { suggest: async input => {
        assert.equal(input.tenant, request.tenant);
        return { message: 'ترجمة', provider: 'fixture', confidence: 0.8 };
    } };
    const before = queries.length;
    assert.deepEqual((await execute()).result, { message: 'ترجمة', provider: 'fixture', confidence: 0.8, source: 'MACHINE', publishable: false });
    assert.equal(await memory.find({ ...request, ...hint }), undefined);
    assert.equal(await memory.record(request), false);
    assert.equal(queries.length, before);
});

test('repository pins tenant values and performs revision-checked publication exactly once', async t => {
    const model = { ...request, version: 'v1', entries: {} };
    let pointer = { ...request, code: 'store.web.ar', releaseVersion: 'old', revision: 2 };
    let receipt = { modifiedCount: 1, matchedCount: 1, acknowledged: true };
    let writes = 0;
    install(t, () => ({ authority }), {
        DefaultLocalizationReleaseService: { get: async () => ({ result: [model] }) },
        DefaultLocalizationOnlinePointerService: {
            get: async () => ({ result: [pointer] }),
            update: async input => {
                writes++;
                assert.deepEqual(input.query, { tenant: request.tenant, code: pointer.code, revision: pointer.revision,
                    releaseVersion: pointer.releaseVersion, active: { $ne: false } });
                return { code: 'SUC_UPD_00000', result: receipt };
            }
        },
        DefaultLocalizationValueService: { get: async input => {
            assert.equal(input.tenant, request.tenant); assert.equal(input.query.scopeType, 'TENANT');
            assert.equal(input.query.scopeCode, request.tenant); return { result: [] };
        } }
    });
    await repository.getValue('app', 'show', 'ar', { tenant: request.tenant, authData: request.authData });
    assert.throws(() => repository.getValue('app', 'show', 'ar', { ...request, scopeCode: 'other' }), { code: 'ERR_LOC_00002' });
    const initial = await repository.activateRelease(model, { rootCode: request.scopeCode }, request);
    assert.deepEqual(initial, { version: 'v1', previousVersion: 'old' });
    pointer = { ...pointer, releaseVersion: 'v1', previousReleaseVersion: 'old', revision: 3 };
    assert.deepEqual(await repository.activateRelease(model, { rootCode: request.scopeCode }, request), initial);
    assert.deepEqual(await repository.rollbackRelease(request.scopeCode, 'v1', {}, request), { version: 'v1' });
    assert.equal(writes, 1);
    pointer = { ...pointer, releaseVersion: 'old' };
    for (receipt of [undefined, {}, { modifiedCount: 0 }, { modifiedCount: 1, matchedCount: 0 }, { acknowledged: false, modifiedCount: 1 }]) {
        await assert.rejects(repository.activateRelease(model, { rootCode: request.scopeCode }, request), { code: 'ERR_LOC_00004' });
    }
    pointer.active = false;
    const before = writes;
    await assert.rejects(repository.rollbackRelease(request.scopeCode, 'v1', {}, request), { code: 'ERR_LOC_00004' });
    assert.equal(writes, before);

});

test('the standard event port routes content-free activation and rollback to Localization nodes', async t => {
    const sent = [];
    const bus = { publish: async event => { sent.push(event); return { code: 'SUC_EVNT_00000' }; } };
    install(t, key => key === 'nodeId' ? 'node-a' : { authority }, { DefaultEventService: bus });
    const prior = global.ENUMS;
    global.ENUMS = { TargetType: { MODULE_NODES: { key: 'MODULE_NODES' } } };
    t.after(() => { if (prior === undefined) delete global.ENUMS; else global.ENUMS = prior; });
    for (const [hook, event] of [['afterActivate', 'LOCALIZATION_RELEASE_PUBLISHED'], ['afterRollback', 'LOCALIZATION_RELEASE_ROLLED_BACK']]) {
        assert.equal(await publication[hook]({ rootCode: 'store' }, { version: 'v1' }, request), true);
        const envelope = sent.at(-1);
        assert.equal(envelope.event, event);
        assert.equal(envelope.tenant, request.tenant);
        assert.equal(envelope.target, 'localizationCore');
        assert.equal(envelope.sourceName, 'localizationCore');
        assert.equal(envelope.targetType, 'MODULE_NODES');
        assert.equal(envelope.sourceId, 'node-a');
        assert.deepEqual(envelope.data, { scopeCode: 'store', channel: 'web', locale: 'ar', releaseVersion: 'v1' });
    }
    bus.publish = async () => ({ code: 'SUC_EVNT_00002', result: { skipped: true } });
    assert.equal(await publication.afterActivate({ rootCode: 'store' }, { version: 'v1' }, request), false);
});
