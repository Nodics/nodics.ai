/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module pricing/test/pricingPolicyProvider
 * @description Exercises real owner provider orchestration against managed-CAS persistence doubles, not
 *   installed database qualification.
 * @layer test
 * @owner pricing
 * @override Extend the pricing test fixtures and expectations when this owner contract changes.
 */
'use strict';
const test = require('node:test');

test('approved Store selections isolate retained policies and reject changes before returning reads', async () => {
    const f = setup();
    const stores = { 'store-a': ['root-a'], 'store-b': ['root-b'] };
    let revision = 1;
    installDeliveryResolver(async ({ storeCode }) => stores[storeCode] ?
        { adopted: true, selected: true, rootCodes: [...stores[storeCode]], revision } : { adopted: true, selected: false });
    const roots = [];
    f.target.readActivated = async publication => { roots.push(publication.rootCode); return []; };
    const selected = { ...request, storeCode: 'store-a' };
    assert.deepEqual(await f.target.deliveryRoots(selected), ['root-a']);
    await f.target.readConfigured(selected);
    assert.deepEqual(roots, ['root-a']);
    const result = await f.target.deliveryRoots(selected);
    result.push('foreign');
    assert.deepEqual(stores['store-a'], ['root-a']);
    assert.deepEqual(await f.target.deliveryRoots({ ...request, storeCode: 'store-b' }), ['root-b']);
    stores['store-a'] = [];
    await assert.rejects(f.target.readConfigured(selected), /delivery roots/);
    assert.deepEqual(roots, ['root-a']);
    stores['store-a'] = ['root-a'];
    await assert.rejects(f.target.readConfigured({ ...request, storeCode: 'foreign' }), /delivery roots/);
    f.target.readActivated = async () => { revision++; return []; };
    await assert.rejects(f.target.readConfigured(selected), /policy changed/);
});

test('Store approval admits published delivery and preserves the ordinary path before adoption', async () => {
    const f = setup();
    let adopted = true;
    f.target.publicationSettings = () => ({ runtimeRole: 'ONLINE',
        delivery: { enabled: false } });
    installDeliveryResolver(async ({ storeCode }) => !adopted ? { adopted: false } :
        storeCode === 'qualification-store' ? { adopted: true, selected: true, rootCodes: ['qualified-root'], revision: 1 } :
        { adopted: true, selected: false });
    const selected = { ...request, storeCode: 'qualification-store' };
    assert.equal(await f.target.deliveryEnabled(selected), true);
    assert.equal(await f.target.deliveryEnabled({ ...request, storeCode: 'real-store' }), false);
    assert.deepEqual(await f.target.deliveryRoots(selected), ['qualified-root']);
    await assert.rejects(f.target.readConfigured({ ...request, storeCode: 'real-store' }), /delivery roots/);
    adopted = false;
    f.target.publicationSettings = () => ({ runtimeRole: 'ONLINE', delivery: { enabled: true, rootCodes: ['qualified-root'] } });
    assert.equal(await f.target.deliveryEnabled(selected), false);
    await assert.rejects(f.target.deliveryRoots(selected), /delivery roots/);
    SERVICE.DefaultPublicationDeliverySelectionService.resolve = async () => { throw new Error('Revoked Store'); };
    await assert.rejects(f.target.deliveryEnabled(selected), /Revoked Store/);
    delete SERVICE.DefaultPublicationDeliverySelectionService;
    await assert.rejects(f.target.deliveryEnabled(selected), /selection owner/);
    SERVICE.DefaultModuleService.isLocalModuleActive = name => name === 'pricing';
    assert.equal(await f.target.deliveryEnabled(selected), false);
});

test('source grants legacy recovery only for the selected pinned first activation', async () => {
    const f = setup(), publication = await f.publication();
    publication.tenantCode = request.tenant; publication.enterpriseCode = request.enterpriseCode;
    const command = { operation: 'activate', publicationCode: publication.code, sourceVersion: publication.sourceVersion,
        rootType: publication.rootType, rootCode: publication.rootCode, operationKey: publication.activationOperation.key,
        targetVersion: publication.sourceVersion, expectedVersion: null, expectedRevision: 0 };
    const selection = { tenant: request.tenant, enterpriseCode: request.enterpriseCode,
        publicationCode: publication.code, sourceVersion: publication.sourceVersion, rootType: publication.rootType,
        rootCode: publication.rootCode, operationKey: command.operationKey,
        reason: 'Reviewed defect', approvedBy: 'operator', approvalReference: 'review-001' };
    const caller = publicationCallerFixture(f), incoming = { ...request, authData: caller };
    global.SERVICE.DefaultServiceTokenService = { requireRuntimePrincipal: () => caller };
    global.SERVICE.DefaultIdentityGovernanceService = { getSystemAuthData: () => ({ isSystem: true }) };
    global.SERVICE.DefaultPublicationLifecycleService = { getRepository: () => ({ get: async () => publication }) };
    assert.equal((await f.source.authorizeTarget(command, incoming)).legacyCasRecovery, undefined);
    const sourceSettings = f.source.publicationSettings();
    f.source.publicationSettings = () => ({ ...sourceSettings,
        legacyCasRecovery: { enabled: true, operations: [selection] } });
    assert.deepEqual((await f.source.authorizeTarget(command, incoming)).legacyCasRecovery, selection);
    for (const state of ['FAILED', 'ONLINE']) {
        publication.state = state;
        assert.equal((await f.source.authorizeTarget(command, incoming)).legacyCasRecovery, undefined);
    }
    publication.state = 'ACTIVATING';
    selection.enterpriseCode = 'foreign';
    assert.equal((await f.source.authorizeTarget(command, incoming)).legacyCasRecovery, undefined);
    selection.enterpriseCode = request.enterpriseCode;
    await assert.rejects(f.source.authorizeTarget({ ...command, expectedRevision: 1 }, incoming), /precondition/);
    delete selection.approvalReference;
    await assert.rejects(f.source.authorizeTarget(command, incoming), /Reviewed/);
});

