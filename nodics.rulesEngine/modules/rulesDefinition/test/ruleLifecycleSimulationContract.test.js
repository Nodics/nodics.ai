/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module rulesDefinition/test/ruleLifecycleSimulationContract.test
 * @description Exercises Rules lifecycle simulation, pinned band versions and the retained audit.
 * @layer test
 * @owner rulesDefinition
 * @override Extend the rulesDefinition test fixtures and expectations when this owner contract changes.
 */

'use strict';

const assert = require('assert');
const lifecycle = require('../src/service/defaultRuleDefinitionLifecycleService');

const rows = {};
const band = { code:'BANDS', status:'DRAFT', currentVersion:1, draftRevision:2 };
const bandVersion = { code:'BANDS_v1', bandSetCode:'BANDS', version:1, status:'ACTIVE', bands:[] };
const audit = [];

function result(value) { return { result:value }; }

global.SERVICE = {
    DefaultRuleDefinitionValidationService: {
        validateDefinition: () => ({ valid:false, issues:[{ code:'RULE_GROUPS_REQUIRED' }] }),
        validateBands: () => ({ valid:false, issues:[{ code:'BANDS_REQUIRED' }] }),
        validateDates: () => ({ valid:true, issues:[] })
    },
    DefaultRuleAuditService: { record: async (request, event) => { audit.push(event); return event; } },
    DefaultRuleSetService: {
        get: async request => result(rows[request.query.code] ? [rows[request.query.code]] : []),
        save: async request => { rows[request.model.code] = { ...request.model }; return result(rows[request.model.code]); },
        update: async request => {
            let row = rows[request.query.code];
            if (row) {
                const patch = request.model.$set || request.model;
                ['validation', 'lastSimulation', 'approval'].forEach(key => assert.notStrictEqual(patch[key], null, key + ' must not violate the object schema'));
                Object.assign(row, patch);
                Object.keys(request.model.$unset || {}).forEach(key => delete row[key]);
            }
            return result({ modifiedCount:row ? 1 : 0 });
        }
    },
    DefaultScoreBandSetService: {
        get: async request => result(request.query.code === band.code ? [band] : []),
        update: async request => { Object.assign(band, request.model.$set || request.model); return result({ modifiedCount:1 }); }
    },
    DefaultScoreBandSetVersionService: {
        get: async request => result(request.query.bandSetCode === 'BANDS' && Number(request.query.version) === 1 ? [bandVersion] : [])
    },
    DefaultRuleSetVersionService: { get:async () => result([{ ...rows.POLICY, ruleSetCode:'POLICY', version:1, definition:{ groups:[] } }]), save:async request => result(request.model) }
};

global.CONFIG = { get: () => ({}) };

