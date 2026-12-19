/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');
const crypto = require('crypto');

/**
 * @module nSystem/test/runtimeConfigurationSchemaService
 * @description Verifies masked configuration DTOs and pre-persistence prerequisites using synthetic in-memory owners only.
 * @layer test
 * @owner system
 * @override Add project-specific cases in the contributing module’s test suite.
 */

const tenantPatches = [];
const savedRecords = [];
const publishedEvents = [];
let encryptionKey = crypto.createHash('sha256').update('runtime-config-test-key').digest('hex');

global.CONFIG = {
    get: function (key) {
        if (key === 'defaultErrorCodes') {
            return { NodicsError: 'ERR_SYS_00000' };
        }
        if (key === 'returnErrorStack') {
            return false;
        }
        if (key === 'defaultTenant') {
            return 'electronicsTenant';
        }
        if (key === 'runtimeConfigurationSchemas') {
            return {
                telegramExternalIdentity: {
                    ownerModule: 'profile',
                    label: 'Telegram external identity',
                    fields: [{
                        code: 'botToken',
                        type: 'string',
                        required: true,
                        sensitive: true,
                        path: ['credentials', 'telegram.bot.circa', 'value'],
                        pattern: '^\\d+:[^\\s]+$'
                    }, {
                        code: 'enabled',
                        type: 'boolean',
                        path: ['channel', 'enabled']
                    }]
                }
            };
        }
        if (key === 'runtimeConfiguration') {
            return {
                credentials: {
                    'telegram.bot.circa': {
                        value: '123456789:test-runtime-secret'
                    }
                }
            };
        }
        if (key === 'runtimeConfigurationSecurity') {
            return {
                encryptionKey: encryptionKey
            };
        }
        return undefined;
    },
    changeTenantProperties: function (configuration, tenant) {
        tenantPatches.push({ configuration, tenant });
    }
};

global.SERVICE = {
    DefaultRuntimeConfigurationValueService: {
        save: function (request) {
            savedRecords.push(request.model);
            return Promise.resolve({ code: 'SUC_SAVE_00000', result: request.model });
        },
        update: async function (request) {
            const index = savedRecords.findIndex(row => row.code === request.query.code && row.tenant === request.query.tenant &&
                row.revision === request.query.revision);
            if (index >= 0) savedRecords[index] = request.model;
            const count = index < 0 ? 0 : 1;
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: count, modifiedCount: count } };
        },
        get: function (request) {
            return Promise.resolve({
                code: 'SUC_FIND_00000', result: savedRecords.filter(record => record.code === request.query.code)
            });
        }
    },
    DefaultEventService: {
        publish: function (event) {
            publishedEvents.push(event);
            return Promise.resolve({ code: 'SUC_EVNT_00000' });
        }
    },
    DefaultStatusService: {
        get: function (code) {
            return { code: 500, message: 'Status message for ' + code };
        }
    }
};

global.UTILS = {
    extractFromError: function (error, message, defaultCode) {
        return {
            code: defaultCode,
            name: error.name,
            responseCode: global.SERVICE.DefaultStatusService.get(defaultCode).code,
            message: message ? error.message + ' : ' + message : error.message,
            stack: error.stack
        };
    },
    extractFromMessage: function (message, defaultCode) {
        return {
            code: defaultCode,
            responseCode: global.SERVICE.DefaultStatusService.get(defaultCode).code,
            message: message
        };
    }
};

global.CLASSES = {
    NodicsError: require('../../nCommon/src/lib/nodicsError')
};

const service = require('../src/service/config/defaultRuntimeConfigurationSchemaService');

