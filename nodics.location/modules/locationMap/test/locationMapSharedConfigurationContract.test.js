/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module locationMap/test/locationMapSharedConfigurationContract
 * @description Covers project and application scopes, public read boundaries, concurrency and customization.
 * @layer test
 * @owner locationMap
 * @override Extend the locationMap test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const operation = require('../src/service/defaultLocationMapConfigurationOperationService');
const presentation = require('../src/service/defaultLocationMapPresentationService');
const settings = require('../config/properties');
const databaseUtilities = require('../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const concurrency = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultModelConcurrencyService');
const schemas = require('../src/schemas/schemas').locationMap;
global.UTILS = databaseUtilities;
const found = rows => ({ code: 'SUC_FIND_00000', count: rows.length, result: rows });
const seed = require('./fixtures/scopedProviderConfigurations');

test('one shared usage drives every consumer and rejects unsafe or stale edits', async () => {
    const rows = structuredClone([seed.record0, seed.record1]);
    global.CONFIG = { get: key => settings[key] };
    global.SERVICE = {
        DefaultLocationMapPresentationService: presentation,
        DefaultLocationMapConfigurationOperationService: operation,
        DefaultLocationMapProviderConfigurationService: {
            get: async () => found(rows),
            update: async request => {
                const row = rows.find(row => row.code === request.query.code && row.revision === request.query.revision);
                assert(row, 'updates must retain the optimistic revision predicate');
                Object.assign(row, request.model, { revision: row.revision + 1 });
                return { code: 'SUC_UPD_00000', result: { matchedCount: 1, modifiedCount: 1 } };
            },
            save: async () => { throw Error('Project save must update the selected row'); }
        }
    };
    const original = await operation.getEffectiveConfiguration({ tenant: 'default', query: { usageCode: 'COLLECTION_CENTRE_MAP', surfaceCode: 'CIRCA' } });
    assert.equal(original.code, seed.record0.code);
    assert.equal(original.providerCode, 'MAPBOX');
    assert.equal(original.fallbackAllowed, true);
    assert.match(original.fallbackRenderer.attribution, /OpenStreetMap/);
    const unsafe = operation.renderDescriptor(seed.record1, { providerType: 'OSM', metadata: { attribution: '<img onerror=alert(1)>' } });
    assert(!unsafe.attribution.includes('<'));
    assert(unsafe.attribution.includes('&lt;'));
    const custom = structuredClone(original.presentation);
    custom.categories[0].label = 'Device repair';
    custom.categories[0].color = '#8033aa';
    const payload = Object.assign({}, rows[0], { surfaceCode: 'SHARED', presentation: custom, interaction: { wheelZoomMode: 'DISABLED' }, expectedRevision: 1 });
    const saved = await operation.saveConfiguration({ tenant: 'default', payload });
    assert.equal(saved.revision, 2);
    assert.equal(rows[0].surfaceCode, 'SHARED');
    const publicResult = await operation.getPublicConfiguration({ tenant: 'default', query: { usageCode: 'COLLECTION_CENTRE_MAP' } });
    const axisResult = await operation.getEffectiveConfiguration({ tenant: 'default', query: { usageCode: 'COLLECTION_CENTRE_MAP', surfaceCode: 'AXIS' } });
    assert.deepEqual(publicResult, { ...axisResult, surfaceCode: 'SHARED' });
    assert.equal(publicResult.presentation.categories[0].label, 'Device repair');
    assert.equal(publicResult.interaction.wheelZoomMode, 'DISABLED');
    assert(!('metadata' in publicResult));
    assert(!('tokenReference' in publicResult));
    await assert.rejects(operation.saveConfiguration({ tenant: 'default', payload }), /changed/);
    await assert.rejects(operation.saveConfiguration({ tenant: 'default', payload: { ...payload, code: 'SECOND_SHARED' } }), /existing shared/);
    await assert.rejects(operation.getPublicConfiguration({ tenant: 'default', query: { usageCode: 'STAFF_PRIVATE_MAP' } }), /not available publicly/);
    assert.throws(() => presentation.presentation({ ...custom, categories: [{ ...custom.categories[0], color: 'url(javascript:alert(1))' }] }), /colors/);
    assert.throws(() => presentation.interaction({ wheelStep: Infinity }), /supported range/);
    const inactive = operation.publicProjection({ ...rows[0], status: 'INACTIVE' }, operation.providerByCode([], 'MAPBOX'));
    assert.equal(inactive.configured, false);
    assert.equal(inactive.fallbackAllowed, false);
});

