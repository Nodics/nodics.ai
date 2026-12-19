/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module commsSchema/test/communicationTemplateImportTenantContract
 * @description Exercises template partition selection, release qualification, generated write guards and unchanged unrelated schema behavior.
 * @layer test
 * @owner commsSchema
 * @override Preserve nImport's existing header and receipt checks, source provenance and Communication's tenant boundary.
 */
'use strict';
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const scope = require('../src/service/defaultCommunicationTemplateImportScopeService');
const routes = require('../src/pipelines/pipelines').processFileDataImportPipeline.nodes;
const hooks = require('../src/interceptors/interceptors');
const file = require('../../../../nodics.foundation/modules/nData/nImport/import/src/service/process/file/defaultFileDataImportProcessService');
const reader = require('../../../../nodics.foundation/modules/nData/nImport/jsImport/src/service/init/defaultJsFileDataProcessService');
const releases = require('../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService');
const diagnostics = require('../../../../nodics.foundation/modules/nData/nImport/import/src/service/diagnostics/defaultImportDiagnosticsService');
let writes;

/** Constructs an ordinary finalized file with a fresh import run and tenant-specific processed keys. */
function request(schemaName, models, tenant, tenants) {
    return { tenant, fileName: 'synthetic-template', dataFiles: { 'synthetic-template': { processed: [] } },
        fileData: { header: { options: { moduleName: 'commsSchema', schemaName, operation: 'saveAll', tenants } },
            models: Object.fromEntries(models.map((row, n) => [String(n), row])) }, importRun: { summary: { recordsSucceeded: 0 } } };
}

/** Runs the Communication stage with the original nImport file worker and generated preSave guard. */
function run(input) {
    return new Promise((resolve, reject) => {
        const response = {};
        scope.selectFinalized(input, response, { nextSuccess: () => resolve(response),
            error: (_r, _s, error) => reject(error) });
    });
}

/** Installs a synthetic storage boundary behind the actual nImport batch dispatcher. */
beforeEach(() => {
    writes = [];
    global._ = require('lodash');
    global.UTILS = { isArray: Array.isArray };
    global.CONFIG = { get: () => ({ batchImport: { enabled: true, size: 8 } }) };
    global.NODICS = { getActiveTenants: () => ['a', 'b'], getModule: () => undefined };
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message || code); this.code = code; } } };
    CLASSES.DataImportError = CLASSES.NodicsError;
    global.SERVICE = { DefaultFileDataImportProcessService: { ...file, LOG: { debug() {}, warn() {} } },
        DefaultImportDiagnosticsService: diagnostics,
        DefaultPipelineService: { start: async (pipeline, input) => {
            assert.equal(pipeline, 'processModelImportPipeline');
            for (const model of [].concat(input.dataModel)) {
                scope.guardSave({ tenant: input.tenant, model, schemaModel: input.header.options, query: { tenant: model.tenant } });
                writes.push([input.tenant, model.code]);
            }
            return [].concat(input.dataModel);
        } },
    };
});

test('mixed files dispatch only each authored partition; header admission and retries stay with nImport', async () => {
    for (const name of ['commsTemplate', 'commsTemplateVersion']) {
        const rows = [{ tenant: 'b', code: 'B' }, { tenant: 'a', code: 'A' }];
        const both = request(name, rows);
        await run(both);
        assert.deepEqual(writes.splice(0), [['a','A'],['b','B']]);
        assert.equal(both.importRun.summary.recordsSucceeded, 2);
        assert.equal(both.importRun.summary.recordsSkipped, 2);
        assert.deepEqual(both.dataFiles[both.fileName].processed, ['a:1','b:0']);
        await run(both);
        assert.deepEqual(writes, []);
        const one = request(name, rows, 'b');
        await run(one);
        assert.deepEqual(writes.splice(0), [['b','B']]);
        assert.equal(one.importRun.summary.recordsSucceeded, 1);
        assert.equal(one.importRun.summary.recordsSkipped, 1);
        const excluded = request(name, rows, 'b', ['a']);
        await run(excluded);
        assert.deepEqual(writes, []);
        assert.deepEqual(excluded.importRun.tenantExclusions, [{ requestedTenant: 'b', headerTenants: ['a'] }]);
        const invalid = request(name, [...rows,{ code: 'missing-original-partition' }], 'a');
        await assert.rejects(run(invalid), { code: 'ERR_IMP_00003' });
        assert.deepEqual(writes, []);
    }
});