(async function () {
    let list = await service.listSchemas({ tenant: 'electronicsTenant' });
    assert.strictEqual(list.data.length, 1);
    assert.strictEqual(list.data[0].fields[0].placeholderValue, undefined);
    assert.deepStrictEqual(list.data[0].secretPersistence, {
        required: true, ready: true, reason: 'READY'
    });

    let effective = await service.getEffectiveConfiguration({
        tenant: 'electronicsTenant',
        schemaCode: 'telegramExternalIdentity'
    });
    assert.strictEqual(effective.data.status, 'CONFIGURED');
    assert.strictEqual(effective.data.values.botToken.configured, true);
    assert.strictEqual(effective.data.values.botToken.value.includes('test-runtime-secret'), false);
    assert.strictEqual(effective.data.values.botToken.value, '12****et');
    assert.deepStrictEqual(effective.data.secretPersistence, list.data[0].secretPersistence);

    let invalid = await service.validateUpdate({
        schemaCode: 'telegramExternalIdentity',
        httpRequest: {
            body: {
                values: {
                    botToken: '123456789:test-plain-secret'
                }
            }
        }
    });
    assert.strictEqual(invalid.data.valid, false);
    assert.strictEqual(invalid.code, 'SUC_SYS_00000', 'completed validation must retain its structured field errors instead of reporting an owner outage');
    const unknownField = await service.validateUpdate({ schemaCode: 'telegramExternalIdentity', httpRequest: { body: { values: { unknownField: true } } } });
    assert.strictEqual(unknownField.code, 'SUC_SYS_00000');
    assert.strictEqual(unknownField.data.valid, false);
    assert(unknownField.data.errors.some(error => error.includes('Unknown runtime configuration field')));
    assert(invalid.data.errors.some(error => error.includes('Sensitive runtime configuration field')));

    let saved = await service.saveUpdate({
        tenant: 'electronicsTenant',
        schemaCode: 'telegramExternalIdentity',
        authData: { loginId: 'runtime-admin' },
        httpRequest: {
            body: {
                values: {
                    botToken: '987654321:test-updated-secret'
                }
            }
        }
    });
    assert.strictEqual(saved.code, 'SUC_SYS_00000');
    assert.strictEqual(saved.data.fields.botToken.value, '98****et');
    assert.strictEqual(saved.data.fields.botToken.encryptedValue, undefined);
    assert.strictEqual(savedRecords.length, 1);
    assert.notStrictEqual(savedRecords[0].fields.botToken.encryptedValue.value.includes('test-updated-secret'), true);
    assert.strictEqual(tenantPatches[0].tenant, 'electronicsTenant');
    assert.deepStrictEqual(tenantPatches[0].configuration.runtimeConfiguration.credentials['telegram.bot.circa'], {
        value: '987654321:test-updated-secret'
    });
    assert.strictEqual(publishedEvents[0].event, 'runtimeConfigurationChanged');
    assert.strictEqual(publishedEvents[0].data.schemaCode, 'telegramExternalIdentity');
    assert.strictEqual(Object.prototype.hasOwnProperty.call(publishedEvents[0].data, 'fields'), false);

    assert.equal(JSON.stringify(saved).includes('encryptedValue'), false);
    assert.equal(JSON.stringify(saved).includes('credentialReference'), false);
    const generated = SERVICE.DefaultRuntimeConfigurationValueService;
    const priorSave = generated.save, priorGet = generated.get;
    try {
        generated.get = async () => ({ code: 'SUC_FIND_00000', result: [] });
        for (const receipt of [{ code: 'SUC_UPD_00000' }, { code: 'SUC_SAVE_00000', failed: true },
            { code: 'SUC_SAVE_00000', result: { ...savedRecords[0], tenant: 'another' } }]) {
            generated.save = async () => receipt;
            const before = [tenantPatches.length, publishedEvents.length];
            await assert.rejects(service.saveUpdate({ tenant: 'electronicsTenant', schemaCode: 'telegramExternalIdentity',
                httpRequest: { body: { values: { botToken: '987654321:test-private-change' } } } }), /not acknowledged/);
            assert.deepEqual([tenantPatches.length, publishedEvents.length], before);
        }
        for (const reply of [{ code: 'SUC_UPD_00000', result: [] },
            { code: 'SUC_FIND_00000', result: [savedRecords[0]], total: 2 },
            { code: 'SUC_FIND_00000', result: [{ ...savedRecords[0], code: 'other' }] }]) {
            generated.get = async () => reply;
            await assert.rejects(service.reloadRuntimeConfigurationRecord({ tenant: 'electronicsTenant',
                data: { code: savedRecords[0].code } }), /Ambiguous|scope mismatch/);
        }
    } finally { generated.save = priorSave; generated.get = priorGet; }

    tenantPatches.length = 0;
    let reload = await service.reloadRuntimeConfigurationRecord({
        tenant: 'electronicsTenant',
        event: {
            data: {
                code: savedRecords[0].code
            }
        }
    });
    assert.strictEqual(reload, 'Runtime configuration reloaded: electronicsTenant:tenant:electronicsTenant:telegramExternalIdentity');
    assert.strictEqual(tenantPatches.length, 0, 'the original save already applied this exact revision');

    await assert.rejects(() => service.saveUpdate({
        tenant: 'electronicsTenant',
        schemaCode: 'telegramExternalIdentity',
        httpRequest: { body: { values: { botToken: 'not-a-telegram-token' } } }
    }), error => error.code === 'ERR_SYS_00002' && error.message.includes('pattern'));

    // A stale ready descriptor or caller-supplied readiness cannot authorize a secret write.
    const configuredKey = encryptionKey;
    const createRecord = service.createRuntimeConfigurationRecord;
    const counts = [savedRecords.length, tenantPatches.length, publishedEvents.length];
    encryptionKey = undefined;
    service.createRuntimeConfigurationRecord = function () {
        assert.fail('Missing-key validation must precede record construction and encryption');
    };
    try {
        const blocked = { required: true, ready: false, reason: 'ENCRYPTION_KEY_REQUIRED' };
        assert.deepStrictEqual((await service.listSchemas({})).data[0].secretPersistence, blocked);
        const descriptor = await service.getSchema({ schemaCode: 'telegramExternalIdentity' });
        assert.deepStrictEqual(descriptor.data.secretPersistence, blocked);
        const current = await service.getEffectiveConfiguration({ schemaCode: 'telegramExternalIdentity' });
        assert.strictEqual(current.data.status, 'CONFIGURED');
        assert.deepStrictEqual(current.data.secretPersistence, blocked);
        const request = {
            schemaCode: 'telegramExternalIdentity',
            httpRequest: {
                body: {
                    secretPersistence: { ready: true },
                    values: { botToken: '987654321:test-private-secret' }
                }
            }
        };
        const validation = await service.validateUpdate(request);
        assert.strictEqual(validation.code, 'ERR_SYS_00002');
        assert.deepStrictEqual(validation.data.secretPersistence, blocked);
        assert(validation.data.errors.some(error => error.includes('encryption key')));
        assert(validation.data.errors.some(error => error.includes('Sensitive runtime configuration field')));
        assert.strictEqual(JSON.stringify(validation).includes('test-private-secret'), false);
        assert.strictEqual(JSON.stringify(current).includes(configuredKey), false);
        await assert.rejects(
            () => service.saveUpdate(request),
            error => error.code === 'ERR_SYS_00002' && error.message.includes('encryption key')
        );
        assert.deepStrictEqual([savedRecords.length, tenantPatches.length, publishedEvents.length], counts);
    } finally {
        service.createRuntimeConfigurationRecord = createRecord;
    }

    const ordinaryRequest = {
        schemaCode: 'telegramExternalIdentity',
        httpRequest: { body: { values: { enabled: true } } }
    };
    const ordinary = await service.validateUpdate(ordinaryRequest);
    assert.strictEqual(ordinary.data.valid, true);
    assert.deepStrictEqual(ordinary.data.secretPersistence, {
        required: false, ready: true, reason: 'NOT_REQUIRED'
    });
    assert.strictEqual((await service.saveUpdate(ordinaryRequest)).data.fields.enabled.value, true);
    assert.deepStrictEqual(service.getSecretPersistenceReadiness({ fields: [] }), ordinary.data.secretPersistence);
    assert.strictEqual(service.validateValues(await service.resolveSchema('telegramExternalIdentity'), { unknown: true }).valid, false);
    encryptionKey = configuredKey;
    assert.strictEqual(service.getSecretPersistenceReadiness(await service.resolveSchema('telegramExternalIdentity')).ready, true);

    // Later layers retain one mergeable readiness owner; encryption remains independently guarded.
    const customized = Object.assign({}, service, {
        resolveEncryptionKey: function () { return undefined; }
    });
    const schema = await service.resolveSchema('telegramExternalIdentity');
    assert.strictEqual(customized.describeSchema('telegramExternalIdentity', schema).secretPersistence.ready, false);
    assert.strictEqual(customized.validateValues(
        schema,
        { botToken: '987654321:test-private-secret' },
        { allowSensitivePlainValue: true }
    ).valid, false);
    assert.throws(() => customized.encryptSensitiveValue('test-private-secret'), error => error.code === 'ERR_SYS_00002');

    // A fresh runtime must hydrate its declared credentials, not depend on a prior save event.
    const priorOwner = SERVICE.DefaultRuntimeConfigurationValueService;
    const priorNodics = global.NODICS;
    const record = service.createRuntimeConfigurationRecord({ tenant: 'electronicsTenant' },
        'telegramExternalIdentity', schema, { botToken: '987654321:restart-test-secret' });
    let records = [record], expectedCode = record.code;
    let reads = 0;
    global.NODICS = { getActiveTenants: () => ['electronicsTenant'] };
    SERVICE.DefaultRuntimeConfigurationValueService = {
        get: async request => {
            reads++;
            assert.equal(request.tenant, 'electronicsTenant');
            assert.equal(request.query.code, expectedCode);
            assert.deepStrictEqual(request.searchOptions, { pageSize: 2, pageNumber: 1 });
            return { code: 'SUC_FIND_00000', result: records };
        }
    };
    try {
        const before = tenantPatches.length;
        const events = publishedEvents.length;
        await service.restorePersistedConfiguration();
        assert.equal(reads, 1);
        assert.equal(tenantPatches.length, before + 1);
        assert.equal(tenantPatches.at(-1).configuration.runtimeConfiguration.credentials['telegram.bot.circa'].value,
            '987654321:restart-test-secret');
        assert.equal(publishedEvents.length, events);
        records = [];
        await service.restorePersistedConfiguration();
        records = [{ ...record, active: false }];
        await service.restorePersistedConfiguration();
        assert.equal(tenantPatches.length, before + 1);
        for (const changes of [{ tenant: 'another' }, { ownerModule: 'another' },
            { schemaCode: 'another' }, { scope: { level: 'enterprise', code: 'another' } }]) {
            records = [{ ...record, ...changes }];
            await assert.rejects(() => service.restorePersistedConfiguration(), /scope mismatch/);
        }
        records = [{ ...record, fields: { ...record.fields, botToken: { sensitive: false, value: 'test-clear' } } }];
        await assert.rejects(service.restorePersistedConfiguration(), /protection/);
        const scoped = service.createRuntimeConfigurationRecord({ tenant: 'electronicsTenant',
            httpRequest: { body: { scopeLevel: 'application', scopeCode: 'syntheticApp' } } },
            'telegramExternalIdentity', schema, { botToken: '987654321:test-scope-secret' });
        expectedCode = scoped.code;
        records = [scoped];
        await service.reloadRuntimeConfigurationRecord({ tenant: 'electronicsTenant', data: { code: scoped.code } });
        assert.equal(tenantPatches.length, before + 1);
        expectedCode = record.code;
        records = [record, record];
        await assert.rejects(() => service.restorePersistedConfiguration(), /Ambiguous/);
        records = [record];
        encryptionKey = undefined;
        await assert.rejects(() => service.restorePersistedConfiguration(), /encryption key/);
        encryptionKey = configuredKey;
        delete SERVICE.DefaultRuntimeConfigurationValueService;
        assert.equal(await service.restorePersistedConfiguration(), true);
    } finally {
        SERVICE.DefaultRuntimeConfigurationValueService = priorOwner;
        global.NODICS = priorNodics;
        encryptionKey = configuredKey;
    }

    // Separate requests may change different fields in the same scope.
    const existing = { ...savedRecords[0], fields: { ...savedRecords[0].fields } };
    const other = { ...existing, fields: { feature: { sensitive: false, value: true } }, revision: 'scope-next' };
    const owner = SERVICE.DefaultRuntimeConfigurationValueService;
    const originalGet = owner.get, originalUpdate = owner.update;
    try {
        owner.get = async () => ({ code: 'SUC_FIND_00000', result: [existing] });
        owner.update = async request => {
            assert.equal(request.query.revision, existing.revision);
            assert.equal(request.query.tenant, existing.tenant);
            assert.equal(request.options.upsert, false);
            assert.deepEqual(request.model.fields.botToken, existing.fields.botToken);
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
        };
        await service.persistRuntimeConfigurationRecord({ tenant: existing.tenant }, other);
        assert.equal(other.fields.feature.value, true);
        owner.update = async () => ({ code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 0, modifiedCount: 0 } });
        await assert.rejects(service.persistRuntimeConfigurationRecord({ tenant: existing.tenant }, other), /reload before retrying/);
    } finally {
        owner.get = originalGet;
        if (originalUpdate) owner.update = originalUpdate;
        else delete owner.update;
    }

    const lifecycle = require('../nodics');
    const priorPropertyOwner = SERVICE.DefaultRuntimePropertyPersistenceService;
    const priorSchemaOwner = SERVICE.DefaultRuntimeConfigurationSchemaService;
    const order = [];
    try {
        SERVICE.DefaultRuntimePropertyPersistenceService = { restore: async () => order.push('properties') };
        SERVICE.DefaultRuntimeConfigurationSchemaService = { restorePersistedConfiguration: async () => order.push('schemas') };
        assert.equal(await lifecycle.postInit(), true);
        assert.deepEqual(order, ['properties', 'schemas']);
        SERVICE.DefaultRuntimeConfigurationSchemaService.restorePersistedConfiguration = async () => { throw Error('fixture restore refused'); };
        await assert.rejects(() => lifecycle.postInit(), /fixture restore refused/);
    } finally {
        SERVICE.DefaultRuntimePropertyPersistenceService = priorPropertyOwner;
        SERVICE.DefaultRuntimeConfigurationSchemaService = priorSchemaOwner;
    }

    await assertProfileCredentialSelection();
    console.log('Runtime configuration schema service contract validated');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});