test('empty repository, layered provider selection and scoped application writes', async () => {
    const usage = 'COLLECTION_CENTRE_MAP';
    const config = structuredClone(settings.locationMapConfiguration);
    const rows = [];
    global.CONFIG = { get: () => config };
    global.SERVICE = {
        DefaultLocationMapPresentationService: presentation,
        DefaultLocationMapConfigurationOperationService: operation,
        DefaultLocationMapProviderConfigurationService: {
            get: async ({ query }) => found(rows.filter(row => row.usageCode === query.usageCode)),
            save: async ({ model }) => {
                assert.ok(model.name.en);
                const saved = { ...model, revision: 1 };
                rows.push(saved);
                return { code: 'SUC_SAVE_00000', result: saved };
            }
        }
    };
    const request = surfaceCode => ({ tenant: 'default', query: { usageCode: usage, surfaceCode } });
    const read = surface => operation.getEffectiveConfiguration(request(surface));
    const fresh = await read('AXIS');
    assert.equal(fresh.configurationScope, 'FRAMEWORK');
    assert.equal(fresh.configured, true);
    assert.equal(fresh.publicAccessToken, '');
    assert.equal(fresh.stylePresetCode, 'OSM_HOT');
    assert.match(fresh.renderDescriptor.tileUrlTemplate, /openstreetmap.fr\/hot\//);
    config.projectOverrides[usage] = { providerCode: 'MAPBOX' };
    assert.equal((await read('AXIS')).configured, false);
    config.projectOverrides[usage].publicAccessToken = 'pk.project';
    config.applicationOverrides.CIRCA = { [usage]: { providerCode: 'OSM', defaultZoom: 11 } };
    await assert.rejects(operation.getPublicConfiguration(request('CIRCA')), /not available publicly/);
    config.publicSurfaceCodes = ['SHARED', 'CIRCA'];
    SERVICE.DefaultLocationMapUsageService = { get: async () => ({ code: 'SUC_FIND_00000', result: [] }) };
    const circa = await operation.getPublicConfiguration(request('CIRCA'));
    assert.equal(circa.configured, true);
    assert.equal(circa.defaultZoom, 11);
    assert.equal(circa.publicAccessToken, '');
    assert.equal(circa.configurationScope, 'APPLICATION');
    const axis = await read('AXIS');
    assert.equal(axis.configured, true);
    assert.equal(axis.publicAccessToken, 'pk.project');
    assert.equal(axis.configurationScope, 'PROJECT');
    delete config.applicationOverrides.CIRCA[usage].providerCode;
    const inherited = await read('CIRCA');
    assert.equal(inherited.providerScope, 'PROJECT');
    assert.equal(inherited.configurationScope, 'APPLICATION');
    assert.equal(inherited.defaultZoom, 11);
    assert.equal((await operation.getEffectiveConfiguration({ tenant: 'default', query: { usageCode: 'STORE_LOCATOR', surfaceCode: 'CIRCA' } })).configurationScope, 'FRAMEWORK');
    await assert.rejects(operation.getPublicConfiguration(request('AXIS')), /not available publicly/);
    const editable = await operation.getConfiguration(request('CIRCA'));
    const payload = { ...editable, defaultZoom: 12, expectedRevision: 0 };
    const saved = await operation.saveConfiguration({ tenant: 'default', payload });
    assert.equal(saved.defaultZoom, 12);
    assert.equal(rows[0].surfaceCode, 'APP:CIRCA');
    assert.deepEqual(await read('AXIS'), axis);
    await assert.rejects(operation.saveConfiguration({ tenant: 'default', payload: { ...payload, surfaceCode: 'SHARED' } }), /existing shared/);
});

test('unscoped requests use the project row and raw surface rows cannot supply a primary or fallback', async () => {
    const usageCode = 'COLLECTION_CENTRE_MAP';
    const rawAxis = { ...seed.record0, code: 'RAW_AXIS', surfaceCode: 'AXIS', defaultZoom: 15 };
    const rawTile = { ...seed.record1, code: 'RAW_TILE', surfaceCode: 'AXIS', styleUrl: 'https://ignored.example/tiles' };
    const rows = [rawAxis, rawTile];
    global.CONFIG = { get: key => settings[key] };
    global.SERVICE = {
        DefaultLocationMapPresentationService: presentation,
        DefaultLocationMapConfigurationOperationService: operation,
        DefaultLocationMapProviderConfigurationService: {
            get: async () => found(rows),
            save: async ({ model }) => {
                const saved = { ...model, revision: 1 };
                rows.push(saved);
                return { code: 'SUC_SAVE_00000', result: saved };
            }
        }
    };
    const request = surfaceCode => ({ tenant: 'default', query: { usageCode, surfaceCode } });
    for (const surface of [undefined, 'SHARED', 'AXIS', 'CIRCA']) {
        assert.equal((await operation.getEffectiveConfiguration(request(surface))).configurationScope, 'FRAMEWORK');
    }
    await assert.rejects(operation.saveConfiguration({ tenant: 'default', payload: { ...rawAxis, surfaceCode: undefined } }), /configuration/);
    const project = await operation.saveConfiguration({ tenant: 'default', payload: { ...seed.record0, surfaceCode: undefined } });
    assert.equal(project.configurationScope, 'PROJECT');
    assert.equal(project.surfaceCode, 'SHARED');
    assert.equal(project.fallbackRenderer.tileUrlTemplate, settings.locationMapConfiguration.providerDefaults.OSM.styleUrl);
    rows.push({ ...seed.record1, surfaceCode: 'APP:AXIS', code: 'AXIS_' + usageCode });
    assert.equal((await operation.getEffectiveConfiguration(request('AXIS'))).providerScope, 'APPLICATION');
    assert.equal((await operation.getEffectiveConfiguration(request('CIRCA'))).providerScope, 'PROJECT');
    assert.deepEqual(await operation.getConfiguration(request()), await operation.getConfiguration(request('SHARED')));
    assert.equal(rawAxis.surfaceCode, 'AXIS');
});

test('Sample sources can supply only a unique, bounded viewport for an application usage', t => {
    const prior = ['NODICS', 'SERVICE'].map(name => [name, Object.getOwnPropertyDescriptor(global, name)]);
    t.after(() => {
        for (const [name, descriptor] of prior) {
            if (descriptor) Object.defineProperty(global, name, descriptor);
            else delete global[name];
        }
    });
    const viewport = {
        surfaceCode: 'APP_A', usageCode: 'COLLECTION_CENTRE_MAP',
        defaultCenterLatitude: 25, defaultCenterLongitude: 55, defaultZoom: 9,
    };
    const setup = sources => {
        global.NODICS = {
            getActiveModules: () => Object.keys(sources),
            getRawModule: () => ({ metaData: { nodics: { kind: 'content-pack' } } }),
        };
        global.SERVICE = { DefaultDataReleaseService: {
            activeContentPackSampleSource: name => sources[name],
        } };
    };
    const read = () => operation.sampleViewport(viewport.usageCode, viewport.surfaceCode);
    setup({ reference: [{ ...viewport, providerCode: 'MAPBOX' }] });
    assert.throws(read, /Invalid Sample map viewport/);
    setup({ reference: [{ ...viewport, defaultCenterLatitude: 91 }] });
    assert.throws(read, /must be a number between/);
    setup({ reference: [viewport], second: [viewport] });
    assert.throws(read, /More than one Sample viewport/);
    setup({ reference: [viewport] });
    assert.deepEqual(read(), { defaultCenterLatitude: 25, defaultCenterLongitude: 55, defaultZoom: 9 });
    assert.equal(operation.sampleViewport(viewport.usageCode, 'APP_B'), undefined);
});

test('public Sample surface needs both active usage eligibility and the explicit public admission', async t => {
    const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS, SERVICE: global.SERVICE };
    t.after(() => Object.assign(global, previous));
    const config = structuredClone(settings.locationMapConfiguration);
    const usageCode = 'COLLECTION_CENTRE_MAP', surfaceCode = 'APP_A';
    let activeModules = ['reference'];
    global.NODICS = {
        getActiveModules: () => activeModules,
        getRawModule: () => ({ metaData: { nodics: { kind: 'content-pack' } } }),
    };
    global.CONFIG = { get: () => config };
    global.SERVICE = {
        DefaultLocationMapPresentationService: presentation,
        DefaultLocationMapProviderConfigurationService: { get: async () => found([]) },
        DefaultDataReleaseService: { activeContentPackSampleSource: () => [
            { usageCode, surfaceCode, defaultCenterLatitude: 25, defaultCenterLongitude: 55, defaultZoom: 9 },
        ] },
        DefaultLocationMapUsageService: { get: async () => ({ code: 'SUC_FIND_00000', result: [] }) },
    };
    const request = { tenant: 'default', query: { usageCode, surfaceCode } };
    await assert.rejects(operation.getPublicConfiguration(request), /not available publicly/);
    config.publicSurfaceCodes = ['SHARED', surfaceCode];
    assert.equal((await operation.getPublicConfiguration(request)).defaultZoom, 9);
    const approval = { tenant: 'default', code: usageCode, active: true, status: 'ACTIVE',
        surfaceCodes: [surfaceCode], publicApplicationSurfaceCodes: [surfaceCode] };
    SERVICE.DefaultLocationMapUsageService.get = async input => {
        assert.deepEqual(input.query, { tenant: 'default', code: usageCode });
        return { code: 'SUC_FIND_00000', result: [approval] };
    };
    const approvedReader = SERVICE.DefaultLocationMapUsageService.get;
    for (const invalid of [
        { code: 'SUC_SAVE_00000', result: [approval] },
        { code: 'SUC_FIND_00000', success: false, result: [approval] },
        { code: 'SUC_FIND_00000', result: [approval, approval] },
        { code: 'SUC_FIND_00000', total: 1, result: [] },
        { code: 'SUC_FIND_00000', errors: {}, result: [] },
    ]) {
        SERVICE.DefaultLocationMapUsageService.get = async () => invalid;
        await assert.rejects(operation.getPublicConfiguration(request), /not available publicly/);
    }
    SERVICE.DefaultLocationMapUsageService.get = approvedReader;
    config.publicSurfaceCodes = null;
    assert.equal((await operation.getPublicConfiguration(request)).defaultZoom, 9);
    approval.publicApplicationSurfaceCodes = [];
    await assert.rejects(operation.getPublicConfiguration(request), /not available publicly/);
    approval.publicApplicationSurfaceCodes = [surfaceCode];
    approval.tenant = 'foreign';
    await assert.rejects(operation.getPublicConfiguration(request), /not available publicly/);
    approval.tenant = 'default';
    activeModules = [];
    await assert.rejects(operation.getPublicConfiguration(request), /not available publicly/);
    assert.equal((await operation.getPublicConfiguration({ tenant: 'default', query: { usageCode } })).surfaceCode, 'SHARED');
});

