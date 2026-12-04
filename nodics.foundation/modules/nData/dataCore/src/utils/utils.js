/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nData/dataCore/src/utils/utils
 * @description Resolves the selected server data workspace from the dataCore owner.
 * @layer module
 * @owner dataCore
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const defaultDirectory = require('../../config/properties').data.dataDirName;
module.exports = {
    /** Selects an explicitly registered, nonempty pipeline name from the active processors. */
    importFilePipeline: function (extension) {
        const processors = CONFIG.get('data')?.fileTypeProcess;
        if (typeof extension !== 'string' || !processors || !Object.hasOwn(processors, extension)) return undefined;
        const selected = processors[extension];
        return typeof selected === 'string' && selected.trim() ? selected : undefined;
    },
    /** Whether one retained run identifier is a single filesystem component on any supported platform. */
    isImportRunDirectoryName: function (runId) {
        return typeof runId === 'string' && Boolean(runId.trim()) && runId !== '.' && runId !== '..' &&
            !/[\/\\\x00-\x1f]/.test(runId) && !require('node:path').win32.isAbsolute(runId);
    },
    /** Creates one physical subdirectory below this already admitted private root; aliases may address the root itself. */
    ensureImportSubdirectory: async function (root, segment) {
        const fs = require('node:fs/promises');
        const path = require('node:path');
        if (!module.exports.isImportRunDirectoryName(segment)) throw new Error('Import directory is unavailable');
        const physical = path.join(await fs.realpath(root), segment);
        try { await fs.mkdir(physical, { mode: 0o700 }); }
        catch (error) { if (error.code !== 'EEXIST') throw error; }
        if (!(await fs.lstat(physical)).isDirectory() || await fs.realpath(physical) !== physical)
            throw new Error('Import directory is unavailable');
        return path.join(root, segment);
    },
    /** Shared physical server root; individual business tenants do not select a filesystem path. */
    dataDirectoryName: function () {
        const configured = CONFIG.get('data')?.dataDirName;
        const directory = configured === undefined ? defaultDirectory : configured;
        if (typeof directory !== 'string' || !directory.trim())
            throw new TypeError('Invalid data.dataDirName');
        return directory;
    }
};