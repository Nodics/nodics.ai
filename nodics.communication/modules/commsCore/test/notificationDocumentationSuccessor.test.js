/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/**
 * @module commsCore/test/notificationDocumentationSuccessor
 * @description Verifies consolidated notification CMS source, stable identities, derived checksums and
 *   unapproved publication without import.
 * @layer test
 * @owner commsCore
 * @override Extend the commsCore test fixtures and expectations when this owner contract changes.
 */
const assertReleaseMembers = require('../../../../nodics.docs/test/fixtures/releaseZeroLibraryReview/assertReleaseMembers.cjs');
const exactMember = require("../../../../nodics.docs/test/fixtures/releaseZeroLibraryReview/exactMember.cjs");
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const root = path.resolve(__dirname, "..");
const contract = require("../../../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService");
const frozen004 = path.join(__dirname, "fixtures/commsCoreDocumentationFrozen004");
const manifest = require(path.join(frozen004, "manifest.json")).sections.documentation;
const predecessor = require("./fixtures/notificationDocumentationPredecessor.json");
const frozenGuide = path.join(__dirname, "fixtures/commsCoreDocumentationFrozen003");
const previousGuide = require(path.join(frozenGuide, "manifest.json")).sections.documentation;
const previousFile = file => fs.existsSync(path.join(frozenGuide, file))
  ? path.join(frozenGuide, file) : path.join(frozen004, file);
const local = suffix => Object.keys(manifest.generatedHashes).filter(file => file.endsWith(suffix + "Data.js"))
  .flatMap(file => Object.values(require(path.join(frozen004, file))));
