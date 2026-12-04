/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require('crypto');
const fs = require('fs');
const fse = require('fs-extra');
const path = require('path');

/**
 * @module nodics.foundation/modules/nData/nImport/import/src/service/media/defaultMediaImportSourceStagingService
 * @description Stages media-owned import files into nImport-owned run workspaces.
 * @layer service
 * @owner import
 * @override Later import definition services may call this staging primitive while preserving media storage authority and nImport execution authority.
 */
const dataWorkspace = require('../../../../../dataCore/src/utils/utils');

module.exports = {

    /** Initializes media import staging. */
    init: function () {
        return Promise.resolve(true);
    },

    /** Finalizes media import staging. */
    postInit: function () {
        return Promise.resolve(true);
    },

    /**
     * Stages a media source into an import-run-owned local import structure.
     *
     * @param {Object} request Import request carrying source.type MEDIA.
     * @returns {Promise<Object>} Staged input path and safe media source summary.
     */
    stage: async function (request) {
        request = request || {};
        let mediaCode = this.resolveMediaCode(request);
        let mediaSource = await SERVICE.DefaultMediaImportSourceResolverService.resolve({
            tenant: request.tenant,
            authData: request.authData,
            mediaCode: mediaCode,
            validationOnly: request.validationOnly === true || request.options && request.options.validateOnly === true
        });
        if (mediaSource?.mediaCode !== mediaCode)
            throw new CLASSES.DataImportError('ERR_IMP_00008', 'Media source identity could not be confirmed');
        this.validateReadableSource(mediaSource);
        let rootPath = this.resolveRootPath(request);
        let dataPath = path.join(rootPath, 'data');
        let successPath = path.join(rootPath, 'success');
        let errorPath = path.join(rootPath, 'error');
        let targetFileName = this.resolveTargetFileName(mediaSource, request);
        let targetPath = path.join(dataPath, targetFileName);
        try {
            if (request.outputPath?.rootPath) {
                await fse.ensureDir(rootPath);
            } else {
                const parent = path.resolve(NODICS.getServerPath(), dataWorkspace.dataDirectoryName());
                await fse.ensureDir(parent);
                const importRoot = await dataWorkspace.ensureImportSubdirectory(parent, 'import');
                const mediaRoot = await dataWorkspace.ensureImportSubdirectory(importRoot, 'media');
                await dataWorkspace.ensureImportSubdirectory(mediaRoot, path.basename(rootPath));
            }
            for (const name of ['data', 'success', 'error']) await dataWorkspace.ensureImportSubdirectory(rootPath, name);
        } catch {
            throw new CLASSES.DataImportError('ERR_IMP_00008', 'Media import staging directory is unavailable');
        }
        const pending = await fs.promises.mkdtemp(path.join(dataPath, '.staging-'));
        const candidate = path.join(pending, 'source');
        try {
            await fs.promises.copyFile(mediaSource.source.absolutePath, candidate, fs.constants.COPYFILE_EXCL);
            const digest = await this.verifyChecksum(candidate, mediaSource);
            try {
                await SERVICE.DefaultFileHandlerService.moveExclusive(candidate, targetPath);
            } catch (error) {
                if (error.code !== 'EEXIST') throw error;
                const stat = await fs.promises.lstat(targetPath);
                if (!stat.isFile() || await this.verifyChecksum(targetPath, mediaSource) !== digest)
                    throw new CLASSES.DataImportError('ERR_IMP_00008', 'Selected import bytes differ from the existing run');
            }
        } finally { await fs.promises.rm(pending, { recursive: true, force: true }); }
        return {
            inputPath: {
                rootPath: rootPath,
                dataPath: dataPath,
                successPath: successPath,
                errorPath: errorPath,
                importType: 'media',
                dataType: 'media',
                postFix: 'data'
            },
            mediaSource: this.projectMediaSource(mediaSource, targetFileName),
            stagedFile: {
                fileName: targetFileName,
                path: targetPath
            }
        };
    },

    /** Resolves media code from supported request shapes. */
    resolveMediaCode: function (request) {
        let source = request.source || request.mediaSource || {};
        let mediaCode = request.mediaCode || source.mediaCode || source.code;
        if (!mediaCode || source.type && String(source.type).toUpperCase() !== 'MEDIA') {
            throw new CLASSES.DataImportError('ERR_IMP_00008', 'Invalid media import source request');
        }
        return mediaCode;
    },

    /** Resolves import-run-owned staging root path. */
    resolveRootPath: function (request) {
        if (request.outputPath && request.outputPath.rootPath) {
            return path.resolve(request.outputPath.rootPath);
        }
        let runId = request.importRun?.runId ?? request.runId ?? this.uuid();
        if (!dataWorkspace.isImportRunDirectoryName(runId))
            throw new CLASSES.DataImportError('ERR_IMP_00008', 'Invalid Media import run identity');
        let basePath = path.resolve(NODICS.getServerPath(), dataWorkspace.dataDirectoryName(), 'import', 'media');
        return path.resolve(basePath, runId);
    },

    /** Returns a safe target file name for the staged data file. */
    resolveTargetFileName: function (mediaSource, request) {
        let requestedPrefix = request && request.dataFilePrefix;
        let fileName = path.basename(mediaSource.fileName || mediaSource.mediaCode || 'media-import-source');
        let extension = path.extname(fileName) || (mediaSource.extension ? '.' + mediaSource.extension : '');
        if (requestedPrefix) {
            fileName = String(requestedPrefix) + extension;
        } else if (!path.extname(fileName) && mediaSource.extension) {
            fileName += extension;
        }
        const normalized = fileName.replace(/[^a-zA-Z0-9._-]/g, '-');
        if (!normalized || normalized === '.' || normalized === '..')
            throw new CLASSES.DataImportError('ERR_IMP_00008', 'Invalid Media import filename');
        return normalized;
    },

    /** Validates backend-only readable source descriptor. */
    validateReadableSource: function (mediaSource) {
        if (!mediaSource || !mediaSource.source || !mediaSource.source.absolutePath) {
            throw new CLASSES.DataImportError('ERR_IMP_00008', 'Media import source is not readable');
        }
        if (!fs.existsSync(mediaSource.source.absolutePath)) {
            throw new CLASSES.DataImportError('ERR_IMP_00008', 'Media import source file does not exist');
        }
        if (!mediaSource.folderCode) {
            throw new CLASSES.DataImportError('ERR_IMP_00008', 'Media import source folder is unavailable');
        }
        return true;
    },

    /** Verifies the staged snapshot and returns its content identity for idempotent retries. */
    verifyChecksum: async function (targetPath, mediaSource) {
        const hash = crypto.createHash(mediaSource.checksumAlgorithm || 'sha256');
        let size = 0;
        for await (const chunk of fs.createReadStream(targetPath)) { hash.update(chunk); size += chunk.length; }
        const digest = hash.digest('hex');
        if ((mediaSource.checksum && digest !== mediaSource.checksum) ||
            (mediaSource.sizeBytes !== undefined && mediaSource.sizeBytes !== size))
            throw new CLASSES.DataImportError('ERR_IMP_00008', 'Media import source integrity validation failed');
        return digest;
    },

    /** Returns a safe diagnostic projection. */
    projectMediaSource: function (mediaSource, targetFileName) {
        return {
            mediaCode: mediaSource.mediaCode,
            folderCode: mediaSource.folderCode,
            formatCode: mediaSource.formatCode,
            providerCode: mediaSource.providerCode,
            fileName: targetFileName,
            mimeType: mediaSource.mimeType,
            extension: mediaSource.extension,
            sizeBytes: mediaSource.sizeBytes,
            checksum: mediaSource.checksum,
            checksumAlgorithm: mediaSource.checksumAlgorithm
        };
    },

    /** Generates a fallback run id. */
    uuid: function () {
        return crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex');
    }
};
