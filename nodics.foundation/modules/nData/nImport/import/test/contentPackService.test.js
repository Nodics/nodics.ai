/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/test/contentPackService
 * @description Verifies disabled defaults, manifest and checksum validation,
 * source-safe staging, tenant-scoped import state, update detection, immutable
 * same-version releases, and downgrade rejection.
 * @layer test
 * @owner import
 * @override Add project-specific cases in the contributing module’s test suite.
 */

const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const serviceDefinition = require('../src/service/contentPack/defaultContentPackService');
const frameworkDefaults = require('../config/properties').data.contentPacks.defaults;

function digest(value) {
    return crypto.createHash('sha256').update(value).digest('hex');
}

function createFixture() {
    let workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-content-pack-'));
    let nodicsHome = path.join(workspace, 'nodics');
    let repository = path.join(workspace, 'nodics.docs');
    let serverPath = path.join(nodicsHome, 'server');
    let generatedFile = path.join(repository, 'data/core-v001/headers/contentHeader.js');
    fs.mkdirSync(path.dirname(generatedFile), { recursive: true });
    fs.mkdirSync(path.join(repository, 'data/core-v001/records'), { recursive: true });
    fs.writeFileSync(generatedFile, 'module.exports = {};\n');
    fs.writeFileSync(
        path.join(repository, 'package.json'),
        JSON.stringify({ name: 'nodics.docs', version: '0.0.0' })
    );
    let relativeFile = 'core-v001/headers/contentHeader.js';
    let manifest = {
        kind: 'CONTENT_PACK',
        contentPath: 'core-v001',
        pack: 'nodics.docs',
        version: '1.0.0',
        generatedHashes: {
            [relativeFile]: digest(fs.readFileSync(generatedFile))
        }
    };
    fs.writeFileSync(
        path.join(repository, 'data/manifest.json'),
        JSON.stringify({ contractVersion: 2, module: 'nodics.docs', sections: { documentation: manifest } })
    );
    return {
        workspace,
        nodicsHome,
        repository,
        serverPath,
        generatedFile,
        manifest
    };
}

function createHarness(fixture, enabled) {
    let records = [];
    let config = {
        defaultTenant: 'default',
        data: {
            dataDirName: 'temp',
            contentPacks: {
                enabled: enabled,
                defaults: structuredClone(frameworkDefaults),
                allowedContractVersions: [1, 2],
                cleanupStaging: true,
                stagingDirectory: 'import/content-packs',
                packs: {
                    nodicsDocumentation: {
                        enabled: true,
                        manifestPack: 'nodics.docs',
                        source: {
                            type: 'LOCAL_SIBLING',
                            repositoryName: 'nodics.docs',
                            contentPath: 'data/core-v001',
                            manifestPath: 'data/manifest.json',
                            manifestSection: 'documentation'
                        },
                        updatePolicy: {
                            allowDowngrade: false,
                            sameVersionContentChange: 'REJECT'
                        },
                        presentation: {
                            title: 'Nodics documentation',
                            unavailableMessage: 'Unavailable',
                            disabledMessage: 'Disabled',
                            importAction: 'Import',
                            updateAction: 'Update',
                            retryAction: 'Retry'
                        }
                    },
                    customerProjectDocumentation: {
                        enabled: true,
                        source: {
                            type: 'LOCAL_PROJECT',
                            contentPath: 'data/core-v001',
                            manifestPath: 'data/manifest.json',
                            manifestSection: 'documentation'
                        },
                        updatePolicy: {
                            allowDowngrade: false,
                            sameVersionContentChange: 'REJECT'
                        },
                        presentation: {
                            title: 'Customer project documentation',
                            unavailableMessage: 'Unavailable',
                            disabledMessage: 'Disabled',
                            importAction: 'Import',
                            updateAction: 'Update',
                            retryAction: 'Retry'
                        }
                    }
                }
            }
        }
    };
    global.CONFIG = {
        get: property => property === 'defaultPageSize' ? 1 : config[property]
    };
    global.NODICS = {
        getNodicsHome: () => fixture.nodicsHome,
        getServerPath: () => fixture.serverPath,
        getNodicsEnv: () => fixture.repository
    };
    global.CLASSES = {
        DataImportError: class DataImportError extends Error {
            constructor(code, message) {
                super(message);
                this.code = code;
            }
        }
    };
    global.SERVICE = {
        DefaultImportRunHistoryService: {
            getImportRunService: () => ({
                get: request => {
                    let matches = records.filter(record =>
                        record.tenant === request.tenant &&
                        Object.entries(request.query || {}).every(([key, value]) => record[key] === value)
                    );
                    const { pageNumber, pageSize } = request.searchOptions;
                    const offset = (pageNumber - 1) * pageSize;
                    return Promise.resolve({ code: 'SUC_FIND_00000', count: matches.length, result: matches.slice(offset, offset + pageSize) });
                }
            })
        },
        DefaultImportService: {
            importLocalData: request => {
                assert.notStrictEqual(request.inputPath.rootPath, path.join(fixture.repository, 'data/core-v001'));
                assert(fs.existsSync(path.join(request.inputPath.rootPath, 'headers/contentHeader.js')));
                records.push(Object.assign({ tenant: request.tenant }, request.importRun, {
                    status: 'COMPLETED'
                }));
                request.importRun.status = 'COMPLETED';
                return Promise.resolve({ importRun: request.importRun });
            }
        }
    };
    return {
        service: Object.assign({}, serviceDefinition, {
            activeImports: new Map(),
            recentCompletions: new Map()
        }),
        config,
        records
    };
}

