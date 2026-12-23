/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @override Extend the owner’s test scenarios with project-specific cases and retain the existing assertions.
 * @module nodics.docs/test/sourceEvidenceForwardReleases @description Verifies exact source-citation corrections, frozen predecessors and truthful unpublished owner successors. @layer test @owner nodics.docs */
import assertReleaseMembers from './fixtures/releaseZeroLibraryReview/assertReleaseMembers.cjs';
import test from 'node:test';
import { readHistoricalManifest, exactMember } from './fixtures/releaseZeroLibraryReview/history.mjs';

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { qualifySemanticReview } from '../scripts/semantic-review-contract.mjs';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const contract = require('../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService');
const recoveredHistory = require('./fixtures/historicalOwnerReleases/provenance.json');
const owners = [
    'nodics.commerce/modules/baseCommerce/modules/shoppingList',
    'nodics.platform/modules/installer'
];

/** Replaces only the reviewed obsolete citation, preserving every other authored value. */
function replaceCitation(value, from, to) {
    if (typeof value === 'string') return value.replaceAll(from, to);
    if (Array.isArray(value)) return value.map(item => replaceCitation(item, from, to));
    if (value && typeof value === 'object')
        return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, replaceCitation(child, from, to)]));
    return value;
}

for (const owner of owners) test(owner + ': source correction uses an immutable forward release with genuine provenance', () => {
    const ownerRoot = path.join(root, owner);
    const fixture = require(path.join(ownerRoot, 'test/fixtures/frozenDocumentationSourceEvidence.json'));
    const historyRoot = path.join(root, 'nodics.docs/test/fixtures/historicalOwnerReleases', owner);
    assert.equal(recoveredHistory.revision, '00ad4b6b9375f40873079be97f5afcc030cc9ce5');
    const recorded = recoveredHistory.owners.find(row => row.owner === owner);
    assert.equal(contract.sha256(fs.readFileSync(path.join(historyRoot, 'data/manifest.json'))), recorded.manifestSha256);
    const selected = require(path.join(historyRoot, 'data/manifest.json')).sections.documentation;
    const active = require(path.join(ownerRoot, 'data/manifest.json')).sections.documentation;
    const retained = readHistoricalManifest(ownerRoot).sections.documentation;
    assert.equal(active.version, '0.0.0');
    assertReleaseMembers(path.join(ownerRoot, 'data'), active, retained);
    assert.equal(selected.version, '0.0.2');
    assert.equal(selected.contentPath, 'docs-v002');
    contract.validateGeneration(fixture.frozen, selected);
    assert.throws(() => contract.validateGeneration(fixture.frozen, { ...selected, version: fixture.frozen.version }));
    assert.deepEqual(selected.includes, fixture.frozen.includes);
    assert.deepEqual(selected.referenceCatalogues, fixture.frozen.referenceCatalogues);
    for (const section of [fixture.frozen, selected]) {
        assert.equal(contract.releaseChecksum(section.generatedHashes), section.releaseChecksum);
        for (const [file, expected] of Object.entries(section.generatedHashes))
            assert.equal(contract.sha256(exactMember(path.join(historyRoot, 'data', file), expected)), expected, file);
    }
    if (owner.endsWith('/shoppingList')) {
        const forward = require(path.join(ownerRoot, 'test/fixtures/documentationProvenancePredecessor.json'));
        assert.equal(forward.sections.documentation.version, selected.version);
        const successor = require(path.join(ownerRoot, forward.successorSnapshot + '.json')).sections.documentation;
        assert.equal(successor.version, forward.successorVersion);
        contract.validateGeneration(forward.sections.documentation, successor);
        contract.validateReleaseSection(active);
        const zeroRoot = path.join(ownerRoot, 'test/fixtures/shoppingListDocumentationFrozenReleaseZero');
        const zero = require(path.join(zeroRoot, 'manifest.json')).sections.documentation;
        assert.equal(zero.version, '0.0.0');
        assert.equal(zero.releaseChecksum, 'c76fad345a4093ba702381a3901b6c51fa9e77711438fa3474a7d0d7749145bf');
        for (const [file, hash] of Object.entries(zero.generatedHashes))
            assert.equal(contract.sha256(exactMember(path.join(zeroRoot, file), hash)), hash, file);
        assert.equal(retained.version, '0.0.4');
        contract.validateGeneration(zero, retained);
        assert.equal(require('../../nodics.foundation/modules/nData/nImport/import/src/service/contentPack/defaultContentPackService').contentPackBaselineSite(
        require('../config/properties').cms.publication.baselines['docs-shoppinglist'], active, active.version), active.sites[0]);
    } else contract.validateGeneration(selected, retained);
    assert.equal(contract.releaseChecksum(active.generatedHashes), active.releaseChecksum);
    for (const [file, expected] of Object.entries(active.generatedHashes))
        assert.equal(contract.sha256(fs.readFileSync(path.join(ownerRoot, 'data', file))), expected, file);
    const records = (section, suffix, base = historyRoot) => Object.keys(section.generatedHashes)
        .filter(file => file.endsWith(suffix + 'Data.js'))
        .flatMap(file => Object.values(require(path.join(base, 'data', file))));
    const components = records(active, 'Component', ownerRoot);
    const historicalComponents = records(selected, 'Component');
    const oldComponents = records(fixture.frozen, 'Component');
    const metadata = records(active, 'PageMetadata', ownerRoot);
    const search = records(active, 'SearchMetadata', ownerRoot);
    const { from, to } = fixture.citationReplacement;
    for (const old of oldComponents.filter(row => row.properties?.blocks)) {
        const current = components.find(row => row.code === old.code).properties;
        const expected = replaceCitation(old.properties.blocks, from, to);
        const historicalArticle = historicalComponents.find(row => row.code === old.code).properties;
        assert.deepEqual(historicalArticle.blocks, expected);
        assert.deepEqual(historicalArticle.sourceEvidence, replaceCitation(old.properties.sourceEvidence, from, to));
        if (owner.endsWith('/shoppingList')) {
            const historicalReview = require('./evidence/semantic-documentation-shopping-list-provenance-revalidation-2026-11-04.json');
            const review = require('./evidence/semantic-documentation-closure.json');
            const item = review.items.find(row => row.item === historicalReview.items[0].item);
            const catalogue = contract.readDataCatalogue(ownerRoot);
            assert.equal(qualifySemanticReview({ item: item.item, action: item.requestedAction },
                review, catalogue.documents, root).status, 'closed-with-evidence');
            const delta = historicalReview.semanticDelta;
            assert.equal(expected[delta.blockIndex].kind, 'code');
            assert.equal(expected[delta.blockIndex].text.split(delta.from).length, 2);
            expected[delta.blockIndex].text = expected[delta.blockIndex].text.replace(delta.from, delta.to);
            const provenance = require(path.join(ownerRoot, 'test/fixtures/documentationProvenancePredecessor.json'));
            const frozen = require(path.join(ownerRoot, provenance.successorSnapshot + '.json')).sections.documentation;
            const componentFile = Object.keys(frozen.generatedHashes).find(file => file.endsWith('ComponentData.js'));
            const frozenPath = path.join(ownerRoot, provenance.successorFilesRoot, componentFile);
            assert.equal(contract.sha256(exactMember(frozenPath, frozen.generatedHashes[componentFile])), frozen.generatedHashes[componentFile]);
            const original = Object.values(require(frozenPath)).find(record => record.code === old.code).properties;
            assert.deepEqual(original.blocks, expected);
            const zeroRoot = path.join(ownerRoot, 'test/fixtures/shoppingListDocumentationFrozenReleaseZero');
            const zero = require(path.join(zeroRoot, 'manifest.json')).sections.documentation;
            const zeroFile = Object.keys(zero.generatedHashes).find(file => file.endsWith('ComponentData.js'));
            const zeroArticle = Object.values(require(path.join(zeroRoot, zeroFile))).find(record => record.code === old.code).properties;
            const changesSinceZero = current.blocks.flatMap((block, index) =>
                JSON.stringify(block) === JSON.stringify(zeroArticle.blocks[index]) ? [] : [index]);
            assert.deepEqual(changesSinceZero, [28]);
            const oldItems = zeroArticle.blocks[28].items;
            assert.deepEqual(current.blocks[28].items.filter((value, index) => index !== 1), oldItems.filter((value, index) => index !== 1));
            assert.match(oldItems[1], /Extend shoppingList.customerApi.supportedListTypes/);
            assert.match(current.blocks[28].items[1], /types present in both effective schemas/);
            assert.match(current.blocks[28].items[1], /explicit empty list denies every type/);
            const changed = zeroArticle.blocks.flatMap((block, index) =>
                JSON.stringify(block) === JSON.stringify(original.blocks[index]) ? [] : [index]);
            assert.deepEqual(changed, [3, 24, 27, 28, 29]);
            const example = current.blocks[29].text;
            assert.equal(example.replace(/\s+/g, ''), 'module.exports={shoppingList:{customerApi:{maximumCompareItems:6}}};');
            const ownerPolicy = require(path.join(ownerRoot, 'config/properties')).shoppingList.customerApi;
            const service = require(path.join(ownerRoot, 'src/service/defaultShoppingListOperationService'));
            assert.equal(service.limit.call({ policy: () => ownerPolicy }, 'COMPARE'), ownerPolicy.maximumCompareItems);
            assert.equal(service.limit.call({ policy: () => ({ ...ownerPolicy, maximumCompareItems: 6 }) }, 'COMPARE'), 6);
            const instructions = contract.documentationText(current.blocks.slice(27, 30));
            assert.match(instructions, /both shoppingList and shoppingListEntry/);
            assert.match(instructions, /DefaultShoppingListOperationService.limit/);
            assert.doesNotMatch(current.searchText, /maximumOutfitIdeaItems|maximumGiftIdeaItems/);
            assert.ok(current.searchText.includes(example));
        }
        if (owner.endsWith('/installer')) {
            const qualifiedRoot = path.join(ownerRoot, 'test/fixtures/installerDocumentationFrozen006');
            const qualified = require(path.join(qualifiedRoot, 'manifest.json')).sections.documentation;
            assert.equal(qualified.version, '0.0.6');
            const componentPath = Object.keys(qualified.generatedHashes).find(file => file.endsWith('ComponentData.js'));
            assert.equal(contract.sha256(exactMember(path.join(qualifiedRoot, componentPath), qualified.generatedHashes[componentPath])), qualified.generatedHashes[componentPath]);
            const prior = Object.values(require(path.join(qualifiedRoot, componentPath))).find(row => row.code === old.code).properties;
            assert.deepEqual(prior.blocks.slice(0, expected.length), expected);
            assert.equal(prior.blocks[expected.length].anchor, 'installer-read-only-qualification');
            assert.match(contract.documentationText(prior.blocks.slice(expected.length)), /dry-run plan is not execution/);
            const changedBlocks = current.blocks.flatMap((block, i) =>
                JSON.stringify(block) === JSON.stringify(prior.blocks[i]) ? [] : [i]);
            assert.deepEqual(changedBlocks, current.code === 'builder.workspace-generation' ? [1, 5, 26] : [24, 27, 44, 63]);
            assert.match(contract.documentationText(current.blocks), /original actor and confirmed digest/);
        }
        assert.deepEqual(current.sourceEvidence, replaceCitation(old.properties.sourceEvidence, from, to)
            .concat(owner.endsWith('/installer') ? ['test/installerReadOnlyAcceptance.test.js'] : ['config/properties.js']));
        assert.deepEqual(current.headings.slice(0, old.properties.headings.length), old.properties.headings);
        assert.deepEqual(current.headings, current.blocks.filter(block => block.kind === 'heading')
            .map(({text, anchor, level}) => ({text, anchor, level})));
        assert.equal(current.route, old.properties.route);
        assert.equal(current.lifecycleState, 'STAGED');
        for (const evidence of current.sourceEvidence) contract.validateSourceEvidence(ownerRoot, evidence);
        const page = metadata.find(row => row.documentId === current.code);
        assert.equal(page.sourcePath, current.source.path);
        assert.equal(page.sourceChecksum, current.source.checksum);
        const mode = fixture.articles.find(row => row.id === current.code).digestMode;
        const text = contract.documentationText(current.blocks);
        const body = mode === 'blocksJSON' ? JSON.stringify(current.blocks) :
            mode === 'titledText' ? '# ' + current.title + '\n\n' + text : text;
        assert.equal(current.source.checksum, contract.sha256(body));
        assert.equal(search.find(row => row.targetCode === page.code).searchText, current.searchText);
    }
    const targets = new Map(Object.keys(active.generatedHashes).filter(file =>
        file.includes('/records/') && file.endsWith('Data.js') && !file.endsWith('PublicationStateData.js'))
        .flatMap(file => Object.values(require(path.join(ownerRoot, 'data', file))).map(row => [row.code, row])));
    const oldStates = records(fixture.frozen, 'PublicationState');
    const priorRoot = path.join(ownerRoot, 'test/fixtures', owner.endsWith('/installer') ?
        'installerDocumentationSearchFrozen007' : 'shoppingListDocumentationFrozenReleaseZero');
    const earlierStates = new Map();
    {
        const earlier = require(path.join(priorRoot, 'manifest.json')).sections.documentation;
        for (const file of Object.keys(earlier.generatedHashes).filter(file => file.endsWith('PublicationStateData.js'))) {
            assert.equal(contract.sha256(exactMember(path.join(priorRoot, file), earlier.generatedHashes[file])), earlier.generatedHashes[file]);
            for (const row of Object.values(require(path.join(priorRoot, file)))) earlierStates.set(row.code, row);
        }
    }
    for (const state of records(active, 'PublicationState', ownerRoot)) {
        assert.equal(state.author, oldStates.find(row => row.code === state.code).author);
        assert.ok(state.author);
        assert.equal(state.lifecycleState, 'STAGED');
        const earlier = earlierStates.get(state.code);
        if (earlier && earlier.checksum === state.checksum) {
            const expectedState = owner.endsWith('/shoppingList') ? { ...earlier, stagedVersion: retained.version } : earlier;
            assert.deepEqual(state, expectedState);
        }
        else assert.equal(state.stagedVersion, retained.version);
        assert.deepEqual(state.auditTrail, []);
        for (const key of ['actor', 'reviewer', 'approver', 'publisher', 'onlineVersion'])
            assert.equal(Object.hasOwn(state, key), false, state.code + ':' + key);
        assert.equal(state.checksum, contract.sha256(JSON.stringify(targets.get(state.targetCode))));
    }
});

test('replacement citations point to actual owner authority rather than placeholders', () => {
    const groups = Object.values(require('../../nodics.platform/modules/profile/data/init-v001/records/identity/profileUserGroupData'));
    assert(groups.find(group => group.code === 'customerUserGroup').permissions.includes('commerce.shoppingList.own'));
    const installer = fs.readFileSync(path.join(root, owners[1], 'llm/contracts/installer-api-scope-contract.md'), 'utf8');
    assert.match(installer, /Current read-only APIs must not execute shell commands, mutate repositories/);
    assert.match(installer, /Profile remains the permission authority/);
    assert.match(installer, /POST \/nodics\/installer\/v0\/evidence\/read/);
});
