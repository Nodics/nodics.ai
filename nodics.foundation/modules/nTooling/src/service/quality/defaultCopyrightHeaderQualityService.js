/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const path = require('path');
const crypto = require('node:crypto');

/**
 * @module nTooling/service/quality/defaultCopyrightHeaderQualityService
 * @description Validates and normalizes the standard Nodics copyright header for JavaScript source and generated artifacts.
 * @layer service
 * @owner nTooling
 * @override Projects may replace this command only when their legal header contract is explicitly different.
 */

const requiredHeader =
    '/*\n' +
    '    Nodics - Enterprice Micro-Services Management Framework\n' +
    '\n' +
    '    Copyright (c) 2026 Nodics All rights reserved.\n' +
    '\n' +
    '    This software is governed by the Nodics Source-Available Commercial License.\n' +
    '    You may use, copy, modify, deploy, or distribute it only as permitted by the\n' +
    '    root LICENSE file or a separate written agreement with Nodics.\n' +
    '\n' +
    ' */\n';

const compatibleImmutableReleaseHeader =
    '/*\n' +
    ' *  Copyright (c) 2026 Nodics All rights reserved.\n' +
    ' *\n' +
    ' *  This source code is licensed under the license found in the\n' +
    ' *  LICENSE file in the root directory of this source tree.\n' +
    ' */\n';

// These retained Profile and Order payloads attribute the root license. Their full content digests preserve historical release identities.
const compatibleRetainedReleaseDigests = new Set([
    'bcf04cbde2633ef37ecc123e88b0c65d1a185450661cda925da3de8d3c0149dd',
    'ea0b04f0e9c7046c652f9e2169a5380aa1923763f552696b6c170ffc8b1ce0ba',
    '44640a83b60730bdd4e61d8ab5cda6a2a5afcbd49dc50b79dd82a6f7c2cdd46d',
]);

const excludedDirectories = new Set([
    '.git',
    '.idea',
    '.vscode',
    'node_modules',
    'logs',
    '.nodics',
    'temp',
    require('../../../../nConfig/config/properties').servers.default.storage.root,
    'tmp',
    'dist',
]);

const excludedFiles = new Map([
    ['nodics.foundation/modules/nConfig/bin/enum.js', 'Bundled third-party enum compatibility implementation.'],
]);

