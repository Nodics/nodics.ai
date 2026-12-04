/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @override Extend the owner’s test scenarios with project-specific cases and retain the existing assertions.
 * @module nodics.docs/test/documentationCompositionForward @description Guards the composition-only forward version, unchanged shared payloads and native recursive checksum without asserting installed or Online state. @owner nodics.docs @layer test */
import assertReleaseMembers from './fixtures/releaseZeroLibraryReview/assertReleaseMembers.cjs';
import test, { before, after } from 'node:test';
import os from 'node:os';
import { prepareReview, readHistoricalManifest, exactMember } from './fixtures/releaseZeroLibraryReview/history.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contract = require('../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService');
const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-library-history-'));
const pastRoot = path.join(workspace, 'nodics.docs');
before(() => prepareReview(workspace, false));
after(() => fs.rmSync(workspace, { recursive: true, force: true }));
const previous = require('./fixtures/documentationCompositionBefore003.json').sections;
const current = require('./fixtures/documentationCompositionBefore004.json').sections;
const active = require('../data/manifest.json').sections;
const released007 = require('./fixtures/documentationCompositionBefore008.json').sections;
const before007 = require('./fixtures/documentationCompositionBefore007.json').sections;
const beforeReleaseZero = require('./fixtures/documentationCompositionBeforeReleaseZero.json');
const cacheRoot = path.resolve(root, '../nodics.foundation/modules/nCache/cache');
const cacheBefore003 = require(path.join(cacheRoot, 'test/fixtures/documentationCompositionBefore003.json')).sections.documentation;

test('cache 0.0.3 and library 0.0.7 advance composed identities without rewriting article payloads', () => {
    const cache = require(path.join(cacheRoot, 'data/manifest.json')).sections.documentation;
    const historicalCache = { ...cacheBefore003, version: '0.0.3' };
    assert.equal(cacheBefore003.version, '0.0.2');
    assert.ok(contract.releaseChecksum(cache.generatedHashes) === cache.releaseChecksum);
    assertReleaseMembers(path.join(cacheRoot, 'data'), cache, historicalCache);
    assert.equal(before007.documentation.version, '0.0.6');
    assert.equal(released007.documentation.version, '0.0.7');
    assert.deepEqual({ ...released007.documentation, version: before007.documentation.version }, before007.documentation);
    assert.deepEqual(released007.foundation, before007.foundation);
    assert.equal(released007.foundation.version, '0.0.3');
    contract.validateGeneration(cacheBefore003, historicalCache);
    const retained = readHistoricalManifest(cacheRoot).sections.documentation;
    contract.validateGeneration(historicalCache, retained);
    assert.equal(cache.version, '0.0.0');
    assertReleaseMembers(path.join(cacheRoot, 'data'), cache, retained);
    contract.validateGeneration(before007.documentation, released007.documentation);
    const library = contract.readDocumentationRelease(root);
    const child = library.children.find(item => item.manifest.pack === 'cache');
    const standalone = contract.readDocumentationRelease(cacheRoot);
    assert.equal(child.version, cache.version);
    assert.equal(child.checksum, standalone.checksum);
    assert.equal(standalone.children[0].version, active.foundation.version);
    assert.equal(standalone.children[0].checksum, active.foundation.releaseChecksum);
});

test('library 0.0.3 advances only the composition version and preserves shared Foundation 0.0.2', () => {
    assert.equal(previous.documentation.version, '0.0.2');
    assert.equal(current.documentation.version, '0.0.3');
    assert.deepEqual({ ...current.documentation, version: previous.documentation.version }, previous.documentation);
    assert.deepEqual(current.foundation, previous.foundation);
    assert.equal(current.foundation.version, '0.0.2');
    assert.equal(current.documentation.includes.length, 64);
    contract.validateGeneration(previous.documentation, current.documentation);
    // These frozen selections describe the historical composition-only change.
    // The current unreleased v001 source has since advanced independently.
    assert.deepEqual(current.documentation.generatedHashes, previous.documentation.generatedHashes);
    assert.equal(contract.releaseChecksum(previous.documentation.generatedHashes), previous.documentation.releaseChecksum);
    assert.equal(contract.releaseChecksum(current.documentation.generatedHashes), current.documentation.releaseChecksum);
});