test('reviewed pre-fix recovery uses actual vService managed CAS and retains receipt checks', async () => {
    const concurrency = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultModelConcurrencyService');
    const updater = Object.assign(
        {},
        require('../../../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/update/defaultModelsUpdateInitializerService'),
        require('../../../../../../nodics.foundation/modules/nService/vService/src/service/procs/update/defaultModelsUpdateInitializerService'),
    );
    for (const scenario of ['success', 'lost-response', 'receipt-loss', 'disabled', 'foreign-proof', 'wrong-pointer', 'competing-history']) {
        const f = setup(), pub = await f.publication();
        await f.source.activate(pub, request);
        const pointer = [...f.targetStore.pointer.rows.values()][0], receipt = [...f.targetStore.receipt.rows.values()][0];
        pointer.revision = 0; receipt.revision = 0; receipt.expectedRevision = 0; receipt.applied = false;
        const selection = { tenant: request.tenant, enterpriseCode: request.enterpriseCode,
            publicationCode: pub.code, operationKey: pub.activationOperation.key, sourceVersion: pub.sourceVersion,
            rootType: pub.rootType, rootCode: pub.rootCode, reason: 'Reviewed pre-fix state',
            approvedBy: 'operator', approvalReference: 'review-001' };
        f.target.publicationSettings = () => ({ runtimeRole: 'ONLINE',
            legacyCasRecovery: { enabled: scenario !== 'disabled', operations: [selection] } });
        global.SERVICE.DefaultModelConcurrencyService = concurrency;
        global.CLASSES = { NodicsError: class extends Error {} };
        const models = {};
        for (const kind of ['pointer', 'receipt']) {
            const target = f.targetStore[kind], name = 'pricingPolicy' + kind[0].toUpperCase() + kind.slice(1);
            const schemaModel = { rawSchema: schemas[name], versioned: false, primaryKey: 'code',
                getItems: input => target.get(input),
                updateItems: () => { throw new Error('unmanaged writer used'); },
                compareAndSetItem: async input => {
                    const current = target.rows.get(input.query.code);
                    if (!current || Object.entries(input.query).some(([key,value]) => current[key] !== value)) return null;
                    const saved = { ...current, ...structuredClone(input.model) };
                    target.rows.set(saved.code, saved);
                    if (kind === 'pointer' && scenario === 'lost-response') throw new Error('response lost');
                    return saved;
                } };
            models[name] = schemaModel;
            target.update = input => {
                assert.equal(Object.hasOwn(input.model, 'revision'), false, 'owner must not write counters');
                return new Promise((resolve,reject) => {
                    const response = {};
                    updater.executeQuery.call({ ...updater, LOG: { debug() {}, error() {} } }, { ...input, schemaModel }, response,
                        { nextSuccess: () => resolve(response.success), error: (_q,_r,error) => reject(error.error || error) });
                });
            };
        }
        global.NODICS.getModels = () => models;
        const context = { ...request, legacyCasRecoveryAuthorization: structuredClone(selection) };
        if (scenario === 'foreign-proof') context.legacyCasRecoveryAuthorization.enterpriseCode = 'foreign';
        if (scenario === 'wrong-pointer') pointer.version = 'foreign';
        if (scenario === 'competing-history') f.targetStore.receipt.rows.set('other', { ...receipt, code: 'other' });
        const command = { publication: pub, operationKey: pub.activationOperation.key, targetVersion: pub.sourceVersion,
            expectedVersion: null, expectedRevision: 0 };
        const before = structuredClone([...f.targetStore.pointer.rows.values()]);
        if (!['success', 'lost-response', 'receipt-loss'].includes(scenario)) {
            await assert.rejects(f.target.switchTarget(command, context), /committed|evidence mismatch|competing history/);
            assert.deepEqual([...f.targetStore.pointer.rows.values()], before);
            continue;
        }
        if (scenario === 'receipt-loss') {
            const update = f.targetStore.receipt.update;
            f.targetStore.receipt.update = async () => { throw new Error('receipt response unavailable'); };
            await assert.rejects(f.target.switchTarget(command, context), /receipt response unavailable/);
            assert.equal([...f.targetStore.pointer.rows.values()][0].revision, 1);
            f.targetStore.receipt.update = update;
        }
        const result = await f.target.switchTarget(command, context);
        assert.equal(result.receipt.code, receipt.code);
        assert.equal(result.receipt.applied, true);
        assert.equal(result.receipt.previousOnlineVersion, null);
        assert.equal(result.receipt.revision, 1);
        const repaired = [...f.targetStore.pointer.rows.values()][0];
        assert.equal(repaired.revision, 1);
        assert.equal(repaired.version, pub.sourceVersion);
        assert.equal(repaired.legacyCasRecovery.priorPointerRevision, 0);
        assert.equal(repaired.legacyCasRecovery.approvalReference, 'review-001');
        assert.equal((await f.target.switchTarget(command, context)).receipt.code, receipt.code);
        assert.equal((await f.target.reconcileTarget(pub, command.operationKey, request)).receipt.applied, true);
        repaired.revision = 3;
        await assert.rejects(f.target.switchTarget(command, context), /superseded conflict/);
    }
});

test('owner compiled Mongo validators require absent strings while receipts expose null lineage', async () => {
    const f = setup(), publication = await f.publication();
    const handler = require('../../../../../../nodics.foundation/modules/nDatabase/mongodb/src/service/model/defaultMongodbDatabaseModelHandlerService');
    global.UTILS.isBlank = value => value == null || typeof value === 'object' && !Object.keys(value).length;
    const checks = {};
    for (const kind of ['pointer', 'receipt']) {
        const name = 'pricingPolicy' + kind[0].toUpperCase() + kind.slice(1);
        const schema = structuredClone(schemas[name]);
        await handler.prepareDatabaseOptions({ schemaName: name, tntCode: request.tenant,
            moduleObject: { rawSchema: { [name]: schema } },
            dataBase: { master: { getOptions: () => ({ schemaProperties: {} }) } } });
        const compiled = schema.schemaOptions[request.tenant].options.validator.$jsonSchema;
        // Exercise the actual owner/compiler required and string constraints at the store boundary.
        const check = model => {
            for (const key of compiled.required) assert.notEqual(model[key], undefined, key + ' required');
            for (const [key, field] of Object.entries(compiled.properties)) {
                if (field.bsonType === 'string' && Object.hasOwn(model, key)) {
                    assert.equal(typeof model[key], 'string', key + ' must be a string when present');
                }
            }
        };
        checks[kind] = check;
        const target = f.targetStore[kind], save = target.save, update = target.update;
        target.save = async input => { check(input.model); return save.call(target, input); };
        target.update = async input => {
            check({ ...target.rows.get(input.query.code), ...input.model });
            return update.call(target, input);
        };
        for (const field of kind === 'pointer' ? ['version', 'receiptCode'] : ['previousOnlineVersion']) {
            assert.equal(compiled.properties[field].bsonType, 'string');
            assert.equal(compiled.required.includes(field), false);
        }
    }
    const saveReceipt = f.targetStore.receipt.save;
    f.targetStore.receipt.save = async () => { throw new Error('interrupted before receipt'); };
    await assert.rejects(f.source.activate(publication, request), /interrupted before receipt/);
    const emptyPointer = [...f.targetStore.pointer.rows.values()][0];
    assert.equal(Object.hasOwn(emptyPointer, 'version'), false);
    assert.equal(Object.hasOwn(emptyPointer, 'receiptCode'), false);
    assert.deepEqual(await f.source.getOnlineVersion(publication, request), { version: null, revision: 1 });
    assert.throws(() => checks.pointer({ ...emptyPointer, version: null }), /must be a string/);
    assert.throws(() => checks.pointer({ ...emptyPointer, receiptCode: null }), /must be a string/);
    f.targetStore.receipt.save = saveReceipt;
    const first = await f.source.activate(publication, request);
    assert.equal(first.receipt.previousOnlineVersion, null);
    const stored = [...f.targetStore.receipt.rows.values()][0];
    assert.equal(Object.hasOwn(stored, 'previousOnlineVersion'), false);
    assert.throws(() => checks.receipt({ ...stored, previousOnlineVersion: null }), /must be a string/);
    assert.equal((await f.source.activate(publication, request)).receipt.previousOnlineVersion, null);
    assert.equal((await f.source.reconcile(publication, request)).receipt.previousOnlineVersion, null);
    for (const service of Object.values(global.SERVICE)) for (const value of service.rows.values()) {
        value.versionId = 1; value.revision = 2; value.status = 'ARCHIVED';
    }
    f.input.references.forEach(ref => { ref.versionId = 1; });
    const second = await f.publication('second-schema-checked');
    assert.equal((await f.source.activate(second, request)).receipt.previousOnlineVersion, first.version);
    const rollback = { ...second, state: 'ROLLING_BACK', revision: 9, targetVersion: second.sourceVersion };
    assert.equal((await f.source.rollback(rollback, first.version, request)).receipt.previousOnlineVersion, second.sourceVersion);
    assert.equal((await f.source.rollback(rollback, first.version, request)).receipt.previousOnlineVersion, second.sourceVersion);
});