async function assertProfileCredentialSelection() {
    const profile = require("../../../../nodics.platform/modules/profile/config/properties");
    const externalIdentity = require("../../../../nodics.platform/modules/profile/src/service/identity/defaultExternalIdentityService");
    const schemaCode = "telegramExternalIdentity";
    const schema = profile.runtimeConfigurationSchemas[schemaCode];
    const previousGet = CONFIG.get;
    const previousOwner = SERVICE.DefaultExternalIdentityService;
    const previousEnrollment = SERVICE.DefaultExternalApplicationEnrollmentService;
    try {
        const applications = {};
        SERVICE.DefaultExternalIdentityService = externalIdentity;
        CONFIG.get = (key, tenant) => key === "profileExternalIdentity" ? { applications } : previousGet(key, tenant);
        const resolve = (definition = schema) => service.resolveSchemaCredentials(schemaCode, definition);
        assert.equal((await resolve()).fields[0].credentialReference, "telegram.bot.identity");
        applications.first = { enabled: true, provider: "TELEGRAM", enterpriseCode: "business", credentialReference: "telegram.approved" };
        const selected = await resolve();
        const field = selected.fields[0];
        const slot = ["credentials", "telegram.approved", "value"];
        assert.deepEqual(service.resolveFieldPath(field), slot);
        assert.equal(field.sensitive, true);
        const sources = [{ root: "secureConfiguration", path: slot }];
        const customSources = await resolve({ ...schema, fields: [{ ...schema.fields[0], sources }] });
        assert.deepEqual(service.resolveFieldPath(customSources.fields[0]), slot);
        assert.deepEqual(customSources.fields[0].sources, sources);
        const stored = service.createFieldRecord(field, "123456789:inert-source-check");
        assert.equal(stored.credentialReference, "telegram.approved");
        const record = { tenant: "electronicsTenant", fields: { botToken: stored } };
        assert.equal(service.createEffectiveRuntimePatch(record, selected).credentials[slot[1]].value, "123456789:inert-source-check");
        applications.second = { ...applications.first, credentialReference: "telegram.other" };
        await assert.rejects(() => resolve(), /explicit application slot/);
        const explicit = { ...schema, fields: [{ ...schema.fields[0], credentialReference: "telegram.other" }] };
        const explicitSchema = await resolve(explicit);
        assert.equal(explicitSchema.fields[0].credentialReference, "telegram.other");
        assert.throws(() => service.createEffectiveRuntimePatch(record, explicitSchema), /Stored runtime credential slot changed/);
        SERVICE.DefaultExternalApplicationEnrollmentService = {
            resolveTelegramCredentialReference: async (tenant, options) => {
                assert.equal(tenant, "electronicsTenant");
                assert.equal(options.selectedReference, "telegram.approved");
                return undefined;
            }
        };
        const restored = await service.resolveSchemaCredentials(schemaCode, schema, record.tenant, { record });
        assert.equal(restored.fields[0].credentialReference, "telegram.approved");
        assert.equal(service.createEffectiveRuntimePatch(record, restored).credentials[slot[1]].value, "123456789:inert-source-check");
        delete stored.credentialReference;
        assert.equal(service.createEffectiveRuntimePatch(record, selected).credentials[slot[1]].value, "123456789:inert-source-check");
        assert.equal(schema.fields[0].credentialReference, undefined);
    } finally {
        CONFIG.get = previousGet;
        if (previousEnrollment === undefined) delete SERVICE.DefaultExternalApplicationEnrollmentService;
        else SERVICE.DefaultExternalApplicationEnrollmentService = previousEnrollment;
        if (previousOwner === undefined) delete SERVICE.DefaultExternalIdentityService;
        else SERVICE.DefaultExternalIdentityService = previousOwner;
    }
}