test('native content-pack inspection includes current owner versions in its recursive checksum', () => {
    const inspected = contract.readDocumentationRelease(root);
    assert.equal(inspected.version, '0.0.0');
    assert.equal(active.foundation.version, '0.0.0');
    const historical = readHistoricalManifest(root).sections;
    assert.equal(historical.foundation.version, '0.0.3');
    assert.equal(historical.foundationCurrent.version, '0.0.6');
    const retired = new Set(['electronicsProduct', 'telcoSubscription']);
    const expected = current.documentation.includes.filter(inc => !retired.has(inc.manifestPack))
        .map(inc => inc.manifestPack === 'apparelProduct' ? {
            ...inc,
            source: { ...inc.source, manifestPath: 'nodics.accelerators/modules/agora/modules/agoraCatalog/data/manifest.json' },
        } : inc);
    assert.deepEqual(active.documentation.includes, expected);
    assert.equal(active.documentation.pack, current.documentation.pack);
    for (const section of [active.foundation, active.documentation]) {
        assert.equal(section.contentPath, 'docs-v001');
        for (const [file, checksum] of Object.entries(section.generatedHashes)) {
            assert.equal(contract.sha256(fs.readFileSync(path.join(root, 'data', file))), checksum, file);
        }
        assert.equal(contract.releaseChecksum(section.generatedHashes), section.releaseChecksum);
    }
    const selected = new Map(inspected.children.map(child => [child.manifest.pack, child]));
    assert.equal(selected.size, active.documentation.includes.length);
    for (const include of active.documentation.includes) {
        const child = selected.get(include.manifestPack);
        const manifestPath = path.resolve(root, '..', include.source.manifestPath);
        const section = JSON.parse(fs.readFileSync(manifestPath, 'utf8')).sections[include.source.manifestSection];
        assert.equal(child?.version, section.version, include.manifestPack);
        const standalone = contract.readDocumentationRelease(path.dirname(path.dirname(manifestPath)), include.source.manifestSection);
        assert.equal(child.checksum, standalone.checksum, include.manifestPack);
    }
    assert.equal(selected.get('commsCore').manifest.sourceAuthority, 'data/docs-v001/records/documentation');
    assert.equal(inspected.children.length, 62);
    assert.notEqual(inspected.checksum, current.documentation.releaseChecksum);
    assert.equal(contract.readDocumentationRelease(root).checksum, inspected.checksum);
    const validated = contract.validateDataRelease(root);
    assert.equal(new Set(validated.documents.map(document => document.id)).size, validated.documents.length);
});

test('Release 0 selects the shared Foundation and retains its immutable predecessors for recovery', () => {
    const previous = beforeReleaseZero.sections;
    const inspected = contract.readDocumentationRelease(root);
    const eWaste = inspected.children.find(child => child.manifest.pack === beforeReleaseZero.child.pack);
    assert.equal(previous.documentation.version, '0.0.9');
    assert.equal(beforeReleaseZero.child.version, '0.0.9');
    assert.equal(eWaste.version, require(path.join(root, '..', 'nodics.accelerators/modules/waste/modules/eWaste/data/manifest.json')).sections.documentation.version);
    assert.notEqual(eWaste.checksum, beforeReleaseZero.child.checksum);
    assert.notEqual(inspected.checksum, beforeReleaseZero.compositionChecksum);
    const archived = readHistoricalManifest(root).sections;
    assert.deepEqual(archived.foundation, previous.foundation);
    assert.deepEqual(archived.foundation, released007.foundation);
    contract.validateGeneration(archived.foundation, archived.foundationCurrent);
    const frozen = contract.readDocumentationRelease(pastRoot, 'foundation');
    assert.equal(active.foundation.version, '0.0.0');
    assert.equal(frozen.version, previous.foundation.version);
    assert.equal(frozen.checksum, previous.foundation.releaseChecksum);
    contract.validateGeneration(null, active.documentation);
    contract.validateGeneration(active.documentation, active.documentation);
    assert.throws(() => contract.validateGeneration(previous.documentation, active.documentation), { code: 'ERR_TOOL_DOC_00006' });
});