test("notification documentation has one consolidated source with verified hashes", () => {
  assert.equal(manifest.contentPath, "docs-v001"); assert.equal(manifest.version, "0.0.4");
  assert.equal(predecessor.contentPath, "docs-v001");
  for (const [file, hash] of Object.entries(manifest.generatedHashes))
    assert.equal(contract.sha256(exactMember(path.join(frozen004, file), hash)), hash, file);
  assert.equal(fs.existsSync(path.join(root, "data", "docs-v002")), false);
  assert.equal(fs.existsSync(path.join(root, "data", "docs-v003")), false);
  assert.equal(manifest.releaseChecksum, contract.releaseChecksum(manifest.generatedHashes));
  assert.equal(manifest.sourceAuthority, "data/docs-v001/records/documentation");
  assert.equal(manifest.installationPolicy, "OPTIONAL_AXIS_INITIATED");
});
test("previous documentation release retains its exact recorded bytes", () => {
  const fixture = path.join(__dirname, "fixtures/documentationRelease002");
  const previous = require("./fixtures/documentationRelease002/manifest.json");
  assert.equal(previous.version, "0.0.2");
  for (const [file, hash] of Object.entries(previous.generatedHashes))
    assert.equal(contract.sha256(exactMember(path.join(fixture, file), hash)), hash, file);
  assert.equal(previous.releaseChecksum, contract.releaseChecksum(previous.generatedHashes));
});
test("canonical CMS guide describes all actual wrappers and does not confuse source checks with activation", () => {
  const catalogue = contract.validateDataRelease(root, "documentation");
  const article = catalogue.documents.find(d => d.ownerRoot === root && d.id === "communication.durable-outcomes");
  assert.ok(article);
  for (const phrase of ["/internal/transfers/notification-recipients", "/internal/coupons/notification-recipients",
    "/internal/auctions/notification-recipients", "/internal/bundles/gifts/notification-recipients",
    "profile-employee:", "permission", "scope", "consent", "Staged", "Common mistakes", "Verification"])
    assert.ok(article.body.includes(phrase), phrase);
  assert.equal(article.source.owner, "commsCore"); assert.equal(article.lifecycleState, "STAGED");
  assert.match(article.body, /## Configuration: customize and extend safely/);
  for (const row of require("./fixtures/documentationIdentityBaseline.json")) {
      const next = local("PageMetadata").find(v => v.code === row.code);
      assert.equal(next.documentId, row.documentId); assert.equal(next.targetRoute, row.targetRoute);
  }
});
test("successor headers, source/search metadata and publication checksums match with no invented approvals", () => {
  const metadata = local("PageMetadata"), components = local("Component"), search = local("SearchMetadata");
  for (const page of metadata) {
    const p = components.find(c => c.code === page.articleComponent).properties;
    const body = (p.blocks[0]?.kind === "heading" && p.blocks[0].level === 1 ? "" : "# " + p.title + "\n\n") + contract.documentationText(p.blocks);
    assert.equal(page.sourceChecksum, contract.sha256(body)); assert.equal(p.source.checksum, page.sourceChecksum);
    assert.equal(page.sourceWordCount, contract.countWords(body)); assert.deepEqual(p.headings, page.headings);
    assert.equal(search.find(s => s.targetCode === page.code).searchText, p.searchText);
    if (page.technicalSummary.includes("canonical documentation records"))
      assert.ok(page.technicalSummary.includes(page.sourcePath), page.code + " summary must identify the selected source");
  }
  const targets = new Map([...local("Node"), ...metadata, ...search].map(v => [v.code, v]));
  const preservedStates = Object.keys(previousGuide.generatedHashes).filter(file => file.endsWith("PublicationStateData.js"))
    .flatMap(file => Object.values(require(previousFile(file))));
  for (const state of local("PublicationState")) {
    // The durable-outcomes family retains its own exact release and author.
    const sameSourceState = preservedStates.find(row => row.code === state.code);
    assert.ok(sameSourceState);
    const unchanged = JSON.stringify(state) === JSON.stringify(sameSourceState);
    assert.equal(state.lifecycleState, "STAGED");
    assert.equal(state.author, sameSourceState.author);
    assert.equal(state.stagedVersion, unchanged ? previousGuide.version : manifest.version);
    assert.equal(state.checksum, contract.sha256(JSON.stringify(targets.get(state.targetCode))));
    assert.deepEqual(state.auditTrail, []);
    for (const field of ["onlineVersion", "actor", "reviewer", "approver", "publisher"]) assert.equal(state[field], undefined);
  }
  for (const route of local("Route")) assert.equal(route.deliveryState, "DRAFT");
  const headers = Object.keys(manifest.generatedHashes).filter(file => file.includes("/headers/"))
    .flatMap(file => Object.values(require(path.join(frozen004, file))).flatMap(Object.values));
  for (const file of Object.keys(manifest.generatedHashes).filter(file => file.includes("/records/") && file.endsWith("Data.js")))
    assert.ok(headers.some(h => h.options?.dataFilePrefix === path.basename(file, ".js")), file);
});

test("prior guide retains its exact source while the active SMTP guide describes the send-time admission", () => {
  assert.equal(previousGuide.releaseChecksum, "43acb291eb556b46be5d5e56995bae476d40b31e73054587f705ae033d523c10");
  for (const [file, sha] of Object.entries(previousGuide.generatedHashes))
    assert.equal(contract.sha256(exactMember(previousFile(file), sha)), sha);
  const article = local("Component").find(row => row.properties.code === "communication.provider-runbooks");
  assert.match(article.properties.searchText, /employeeSmtpDelivery/);
  assert.match(article.properties.searchText, /DELIVERY_SELECTION_UNCONFIRMED/);
});

test("the Engagement guide retains its approved Phase 1C history across the next callback documentation release", () => {
  const frozen005 = path.join(__dirname, "fixtures/commsCoreDocumentationFrozen005");
  const engagement = require(path.join(frozen005, "manifest.json")).sections.documentation;
  assert.equal(engagement.version, "0.0.5");
  assert.equal(engagement.releaseChecksum, "c5335d7467c7ef19b23b871ff15a003db26544415c2d640363077f5b5f5084d5");
  contract.validateGeneration(manifest, engagement);
  for (const [file, hash] of Object.entries(engagement.generatedHashes)) {
    assert.equal(contract.sha256(exactMember(path.join(frozen005, file), hash)), hash);
    if (file.includes("communicationDurableOutcomes")) assert.equal(manifest.generatedHashes[file], hash);
  }
  const components = Object.keys(engagement.generatedHashes).filter(file => file.endsWith("ComponentData.js"))
    .flatMap(file => Object.values(require(path.join(frozen005, file))));
  const prior = components.find(row => row.properties.code === "communication.overview").properties.blocks;
  const current = require("../data/manifest.json").sections.documentation;
  const priorSelection = require('./fixtures/preproductionDocumentationReview/manifest.json').sections.documentation;
  contract.validateGeneration(engagement, priorSelection);
  assert.equal(current.version, "0.0.0");
  assertReleaseMembers(path.join(root, 'data'), current, priorSelection);
  const documents = contract.validateDataRelease(root, "documentation").documents;
  const article = documents.find(doc => doc.id === "communication.overview").blocks;
  for (const blocks of [prior, article]) {
    assert.ok(blocks.some(block => block.text?.includes("approved Phase 1C owner contract")));
    assert.ok(blocks.some(block => block.text?.includes("does not schedule another send")));
  }
  assert.ok(article.some(block => block.text?.includes("Delivery state changes through a separate authorized workflow")));
});