test('await-boundary caller mutations cannot replace the authorized execution snapshot', async () => {
    for (const drift of ['body', 'authority']) for (const operation of ['prepare', 'activate', 'reconcile']) {
        const f = setup(), publication = await f.publication();
        const release = await f.source.getVersion(publication, request);
        const controller = require('../src/controller/defaultPricingPublicationTargetController');
        const authData = publicationCallerFixture(f, { principalId: 'verified' });
        const body = { publication, release, targetVersion: release.code,
            operationKey: publication.activationOperation.key, expectedVersion: null, expectedRevision: 0 };
        const expected = structuredClone(body);
        let enter, resume, executed;
        const entered = new Promise(resolve => { enter = resolve; });
        const pending = new Promise(resolve => { resume = resolve; });
        global.SERVICE.DefaultPricingPublicationService = f.target;
        global.SERVICE.DefaultServiceTokenService = { requireRuntimePrincipal: () => authData };
        global.SERVICE.DefaultIdentityGovernanceService = { getSystemAuthData: () => ({ isSystem: true, userGroups: ['configured-system'], permissions: [] }) };
        global.SERVICE.DefaultPricingPublicationTransportService = { authorizeTarget: async (command, context) => {
            assert.equal(context.authData, authData);
            const fingerprint = f.target.fingerprint(command);
            enter();
            await pending;
            return { authorized: true, fingerprint };
        } };
        const record = (value, local) => {
            executed = value;
            assert.equal(local.authData.principalId, 'verified');
            assert.equal(local.authData.tenant, request.tenant);
            assert.equal(local.authData.entCode, request.enterpriseCode);
            return { accepted: true };
        };
        f.target.prepareTarget = (value, local) => record(value, local);
        f.target.switchTarget = (value, local) => record(value, local);
        f.target.reconcileTarget = (value, key, local) => record({ publication: value, operationKey: key }, local);
        const running = controller[operation]({ ...request, authData, httpRequest: { body } });
        await entered;
        body.release.payload.records[0].policy.code = 'nested-substitution';
        body.release = { ...body.release, code: 'replacement-digest' };
        body.publication.code = 'replacement-publication';
        body.publication.rootCode = 'replacement-root';
        body.publication.sourceVersion = 'replacement-source';
        body.publication.activationOperation.key = 'replacement-nested-operation';
        body.targetVersion = 'replacement-target';
        body.operationKey = 'replacement-operation';
        body.expectedVersion = 'replacement-predecessor';
        body.expectedRevision = 900;
        if (drift === 'authority') {
            authData.principalId = 'unverified-after-await';
            authData.tenant = 'foreign-after-await';
            authData.entCode = 'foreign-after-await';
        }
        resume();
        if (drift === 'authority') {
            await assert.rejects(running, /caller authority changed/);
            assert.equal(executed, undefined);
        } else {
            await running;
            assert.deepEqual(executed, operation === 'prepare' ? expected.release : operation === 'activate' ? expected :
                { publication: expected.publication, operationKey: expected.operationKey });
        }
    }
});

test('prepare binds authorized digest root and scope before requesting local authority', async () => {
    const f = setup(), publication = await f.publication();
    const release = await f.source.getVersion(publication, request);
    const controller = require('../src/controller/defaultPricingPublicationTargetController');
    const authData = publicationCallerFixture(f);
    let elevated = 0, authorized = 0;
    global.SERVICE.DefaultPricingPublicationService = f.target;
    global.SERVICE.DefaultServiceTokenService = { requireRuntimePrincipal: () => authData };
    global.SERVICE.DefaultIdentityGovernanceService = { getSystemAuthData: () => {
        elevated++; return { isSystem: true, userGroups: ['configured-system'], permissions: [] };
    } };
    global.SERVICE.DefaultPricingPublicationTransportService = { authorizeTarget: async command => {
        authorized++;
        assert.equal(command.targetVersion, release.code);
        assert.equal(command.sourceVersion, release.code);
        return { authorized: true, fingerprint: f.target.fingerprint(command) };
    } };
    const body = { publication, release, targetVersion: release.code };
    const variants = [];
    for (const key of ['code', 'fingerprint', 'rootType', 'rootCode', 'tenant', 'enterpriseCode']) {
        const forged = structuredClone(body);
        forged.release[key] = 'different';
        variants.push(forged);
    }
    for (const key of ['rootType', 'rootCode', 'tenant', 'enterpriseCode']) {
        const forged = structuredClone(body);
        forged.release.payload[key] = 'different';
        variants.push(forged);
        const rehashed = structuredClone(forged);
        rehashed.release.code = f.target.fingerprint(rehashed.release.payload);
        rehashed.release.fingerprint = rehashed.release.code;
        variants.push(rehashed);
        const conflictingScope = structuredClone(rehashed);
        conflictingScope.publication.sourceVersion = conflictingScope.release.code;
        conflictingScope.targetVersion = conflictingScope.release.code;
        conflictingScope.release[key] = 'different';
        variants.push(conflictingScope);
    }
    variants.push({ ...body, targetVersion: 'different' });
    variants.push({ ...body, publication: { ...publication, sourceVersion: 'different' } });
    for (const forged of variants) {
        await assert.rejects(controller.prepare({ ...request, authData, httpRequest: { body: forged } }), /publication authority/);
    }
    assert.equal(elevated, 0);
    assert.equal(authorized, 0);
    assert.equal(f.targetStore.release.rows.size, 0);
    const incoming = { ...request, authData, httpRequest: { body } };
    const original = structuredClone(incoming);
    await controller.prepare(incoming);
    assert.equal(authorized, 1);
    assert.equal(elevated, 1);
    assert.equal(f.targetStore.release.rows.size, 1);
    assert.deepEqual(incoming, original);
});

test('private authority is bounded in both directions and transport retains caller auth', async () => {
    const f = setup(), publication = await f.publication();
    const controller = require('../src/controller/defaultPricingPublicationTargetController');
    const authData = publicationCallerFixture(f);
    const incoming = { ...request, authData, httpRequest: { body: { publication } } };
    const original = structuredClone(incoming);
    let elevated = 0, denied = false, principal = authData;
    global.SERVICE.DefaultPricingPublicationService = f.target;
    global.SERVICE.DefaultIdentityGovernanceService = { getSystemAuthData: () => {
        elevated++; return { isSystem: true, userGroups: ['configured-system'], permissions: [] };
    } };
    global.SERVICE.DefaultServiceTokenService = { requireRuntimePrincipal: () => {
        if (denied) throw new Error('permission denied');
        return principal;
    } };
    global.SERVICE.DefaultPricingPublicationTransportService = { authorizeTarget: async (command, context) => {
        assert.equal(context.authData, authData);
        assert.equal(context.authData.isSystem, undefined);
        return { authorized: false };
    } };
    denied = true;
    await assert.rejects(controller.status(incoming), /permission denied/);
    denied = false;
    for (const key of ['tenant', 'entCode']) {
        principal = { ...authData, [key]: 'foreign' };
        await assert.rejects(controller.status(incoming), /scope mismatch/);
    }
    principal = authData;
    for (const key of ['tenantCode', 'enterpriseCode', 'domain', 'rootType']) {
        await assert.rejects(controller.status({ ...incoming, httpRequest: { body: {
            publication: { ...publication, [key]: 'foreign' }
        } } }), /scope mismatch|root required|Cross-enterprise publication is not selected/);
    }
    await assert.rejects(controller.invoke('unknown', incoming), /Unknown/);
    await assert.rejects(controller.activate(incoming), /source authority/);
    assert.equal(elevated, 0);
    global.SERVICE.DefaultPricingPublicationTransportService.authorizeTarget = async (command, context) => {
        assert.equal(context.authData, authData);
        return { authorized: true, fingerprint: f.target.fingerprint(command) };
    };
    f.target.switchTarget = async (input, local) => {
        assert.equal(local.authData.isSystem, true);
        assert.notEqual(local.authData, authData);
        return { accepted: true };
    };
    await controller.activate(incoming);
    assert.equal(elevated, 1);
    const command = { operation: 'activate', publicationCode: publication.code, rootType: publication.rootType,
        rootCode: publication.rootCode, operationKey: publication.activationOperation.key, sourceVersion: publication.sourceVersion,
        targetVersion: publication.sourceVersion, expectedVersion: null, expectedRevision: 0 };
    let reads = 0;
    global.SERVICE.DefaultPublicationLifecycleService = { getRepository: () => ({ get: async (code, local) => {
        reads++;
        assert.equal(local.authData.isSystem, true);
        return { ...publication, tenantCode: 'foreign', enterpriseCode: request.enterpriseCode };
    } }) };
    denied = true;
    await assert.rejects(f.source.authorizeTarget(command, incoming), /permission denied/);
    denied = false;
    principal = { ...authData, tenant: 'foreign' };
    await assert.rejects(f.source.authorizeTarget(command, incoming), /tenant mismatch/);
    principal = authData;
    await assert.rejects(f.source.authorizeTarget({ ...command, operation: 'unknown' }, incoming), /Unsupported/);
    assert.equal(reads, 0);
    assert.equal(elevated, 1);
    await assert.rejects(f.source.authorizeTarget(command, incoming), /authority mismatch/);
    assert.equal(reads, 1);
    assert.deepEqual(incoming, original);
});

