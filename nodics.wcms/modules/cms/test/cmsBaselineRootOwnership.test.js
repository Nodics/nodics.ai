/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module cms/test/cmsBaselineRootOwnership
 * @description Exercises exact content-pack root derivation and refusal without imports, approvals or
 *   publication writes.
 * @layer test
 * @owner cms
 * @override Extend the cms test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/service/publication/defaultCmsPublicationBaselineService');
const { contentPackBaselineSite } = require('../../../../nodics.foundation/modules/nData/nImport/import/src/service/contentPack/defaultContentPackService');
const releaseService = require('../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService');
test('only one qualified site from the exact selected immutable pack may supply an omitted root', async (t) => {
    const previous = {
        CONFIG: global.CONFIG,
        SERVICE: global.SERVICE,
        CLASSES: global.CLASSES,
    };
    t.after(() => Object.assign(global, previous));
    global.CLASSES = {
        NodicsError: class extends Error {
            constructor(code, message) {
                super(message);
                this.code = code;
            }
        },
    };
    const selected = {
        contentPackCode: 'exampleDocs',
        releaseVersion: '1.2.3',
        sourceVersion: '0',
    };
    const publication = {
        runtimeRole: 'STAGED',
        baselines: { docs: selected },
    };
    const release = {
        available: true,
        version: '1.2.3',
        manifest: {
            destinationRole: 'WCMS_STAGED',
            lifecycle: 'PUBLISHABLE',
            initialPublicationPolicy: 'ADMIN_INITIATED',
            sites: ['exampleSite'],
        },
    };
    global.CONFIG = { get: () => ({ publication }) };
    global.SERVICE = {
        DefaultContentPackService: {
            contentPackBaselineSite,
            resolvePackContext: (code) => {
                assert.equal(code, 'exampleDocs');
                return { code };
            },
            inspectRelease: () => structuredClone(release),
        },
    };
    const resolved = service.descriptor('docs');
    assert.equal(resolved.rootType, 'site');
    assert.equal(resolved.rootCode, 'exampleSite');
    assert.equal(resolved.releaseVersion, '1.2.3');
    assert.equal(selected.rootCode, undefined);
    release.manifest.sites.push('secondSite');
    assert.throws(
        () => service.descriptor('docs'),
        (error) => error.code === 'CMS_BASELINE_RELEASE_INVALID',
    );
    release.manifest.sites = ['exampleSite'];
    release.version = '1.2.4';
    assert.throws(
        () => service.descriptor('docs'),
        (error) => error.code === 'CMS_BASELINE_RELEASE_INVALID',
    );
    const status = await service.status('docs', { tenant: 'example' });
    assert.equal(status.releaseStatus, 'INVALID_RELEASE');
    assert.equal(status.readiness, 'BLOCKED');
    delete selected.releaseVersion;
    assert.throws(
        () => service.descriptor('docs'),
        (error) => error.code === 'CMS_BASELINE_RELEASE_INVALID',
    );
    release.manifest.versioningPolicy = 'IMMUTABLE';
    assert.deepEqual(service.descriptor('docs'), {
        ...selected, code: 'docs', releaseVersion: '1.2.4', rootCode: 'exampleSite', rootType: 'site'
    });
    assert.equal(selected.releaseVersion, undefined);
});

test('a Sample baseline derives only a single sealed Site from its selected release dataset', (t) => {
    const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, CLASSES: global.CLASSES };
    t.after(() => Object.assign(global, previous));
    global.CLASSES = { NodicsError: class extends Error {
        constructor(code, message) { super(message); this.code = code; }
    } };
    const sample = { releaseCode: 'partner.catalogue:site', releaseVersion: '1.2.3', dataType: 'sample', sourceVersion: '0' };
    const release = { releaseCode: sample.releaseCode, version: sample.releaseVersion,
        destinationRole: 'WCMS_STAGED', lifecycle: 'PUBLISHABLE', versioningPolicy: 'IMMUTABLE',
        environmentScope: ['LOCAL'], initialPublicationPolicy: 'ADMIN_INITIATED' };
    global.CONFIG = { get: key => ({
        cms: { publication: { runtimeRole: 'STAGED', baselines: { sample } } },
        environment: { class: 'LOCAL' },
    })[key] };
    let reads = 0;
    let records = { single: { code: 'partnerSite' } };
    let validSeal = true;
    global.SERVICE = {
        DefaultDataReleaseService: {
            ...releaseService,
            discoverManifestRelease: (source, type) => {
                assert.deepEqual(source, { moduleName: 'partner.catalogue', sectionCode: 'site' });
                assert.equal(type, 'sample');
                return release;
            },
            validateStagedSourceRelease: () => assert.equal(validSeal, true),
            releaseDestinationTargets: () => [{ moduleName: 'cms', schemaName: 'cmsSite',
                enabled: true, dataFilePrefix: 'siteData' }],
            requireReleaseFile: file => {
                assert.equal(file, '/selected/siteData.js');
                reads++;
                return records;
            },
        },
        DefaultImportUtilityService: {
            declaredReleaseFiles: () => ({ siteData_js: ['/selected/siteData.js'] }),
        },
    };
    assert.deepEqual(service.descriptor('sample'), { code: 'sample', ...sample, rootType: 'site', rootCode: 'partnerSite' });
    assert.equal(Object.hasOwn(sample, 'rootCode'), false);
    release.version = '1.2.4';
    assert.throws(() => service.descriptor('sample'), { code: 'CMS_BASELINE_RELEASE_INVALID' });
    release.version = '1.2.3';
    release.environmentScope = ['PRODUCTION'];
    assert.throws(() => service.descriptor('sample'), { code: 'CMS_BASELINE_RELEASE_INVALID' });
    release.environmentScope = ['LOCAL'];
    validSeal = false;
    assert.throws(() => service.descriptor('sample'), { code: 'CMS_BASELINE_RELEASE_INVALID' });
    assert.equal(reads, 1);
    validSeal = true;
    records.second = { code: 'otherSite' };
    assert.throws(() => service.descriptor('sample'), { code: 'CMS_BASELINE_RELEASE_INVALID' });
    sample.rootType = 'site';
    sample.rootCode = 'explicitSite';
    assert.equal(service.descriptor('sample').rootCode, 'explicitSite');
    assert.equal(reads, 2);
});