test('reverse geocoding honors the effective map approval for each provider', () => {
    const preferred = { providerCode: 'MAPBOX', rendererType: 'MAPBOX_GL' };
    const fallback = { providerCode: 'OSM', rendererType: 'XYZ_TILE' };
    const chosen = { renderDescriptor: preferred, fallbackRenderer: fallback };
    assert.deepEqual(operation.reverseGeocodeDescriptors({ ...chosen, configured: false, fallbackAllowed: false }), []);
    assert.deepEqual(operation.reverseGeocodeDescriptors({ ...chosen, configured: true, fallbackAllowed: false }), [preferred]);
    assert.deepEqual(operation.reverseGeocodeDescriptors({ ...chosen, configured: false, fallbackAllowed: true }), [fallback]);
    assert.deepEqual(operation.reverseGeocodeDescriptors({ ...chosen, configured: true, fallbackAllowed: true }), [preferred, fallback]);
    assert.deepEqual(operation.reverseGeocodeDescriptors({ ...chosen, configured: true, fallbackAllowed: true, fallbackRenderer: preferred }), [preferred]);
    assert.throws(() => operation.context({ tenant: 'a', authData: { tenant: 'b' } }), /Matching runtime tenant/);
    const first = operation.builtinProviders(), second = operation.builtinProviders();
    assert.deepEqual(first, second);
    assert.notEqual(first[0].endpointPolicy, second[0].endpointPolicy);
});

