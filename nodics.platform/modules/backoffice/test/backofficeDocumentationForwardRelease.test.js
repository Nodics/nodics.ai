/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module backoffice/test/backofficeDocumentationForwardRelease
 * @description Guards forward metadata correction, frozen releases and source-only publication handoff.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
const assertReleaseMembers = require('../../../../nodics.docs/test/fixtures/releaseZeroLibraryReview/assertReleaseMembers.cjs');
const exactMember = require("../../../../nodics.docs/test/fixtures/releaseZeroLibraryReview/exactMember.cjs");
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const root = path.resolve(__dirname, '..');
const framework = path.resolve(root, '../../..');
const contract = require(path.join(framework, 'nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService'));
const previous = require('./fixtures/documentationFrozen001.json').sections.documentation;
const frozen002 = require('./fixtures/documentationFrozen002.json').sections.documentation;
const active = contract.readDocumentationRelease(root, 'documentation');
const next = require('./fixtures/documentationFrozen003.json').sections.documentation;
const frozen004 = require('./fixtures/documentationReviewPredecessor.json').sections.documentation;
const frozen005Root = path.join(root, 'test/fixtures/backofficeDocumentationFrozen005');
const frozen005 = require(path.join(frozen005Root, 'manifest.json')).sections.documentation;
const selected = { ...active, manifest: next, fileRoot: path.join(root, 'test/fixtures/documentationReviewPredecessor') };
const local = { ...selected, children: [] };
const historicalFile = file => {
    const fixture = path.join(root, 'test/fixtures/unreleasedPredecessor', file);
    return fs.existsSync(fixture) ? fixture : path.join(frozen005Root, file);
};
const family = (release, suffix) => contract.readReleaseRecords(release, suffix).records;
const components = family(local, 'Component');
const original = suffix => Object.keys(previous.generatedHashes).filter(file => file.endsWith(suffix + 'Data.js'))
    .flatMap(file => Object.values(require(historicalFile(file))));
const axis = components.find(record => record.properties.code === 'applications.axis-setup-error-contracts').properties;
const file002 = file => {
    const fixture = path.join(root, 'test/fixtures/release002', file);
    return fs.existsSync(fixture) ? fixture : path.join(selected.fileRoot, file);
};

test('all eight frozen 0.0.2 payloads retain exact bytes and superseded files leave shipping data', () => {
    assert.equal(frozen002.version, '0.0.2');
    assert.equal(contract.releaseChecksum(frozen002.generatedHashes), '711722bc5cb4ef7000f9f4dd7be5327ac8c3790f7d4345c07892003d4cdfd455');
    assert.equal(Object.keys(frozen002.generatedHashes).length, 8);
    for (const [file, hash] of Object.entries(frozen002.generatedHashes)) {
        assert.equal(contract.sha256(exactMember(file002(file), hash)), hash, file);
        if (!next.generatedHashes[file]) assert.equal(fs.existsSync(path.join(root, 'data', file)), false, file);
    }
});

test('current module registry metadata and Staged review match the selected article', () => {
    const source = { ...active, children: [] };
    const [page] = family(source, 'PageMetadata').filter(row => row.documentId === 'platform.module-registry');
    const article = family(source, 'Component').find(row => row.code === page.articleComponent).properties;
    const body = contract.documentationText(article.blocks);
    assert.equal(page.wordCount, contract.countWords(body));
    assert.equal(page.sourceWordCount, page.wordCount);
    assert.equal(page.sourceChecksum, contract.sha256(body));
    const states = family(source, 'PublicationState').filter(row => row.targetCode === page.code);
    assert.equal(states.length, 1);
    assert.equal(states[0].lifecycleState, 'STAGED');
    assert.equal(states[0].checksum, contract.sha256(JSON.stringify(page)));
    assert.equal(states[0].approver, undefined);
});

test('reviewed releases reject version reuse and inconsistent checksums', () => {
    const sameVersion = { ...next, version: '0.0.2' };
    assert.throws(() => contract.validateGeneration(frozen002, sameVersion), /Immutable documentation release changed/);
    const staleSeal = { ...next, releaseChecksum: frozen002.releaseChecksum };
    assert.throws(() => contract.validateGeneration(frozen002, staleSeal), /checksum is inconsistent/);
});