test('documentation readers inherit their own named CMS baseline and retain the selected pack', t => {
    const configuration = require('../config/properties');
    const owner = require('../../nodics.platform/modules/backoffice/src/service/defaultBackofficeApplicationInitializationService');
    const previous = global.CONFIG;
    t.after(() => { global.CONFIG = previous; });
    global.CONFIG = { get: key => configuration[key] };
    for (const [code, profile] of Object.entries(configuration.backofficeApplicationInitialization.profiles)) {
        const baseline = configuration.cms.publication.baselines[code];
        assert.ok(baseline, code);
        assert.equal(Object.hasOwn(profile, 'baselineCode'), false, code);
        assert.equal(owner.resolveProfileIdentity(profile, code).baselineCode, code);
        assert.equal(profile.contentPackCode, baseline.contentPackCode);
    }
    const profile = configuration.backofficeApplicationInitialization.profiles['docs-apparelproduct'];
    assert.equal(owner.resolveProfileIdentity({ ...profile, contentPackCode: 'otherPack' }, 'docs-apparelproduct').baselineCode, undefined);
    assert.equal(owner.resolveProfileIdentity({ ...profile, baselineCode: 'partnerSelection' }, 'docs-apparelproduct').baselineCode, 'partnerSelection');
});

test('optional pack selectors resolve exact child sources independently of other aggregate children', t => {
    const previous = { CONFIG: global.CONFIG, _: global._ };
    t.after(() => Object.assign(global, previous));
    const configuration = require('../config/properties').data.contentPacks;
    const effective = { ...configuration, enabled: true, allowedContractVersions: [0, 1, 2],
        packs: { ...configuration.packs } };
    global.CONFIG = { get: () => ({ contentPacks: effective }) };
    global._ = require('lodash');
    const service = contract.documentationSourceService(root);
    const includes = new Map(active.documentation.includes.map(include => [include.manifestPack, include.source]));
    const joined = Object.entries(configuration.packs).filter(([, pack]) => pack.sourceFromManifest);
    assert.equal(joined.length, includes.size);
    const baselines = Object.values(require('../config/properties').cms.publication.baselines);
    for (const [code, pack] of joined) {
        const source = service.resolvePackContext(code).source;
        const originalSource = includes.get(pack.manifestPack);
        assert.deepEqual(source, originalSource);
        const baseline = baselines.find(selection => selection.contentPackCode === code);
        const manifest = JSON.parse(fs.readFileSync(path.join(root, '..', source.manifestPath), 'utf8'));
        assert.equal(baseline?.releaseVersion, manifest.sections[source.manifestSection].version, code);
    }
    assert.equal(service.resolvePackContext('nodicsDocumentationFoundation').source.manifestSection, 'foundation');
    assert.equal(service.resolvePackContext('circaDocumentation').source.manifestSection, 'referenceDocumentation');
    assert.equal(service.resolvePackContext('nodicsDocumentation').source.repositoryName, 'nodics.docs');
    assert.throws(() => service.resolvePackContext('unconfiguredDocumentation'), { code: 'ERR_IMP_00004' });

    assert.throws(() => service.resolvePackContext('foundation'), { code: 'ERR_IMP_00004' });
    assert.deepEqual(Object.entries(configuration.packs).filter(([, pack]) => pack.source?.manifestSection === 'foundation').map(([code]) => code), ['nodicsDocumentationFoundation']);
    const sample = configuration.packs.apparelProductDocumentation;
    const direct = includes.get(sample.manifestPack);
    assert.throws(() => service.resolveManifestChildSource(effective, 'unselected', sample.sourceFromManifest),
        { code: 'ERR_IMP_00003' });
    assert.throws(() => service.resolveManifestChildSource(effective, sample.manifestPack,
        { ...sample.sourceFromManifest, manifestPath: '../data/manifest.json' }), /escapes/);
    effective.packs.apparelProductDocumentation = { ...sample, source: { manifestSection: 'custom' } };
    assert.deepEqual(service.resolvePackContext('apparelProductDocumentation').source,
        { ...direct, manifestSection: 'custom' });
    effective.packs.apparelProductDocumentation = { ...sample,
        sourceFromManifest: { ...sample.sourceFromManifest, manifestSection: 'missing' }, source: direct };
    assert.deepEqual(service.resolvePackContext('apparelProductDocumentation').source, direct);
    effective.packs.apparelProductDocumentation = sample;

    const resolve = service.resolveContainedPath;
    const unrelated = includes.get('redisCache').manifestPath;
    service.resolveContainedPath = function (directory, relative, label) {
        if (label === 'manifest' && relative === unrelated)
            throw this.createError('ERR_IMP_00004', 'Unrelated documentation owner is unavailable');
        return resolve.call(this, directory, relative, label);
    };
    assert.equal(service.inspectRelease(service.resolvePackContext('apparelProductDocumentation')).manifest.pack,
        'apparelProduct');
    assert.throws(() => service.inspectRelease(service.resolvePackContext('nodicsDocumentation')), { code: 'ERR_IMP_00004' });
});