test('target private reads use canonical local authority without changing caller context', async () => {
    const f = setup(), publication = await f.publication();
    const controller = require('../src/controller/defaultPricingPublicationTargetController');
    const authData = { tokenType: 'service', serviceId: 'runtime-service', tenant: request.tenant,
        entCode: request.enterpriseCode, runtimeInstanceId: 'staged-instance',
        runtimeScope: { instanceCode: 'staged-instance', assignmentCode: 'approved-grant' },
        modules: ['pricing'], permissions: ['auth.internal.token.read'], userGroups: [] };
    const original = structuredClone(authData);
    global.SERVICE.DefaultIdentityGovernanceService = { getSystemAuthData: () => ({ isSystem: true, userGroups: ['configured-system'], permissions: [] }) };
    global.SERVICE.DefaultPricingPublicationService = f.target;
    global.SERVICE.DefaultServiceTokenService = { requireRuntimePrincipal: (context, moduleName) => {
        assert.equal(context.authData, authData);
        assert.equal(moduleName, 'pricing');
        return authData;
    } };
    let read;
    f.targetStore.pointer.get = async input => { read = input; return { code: 'SUC_FIND_00000', count: 0, result: [] }; };
    const result = await controller.status({ ...request, authData, httpRequest: { body: { publication } } });
    assert.equal(result.result.version, null);
    assert.notEqual(read.authData, authData);
    assert.equal(read.authData.isSystem, true);
    assert.deepEqual(read.authData.userGroups, ['configured-system']);
    assert.equal(read.tenant, request.tenant);
    assert.deepEqual(authData, original);
    f.targetStore.pointer.get = async () => { throw new Error('schema ACL denies runtime principal'); };
    await assert.rejects(controller.status({ ...request, authData, httpRequest: { body: { publication } } }), /schema ACL denies/);
    assert.deepEqual(authData, original);
});

test('ordinary Staged source writes require effective CURRENT storage through owner pre-interceptors', () => {
    const f = setup(), registry = require('../src/interceptors/interceptors');
    for (const schema of Object.keys(f.sources)) {
        for (const trigger of ['preSave', 'preUpdate']) {
            const entry = Object.values(registry).find(item => item.item === schema && item.trigger === trigger &&
                item.handler === 'DefaultPricingPublicationService.validateSourceAuthoring');
            assert(entry);
        }
        const input = { ...request, schemaModel: { schemaName: schema } };
        assert.equal(f.source.validateSourceAuthoring(input), true);
        const getModels = global.NODICS.getModels;
        global.NODICS.getModels = () => ({});
        assert.throws(() => f.source.validateSourceAuthoring(input), /qualified CURRENT/);
        global.NODICS.getModels = getModels;
        assert.equal(f.target.validateSourceAuthoring(input), true);
    }
});

test('capture and administrative publication require exact receiver admission with separate signed permissions', async () => {
    const routers = require('../src/router/routers').pricing;
    const route = routers.policyPublicationAuthoring.createGoverned;
    assert.equal(route.active, true);
    const category = 'pricingPublicationAuthoring';
    assert.deepEqual(route.apiExposure, { category, requireAdmission: true });
    const administrative = routers.administrativeAuthoring.publication;
    assert.deepEqual(administrative.apiExposure, route.apiExposure);
    assert.equal(administrative.secured, true);
    assert.deepEqual(administrative.authTokenTypes, ['access']);
    assert.deepEqual(administrative.accessGroups, ['userGroup']);
    assert.equal(administrative.permissionConfig, 'pricing.administrativeAuthoring.publishPermission');
    assert.deepEqual(administrative.requestPrivacy, { sensitive: true });
    const settings = require('../config/properties').apiExposure.categories[category];
    assert.deepEqual(settings, { receiverSelectable: true });
    const exposure = require('../../../../../../nodics.foundation/modules/nRouter/src/service/request/defaultRequestHandlerPipelineService');
    const previousConfig = global.CONFIG;
    try {
        for (const [categorySettings, expected] of [
            [undefined, false],
            [settings, false],
            [{ ...settings, receiverSelected: true }, true],
            [{ ...settings, receiverSelected: true, enabled: false }, false],
            [{ ...settings, receiverSelected: true, enabled: 'true' }, false],
            [{ ...settings, enabled: true }, true],
        ]) {
            global.CONFIG = { get: () => ({ default: { enabled: true }, unknown: { enabled: true },
                categories: categorySettings ? { [category]: categorySettings } : {} }) };
            assert.equal(exposure.isApiExposureEnabled(category, route.apiExposure), expected);
        }
    } finally { global.CONFIG = previousConfig; }
    assert.equal(route.secured, true);
    assert.deepEqual(route.authTokenTypes, ['access']);
    assert.equal(route.permission, 'publish.lifecycle.create');
    const facade = require('../src/facade/defaultPricingPublicationFacade');
    const controller = require('../src/controller/defaultPricingPublicationTargetController');
    const f = setup();
    global.SERVICE.DefaultPricingPublicationService = f.source;
    let captured;
    global.SERVICE.DefaultPublicationLifecycleService = { create: async input => { captured = input; return input.publication; } };
    global.FACADE = { DefaultPricingPublicationFacade: facade };
    const authData = { tokenType: 'access', tenant: request.tenant, entCode: request.enterpriseCode, principalId: 'reviewer' };
    const input = { ...request, authData, httpRequest: { body: {
        ...f.input, publicationCode: 'operator-publication', domain: 'forged', tenant: 'forged', enterpriseCode: 'forged'
    } } };
    const result = await controller.createGoverned(input);
    assert.equal(result.result.domain, 'pricing');
    assert.equal(result.result.tenantCode, request.tenant);
    assert.equal(result.result.enterpriseCode, request.enterpriseCode);
    assert.equal(captured.authData.principalId, 'reviewer');
    await assert.rejects(controller.createGoverned({ ...input, tenant: 'foreign' }), /operator scope/);
    await assert.rejects(controller.createGoverned({ ...input, authData: { ...authData, tokenType: 'service' } }), /operator scope/);
});

test('fixed callback delegates Process authority and null registrations stay disabled', async () => {
    const config = publicationDefaults('ONLINE');
    assert.equal(config.publish.providers.versionProviders.pricing, null);
    assert.equal(config.publish.providers.domainAdapters.pricing, null);
    assert.equal(config.publish.providers.workflowProviders.pricing, null);
    assert.equal(config.pricing.publication.delivery, undefined);
    let selected;
    global.SERVICE = { DefaultPublicationApprovalCallbackService: { applyDecision: async (request, scope) => { selected = scope; return { accepted: true }; } } };
    const controller = require('../src/controller/defaultPricingPublicationTargetController');
    await controller.applyPublicationDecision({ httpRequest: { body: { domain: 'forged', decision: 'APPROVE' } } });
    assert.deepEqual(selected, { domain: 'pricing', actionKey: 'pricing.applyPublicationDecision' });
    const manifest = require('../data/manifest.json');
    const release = manifest.sections.pricingPublicationWorkflow;
    assert.equal(release.sourceRoot, 'init-v001');
    assert.equal(release.version, '0.0.0');
    const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
    for (const [file, expected] of Object.entries(release.files)) {
        assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, '../data', file))).digest('hex'), expected);
    }
});

test('target route rejects token-only authority before mutation', async () => {
    const f = setup(), controller = require('../src/controller/defaultPricingPublicationTargetController');
    global.SERVICE.DefaultPricingPublicationService = f.target;
    const caller = publicationCallerFixture(f);
    global.SERVICE.DefaultServiceTokenService = { requireRuntimePrincipal: () => caller };
    global.SERVICE.DefaultPricingPublicationTransportService = { authorizeTarget: async () => ({ authorized: false }) };
    const publication = await f.publication();
    await assert.rejects(controller.activate({ ...request, authData: caller, httpRequest: { body: { publication } } }), /source authority/);
    assert.equal(f.targetStore.pointer.rows.size, 0);
});

