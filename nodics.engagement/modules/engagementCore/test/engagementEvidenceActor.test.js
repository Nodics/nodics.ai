/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module engagementCore/test/engagementEvidenceActor
 * @description Verifies tenant-bound persistence and privacy receipt filtering.
 * @layer test
 * @owner engagementCore
 * @override Extend the engagementCore test fixtures and expectations when this owner contract changes.
 */
// @nodics-capability-behavior @nodics-area engagement

const assert = require('node:assert/strict');
const test = require('node:test');
const repository = require('../src/service/defaultEngagementOperationsEvidenceRepositoryService');
const operations = require('../src/service/defaultEngagementOperationService');
const privacy = require('../../engagementApi/src/service/defaultEngagementPrivacyOperationsService');
const schemaAccess = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultSchemaAccessHandlerService');
const operationalGroups = require('../config/properties').schemaPolicies.engagementCore.operational.accessGroups;

test('operation and privacy receipts preserve authenticated tenant, schema groups and export masking', async () => {
    const tenant = 'tenantA';
    const auth = { tenant, userGroups: ['employeeUserGroup'], principalId: 'operator' };
    const request = { authData: auth, tenant, payload: { operation: 'EXPORT' }, domainType: 'CONTACT' };
    const entered = [];
    const enforce = input => {
        const point = schemaAccess.getAccessPoint(input.authData, operationalGroups, input);
        assert.equal(point, 10);
        assert.equal(input.authData, auth);
        assert.equal(input.tenant, tenant);
        entered.push(input);
        return { code: input.model ? 'SUC_SAVE_00000' : 'SUC_FIND_00000', result: input.model || [] };
    };
    global.CLASSES = { NodicsError: class extends Error {
        constructor(code, message) { super(message); this.code = code; }
    } };
    global.NODICS = { getServerState: () => 'started' };
    global.UTILS = { isBlank: value => !Object.keys(value).length };
    global.SERVICE = {
        DefaultEngagementOperationsEvidenceRepositoryService: repository,
        DefaultEngagementBatchRunService: { get: enforce, save: enforce },
        DefaultEngagementExportEvidenceService: { save: enforce },
        DefaultEngagementRepairCaseService: { save: enforce },
        DefaultEngagementPrivacyCaseService: { save: enforce },
        DefaultContactSubmissionOperationService: { privacy: async () => ({ record: { tenant }, result: { data: {} } }) },
        DefaultEngagementPrivacyService: { evidence: record => ({ tenant: record.tenant, code: 'privacy' }) }
    };
    const ports = operations.executionPorts(request);
    await ports.findReceipt(tenant, 'key');
    await ports.saveReceipt({ tenant, code: 'batch' });
    const result = await ports.saveExport({ tenant, rows: [{ protected: true }] });
    assert.deepEqual(result.rows, [{ protected: true }]);
    assert.equal(Object.hasOwn(entered.at(-1).model, 'rows'), false);
    await ports.saveRepair({ tenant, repairedAt: 'from-preview' });
    assert.equal(Object.hasOwn(entered.at(-1).model, 'repairedAt'), false);
    await privacy.execute(request);
    assert.equal(entered.length, 5);
    assert.deepEqual(entered[0].query, { tenant, idempotencyKey: 'key' });
    assert.equal(schemaAccess.getAccessPoint({ tenant, userGroups: ['customerUserGroup'] }, operationalGroups, { tenant }), 0);
    const noAccess = error => error.code === 'ERR_ENG_00007';
    await assert.rejects(ports.findReceipt('tenantB', 'key'), noAccess);
    await assert.rejects(ports.saveReceipt({ tenant: 'tenantB' }), noAccess);
    await assert.rejects(repository.savePrivacy({ tenant }, { tenant, authData: { tenant, groups: ['adminGroup'] } }), noAccess);
    await assert.rejects(repository.saveExport({ tenant }, { tenant, authData: { ...auth, tenant: 'tenantB' } }), noAccess);
    assert.equal(entered.length, 5);
});

test('replay absence and audit persistence require unambiguous generated owner evidence', async t => {
    const prior = { SERVICE: global.SERVICE, CLASSES: global.CLASSES };
    t.after(() => { for (const [key, value] of Object.entries(prior)) {
        if (value === undefined) delete global[key]; else global[key] = value;
    } });
    global.CLASSES = { NodicsError: class extends Error { constructor(code,message) { super(message); this.code=code; } } };
    const tenant='t', idempotencyKey='original', request={ tenant, authData: { tenant, userGroups: ['employeeUserGroup'] } };
    const row={tenant,idempotencyKey,status:'COMPLETED',correlationId:'request'};
    let read, saved;
    const generated={get:async input=>{ assert.deepEqual(input.searchOptions,{pageSize:2,pageNumber:1}); return read; }, save:async()=>saved};
    global.SERVICE={DefaultEngagementBatchRunService:generated,DefaultEngagementExportEvidenceService:generated,
        DefaultEngagementRepairCaseService:generated,DefaultEngagementPrivacyCaseService:generated};
    for(const result of [null, {}, {code:'ERR_FIND_00003',result:[]}, {code:'SUC_FIND_00000',result:[],acknowledged:false},
        {code:'SUC_FIND_00000',result:[],count:2}, {code:'SUC_FIND_00000',result:[row,row]},
        {code:'SUC_FIND_00000',result:[{...row,tenant:'other'}]}, {code:'SUC_FIND_00000',result:[{...row,idempotencyKey:'changed'}]}]){
        read=result; await assert.rejects(repository.findBatch(tenant,idempotencyKey,request),{code:'ERR_ENG_00007'});
    }
    read={code:'SUC_FIND_00000',result:[],count:0};assert.equal(await repository.findBatch(tenant,idempotencyKey,request),undefined);
    read={code:'SUC_FIND_00000',result:[row],count:1};assert.deepEqual(await repository.findBatch(tenant,idempotencyKey,request),row);
    for(const method of ['saveBatch','saveExport','saveRepair','savePrivacy']){
        for(const result of [null,{code:'ERR_SAVE_00000',result:row},{code:'SUC_SAVE_00000',acknowledged:false,result:row},
            {code:'SUC_SAVE_00000',result:{...row,tenant:'other'}},{code:'SUC_SAVE_00000',result:{...row,correlationId:'changed'}}]){
            saved=result;await assert.rejects(repository[method](row,request),{code:'ERR_ENG_00007'});
        }
        saved={code:'SUC_SAVE_00000',result:{...row,code:'generated'}};
        const receipt=await repository[method](row,request);
        assert.equal(method==='saveExport'?receipt.evidence.code:receipt.code,'generated');
    }
});

