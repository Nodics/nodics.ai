/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
/**
 * @module axis/test/axisReleaseContributionContract
 * @description Verifies ordinary Axis discovery and preserved Init publication semantics.
 * @layer test
 * @owner axis
 * @override Extend the axis test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const recoverSource = require('../../../../nodics.foundation/modules/nTooling/test/helpers/readFrozenFixtureSource');
const originalMemberReceipts = require('./evidence/axis-assistant-pre-release-zero/source-replay.json');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync, writeFileSync, existsSync, copyFileSync, mkdirSync, mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const binding = require('../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService');
const source = require('../config/properties');
const manifest = require('../data/manifest.json');

test('Axis keeps source admission in configuration and the guided Staged recipe in the manifest', () => {
    const policy = binding.merge({}, binding.resolve(source)).data.dataReleases;
    assert.equal(policy.runtimeRoleProfiles, undefined);
    assert.deepEqual(policy.contributions, [{ moduleName: 'axis', sections: ['axisBaseline'] }]);
    assert.equal(policy.initializationProfiles, undefined);
    assert.equal(policy.types, undefined);
    assert.equal(policy.initializationProfileDefaults, undefined);
    assert.deepEqual(manifest.initializationProfiles.documentationFoundation, {
        template: 'axisDocumentationFoundation',
        receiver: { moduleName: 'cms', publication: 'STAGED' },
    });
    assert.deepEqual(manifest.initializationProfileTemplates.axisDocumentationFoundation.steps,
        [{ dataType: 'init', releaseCodes: ['axis:axisBaseline', 'cms:init-v001'] }]);
    const release = manifest.sections.axisBaseline;
    assert.equal(release.dataType, 'init');
    assert.equal(release.version, '0.0.0');
    assert.equal(source.cms.publication.baselines.axis.releaseVersion, release.version);
    assert.equal(source.cms.publication.baselines.axisassistant, undefined);
    assert.equal(manifest.sections['core-v001'], undefined);
    assert.equal(release.selectionPolicy, 'EXPLICIT');
    assert.equal(release.lifecycle, 'PUBLISHABLE');
    assert.equal(release.publicationPolicy, 'REQUIRED');
    assert.equal(release.initialPublicationPolicy, 'ADMIN_INITIATED');
});

test('Axis Init contains the latest Assistant records with their original authoring scope', () => {
    const prior = path.join(__dirname, 'evidence/axis-assistant-pre-release-zero/data');
    const archive = require(path.join(prior, 'manifest.json'));
    const families = [
        ['Component', 'axisAssistantWorkspaceComponent', 'properties'],
        ['TypeCode', 'axisAssistantWorkspaceComponentType', 'propertySchema']
    ];
    assert.equal(archive.sections.axisBaseline.version, '0.0.3');
    assert.equal(archive.sections['core-v001'].version, '0.0.1');
    for (const [file, digest] of Object.entries(archive.sections['core-v001'].files)) {
        assert.equal(createHash('sha256').update(readFileSync(path.join(prior, file))).digest('hex'), digest);
    }
    const rendererPath = 'init-v001/records/axis/axisCmsRendererData.js';
    const oldRenderers = require(path.join(prior, rendererPath));
    const currentRenderers = require(path.join(__dirname, '../data', rendererPath));
    assert.equal(createHash('sha256').update(recoverSource(readFileSync(path.join(prior, rendererPath)),
        archive.sections.axisBaseline.files[rendererPath], originalMemberReceipts[rendererPath])).digest('hex'),
        archive.sections.axisBaseline.files[rendererPath]);
    const assistantType = require(path.join(prior, 'core-v001/records/axis/axisAssistantKnowledgeTypeCodeData')).record0;
    for (const [key, original] of Object.entries(oldRenderers)) {
        const expected = original.code === assistantType.code ? { ...original, contractVersion: assistantType.contractVersion } : original;
        assert.deepEqual(currentRenderers[key], expected);
    }
    for (const [family, code, properties] of families) {
        const init = 'init-v001/records/axis/axisCms' + family + 'Data.js';
        const core = 'core-v001/records/axis/axisAssistantKnowledge' + family + 'Data.js';
        const priorBytes = recoverSource(readFileSync(path.join(prior, init)),
            archive.sections.axisBaseline.files[init], originalMemberReceipts[init]);
        assert.equal(createHash('sha256').update(priorBytes).digest('hex'), archive.sections.axisBaseline.files[init]);
        const before = Object.values(require(path.join(prior, init))).find(record => record.code === code);
        const delta = require(path.join(prior, core)).record0;
        const current = Object.values(require(path.join(__dirname, '../data', init))).filter(record => record.code === code);
        assert.equal(current.length, 1);
        assert.deepEqual(current[0], { ...before, ...delta,
            [properties]: { ...before[properties], ...delta[properties] }, authoringScope: before.authoringScope });
    }
});

test('both archived releases reconstruct exactly and release zero respects the existing receipt version', t => {
    const service = Object.create(require('../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService'));
    service.configuration = () => require('../../../../nodics.foundation/modules/nData/nImport/import/config/properties').data.dataReleases;
    const current = path.resolve(__dirname, '../data');
    const prior = path.join(__dirname, 'evidence/axis-assistant-pre-release-zero/data');
    const archived = require(path.join(prior, 'manifest.json'));
    const owner = { name: 'axis', path: path.dirname(current), metaData: require('../package.json') };
    const scratch = mkdtempSync(path.join(tmpdir(), 'axis-receipt-'));
    t.after(() => rmSync(scratch, { recursive: true, force: true }));
    const oldData = path.join(scratch, 'data');
    mkdirSync(oldData);
    copyFileSync(path.join(prior, 'manifest.json'), path.join(oldData, 'manifest.json'));
    for (const section of ['axisBaseline', 'core-v001']) {
        for (const [relative, digest] of Object.entries(archived.sections[section].files)) {
            const archivedFile = path.join(prior, relative);
            const sourceFile = existsSync(archivedFile) ? archivedFile : path.join(current, relative);
            const bytes = recoverSource(readFileSync(sourceFile), digest, originalMemberReceipts[relative]);
            assert.ok(bytes, relative);
            assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, relative);
            const destination = path.join(oldData, relative);
            mkdirSync(path.dirname(destination), { recursive: true });
            writeFileSync(destination, bytes);
        }
    }
    const inspect = (root, data, section) => service.inspectSourceManifest({ ...owner, path: root },
        path.join(root, 'data/manifest.json'), data.sections[section], section);
    const oldInit = inspect(scratch, archived, 'axisBaseline');
    assert.equal(inspect(scratch, archived, 'core-v001').version, '0.0.1');
    const release = inspect(owner.path, manifest, 'axisBaseline');
    assert.equal(oldInit.version, '0.0.3');
    assert.notEqual(oldInit.checksum, release.checksum);
    const historicalReceipt = { version: oldInit.version, checksum: oldInit.checksum };
    assert.equal(service.toCatalogueItem(release, historicalReceipt).status, 'DOWNGRADE_AVAILABLE');
    assert.throws(() => service.validateUpgradePolicy(release, historicalReceipt), {
        code: 'ERR_IMP_00003', message: 'Data release downgrade is not allowed'
    });
    assert.deepEqual(historicalReceipt, { version: oldInit.version, checksum: oldInit.checksum });

    assert.equal(service.toCatalogueItem(release, undefined).status, 'NOT_INSTALLED');
    assert.equal(service.validateUpgradePolicy(release, undefined), true);
    const previousDevelopmentReceipt = {
        version: '0.0.0',
        checksum: createHash('sha256').update('earlier development fixture').digest('hex')
    };
    assert.equal(service.toCatalogueItem(release, previousDevelopmentReceipt).status, 'INVALID_RELEASE');
    assert.throws(() => service.validateUpgradePolicy(release, previousDevelopmentReceipt), {
        code: 'ERR_IMP_00003', message: 'Data release content changed without a version change'
    });
    assert.equal(service.toCatalogueItem(release, release).status, 'CURRENT');
});

test('release selector composition leaves parent-owned CMS baseline and other namespaces unchanged', () => {
    const before = structuredClone(source);
    const effective = binding.merge({}, binding.resolve(source));
    assert.deepEqual(effective.cms, before.cms);
    assert.deepEqual(effective.backoffice, before.backoffice);
    for (const key of Object.keys(source).filter(key => key !== 'data')) assert.deepEqual(effective[key], before[key]);
    assert.deepEqual(source, before);
    const narrowed = binding.merge(effective, binding.resolve({ data: { dataReleases: { contributions: {
        $config: 'keyed', key: 'moduleName', entries: [{ moduleName: 'axis',
            sections: { $config: 'replace', value: [] } }], remove: []
    } } } }, effective));
    assert.deepEqual(narrowed.data.dataReleases.contributions[0].sections, []);
    assert.deepEqual(effective.data.dataReleases.contributions[0].sections, ['axisBaseline']);
    assert.deepEqual(narrowed.cms, before.cms);
});