test('a tenant decision takes precedence over a packaged renderer on the normal provider read', async () => {
    const builtin = operation.builtinProviders();
    for (const status of ['INACTIVE', 'DEPRECATED', 'ARCHIVED']) {
        const context = { tenant: 'example', authData: { tenant: 'example' } };
        const requests = [];
        const reader = { ...operation, providerRepository: () => ({ get: async request => {
            requests.push(request);
            return found(request.query.status ? [] : [{ ...builtin.find(row => row.code === 'OSM'), status }]);
        } }) };
        const providers = await reader.providers(context);
        assert.equal(reader.providerByCode(providers, 'OSM'), undefined);
        reader.settings = () => settings.locationMapConfiguration;
        assert.deepEqual(reader.providerOptions(providers).map(row => row.code), ['MAPBOX']);
        assert.equal(reader.fallbackSelection([], providers, { fallbackProviderCode: 'OSM' }), undefined);
        assert.equal(requests.length, 2);
        for (const request of requests) assert.equal(request.authData, context.authData);
    }
});


test('operator saves preserve the Database first-use token and reject incomplete owner evidence', async t => {
    const previous = { CONFIG: global.CONFIG, FACADE: global.FACADE, SERVICE: global.SERVICE, CLASSES: global.CLASSES, _: global._ };
    t.after(() => Object.assign(global, previous));
    global._ = require('lodash');
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message || code); this.code = code; } } };
    global.FACADE = { DefaultLocationMapFacade: require('../src/facade/defaultLocationMapFacade') };
    global.CONFIG = { get: key => settings[key] };
    const controller = require('../src/controller/defaultLocationMapController');
    const authData = { tenant: 'maps-a', principalType: 'human', tokenType: 'access', permissions: ['system.schema.manage'] };
    const request = { tenant: authData.tenant, authData, httpRequest: { body: { ...seed.record0, expectedRevision: 0 } } };
    const rival = { ...seed.record0, revision: 1, defaultZoom: 17 };
    let writeCalls = 0;
    const repository = {
        get: async input => { assert.equal(input.tenant, authData.tenant); assert.equal(input.authData, authData); return found([]); },
        save: async input => {
            writeCalls++;
            assert.equal(input.tenant, authData.tenant);
            assert.equal(input.authData, authData);
            input.schemaModel = { primaryKey: 'code', rawSchema: schemas.locationMapProviderConfiguration,
                getItems: async () => ({ result: [rival] }),
                compareAndSetItem: () => assert.fail('The competing first save already owns this revision') };
            concurrency.initializeSave(input);
            return { code: 'SUC_SAVE_00000', result: await concurrency.execute(input, 'save') };
        }
    };
    global.SERVICE = { DefaultLocationMapConfigurationOperationService: operation, DefaultLocationMapPresentationService: presentation,
        DefaultLocationMapProviderConfigurationService: repository };
    SERVICE.DefaultSecuredRequestPipelineService = require('../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService');
    const save = () => controller.saveConfiguration(request);
    await assert.rejects(save, { code: 'ERR_AUTH_00003' });
    authData.permissions = ['location.map.configuration.read'];
    await assert.rejects(save, { code: 'ERR_AUTH_00003' });
    authData.permissions.push('location.map.configuration.update');
    assert.equal(controller.canSave(request), true);
    assert.equal(controller.canSave({ ...request, tenant: 'maps-b' }), false);
    assert.equal(controller.canSave({ ...request, authData: { ...authData, tokenType: 'service' } }), false);
    assert.equal(writeCalls, 0);
    await assert.rejects(save, { code: 'ERR_CONCURRENCY_00002' });
    assert.equal(writeCalls, 1);
    assert.equal(rival.defaultZoom, 17);
    for (const read of [undefined, { ...found([]), success: false }, { ...found([]), count: 1 },
        found([{ ...seed.record0, tenant: 'maps-b' }]), found([{ ...seed.record0, usageCode: 'STORE_LOCATOR' }])]) {
        repository.get = async () => read;
        await assert.rejects(save, { code: 'ERR_LOCATION_MAP_CONFIGURATION_INVALID' });
    }
    assert.equal(writeCalls, 1);
    repository.get = async () => found([]);
    for (const receipt of [undefined, { code: 'SUC_SAVE_00000', result: { ...rival, surfaceCode: 'APP:OTHER' } },
        { code: 'SUC_SAVE_00000', result: { ...rival, acknowledged: false } }]) {
        repository.save = async () => receipt;
        await assert.rejects(save, { code: 'ERR_LOCATION_MAP_REVISION_CONFLICT' });
    }
    repository.get = async () => found([rival]);
    request.httpRequest.body.expectedRevision = 1;
    for (const receipt of [undefined, { code: 'SUC_UPD_00000', result: { matchedCount: 0, modifiedCount: 0 } },
        { code: 'SUC_UPD_00000', result: { matchedCount: 1, modifiedCount: 1 }, errors: ['unconfirmed'] }]) {
        repository.update = async () => receipt;
        await assert.rejects(save, { code: 'ERR_LOCATION_MAP_REVISION_CONFLICT' });
    }
    repository.update = async () => ({ code: 'SUC_UPD_00000', result: { matchedCount: 1, modifiedCount: 0 } });
    await assert.rejects(save, { code: 'ERR_LOCATION_MAP_REVISION_CONFLICT' });
    request.httpRequest.body = { ...rival, expectedRevision: 1 };
    const stored = { ...rival, ...operation.model({ payload: rival }) };
    repository.get = async () => found([stored]);
    assert.equal((await save()).data.revision, 1);
    let reads = 0;
    repository.get = async input => {
        assert.equal(input.options.skipItemCache, true);
        return ++reads === 1 ? found([stored]) : found([]);
    };
    await assert.rejects(save, { code: 'ERR_LOCATION_MAP_REVISION_CONFLICT' });
    assert.equal(reads, 2);
});