test('source authorization rejects forged decision and accepts only stored pinned operation', async () => {
    const f = setup(), publication = await f.publication();
    publication.tenantCode = request.tenant; publication.enterpriseCode = request.enterpriseCode;
    const caller = publicationCallerFixture(f), incoming = { ...request, authData: caller };
    global.SERVICE.DefaultServiceTokenService = { requireRuntimePrincipal: () => caller };
    global.SERVICE.DefaultIdentityGovernanceService = { getSystemAuthData: () => ({ isSystem: true, userGroups: ['configured-system'], permissions: [] }) };
    global.SERVICE.DefaultPublicationLifecycleService = { getRepository: () => ({ get: async (code, local) => {
        assert.notEqual(local.authData, request.authData);
        assert.equal(local.authData.isSystem, true);
        assert.equal(request.authData.isSystem, undefined);
        return publication;
    } }) };
    const command = { operation: 'activate', publicationCode: publication.code, sourceVersion: publication.sourceVersion,
        rootType: publication.rootType, rootCode: publication.rootCode, operationKey: publication.activationOperation.key,
        targetVersion: publication.sourceVersion, expectedVersion: null, expectedRevision: 0 };
    assert.equal((await f.source.authorizeTarget(command, incoming)).authorized, true);
    await assert.rejects(f.source.authorizeTarget({ ...command, operationKey: 'forged' }, incoming), /authority/);
    publication.state = 'PENDING_APPROVAL';
    await assert.rejects(f.source.authorizeTarget(command, incoming), /authority/);
});

test('ordinary customer price summary uses configured activated receipt and not source rows', async () => {
    const f = setup();
    global.SERVICE.DefaultPriceRowService.rows.get('priceRow').productCode = 'sku-product';
    const pub = await f.publication();
    await f.source.activate(pub, request);
    global.CONFIG = { get: () => ({ publication: f.target.publicationSettings(), customerSummary: require('../config/properties').pricing.customerSummary }) };
    installDeliveryResolver(async ({ storeCode }) => storeCode === 'store-a' ?
        { adopted: true, selected: true, rootCodes: ['priceBook'], revision: 1 } : { adopted: true, selected: false });
    global.SERVICE.DefaultPricingPublicationService = f.target;
    global.SERVICE.DefaultPriceSelectionService = require('../src/service/defaultPriceSelectionService');
    global.SERVICE.DefaultExactAmountService = require('../src/service/defaultExactAmountService');
    global.SERVICE.DefaultPriceRowService.get = async () => { throw new Error('mutable rows read'); };
    global.SERVICE.DefaultPriceBookService.get = async () => { throw new Error('mutable books read'); };
    const summary = require('../src/service/defaultCustomerPriceSummaryService');
    const input = { ...request, storeCode: 'store-a', productCodes: ['sku-product'], currency: 'USD', quantity: '1' };
    const result = await summary.summarize(input);
    assert.equal(result['sku-product'].unitAmount, '10');
    f.targetStore.receipt.rows.clear();
    await assert.rejects(summary.summarize(input), /receipt mismatch/);
});

test('activated price selection uses retained rows and never calls source readers', async () => {
    const f = setup(), pub = await f.publication();
    await f.source.activate(pub, request);
    for (const service of Object.values(global.SERVICE)) service.get = async () => { throw new Error('source must not be read'); };
    installDeliveryResolver(async ({ storeCode }) => storeCode === 'store-a' ?
        { adopted: true, selected: true, rootCodes: ['priceBook'], revision: 1 } : { adopted: true, selected: false });
    global.SERVICE.DefaultPriceSelectionService = { select: (req, books, rows) => ({ books, rows }) };
    const result = await f.target.selectActivated({ ...request, storeCode: 'store-a' }, 'priceBook');
    assert.equal(result.books.length, 1);
    assert.equal(result.rows[0].unitAmount, '10.00');
});

test('unfinished receipt completion is recovered before a subsequent pointer mutation', async () => {
    const f = setup(), pub = await f.publication();
    const update = f.targetStore.receipt.update;
    f.targetStore.receipt.update = async () => { throw new Error('receipt persistence unavailable'); };
    await assert.rejects(f.source.activate(pub, request), /receipt persistence unavailable/);
    assert.equal((await f.source.getOnlineVersion(pub, request)).version, pub.sourceVersion);
    f.targetStore.receipt.update = update;
    const recovered = await f.source.reconcile(pub, request);
    assert.equal(recovered.receipt.applied, true);
    assert.equal(recovered.receipt.previousOnlineVersion, null);
    assert.equal((await f.source.activate(pub, request)).receipt.code, recovered.receipt.code);
});

test('target transport routes require runtime internal identity and distinct Online routing', async () => {
    const transport = require('../src/service/defaultPricingPublicationTransportService');
    const routes = require('../src/router/routers').pricing.policyPublicationTarget;
    for (const route of Object.values(routes)) {
        assert.equal(route.apiExposure, 'commercePublicationIngestion');
        assert.equal(route.secured, true);
        assert.deepEqual(route.authTokenTypes, ['service']);
        assert.equal(route.permissionConfig, 'authSecurity.internalToken.routePermission');
    }
    const calls = [];
    global.CONFIG = { get: name => name === 'runtimeRole' ? { code: 'any-host', publication: 'STAGED' } : ({ publication: { runtimeRole: 'STAGED', target: {
        moduleName: 'pricing', connectionName: 'policyOnline', publication: 'OPERATIONAL' } } }) };
    global.NODICS = { getInternalAuthToken: () => 'runtime-token' };
    global.SERVICE = { DefaultModuleService: { isLocalModuleActive: name => name === 'pricing', invokeModule: async input => { calls.push(input); return {}; } } };
    await transport.getTargetStatus({ rootType: 'root', rootCode: 'code' }, request);
    assert.equal(calls[0].apiName, '/publication/policy/status');
    assert.equal(calls[0].local, false);
    assert.equal(calls[0].tenant, request.tenant);
    assert.equal(calls[0].header.Authorization, 'Bearer runtime-token');
    assert.equal(calls[0].targetAuthority.publication, 'OPERATIONAL');
    const publication = { runtimeRole: 'STAGED', target: { moduleName: 'pricing', publication: 'OPERATIONAL' } };
    global.CONFIG = { get: name => name === 'runtimeRole' ? { publication: 'STAGED' } : { publication } };
    SERVICE.DefaultDeploymentModuleOwnershipService = { staticModuleReceiver: (moduleName, authority) => {
        assert.equal(moduleName, 'pricing');
        assert.equal(authority.publication, 'OPERATIONAL');
        return { connectionName: 'onlinePeer', projectCode: 'project', environment: 'testLocal', server: 'onlineServer' };
    } };
    await transport.getTargetStatus({}, request);
    assert.equal(calls[1].connectionName, 'onlinePeer');
    assert.deepEqual(calls[1].targetAuthority, { publication: 'OPERATIONAL', environment: 'testLocal', server: 'onlineServer' });
    assert.deepEqual(calls[1].secureTransport, { required: true });
    SERVICE.DefaultModuleService.isLocalModuleActive = () => false;
    assert.throws(() => transport.getTargetStatus({}, request), /Distinct Online/);
    SERVICE.DefaultModuleService.isLocalModuleActive = () => true;
    global.CONFIG = { get: () => ({ publication: { runtimeRole: 'STAGED', target: { connectionName: 'default' } } }) };
    assert.throws(() => transport.getTargetStatus({}, request), /Distinct Online/);
});

