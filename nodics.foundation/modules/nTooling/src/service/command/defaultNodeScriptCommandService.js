/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const path = require('path');
const { spawnSync } = require('child_process');
const tooling = require('../defaultToolingCommandService');

/**
 * @module nTooling/service/command/defaultNodeScriptCommandService
 * @description Executes a trusted Node.js tooling script owned by the effective command-contributing module while preserving the selected project home.
 * @layer service
 * @owner nTooling
 * @override Projects may explicitly replace a command with their own in-module handler or script.
 */
module.exports = {
    /**
     * Executes the configured script in an isolated child process.
     * @param {Object} context Tooling command context.
     * @returns {Promise<boolean>} Resolves when the script exits successfully.
     */
    run: async function (context) {
        const ownerPath = context.command.xNodics?.executableOwners?.script || context.command.sourcePath;
        const scriptPath = path.resolve(ownerPath, context.command.script);
        const relativeScriptPath = path.relative(ownerPath, scriptPath);
        if (relativeScriptPath.startsWith('..') || path.isAbsolute(relativeScriptPath)) {
            throw new Error('Tooling script must remain inside its owning module: ' + context.command.script);
        }
        const executable = tooling.resolveOwnedExecutable(ownerPath, require.resolve(scriptPath));
        const result = spawnSync(process.execPath, [executable].concat(context.command.arguments || [], context.args), {
            cwd: context.home,
            env: Object.assign({}, process.env, { NODICS_HOME: context.home, NODICS_PROJECT_ROOT: context.home }),
            stdio: 'inherit'
        });
        if (result.error) {
            throw result.error;
        }
        if (result.status !== 0) {
            throw new Error('Tooling script failed with exit code ' + result.status + ': ' + context.command.script);
        }
        return true;
    }
};