test('privacy redaction rechecks the exact customer record, revocation and revision at its model owner', async t => {
    const preceding = global.SERVICE;
    t.after(() => { global.SERVICE = preceding; });
    const core = require('../src/service/defaultEngagementPrivacyService');
    for (const [domain, moduleName, operationName, repoName, schema, field, purge] of [
        ['CONTACT', 'contactSubmission', 'ContactSubmission', 'ContactRequest', 'ContactRequest', 'message', undefined],
        ['REVIEW', 'customerReview', 'CustomerReview', 'CustomerReview', 'CustomerReview', 'body', 'structuredAnswers'],
        ['TESTIMONIAL', 'testimonial', 'Testimonial', 'Testimonial', 'TestimonialCandidate', 'originalText', 'provenance'],
    ]) {
        const service = require('../../' + moduleName + '/src/service/default' + operationName + 'OperationService');
        const repo = require('../../' + moduleName + '/src/service/default' + repoName + 'RepositoryService');
        const auth = { tenant: 'A', entCode: 'merchant', tokenType: 'access', principalId: 'operator', userGroups: ['employeeUserGroup'] };
        const input = { tenant: 'A', authData: auth, domainType: domain, domainCode: 'one', correlationId: 'proof',
            payload: { operation: 'ANONYMIZE', purpose: 'authorized record correction' } };
        let row = { tenant: 'A', enterpriseCode: 'merchant', code: 'one', revision: 1, ownerId: 'person', [field]: 'example' };
        if (purge) row[purge] = { test: true };
        let beforeUpdate, reply, writes = 0, receipts = 0;
        const owner = {
            async get(query) {
                assert.equal(query.tenant, input.tenant);
                assert.equal(query.authData, auth);
                return { code: 'SUC_FIND_00000', count: 1, result: [structuredClone(row)] };
            },
            async update(change) {
                assert.equal(change.authData, auth);
                assert.deepEqual(change.options, { upsert: false, returnModified: true });
                const expected = change.query;
                if (beforeUpdate) beforeUpdate();
                if (reply) return reply;
                if (expected.tenant !== row.tenant || expected.code !== row.code || expected.revision !== row.revision ||
                    expected.legalHold.$ne === row.legalHold) return { result: { modifiedCount: 0, models: [] } };
                writes++;
                Object.assign(row, change.model.$set);
                for (const name of Object.keys(change.model.$unset || {})) delete row[name];
                return { result: { acknowledged: true, modifiedCount: 1, models: [structuredClone(row)] } };
            },
        };
        global.SERVICE = {
            ['Default' + operationName + 'OperationService']: service,
            ['Default' + repoName + 'RepositoryService']: repo,
            ['Default' + schema + 'Service']: owner,
            DefaultEngagementPrivacyService: core,
            DefaultEngagementOperationsEvidenceRepositoryService: { async savePrivacy(evidence) { receipts++; return { ...evidence, code: 'receipt' }; } },
            DefaultTestimonialPolicyService: require('../../testimonial/src/service/defaultTestimonialPolicyService'),
            DefaultCustomerReviewGovernanceService: require('../../customerReview/src/service/defaultCustomerReviewGovernanceService'),
        };
        await assert.rejects(privacy.execute({ ...input, payload: { ...input.payload, operation: 'UNKNOWN' } }), { code: 'ERR_ENG_00000' });
        assert.equal(receipts, 0); assert.equal(writes, 0);
        beforeUpdate = () => { row.legalHold = true; };
        await assert.rejects(privacy.execute(input));
        assert.equal(receipts, 0); assert.equal(row[field], 'example');
        beforeUpdate = undefined;
        assert.equal((await privacy.execute(input)).status, 'DENIED_LEGAL_HOLD');
        assert.equal(writes, 0);
        row.legalHold = false; beforeUpdate = () => { row.revision++; };
        await assert.rejects(privacy.execute(input));
        assert.equal(writes, 0); beforeUpdate = undefined;
        reply = { success: false, result: { models: [row], modifiedCount: 1 } };
        await assert.rejects(privacy.execute(input));
        assert.equal(receipts, 1); reply = undefined;
        const result = await privacy.execute(input);
        assert.equal(result.status, 'COMPLETED'); assert.equal(result.result.changed, true);
        assert.equal(row[field], '[ANONYMIZED]'); assert.equal(row.ownerId, 'ANONYMIZED');
        if (purge === 'provenance') assert.deepEqual(row.provenance, {});
        else if (purge) assert.equal(Object.hasOwn(row, purge), false);
        const revision = row.revision;
        assert.equal((await privacy.execute(input)).result.changed, false);
        assert.equal(row.revision, revision); assert.equal(writes, 1);
    }
});
