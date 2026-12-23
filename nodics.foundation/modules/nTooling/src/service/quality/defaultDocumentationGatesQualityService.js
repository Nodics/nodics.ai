/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const path = require('path');
const tooling = require('../defaultToolingCommandService');
const bindings = require('../../../../nConfig/src/service/defaultConfigurationBindingService');
const defaultProperties = require('../../../config/properties');
const runtime = require('../project/defaultProjectRuntimeStartService');
const documentationCoverage = require('./defaultDocumentationCoverageQualityService');
const documentationNavigation = require('./defaultDocumentationNavigationQualityService');

/**
 * @module nTooling/service/quality/defaultDocumentationGatesQualityService
 * @description Applies project-overridable documentation governance configuration to enforced and report-only coverage gates.
 * @layer service
 * @owner nTooling
 * @override Projects may extend navigation through their tooling modules and project properties. An explicit `--governance` file supplies a complete policy for an external check.
 */

let exportedService;
module.exports = exportedService = {
    /**
     * Read a named documentation gate option.
     * @param {Array} args Command-line arguments.
     * @param {string} name Selection name.
     * @param {*} defaultValue Value when the option is absent.
     * @returns {*} Explicit option value or the supplied default.
     */
    readOption: function (args, name, defaultValue) {
        const prefix = name + '=';
        const match = (args || []).find(arg => arg.indexOf(prefix) === 0);
        return match ? match.slice(prefix.length) : defaultValue;
    },

    /**
     * Resolve the selected repository home.
     * @param {Array} args Command-line arguments.
     * @returns {string}
     */
    resolveRootDir: function (args) {
        const configuredHome = (this.readOption || exportedService.readOption).call(
            this,
            args,
            '--home',
            process.env.NODICS_HOME || ''
        );
        return configuredHome ? path.resolve(configuredHome) : process.cwd();
    },

    /**
     * Resolve the governance file against the requested command root.
     * @param {Array} args Command-line arguments.
     * @param {string} rootDir Scan root.
     * @returns {string}
     */
    resolveGovernancePath: function (args, rootDir) {
        const configuredPath = (this.readOption || exportedService.readOption).call(
            this,
            args,
            '--governance',
            process.env.NODICS_DOCUMENTATION_GOVERNANCE || ''
        );
        return configuredPath ? path.resolve(rootDir, configuredPath) : null;
    },

    /**
     * Load the configured governance gates with their defaults.
     * @param {Array} args Command-line arguments.
     * @param {string} rootDir Scan root.
     * @returns {Object}
     */
    loadGovernance: function (args, rootDir) {
        const governancePath = (this.resolveGovernancePath || exportedService.resolveGovernancePath).call(
            this,
            args,
            rootDir
        );
        if (governancePath) {
            return {
                source: path.relative(rootDir, governancePath),
                governance: JSON.parse(fs.readFileSync(governancePath, 'utf8')),
            };
        }
        const defaults = defaultProperties.tooling.documentationGovernance;
        const sources = ['nodics.foundation/modules/nTooling/config/properties.js#tooling.documentationGovernance'];
        let navigation = defaults.navigation;
        const framework = runtime.resolveFrameworkRoot(rootDir, {});
        if (fs.realpathSync(rootDir) !== fs.realpathSync(framework)) {
            const modules = tooling
                .collectModules(path.join(rootDir, 'modules'), [])
                .filter(owner => owner.packageJson.nodics?.kind === 'tooling')
                .sort((a, b) => tooling.compareModuleIndex(a.index, b.index) || a.path.localeCompare(b.path));
            const projectPackage = path.join(rootDir, 'package.json');
            if (fs.existsSync(projectPackage)) {
                modules.push({ path: rootDir, packageJson: JSON.parse(fs.readFileSync(projectPackage, 'utf8')) });
            }
            for (const owner of modules) {
                const contribution = tooling.getContributionPath(owner);
                if (!contribution) continue;
                const policy = tooling.readToolingSection(contribution, 'documentationGovernance', rootDir);
                if (!policy.navigation) continue;
                navigation = bindings.merge(navigation, policy.navigation);
                sources.push(path.relative(rootDir, contribution) + '#tooling.documentationGovernance.navigation');
            }
        }
        return { source: sources.join(' + '), governance: { ...defaults, navigation } };
    },

    /**
     * Translate one gate selection into coverage arguments.
     * @param {Object} gate Configured documentation check.
     * @param {boolean} fail Whether omissions fail the command.
     * @param {string} rootDir Scan root.
     * @returns {Array}
     */
    toArgs: function (gate, fail, rootDir) {
        const args = ['--home=' + rootDir, '--limit=' + (gate.limit || 30)];
        if (gate.scope) args.push('--scope=' + gate.scope);
        if (gate.module) {
            args.push('--module=' + gate.module);
        }
        if (gate.layer) {
            args.push('--layer=' + gate.layer);
        }
        if (gate.includeTests) {
            args.push('--include-tests');
        }
        if (fail) {
            args.push('--fail');
        }
        return args;
    },

    /**
     * Print the current gate name and scope.
     * @param {string} type Documentation check category.
     * @param {Object} gate Configured documentation check.
     * @returns {void}
     */
    printGateHeader: function (type, gate) {
        console.log('\n' + type + ': ' + gate.name);
        if (gate.description) {
            console.log(gate.description);
        }
    },

    /**
     * Run one documentation requirement and evaluate its report.
     * @param {string} type Documentation check category.
     * @param {Object} gate Configured documentation check.
     * @param {boolean} fail Whether omissions fail the command.
     * @param {string} rootDir Scan root.
     * @returns {boolean}
     */
    runGate: function (type, gate, fail, rootDir) {
        (this.printGateHeader || exportedService.printGateHeader).call(this, type, gate);
        const options = documentationCoverage.createOptions(
            (this.toArgs || exportedService.toArgs).call(this, gate, fail, rootDir)
        );
        const report = documentationCoverage.collectCoverage(options);
        documentationCoverage.printReport(report, options.reportLimit);
        if (fail && gate.module && report.filesChecked === 0) {
            console.error('Enforced documentation scope matched zero files for ' + gate.module);
            return true;
        }
        return documentationCoverage.hasMissingDocumentation(report);
    },

    /**
     * Run the configured documentation gates and propagate any failure.
     * @param {Array} args Command-line arguments.
     * @returns {void} Completion is reported by the command runner.
     */
    run: function (args) {
        const rootDir = (this.resolveRootDir || exportedService.resolveRootDir).call(this, args || []);
        const governanceContext = (this.loadGovernance || exportedService.loadGovernance).call(
            this,
            args || [],
            rootDir
        );
        const governance = governanceContext.governance;
        const enforcedGates = governance.enforcedGates || [];
        const reportOnlyGates = governance.reportOnlyGates || [];
        let hasFailure = false;

        console.log('Nodics documentation governance');
        console.log('Governance source          : ' + governanceContext.source);

        enforcedGates.forEach(gate => {
            if ((this.runGate || exportedService.runGate).call(this, 'ENFORCED', gate, true, rootDir)) {
                hasFailure = true;
            }
        });

        reportOnlyGates.forEach(gate => {
            (this.runGate || exportedService.runGate).call(this, 'REPORT ONLY', gate, false, rootDir);
        });

        const navigationReport = documentationNavigation.collectNavigationReport(rootDir, governance.navigation || {});
        documentationNavigation.printReport(navigationReport);
        if (documentationNavigation.hasFailures(navigationReport)) {
            hasFailure = true;
        }

        if (hasFailure) {
            console.error('\nDocumentation governance failed. Fix the enforced gate regressions before building.');
            process.exitCode = 1;
        } else {
            console.log('\nDocumentation governance passed.');
        }
    },
};

if (require.main === module) {
    exportedService.run(process.argv.slice(2));
}