(async () => {
    const read = SERVICE.DefaultScoreBandSetVersionService.get;
    const current = SERVICE.DefaultScoreBandSetService.get;
    const request = { tenant:'testTenant', authData:{ tenant:'testTenant' } };
    for (const receipt of [{ result:null }, { failed:true, result:[bandVersion] }, { result:[bandVersion, bandVersion] },
        { result:[{ ...bandVersion, bandSetCode:'OTHER' }] }, { result:[{ ...bandVersion, version:2 }] },
        { result:[{ ...bandVersion, tenant:'other' }] }, { result:[bandVersion], count:2 }]) {
        SERVICE.DefaultScoreBandSetVersionService.get = async () => receipt;
        await assert.rejects(lifecycle.requireBandVersion(request, 'BANDS', 1), /not confirmed/);
    }
    SERVICE.DefaultScoreBandSetVersionService.get = read;
    SERVICE.DefaultScoreBandSetService.get = async () => { throw Error('A historical pin must not read the current pointer'); };
    assert.strictEqual((await lifecycle.requireBandVersion(request, 'BANDS', '1')).version, 1);
    await assert.rejects(lifecycle.requireBandVersion({ ...request, authData:{ tenant:'other' } }, 'BANDS', 1), /tenant/);
    for (const invalid of [0, -1, true, '1.0', '01']) await assert.rejects(lifecycle.requireBandVersion(request, 'BANDS', invalid), /published version/);
    SERVICE.DefaultScoreBandSetService.get = async () => ({ result:[{ ...band, code:'OTHER' }] });
    await assert.rejects(lifecycle.currentBandVersion(request, 'BANDS'), /not confirmed/);
    SERVICE.DefaultScoreBandSetService.get = current;
    const created = await lifecycle.createRuleSet({
        tenant:'default',
        authData:{ loginId:'creator' },
        model:{
            code:'POLICY', lastSimulation:{sourceHash:'from-input'}, approval:{status:'PENDING'},
            consumerModule:'sample',
            policyType:'SCORE',
            propertyProviderCode:'sample',
            scopeType:'DOMAIN',
            scopeCode:'TEST',
            scoreBandSetCode:'BANDS',
            definition:{ groups:[] }
        }
    });
    assert.strictEqual(created.data.status, 'DRAFT');
    assert.strictEqual(created.data.lastSimulation, undefined);
    assert.strictEqual(created.data.approval, undefined);
    for (const returned of [null, {failed:true,result:{modifiedCount:1}},
        {code:'ERR_UPD_00000',result:{modifiedCount:1}}, {result:{acknowledged:false,modifiedCount:1}},
        {result:{matchedCount:0,modifiedCount:1}}])
        assert.throws(() => lifecycle.assertDraftWrite(returned), /could not be confirmed/);
    await assert.rejects(lifecycle.createDraft(request, {save:async input => {
        assert.strictEqual(input.options.insertOnly, true);
        return {result:{...input.model,tenant:'other'}};
    }}, created.data), /could not be confirmed/);
    const auditOwner = require('../src/service/defaultRuleAuditService');
    const event = {ruleSetCode:'POLICY', draftRevision:1, eventType:'RULE_SET_CREATED'};
    await assert.rejects(auditOwner.record(request,event), /audit persistence/);
    for (const returned of [{result:{...event,actor:'wrong'}},
        {failed:true,result:{...event,outcome:'SUCCESS'}}]) {
        SERVICE.DefaultRuleAuditEventService = {save:async () => returned};
        await assert.rejects(auditOwner.record(request,event), /audit persistence/);
    }
    SERVICE.DefaultRuleAuditEventService = {save:async input => ({code:'SUC_SAVE_00000',result:input.model})};
    assert.strictEqual((await auditOwner.record(request,event)).ruleSetCode,'POLICY');
    assert.strictEqual(created.data.validation.valid, false,
        'business users must be able to save an incomplete draft before it is publishable');

    const matching = {
        ...created.data,
        draftRevision:1,
        lastSimulation:{
            draftRevision:1,
            sourceHash:'hash-1',
            bandSetCode:'BANDS',
            bandSetVersion:1
        }
    };
    assert.strictEqual((await lifecycle.assertCurrentSimulation({ tenant:'default' }, matching)).version, 1);

    await assert.rejects(
        lifecycle.assertCurrentSimulation({ tenant:'default' }, {
            ...matching,
            draftRevision:2
        }),
        /successful simulation/
    );

    rows.POLICY.lastSimulation = matching.lastSimulation;
    rows.POLICY.approval = { status:'REJECTED' };
    await lifecycle.updateRuleSetDraft({ tenant:'default', ruleSetCode:'POLICY', model:{ definition:{ groups:[] }, lastSimulation:{ forged:true }, approval:{ status:'APPROVED' } } });
    assert.strictEqual(rows.POLICY.draftRevision, 2);
    assert.strictEqual(rows.POLICY.lastSimulation, undefined);
    assert.strictEqual(rows.POLICY.approval, undefined);
    rows.POLICY.status = 'ACTIVE';
    rows.POLICY.currentVersion = 1;
    rows.POLICY.lastSimulation = matching.lastSimulation;
    rows.POLICY.approval = { status:'APPROVED' };
    await lifecycle.prepareNextRuleSetDraft({ tenant:'default', ruleSetCode:'POLICY' });
    assert.strictEqual(rows.POLICY.status, 'DRAFT');
    assert.strictEqual(rows.POLICY.draftRevision, 3);
    ['validation','lastSimulation','approval'].forEach(key => assert.strictEqual(rows.POLICY[key], undefined));
    const head = {code:'RULE', draftRevision:2, currentVersion:0};
    const data = {code:'RULE_v1',ruleSetCode:'RULE',version:1,status:'ACTIVE',active:true};
    let snapshots = [], updates = [];
    const immutable = {save:async input => {
        assert.equal(input.options.insertOnly,true);
        assert.equal(input.tenant,request.tenant);
        assert.equal(input.authData,request.authData);
        snapshots.push(structuredClone(input.model));
        return {code:'SUC_SAVE_00000',result:{...input.model}};
    }};
    const mutable = {update:async input => { updates.push(input); return {code:'SUC_UPD_00000',result:{modifiedCount:1}}; }};
    await lifecycle.commitPublishedVersion(request,head,{...data},immutable,mutable,{});
    assert.equal(snapshots[0].draftRevision,2);
    assert.match(snapshots[0].checksum,/^[0-9a-f]{64}$/);
    assert.deepEqual(updates[0].query,{code:'RULE',status:'DRAFT',draftRevision:2,currentVersion:0});
    await assert.rejects(lifecycle.commitPublishedVersion(request,head,{...data},
        {save:async r => ({failed:true,result:r.model})},mutable,{}),/immutable version/);
    assert.equal(updates.length,1);
    await assert.rejects(lifecycle.commitPublishedVersion(request,head,{...data},immutable,
        {update:async () => ({code:'SUC_UPD_00000',result:{matchedCount:0,modifiedCount:0}})},{}),/draft write/);
    assert(audit.some(event => event.eventType === 'RULE_SET_CREATED'));
    console.log('Rules draft-first authoring and current-simulation governance contracts validated');
})().finally(() => {
    delete global.SERVICE;
    delete global.CONFIG;
}).catch(error => {
    console.error(error);
    process.exitCode = 1;
});
