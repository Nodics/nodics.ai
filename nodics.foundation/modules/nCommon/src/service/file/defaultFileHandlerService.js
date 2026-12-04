/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('node:fs');
const path = require('node:path');
const fse = require('fs-extra');

/**
 * @module common/service/file/DefaultFileHandlerService
 * @description Shared file movement helper for import/export and batch file workflows.
 * It marks files as processing and moves completed files into destination folders with
 * timestamped names.
 * @layer service
 * @owner nCommon
 * @override Project modules may override this service to enforce storage, archive,
 * naming, or audit policies for enterprise file processing.
 *
 * @property {Object} fse fs-extra dependency for async and sync file moves.
 */
module.exports = {
    /**
     * Initializes the file handler service.
     *
     * @param {Object} options Startup options.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Finalizes the file handler service.
     *
     * @param {Object} options Startup options.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /** Builds the processing path for one source, retaining the complete original stem. */
    processingPath: function (file) {
        const { dir, name, ext } = path.parse(file);
        if (name.endsWith('_processing')) throw new Error('File is already marked for processing');
        return path.join(dir, name + '_processing' + ext);
    },

    /** Moves one regular input without replacing an existing claim or archive, including across devices. */
    moveExclusive: async function (file, output) {
        try {
            await fs.promises.link(file, output);
        } catch (error) {
            if (!['EXDEV', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS', 'EPERM'].includes(error.code)) throw error;
            await fs.promises.copyFile(file, output, fs.constants.COPYFILE_EXCL);
        }
        await fs.promises.unlink(file);
        return output;
    },

    /**
     * Claims a file in the same directory before removing its original directory entry.
     * A collision leaves both the unclaimed source and the previous worker's file intact.
     * @param {string} file Source file path.
     * @returns {Promise<string>} Claimed file path.
     */
    moveToProcessing: async function (file) {
        return this.moveExclusive(file, this.processingPath(file));
    },

    /**
     * Synchronously moves a file to the same directory with `_processing` suffix.
     *
     * @param {string} file Source file path.
     * @returns {string} New processing file path.
     */
    moveSyncToProcessing: function (file) {
        const output = this.processingPath(file);
        try {
            fs.linkSync(file, output);
        } catch (error) {
            if (!['ENOTSUP', 'EOPNOTSUPP', 'ENOSYS', 'EPERM'].includes(error.code)) throw error;
            fs.copyFileSync(file, output, fs.constants.COPYFILE_EXCL);
        }
        fs.unlinkSync(file);
        return output;
    },

    /**
     * Moves files into a destination folder with timestamped names.
     *
     * @param {string[]} files Source file paths to move.
     * @param {string} destPath Destination directory.
     * @returns {Promise<boolean>} Resolves after all files move.
     */
    moveFile: async function (files, destPath) {
        if (!files.length) return true;
        await fse.ensureDir(destPath);
        while (files.length) {
            const file = files[0];
            const { name, ext } = path.parse(file);
            const stem = name.endsWith('_processing') ? name.slice(0, -'_processing'.length) : name;
            const target = path.join(destPath, stem + '_' + Date.now() + ext);
            this.LOG.debug('Moving processed file to its archive');
            await this.moveExclusive(file, target);
            files.shift();
        }
        return true;
    }
};
