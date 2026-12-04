/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module product/test/productBundleDocumentation
 * @description Verifies consolidated CMS bundle publication evidence without installation.
 * @layer test
 * @owner product
 * @override Extend the product test fixtures and expectations when this owner contract changes.
 */
const exactMember = require("../../../../../../nodics.docs/test/fixtures/releaseZeroLibraryReview/exactMember.cjs");
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const contract = require('../../../../../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService');
const manifest = require('../data/manifest.json').sections.documentation;
const reviewed = require('./fixtures/preproductionDocumentationReview/manifest.json').sections.documentation;

function records(kind) {
  const matches = Object.keys(manifest.generatedHashes).filter(file => file.endsWith(kind + 'Data.js'));
  assert.equal(matches.length, 1, kind);
  return require(path.join(root, 'data', matches[0]));
}

test('consolidated Product CMS release documents exact held publication', () => {
  assert.equal(manifest.contentPath, 'docs-v001');
  const frozenRoot = path.join(root, 'test/fixtures/productDocumentationSearchFrozen004');
  const previous = require(path.join(frozenRoot, 'manifest.json')).sections.documentation;
  assert.equal(previous.version, '0.0.4');
  assert.equal(manifest.version, '0.0.0');
  assert.equal(reviewed.version, '0.0.5');
  contract.validateGeneration(previous, reviewed);
  assert.deepEqual(Object.keys(manifest.generatedHashes).sort(), Object.keys(reviewed.generatedHashes).sort());
  assert.equal(contract.releaseChecksum(reviewed.generatedHashes), reviewed.releaseChecksum);
  assert.equal(contract.releaseChecksum(manifest.generatedHashes), manifest.releaseChecksum);
  for (const [file, hash] of Object.entries(reviewed.generatedHashes)) {
    const replay = exactMember(path.join(root, 'data', file), hash);
    assert.ok(replay, file);
    assert.equal(contract.sha256(replay), hash, file);
  }
  const previousStatesFile = Object.keys(previous.generatedHashes).find(file => file.endsWith('PublicationStateData.js'));
  assert.equal(contract.sha256(exactMember(path.join(frozenRoot, previousStatesFile), previous.generatedHashes[previousStatesFile])), previous.generatedHashes[previousStatesFile]);
  const previousStates = Object.values(require(path.join(frozenRoot, previousStatesFile)));
  for (const [file, hash] of Object.entries(manifest.generatedHashes))
    assert.equal(contract.sha256(fs.readFileSync(path.join(root, 'data', file))), hash, file);
  const catalogue = contract.validateDataRelease(root, 'documentation');
  const article = catalogue.documents.find(document => document.ownerRoot === root);
  for (const phrase of ['HELD_BUNDLE_LISTING', 'before its start date', 'Blank end',
    'filtering runs before customer pagination', 'No duplicate Product price', 'null roundCode',
    'original recovery fence', 'intentional overrides', 'availability.acquisitionRequirements',
    'explicit null', 'no Payment', 'not copied Product attributes',
    'governed Store selection', 'original signed service', 'separate signed employee route']) {
    assert.ok(article.body.includes(phrase), phrase);
  }
  assert.equal(article.lifecycleState, 'STAGED');
  const properties = records('Component').record0.properties;
  const page = records('PageMetadata').record0;
  assert.equal(properties.source.checksum, contract.sha256(article.body));
  assert.equal(page.sourceChecksum, properties.source.checksum);
  assert.equal(page.sourceWordCount, contract.countWords(article.body));
  assert.deepEqual(page.headings, properties.headings);
  const states = Object.values(records('PublicationState'));
  for (const state of states) {
    assert.equal(state.lifecycleState, 'STAGED');
    const retained = previousStates.find(row => row.code === state.code);
    if (retained.checksum === state.checksum) assert.deepEqual(state, retained);
    else assert.equal(state.stagedVersion, reviewed.version);
    assert.equal(state.onlineVersion, undefined);
    assert.ok(typeof state.author === 'string' && state.author.length > 0);
    assert.equal(state.reviewer, undefined);
    assert.equal(state.approver, undefined);
    assert.equal(state.publisher, undefined);
    assert.deepEqual(state.auditTrail, []);
  }
});

test('the previous Product documentation release retains its exact source files', () => {
  const frozen = path.join(__dirname, 'fixtures', 'productDocumentationFrozen003');
  const previous = require(path.join(frozen, 'manifest.json')).sections.documentation;
  assert.equal(previous.version, '0.0.3');
  assert.equal(previous.releaseChecksum, 'fc55020effd07247b35b0903568a2fa43fd6f697fa8578dc515330140382d591');
  for (const [file, hash] of Object.entries(previous.generatedHashes)) {
    assert.equal(contract.sha256(exactMember(path.join(frozen, file), hash)), hash, file);
  }
});
