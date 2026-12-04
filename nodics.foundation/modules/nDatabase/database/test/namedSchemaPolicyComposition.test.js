/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module database/test/namedSchemaPolicyComposition
 * @description Verifies named schema policies compose through layered
 * configuration, materialize the existing access/ownership contract, allow
 * extension and removal, preserve explicit schema overrides, and fail closed
 * for unknown policy names.
 * @layer test
 * @owner database
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the database owner checks.
 */

const assert = require('assert');

let schemaPolicies = {
    profile: {
        customerOwned: {
            accessGroups: {
                adminGroup: 10,
                customerUserGroup: 10,
                partnerSupportUserGroup: 2
            },
            ownership: {
                enabled: true,
                ownerProperty: 'ownerId',
                bypassGroups: {
                    adminGroup: true,
                    partnerAdminUserGroup: true,
                    removedLegacyGroup: false
                },
                subjectGroups: {
                    customerUserGroup: true
                },
                principalTypes: {
                    customer: true
                }
            }
        }
    }
};

global.CONFIG = {
    get: key => key === 'schemaPolicies' ? schemaPolicies : undefined
};
global.CLASSES = {
    NodicsError: class NodicsError extends Error {
        constructor(code, message) {
            super(message || code);
            this.code = code;
        }
    }
};

const service = require('../src/service/schema/defaultDatabaseSchemaHandlerService');

let schemas = service.applyNamedSchemaPolicies('profile', {
    address: {
        schemaPolicies: ['customerOwned'],
        accessGroups: {
            addressSpecialistUserGroup: 3
        },
        definition: {}
    }
});

assert.deepStrictEqual(schemas.address.accessGroups, {
    adminGroup: 10,
    customerUserGroup: 10,
    partnerSupportUserGroup: 2,
    addressSpecialistUserGroup: 3
});
assert.deepStrictEqual(schemas.address.ownership.bypassGroups,
    ['adminGroup', 'partnerAdminUserGroup']);
assert.deepStrictEqual(schemas.address.ownership.subjectGroups, ['customerUserGroup']);
assert.deepStrictEqual(schemas.address.ownership.principalTypes, ['customer']);
assert.deepStrictEqual(schemaPolicies.profile.customerOwned.ownership.bypassGroups, {
    adminGroup: true,
    partnerAdminUserGroup: true,
    removedLegacyGroup: false
}, 'materialization must not mutate layered configuration');

assert.throws(() => service.applyNamedSchemaPolicies('profile', {
    invalid: {
        schemaPolicies: ['missingPolicy']
    }
}), error => error.code === 'ERR_DBS_00003');

// Only explicitly registered configuration may select a named policy.
schemaPolicies.profile = Object.assign(Object.create({ parentPolicy: { accessGroups: { reader: 1 } } }),
    { typedPolicy: ['reader'] });
for (const policy of ['parentPolicy', 'typedPolicy', { name: 'customerOwned' }]) {
    assert.throws(() => service.applyNamedSchemaPolicies('profile', { sample: { schemaPolicies: [policy] } }),
        error => error.code === 'ERR_DBS_00003');
}
console.log('Named schema policy composition validated');

