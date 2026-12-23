/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const path = require('path');
const configUtils = require('../../../../nConfig/src/utils/utils');

/**
 * @module nTooling/service/quality/defaultOwnershipLanguageQualityService
 * @description Finds documentation, test, and acceptance wording that assigns framework-owned contracts to consumer projects, frontend renderers, or runtime servers.
 * @layer service
 * @owner nTooling
 * @override Projects may add stricter wording rules, but the base Nodics ownership-language rules must stay active so acceptance checks do not become false ownership authorities.
 */

const ignoredDirectories = new Set([
    '.git',
    '.idea',
    '.nodics',
    '.vscode',
    'coverage',
    'dist',
    'logs',
    'node_modules',
    'temp',
    require('../../../../nConfig/config/properties').servers.default.storage.root,
    'tmp',
]);

const textExtensions = new Set(['.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.json', '.md', '.txt', '.yml', '.yaml']);

const negationPattern =
    /\b(must not|must never|does not|do not|do no|not own|not owned|cannot own|should not|never owns|without becoming|rather than owning|belong in|belongs in|belong to|belongs to)\b/i;

const scannerFixturePattern =
    /(ownershipRules|pattern:|const .*Pattern|BadOwnership|assert\(|finding\.code|code ===|description:)/;

const ownershipRules = [
    {
        code: 'consumer-project-framework-contract-owner',
        severity: 'error',
        description:
            'Consumer/reference projects may verify framework-owned contracts but must not be described as owning them.',
        pattern:
            /\b(?:Kickoff|nodics\.kickoff|customer project|reference project)\b.{0,120}\b(?:owns?|owned|owning)\b.{0,120}\b(?:WCMS|CMS|Platform|Core|Cron|Process|Media|BackOffice|framework)[\w\s-]*\bcontract\b/i,
    },
    {
        code: 'consumer-project-named-authoring-contract',
        severity: 'error',
        description: 'Designer authoring contracts are WCMS-owned; Kickoff may only observe or verify availability.',
        pattern: /\b(?:Kickoff|nodics\.kickoff)\b.{0,120}\b(?:CMS|WCMS)?\s*Designer\s+authoring\s+contract\b/i,
    },
    {
        code: 'frontend-backend-data-owner',
        severity: 'error',
        description: 'Axis frontend renders backend-owned data and must not be described as owning CMS/import records.',
        pattern:
            /\b(?:Axis frontend|nodics\.axis|frontend renderer|browser renderer|renderer)\b.{0,120}\b(?:owns?|owned|packages|imports)\b.{0,120}\b(?:CMS records|backend-importable|catalog records|page records|component records|documentation data|content pack|importable CMS data)\b/i,
    },
    {
        code: 'runtime-server-functional-module-owner',
        severity: 'error',
        description:
            'Runtime servers compose or observe functional modules; functional module ownership stays with module groups.',
        pattern:
            /\b(?:server|runtime|environment|env)\b.{0,120}\b(?:owns?|owned|owning)\b.{0,120}\b(?:functional module|module registry|module lifecycle|module contract)\b/i,
    },
];

let exportedService;
module.exports = exportedService = {
    /**
     * Read a language audit argument or its default.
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
     * Express audit evidence relative to the ownership scan root.
     * @param {string} filePath Source path.
     * @param {string} rootDir Scan root.
     * @returns {string}
     */
    toRelative: function (filePath, rootDir) {
        return path.relative(rootDir, filePath).split(path.sep).join('/');
    },

    /**
     * Identify text sources supported by the language checks.
     * @param {string} filePath Source path.
     * @returns {boolean}
     */
    isTextFile: function (filePath) {
        return textExtensions.has(path.extname(filePath));
    },

    /**
     * Exclude files outside the governed ownership scope.
     * @param {string} filePath Source path.
     * @param {string} rootDir Scan root.
     * @returns {boolean}
     */
    shouldSkipFile: function (filePath, rootDir) {
        const relativePath = (this.toRelative || exportedService.toRelative).call(this, filePath, rootDir);
        if (relativePath === 'package-lock.json') {
            return true;
        }
        if (relativePath.endsWith('.min.js')) {
            return true;
        }
        return false;
    },

    /**
     * Visit eligible text files and track generated outputs.
     * @param {string} directory Directory to inspect.
     * @param {string} rootDir Scan root.
     * @param {Array} files Collected source paths.
     * @param {*} generatedOutputs Generated artifacts excluded from source review.
     * @returns {void}
     */
    walk: function (directory, rootDir, files, generatedOutputs) {
        if (require('../defaultToolingCommandService').isPrivateOutput(directory)) return;
        const entries = fs.readdirSync(directory, { withFileTypes: true });
        if (entries.some(entry => entry.name === 'package.json' && entry.isFile())) {
            const source = fs.readFileSync(path.join(directory, 'package.json'), 'utf8');
            let metadata;
            try {
                metadata = JSON.parse(source);
            } catch (error) {
                if (!(error instanceof SyntaxError)) throw error;
            }
            if (metadata?.nodics?.kind === 'server') {
                generatedOutputs = new Set(
                    Object.values(configUtils.getGeneratedArtifactLocations()).map(parts =>
                        path.join(directory, ...parts)
                    )
                );
            }
        }
        entries.forEach(entry => {
            const fullPath = path.join(directory, entry.name);
            if (generatedOutputs?.has(fullPath)) return;
            if (entry.isDirectory()) {
                if (ignoredDirectories.has(entry.name)) {
                    return;
                }
                (this.walk || exportedService.walk).call(this, fullPath, rootDir, files, generatedOutputs);
                return;
            }
            if (
                entry.isFile() &&
                (this.isTextFile || exportedService.isTextFile).call(this, fullPath) &&
                !this.shouldSkipFile(fullPath, rootDir)
            ) {
                files.push(fullPath);
            }
        });
    },

    /**
     * Collect ownership audit inputs under the selected root.
     * @param {string} rootDir Scan root.
     * @returns {Array}
     */
    collectFiles: function (rootDir) {
        const files = [];
        if (fs.existsSync(rootDir)) {
            (this.walk || exportedService.walk).call(this, rootDir, rootDir, files);
        }
        return files.sort();
    },

    /**
     * Locate disallowed ownership language on the supplied source line.
     * @param {string} filePath Source path.
     * @param {string} rootDir Scan root.
     * @param {string} line Current source or output line.
     * @param {number} lineNumber Source line number.
     * @returns {Array}
     */
    inspectLine: function (filePath, rootDir, line, lineNumber) {
        if (negationPattern.test(line) || scannerFixturePattern.test(line)) {
            return [];
        }
        return ownershipRules
            // A formatter can move the scanner's own RegExp literal below its property key.
            .filter(rule => !(path.resolve(filePath) === __filename && line.trim() === rule.pattern.toString() + ','))
            .filter(rule => rule.pattern.test(line))
            .map(rule => ({
                file: (this.toRelative || exportedService.toRelative).call(this, filePath, rootDir),
                line: lineNumber,
                code: rule.code,
                severity: rule.severity,
                description: rule.description,
                text: line.trim(),
            }));
    },

    /**
     * Inspect the selected text files for ownership ambiguities.
     * @param {Object} options Operation options.
     * @returns {Object}
     */
    inspectFiles: function (options) {
        const files = (this.collectFiles || exportedService.collectFiles).call(this, options.rootDir);
        const findings = [];
        files.forEach(filePath => {
            const content = fs.readFileSync(filePath, 'utf8');
            content.split(/\r?\n/).forEach((line, index) => {
                findings.push.apply(
                    findings,
                    (this.inspectLine || exportedService.inspectLine).call(
                        this,
                        filePath,
                        options.rootDir,
                        line,
                        index + 1
                    )
                );
            });
        });
        return {
            filesChecked: files.length,
            findings: findings,
        };
    },

    /**
     * Parse command scope and reporting options.
     * @param {Array} args Command-line arguments.
     * @returns {Object}
     */
    createOptions: function (args) {
        args = args || [];
        const configuredHome = (this.readOption || exportedService.readOption).call(
            this,
            args,
            '--home',
            process.env.NODICS_HOME || ''
        );
        const configuredRoot = (this.readOption || exportedService.readOption).call(
            this,
            args,
            '--root',
            configuredHome || ''
        );
        return {
            rootDir: configuredRoot ? path.resolve(configuredRoot) : process.cwd(),
            reportLimit: Number((this.readOption || exportedService.readOption).call(this, args, '--limit', '80')),
        };
    },

    /**
     * Print the ownership results with bounded diagnostics.
     * @param {Object} report Accumulated audit results.
     * @param {number} limit Maximum number of examples.
     * @returns {void}
     */
    printReport: function (report, limit) {
        console.log('Nodics ownership-language governance');
        console.log('Files checked              : ' + report.filesChecked);
        console.log('Findings                   : ' + report.findings.length);
        if (report.findings.length > 0) {
            console.log('\nOwnership-language findings:');
            report.findings.slice(0, limit).forEach(finding => {
                console.log('  - ' + finding.file + ':' + finding.line + ' [' + finding.code + '] ' + finding.text);
            });
            if (report.findings.length > limit) {
                console.log('  ... ' + (report.findings.length - limit) + ' more');
            }
        }
    },

    /**
     * Run the ownership audit and propagate unresolved findings.
     * @param {Array} args Command-line arguments.
     * @returns {void} Completion is reported by the command runner.
     */
    runCli: function (args) {
        const options = (this.createOptions || exportedService.createOptions).call(this, args);
        const report = (this.inspectFiles || exportedService.inspectFiles).call(this, options);
        (this.printReport || exportedService.printReport).call(this, report, options.reportLimit);
        if (report.findings.length > 0) {
            process.exitCode = 1;
        }
    },

    /** Patterns used to identify ambiguous ownership language in governed files. */
    ownershipRules,
};

if (require.main === module) {
    exportedService.runCli(process.argv.slice(2));
}
