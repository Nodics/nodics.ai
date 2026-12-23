/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @override Extend the owner’s test scenarios with project-specific cases and retain the existing assertions.
 * @module nodics.docs/test/postReleaseSourceCorrections @description Qualifies corrected operational guidance and exact current metadata without rewriting historical source evidence. @owner nodics.docs @layer test */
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
const articles = new Map();
const cases = [
    ['nodics.foundation/modules/nData/nImport/import', 'documentationPolicyPredecessor', '0.0.4', 'importDocumentationFrozen003', '0.0.3'],
    ['nodics.platform/modules/installer', 'documentationMetadataBefore005', '0.0.7', 'installerDocumentationFrozen006', '0.0.6'],
    ['nodics.wcms/modules/media', 'documentationCleanupBefore003', '0.0.5', 'mediaDocumentationFrozen003', '0.0.3', 'mediaDocumentationFrozen004', '0.0.4'],
    ['nodics.process/modules/cronjob', 'documentationExecutionBefore005', '0.0.6'],
    ['nodics.foundation/modules/nNms', 'nmsDocumentationFrozen005', '0.0.6'],
    ['nodics.foundation/modules/nOtp', 'otpDocumentationFrozen002', '0.0.3']
];

const verifiedReleases = {
    installer: 'installerDocumentationSearchFrozen007',
    cronjob: 'cronjobDocumentationSearchFrozen006'
};