test('source-only baseline records cannot join a later delta or create a wrong-tenant CURRENT receipt', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-comms-template-scope-'));
    try {
        const base = path.join(dir, 'owner.cjs'), delta = path.join(dir, 'delta.cjs');
        fs.writeFileSync(base,"module.exports={retained:{tenant:'b',code:'source-only'},one:{tenant:'a',code:'approved',active:true}};");
        fs.writeFileSync(delta,"module.exports={one:{code:'selected'}};");
        const composed = await reader.handleFiles({}, {}, [base, delta]);
        const rows = Object.values(reader.selectSourceModels(composed,[delta]));
        assert.deepEqual(rows,[{ tenant:'a', code:'selected', active:true }]);
        const status = [];
        const release = { releaseCode:'comms:synthetic', moduleName:'comms', dataType:'sample', version:'0.0.0', checksum:'sealed' };
        const owner = { ...releases, activeExecutions: new Map(), preflightPrerequisitePlan: async () => {},
            validateReleaseTargets: async () => true, operationReleases: async plan => plan.releases,
            executablePlan: plan => plan, assertPrerequisiteReceipts: async () => {}, resolveCompositionSources: async (_plan, r) => [r],
            recordInstallation: async (plan, _release, _run, state) => { status.push([plan.tenant, state]); },
            createImportRequest: (_request, plan) => request('commsTemplate', rows, plan.tenant),
            invokeImport: run, assertPrerequisiteImportOutcome: () => {}, publicReferenceReleases: () => [], operationRelease: () => release };
        await assert.rejects(owner.executePreparedPlan({}, { tenant:'b', dataType:'sample', releases:[release] }), /zero-work/);
        assert.deepEqual(writes, []);
        assert.deepEqual(status, [['b','RUNNING'],['b','FAILED']]);
        await owner.executePreparedPlan({}, { tenant:'a', dataType:'sample', releases:[release] });
        assert.deepEqual(writes, [['a','selected']]);
        assert.deepEqual(status.slice(-2), [['a','RUNNING'],['a','CURRENT']]);
    } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});

test('direct imports retain selected scope; unrelated Profile tenant values preserve their original meaning', async () => {
    const rows = [{ tenant: 'a', code: 'first' },{ tenant: 'b', code: 'second' }];
    const direct = { tenant:'b', models: [...rows], header:{options:{moduleName:'commsSchema',schemaName:'commsTemplate'}} };
    scope.selectDirect(direct);
    assert.deepEqual(direct.models,[rows[1]]);
    const profile = { tenant:'a', models: [...rows], header:{options:{moduleName:'profile',schemaName:'enterprise'}} };
    scope.selectDirect(profile);
    assert.deepEqual(profile.models, rows);
    const ordinary = request('enterprise', rows,'a');
    ordinary.fileData.header.options.moduleName = 'profile';
    let forwarded;
    SERVICE.DefaultFileDataImportProcessService.processModels = (input, response, progress) => {
        forwarded = input;
        return progress.nextSuccess(input, response);
    };
    await run(ordinary);
    assert.equal(forwarded, ordinary);
    assert.deepEqual(writes,[]);
    const fields = { schemaModel:{moduleName:'commsSchema',schemaName:'commsTemplate'},tenant:'a',model:rows[0] };
    assert.doesNotThrow(() => scope.guardSave(fields));
    assert.throws(() => scope.guardSave({...fields,model:rows[1]}),{code:'ERR_AUTH_00003'});
    assert.throws(() => scope.guardSave({...fields,query:{tenant:'b'}}),{code:'ERR_AUTH_00003'});
    assert.deepEqual(routes, { processModels: { handler: 'DefaultCommunicationTemplateImportScopeService.selectFinalized' } });
    for (const name of ['commsTemplate','commsTemplateVersion']) {
        assert.equal(hooks[name+'ImportScope'].trigger,'import');
        assert.equal(hooks[name+'WriteScope'].trigger,'preSave');
    }
});

test('portable templates require one matching signed destination and never change a retained source', async () => {
    SERVICE.DefaultSecuredRequestPipelineService = { getGrantedPermissions: () => ['import.sample.run'],
        isPermissionGranted: (permission, assigned) => assigned.includes(permission) };
    for (const name of ['commsTemplate', 'commsTemplateVersion']) {
        const row = Object.freeze({ code: 'portable' });
        const input = request(name, [row], 'b');
        input.authData = { principalType: 'human', tokenType: 'access', loginId: 'operator', entCode: 'shop', tenant: 'b' };
        input.fileData.header.options.useRequestTenant = true;
        await run(input);
        assert.deepEqual(writes.splice(0), [['b', 'portable']]);
        assert.equal(row.tenant, undefined);
        const direct = { ...input, header: input.fileData.header, models: [row] };
        scope.selectDirect(direct);
        assert.deepEqual(direct.models, [{ code:'portable', tenant:'b' }]);
        for (const tenant of [undefined, 'a']) {
            await assert.rejects(run({ ...input, tenant }));
        }
        assert.throws(() => scope.selectDirect({ ...direct, models: [{...row, tenant:'a'}] }));
        assert.throws(() => scope.selectDirect({ ...direct, models:[row], authData:undefined }));
        assert.deepEqual(writes, []);
    }
});