let exportedService;
module.exports = exportedService = {
    /**
     * Resolve a copyright audit option from command arguments.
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
     * Report paths relative to the copyright scan root.
     * @param {string} filePath Source path.
     * @param {string} rootDir Scan root.
     * @returns {string}
     */
    relative: function (filePath, rootDir) {
        return path.relative(rootDir, filePath).split(path.sep).join('/');
    },

    /**
     * Check the explicit source header exclusions.
     * @param {string} filePath Source path.
     * @param {string} rootDir Scan root.
     * @returns {boolean}
     */
    isExcludedFile: function (filePath, rootDir) {
        const relativePath = (this.relative || exportedService.relative).call(this, filePath, rootDir);
        return excludedFiles.has(relativePath) || relativePath === 'docs' || relativePath.startsWith('docs/');
    },

    /**
     * Collect candidate JavaScript files below the selected directory.
     * @param {string} dir Directory being scanned.
     * @param {Array} files Collected source paths.
     * @param {string} rootDir Scan root.
     * @returns {void}
     */
    walk: function (dir, files, rootDir) {
        if (require('../defaultToolingCommandService').isPrivateOutput(dir)) return;
        fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
            if (entry.name.startsWith('.')) {
                return;
            }
            const fullPath = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                if (excludedDirectories.has(entry.name)) {
                    return;
                }
                (this.walk || exportedService.walk).call(this, fullPath, files, rootDir);
                return;
            }
            if (
                entry.isFile() &&
                /\.(?:cjs|js|mjs)$/.test(entry.name) &&
                !(this.isExcludedFile || exportedService.isExcludedFile).call(this, fullPath, rootDir)
            ) {
                files.push(fullPath);
            }
        });
    },

    /**
     * Separate an executable interpreter directive from the source body.
     * @param {string} content Source text.
     * @returns {Object}
     */
    splitShebang: function (content) {
        if (!content.startsWith('#!')) {
            return {
                shebang: '',
                body: content,
            };
        }
        const newlineIndex = content.indexOf('\n');
        if (newlineIndex < 0) {
            return {
                shebang: content + '\n',
                body: '',
            };
        }
        return {
            shebang: content.slice(0, newlineIndex + 1),
            body: content.slice(newlineIndex + 1),
        };
    },

    /**
     * Remove the recognized old Nodics notice before normalization.
     * @param {*} body Source after the interpreter directive.
     * @returns {string}
     */
    stripExistingNodicsHeader: function (body) {
        const trimmedStart = body.replace(/^\uFEFF/, '');
        const leadingWhitespaceLength = trimmedStart.length - trimmedStart.replace(/^\s*/, '').length;
        const leadingWhitespace = trimmedStart.slice(0, leadingWhitespaceLength);
        const content = trimmedStart.slice(leadingWhitespaceLength);
        if (!content.startsWith('/*')) {
            return body;
        }
        const endIndex = content.indexOf('*/');
        if (endIndex < 0) {
            return body;
        }
        const candidate = content.slice(0, endIndex + 2);
        const shortNodicsNotice =
            candidate === '/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */' ||
            candidate === '/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */';
        if (!shortNodicsNotice && !/Copyright \(c\) \d{4} Nodics All rights reserved\./.test(candidate)) {
            return body;
        }
        return leadingWhitespace + content.slice(endIndex + 2).replace(/^\s*\n?/, '');
    },

    /**
     * Build licensed source while preserving its interpreter directive.
     * @param {string} content Source text.
     * @returns {string}
     */
    normalizeContent: function (content) {
        const shebangParts = (this.splitShebang || exportedService.splitShebang).call(this, content);
        const body = (this.stripExistingNodicsHeader || exportedService.stripExistingNodicsHeader).call(
            this,
            shebangParts.body
        );
        return shebangParts.shebang + requiredHeader + '\n' + body.replace(/^\s+/, '');
    },

    /**
     * Accept the canonical notice or a verified retained release exception.
     * @param {string} content Source text.
     * @returns {boolean}
     */
    hasRequiredHeader: function (content) {
        const shebangParts = (this.splitShebang || exportedService.splitShebang).call(this, content);
        return (
            shebangParts.body.startsWith(requiredHeader) ||
            shebangParts.body.startsWith(compatibleImmutableReleaseHeader) ||
            compatibleRetainedReleaseDigests.has(crypto.createHash('sha256').update(content).digest('hex'))
        );
    },

    /**
     * Gather header audit candidates under the selected root.
     * @param {string} rootDir Scan root.
     * @returns {Array}
     */
    collect: function (rootDir) {
        const files = [];
        (this.walk || exportedService.walk).call(this, rootDir, files, rootDir);
        return files.sort();
    },

    /**
     * Finds release sources governed by their owner manifest before any header rewrite.
     * @param {string} filePath Source path.
     * @param {string} rootDir Scan root.
     * @returns {boolean}
     */
    isManifestSource: function (filePath, rootDir) {
        let directory = path.dirname(path.resolve(filePath));
        const root = path.resolve(rootDir);
        while (directory === root || directory.startsWith(root + path.sep)) {
            if (path.basename(directory) === 'data') {
                const file = path.join(directory, 'manifest.json');
                if (fs.existsSync(file)) {
                    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
                    const relative = path.relative(directory, filePath).split(path.sep).join('/');
                    const sources = Object.values(manifest.sections || {});
                    return (
                        sources.some(
                            section =>
                                Object.hasOwn(section.files || {}, relative) ||
                                Object.hasOwn(section.generatedHashes || {}, relative)
                        ) || Object.keys(manifest.retainedRoots || {}).some(folder => relative.startsWith(folder + '/'))
                    );
                }
            }
            if (directory === root) break;
            directory = path.dirname(directory);
        }
        return false;
    },

    /**
     * Check notices and apply requested corrections only to eligible sources.
     * @param {Object} options Operation options.
     * @returns {Object}
     */
    inspectFiles: function (options) {
        const files = (this.collect || exportedService.collect).call(this, options.rootDir);
        const missing = [];
        const fixed = [];
        const protectedFiles = [];
        files.forEach(filePath => {
            const content = fs.readFileSync(filePath, 'utf8');
            if ((this.hasRequiredHeader || exportedService.hasRequiredHeader).call(this, content)) {
                return;
            }
            const normalized = (this.normalizeContent || exportedService.normalizeContent).call(this, content);
            if (
                options.fix &&
                (this.isManifestSource || exportedService.isManifestSource).call(this, filePath, options.rootDir)
            ) {
                const relative = (this.relative || exportedService.relative).call(this, filePath, options.rootDir);
                missing.push(relative);
                protectedFiles.push(relative);
                return;
            }
            if (options.fix && normalized !== content) {
                fs.writeFileSync(filePath, normalized, 'utf8');
                fixed.push((this.relative || exportedService.relative).call(this, filePath, options.rootDir));
                return;
            }
            missing.push((this.relative || exportedService.relative).call(this, filePath, options.rootDir));
        });
        return {
            filesChecked: files.length,
            filesMissingHeader: missing,
            filesFixed: fixed,
            protectedFiles,
            excludedFiles: Array.from(excludedFiles.keys()),
        };
    },

    /**
     * Resolve copyright check, repair and reporting options.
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
        return {
            rootDir: configuredHome ? path.resolve(configuredHome) : process.cwd(),
            fix: args.includes('--fix'),
            failOnMissing: args.includes('--fail') || !args.includes('--fix'),
            reportLimit: Number((this.readOption || exportedService.readOption).call(this, args, '--limit', '80')),
        };
    },

    /**
     * Print the bounded header check findings.
     * @param {Object} report Accumulated audit results.
     * @param {number} limit Maximum number of examples.
     * @returns {void}
     */
    printReport: function (report, limit) {
        console.log('Nodics copyright header governance');
        console.log('Files checked              : ' + report.filesChecked);
        console.log('Files fixed                : ' + report.filesFixed.length);
        console.log('Files missing header       : ' + report.filesMissingHeader.length);
        console.log('Excluded files             : ' + report.excludedFiles.length);
        if (report.filesMissingHeader.length > 0) {
            console.log('\nFiles missing copyright header:');
            report.filesMissingHeader.slice(0, limit).forEach(file => console.log('  - ' + file));
            if (report.filesMissingHeader.length > limit) {
                console.log('  ... ' + (report.filesMissingHeader.length - limit) + ' more');
            }
        }
        if (report.protectedFiles.length)
            console.log('Checksum-bound release files require owner review:', report.protectedFiles.length);
        if (report.filesFixed.length > 0) {
            console.log('\nFiles normalized:');
            report.filesFixed.slice(0, limit).forEach(file => console.log('  - ' + file));
            if (report.filesFixed.length > limit) {
                console.log('  ... ' + (report.filesFixed.length - limit) + ' more');
            }
        }
    },

    /**
     * Apply the requested header check and signal remaining violations.
     * @param {Array} args Command-line arguments.
     * @returns {void} Completion is reported by the command runner.
     */
    runCli: function (args) {
        const options = (this.createOptions || exportedService.createOptions).call(this, args);
        const report = (this.inspectFiles || exportedService.inspectFiles).call(this, options);
        (this.printReport || exportedService.printReport).call(this, report, options.reportLimit);
        if ((options.failOnMissing && report.filesMissingHeader.length > 0) || report.protectedFiles.length > 0) {
            process.exitCode = 1;
        }
    },

    /** Canonical license notice for newly authored and generated JavaScript. */
    requiredHeader,

    /** Implements compatibleImmutableReleaseHeader as a migration compatibility contract. */
    compatibleImmutableReleaseHeader,
};

if (require.main === module) {
    exportedService.runCli(process.argv.slice(2));
}