for (const [owner, fixture, version, ...interveningVersions] of cases) test(owner + ': forward source correction preserves history and aligns current projections', () => {
    const dir = path.join(root, owner);
    const fixtureRoot = path.join(dir, 'test/fixtures', fixture);
    const previousManifest = fs.existsSync(path.join(fixtureRoot, 'manifest.json'))
        ? path.join(fixtureRoot, 'manifest.json') : fixtureRoot + '.json';
    const previous = require(previousManifest).sections.documentation;
    const activeSource = path.join(dir, 'data');
    const active = require(path.join(activeSource, 'manifest.json')).sections.documentation;
    const retained = readHistoricalManifest(dir).sections.documentation;
    assert.equal(active.version, '0.0.0');
    assertReleaseMembers(activeSource, active, retained);
    const archive = verifiedReleases[path.basename(owner)];
    const verifiedSource = archive ? path.join(dir, 'test/fixtures', archive) : activeSource;
    const verified = archive ? require(path.join(verifiedSource, 'manifest.json')).sections.documentation : retained;
    assert.equal(verified.version, version);
    let predecessor = previous;
    for (let index = 0; index < interveningVersions.length; index += 2) {
        const retained = path.join(dir, 'test/fixtures', interveningVersions[index]);
        const intervening = require(path.join(retained, 'manifest.json')).sections.documentation;
        assert.equal(intervening.version, interveningVersions[index + 1]);
        contract.validateGeneration(predecessor, intervening);
        for (const [file, digest] of Object.entries(intervening.generatedHashes))
            assert.equal(contract.sha256(exactMember(path.join(retained, file), digest)), digest, file);
        predecessor = intervening;
    }
    contract.validateGeneration(predecessor, verified);
    if (archive) contract.validateGeneration(verified, retained);
    assert.throws(() => contract.validateGeneration(previous, { ...verified, version: previous.version }));
    for (const [file, hash] of Object.entries(previous.generatedHashes))
        assert.equal(contract.sha256(exactMember(path.join(dir, 'test/fixtures', fixture, file), hash)), hash, file);
    for (const [file, hash] of Object.entries(verified.generatedHashes))
        assert.equal(contract.sha256(exactMember(path.join(verifiedSource, file), hash)), hash, file);
    const rows = suffix => Object.keys(verified.generatedHashes).filter(file => file.endsWith(suffix + 'Data.js'))
        .flatMap(file => Object.values(require(path.join(verifiedSource, file))));
    const targets = new Map(Object.keys(verified.generatedHashes).filter(file => file.includes('/records/') &&
        file.endsWith('Data.js') && !file.endsWith('PublicationStateData.js'))
        .flatMap(file => Object.values(require(path.join(verifiedSource, file))).map(row => [row.code, row])));
    for (const row of rows('Component')) {
        const a = row.properties;
        if (!a?.blocks) continue;
        articles.set(a.code, a);
        const body = '# ' + a.title + '\n\n' + contract.documentationText(a.blocks);
        const headings = a.blocks.filter(block => block.kind === 'heading').map(({ text, anchor, level }) => ({ text, anchor, level }));
        assert.deepEqual(a.headings, headings, a.code);
        assert.equal(a.source.checksum, contract.sha256(body), a.code);
        assert.equal(a.source.wordCount, contract.countWords(body), a.code);
        assert.equal(a.version, version);
        const page = rows('PageMetadata').find(page => page.documentId === a.code);
        assert.deepEqual(page.headings, headings);
        assert.equal(page.sourceChecksum, a.source.checksum);
        assert.equal(page.wordCount, a.source.wordCount);
        assert.equal(page.sourceWordCount, a.source.wordCount);
        assert.equal(page.sourcePath, a.source.path);
        assert.ok(Object.hasOwn(verified.generatedHashes, a.source.path.replace(/^data\//, '')));
        assert.equal(rows('SearchMetadata').find(row => row.targetCode === page.code).searchText, a.searchText);
    }
    for (const state of rows('PublicationState')) {
        assert.equal(state.checksum, contract.sha256(JSON.stringify(targets.get(state.targetCode))));
        assert.equal(state.stagedVersion, version);
        assert.equal(state.lifecycleState, 'STAGED');
        assert.deepEqual(state.auditTrail, []);
    }
    const defaults = require('../config/properties').cms.publication.baselines;
    assert.equal(require('../../nodics.foundation/modules/nData/nImport/import/src/service/contentPack/defaultContentPackService').contentPackBaselineSite(
        defaults['docs-' + active.pack], active, active.version), active.sites[0]);
    contract.validateDataRelease(dir);
});

test('operational instructions reflect enforcing owners and retain recovery limits', () => {
    const text = id => contract.documentationText(articles.get(id).blocks);
    assert.match(text('data.import-export-provider-guides'), /requires DefaultSchemaReadAccessPolicyService.applyExportPolicies/);
    assert.doesNotMatch(text('data.import-export-provider-guides'), /returns the cloned records without that additional transform/);
    const otp = text('security.otp-security-flow');
    assert.match(otp, /OTP token type before delegating/);
    assert.match(otp, /same tenant, key and purpose/);
    assert.match(otp, /off-type row cannot spend an attempt/);
    const monitoring = text('foundation.nms-runtime-monitoring');
    assert.match(monitoring, /transport outage classified by the shared service client/);
    assert.match(monitoring, /authorization refusal or other request failure preserves its previous state/);
    assert.match(monitoring, /remaining eligible peers before reporting the first refusal/);
    const media = text('wcms.media-operations-runbook');
    assert.match(media, /media\.cleanup\.manage.*Enterprise.*tenant.*candidate/);
    assert.match(media, /references.*Media sets.*Online pages.*rollback versions.*inconclusive/);
    assert.match(media, /Retirement.*preserves.*physical file/);
    assert.match(media, /scan or cleanup batch.*100.*500/);
    assert.match(media, /retired object.*checksum.*references.*provider.*storage key.*shared file stays/);
    assert.doesNotMatch(media, /legal[ -]?hold|\bunheld\b/i);
    // nConfig belongs to the full library and is outside the six historical cases above.
    const runtime = contract.readDataCatalogue(path.join(root, 'nodics.docs')).documents
        .find(document => document.id === 'framework.runtime-server-composition');
    assert.ok(runtime);
    const composition = contract.documentationText(runtime.blocks);
    for (const setting of ['servers.default.storage.root', 'log.storage.providers.local.basePath', 'data.import.directory',
        'search.storage.directory', 'media.storage.providers.local.basePath']) assert.ok(composition.includes(setting), setting);
    assert.match(text('data.import-export-migration'), /runtimeData\/import.*runtimeData\/media\/import.*runtimeData\/media\/export/);
    assert.match(text('wcms.media-storage-delivery'), /temp\/media.*ambiguous copies.*Custom locations are isolated/);
    assert.match(text('process.cronjob-data-authoring'), /configured cronjob.processTriggerConnection receives one authenticated POST/);
    assert.match(text('process.cronjob-data-authoring'), /STOPED when inactive, PAUSED when paused/);
    for (const id of ['installer.installed-runtime-application-builder', 'builder.workspace-generation']) {
        const guide = text(id);
        assert.match(guide, /info response always reports mutatingOperationsEnabled as false/);
        assert.match(guide, /installer\.workspace\.build/);
        assert.match(guide, /original actor and confirmed digest/);
        assert.match(guide, /uncertain outcome requires inspection/);
        assert.doesNotMatch(guide, /installer\.applicationBuilder\.mutatingOperationsEnabled/);
    }
});
