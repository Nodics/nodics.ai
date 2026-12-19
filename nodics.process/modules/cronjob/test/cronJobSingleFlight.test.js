/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - Copyright (c) 2026. Governed by the root LICENSE. */
/**
 * @module cronjob/test/cronJobSingleFlight
 * @description Exercises real owner wrappers with a held target across concurrent commands, natural ticks,
 *   stop, and recovery.
 * @layer test
 * @owner cronjob
 * @override Extend the cronjob test fixtures and expectations when this owner contract changes.
 */
const {test}=require('node:test');const assert=require('node:assert/strict');const _=require('lodash');
const runtime=require('../src/service/cronjob/defaultCronJobRuntimeService');const CronJob=require('../src/lib/cronJob');const handler=require('../src/service/trigger/defaultCronJobTriggerHandlerService');
const log={debug(){},info(){},warn(){},error(){}};class NodicsError extends Error{constructor(code,message){super(message||code);this.code=code;}};
let calls=0,release,writes=[];global.UTILS={isBlank:_.isEmpty};global.CONFIG={get:k=>k==='nodeId'?'node-test':undefined};global.CLASSES={CronJob,NodicsError,CronJobError:NodicsError};global.NODICS={getServerState:()=> 'started',getInternalAuthToken:()=> 'unused'};global.ENUMS={CronJobState:Object.fromEntries(['CREATED','RUNNING','ACTIVE','PAUSED','STOPED'].map(k=>[k,{key:k}])),CronJobStatus:{SUCCESS:{key:'SUCCESS'},ERROR:{key:'ERROR'}}};
global.SERVICE={DefaultCronJobRuntimeService:runtime,DefaultLoggerService:{createLogger:()=>log},DefaultIdentityGovernanceService:{getSystemAuthData:()=>({isSystem:true})},DefaultCronJobService:{update:async r=>{writes.push(r);return {code:"SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 }};}},DefaultPipelineService:{start:(name)=>{assert.equal(name,'defaultCronJobTriggerHandlerPipeline');calls++;return new Promise(r=>{release=r;});}}};runtime.LOG=log;handler.LOG=log;
const def=code=>({tenant:'tenant-test',code,runOnNode:'node-test',trigger:{expression:'0 0 0 1 1 *'},start:new Date(Date.now()-1000),jobDetail:{external:{uri:'http://synthetic.invalid'}},runOnInit:false});
const flush=()=>new Promise(r=>setImmediate(r));
test('concurrent manual admissions and natural ticks share one real pooled execution; skipped work is not replayed',async()=>{const d=def('shared');await runtime.createJob('unused',d);const job=runtime.jobPool[d.tenant][d.code];job.startJob(true);const rr=await Promise.allSettled([runtime.runJob('unused',{...d}),runtime.runJob('unused',{...d})]);assert.equal(rr.filter(x=>x.status==='fulfilled').length,1);assert.equal(calls,1);assert.equal(job.isRunning(),true);job.getCronJob().fireOnTick();await flush();assert.equal(calls,1);assert(writes.some(r=>r.model.lastSkippedAt));await assert.rejects(runtime.updateJob('unused',d),e=>e.code==='ERR_JOB_00006');job.stopJob(true);assert.equal(job.isRunning(),true);release();await flush();assert.equal(job.isRunning(),false);assert.equal(job.getIdleState(),'STOPED');await flush();assert.equal(calls,1);await runtime.runJob('unused',d);assert.equal(calls,2);release();await flush();job.stopJob(true);});
test('simultaneous first use converges on one pooled wrapper without temporary timers',async()=>{const d=def('first');const n=calls;const rr=await Promise.allSettled([runtime.runJob('unused',d),runtime.runJob('unused',{...d})]);assert.equal(rr.filter(x=>x.status==='fulfilled').length,1);assert.equal(calls,n+1);release();await flush();});
test('expired and wrong-node manual work is rejected without target dispatch',async()=>{const n=calls;await assert.rejects(runtime.runJob('unused',{...def('expired'),end:new Date(Date.now()-1)}));await assert.rejects(runtime.runJob('unused',{...def('remote'),runOnNode:'remote'}));assert.equal(calls,n);});
test('failure persistence stores bounded attribution and follows actual stopped timer state',async()=>{const d=def('failed');await runtime.createJob('unused',d);const job=runtime.jobPool[d.tenant][d.code];const error=new NodicsError('ERR_TEST_00001','Authorization: secret must not be saved');await new Promise(resolve=>handler.handleError({job,definition:d},{error},{reject:resolve}));const saved=writes.at(-1).model;assert.equal(saved.state,'STOPED');assert.equal(saved.status,'ERROR');assert.deepEqual(saved.log,[{code:'ERR_TEST_00001',target:'external',message:'Scheduled execution failed. Inspect the target and its owner diagnostics before an explicit retry.'}]);assert(!JSON.stringify(saved).includes('secret'));});
test('async replacement closes manual and lifecycle admission until the original wrapper is replaced',async()=>{const d=def('replace');await runtime.createJob('unused',d);const original=runtime.jobPool[d.tenant][d.code];let stop;original.stopJob=()=>new Promise(r=>{stop=r;});const a=runtime.updateJob('unused',d);await assert.rejects(runtime.updateJob('unused',{...d}),e=>e.code==='ERR_JOB_00006');await assert.rejects(runtime.removeJob(d.tenant,d.code),e=>e.code==='ERR_JOB_00006');await assert.rejects(runtime.runJob('unused',d),e=>e.code==='ERR_JOB_00006');await assert.rejects(runtime.startJob(d.tenant,d.code),e=>e.code==='ERR_JOB_00006');await assert.rejects(runtime.resumeJob(d.tenant,d.code),e=>e.code==='ERR_JOB_00006');stop('stopped');await a;const next=runtime.jobPool[d.tenant][d.code];assert.notEqual(next,original);await runtime.runJob('unused',d);assert.equal(next.isRunning(),true);release();await flush();});
test('single-job service admission preserves the existing busy conflict instead of a generic 500 envelope',async()=>{const d=def('conflict');const service={...require('../src/service/cronjob/defaultCronJobService'),acceptingWork:true,getTenantsJobs:async()=>[d]};global.SERVICE.DefaultCronJobConfigurationService={getDefaultQuery:()=>({active:true})};await service.runJob({tenant:d.tenant,query:{code:d.code}});await assert.rejects(service.runJob({tenant:d.tenant,query:{code:d.code}}),e=>e.code==='ERR_JOB_00006');release();await flush();});

test('a stopped wrapper cannot rearm its timer when an earlier start pipeline completes', async (t) => {
    const definition = def('stopWhileStarting');
    await runtime.createJob('unused', definition);
    const job = runtime.jobPool[definition.tenant][definition.code];
    const pipeline = SERVICE.DefaultPipelineService;
    const previous = pipeline.start;
    t.after(() => { pipeline.start = previous; job.stopJob(true); });
    let finish;
    pipeline.start = name => name === 'defaultCronJobStartHandlerPipeline'
        ? new Promise(resolve => { finish = resolve; })
        : Promise.resolve();
    const timer = job.getCronJob();
    let armed = 0;
    const originalStart = timer.start.bind(timer);
    timer.start = () => { armed++; return originalStart(); };
    const pending = job.startJob();
    job.stopJob(true);
    finish();
    await pending;
    assert.equal(armed, 0);
    assert.equal(job.isActive(), false);
});

test('only a missing Cron boundary is open; stored invalid dates cannot admit target work', async () => {
    const normalize = require('../src/service/interceptor/defaultStartValueValidatorInterceptorService');
    const now = new Date();
    const historical = {start:0,end:now.toISOString()};
    await normalize.convertToDate({model:historical});
    assert.equal(historical.start.getTime(),0);
    assert.equal(historical.end.getTime(),now.getTime());
    const missing = {};
    await normalize.convertToDate({model:missing});
    assert.ok(Number.isFinite(missing.start.getTime()));
    assert.equal(missing.end,undefined);
    for (const values of [{start:true},{start:new Date(NaN)},{end:'unknown'},{start:2,end:1}]) {
        await assert.rejects(normalize.convertToDate({model:values}));
    }
    const before = calls;
    for (const values of [{start:'invalid'}, {end:'invalid'}, {start:new Date(Date.now()+60000).toISOString()}]) {
        const definition = {...def('heldWindow'),...values};
        await assert.rejects(runtime.createJob('unused',definition));
        await assert.rejects(runtime.runJob('unused',definition));
        assert.equal(runtime.jobPool[definition.tenant]?.heldWindow,undefined);
    }
    assert.equal(calls,before);
});

test('firing proof requires the original running wrapper, current node, exact timestamp and active timer', async t => {
    const definition = def('proof');
    await runtime.createJob('unused', definition);
    const job = runtime.jobPool[definition.tenant][definition.code];
    t.after(() => { if (job.isActive()) job.stopJob(true); });
    job.startJob(true);
    job.getCronJob().fireOnTick();
    await flush();
    const at = job.getDefinition().startTime.toISOString();
    assert.equal(runtime.ownsFiring(job, definition.tenant, definition.code, at), true);
    assert.equal(runtime.ownsFiring({ ...job }, definition.tenant, definition.code, at), false);
    assert.equal(runtime.ownsFiring(job, 'foreign', definition.code, at), false);
    assert.equal(runtime.ownsFiring(job, definition.tenant, definition.code, 'wrong'), false);
    job.stopJob(true);
    assert.equal(runtime.ownsFiring(job, definition.tenant, definition.code, at), false);
    release(); await flush();
});