test('all eight released 0.0.1 payloads retain their exact bytes', () => {
    assert.equal(previous.version, '0.0.1');
    assert.equal(contract.releaseChecksum(previous.generatedHashes), 'fca75462cfb14798e573c502a9f8646bbf8f6c35aa86fa7cc5735f3a868c666b');
    assert.equal(Object.keys(previous.generatedHashes).length, 8);
    for (const [file, hash] of Object.entries(previous.generatedHashes)) {
        assert.equal(contract.sha256(exactMember(historicalFile(file), hash)), hash, file);
    }
});

test('0.0.3 selects forward metadata paths in docs-v001 without replacing released paths or shared composition', () => {
    assert.equal(next.version, '0.0.3');
    assert.equal(next.contentPath, 'docs-v001');
    assert.equal(next.sourceAuthority, previous.sourceAuthority);
    assert.deepEqual(next.includes, previous.includes);
    for (const field of ['pack', 'pages', 'components', 'routes', 'destinationRole', 'publicationPolicy']) {
        assert.deepEqual(next[field], previous[field], field);
    }
    contract.validateGeneration(previous, next);
    contract.validateGeneration(frozen002, next);
    const oldComponent = Object.keys(previous.generatedHashes).find(file => file.endsWith('ComponentData.js'));
    assert.equal(next.generatedHashes[oldComponent], undefined);
    const overwritten = structuredClone(next);
    overwritten.generatedHashes[oldComponent] = 'a'.repeat(64);
    overwritten.releaseChecksum = contract.releaseChecksum(overwritten.generatedHashes);
    assert.throws(() => contract.validateGeneration(previous, overwritten), /Immutable documentation path would be overwritten/);
    for (const suffix of ['Page', 'Route']) {
        const file = Object.keys(previous.generatedHashes).find(name => name.endsWith(suffix + 'Data.js'));
        assert.equal(next.generatedHashes[file], previous.generatedHashes[file]);
    }
    assert.equal(fs.existsSync(path.join(root, 'data/docs-v002')), false);
});

test('one successor header preserves dispatch, query, ordering and all canonical identities', () => {
    const files = Object.keys(next.generatedHashes);
    const headers = files.filter(file => file.includes('/headers/'));
    assert.equal(headers.length, 1);
    assert.ok(headers[0].includes('Release003'));
    const before = require(historicalFile(Object.keys(previous.generatedHashes).find(file => file.includes('/headers/'))));
    const after = require(path.join(selected.fileRoot, headers[0]));
    const dispatch = header => Object.entries(header).flatMap(([module, entries]) => Object.values(entries).map(entry => ({
        module, schemaName: entry.options.schemaName, operation: entry.options.operation,
        prefix: entry.options.dataFilePrefix.replace(/Release00[23]/, ''), query: entry.query
    })));
    assert.deepEqual(dispatch(after), dispatch(before));
    for (const entries of Object.values(after)) for (const entry of Object.values(entries)) {
        assert.equal(files.filter(file => path.basename(file) === entry.options.dataFilePrefix + '.js').length, 1);
    }
    for (const suffix of ['Component', 'PageMetadata', 'Node', 'PublicationState', 'SearchMetadata', 'Page', 'Route']) {
        assert.deepEqual(family(local, suffix).map(record => record.code).sort(), original(suffix).map(record => record.code).sort());
    }
    const all = family(selected, 'Component');
    assert.equal(new Set(all.map(record => record.code)).size, all.length);
});

test('Axis setup changes and the bounded registry appendix preserve original anchors and other bodies', () => {
    const before = original('Component');
    assert.equal(components.length, 4);
    for (const record of before) {
        const current = components.find(item => item.code === record.code);
        if (record.properties.code === 'platform.module-registry') {
            assert.deepEqual(current.properties.blocks.slice(0, record.properties.blocks.length), record.properties.blocks);
            const appendix = current.properties.blocks.slice(record.properties.blocks.length);
            assert.equal(appendix.length, 4);
            assert.ok(appendix.every(block => block.kind === 'paragraph'));
            for (const [index, phrase] of ['Active', 'Module Health Check', 'minimumLength', 'administrator decision'].entries()) {
                assert.ok(appendix[index].text.includes(phrase), phrase);
            }
        } else if (record.properties.code !== axis.code) assert.deepEqual(current.properties.blocks, record.properties.blocks);
        else for (const heading of record.properties.blocks.filter(block => block.kind === 'heading')) {
            assert.ok(axis.blocks.some(block => block.kind === 'heading' && block.anchor === heading.anchor), heading.anchor);
        }
    }
    assert.notDeepEqual(axis.blocks, before.find(record => record.properties.code === axis.code).properties.blocks);
    const setup = axis.blocks.find(block => block.kind === 'code' && block.text.startsWith('1. Read'));
    assert.match(setup.text, /unscoped profile.*every required publication CURRENT/);
    assert.match(setup.text, /scoped profile.*all publications for that signed operator.*foreign stages.*BLOCKED/);
});

