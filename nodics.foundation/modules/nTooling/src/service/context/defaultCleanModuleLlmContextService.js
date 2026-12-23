/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const path = require('path');

/**
 * @module nTooling/service/context/defaultCleanModuleLlmContextService
 * @description Removes generated module context from every discovered project module while preserving human-authored LLM guidance.
 * @layer service
 * @owner nTooling
 * @override Projects may replace the `llm:clean` command explicitly while preserving module ownership boundaries.
 */

const { isNSetupModule, removeDirectory, scanModules } = require('./defaultModuleLlmContextUtilsService');

let exportedService;
module.exports = exportedService = {
    /**
     * Remove generated module context under the discovered owners while retaining maintained guidance.
     * @returns {void} Completion is reported by the command runner.
     */
    run: function () {
        let modules = scanModules();
        let contextModules = modules.filter(module => !isNSetupModule(module));
        contextModules.forEach(module => {
            removeDirectory(path.join(module.path, 'llm', 'generated'));
        });
        console.log('Cleaned generated module LLM context for ' + contextModules.length + ' modules');
    },
};

if (require.main === module) {
    exportedService.run();
}