require('node:test')('runtime activation commits the same governed inheritance as cold startup, atomically', async () => {
    const loader = require('../../../nConfig/src/service/defaultFilesLoaderService');
    loader.LOG = { warn() {}, debug() {} };
    service.LOG = { debug() {} };
    const policy = { profile: { customerOwned: { accessGroups: { adminGroup: 10 } } } };
    global.CONFIG = { get: key => key === 'schemaPolicies' ? policy : undefined };
    const owners = { profile: {}, peer: {}, retired: {} };
    let raw = {
        default: { base: { model: false, definition: { code: { type: 'string', required: true } } } },
        profile: { address: { super: 'base', schemaPolicies: ['customerOwned'],
            definition: { previous: { type: 'string' }, keep: { type: 'int' } } },
            office: { super: 'address', definition: { active: { type: 'bool' } } } },
        peer: { view: { super: 'base', definition: { title: { type: 'string' } } } }
    };
    global.NODICS = { getModules: () => owners, isModuleActive: name => name !== 'retired' };
    global.SERVICE = { DefaultFilesLoaderService: loader, DefaultDatabaseConfigurationService: {
        getRawSchema: () => raw, setRawSchema: value => { raw = value; }
    } };
    await service.buildDatabaseSchema(raw);
    const installed = owners.profile.rawSchema.address;
    const providerOptions = { tenantA: { marker: 7 } };
    installed.schemaOptions = providerOptions;
    const previous = structuredClone(raw), previousOwner = structuredClone(owners.profile.rawSchema);
    for (const input of [
        { moduleName: 'profile', code: 'bad', super: 'missing' },
        { moduleName: 'profile', code: 'address', super: 'office' },
        { moduleName: 'profile', code: 'address', schemaPolicies: ['missing'] },
        { moduleName: 'profile', code: 'bad', transaction: { enabled: true, sideEffects: 'unknown' } },
        { moduleName: 'default', code: 'base', super: 'missing' }
    ]) {
        await assert.rejects(service.buildRuntimeSchema(input));
        assert.deepStrictEqual(raw, previous);
        assert.deepStrictEqual(owners.profile.rawSchema, previousOwner);
        assert.strictEqual(owners.profile.rawSchema.address, installed);
        assert.strictEqual(owners.retired.rawSchema, undefined);
    }
    await service.buildRuntimeSchema({ moduleName: 'profile', code: 'address',
        $override: { mode: 'merge', removeProperties: ['previous'] },
        definition: { current: { type: 'string' } } });
    assert.strictEqual(owners.profile.rawSchema.address, installed);
    assert.strictEqual(installed.schemaOptions, providerOptions);
    for (const model of [installed, owners.profile.rawSchema.office]) {
        assert.ok(model.definition.current && model.definition.keep && model.definition.code);
        assert.strictEqual(model.definition.previous, undefined);
        assert.ok(model.accessGroups);
    }
    await service.buildRuntimeSchema({ moduleName: 'default', code: 'base', definition: { receipt: { type: 'string' } } });
    for (const m of [owners.profile.rawSchema.office, owners.peer.rawSchema.view]) assert.ok(m.definition.receipt);
    assert.strictEqual(owners.profile.rawSchema.default, undefined);
    assert.strictEqual(owners.peer.rawSchema.default, undefined);
    assert.strictEqual(owners.retired.rawSchema, undefined);
});