test('operator-stage screen flow distinguishes selected writes from incomplete aggregate readiness', () => {
    const body = contract.documentationText(axis.blocks);
    for (const phrase of ['afterPublicationStepCode', 'operatorEnterpriseCode', 'selectionRequired:false',
        'selectableStepCodes:[]', 'selectionRequired:true', 'AUTHORITY_PENDING', 'singleton',
        'original bounded Bearer', 'commerceSetupPublisherUserGroup', 'commerceCouponIssuerUserGroup',
        'ignores forceRefresh for CMS', 'Foreign pending stages do not deny this local admission',
        'SOURCE_READY', 'without automatic write retry']) {
        assert.ok(body.toLowerCase().includes(phrase.toLowerCase()), phrase);
    }
    const diagram = axis.blocks.find(block => block.kind === 'diagram' && block.text.includes('Scoped operator stages?'));
    assert.ok(diagram);
    for (const edge of ['Mode -->|no| Global', 'Mode -->|yes| Select', 'Own -->|yes| Install',
        'Own -->|no| Wait', 'Complete -->|no| Block']) assert.ok(diagram.text.includes(edge), edge);
    const example = JSON.parse(axis.blocks.find(block => block.kind === 'code' && block.language === 'json').text);
    assert.deepEqual(Object.keys(example).sort(), ['afterPublicationStepCode', 'correlationId', 'reason']);
    assert.equal(example.afterPublicationStepCode, 'partner:issuerBudget');
});

test('aggregate observation and recovery retain read-only, fresh-evidence and financial boundaries', () => {
    const body = contract.documentationText(axis.blocks);
    for (const phrase of ['disabled by default', '/publications/setup/observe', 'before and after dispatch',
        'source/target/source', 'ERR_BOF_00083', 'cross-request CURRENT cache', 'not a global transaction',
        'preserve original receipts and correlation', 'Do not blindly retry', 'not current financial/business qualification',
        'provider acceptance', 'reconcile, rollback and retire reject selection']) assert.ok(body.includes(phrase), phrase);
    assert.ok(body.includes('BEFORE MEDIA_ASSET_MANIFEST can return owner-admitted SOURCE_READY'));
    assert.ok(body.includes('storedBytesVerified:false'));
    assert.ok(body.includes('mediaDependencies.qualified=true'));
    assert.ok(body.includes('AFTER SOURCE_READY never proves installed CURRENT'));
    for (const anchor of ['axis-signed-operator-selection', 'axis-selection-and-authority-pending',
        'axis-aggregate-read-observation', 'axis-selected-stage-verification']) assert.ok(axis.headings.some(h => h.anchor === anchor));
});

test('active article provenance, derived metadata and both Axis search targets match the successor', () => {
    for (const page of family(local, 'PageMetadata')) {
        const article = components.find(record => record.code === page.articleComponent).properties;
        const body = '# ' + page.title + '\n\n' + contract.documentationText(article.blocks);
        assert.equal(article.source.checksum, contract.sha256(body));
        assert.equal(article.source.wordCount, contract.countWords(body));
        assert.equal(page.sourceChecksum, article.source.checksum);
        assert.equal(page.sourceWordCount, contract.countWords(body));
        assert.equal(page.wordCount, page.sourceWordCount);
        assert.equal(page.sourcePath, article.source.sourcePath);
        assert.ok(page.sourcePath.includes('Release002ComponentData.js'));
        assert.deepEqual(page.sourceEvidence, article.sourceEvidence);
        assert.deepEqual(page.headings, article.headings);
    }
    const page = family(local, 'PageMetadata').find(record => record.documentId === axis.code);
    const node = family(local, 'Node').find(record => record.targetDocumentationPage === page.code);
    const searches = family(local, 'SearchMetadata').filter(record => [node.code, page.code].includes(record.targetCode));
    assert.equal(searches.length, 2);
    for (const search of searches) {
        assert.equal(search.searchText, axis.searchText);
        assert.deepEqual(search.keywords, axis.searchKeywords);
    }
});

