/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.wcms/media/test/mediaStorageProviderContract
 * @description Validates provider-neutral media storage resolution and local provider safety.
 * @layer test
 * @owner media
 * @override Later provider implementations must preserve this safety contract.
 */

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const properties = require('../config/properties');
const policyService = require('../src/service/storage/defaultMediaStoragePolicyService');
const keyService = require('../src/service/storage/defaultMediaStorageKeyService');
const rootResolverService = require('../src/service/storage/defaultMediaStorageRootResolverService');
const keyStrategyRegistryService = require('../src/service/storage/defaultMediaStorageKeyStrategyRegistryService');
const tenantEnterpriseSchemaDateMediaKeyStrategyService = require('../src/service/storage/strategy/defaultTenantEnterpriseSchemaDateMediaKeyStrategyService');
const registryService = require('../src/service/storage/defaultMediaStorageProviderRegistryService');
const localProviderService = require('../src/service/storage/provider/defaultLocalMediaStorageProviderService');

class NodicsError extends Error {
    constructor(code, message) {
        super(message || code);
        this.code = code;
    }
}

(async function () {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-media-contract-'));
    const serverPath = path.join(workspace, 'customer.project/envs/local/mediaServer');
    global.CLASSES = { NodicsError };
    global.NODICS = {
        getNodicsHome: function () {
            return workspace;
        },
        getServerPath: function () {
            return serverPath;
        }
    };
    global.CONFIG = {
        get: function (key) {
            return properties[key];
        }
    };
    global.SERVICE = {
        DefaultMediaStoragePolicyService: policyService,
        DefaultMediaStorageKeyService: keyService,
        DefaultMediaStorageRootResolverService: rootResolverService,
        DefaultMediaStorageKeyStrategyRegistryService: keyStrategyRegistryService,
        DefaultTenantEnterpriseSchemaDateMediaKeyStrategyService: tenantEnterpriseSchemaDateMediaKeyStrategyService,
        DefaultMediaStorageProviderRegistryService: registryService,
        DefaultLocalMediaStorageProviderService: localProviderService
    };

    const descriptor = {
        tenant: 'default',
        enterpriseCode: 'default',
        folderCode: 'importSources',
        fileName: 'Tenant Upload.xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        sizeBytes: 128,
        date: new Date(Date.UTC(2026, 6, 28)),
        schemaName: 'tenant',
        mediaCode: 'upload-1'
    };

    const location = registryService.resolveLocation(descriptor);
    assert.strictEqual(location.providerCode, 'local');
    assert.strictEqual(location.folderCode, 'importSources');
    assert.strictEqual(location.extension, 'xlsx');
    assert.strictEqual(location.absolutePath, undefined, 'public descriptors must not expose absolute filesystem paths');
    assert.strictEqual(location.storageKey, 'import/default/default/tenant/2026/07/upload-1.xlsx');
    assert.strictEqual(location.relativePath, 'import/default/default/tenant/2026/07/upload-1.xlsx');
    assert.strictEqual(location.url, '/nodics/media/v0/content/upload-1');
    assert.strictEqual(location.accessUrl, '/nodics/media/v0/content/upload-1');

    const stored = await registryService.store(Object.assign({}, descriptor, {
        buffer: Buffer.from('tenant,data\n')
    }));
    assert.strictEqual(stored.sizeBytes, 12);
    assert.strictEqual(stored.relativePath, stored.storageKey);
    assert.strictEqual(stored.fullPath, stored.internalAbsolutePath);
    assert.strictEqual(fs.existsSync(stored.internalAbsolutePath), true);
    assert.strictEqual(
        stored.internalAbsolutePath.startsWith(path.join(NODICS.getServerPath(), 'runtimeData/media') + path.sep),
        true,
        'relative local media storage must resolve under the active server runtime path'
    );

    const transferred = await registryService.transfer(Object.assign({}, descriptor, {
        sourceProviderCode: stored.providerCode,
        sourceStorageKey: stored.storageKey,
        targetProviderCode: stored.providerCode,
        mediaCode: 'upload-1-replica',
        maximumBytes: 128
    }));
    assert.strictEqual(transferred.providerCode, 'local');
    assert.strictEqual(transferred.storageKey, 'import/default/default/tenant/2026/07/upload-1-replica.xlsx');
    assert.strictEqual(transferred.absolutePath, undefined, 'transfer descriptors must not expose absolute filesystem paths');
    assert.strictEqual(fs.readFileSync(transferred.internalAbsolutePath, 'utf8'), 'tenant,data\n');

    assert.strictEqual(
        rootResolverService.resolveLocalRoot({ provider: { basePath: path.join(workspace, 'configured-media-root') } }),
        path.join(workspace, 'configured-media-root'),
        'configured absolute local media root must win over server fallback'
    );
    assert.strictEqual(
        rootResolverService.resolveLocalRoot({ provider: { basePath: 'custom/media' } }),
        path.join(NODICS.getServerPath(), 'runtimeData/custom/media'),
        'configured relative local media root must resolve under active runtime storage'
    );

    assert.throws(() => rootResolverService.resolveLocalRoot({ provider: { basePath: '../sibling' } }),
        /Invalid server directory/);
    assert.throws(() => rootResolverService.resolveLocalRoot({ configuredPath: 'a/../../sibling' }),
        /Invalid server directory/);
    assert.throws(() => rootResolverService.resolveLocalRoot({ configuredPath: 'a/../inside' }), /Invalid server directory/);
    assert.equal(rootResolverService.resolveLocalRoot({ configuredPath: 'a/inside' }), path.join(NODICS.getServerPath(), 'runtimeData/a/inside'));

    const exportLocation = registryService.resolveLocation(Object.assign({}, descriptor, {
        folderCode: 'exportFiles',
        formatCode: 'exportFile',
        fileName: 'tenant-export.csv',
        mimeType: 'text/csv',
        mediaCode: 'export-1'
    }));
    assert.strictEqual(exportLocation.folderCode, 'exportFiles');
    assert.strictEqual(exportLocation.access, 'PRIVATE');
    assert.strictEqual(exportLocation.storageKey, 'export/default/default/tenant/2026/07/export-1.csv');

    assert.equal(exportLocation.internalAbsolutePath, path.join(serverPath, 'runtimeData/media', exportLocation.storageKey));
    const previous = path.join(serverPath, 'temp/media');
    assert.equal(fs.existsSync(previous), false, 'new writes leave the old tree absent');
    const oldUpload = 'data/' + stored.storageKey;
    const oldUploadPath = path.join(previous, oldUpload);
    fs.mkdirSync(path.dirname(oldUploadPath), { recursive: true });
    fs.writeFileSync(oldUploadPath, 'example');
    assert.equal(localProviderService.resolveImportSource({ storageKey: oldUpload }).absolutePath, oldUploadPath);
    await localProviderService.remove({ storageKey: oldUpload });
    assert.equal(fs.existsSync(oldUploadPath), false);
    assert.equal(fs.existsSync(stored.internalAbsolutePath), true);
    fs.symlinkSync(workspace, path.join(previous, 'outside'), 'junction');
    assert.throws(() => localProviderService.resolveImportSource({ storageKey: 'outside/file' }), /Unsafe local Media/);
    const retained = 'data/' + exportLocation.storageKey;
    const previousFile = path.join(previous, retained);
    fs.mkdirSync(path.dirname(previousFile), { recursive: true });
    fs.writeFileSync(previousFile, 'original');
    const retainedRequest = { storageKey: retained, maximumBytes: 128 };
    assert.equal((await localProviderService.read(retainedRequest)).toString(), 'original');
    assert.equal(localProviderService.resolveImportSource(retainedRequest).absolutePath, previousFile);
    assert.throws(() => registryService.resolveLocation({
        ...descriptor, storageKey: retained, trustedStorageKey: true
    }), /Conflicting local Media placement/);
    const migrated = await registryService.transfer({
        ...descriptor, sourceProviderCode: 'local', targetProviderCode: 'local',
        sourceStorageKey: retained, maximumBytes: 128, mediaCode: 'copied'
    });
    assert.equal(fs.readFileSync(migrated.internalAbsolutePath, 'utf8'), 'original');
    assert.equal(fs.readFileSync(previousFile, 'utf8'), 'original');
    assert.ok(migrated.internalAbsolutePath.startsWith(path.join(serverPath, 'runtimeData/media/import/')));
    const collision = path.join(serverPath, 'runtimeData/media', retained);
    fs.mkdirSync(path.dirname(collision), { recursive: true });
    fs.writeFileSync(collision, 'different');
    assert.throws(() => localProviderService.resolveImportSource(retainedRequest), /Conflicting/);
    assert.equal(localProviderService.resolveImportSource({ ...retainedRequest, provider: {basePath: 'separate'} }).absolutePath,
        path.join(serverPath, 'runtimeData/separate', retained));
    const originalGet = CONFIG.get;
    try {
        CONFIG.get = key => key === 'servers' ? { default: { storage: { root: 'partner' } } } : originalGet(key);
        assert.equal(rootResolverService.resolveLocalRoot({}), path.join(serverPath, 'partner/media'));
        assert.equal(localProviderService.resolveImportSource(retainedRequest).absolutePath,
            path.join(serverPath, 'partner/media', retained));
    } finally { CONFIG.get = originalGet; }
    const contentLocation = registryService.resolveLocation(Object.assign({}, descriptor, {
        folderCode: 'cmsAssets',
        formatCode: 'desktop',
        fileName: 'home-banner.png',
        mimeType: 'image/png',
        schemaName: 'cmsComponent',
        mediaCode: 'home-banner'
    }));
    assert.strictEqual(contentLocation.folderCode, 'cmsAssets');
    assert.strictEqual(contentLocation.access, 'PUBLIC');
    assert.strictEqual(contentLocation.storageKey, 'media/content/default/default/cmsComponent/2026/07/home-banner.png');

    const productLocation = registryService.resolveLocation(Object.assign({}, descriptor, {
        folderCode: 'productAssets',
        formatCode: 'original',
        fileName: 'iphone-gallery.webp',
        mimeType: 'image/webp',
        enterpriseCode: 'electronics',
        schemaName: 'product',
        mediaCode: 'iphone-gallery'
    }));
    assert.strictEqual(productLocation.folderCode, 'productAssets');
    assert.strictEqual(productLocation.access, 'PUBLIC');
    assert.strictEqual(productLocation.storageKey, 'media/product/default/electronics/product/2026/07/iphone-gallery.webp');

    const utilityLocation = registryService.resolveLocation(Object.assign({}, descriptor, {
        folderCode: 'default',
        formatCode: 'original',
        fileName: 'kyc-proof.pdf',
        mimeType: 'application/pdf',
        schemaName: 'document',
        mediaCode: 'kyc-proof'
    }));
    assert.strictEqual(utilityLocation.folderCode, 'default');
    assert.strictEqual(utilityLocation.access, 'PRIVATE');
    assert.strictEqual(utilityLocation.storageKey, 'media/utility/default/default/document/2026/07/kyc-proof.pdf');

    assert.throws(() => keyService.assertSafeStorageKey('../escape.xlsx'), /Unsafe media storage key/);
    assert.throws(() => registryService.resolveLocation(Object.assign({}, descriptor, {
        storageKey: '../../server.js',
        trustedStorageKey: true
    })), /Unsafe media storage key/);
    assert.throws(() => registryService.resolveLocation(Object.assign({}, descriptor, {
        fileName: 'tenant.exe'
    })), /Media file extension is not allowed/);
    assert.throws(() => registryService.resolveLocation(Object.assign({}, descriptor, {
        sizeBytes: properties.media.folders.importSources.maximumFileSizeBytes + 1
    })), /Media file size exceeds folder policy/);

    fs.rmSync(workspace, { recursive: true, force: true });
    console.log('media provider-neutral storage contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