require('node:test')('deactivation restores authored and inherited definitions and retires only affected tenant model handles', async () => {
    const loader = require('../../../nConfig/src/service/defaultFilesLoaderService');
    const handlers = require('../src/service/model/defaultDatabaseModelHandlerService');
    const pipeline = { ...require('../../../nDynamo/src/service/pipeline/defaultSchemaDeActivatedPipelineService'), LOG: { debug() {} } };
    const source = { default: { base: { model: false, definition: { id: { type: 'string' } } } },
        profile: { address: { super: 'base', tenants: ['north'], model: true, definition: { label: { type: 'string' } } },
            delivery: { super: 'address', definition: { room: { type: 'string' } } } },
        peer: { view: { super: 'base', definition: { title: { type: 'string' } } } } };
    const owners = { profile: {}, peer: {} }, db = { master: {} };
    let raw = structuredClone(source);
    const local = { ...service, LOG: { debug() {} } };
    const previous = Object.fromEntries(['NODICS','CONFIG','SERVICE','UTILS'].map(k => [k,Object.getOwnPropertyDescriptor(global,k)]));
    const built = [];
    try {
        global.NODICS = { getModule: name => owners[name], getModules: () => owners,
            isModuleActive: name => Object.hasOwn(owners, name), getActiveTenants: () => ['north','south'] };
        global.CONFIG = { get: () => undefined };
        global.UTILS = { createModelName: name => name + 'Model' };
        global.SERVICE = { DefaultFilesLoaderService: { ...loader, loadSchemaFiles: () => structuredClone(source) },
            DefaultDatabaseConfigurationService: { getRawSchema: () => raw, setRawSchema: value => { raw = value; }, getTenantDatabase: () => db },
            DefaultDatabaseSchemaHandlerService: local, DefaultDatabaseModelHandlerService: { ...handlers,
                buildModel: async input => {
                    assert.equal(input.dataBase, db);
                    const models = input.moduleObject.models[input.tntCode];
                    models.master = { [input.modelName]: { owner: input.moduleName, tenant: input.tntCode } };
                    built.push([input.moduleName, input.schemaName, input.tntCode]);
                } } };
        await local.buildDatabaseSchema(raw);
        const first = owners.profile.rawSchema.address, peer = owners.peer.rawSchema.view;
        const marker = { north: { option: 1 } };
        first.schemaOptions = marker;
        owners.profile.models = Object.fromEntries(['north','south'].map(t => [t,
            { master: { addressModel: {}, deliveryModel: {}, popUpModel: {}, other: {} }, test: { addressModel: {}, popUpModel: {}, other: {} } }]));
        const overlay = { moduleName: 'profile',code: 'address',definition: { extension: { type: 'string' } } };
        await local.buildRuntimeSchema(overlay);
        assert.ok(owners.profile.rawSchema.delivery.definition.extension);
        const run = async input => {
            const request = { runtimeSchema: { ...input, active:false } }, received = [];
            const process = { nextSuccess: () => received.push('next'), error: (r,s,e) => { throw e; } };
            await pipeline.deactivateRawSchema(request,{},process); await pipeline.removeModels(request,{},process);
            assert.deepEqual(received,['next','next']); return request.affectedSchemas;
        };
        const affected = await run(overlay);
        assert.strictEqual(owners.profile.rawSchema.address, first, 'deactivation must retain the authored schema');
        assert.deepEqual(affected.map(item => item.schemaName).sort(), ['address', 'delivery']);
        assert.deepEqual(owners.profile.models.north.master.addressModel, { owner: 'profile', tenant: 'north' });
        assert.strictEqual(owners.profile.models.north.test.addressModel, undefined);
        assert.equal(first.schemaOptions, marker);
        assert.equal(first.definition.extension,undefined); assert.equal(owners.profile.rawSchema.delivery.definition.extension,undefined);
        assert.deepEqual(raw.profile.address,source.profile.address); assert.equal(owners.peer.rawSchema.view,peer);
        assert.deepEqual(built,[['profile','address','north'],['profile','delivery','north']]);
        assert.ok(owners.profile.models.south.master.other); assert.equal(owners.profile.models.south.master.addressModel,undefined);
        assert.equal(owners.profile.models.south.test.addressModel,undefined);
        await local.buildRuntimeSchema({moduleName:'profile',code:'popUp',model:true,definition:{extra:{type:'string'}}});
        await run({moduleName:'profile',code:'popUp'}); await run({moduleName:'profile',code:'popUp'});
        assert.equal(owners.profile.rawSchema.popUp,undefined);
        for(const t of ['north','south']) for(const channel of ['master','test']) {
            assert.equal(owners.profile.models[t][channel].popUpModel,undefined);assert.ok(owners.profile.models[t][channel].other);
        }
        await local.buildRuntimeSchema({moduleName:'default',code:'base',definition:{overlay:{type:'string'}}});
        assert.ok(peer.definition.overlay);
        await run({ moduleName: 'default', code: 'base' });
        assert.equal(peer.definition.overlay, undefined);

        const manager = SERVICE.DefaultDatabaseModelHandlerService;
        const build = manager.buildModel;
        const refusal = new Error('test channel unavailable');
        manager.buildModel = async function (input) {
            await build(input);
            throw refusal;
        };
        await assert.rejects(() => run(overlay), error => error === refusal);
        assert.equal(owners.profile.models.north.master.addressModel, undefined);
        assert.equal(owners.profile.models.north.master.deliveryModel, undefined);
        assert.ok(owners.profile.models.north.master.other);
        manager.buildModel = build;
        await run(overlay);
        assert.equal(owners.profile.models.north.master.addressModel.tenant, 'north');
    } finally { for (const [k,v] of Object.entries(previous)) { if (v) Object.defineProperty(global,k,v); else delete global[k]; } }
});
