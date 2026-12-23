/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module nodics.docs/test/documentationNavigationSearchSources
 * @description Verifies navigation search text for corrected owner releases against their current articles and retained history.
 * @layer test
 * @owner nodics.docs
 * @override Extend the owner release's assertions when a successor changes its search representation.
 */
import assertReleaseMembers from './fixtures/releaseZeroLibraryReview/assertReleaseMembers.cjs';
import exactMember from "./fixtures/releaseZeroLibraryReview/exactMember.cjs";
import test from 'node:test';
import { readHistoricalManifest } from './fixtures/releaseZeroLibraryReview/history.mjs';

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const contract = require('../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService');
const baselines = require('../config/properties').cms.publication.baselines;
const cases = [
    ["nodics.accelerators/modules/agora/modules/agoraCatalog", "apparelProductDocumentationSearchFrozen001", "2f4e1b4c743734f26819dd54a075249cc41501c95044ad50698d300a370e1b04",
        ["accelerators.agora-apparel-product-data-authoring"]],
    ["nodics.commerce/modules/baseCommerce/modules/inventory", "inventoryDocumentationSearchFrozen001", "af01e92febcd5c55a3435b054b031f663b80a910d629985503276e055530ed82",
        ["inventory.stock-management"]],
    ["nodics.commerce/modules/baseCommerce/modules/product", "productDocumentationSearchFrozen004", "9751c2acfae628b805bd3de58aa27200cfdae5c8b59c6e83450e2d1d848c9e2d",
        ["catalog.product-discovery-management"]],
    ["nodics.commerce/modules/checkout/modules/checkoutCore", "checkoutCoreDocumentationSearchFrozen001", "12c22f319562acd347a1d38da7cd115de2e1fc1c3fd502171fc0b2dc7d95d3d9",
        ["commerce.cart-order"]],
    ["nodics.commerce/modules/fulfillment/modules/fulfillmentCore", "fulfillmentCoreDocumentationSearchFrozen004", "3af841e9c7d4c442b3ac7affbc1d249c814cdb97e79f8d825242e164cf8d0ef1",
        ["fulfillment.shipping-management"]],
    ["nodics.communication/modules/commsCore", "commsCoreDocumentationSearchFrozen006", "97de27d6343212d0e1857affdc2cfe153aacd42245c3d53932724028b303705a",
        ["communication.provider-runbooks"]],
    ["nodics.foundation/modules/nbpm", "nbpmDocumentationSearchFrozen005", "5e8652692215131e04e5f7f1b432215a87dfb93f661cff238dac81ab53fc92a0",
        ["process.workflow-bpm-source-map"]],
    ["nodics.platform/modules/backoffice", "backofficeDocumentationSearchFrozen006", "03dafe86aad679f712ac7720d76f086e129c70a92c82ecb6fc313f29a10c3bd7",
        ["applications.axis-setup-error-contracts"]],
    ["nodics.platform/modules/installer", "installerDocumentationSearchFrozen007", "cd5ac4e47574d01b7c331d6b10084db2da2f87043c04cf0dd4f0baffb52d4b02",
        ["installer.installed-runtime-application-builder","builder.workspace-generation"]],
    ["nodics.process/modules/cronjob", "cronjobDocumentationSearchFrozen006", "6953e107f4eff49ab7bdefeeb66b4136998f88687d2721561660280317b82723",
        ["cron.operations"]]
];

for (const [owner, archive, seal, articleIds] of cases) {
    test(owner + ' preserves the original search release and stages its article projections', () => {
        const dir = path.join(root, owner);
        const retained = path.join(dir, 'test/fixtures', archive);
        const prior = require(path.join(retained, 'manifest.json')).sections.documentation;
        assert.equal(prior.releaseChecksum, seal);
        for (const [member, checksum] of Object.entries(prior.generatedHashes)) {
            assert.equal(contract.sha256(exactMember(path.join(retained, member), checksum)), checksum, member);
        }

        const original = contract.readDocumentationRelease(dir, 'documentation');
        const baseline = baselines['docs-' + original.manifest.pack.toLowerCase()];
        const pack = require('../config/properties').data.contentPacks.packs[baseline.contentPackCode];
        const section = pack.source?.manifestSection || 'documentation';
        const catalogue = contract.validateDataRelease(dir, section);
        const composition = catalogue.releaseComposition;
        const current = composition.manifest;
        const archiveSections = readHistoricalManifest(dir).sections;
        const forward = archiveSections.documentationCurrent || archiveSections.documentation;
        contract.validateGeneration(prior, forward);
        assert.equal(current.version, '0.0.0');
        assertReleaseMembers(composition.fileRoot, current, forward);
        assert.equal(require('../../nodics.foundation/modules/nData/nImport/import/src/service/contentPack/defaultContentPackService').contentPackBaselineSite(
        baseline, current, current.version), current.sites[0]);
        const records = family => contract.readReleaseRecords(composition, family).records;
        const pages = records('PageMetadata'), nodes = records('Node'), indices = records('SearchMetadata');
        const states = records('PublicationState');
        for (const id of articleIds) {
            const page = pages.find(row => row.documentId === id);
            const node = nodes.find(row => row.targetDocumentationPage === page.code);
            const article = catalogue.documents.find(row => row.id === id);
            const navIndex = indices.find(row => row.targetType === 'NODE' && row.targetCode === node.code);
            const pageIndex = indices.find(row => row.targetType === 'PAGE' && row.targetCode === page.code);
            assert.equal(navIndex.product, page.product);
            assert.ok(pageIndex.searchText.includes(article.searchText));
            assert.equal(navIndex.searchText, article.searchText);
            const state = states.find(row => row.targetType === 'SEARCH_METADATA' && row.targetCode === navIndex.code);
            assert.equal(state.checksum, contract.sha256(JSON.stringify(navIndex)));
            assert.equal(state.lifecycleState, 'STAGED');
            assert.equal(navIndex.lifecycleState, 'STAGED');
            assert.equal(state.workflowRequired, true);
            assert.deepEqual(state.auditTrail, []);
            for (const actor of ['reviewer', 'approver', 'publisher', 'actor', 'onlineVersion']) {
                assert.equal(Object.hasOwn(state, actor), false);
            }
        }
    });
}

test('Communication documents the protected inbox and persisted verification policy', () => {
    const dir = path.join(root, 'nodics.communication/modules/commsCore');
    const catalogue = contract.validateDataRelease(dir, 'documentation');
    const overview = catalogue.documents.find(article => article.id === 'communication.overview');
    assert.match(overview.body, /25 records by default and the Framework ceiling is 100/);
    assert.match(overview.body, /requires deployment enablement and an enabled policy for the signed tenant/);
    assert.match(overview.body, /keeps its issued expiry and attempt limit/);
    assert.match(overview.body, /same tenant’s proof lifetime/);
});
