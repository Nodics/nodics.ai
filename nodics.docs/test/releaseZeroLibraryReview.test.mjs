/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @override Extend the owner’s test scenarios with project-specific cases and retain the existing assertions.
 * @module nodics.docs/test/releaseZeroLibraryReview @description Projects reviewed owner CMS bytes in isolated roots, checks retained historical compositions and validates a single Release 0 per dataset without installing or publishing content. @owner nodics.docs @layer test */
import assertReleaseMembers from './fixtures/releaseZeroLibraryReview/assertReleaseMembers.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { qualifySemanticReview } from '../scripts/semantic-review-contract.mjs';

const require = createRequire(import.meta.url);
const framework = fileURLToPath(new URL('../..', import.meta.url));
import { prepareReview, copyMember, readHistoricalManifest, exactMember } from './fixtures/releaseZeroLibraryReview/history.mjs';
const shipping = require('./fixtures/releaseZeroLibraryReview/shipping-baseline.json');
const contract = require('../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService');
const baseline = require('../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectDataManifestService');
const manifestPlan = require('./fixtures/releaseZeroLibraryReview/manifest-changes.json');

function reviewArticles(directory, source) {
    const original = require('./evidence/semantic-documentation-review-2026-10-07.json');
    const evidence = require('./evidence/semantic-documentation-closure.json');
    for (const name of Object.keys(evidence.sourceFileSha256)) copyMember(directory, name);
    for (const item of original.items) {
        const outcome = qualifySemanticReview({ item: item.item, action: item.requestedAction }, evidence, source.documents, directory);
        assert.equal(outcome.status, 'closed-with-evidence', item.item + ': ' + outcome.reviewDiagnostic);
    }
}

