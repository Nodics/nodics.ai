/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module protectedWait.test
 * @description Protect Workflow manual review handoff, negative decisions and original actor.
 * @owner workflow
 * @layer test
 * @override Preserve the owner scope and the negative cases.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const runtime=require('../src/service/operation/defaultProcessRuntimeLifecycleService');
const sample=require('../data/sample-v001/records/process/manualReview.json').definitions[0];
global.CLASSES={NodicsError:Error};
test('only the actual signed Workflow review shape is accepted',()=>{
 const child={...sample,contributionOwner:'workflow'};
 assert.equal(runtime.childReview(child),'reviewWork');
 assert.throws(()=>runtime.childReview({...child,contributionOwner:'cms'}));
 assert.throws(()=>runtime.childReview({...child,policy:{actorPolicy:sample.policy.actorPolicy}}));
 assert.throws(()=>runtime.childReview({...child,graph:{...sample.graph,nodes:[...sample.graph.nodes,{type:'ACTION'}]}}));
});
test('a rejected, changed or unauthored child never joins as an approval',async()=>{
 const task={active:true,instanceCode:'child',nodeCode:'reviewWork',status:'COMPLETED',completedBy:'reviewer',completedAt:new Date(),decision:{approved:true}};
 const owner={...runtime,taskService:()=>({}),readOwnedStartRecord:async()=>task};
 const run=()=>owner.confirmChildReview({authData:{entCode:'shop'}},{reviewNode:'reviewWork',dispatchedBy:'employee'},
    {code:'child',context:{enterpriseCode:'shop',requestedBy:'employee'}});
 await run();
 task.active=false;
 await assert.rejects(run());
 task.active=true;
 task.decision.approved=false;
 await assert.rejects(run());
 task.decision.approved=true;
 task.completedBy='';
 await assert.rejects(run());
});