test('changed source and provenance records are Staged without newly fabricated approval actors', () => {
    assert.equal(axis.lifecycleState, 'STAGED');
    const records = [...family(local, 'PageMetadata'), ...family(local, 'Node'), ...family(local, 'SearchMetadata')]
        .filter(record => record.lifecycleState === 'STAGED');
    assert.equal(records.length, 10, 'Four metadata and matching page-search provenance changes plus Axis node and node-search');
    const states = family(local, 'PublicationState').filter(state => records.some(record => record.code === state.targetCode));
    assert.equal(states.length, 10);
    for (const record of records) {
        const state = states.find(state => state.targetCode === record.code);
        assert.equal(state.lifecycleState, 'STAGED');
        assert.equal(state.stagedVersion, record.documentId === 'platform.module-registry' ? '0.0.3' : '0.0.2');
        assert.equal(state.checksum, contract.sha256(JSON.stringify(record)));
        assert.equal(state.author, 'codex.source-editorial-review');
        for (const field of ['onlineVersion', 'actor', 'reviewer', 'approver', 'publisher']) assert.equal(state[field], undefined);
        assert.deepEqual(state.auditTrail, []);
        assert.equal(state.workflowRequired, true);
    }
});

test('existing pack/profile/exact baseline selects the active successor and validates through the unchanged contract', () => {
    const config = require(path.join(framework, 'nodics.docs/config/properties'));
    const baseline = config.cms.publication.baselines['docs-backoffice'];
    const profile = config.backofficeApplicationInitialization.profiles['docs-backoffice'];
    assert.equal(baseline.releaseVersion, undefined);
    assert.equal(require('../data/manifest.json').sections.documentation.version, active.manifest.version);
    assert.equal(baseline.sourceVersion, undefined);
    assert.equal(profile.contentPackCode, undefined);
    assert.equal(baseline.contentPackCode, 'backofficeDocumentation');
    const pack = config.data.contentPacks.packs[baseline.contentPackCode];
    assert.equal(contract.documentationSourceService(root).resolveManifestChildSource(
        { allowedContractVersions: [0, 1, 2] }, pack.manifestPack, pack.sourceFromManifest,
    ).manifestSection, 'documentation');
    const catalogue = contract.validateDataRelease(root);
    assert.equal(catalogue.documents.filter(document => document.ownerRoot === root).length, 4);
});

test('0.0.4 preserves the sealed predecessor and adds only the shared observation guidance', () => {
    const release004 = { ...selected, manifest: frozen004 };
    assert.equal(frozen004.version, '0.0.4');
    contract.validateGeneration(next, frozen004);
    for (const [file, hash] of Object.entries(next.generatedHashes)) assert.equal(contract.sha256(exactMember(path.join(selected.fileRoot, file), hash)), hash);
    const current = family({ ...release004, children: [] }, 'Component');
    assert.deepEqual(current.map(r => r.code), components.map(r => r.code));
    for (const old of components) {
        const now = current.find(r => r.code === old.code);
        if (old.properties.code !== 'platform.module-registry') assert.deepEqual(now.properties.blocks, old.properties.blocks);
        else {
            assert.deepEqual(now.properties.blocks.slice(0, old.properties.blocks.length), old.properties.blocks);
            const body = contract.documentationText(now.properties.blocks.slice(old.properties.blocks.length));
            for (const phrase of ['partial view', 'distributed lease store', 'compare-and-set', 'activation decision']) assert.ok(body.includes(phrase));
        }
    }
    for (const suffix of ['Page', 'Route', 'Node']) assert.deepEqual(family({ ...release004, children: [] }, suffix), family(local, suffix));
    const pages = family({ ...release004, children: [] }, 'PageMetadata');
    for (const record of current) {
        const article = record.properties, page = pages.find(p => p.articleComponent === record.code);
        const body = '# ' + article.title + '\n\n' + contract.documentationText(article.blocks);
        assert.equal(article.source.checksum, contract.sha256(body));
        assert.equal(article.source.wordCount, contract.countWords(body));
        assert.equal(page.sourceChecksum, article.source.checksum);
        assert.equal(page.sourceWordCount, article.source.wordCount);
        assert.equal(page.wordCount, article.source.wordCount);
        assert.equal(page.sourcePath, article.source.path);
    }
});