test('derived Pricing receivers require the original exact signed callers in both directions', async () => {
    const f = setup(), authData = publicationCallerFixture(f);
    SERVICE.DefaultServiceTokenService = { requireRuntimePrincipal: incoming => incoming.authData };
    const incoming = { ...request, authData };
    for (const [service, bindingKey, operation, publication] of [
        [f.target, 'sourceAuthority', 'prepare', 'STAGED'], [f.source, 'target', 'authorize', 'OPERATIONAL'],
    ]) {
        const settings = service.publicationSettings();
        const binding = { ...settings[bindingKey], connectionName: null };
        service.publicationSettings = () => ({ ...settings, [bindingKey]: binding });
        const scope = authData.runtimeScope;
        let peer = { projectCode: scope.projectCode, server: scope.serverCode, environment: scope.environmentCode,
            connectionName: 'derived-pricing-peer' };
        SERVICE.DefaultDeploymentModuleOwnershipService = { staticModuleReceiver: (moduleName, authority) => {
            assert.equal(moduleName, 'pricing');
            assert.equal(authority.publication, publication);
            return peer;
        } };
        const guard = await service.requirePublicationCaller(incoming, operation);
        peer = { ...peer, connectionName: 'changed-peer' };
        await assert.rejects(guard, /caller authority changed/);
        peer = { ...peer, server: 'other-server' };
        await assert.rejects(service.requirePublicationCaller(incoming, operation), /Exact Pricing publication caller binding/);
        peer = { ...peer, server: scope.serverCode };
        await assert.rejects(service.requirePublicationCaller({ ...incoming, authData: { ...authData, serviceId: 'other' } }, operation),
            /not the qualified deployment/);
        peer = undefined;
        await assert.rejects(service.requirePublicationCaller(incoming, operation), /Exact Pricing publication caller binding/);
    }
});
const assert = require('node:assert/strict');
const provider = require('../src/service/defaultPricingPublicationService');
const schemas = require('../src/schemas/schemas').pricing;
/** Exercises source admission with real permission, schema-access and canonical identity owners; stores remain isolated doubles. */
function publisherFixture() {
    const f = setup(), calls = [];
    const root = '../../../../../../nodics.foundation/modules/';
    global.CONFIG = { get: name => name === 'identityGovernance' ? { systemAccessGroups: ['serviceAccountUserGroup'] } :
        name === 'publish' ? { setup: { permissions: { pricing: 'commerce.product.publish' } } } : {} };
    global.UTILS.isBlank = value => !value || !Object.keys(value).length;
    SERVICE.DefaultSecuredRequestPipelineService = require(root + 'nRouter/src/service/request/defaultSecuredRequestPipelineService');
    SERVICE.DefaultIdentityGovernanceService = require(root + 'nAuth/src/service/identity/defaultIdentityGovernanceService');
    const access = require(root + 'nDatabase/database/src/service/schema/defaultSchemaAccessHandlerService');
    const groups = require('../config/properties').schemaPolicies.pricing.tenantOwned.accessGroups;
    const context = { ...request, authData: { tenant: request.tenant, entCode: request.enterpriseCode, principalType: 'human',
        tokenType: 'access', principalId: 'publisher', userGroups: ['setupPublisher'],
        permissions: ['publish.lifecycle.create', 'commerce.product.publish'] } };
    for (const service of [...Object.values(f.sources).map(name => SERVICE[name]), f.sourceStore.release]) {
        for (const method of ['get', 'save']) {
            const original = service[method].bind(service);
            service[method] = async input => {
                assert(access.getAccessPoint(input.authData, groups) >= 1, 'generated schema access denied');
                calls.push({ method, ...input });
                return original(input);
            };
        }
    }
    return { ...f, context, calls, access, groups };
}

test('scoped publisher captures and retains exact policy through owner persistence, preserving lifecycle caller', async () => {
    const f = publisherFixture(), original = structuredClone(f.context);
    assert.equal(f.access.getAccessPoint(f.context.authData, f.groups), 0);
    let submitted;
    SERVICE.DefaultPublicationLifecycleService = { create: async input => { submitted = input; return input.publication; } };
    await f.source.createGoverned(f.context, { ...f.input, publicationCode: 'reviewed-pub' });
    assert.equal(f.sourceStore.release.rows.size, 1);
    assert(f.calls.every(call => call.authData.isSystem === true));
    assert(f.calls.filter(call => call.method === 'get').every(call => call.query.tenant === request.tenant && call.query.enterpriseCode === request.enterpriseCode));
    assert.deepEqual(submitted.authData, f.context.authData);
    assert.deepEqual(f.context, original);
    assert.equal(f.access.getAccessPoint(f.context.authData, f.groups), 0);
});

test('publisher scope conflicts and missing permission cannot read sources or retain policy', async () => {
    for (const mutate of [r => { r.enterpriseCode = 'foreign'; }, r => { r.tenant = 'foreign'; },
        r => { r.authData.enterpriseCode = 'foreign'; }, r => { r.authData.tokenType = 'service'; },
        r => { r.authData.isSystem = true; }, r => { r.authData.permissions = []; }]) {
        const f = publisherFixture(); mutate(f.context);
        await assert.rejects(f.source.capture(f.context, f.input), /publisher scope|generated schema access denied/);
        assert.equal(f.calls.length, 0); assert.equal(f.sourceStore.release.rows.size, 0);
    }
});

test('owner persistence requires lifecycle, commerce publication and effective domain permission independently', async () => {
    for (const permissions of [['publish.lifecycle.create'], ['commerce.product.publish'], []]) {
        const f = publisherFixture();
        f.context.authData.permissions = permissions;
        assert.equal(f.source.sourcePersistenceAuth(f.context), f.context.authData);
        await assert.rejects(f.source.capture(f.context, f.input), /generated schema access denied/);
        await assert.rejects(f.source.readRecord(f.sourceStore.release, 'reviewed-release', f.context), /generated schema access denied/);
        await assert.rejects(f.source.retain(f.sourceStore.release, {
            tenant: request.tenant, enterpriseCode: request.enterpriseCode, code: 'reviewed-release',
        }, f.context), /generated schema access denied/);
        assert.equal(f.calls.length, 0);
        assert.equal(f.sourceStore.release.rows.size, 0);
    }
    const f = publisherFixture(), get = CONFIG.get;
    for (const configured of [undefined, '', 'domain.reviewed.publish']) {
        CONFIG.get = name => name === 'publish' ? { setup: { permissions: { pricing: configured } } } : get(name);
        assert.equal(f.source.sourcePersistenceAuth(f.context), f.context.authData);
        await assert.rejects(f.source.capture(f.context, f.input), /generated schema access denied/);
        assert.equal(f.calls.length, 0);
    }
    f.context.authData.permissions.push('domain.reviewed.publish');
    assert.equal(f.source.sourcePersistenceAuth(f.context).isSystem, true);
    await f.source.capture(f.context, f.input);
    assert.equal(f.sourceStore.release.rows.size, 1);
});

test('both Pricing publication persistence gates require the signed tenant domain permission', () => {
    const f = publisherFixture(), get = CONFIG.get, original = f.context.authData, receipt = f.targetStore.receipt;
    CONFIG.get = (name, tenant) => name === 'publish' && tenant === f.context.tenant
        ? { setup: { permissions: { pricing: 'tenant.pricing.publish' } } } : get(name, tenant);
    assert.equal(f.source.sourcePersistenceAuth(f.context), original);
    assert.equal(f.target.activatedReadAuth(f.context, receipt), original);
    original.permissions.push('tenant.pricing.publish');
    assert.equal(f.source.sourcePersistenceAuth(f.context).isSystem, true);
    assert.equal(f.target.activatedReadAuth(f.context, receipt).isSystem, true);
});

test('foreign exact source and provider scope violations fail before any retained policy write', async () => {
    const f = publisherFixture();
    const service = SERVICE[f.sources[f.input.rootType]], row = service.rows.get(f.input.rootCode);
    service.get = async () => ({ code: 'SUC_FIND_00000', count: 1, result: [{ ...row, enterpriseCode: 'foreign' }] });
    await assert.rejects(f.source.capture(f.context, f.input), /enterprise boundary/);
    assert.equal(f.sourceStore.release.rows.size, 0);
    assert.equal(f.calls.filter(call => call.method === 'save').length, 0);
});