test('independent Apparel documentation composes its current overview and keeps the sealed library recoverable', () => {
    const directory = path.join(root, '../nodics.accelerators/modules/agora/modules/agoraCatalog');
    const historicOwner = path.join(workspace, path.relative(path.dirname(root), directory));
    const original = contract.readDocumentationRelease(historicOwner);
    const selection = contract.readDocumentationRelease(historicOwner, 'documentationCurrent');
    contract.validateGeneration(original.manifest, selection.manifest);
    assert.equal(original.version, '0.0.3');
    assert.equal(original.checksum, '1177adbf27196ac751196b53a0bb490e34a3949415c14a7666bfa228fec7b0b1');
    assert.equal(selection.version, '0.0.4');
    assert.deepEqual(original.manifest.generatedHashes, selection.manifest.generatedHashes);
    assert.deepEqual(selection.children.map(child => [child.manifest.pack, child.version, child.checksum]), [
        ['nodics.docs', '0.0.6', '441f5f760c987d4bed6d15d520178161b4cfbea3ea6f1a3fa8cb982542379b0d'],
    ]);
    assert.notEqual(selection.checksum, original.checksum);
    const library = contract.readDocumentationRelease(root);
    assert.equal(contract.readDocumentationRelease(pastRoot).children.find(child => child.manifest.pack === 'apparelProduct').checksum, original.checksum);
    assert.equal(library.children.find(child => child.manifest.pack === 'apparelProduct').checksum,
        contract.readDocumentationRelease(directory).checksum);
    const codes = ['accelerators.agora-industry-templates', 'accelerators.agora-apparel-product-data-authoring'];
    const documents = contract.readDataCatalogue(directory).documents;
    for (const code of codes) {
        const article = documents.find(doc => doc.id === code);
        assert.ok(article, code);
        assert.doesNotMatch(contract.documentationText(article.blocks), /Agora Electronics|Agora Telco/i);
    }
    const items = contract.readReleaseRecords(selection, 'Component').records
        .find(record => record.code === 'nodicsDocumentationNavigation').properties.items;
    for (const code of codes) assert.ok(items.some(item => item.code === code), code);
    for (const retired of ['accelerators.agora-electronics-product-semantics', 'accelerators.agora-telco-service-journey']) {
        assert.equal(items.some(item => item.code === retired), false, retired);
        assert.equal(documents.some(article => article.id === retired), false, retired);
    }
});