(async () => {
    let fixture = createFixture();
    try {
        let disabled = createHarness(fixture, false);
        let disabledStatus = await disabled.service.getStatus({ packCode: 'nodicsDocumentation', tenant: 'tenant-a' });
        assert.strictEqual(disabledStatus.data.state, 'DISABLED');
        assert.deepStrictEqual(disabledStatus.data.allowedOperations, []);

        let harness = createHarness(fixture, true);
        const controller = require('../src/controller/contentPack/defaultContentPackController');
        global.FACADE = { DefaultContentPackFacade: require('../src/facade/contentPack/defaultContentPackFacade') };
        let tenantReads = 0;
        const guarded = Object.assign({}, harness.service, {
            resolvePackContext() { tenantReads++; throw new Error('Unexpected pack context read'); }
        });
        global.SERVICE.DefaultContentPackService = guarded;
        for (const context of [{}, { tenant: '   ' }, { tenant: ' tenant-a' }, { tenant: 1 },
            { tenant: 'tenant-a', authData: { tenant: 'tenant-b' } },
            { httpRequest: { body: { tenant: 'tenant-a' } } }]) {
            for (const operation of ['getStatus', 'importPack']) {
                const request = { ...context, packCode: 'nodicsDocumentation' };
                await assert.rejects(controller[operation](request), error => error.code === 'ERR_AUTH_00002');
                await new Promise((resolve, reject) => controller[operation](request, (error, value) => {
                    try { assert.equal(error?.code, 'ERR_AUTH_00002'); assert.equal(value, undefined); resolve(); }
                    catch (failure) { reject(failure); }
                }));
            }
        }
        assert.equal(tenantReads, 0);
        global.SERVICE.DefaultContentPackService = harness.service;
        const verified = await controller.getStatus({ packCode: 'nodicsDocumentation', tenant: 'tenant-b',
            authData: { tenant: 'tenant-b' } });
        assert.equal(verified.data.state, 'NOT_INSTALLED');
        await assert.rejects(
            harness.service.getStatus({ packCode: 'unknownPack', tenant: 'tenant-a' }),
            error => error.code === 'ERR_IMP_00004'
        );
        let initial = await harness.service.getStatus({
            packCode: 'nodicsDocumentation',
            tenant: 'tenant-a'
        });
        assert.strictEqual(initial.data.state, 'NOT_INSTALLED');
        assert.deepStrictEqual(initial.data.allowedOperations, ['IMPORT']);
        assert.strictEqual(
            harness.service.resolveRepositoryPath({ type: 'LOCAL_PROJECT' }),
            fixture.repository,
            'project-owned content packs must resolve from the active customer project'
        );
        assert.strictEqual(
            harness.service.resolveExpectedManifestPack(
                harness.service.resolvePackContext('customerProjectDocumentation'),
                fixture.repository
            ),
            'nodics.docs',
            'project-owned content packs must derive manifest identity from package.json'
        );

        let customerProjectStatus = await harness.service.getStatus({
            packCode: 'customerProjectDocumentation',
            tenant: 'tenant-a'
        });
        assert.strictEqual(customerProjectStatus.data.state, 'NOT_INSTALLED');

        const historyOwner = SERVICE.DefaultImportRunHistoryService;
        SERVICE.DefaultImportRunHistoryService = { getImportRunService: () => ({ get: async () =>
            ({ code: 'ERR_IMP_00003', count: 0, result: [] }) }) };
        await assert.rejects(harness.service.importPack({ packCode: 'nodicsDocumentation', tenant: 'tenant-a' }), /confirmed/);
        assert.equal(harness.records.length, 0);
        SERVICE.DefaultImportRunHistoryService = historyOwner;
        const localOwner = SERVICE.DefaultImportService;
        SERVICE.DefaultImportService = { importLocalData: async input => ({ importRun: { ...input.importRun, status: 'PARTIAL' } }) };
        await assert.rejects(harness.service.importPack({ packCode: 'nodicsDocumentation', tenant: 'tenant-a' }), /completed run/);
        assert.equal(harness.service.recentCompletions.size, 0);
        assert.equal(harness.service.activeImports.size, 0);
        SERVICE.DefaultImportService = localOwner;
        let imported = await harness.service.importPack({
            packCode: 'nodicsDocumentation',
            tenant: 'tenant-a'
        });
        assert.strictEqual(imported.data.state, 'CURRENT');
        assert.strictEqual(imported.data.installedVersion, '1.0.0');
        assert.strictEqual(fs.readFileSync(fixture.generatedFile, 'utf8'), 'module.exports = {};\n');

        let current = await harness.service.getStatus({
            packCode: 'nodicsDocumentation',
            tenant: 'tenant-a'
        });
        assert.strictEqual(current.data.state, 'CURRENT');
        assert.deepStrictEqual(current.data.allowedOperations, []);

        const context = harness.service.resolvePackContext('nodicsDocumentation');
        for (const version of ['0.0.0', '1.0.0']) {
            const available = { available: true, version, checksum: 'a'.repeat(64) };
            const completed = { contentPackVersion: version, contentPackChecksum: 'b'.repeat(64) };
            const status = harness.service.buildStatusData(context, available, completed);
            assert.equal(status.state, 'INVALID_RELEASE');
            assert.deepEqual(status.allowedOperations, []);
            assert.throws(() => harness.service.validateUpdatePolicy(context, available, completed),
                /changed without a version change/);
            assert.doesNotThrow(() => harness.service.validateUpdatePolicy(context, available, undefined));
        }

        harness.records.unshift({
            code: 'prior-completed-import', tenant: 'tenant-a',
            contentPackCode: 'nodicsDocumentation',
            contentPackVersion: '0.8.0',
            contentPackChecksum: 'older-release',
            status: 'COMPLETED',
            finishedAt: '2025-01-01T00:00:00.000Z'
        });
        current = await harness.service.getStatus({
            packCode: 'nodicsDocumentation',
            tenant: 'tenant-a'
        });
        assert.strictEqual(current.data.state, 'CURRENT');
        assert.strictEqual(current.data.installedVersion, '1.0.0');

        let selectedByCreated = harness.service.selectLatestInstalledRelease([
            {
                contentPackVersion: '1.0.0',
                finishedAt: '2026-01-01T00:00:00.000Z'
            },
            {
                contentPackVersion: '1.1.0',
                created: '2026-02-01T00:00:00.000Z'
            }
        ]);
        assert.strictEqual(selectedByCreated.contentPackVersion, '1.1.0');

        fs.writeFileSync(fixture.generatedFile, 'module.exports = { changed: true };\n');
        fixture.manifest.generatedHashes['core-v001/headers/contentHeader.js'] =
            digest(fs.readFileSync(fixture.generatedFile));
        fs.writeFileSync(
            path.join(fixture.repository, 'data/manifest.json'),
            JSON.stringify({ contractVersion: 2, module: 'nodics.docs', sections: { documentation: fixture.manifest } })
        );
        await assert.rejects(
            harness.service.importPack({
                packCode: 'nodicsDocumentation',
                tenant: 'tenant-a'
            }),
            error => error.code === 'ERR_IMP_00003' && /without a version change/.test(error.message)
        );
        let invalidSameVersion = await harness.service.getStatus({
            packCode: 'nodicsDocumentation',
            tenant: 'tenant-a'
        });
        assert.strictEqual(invalidSameVersion.data.state, 'INVALID_RELEASE');
        assert.deepStrictEqual(invalidSameVersion.data.allowedOperations, []);

        fixture.manifest.version = '1.1.0';
        fs.writeFileSync(
            path.join(fixture.repository, 'data/manifest.json'),
            JSON.stringify({ contractVersion: 2, module: 'nodics.docs', sections: { documentation: fixture.manifest } })
        );
        let update = await harness.service.getStatus({
            packCode: 'nodicsDocumentation',
            tenant: 'tenant-a'
        });
        assert.strictEqual(update.data.state, 'UPDATE_AVAILABLE');
        assert.deepStrictEqual(update.data.allowedOperations, ['UPDATE']);

        harness.service.activeImports.set('tenant-a:nodicsDocumentation', {
            runId: 'running'
        });
        await assert.rejects(
            harness.service.importPack({
                packCode: 'nodicsDocumentation',
                tenant: 'tenant-a'
            }),
            error => error.code === 'ERR_IMP_00003' && /already running/.test(error.message)
        );
        harness.service.activeImports.delete('tenant-a:nodicsDocumentation');

        fixture.manifest.version = '0.9.0';
        fs.writeFileSync(
            path.join(fixture.repository, 'data/manifest.json'),
            JSON.stringify({ contractVersion: 2, module: 'nodics.docs', sections: { documentation: fixture.manifest } })
        );
        await assert.rejects(
            harness.service.importPack({
                packCode: 'nodicsDocumentation',
                tenant: 'tenant-a'
            }),
            error => error.code === 'ERR_IMP_00003' && /downgrade/.test(error.message)
        );

        let cleanupFixture = createFixture();
        let cleanupFailureHarness = createHarness(cleanupFixture, true);
        let originalRemove = require('fs-extra').remove;
        require('fs-extra').remove = () => Promise.reject(new Error('cleanup failed'));
        cleanupFailureHarness.service.LOG = { error: () => undefined };
        try {
            let cleanupResult = await cleanupFailureHarness.service.importPack({
                packCode: 'nodicsDocumentation',
                tenant: 'tenant-cleanup'
            });
            assert.strictEqual(cleanupResult.data.state, 'CURRENT');
        } finally {
            require('fs-extra').remove = originalRemove;
            fs.rmSync(cleanupFixture.workspace, { recursive: true, force: true });
        }

        for (const [name, releaseFolder] of [['partner.alpha', 'docs-v17'], ['partner.beta', 'reference-v4']]) {
            const minimalFixture = createFixture();
            try {
                const releasePath = path.join(minimalFixture.repository, 'data', releaseFolder);
                fs.renameSync(path.join(minimalFixture.repository, 'data/core-v001'), releasePath);
                fs.writeFileSync(path.join(minimalFixture.repository, 'package.json'), JSON.stringify({ name }));
                const section = { ...minimalFixture.manifest, pack: name, contentPath: releaseFolder,
                    generatedHashes: { [releaseFolder + '/headers/contentHeader.js']: digest(fs.readFileSync(path.join(releasePath, 'headers/contentHeader.js'))) } };
                const manifestPath = path.join(minimalFixture.repository, 'data/manifest.json');
                fs.writeFileSync(manifestPath, JSON.stringify({ contractVersion: 2, module: name, sections: { guide: section } }));
                const minimal = createHarness(minimalFixture, true);
                const settings = minimal.config.data.contentPacks;
                settings.packs.customerProjectDocumentation = { source: { manifestSection: 'guide' }, presentation: { title: 'Partner guide' } };
                const snapshot = structuredClone(settings);
                const context = minimal.service.resolvePackContext('customerProjectDocumentation');
                const release = minimal.service.inspectRelease(context);
                assert.equal(release.available, true);
                assert.equal(release.contentPath, releasePath);
                assert.equal(minimal.service.resolveExpectedManifestPack(context, minimalFixture.repository), name);
                assert.equal(context.pack.presentation.title, 'Partner guide');
                assert.equal(context.pack.presentation.retryAction, frameworkDefaults.presentation.retryAction);
                assert.deepStrictEqual(settings, snapshot, 'Default resolution must not mutate nConfig');
                settings.defaults.presentation.retryAction = 'Retry partner import';
                assert.equal(minimal.service.resolvePackContext('customerProjectDocumentation').pack.presentation.retryAction, 'Retry partner import');
                settings.packs.customerProjectDocumentation.presentation.retryAction = 'Retry this pack';
                assert.equal(minimal.service.resolvePackContext('customerProjectDocumentation').pack.presentation.retryAction, 'Retry this pack');
                const alternateManifest = path.join(minimalFixture.repository, 'data/bundle.json');
                fs.copyFileSync(manifestPath, alternateManifest);
                settings.defaults.source.manifestPath = 'data/bundle.json';
                assert.equal(minimal.service.inspectRelease(minimal.service.resolvePackContext('customerProjectDocumentation')).contentPath, releasePath);
                settings.packs.customerProjectDocumentation.source.manifestPath = 'data/manifest.json';
                assert.equal(minimal.service.resolvePackContext('customerProjectDocumentation').source.manifestPath, 'data/manifest.json');
                fs.writeFileSync(manifestPath, JSON.stringify({ contractVersion: 2, module: name, sections: { guide: { ...section, pack: 'wrong.owner' } } }));
                assert.throws(() => minimal.service.inspectRelease(context), /incompatible/);
                fs.writeFileSync(manifestPath, JSON.stringify({ contractVersion: 2, module: name, sections: { guide: { ...section, generatedHashes: { [releaseFolder + '/headers/contentHeader.js']: 'tampered' } } } }));
                assert.throws(() => minimal.service.inspectRelease(context), /checksum/);
                fs.writeFileSync(manifestPath, JSON.stringify({ contractVersion: 2, module: name, sections: { guide: section } }));
                const installed = { contentPackVersion: '2.0.0', contentPackChecksum: 'previous' };
                assert.throws(() => minimal.service.validateUpdatePolicy(context, release, installed), /downgrade/);
                settings.defaults.updatePolicy.allowDowngrade = true;
                const override = minimal.service.resolvePackContext('customerProjectDocumentation');
                assert.doesNotThrow(() => minimal.service.validateUpdatePolicy(override, release, installed));
                assert.equal(override.pack.updatePolicy.sameVersionContentChange, 'REJECT');
                settings.packs.customerProjectDocumentation.updatePolicy = { allowDowngrade: false };
                assert.throws(() => minimal.service.validateUpdatePolicy(minimal.service.resolvePackContext('customerProjectDocumentation'), release, installed), /downgrade/);
                assert.throws(() => minimal.service.validateUpdatePolicy(context, release, { contentPackVersion: release.version, contentPackChecksum: 'changed' }), /version change/);
                for (const invalidPath of ['../outside', '/tmp/outside', '', null]) {
                    fs.writeFileSync(manifestPath, JSON.stringify({ contractVersion: 2, module: name, sections: { guide: { ...section, contentPath: invalidPath } } }));
                    assert.throws(() => minimal.service.inspectRelease(context), /content path/);
                }
                fs.writeFileSync(manifestPath, JSON.stringify({ contractVersion: 2, module: name, sections: { guide: section } }));
                assert.throws(() => minimal.service.inspectRelease({ ...context, source: { ...context.source, manifestSection: 'missing' } }), /section/);
                assert.throws(() => minimal.service.inspectRelease({ ...context, source: { ...context.source, contentPath: '../outside' } }), /content path/);
                assert.equal(minimal.service.inspectRelease({ ...context, source: { ...context.source, contentPath: 'data/' + releaseFolder } }).contentPath, releasePath);
                settings.enabled = false;
                assert.equal((await minimal.service.getStatus({ packCode: 'customerProjectDocumentation', tenant: 'tenant-a' })).data.state, 'DISABLED');
                await assert.rejects(minimal.service.importPack({ packCode: 'customerProjectDocumentation', tenant: 'tenant-a' }), /disabled/);
                settings.enabled = true;
                settings.packs.customerProjectDocumentation.enabled = false;
                assert.equal((await minimal.service.getStatus({ packCode: 'customerProjectDocumentation', tenant: 'tenant-a' })).data.state, 'DISABLED');
                console.log('Minimal manifest-backed pack and overrides validated:', name, releaseFolder);
            } finally {
                fs.rmSync(minimalFixture.workspace, { recursive: true, force: true });
            }
        }

        console.log('Content-pack import and update contract validated');
    } finally {
        fs.rmSync(fixture.workspace, { recursive: true, force: true });
    }
})().catch(error => {
    console.error(error);
    process.exit(1);
});
