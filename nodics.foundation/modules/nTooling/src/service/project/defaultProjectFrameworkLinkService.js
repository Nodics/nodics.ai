/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nTooling/service/project/defaultProjectFrameworkLinkService
 * @description Validates project framework-root configuration without creating project-local framework links.
 * @layer service
 * @owner nTooling
 * @override Projects own framework-root configuration; framework tooling owns validation and migration guidance.
 */

const fs = require('node:fs');
const path = require('node:path');
const runtime = require('./defaultProjectRuntimeStartService');

module.exports = {
    /**
     * Validates direct framework-root wiring for one project.
     * @param {Object} options Link options.
     * @param {string} options.projectRoot Project root.
     * @param {Object} options.environment Environment values.
     * @returns {void}
     */
    validate: function (options = {}) {
        const projectRoot = path.resolve(options.projectRoot || process.cwd());
        const packageJsonPath = path.join(projectRoot, 'package.json');
        const frameworkRoot = runtime.resolveFrameworkRoot(projectRoot, options.environment || process.env);
        const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
        const dependencies = packageJson.dependencies || {};
        const legacyDependencies = Object.entries(dependencies)
            .filter(([, value]) => String(value).startsWith('file:.nodics/framework/'));

        if (legacyDependencies.length > 0) {
            const dependencyNames = legacyDependencies.map(([name]) => name).join(', ');
            throw new Error(
                'Project package.json still declares legacy .nodics/framework dependencies: ' + dependencyNames + '. ' +
                'Remove those file dependencies and delegate tooling/runtime through NODICS_FRAMEWORK_ROOT.'
            );
        }

        console.log(`Validated Nodics framework root: ${frameworkRoot}`);
    },

    /**
     * CLI bridge used by nTooling's node-script command handler.
     * @param {Object} environment Environment values.
     * @returns {void}
     */
    runCli: function (environment = process.env) {
        this.validate({
            projectRoot: environment.NODICS_PROJECT_ROOT || process.cwd(),
            environment
        });
    }
};

if (require.main === module) {
    try {
        module.exports.runCli();
    } catch (error) {
        console.error(error && error.stack ? error.stack : error);
        process.exitCode = 1;
    }
}