test('an effective map requires a confirmed tenant decision before applying the packaged fallback', async t => {
    const original = global.SERVICE;
    const config = global.CONFIG;
    t.after(() => { global.SERVICE = original; global.CONFIG = config; });
    global.CONFIG = { get: key => settings[key] };
    const request = { tenant: 'mapTenant', authData: { tenant: 'mapTenant' }, query: { usageCode: 'COLLECTION_CENTRE_MAP' } };
    let decision = found([]);
    const active = { code: 'OSM', status: 'ACTIVE' };
    let activeReceipt = found([]);
    let missingReceipt = found([]);
    global.SERVICE = {
        DefaultLocationMapPresentationService: presentation,
        DefaultLocationMapProviderConfigurationService: { get: async input => {
            assert.equal(input.tenant, request.tenant);
            assert.equal(input.options.skipItemCache, true);
            return decision;
        } },
        DefaultLocationMapProviderService: { get: async input => {
            assert.equal(input.tenant, request.tenant);
            assert.equal(input.options.skipItemCache, true);
            return input.query.status === 'ACTIVE' ? activeReceipt : missingReceipt;
        } },
    };
    assert.equal((await operation.getEffectiveConfiguration(request)).configured, true);
    for (const invalid of [{ ...found([]), acknowledged: false }, { ...found([]), count: 1 },
        found([{ ...seed.record0, tenant: 'other' }]), found([{ ...seed.record0, usageCode: 'other' }]),
        found([{ ...seed.record0, status: 'unknown' }])]) {
        decision = invalid;
        await assert.rejects(operation.getEffectiveConfiguration(request), { code: 'ERR_LOCATION_MAP_CONFIGURATION_INVALID' });
    }
    decision = found([]);
    for (const invalid of [found([{ ...active, tenant: 'other' }]), { ...found([]), failed: true },
        found([{ ...active, status: 'INACTIVE' }])]) {
        activeReceipt = invalid;
        await assert.rejects(operation.getEffectiveConfiguration(request), { code: 'ERR_LOCATION_MAP_CONFIGURATION_INVALID' });
    }
    activeReceipt = found([]);
    for (const invalid of [found([{ ...active, tenant: 'other' }]), { ...found([]), failed: true }, { ...found([]), count: 1 }]) {
        missingReceipt = invalid;
        await assert.rejects(operation.getEffectiveConfiguration(request), { code: 'ERR_LOCATION_MAP_CONFIGURATION_AMBIGUOUS' });
    }
});