test('the standalone classification successor preserves its predecessor and exact publication scope', () => {
    const archived = path.join(root, 'test/fixtures/foundationDocumentationFrozen004');
    const predecessor = require(path.join(archived, 'section.json'));
    const successor = require('./fixtures/foundationDocumentationFrozen005/section.json');
    const archivedShared = readHistoricalManifest(root).sections.foundationCurrent;
    const successorMember = file => Object.hasOwn(archivedShared.generatedHashes, file)
        ? path.join(pastRoot, 'data', file) : path.join(root, 'test/fixtures/foundationDocumentationFrozen005', file);
    const previousMember = file => Object.hasOwn(successor.generatedHashes, file)
        ? successorMember(file) : path.join(archived, file);
    const member = (section, family) => Object.keys(section.generatedHashes)
        .find(file => file.includes('/records/') && file.endsWith(family + 'Data.js'));
    const rows = (section, family) => {
        const file = member(section, family);
        return Object.values(require(section === predecessor ? previousMember(file) : successorMember(file)));
    };
    assert.equal(predecessor.version, '0.0.4');
    assert.equal(predecessor.releaseChecksum, '85eadec7f1ba52d3b580f95c6661976ac719e43ac4f0d58e3b56935dfb936cea');
    assert.equal(successor.version, '0.0.5');
    assert.deepEqual(successor.includes, []);
    contract.validateGeneration(predecessor, successor);
    assert.throws(() => contract.validateGeneration(predecessor, { ...successor, version: predecessor.version }),
        { code: 'ERR_TOOL_DOC_00006' });
    for (const [file, digest] of Object.entries(predecessor.generatedHashes))
        assert.equal(contract.sha256(exactMember(previousMember(file), digest)), digest, file);
    for (const [file, digest] of Object.entries(successor.generatedHashes))
        assert.equal(contract.sha256(exactMember(successorMember(file), digest)), digest, file);

    const articleId = 'reference.internal-source-boundary-register';
    const oldArticles = rows(predecessor, 'Component').filter(record => record.properties?.blocks);
    const currentArticles = rows(successor, 'Component').filter(record => record.properties?.blocks);
    assert.deepEqual(oldArticles.map(record => record.code), currentArticles.map(record => record.code));
    for (const previous of oldArticles) {
        const article = currentArticles.find(record => record.code === previous.code).properties;
        if (article.code !== articleId) {
            assert.deepEqual(article.blocks, previous.properties.blocks, article.code);
            continue;
        }
        const oldRow = previous.properties.blocks.flatMap(block => block.rows || []).find(row => row[0].includes('engagementComms'));
        const row = article.blocks.flatMap(block => block.rows || []).find(row => row[0].includes('engagementComms'));
        assert.match(oldRow.at(-1), /AGENTS still describes a scaffold/);
        assert.deepEqual(row.slice(0, -1), oldRow.slice(0, -1));
        assert.match(row.at(-1), /Communication owns template rendering and delivery/);
        assert.match(row.at(-1), /deferred handoff leaves the Engagement record unchanged/);
        assert.match(row.at(-1), /separate operational evidence/);
        const text = '# ' + article.title + '\n\n' + contract.documentationText(article.blocks);
        assert.equal(article.searchText, text);
        assert.equal(article.source.checksum, contract.sha256(text));
        assert.equal(article.source.wordCount, contract.countWords(text));
        assert.ok(Object.hasOwn(successor.generatedHashes, article.source.path.replace(/^data\//, '')));
        const page = rows(successor, 'PageMetadata').find(metadata => metadata.documentId === articleId);
        assert.equal(page.sourcePath, article.source.path);
        assert.equal(page.sourceChecksum, article.source.checksum);
        assert.equal(page.wordCount, article.source.wordCount);
        assert.equal(page.sourceWordCount, article.source.wordCount);
        const found = rows(successor, 'SearchMetadata').filter(entry => entry.searchText.includes(row.at(-1)));
        assert.deepEqual(found.map(entry => entry.targetType).sort(), ['NODE', 'PAGE']);
        assert.equal(rows(successor, 'Component').find(component => component.properties?.items)
            .properties.items.find(item => item.code === articleId).searchText.includes(row.at(-1)), true);
    }

    const targetFamilies = { PRODUCT: 'Product', NAVIGATION: 'Navigation', NODE: 'Node', PAGE: 'PageMetadata',
        DASHBOARD: 'Dashboard', ACCESS_POLICY: 'AccessPolicy', SEARCH_METADATA: 'SearchMetadata' };
    const targets = new Map(Object.entries(targetFamilies).map(([type, family]) =>
        [type, new Map(rows(successor, family).map(record => [record.code, record]))]));
    for (const state of rows(successor, 'PublicationState')) {
        const target = targets.get(state.targetType).get(state.targetCode);
        assert.equal(state.checksum, contract.sha256(JSON.stringify(target)), state.targetCode);
        assert.equal(state.lifecycleState, 'STAGED');
        assert.deepEqual(state.auditTrail, []);
    }
    const selected = contract.readDocumentationRelease(pastRoot, 'foundationCurrent');
    contract.validateGeneration(successor, selected.manifest);
    const defaults = require('../config/properties').cms.publication.baselines;
    assert.equal(defaults['docs-foundation'].releaseVersion, active.foundation.version);
    const aggregateRegister = contract.readDataCatalogue(root).documents.find(doc => doc.id === articleId);
    assert.doesNotMatch(JSON.stringify(aggregateRegister.blocks), /AGENTS still describes a scaffold/);
    assert.match(JSON.stringify(aggregateRegister.blocks), /Communication owns template rendering and delivery/);
});

test('Native quick start sources preserve the original release and match the staged navigation and search', () => {
    const directory = path.join(root, '../nodics.foundation/modules/nTooling');
    const historicOwner = path.join(workspace, path.relative(path.dirname(root), directory));
    const original = contract.readDocumentationRelease(historicOwner);
    const current = contract.readDocumentationRelease(historicOwner, 'documentationCurrent');
    const shipping = contract.readDocumentationRelease(directory);
    assert.equal(shipping.version, '0.0.0');
    assertReleaseMembers(shipping.fileRoot, shipping.manifest, current.manifest);
    assert.equal(original.checksum, '07b5fb98fdc5e6ce0fc07a92c9db078f2a8384dd1f393a7a8fc0e9681911fd3a');
    contract.validateGeneration(original.manifest, current.manifest);
    assert.equal(current.version, '0.0.5');
    const shared = contract.readDocumentationRelease(pastRoot, 'foundationCurrent');
    assert.deepEqual(current.children.map(child => child.checksum), [shared.checksum]);
    const historicalLibrary = contract.readDocumentationRelease(pastRoot);
    assert.equal(historicalLibrary.children.find(child => child.manifest.pack === 'nTooling').checksum, original.checksum);
    const code = 'framework.local-quick-start';
    const components = contract.readReleaseRecords(current, 'Component').records;
    const article = components.find(component => component.properties?.code === code).properties;
    const body = '# ' + article.title + '\n\n' + contract.documentationText(article.blocks);
    assert.equal(article.searchText, body);
    for (const fact of ['envs/kickoffLocal', 'npm run topology:preflight', 'npm run topology:start',
        'npm run topology:status', 'npm run dev', 'https://localhost:3100', 'employee credentials issued by Profile'])
        assert.ok(body.includes(fact), fact);
    assert.doesNotMatch(body, /http:\/\/localhost:3100|Review the Kickoff `\.env`|Backend services and frontend apps start/);
    const item = components.find(component => component.code === 'nodicsDocumentationNavigation').properties.items
        .find(item => item.code === code);
    assert.equal(item.searchText, body);
    const page = contract.readReleaseRecords(current, 'PageMetadata').records.find(record => record.documentId === code);
    assert.equal(page.sourceChecksum, contract.sha256(body));
    assert.equal(page.wordCount, contract.countWords(body));
    const search = contract.readReleaseRecords(current, 'SearchMetadata').records.filter(record => record.searchText === body);
    assert.deepEqual(search.map(row => row.targetType).sort(), ['NODE', 'PAGE']);
});