test('shipping Release 0 preserves the full library scope and recovery identities in a disposable workspace', t => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-library-review-'));
    t.after(() => fs.rmSync(workspace, { recursive: true, force: true }));
    const history = path.join(workspace, 'history'), candidate = path.join(workspace, 'proposed');
    prepareReview(history, false);
    prepareReview(candidate, true);
    const historicalDocs = path.join(history, 'nodics.docs'), nextDocs = path.join(candidate, 'nodics.docs');
    const original = contract.readDocumentationRelease(historicalDocs);
    const intermediate = contract.readDocumentationRelease(historicalDocs, 'documentationCurrent');
    const reviewed = contract.validateDataRelease(historicalDocs, 'documentationRelease011');
    const next = contract.validateDataRelease(nextDocs);
    const releases = [original, intermediate, reviewed.releaseComposition];
    for (const release of releases) assert.equal(release.checksum, manifestPlan.compositionChecksums[release.version]);
    assert.equal(next.version, '0.0.0');
    assert.notEqual(next.releaseComposition.checksum, original.checksum);
    const ids = catalogue => catalogue.documents.map(doc => [doc.id, doc.routePath, doc.sourceOwner]).sort();
    assert.deepEqual(ids(next), ids(contract.readDataCatalogue(historicalDocs)));
    assert.deepEqual(ids(next), ids(reviewed));
    assert.equal(next.documents.length, 177);
    assert.equal(contract.validateReferenceGraph([next]).edges.length, 1230);
    const hashBody = doc => contract.sha256(JSON.stringify(doc.blocks));
    const byId = new Map(reviewed.documents.map(doc => [doc.id, hashBody(doc)]));
    for (const document of next.documents) assert.equal(hashBody(document), byId.get(document.id), document.id);
    assert.equal(next.releaseComposition.checksum, shipping.fullLibraryChecksum);
    const former = path.join(workspace, 'before-inline-documentation');
    prepareReview(former, true, { beforeInlineDocumentation: true });
    const oldLibrary = contract.validateDataRelease(path.join(former, 'nodics.docs'));
    assert.equal(oldLibrary.releaseComposition.checksum, shipping.beforeInlineDocumentationChecksum);
    assert.deepEqual(ids(next), ids(oldLibrary));
    const live = contract.validateDataRelease(path.join(framework, 'nodics.docs'));
    const inventory = require('./fixtures/releaseZeroLibraryReview/circaInventoryBeforeConsolidation/selection.json');
    const consolidated = path.join(workspace, 'consolidated-inventory');
    prepareReview(consolidated, true, { consolidated: true });
    const inventoryLibrary = contract.validateDataRelease(path.join(consolidated, 'nodics.docs'));
    assert.equal(inventoryLibrary.releaseComposition.checksum, inventory.currentLibraryChecksum);
    assert.deepEqual(ids(inventoryLibrary), ids(next));
    assert.deepEqual(ids(live), ids(next));
    const previousRoot = path.join(workspace, 'prior-images');
    prepareReview(previousRoot, true, { currentSources: true, beforeImageReview: true });
    const prior = contract.validateDataRelease(path.join(previousRoot, 'nodics.docs'));
    assert.equal(prior.releaseComposition.checksum, '3915526b2608c4a7e9516654676f0a0b396a1cd510c27b6e44cbb759fb440b2d');
    assert.deepEqual(ids(live), ids(prior));
    const earlierRoot = path.join(workspace, 'prior-storage');
    prepareReview(earlierRoot, true, { currentSources: true, beforeRuntimeStorage: true });
    const earlier = contract.validateDataRelease(path.join(earlierRoot, 'nodics.docs'));
    assert.deepEqual(earlier.documents.map(hashBody), prior.documents.map(hashBody));
    assert.equal(earlier.releaseComposition.checksum, 'fd25c5674476967c090252e3033f74bd1676efd4db37c2d8da3e7c11d5ce307f');
    const previousAccess = path.join(workspace, 'prior-access');
    prepareReview(previousAccess, true, { currentSources: true, beforeProfileAccess: true });
    const storage = contract.validateDataRelease(path.join(previousAccess, 'nodics.docs'));
    const changed = require('./fixtures/releaseZeroLibraryReview/runtimeStorageArticles.json');
    const edits = {};
    for (const doc of earlier.documents) {
        const current = storage.documents.find(item => item.id === doc.id);
        if (hashBody(doc) !== hashBody(current)) edits[doc.id] = { old:hashBody(doc), new:hashBody(current) };
    }
    assert.deepEqual(edits, changed);
    const beforeCommands = path.join(workspace, 'prior-project-commands');
    prepareReview(beforeCommands, true, { currentSources: true, beforeProjectCommands: true });
    const access = contract.validateDataRelease(path.join(beforeCommands, 'nodics.docs'));
    assert.deepEqual(access.documents.filter(doc => hashBody(doc) !== hashBody(storage.documents.find(item => item.id === doc.id)))
        .map(doc => doc.id), ['foundation.service-runtime-overrides']);
    const guide = live.documents.find(doc => doc.id === 'foundation.service-runtime-overrides');
    assert.match(guide.body, /Service access → Runtime access/);
    assert.doesNotMatch(guide.body, /remoteModules|fresh shared credential may still be issued/);
    assert.match(guide.body, /Standard connections need no separate Sample or manual approval/);
    const beforeSenders = path.join(workspace, 'prior-sender-review');
    prepareReview(beforeSenders, true, { currentSources: true, beforeSenderReview: true });
    const commands = contract.validateDataRelease(path.join(beforeSenders, 'nodics.docs'));
    assert.equal(commands.releaseComposition.checksum, '11a2cc8e2a629dbd4d1a746b7241a1f8c0ca776ea66c773ef9dc2468fb59554b');
    const beforeDepth = path.join(workspace, 'prior-source-depth');
    prepareReview(beforeDepth, true, { currentSources: true, beforeSourceDepth: true });
    const predecessor = contract.validateDataRelease(path.join(beforeDepth, 'nodics.docs'));
    assert.equal(predecessor.releaseComposition.checksum, '0f458937c3f939125ec2fe756f1eee5860443ab9064c5c31c93fad4c8ce8db3e');
    assert.deepEqual(ids(predecessor), ids(commands));
    assert.deepEqual(predecessor.documents.filter(doc => hashBody(doc) !== hashBody(commands.documents.find(item => item.id === doc.id)))
        .map(doc => doc.id).sort(), ['accelerators.agora-apparel-product-data-authoring', 'communication.email-sms-templates', 'foundation.tooling-runtime-contracts',
            'framework.local-quick-start', 'process.qa-regression-guide']);
    const templates = live.documents.find(doc => doc.id === 'communication.email-sms-templates');
    assert.doesNotMatch(templates.body, /trustedSourceModules/);
    assert.match(templates.body, /Request messages/);
    assert.match(templates.body, /Request identity verification/);
    assert.deepEqual(commands.documents.filter(doc => hashBody(doc) !== hashBody(access.documents.find(item => item.id === doc.id)))
        .map(doc => doc.id), ['foundation.tooling-runtime-contracts']);
    const tooling = live.documents.find(doc => doc.id === 'foundation.tooling-runtime-contracts');
    assert.match(tooling.body, /npm exec -- nodics project:run topology:start/);
    assert.match(tooling.body, /Commerce by default and Apparel/);
    assert.doesNotMatch(tooling.body, /topology:start:all|nodics\.environment\.json/);
    assert.match(tooling.body, /matching project reference Sample/);
    assert.match(tooling.body, /--sample-data=true/);
    assert.equal(live.releaseComposition.checksum, '2fd79131ec106e544d57e6a331a931a35247c5607d4dbd3b271da17afbd4f489');
    const depth = require('./evidence/semantic-documentation-source-depth-2026-12-24.json');
    assert.deepEqual(ids(predecessor), ids(live));
    const before = new Map(predecessor.documents.map(doc => [doc.id, doc]));
    const changedArticles = live.documents.filter(doc => hashBody(doc) !== hashBody(before.get(doc.id)));
    assert.deepEqual(changedArticles.map(doc => doc.id).sort(), depth.items.map(row => row.documentId).sort());
    for (const doc of changedArticles) {
        const review = depth.items.find(row => row.documentId === doc.id);
        const priorArticle = before.get(doc.id);
        assert.equal(hashBody(priorArticle), review.previousBlocksSha256);
        assert.equal(hashBody(doc), review.articleBlocksSha256);
        assert.equal(doc.lifecycleState, priorArticle.lifecycleState);
        assert.equal(doc.lifecycleState, 'STAGED');
        const claim = doc.sourceCoverage.find(entry => entry.anchors.includes(review.anchors[0]));
        assert.deepEqual(claim.anchors, review.anchors);
        assert.ok(claim.evidence.every(file => Object.hasOwn(review.sourceFiles,
            path.relative(framework, path.resolve(doc.ownerRoot, file)).split(path.sep).join('/'))));
        for (const [file, checksum] of Object.entries(review.sourceFiles))
            assert.equal(contract.sha256(fs.readFileSync(path.join(framework, file))), checksum, file);
    }
    assert.equal(access.releaseComposition.checksum, '8d7419146d5159260fb9f2ed1ee15ffd1efc275f13b28482452aab0356aea328');
    assert.equal(storage.releaseComposition.checksum, 'a76e1ad0e10738e5a161b54bef6734c0c2621dfa538c67b705639b3226b5213d');
    for (const doc of inventoryLibrary.documents) {
        const current = earlier.documents.find(item => item.id === doc.id);
        if (doc.id === inventory.documentId) {
            const rows = current.blocks.find(block => block.kind === 'table' && block.headers[0] === 'Section').rows;
            assert.equal(rows.length, 89);
            assert.equal(new Set(rows.map(row => row[0])).size, rows.length);
            assert.ok(rows.every(row => row[2] === '0.0.0'));
            for (const name of ['networkOperators', 'circaMediaIntake']) assert.ok(rows.some(row => row[0] === name));
        } else if (doc.id === 'framework.release-upgrade-compatibility') {
            assert.ok(doc.body.includes('UPDATE_AVAILABLE at the same version'));
            assert.ok(current.body.includes('INVALID_RELEASE, including 0.0.0'));
        } else assert.equal(hashBody(current), hashBody(doc), doc.id);
        const previous = next.documents.find(item => item.id === doc.id);
        if (doc.id !== inventory.documentId) {
            assert.equal(hashBody(doc), hashBody(previous), doc.id);
            continue;
        }
        const blocks = structuredClone(previous.blocks);
        const table = blocks.find(block => block.kind === 'table' && block.headers[0] === 'Section');
        const changed = table.rows.filter(row => row[2] !== '0.0.0');
        assert.equal(changed.length, inventory.changedRows);
        changed.forEach(row => { row[2] = '0.0.0'; });
        assert.deepEqual(doc.blocks, blocks, doc.id);
    }
    for (const file of shipping.separateOwners) {
        const owner = path.dirname(path.dirname(file));
        const archived = readHistoricalManifest(path.join(framework, owner)).sections;
        const previous = archived.documentationCurrent ?? archived.documentation;
        const selected = contract.validateDataRelease(path.join(candidate, owner)).releaseComposition;
        assert.equal(selected.version, '0.0.0');
        assert.equal(selected.children[0].version, '0.0.0');
        assertReleaseMembers(selected.fileRoot, selected.manifest, previous, path.join(framework, owner, 'data'));
        for (const section of Object.keys(archived)) {
            const historical = contract.readDocumentationRelease(path.join(history, owner), section);
            assert.equal(historical.version, archived[section].version);
            assert.equal(historical.children[0].version, '0.0.3');
        }
    }
    const projection = baseline.validateUnreleasedBaseline({ projectRoot: candidate });
    assert.equal(projection.effects, false);
    assert.equal(projection.sections.every(s => s.version === '0.0.0'), true);
    assert.equal(next.releaseComposition.children.length, 62);
    const affected = new Set(['locationApproval', 'locationDraft', 'locationProjection', 'locationSearch', 'locationType', 'wasteMaterial']);
    for (const [i, child] of next.releaseComposition.children.entries()) {
        assert.equal(child.manifest.pack, original.children[i].manifest.pack);
        assert.equal(child.version, '0.0.0');
        assert.equal(child.children.length, 1);
        assert.equal(child.children[0].version, '0.0.0');
        assertReleaseMembers(child.fileRoot, child.manifest, reviewed.releaseComposition.children[i].manifest, path.join(framework, path.relative(candidate, child.fileRoot)));
        if (!affected.has(child.manifest.pack)) continue;
        const local = { ...child, children: [] }, before = { ...original.children[i], children: [] };
        const states = contract.readReleaseRecords(local, 'PublicationState').records;
        const priorStates = contract.readReleaseRecords(before, 'PublicationState').records;
        const targets = ['Node', 'PageMetadata', 'SearchMetadata'].flatMap(family => contract.readReleaseRecords(local, family).records);
        assert.equal(states.length, 4);
        for (const [offset, row] of states.entries()) {
            const target = targets.find(q => q.code === row.targetCode);
            assert.equal(row.checksum, contract.sha256(JSON.stringify(target)));
            assert.equal(row.lifecycleState, 'STAGED');
            assert.deepEqual(row, { ...priorStates[offset], checksum: row.checksum, stagedVersion: '0.0.2' });
        }
    }
    assert.ok(next.documents.every(doc => !/apparelProduct under apparel|Agora (?:Electronics|Telco)/.test(contract.documentationText(doc.blocks))));
    const navigation = contract.readReleaseRecords(next.releaseComposition, 'Component').records.find(row => row.code === 'nodicsDocumentationNavigation').properties.items;
    assert.ok(navigation.every(row => !['accelerators.agora-electronics-product-semantics','accelerators.agora-telco-service-journey'].includes(row.code)));
    assert.throws(() => contract.readReleaseRecords({ ...next.releaseComposition, children: [original.children[0], ...next.releaseComposition.children.slice(1)] }, 'Component'), { code:'ERR_TOOL_DOC_00011' });
    const currentRoot = path.join(workspace, 'current');
    prepareReview(currentRoot, true, { currentSources: true });
    const selected = contract.validateDataRelease(path.join(currentRoot, 'nodics.docs'));
    assert.equal(selected.releaseComposition.checksum, live.releaseComposition.checksum);
    reviewArticles(currentRoot, selected);
    t.diagnostic('Shipping source only: ' + live.releaseComposition.checksum + ', ' + projection.sections.length + ' Release 0 sections');
});

