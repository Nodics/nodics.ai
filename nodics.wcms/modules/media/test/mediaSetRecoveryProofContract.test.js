/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/test/mediaSetRecoveryProofContract
 * @description Exercises physical checksums, complete membership and recovery-window identity for partial Media Sample adoptions.
 * @layer test
 * @owner media
 * @override Preserve exact source bytes, original ownership and exhaustive member discovery.
 */
const assert=require('node:assert/strict');
const test=require('node:test');
const {createHash}=require('node:crypto');
const base=require('../src/service/set/defaultMediaSetSampleContributionService');
test('Media proves original set identity and complete current public source bytes without writing',async t=>{
  const original=global.SERVICE,error=global.CLASSES;t.after(()=>{global.SERVICE=original;global.CLASSES=error;});
  global.CLASSES={NodicsError:class extends Error{constructor(code,m){super(m);this.code=code;}}};
  const globals=global.NODICS;t.after(()=>{global.NODICS=globals;});
  const definition={accessGroups:{default:['userGroup']}};
  global.NODICS={getModule:()=>({rawSchema:{mediaSet:{definition},mediaSetEntry:{definition}}})};
  let allowed=true, hidden=false, extra=false, replaced=false;
  const window={startedAt:'2026-01-01T01:00:00Z',failedAt:'2026-01-01T01:05:00Z'}, bytes=Buffer.from('shipped source');
  const checksum=b=>createHash('sha256').update(b).digest('hex');
  const identities=['blog','news'];const rows={};
  const set={code:'gallery',businessPurpose:'EDITORIAL',accessGroups:['userGroup'],_id:'a'.repeat(24),created:'2026-01-01T01:01:00Z',updated:'2026-01-01T01:01:00Z'};
  const asset={_id:'b'.repeat(24),created:'2025-12-31T23:00:00Z',updated:'2025-12-31T23:00:00Z',active:true,status:'READY',versionId:1,
    checksum:checksum(bytes),access:'PUBLIC',sizeBytes:bytes.length,folderCode:'cmsAssets',formatCode:'original',mimeType:'image/png',businessPurpose:'EDITORIAL',
    ownerType:'CMS_COMPONENT',ownerReference:'source',reusable:false,legalHold:true};
  const svc={...base,plan:async()=>({context:{tenant:'one',authData:{entCode:'enterprise'}},retained:!replaced,
    set:{code:'gallery',businessPurpose:'EDITORIAL'},entries:identities.map(code=>({model:{code,mediaSetCode:'gallery',mediaCode:code,formatCode:'original'},checksum:checksum(bytes),retained:Boolean(rows[code])}))}),
    existing:async()=>set};
  global.SERVICE={DefaultMediaSetEntryManagementService:{getSetService:()=>({}),getEntryService:()=>({get:async()=>{
    const visible=Object.values(rows);if(extra)visible.push({code:'unapproved',mediaSetCode:'gallery'});return {code:'SUC_FIND_00000',result:visible,count:visible.length+(hidden?1:0)};}})},
    DefaultMediaLibraryService:{assertOperator:()=>{if(!allowed)throw Error('unqualified');},identifier:s=>typeof s==='string'&&s.length>0,current:async code=>({...asset,code})},
    DefaultMediaStoragePolicyService:{getFormatPolicy:code=>({code})},DefaultMediaPublicationTransferService:{transferPolicy:()=>({maximumAssetBytes:100,maximumTotalBytes:180,maximumAssets:2}),checksum},
    DefaultMediaStorageProviderRegistryService:{read:async()=>bytes}};
  const run=()=>svc.proveRetainedFirstInstallMembers({},window);const before=await run();
  assert.deepEqual(before.missing,identities);assert.deepEqual(before.members,{});
  replaced=true;await assert.rejects(run());replaced=false;
  allowed=false;await assert.rejects(run());allowed=true;
  extra=true;await assert.rejects(run());extra=false;hidden=true;await assert.rejects(run());hidden=false;
  const when=set.updated;set.updated='2026-01-01T01:02:00Z';await assert.rejects(run());set.updated=when;
  const read=SERVICE.DefaultMediaStorageProviderRegistryService.read;SERVICE.DefaultMediaStorageProviderRegistryService.read=async()=>Buffer.alloc(bytes.length);
  await assert.rejects(run());SERVICE.DefaultMediaStorageProviderRegistryService.read=async()=>{throw Error('removed source');};
  await assert.rejects(run());SERVICE.DefaultMediaStorageProviderRegistryService.read=read;
  asset.access='PRIVATE';await assert.rejects(run());asset.access='PUBLIC';
  asset.updated='2026-01-01T01:02:00Z';await assert.rejects(run());asset.updated=asset.created;
  asset.ownerReference='different';assert.notEqual((await run()).binding,before.binding);asset.ownerReference='source';
  asset.legalHold=false;assert.notEqual((await run()).binding,before.binding);asset.legalHold=true;
  rows.blog={_id:'c'.repeat(24),code:'blog',mediaSetCode:'gallery',mediaCode:'blog',formatCode:'original',active:true,accessGroups:['userGroup'],created:when,updated:when};
  const partial=await run();assert.equal(partial.binding,before.binding);assert.equal(Object.keys(partial.members).length,1);assert.deepEqual(partial.missing,['news']);
  const closed={...window,previousFailureAt:when,previouslyMissing:['news']};
  rows.news={...rows.blog,code:'news',mediaCode:'news',_id:'d'.repeat(24),
    created:'2026-01-01T01:02:00.000Z',updated:'2026-01-01T01:02:00.001Z'};
  await assert.rejects(run());
  const confirm=()=>svc.proveRetainedFirstInstallMembers({},closed);
  const complete=await confirm();
  assert.equal(complete.binding,partial.binding);assert.equal(complete.members.blog,partial.members.blog);
  assert.deepEqual(complete.missing,[]);
  const cmd={window:closed,proof:complete,command:{proofDigest:svc.evidenceHash(complete)}};
  svc.source=async()=>({set:{code:'gallery'},entries:identities});
  const originalPlan=svc.plan;let plans=0;
  svc.plan=async(...args)=>{plans++;assert.equal(plans,1,'zero-missing confirmation must return before any writer');return originalPlan(...args);};
  assert.deepEqual(await svc.installContribution({ownerMemberRecovery:cmd}),{data:{setCode:'gallery',entryCount:2}});
  svc.plan=originalPlan;
  rows.news.updated='2026-01-01T01:02:00.002Z';
  assert.notEqual((await confirm()).members.news,complete.members.news);
  await assert.rejects(svc.installContribution({ownerMemberRecovery:cmd}));
  rows.news.updated='2026-01-01T01:02:00.001Z';
  rows.news.accessGroups=['others'];await assert.rejects(confirm());rows.news.accessGroups=['userGroup'];
  rows.news.extra='unexpected';await assert.rejects(confirm());delete rows.news.extra;
  const currentId=rows.news._id;rows.news._id='e'.repeat(24);assert.notEqual((await confirm()).members.news,complete.members.news);rows.news._id=currentId;
  rows.news.created=when;await assert.rejects(confirm());
});
