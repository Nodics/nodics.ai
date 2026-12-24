/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/**
 * @module axis/test/documentationForwardPackaging
 * @description Pins frozen predecessor bytes and validates source-only forward CMS projections.
 * @layer test
 * @owner axis
 * @override Check additional articles against their owner manifest and governed CMS publication policy.
 */
const exactMember = require("../../../../nodics.docs/test/fixtures/releaseZeroLibraryReview/exactMember.cjs");
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const contract = require('../../../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService');
const evidence = require('./fixtures/frozenDocumentationPackaging.json');
const root = path.resolve(__dirname, '..');
const selected = require('../data/manifest.json').sections.documentation;
const frozenDirectory = path.join(__dirname, 'fixtures/preproductionDocumentationReview');
const predecessor = require('./fixtures/preproductionDocumentationReview/sections.json').documentation;
const changedArticle = 'axis.schema-workbench';
const previousComponents = Object.values(require(path.join(frozenDirectory, 'docs-v001/records/documentation/axisDocumentationComponentData.js')));
const currentReporting = 'promotion.couponAcquisition / reporting dispatches CouponAcquisitionReportPanel only on COMMERCE/OPERATIONAL';
const previousReporting = currentReporting.replace('/OPERATIONAL', '/ONLINE');
const groups = {};
for (const file of Object.keys(selected.generatedHashes)) {
    if (file.includes('/records/documentation/') && file.endsWith('Data.js')) {
        groups[path.basename(file).replace('axisDocumentation', '').replace('Data.js', '')] =
            Object.values(require(path.join(root, 'data', file)));
    }
}

test('consolidated selected paths have complete verified hashes', () => {
    for (const [file, hash] of Object.entries(selected.generatedHashes)) {
        assert.equal(contract.sha256(fs.readFileSync(path.join(root, 'data', file))), hash, file);
    }
    assert.equal(selected.version, '0.0.0');
    assert.equal(predecessor.version, '0.0.3');
    assert.equal(predecessor.releaseChecksum, '9ceb34f227e073c383bb8cd6ec3b0ebea48030c256d69bea2daf28a2418fe95b');
    for (const [file, hash] of Object.entries(predecessor.generatedHashes)) {
        const archived = path.join(frozenDirectory, file);
        const input = fs.existsSync(archived) ? archived : path.join(root, 'data', file);
        assert.equal(contract.sha256(exactMember(input, hash)), hash, file);
    }
    assert.equal(contract.releaseChecksum(predecessor.generatedHashes), predecessor.releaseChecksum);
    assert.equal(selected.contentPath, 'docs-v001');
    assert.equal(selected.sourceAuthority, 'data/' + selected.contentPath + '/records/documentation');
    assert.equal(fs.existsSync(path.join(root, 'data/docs-v002')), false);
    assert.doesNotThrow(() => contract.validateDataRelease(root));
});

