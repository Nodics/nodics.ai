/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - Copyright (c) 2026. Governed by the root LICENSE. */
/** @module config/test/nodeAdoptionDocumentation @description Verifies the forward guide release against exact immutable predecessor records and aligned public search/provenance. @owner config @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assertReleaseMembers = require('../../../../nodics.docs/test/fixtures/releaseZeroLibraryReview/assertReleaseMembers.cjs');
const exactMember = require("../../../../nodics.docs/test/fixtures/releaseZeroLibraryReview/exactMember.cjs");
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),contract=require('../../nTooling/src/service/defaultApplicationDocumentationContractService');
test('node adoption guide advances without altering immutable predecessor or unrelated article content',()=>{
 const frozen=require('./fixtures/documentationAdoptionPredecessor.json'),previous=frozen.sections.documentation,current=require('../data/manifest.json').sections.documentation;
 const reviewed=require('./fixtures/preproductionDocumentationReview/manifest.json').sections.documentation;
 assert.equal(reviewed.version,frozen.successorVersion);contract.validateGeneration(previous,reviewed);
 assert.equal(current.version,'0.0.0');assertReleaseMembers(path.join(root, 'data'), current, reviewed);
 const oldFile=p=>{const f=path.join(__dirname,'fixtures/documentationAdoptionPredecessor',p);return fs.existsSync(f)?f:path.join(root,'data',p);},currentFile=p=>path.join(root,'data',p);
 for(const [p,h]of Object.entries(previous.generatedHashes))assert.equal(contract.sha256(exactMember(oldFile(p), h)),h);
 for(const [p,h]of Object.entries(current.generatedHashes))assert.equal(contract.sha256(exactMember(currentFile(p), h)),h);
 assert.equal(contract.releaseChecksum(current.generatedHashes),current.releaseChecksum);
 const records=(section,suffix,resolve)=>Object.keys(section.generatedHashes).filter(p=>p.endsWith(suffix+'Data.js')).flatMap(p=>Object.values(require(resolve(p))));
 const old=records(previous,'Component',oldFile),components=records(current,'Component',currentFile),pages=records(current,'PageMetadata',currentFile),search=records(current,'SearchMetadata',currentFile);
 assert.deepEqual(components.map(row => row.code).sort(), old.map(row => row.code).sort());
 for(const component of components){const prior=old.find(r=>r.code===component.code);assert(prior);const article=component.properties;if(!article?.blocks){assert.deepEqual(component,prior);continue;}
  const blocks = [...article.blocks];
  // Compare all unchanged content while checking revised sections by their stable headings.
  if (article.code === 'configuration.runtime-behavior-management') {
   const index = blocks.findIndex(block => block.anchor === 'configurationRuntimeBehaviorManagement-26-node-adoption');
   assert.notEqual(index, -1);
   const [heading, paragraph] = blocks.splice(index, 2);
   assert.equal(heading.kind, 'heading');
   assert.equal(paragraph.kind, 'paragraph');
   for (const term of ['propertyAcknowledgement', 'expectedRevision', 'appliedRevision', 'STALE', 'Profile', 'Rollback'])
    assert.ok(paragraph.text.includes(term), term);
  }
  if (article.code === 'framework.runtime-server-composition') {
   for (const [anchor, terms] of [
    ['frameworkRuntimeServerComposition-3-customization-and-extension', ['Source availability alone never activates', 'servers.default.storage.root', 'data.import.directory']],
    ['frameworkRuntimeServerComposition-4-operator-view', ['runtimeData', 'Relative owner paths', 'Absolute owner paths', 'outside Git']],
   ]) {
    const index = blocks.findIndex(block => block.anchor === anchor);
    assert.notEqual(index, -1);
    assert.equal(blocks[index + 1].kind, 'paragraph');
    for (const term of terms) assert.ok(blocks[index + 1].text.includes(term), term);
    blocks[index + 1] = prior.properties.blocks[index + 1];
   }
  }
  assert.deepEqual(blocks, prior.properties.blocks);
  const body=contract.documentationText(article.blocks);assert.equal(article.source.checksum,contract.sha256(body));assert.equal(article.source.wordCount,contract.countWords(body));
  const page=pages.find(p=>p.articleComponent===component.code);assert.equal(page.sourceChecksum,article.source.checksum);assert.equal(page.sourcePath,article.source.path);assert.deepEqual(page.headings,article.headings);assert.equal(page.lifecycleState,'STAGED');
  const result=search.find(r=>r.targetType==='PAGE'&&r.targetCode===page.code);assert(result.searchText.includes(article.searchText));assert.equal(result.lifecycleState,page.lifecycleState);
 }
 const targets=new Map(Object.keys(current.generatedHashes).filter(p=>p.includes('/records/')&&!p.includes('PublicationState')).flatMap(p=>Object.values(require(currentFile(p))).map(r=>[r.code,r])));
 for(const state of records(current,'PublicationState',currentFile)){assert.equal(state.checksum,contract.sha256(JSON.stringify(targets.get(state.targetCode))));assert.equal(state.lifecycleState,'STAGED');assert.equal(state.stagedVersion,reviewed.version);assert.equal(Object.hasOwn(state,'approver'),false);}
 contract.validateDataRelease(root);
});
