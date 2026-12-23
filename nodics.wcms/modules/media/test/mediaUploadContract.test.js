/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.wcms/media/test/MediaUploadContract
 * @description Validates media upload ownership after media has parsed multipart data.
 * @layer test
 * @owner media
 * @override Upload extensions must preserve provider-neutral storage and generated media metadata persistence.
 */

const assert = require('assert');
const crypto = require('crypto');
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
const uploadService = require('../src/service/storage/defaultMediaUploadService');
const localProviderService = require('../src/service/storage/provider/defaultLocalMediaStorageProviderService');

class NodicsError extends Error {
    constructor(code, message) {
        super(message || code);
        this.code = code;
    }
}

(async function () {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-media-upload-contract-'));
    const serverPath = path.join(workspace, 'customer.project/envs/local/mediaServer');
    let savedMedia;
    global.CLASSES = { NodicsError };
    global.NODICS = {
        getNodicsHome: () => workspace,
        getServerPath: () => serverPath
    };
    global.CONFIG = {
        get: key => properties[key]
    };
    global.SERVICE = {
        DefaultMediaStoragePolicyService: policyService,
        DefaultMediaStorageKeyService: keyService,
        DefaultMediaStorageRootResolverService: rootResolverService,
        DefaultMediaStorageKeyStrategyRegistryService: keyStrategyRegistryService,
        DefaultTenantEnterpriseSchemaDateMediaKeyStrategyService: tenantEnterpriseSchemaDateMediaKeyStrategyService,
        DefaultMediaStorageProviderRegistryService: registryService,
        DefaultLocalMediaStorageProviderService: localProviderService,
        DefaultMediaUploadService: uploadService,
        DefaultMediaService: {
            save: async request => {
                savedMedia = request.model;
                return { code: 'SUC_SAVE_00000', result: request.model };
            }
        }
    };

    const raster = require('../src/utils/pngRaster');
    const codec = require('node:zlib');
    const png = Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
        raster.chunk('IHDR', Buffer.from([0,0,0,2,0,0,0,1,8,6,0,0,0])),
        raster.chunk('IDAT', codec.deflateSync(Buffer.from([0,255,0,0,128,0,0,0,255]))),
        raster.chunk('IEND', Buffer.alloc(0))]);
    assert.strictEqual(raster.inspect(png, 1024).width, 2);
    const small = raster.inspect(await raster.thumbnail(png, 1024, { width:1, height:1 }), 1024);
    assert.strictEqual(small.width, 1);
    assert.deepStrictEqual(codec.inflateSync(Buffer.concat(small.parts)), Buffer.from([0,255,0,0,128]));
    assert.throws(() => raster.inspect(png, png.length - 1));
    const broken = Buffer.from(png);
    broken[42] ^= 1;
    assert.throws(() => raster.inspect(broken, 1024));

    const buffer = Buffer.from('code,name\n');
    const expectedChecksum = crypto.createHash('sha256').update(buffer).digest('hex');
    const processor = { inspectBeforeStore: async input => ({ status: 'CLEAN', checksum: input.checksum }) };
    const scoped = Object.assign(Object.create(registryService), { resolveProvider: () => ({ code: 'owner', service: processor }) });
    await scoped.inspectBeforeStore({ buffer }, expectedChecksum, 'sha256');
    processor.inspectBeforeStore = async () => ({ status: 'CLEAN', checksum: expectedChecksum, duplicate: true });
    await assert.rejects(scoped.inspectBeforeStore({ buffer }, expectedChecksum, 'sha256'));
    const shifted = { buffer, tenant: 'one' };
    processor.inspectBeforeStore = async () => {
        shifted.tenant = 'two';
        return { status: 'CLEAN', checksum: expectedChecksum };
    };
    await assert.rejects(scoped.inspectBeforeStore(shifted, expectedChecksum, 'sha256'));
    processor.inspectBeforeStore = async () => ({ status: 'REJECTED', checksum: expectedChecksum });
    await assert.rejects(scoped.inspectBeforeStore({ buffer }, expectedChecksum, 'sha256'));
    const media = await uploadService.upload({
        tenant: 'default',
        enterpriseCode: 'default',
        authData: { tokenType: 'access', principalId: 'admin' },
        schemaName: 'tenant',
        folderCode: 'importSources',
        formatCode: 'importFile',
        files: [{
            fieldName: 'file',
            originalFileName: 'tenant.csv',
            mimeType: 'text/csv',
            buffer: buffer,
            sizeBytes: buffer.length
        }]
    });

    assert.strictEqual(media.folderCode, 'importSources');
    assert.strictEqual(media.formatCode, 'importFile');
    assert.strictEqual(media.status, 'READY');
    assert.strictEqual(media.checksum, expectedChecksum);
    assert.strictEqual(savedMedia.originalFileName, 'tenant.csv');
    assert.strictEqual(savedMedia.storageKey.endsWith('.csv'), true);
    assert.strictEqual(savedMedia.relativePath, savedMedia.storageKey);
    assert.strictEqual(savedMedia.storageKey.startsWith('import/default/default/tenant/'), true);
    assert.strictEqual(savedMedia.fullPath, path.join(NODICS.getServerPath(), 'runtimeData/media', savedMedia.storageKey));
    assert.strictEqual(savedMedia.accessUrl, '/nodics/media/v0/content/' + savedMedia.code);
    assert.strictEqual(savedMedia.accessUrl, savedMedia.url);
    assert.strictEqual(
        fs.existsSync(path.join(NODICS.getServerPath(), 'runtimeData/media', savedMedia.storageKey)),
        true
    );

    SERVICE.DefaultRecordOwnershipPolicyService = require(
        '../../../../nodics.foundation/modules/nDatabase/database/src/service/access/defaultRecordOwnershipPolicyService');
    SERVICE.DefaultMediaLifecycleCoordinationService = {
        isVersioned: () => true,
        records: result => result.result,
    };
    SERVICE.DefaultMediaService.get = async () => ({ code: 'SUC_FIND_00000', count: 0, result: [] });
    const retained = await uploadService.upload({
        tenant: 'default',
        enterpriseCode: 'default',
        authData: { loginId: 'signed-exporter' },
        createdBy: 'untrusted-caller-value',
        schemaName: 'tenant',
        folderCode: 'exportFiles',
        formatCode: 'exportFile',
        files: [{
            fieldName: 'file',
            originalFileName: 'retained-export.csv',
            mimeType: 'text/csv',
            buffer: buffer,
            sizeBytes: buffer.length
        }]
    });
    assert.strictEqual(retained.createdBy, 'signed-exporter');
    assert.strictEqual(retained.versionId, 0);
    delete SERVICE.DefaultMediaLifecycleCoordinationService;

    await assert.rejects(uploadService.upload({ tenant: 'default', files: [] }), error => error.code === 'ERR_MED_00001');
    delete global.SERVICE.DefaultMediaService;
    await assert.rejects(uploadService.upload({
        tenant: 'default',
        folderCode: 'importSources',
        files: [{ fieldName: 'file', originalFileName: 'tenant.csv', mimeType: 'text/csv', buffer: buffer, sizeBytes: buffer.length }]
    }), error => error.code === 'ERR_MED_00009');

    SERVICE.DefaultMediaService = { save: async input => ({ code: 'SUC_SAVE_00000', failed: true, result: input.model }) };
    await assert.rejects(uploadService.upload({ tenant: 'default', folderCode: 'importSources',
        files: [{ fieldName: 'file', originalFileName: 'refused.csv', mimeType: 'text/csv', buffer, sizeBytes: buffer.length }]
    }), error => error.code === 'ERR_MED_00014');

    fs.rmSync(workspace, { recursive: true, force: true });
    console.log('media upload contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