test('frozen 0.0.5 preserves 0.0.4 and adds only current operator and frozen reviewer guidance', () => {
    assert.equal(frozen005.version, '0.0.5');
    contract.validateGeneration(frozen004, frozen005);
    const retained = require('./fixtures/preproductionDocumentationReview/manifest.json').sections.documentation;
    contract.validateGeneration(frozen005, retained);
    assert.equal(active.manifest.version, "0.0.0");
    assertReleaseMembers(active.fileRoot, active.manifest, retained);
    for (const [file, hash] of Object.entries(frozen004.generatedHashes)) {
        assert.equal(contract.sha256(exactMember(path.join(selected.fileRoot, file), hash)), hash, file);
    }
    const predecessor = { ...selected, manifest: frozen004, children: [] };
    const currentRelease = { ...active, manifest: frozen005, fileRoot: frozen005Root, children: [] };
    const prior = family(predecessor, 'Component');
    const current = family(currentRelease, 'Component');
    assert.deepEqual(current.map(record => record.code), prior.map(record => record.code));
    for (const record of prior) {
        const now = current.find(item => item.code === record.code);
        assert.deepEqual(now.properties.blocks.slice(0, record.properties.blocks.length), record.properties.blocks);
        const added = now.properties.blocks.slice(record.properties.blocks.length);
        if (record.properties.code === 'applications.axis-setup-error-contracts') {
            assert.equal(added.length, 4);
            const text = contract.documentationText(added);
            for (const phrase of ['authenticated human', 'reviewer eligibility', 'revision', 'Framework', 'Kickoff']) assert.ok(text.includes(phrase), phrase);
        } else assert.deepEqual(added, []);
    }
    for (const suffix of ['Page', 'Route', 'Node']) assert.deepEqual(family(currentRelease, suffix), family(predecessor, suffix));
    const pages = family(currentRelease, 'PageMetadata');
    for (const record of current) {
        const article = record.properties;
        const page = pages.find(item => item.articleComponent === record.code);
        // This release records authored CMS block provenance. The page title is
        // separate metadata, not a synthetic Markdown heading in that source.
        const body = contract.documentationText(article.blocks);
        assert.equal(page.title, article.title);
        assert.equal(article.source.checksum, contract.sha256(body));
        assert.equal(page.sourceChecksum, article.source.checksum);
        assert.equal(page.wordCount, contract.countWords(body));
        assert.equal(page.sourceWordCount, contract.countWords(body));
        assert.equal(page.sourcePath, article.source.path);
    }
});

test('selected documentation retains explicit denials and checks aggregate ownership before display', t => {
    const saved = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, CLASSES: global.CLASSES };
    t.after(() => Object.assign(global, saved));
    const setup = require('../src/service/defaultBackofficeApplicationInitializationService');
    let owner = 'agoraCatalog';
    global.CLASSES = { NodicsError: Error };
    global.SERVICE = { DefaultContentPackService: { documentationBaselineOwner: () => owner } };
    const config = { data: { contentPacks: { packs: { pack: { sourceFromManifest: {} } } } },
        cms: { publication: { baselines: { guide: { contentPackCode: 'pack' } } } } };
    global.CONFIG = { get: key => config[key] };
    const resolve = extra => setup.resolveProfileIdentity({ type: 'DOCUMENTATION_BUNDLE', ...extra }, 'guide');
    assert.equal(resolve().owner, 'agoraCatalog');
    assert.equal(resolve().enabled, true);
    assert.equal(resolve({ enabled: null }).enabled, null);
    assert.throws(() => resolve({ owner: 'apparelProduct' }));
    assert.equal(resolve({ enabled: false, owner: 'other' }).enabled, false);
    owner = undefined;
    assert.equal(resolve().enabled, false);
});