test('selected articles preserve reviewed blocks and derive exact owner source metadata', () => {
    const articles = groups.Component.filter(row => Array.isArray(row.properties?.blocks));
    assert.equal(articles.length, evidence.articles.length);
    for (const original of evidence.articles) {
        const row = articles.find(item => item.code === original.componentCode);
        assert.ok(row, original.id);
        const p = row.properties;
        assert.equal(p.code, original.id);
        assert.equal(p.route, original.route);
        const before = previousComponents.find(item => item.code === row.code).properties;
        assert.equal(contract.sha256(JSON.stringify(before.blocks)), original.blocksChecksum);
        const expectedBlocks = structuredClone(before.blocks);
        if (original.id === changedArticle) {
            const affected = expectedBlocks.filter(block => block.text?.includes(previousReporting));
            assert.equal(affected.length, 1);
            affected[0].text = affected[0].text.replace(previousReporting, currentReporting);
        }
        if (original.id === 'axis.page-designer') {
            const instructions = expectedBlocks.filter(block => block.items?.[0]?.startsWith('Is the user authorized for '));
            assert.equal(instructions.length, 1);
            instructions[0].items[0] = 'Does the employee have `cms.backoffice.view` for inspection, `cms.authoring.write` for editing or submission, and `cms.authoring.delete` for removal or detaching Media, as the action requires?';
        }
        if (original.id === 'axis.overview') {
            const start = expectedBlocks.findIndex(block => block.text === 'Start the Nodics Kickoff backend servers in separate terminals:');
            assert.ok(start > 0);
            expectedBlocks[start].text = 'In a terminal at the workspace root, check and start the Kickoff backends with the topology supervisor.';
            expectedBlocks[start + 1].text = 'cd nodics.kickoff\nnpm exec -- nodics project:run topology:preflight\nnpm exec -- nodics project:run topology:start';
            expectedBlocks[start + 2].text = 'In another terminal, install and start Axis from its own repository.';
        }
        assert.deepEqual(p.blocks, expectedBlocks);
        const migration = original.sourceEvidenceMigration;
        assert.ok(migration, original.id);
        assert.equal(contract.sha256(JSON.stringify(migration.original)), original.evidenceChecksum);
        assert.ok(p.sourceEvidence.every(source => !source.includes('docs-v002')));
        const registerFile = path.join(root, migration.register);
        const register = JSON.parse(fs.readFileSync(registerFile));
        for (const retired of migration.retired) {
            assert.ok(register.sources.some(source => source.evidence === retired &&
                source.destinationRoute === p.route && source.evidenceStatus === 'retired-after-verified-migration'));
            assert.equal(p.sourceEvidence.includes(retired), false);
        }
        assert.ok(p.sourceEvidence.includes(p.source.path));
        const body = contract.documentationText(p.blocks);
        const text = original.digestMode === 'titledText' ? '# ' + p.title + '\n\n' + body : body;
        const checksum = contract.sha256(original.digestMode === 'blocksJSON' ? JSON.stringify(p.blocks) : text);
        const words = contract.countWords(text);
        assert.equal(p.version, [changedArticle, 'axis.overview', 'axis.page-designer'].includes(original.id) ? selected.version : predecessor.version);
        assert.equal(p.lifecycleState, original.lifecycleState);
        assert.equal(p.source.path, selected.sourceAuthority + '/axisDocumentationComponentData.js');
        assert.equal(p.source.sourcePath, p.source.path);
        assert.equal(p.source.checksum, checksum);
        assert.equal(p.source.wordCount, words);
        const meta = groups.PageMetadata.find(item => item.code === original.metadataCode);
        assert.ok(meta, original.id);
        assert.equal(meta.sourcePath, p.source.path);
        assert.equal(meta.sourceChecksum, checksum);
        assert.equal(meta.sourceWordCount, words);
        assert.equal(meta.wordCount, words);
        assert.deepEqual(meta.headings, p.headings);
        assert.deepEqual(meta.sourceEvidence, p.sourceEvidence);
        const search = groups.SearchMetadata.find(item => item.targetType === 'PAGE' && item.targetCode === meta.code);
        assert.ok(search, original.id);
        assert.ok(search.searchText.endsWith(p.searchText), original.id);
        for (const source of p.sourceEvidence) assert.ok(fs.existsSync(path.resolve(root, source)), source);
    }
});

test('selected target seals remain unpublished without invented approvals or runtime adoption', () => {
    const routeSchema = require('../../../../nodics.wcms/modules/cms/src/schemas/schemas').cms.cmsPageRoute;
    for (const route of groups.Route) {
        assert.ok(routeSchema.definition.deliveryState.enum.includes(route.deliveryState), route.code);
        assert.equal(route.deliveryState, 'DRAFT', route.code + ': source routes must remain unpublished');
    }
    const targets = new Map(Object.entries(groups).filter(([kind]) => kind !== 'PublicationState')
        .flatMap(([, rows]) => rows.map(row => [row.code, row])));
    const previousStates = Object.values(require(path.join(frozenDirectory,
        'docs-v001/records/documentation/axisDocumentationPublicationStateData.js')));
    for (const row of groups.PublicationState) {
        assert.ok(targets.has(row.targetCode), row.targetCode);
        assert.equal(row.checksum, contract.sha256(JSON.stringify(targets.get(row.targetCode))), row.code);
        const old = previousStates.find(prior => prior.code === row.code);
        assert.ok(old, row.code);
        assert.equal(row.stagedVersion, row.checksum === old.checksum ? old.stagedVersion : selected.version);
        assert.equal(row.validationResult.sourceAuthority, selected.sourceAuthority);
        assert.deepEqual(row.auditTrail, []);
        for (const field of ['onlineVersion', 'reviewer', 'approver', 'publisher'])
            assert.equal(Object.hasOwn(row, field), false, row.code + ':' + field);
    }
    for (const rows of Object.values(groups)) for (const row of rows) {
        for (const state of [row, row.properties].filter(Boolean)) {
            for (const field of ['lifecycleState', 'deliveryState'])
                if (Object.hasOwn(state, field)) assert.ok(['DRAFT', 'STAGED'].includes(state[field]), row.code);
        }
    }
    assert.equal(selected.destinationRole, 'WCMS_STAGED');
    assert.equal(selected.initialPublicationPolicy, 'ADMIN_INITIATED');
    assert.equal(selected.installationPolicy, 'OPTIONAL_AXIS_INITIATED');
    assert.equal(selected.releaseChecksum, contract.releaseChecksum(selected.generatedHashes));
});