test('await-boundary source mutation cannot replace the signed capture scope or exact reference', async () => {
    const f = publisherFixture(), input = structuredClone(f.input);
    const service = SERVICE[f.sources[input.rootType]], get = service.get;
    service.get = async request => {
        f.context.enterpriseCode = 'foreign'; f.context.authData.entCode = 'foreign';
        input.rootCode = 'foreign'; input.references[0].code = 'foreign';
        return get(request);
    };
    const release = await f.source.capture(f.context, input);
    assert.equal(release.enterpriseCode, request.enterpriseCode);
    assert.equal(release.rootCode, f.input.rootCode);
    assert(f.calls.filter(call => call.method === 'get').every(call => call.query.enterpriseCode === request.enterpriseCode));
});

test('service observation retains original default-enterprise identity and exact reviewed target query', async () => {
    const f = publisherFixture();
    f.context.authData = { tenant: request.tenant, entCode: 'default', principalType: 'service', tokenType: 'service',
        userGroups: ['serviceAccountUserGroup'], permissions: ['publish.lifecycle.create'] };
    let read;
    const service = { get: async input => { read = input; return { code: 'SUC_FIND_00000', count: 0, result: [] }; } };
    await f.source.readRecord(service, 'reviewed-release', f.context);
    assert.equal(read.authData, f.context.authData);
    assert.equal(read.authData.entCode, 'default');
    assert.deepEqual(read.query, { tenant: request.tenant, enterpriseCode: request.enterpriseCode, code: 'reviewed-release' });
});

const request = { tenant: 'tenant-a', enterpriseCode: 'enterprise-a', authData: { principalId: 'publisher' } };

function installReceiverApprovals(f) {
    const records = { publicationSource: () => f.target.publicationSettings().sourceAuthority?.callers,
        publicationTarget: () => f.source.publicationSettings().target?.callers };
    SERVICE.DefaultRuntimeReceiverApprovalService = {
        open: async (_, owner, scope) => {
            assert.equal(owner, 'pricing');
            assert.ok(Object.hasOwn(records, scope));
            return { entries: structuredClone(records[scope]() ?? []) };
        },
        assertCurrent: async () => {}
    };
}

/** Selects one artificial signed publisher/callback on both isolated receiver bindings, never exempts caller checks. */
function publicationCallerFixture(f, extra = {}) {
    const auth = { tenant: request.tenant, entCode: request.enterpriseCode, principalType: 'service', tokenType: 'service',
        serviceId: 'publication-runtime', runtimeInstanceId: 'publication-instance', modules: ['pricing'],
        permissions: ['auth.internal.token.read'], runtimeScope: { projectCode: 'project', environmentCode: 'testLocal',
            serverCode: 'publication', instanceCode: 'publication-instance', assignmentCode: 'publication-assignment' }, ...extra };
    const caller = { tenant: auth.tenant, principalEnterpriseCode: auth.entCode, serviceId: auth.serviceId, ...auth.runtimeScope };
    for (const [service, key, publication] of [[f.source, 'target', 'OPERATIONAL'], [f.target, 'sourceAuthority', 'STAGED']]) {
        const settings = service.publicationSettings();
        service.publicationSettings = () => ({ ...settings, [key]: { moduleName: 'pricing', connectionName: 'publication-peer',
            publication, callers: [structuredClone(caller)] } });
    }
    global.CONFIG = { get: key => key === 'authSecurity' ? { internalToken: { routePermission: 'auth.internal.token.read' } } : undefined };
    installReceiverApprovals(f);
    return auth;
}
require('../../../../../test/helpers/policyRuntimeEnterprise')({ domain: 'pricing', setup: () => {
    const f = setup();
    const caller = { tenant: request.tenant, principalEnterpriseCode: 'default', serviceId: 'isolated-deployment-principal',
        projectCode: 'isolated-project', environmentCode: 'isolated-environment', serverCode: 'isolated-server',
        instanceCode: 'isolated-instance', assignmentCode: 'isolated-assignment' };
    for (const [service, key, connectionName, publication] of [[f.source, 'target', 'reviewed-online', 'OPERATIONAL'],
        [f.target, 'sourceAuthority', 'reviewed-staged', 'STAGED']]) {
        const settings = service.publicationSettings();
        service.publicationSettings = () => ({ ...settings, [key]: { moduleName: 'pricing', connectionName, publication } });
    }
    f.pricingReceiverScopes = { publicationSource: [caller], publicationTarget: [caller] };
    return f;
}, request });
require('../../../../../test/helpers/policyActivatedReadAdmission')({ domain: 'pricing', setup, request });

/** Models insert-only managed saves and revision-checked atomic updates, with response-loss injection. */
function store() {
    const rows = new Map();
    return {
        rows, loseResponse: false,
        async get({ query }) {
            const result = [...rows.values()].filter(row => Object.entries(query).every(([key,value]) => row[key] === value)).map(row => structuredClone(row));
            return { code: 'SUC_FIND_00000', count: result.length, result };
        },
        async save({ model }) {
            if (rows.has(model.code)) throw new Error('CAS conflict');
            rows.set(model.code, structuredClone({ ...model, revision: 1 }));
        },
        async update({ query, model }) {
            const row = rows.get(query.code);
            if (!row || !Object.entries(query).every(([key,value]) => row[key] === value)) throw new Error('CAS conflict');
            rows.set(row.code, structuredClone({ ...row, ...model, revision: row.revision + 1 }));
            if (this.loseResponse) { this.loseResponse = false; throw new Error('response lost'); }
            return { result: { modifiedCount: 1 } };
        }
    };
}

/** Installs the governed selection boundary for the local Pricing owner. */
function installDeliveryResolver(resolve) {
    const get = global.CONFIG?.get;
    global.CONFIG = { get: name => name === 'runtimeRole' ? { publication: 'OPERATIONAL' } : get?.(name) };
    SERVICE.DefaultModuleService = { isLocalModuleActive: name => ['pricing', 'publish'].includes(name) };
    SERVICE.DefaultPublicationDeliverySelectionService = { resolve: (scope, owner) => {
        assert.equal(owner, 'pricing');
        return resolve(scope);
    } };
}

/** Installs independent source and target stores without changing any runtime database. */
function setup() {
    global.UTILS = { createModelName: schema => schema };
    global.NODICS = { getModels: () => Object.fromEntries(Object.keys(provider.policyFields()).map(schema =>
        [schema, { versioned: true, rawSchema: { versionedReadMode: 'CURRENT' } }])) };
    const sources = {"priceBook":"DefaultPriceBookService","priceRow":"DefaultPriceRowService"};
    const sourceStore = { release: store(), pointer: store(), receipt: store() };
    const targetStore = { release: store(), pointer: store(), receipt: store() };
    const target = { ...provider, publicationSettings: () => ({ runtimeRole: 'ONLINE' }), targetServices: () => targetStore };
    const source = { ...provider, publicationSettings: () => ({ runtimeRole: 'STAGED', sourceVersioningQualified: true }),
        targetServices: () => sourceStore, transport: () => target };
    global.SERVICE = {};
    for (const [schema, name] of Object.entries(sources)) {
        const data = store();
        data.rows.set(schema, { ...request, authData: undefined, code: schema, versionId: 0, revision: 1,
            priceBookCode: 'priceBook', unitAmount: '10.00', currency: 'USD', rate: '0.05', status: 'ACTIVE',
            budget: { limit: '100.00', spent: '90.00' }, conditions: {}, actions: {} });
        global.SERVICE[name] = data;
    }
    const input = { rootType: 'priceBook', rootCode: 'priceBook',
        references: Object.keys(sources).map(schema => ({ schema, code: schema, versionId: 0 })) };
    async function release() { return source.capture(request, input); }
    async function publication(code = 'publication-a') {
        const retained = await release();
        const status = await target.getTargetStatus(input, request);
        return { ...input, code, domain: 'pricing', sourceVersion: retained.code, state: 'ACTIVATING', revision: 5,
            activationOperation: { key: code + ':activate:5', previousOnlineVersion: status.version, previousOnlineRevision: status.revision } };
    }
    return { source, target, sourceStore, targetStore, sources, input, release, publication };
}

test('Staged source uses explicit authoring admission and installed versioning without a qualification override', async t => {
    const verify = require('../../../../../test/helpers/versionedPublicationSource');
    await verify(t, setup(), request, 'pricing');
});