test('both central documentation selections ship exactly the images declared by Media', () => {
    const assets = require('../data/docs-v001/assets/documentation/assetManifest');
    const records = Object.values(require('../data/docs-v001/records/documentation/nodicsDocumentationMediaData'));
    const paths = records.map(({ code, asset }) => ({ mediaCode: code, ...asset }));
    assert.deepEqual(assets, paths);
    const images = Object.fromEntries(assets.map(asset => ['docs-v001/' + asset.sourceFile, asset.checksum]));
    const { documentation, foundation } = require('../data/manifest.json').sections;
    for (const section of [documentation, foundation]) {
        const shipped = Object.entries(section.generatedHashes).filter(([file]) => file.includes('/files/images/'));
        assert.deepEqual(Object.fromEntries(shipped), images);
    }
});

test('each documented frozen member reconstructs only its original release bytes', () => {
    const members = { ...require('./fixtures/releaseZeroLibraryReview/frozen-source-replay.json'),
        ...require('./fixtures/releaseZeroLibraryReview/module-frozen-source-replay.json') };
    const recover = require('../../nodics.foundation/modules/nTooling/test/helpers/readFrozenFixtureSource');
    for (const [file, change] of Object.entries(members)) {
        const fullPath = path.join(framework, 'nodics.docs', file);
        const current = fs.readFileSync(fullPath);
        const original = exactMember(fullPath, change.originalSha256);
        assert.equal(contract.sha256(current), change.documentedSha256, file);
        assert.equal(contract.sha256(original), change.originalSha256, file);
        if (change.steps) {
            let bytes = current;
            for (const step of change.steps) {
                assert.ok(!recover(bytes, step.originalSha256, { ...step, length: step.length + 1 }), file);
                bytes = recover(bytes, step.originalSha256, step);
                assert.ok(bytes, file);
            }
            assert.deepEqual(bytes, original);
            continue;
        }
        assert.ok(!recover(Buffer.concat([current, Buffer.from(' ')]), change.originalSha256, change), file);
        // Moving a slash across adjacent JSDoc comments can produce identical historical bytes.
        // Removing the same-sized range from the licensed preamble, or changing its size, cannot.
        assert.ok(!recover(current, change.originalSha256, { ...change, offset: 0 }), file);
        assert.ok(!recover(current, change.originalSha256, { ...change, length: change.length + 1 }), file);
    }
});
