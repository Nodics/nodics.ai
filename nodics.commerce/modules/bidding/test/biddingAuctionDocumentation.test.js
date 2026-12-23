/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module bidding/test/biddingAuctionDocumentation
 * @description Verifies owner CMS auction content, derived evidence and unapproved Staged publication
 *   without runtime import.
 * @layer test
 * @owner bidding
 * @override Extend the bidding test fixtures and expectations when this owner contract changes.
 */
const assertReleaseMembers = require('../../../../nodics.docs/test/fixtures/releaseZeroLibraryReview/assertReleaseMembers.cjs');
const exactMember = require("../../../../nodics.docs/test/fixtures/releaseZeroLibraryReview/exactMember.cjs");
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..');
const contract = require('../../../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService');
const manifest = require('../data/manifest.json').sections.documentation;
const reviewed = require('./fixtures/preproductionDocumentationReview/manifest.json').sections.documentation;
const records = name => contract.readDataRecords(root, Object.keys(manifest.generatedHashes), name).records;

test('owner auction CMS pack validates concrete behavior, defaults and qualification boundaries', () => {
  const catalogue = contract.validateDataRelease(root, 'documentation');
  const article = catalogue.documents.find(document => document.ownerRoot === root);
  assert.equal(article.id, 'commerce.auction-rounds');
  for (const phrase of ['independent private offers', 'earliest retained submission', 'no re-award',
    'onSelectedPurchase', 'RESERVE_ON_BID', '24', '1000 / 10000', 'checkoutCore',
    '/internal/auctions/notification-recipients', 'inactive Cron definition', 'No server, provider, database',
    'AuctionPurchase', 'RESUME_ORIGINAL_PLACEMENT', 'GET /bids', '100 pages, 10000 rounds', 'auction-purchase:',
    'CANCELLATION_PENDING', 'profileTransport', 'end-plus-grace overflow', 'rejects browser funding selectors'])
    assert.ok(article.body.includes(phrase), phrase);
  assert.equal(article.source.owner, 'bidding');
  assert.equal(article.lifecycleState, 'STAGED');
});

test('auction CMS metadata and publication checksums derive from exact canonical records', () => {
  const properties = records('Component')[0].properties, page = records('PageMetadata')[0];
  const body = '# ' + page.title + '\n\n' + contract.documentationText(properties.blocks);
  assert.equal(page.sourceChecksum, contract.sha256(body));
  assert.equal(properties.source.checksum, page.sourceChecksum);
  assert.equal(page.sourceWordCount, contract.countWords(body));
  assert.deepEqual(page.headings, properties.headings);
  assert.equal(records('SearchMetadata').find(record => record.targetType === 'PAGE').searchText, properties.searchText);
  const targets = new Map(['Node', 'PageMetadata', 'SearchMetadata'].flatMap(name => records(name).map(record => [record.code, record])));
  for (const state of records('PublicationState')) {
    assert.equal(state.lifecycleState, 'STAGED');
    assert.equal(state.stagedVersion, reviewed.version);
    assert.equal(state.author, properties.source.owner);
    assert.equal(state.checksum, contract.sha256(JSON.stringify(targets.get(state.targetCode))));
    assert.deepEqual(state.auditTrail, []);
    for (const field of ['onlineVersion', 'actor', 'reviewer', 'approver', 'publisher']) assert.equal(state[field], undefined);
  }
  assert.equal(records('Route')[0].deliveryState, 'DRAFT');
});

test('Staged author correction preserves the predecessor receipt and all four publication decisions', () => {
  const fixture = require('./fixtures/documentationProvenancePredecessor.json');
  const previous = fixture.sections.documentation;
  assert.equal(manifest.version, '0.0.0');
  assert.equal(reviewed.version, fixture.successorVersion);
  contract.validateGeneration(previous, reviewed);
  assertReleaseMembers(path.join(root, 'data'), manifest, reviewed);
  assert.equal(contract.releaseChecksum(previous.generatedHashes), previous.releaseChecksum);
  for (const [file, checksum] of Object.entries(previous.generatedHashes)) {
    const source = reviewed.generatedHashes[file] === checksum
      ? path.join(root, 'data', file)
      : path.join(__dirname, 'fixtures/documentationProvenancePredecessor', file);
    assert.equal(contract.sha256(exactMember(source, checksum)), checksum, file);
  }
  const previousStates = require('./fixtures/documentationProvenancePredecessor/docs-v001/records/documentation/biddingDocumentationPublicationStateData');
  const currentStates = records('PublicationState');
  assert.equal(currentStates.length, 4);
  assert.equal(Object.values(previousStates).length, currentStates.length);
  for (const current of currentStates) {
    const original = Object.values(previousStates).find(row => row.code === current.code);
    assert.ok(original, current.code);
    assert.equal(original.stagedVersion, previous.version);
    assert.equal(Object.hasOwn(original, 'author'), false);
    assert.deepEqual(current, { ...original, stagedVersion: reviewed.version, author: 'bidding' });
  }
});