test('retention reads exact zero and remains unchanged after source edits; preparation stays hidden', async () => {
    const f = setup(), release = await f.release();
    for (const service of Object.values(global.SERVICE)) service.rows.clear();
    assert.equal((await f.source.getVersion({ ...f.input, code: 'a', domain: 'pricing', sourceVersion: release.code }, request)).code, release.code);
    await f.target.prepareTarget(release, request);
    await assert.rejects(f.target.readActivated(f.input, request), /No activated policy/);
    assert.equal(f.targetStore.pointer.rows.size, 0);
    await assert.rejects(f.source.capture(request, f.input), /Exact policy version unavailable/);
});

test('activation receipt survives response loss and replay without another pointer mutation', async () => {
    const f = setup(), pub = await f.publication();
    f.targetStore.pointer.loseResponse = true;
    const result = await f.source.activate(pub, request);
    assert.equal(result.receipt.previousOnlineVersion, null);
    assert.equal(result.receipt.operationKey, pub.activationOperation.key);
    assert.equal(result.receipt.sourceVersion, pub.sourceVersion);
    const revision = (await f.source.getOnlineVersion(pub, request)).revision;
    assert.equal((await f.source.activate(pub, request)).receipt.code, result.receipt.code);
    assert.equal((await f.source.getOnlineVersion(pub, request)).revision, revision);
    assert.equal((await f.source.reconcile(pub, request)).receipt.applied, true);
    const records = await f.target.readActivated(pub, request);
    assert(records.length);
    assert(records.every(item => !item.policy.budget || item.policy.budget.spent === undefined));
});

test('rollback selects retained policy and does not write any operational source store', async () => {
    const f = setup(), first = await f.publication();
    await f.source.activate(first, request);
    for (const service of Object.values(global.SERVICE)) for (const value of service.rows.values()) {
        value.versionId = 1; value.revision = 2;
        value.status = 'ARCHIVED';
    }
    f.input.references.forEach(ref => ref.versionId = 1);
    const second = await f.publication('publication-b');
    const before = Object.values(global.SERVICE).map(service => structuredClone([...service.rows.values()]));
    await f.source.activate(second, request);
    const rollback = { ...second, state: 'ROLLING_BACK', revision: 9, targetVersion: second.sourceVersion };
    await f.source.rollback(rollback, first.sourceVersion, request);
    await f.source.rollback(rollback, first.sourceVersion, request);
    assert.equal((await f.source.getOnlineVersion(first, request)).version, first.sourceVersion);
    assert.deepEqual(Object.values(global.SERVICE).map(service => [...service.rows.values()]), before);
    await assert.rejects(f.source.reconcile(second, request), /superseded conflict/);
    await assert.rejects(f.source.activate(first, request), /superseded conflict/);
    await assert.rejects(f.source.reconcile(first, request), /superseded conflict/);
    const third = await f.publication('publication-c');
    await f.source.activate(third, request);
    const pointerBeforeReplay = structuredClone([...f.targetStore.pointer.rows.values()]);
    await assert.rejects(f.source.rollback(rollback, first.sourceVersion, request), /superseded conflict/);
    assert.deepEqual([...f.targetStore.pointer.rows.values()], pointerBeforeReplay);
});

test('applied activation replay rejects a later release without moving its pointer', async () => {
    const f = setup(), first = await f.publication();
    await f.source.activate(first, request);
    for (const service of Object.values(global.SERVICE)) for (const value of service.rows.values()) {
        value.versionId = 1; value.revision = 2; value.status = 'ARCHIVED';
    }
    f.input.references.forEach(ref => ref.versionId = 1);
    const second = await f.publication('publication-b');
    await f.source.activate(second, request);
    assert.notEqual(first.sourceVersion, second.sourceVersion);
    const pointerBeforeReplay = structuredClone([...f.targetStore.pointer.rows.values()]);
    await assert.rejects(f.source.activate(first, request), /superseded conflict/);
    await assert.rejects(f.source.reconcile(first, request), /superseded conflict/);
    assert.deepEqual([...f.targetStore.pointer.rows.values()], pointerBeforeReplay);
    assert.equal((await f.source.activate(second, request)).version, second.sourceVersion);
});

test('stale activation rejects even when a pointer returns to the same version (ABA)', async () => {
    const f = setup(), first = await f.publication();
    await f.source.activate(first, request);
    const stale = await f.publication('stale');
    const pointer = [...f.targetStore.pointer.rows.values()][0];
    pointer.revision += 2;
    await assert.rejects(f.source.activate(stale, request), /superseded conflict/);
});

test('target rejects operational payload injection and cross-enterprise reads', async () => {
    const f = setup(), release = await f.release();
    const corrupt = structuredClone(release);
    corrupt.payload.records[0].policy.reserved = '10';
    corrupt.code = f.target.fingerprint(corrupt.payload);
    corrupt.fingerprint = corrupt.code;
    await assert.rejects(f.target.prepareTarget(corrupt, request), /non-policy fields/);
    await f.target.prepareTarget(release, request);
    await assert.rejects(f.target.retainedVersion(release.code, { ...request, enterpriseCode: 'other' }), /unavailable/);
});

test('schemas opt out of versioning, use managed CAS and expose no generic mutation router', () => {
    for (const name of ['pricingPolicyRelease', 'pricingPolicyPointer', 'pricingPolicyReceipt']) {
        assert.equal(schemas[name].isVersionedEnabled, false);
        assert.equal(schemas[name].router.enabled, false);
        assert.equal(schemas[name].backoffice.concurrency.managed, true);
        assert.equal(schemas[name].indexes.individual.policyIdentity.options.unique, true);
    }
});

test('capture and activation remain deployment-qualified with no registration fallback', async () => {
    const f = setup();
    const unqualified = { ...f.source, publicationSettings: () => ({ runtimeRole: 'STAGED' }) };
    await assert.rejects(unqualified.capture(request, f.input), /not qualified/);
    await assert.rejects(f.source.activate({ ...await f.publication(), state: 'APPROVED' }, request), /activation operation/);
    await assert.rejects(f.target.prepareTarget({}, request), /scope or fingerprint/);
});

test('capture requires the effective tenant CURRENT versioned model, not qualification flag alone', async () => {
    const f = setup();
    assert.equal(publicationDefaults('ONLINE').schemaPolicies.pricing.publicationVersioned.isVersionedEnabled, false);
    assert.equal(publicationDefaults('STAGED').schemaPolicies.pricing.publicationVersioned.isVersionedEnabled, true);
    const expected = Object.keys(f.sources).sort();
    assert.deepEqual(Object.entries(schemas).filter(([, schema]) =>
        schema.schemaPolicies?.includes('publicationVersioned')).map(([name]) => name).sort(), expected);
    for (const model of [undefined, { versioned: false }, { versioned: true, rawSchema: { versionedReadMode: 'ALL' } }]) {
        global.NODICS.getModels = (owner, tenant) => {
            assert.equal(owner, 'pricing'); assert.equal(tenant, request.tenant);
            return Object.fromEntries(expected.map(name => [name, model]));
        };
        await assert.rejects(f.release(), /qualified CURRENT versioned storage/);
        assert.equal(f.sourceStore.release.rows.size, 0);
    }
});

/** Resolve real owner bindings for the explicitly selected publication context. */
function publicationDefaults(publication) {
    const bindings = require('../../../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService');
    return bindings.resolve(require('../config/properties'), {}, {
        readRuntimeProperty: (_server, path) => {
            if (path.join('.') !== 'runtimeRole.publication') throw new Error('Unexpected fixture context read');
            return publication;
        },
    });
}

test('the publication owner resolves its dependency ceiling and rejects malformed selected limits', () => {
    const owner = require('../src/service/defaultPricingPublicationService');
    const maximum = require('../config/properties').pricing.publication.maxDependencies;
    const bounded = value => owner.maximumDependencies.call({ publicationSettings: () => value });
    assert.equal(bounded({}), maximum);
    assert.equal(bounded({ maxDependencies: 3 }), 3);
    for (const value of [0, null, '4', NaN, Infinity]) assert.throws(() => bounded({ maxDependencies: value }), /dependency limit/);
});