test('coordinates and zoom cannot be supplied as flags or containers', () => {
    for (const value of [true, false, [0], [], {}, '   ']) {
        assert.throws(() => operation.optionalNumber(value, 'defaultZoom', 0, 24, 5), { code: 'ERR_LOCATION_MAP_NUMBER_INVALID' });
    }
    assert.equal(operation.optionalNumber(null, 'defaultZoom', 0, 24, 5), 5);
    assert.equal(operation.optionalNumber('0', 'defaultZoom', 0, 24, 5), 0);
});

test('public surface review derives the fixed owner permission and rechecks it before a decision', async t => {
    const prior = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
    const routes = require('../src/router/routers').locationMap.reviewSettings;
    const original = routes.surface;
    t.after(() => { routes.surface = original; Object.assign(global, prior); });
    const action = { action: 'inspect', surfaceCode: 'SHOP', usageCode: 'PICKUP' };
    const tenant = 'business';
    const request = {
        tenant, authData: { tenant, principalType: 'human', loginId: 'operator', tokenType: 'access', userGroups: ['adminGroup'] },
        router: { permission: 'system.schema.view' }, httpRequest: { body: action },
    };
    const denied = { code: 'ERR_LOCATION_MAP_PUBLIC_USAGE_DENIED' };
    let granted = 'system.schema.view', reads = 0;
    let duringRead = () => {};
    global.CONFIG = { get: key => key === 'runtimeRole' ? { publication: 'OPERATIONAL' } : undefined };
    global.SERVICE = {
        DefaultSecuredRequestPipelineService: {
            getGrantedPermissions: () => [granted],
            isPermissionGranted: (permission, grants) => grants.includes(permission),
        },
        DefaultRuntimeReceiverApprovalService: { digest: () => 'a'.repeat(64), fail: () => { throw new Error('refused'); } },
        DefaultLocationMapPresentationService: { settings: () => ({}) },
        DefaultLocationMapUsageService: {
            get: async () => {
                reads++;
                duringRead();
                return found([{ tenant, code: action.usageCode, revision: 1, active: true, status: 'ACTIVE',
                    surfaceCodes: ['SHOP'], publicApplicationSurfaceCodes: [] }]);
            },
        },
    };
    const inspect = () => operation.reviewSurface(request);
    await assert.rejects(inspect(), denied);
    granted = original.permission;
    for (const patch of [{ secured: false }, { active: false }, { publicAccess: true }, { operation: 'other' },
        { permission: undefined }, { permission: '*' }, { permission: ['other'] }, { permissions: ['other'] },
        { authTokenTypes: ['service'] }, { accessGroups: ['employeeUserGroup'] }]) {
        routes.surface = { ...original, ...patch };
        await assert.rejects(inspect(), denied);
    }
    routes.surface = undefined;
    await assert.rejects(inspect(), denied);
    assert.equal(reads, 0);
    routes.surface = { ...original, permission: 'location.fixture.manage' };
    await assert.rejects(inspect(), denied);
    granted = routes.surface.permission;
    assert.equal((await inspect()).details.Access, 'Closed');
    duringRead = () => { routes.surface.permission = original.permission; };
    await assert.rejects(inspect(), denied);
    routes.surface = original;
    granted = original.permission;
    duringRead = () => { granted = ''; };
    await assert.rejects(inspect(), denied);
});
