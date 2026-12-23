/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const path = require('path');
const navigationDefaults = require('../../../config/properties').tooling.documentationGovernance.navigation;

/**
 * @module nTooling/service/quality/defaultDocumentationNavigationQualityService
 * @description Validates public documentation links, path case, entry-point reachability, page continuation, and exhaustive module README navigation.
 * @layer service
 * @owner nTooling
 * @override Projects may change navigation roots and required entry points through `tooling.documentationGovernance.navigation`.
 */

const ignoredDirectories = new Set(['.git', 'node_modules', 'docs', 'gen', 'generated']);

let exportedService;
module.exports = exportedService = {
    /**
     * Normalize document paths for link comparison.
     * @param {string} filePath Source path.
     * @returns {string}
     */
    toPosix: function (filePath) {
        return filePath.split(path.sep).join('/');
    },

    /**
     * Collect files selected by the navigation predicate.
     * @param {string} rootDir Scan root.
     * @param {string} currentDir Directory being visited.
     * @param {Function} predicate File selection callback.
     * @param {Array} files Collected source paths.
     * @returns {Array}
     */
    walkFiles: function (rootDir, currentDir, predicate, files) {
        files = files || [];
        fs.readdirSync(currentDir, { withFileTypes: true }).forEach(entry => {
            if (entry.isDirectory() && ignoredDirectories.has(entry.name)) {
                return;
            }
            const fullPath = path.join(currentDir, entry.name);
            if (entry.isDirectory()) {
                (this.walkFiles || exportedService.walkFiles).call(this, rootDir, fullPath, predicate, files);
            } else if (predicate(fullPath)) {
                files.push((this.toPosix || exportedService.toPosix).call(this, path.relative(rootDir, fullPath)));
            }
        });
        return files;
    },

    /**
     * Extract repository-relative Markdown targets from source text.
     * @param {string} content Source text.
     * @returns {Array}
     */
    extractLocalMarkdownLinks: function (content) {
        const links = [];
        const pattern = /(?<!!)\[[^\]]*\]\(([^)]+)\)/g;
        let match;
        while ((match = pattern.exec(content)) !== null) {
            const target = match[1].trim().replace(/^<|>$/g, '').split('#')[0];
            if (target && !/^[a-z]+:/i.test(target)) {
                try {
                    links.push(decodeURIComponent(target));
                } catch (error) {
                    if (!(error instanceof URIError)) throw error;
                    links.push(target);
                }
            }
        }
        return links;
    },

    /**
     * Verify path spelling against actual directory entries.
     * @param {string} rootDir Scan root.
     * @param {string} relativePath Repository-relative path.
     * @returns {boolean}
     */
    hasExactPathCase: function (rootDir, relativePath) {
        const parts = (this.toPosix || exportedService.toPosix).call(this, relativePath).split('/').filter(Boolean);
        let current = rootDir;
        for (const part of parts) {
            if (!fs.existsSync(current) || !fs.statSync(current).isDirectory()) {
                return false;
            }
            if (!fs.readdirSync(current).includes(part)) {
                return false;
            }
            current = path.join(current, part);
        }
        return true;
    },

    /**
     * Resolve a local link relative to the referring document.
     * @param {*} source Source evidence.
     * @param {string} link Local Markdown target.
     * @returns {*}
     */
    resolveTarget: function (source, link) {
        return (this.toPosix || exportedService.toPosix).call(
            this,
            path.normalize(path.join(path.dirname(source), link))
        );
    },

    /**
     * Identify package README entrypoints under the selected root.
     * @param {string} rootDir Scan root.
     * @returns {Array}
     */
    collectPackageReadmes: function (rootDir) {
        return (this.walkFiles || exportedService.walkFiles)
            .call(this, rootDir, rootDir, filePath => path.basename(filePath) === 'package.json')
            .filter(packagePath => packagePath !== 'package.json')
            .map(packagePath =>
                (this.toPosix || exportedService.toPosix).call(this, path.join(path.dirname(packagePath), 'README.md'))
            )
            .filter(readmePath => fs.existsSync(path.join(rootDir, readmePath)))
            .sort();
    },

    /**
     * Inspect document reachability and the configured link requirements.
     * @param {string} rootDir Scan root.
     * @param {Object} policy Effective policy version.
     * @returns {Object}
     */
    collectNavigationReport: function (rootDir, policy) {
        if (policy && policy.enabled === false) {
            return {
                disabled: true,
                markdownFiles: 0,
                publicPages: 0,
                packageReadmes: (this.collectPackageReadmes || exportedService.collectPackageReadmes).call(
                    this,
                    rootDir
                ).length,
                brokenLinks: [],
                caseMismatches: [],
                unreachablePages: [],
                deadEndPages: [],
                missingRequiredEntryPoints: [],
                missingModuleReadmes: [],
            };
        }
        const entryPoint = policy.entryPoint || navigationDefaults.entryPoint;
        const publicRoot = policy.publicRoot || navigationDefaults.publicRoot;
        const publicIndex = policy.publicIndex || navigationDefaults.publicIndex;
        const moduleCatalog = policy.moduleCatalog || navigationDefaults.moduleCatalog;
        const excluded = new Set(policy.excludedPublicPages || navigationDefaults.excludedPublicPages);
        const markdownFiles = [entryPoint].concat(
            (this.walkFiles || exportedService.walkFiles).call(
                this,
                rootDir,
                path.join(rootDir, publicRoot),
                filePath => filePath.endsWith('.md')
            )
        );
        const graph = new Map();
        const brokenLinks = [];
        const caseMismatches = [];

        markdownFiles.forEach(source => {
            const content = fs.readFileSync(path.join(rootDir, source), 'utf8');
            const targets = (this.extractLocalMarkdownLinks || exportedService.extractLocalMarkdownLinks)
                .call(this, content)
                .map(link => ({
                    link,
                    target: (this.resolveTarget || exportedService.resolveTarget).call(this, source, link),
                }));
            graph.set(
                source,
                targets.map(item => item.target)
            );
            targets.forEach(item => {
                const fullTarget = path.join(rootDir, item.target);
                if (!fs.existsSync(fullTarget)) {
                    brokenLinks.push({ source, target: item.link });
                } else if (
                    !(this.hasExactPathCase || exportedService.hasExactPathCase).call(this, rootDir, item.target)
                ) {
                    caseMismatches.push({ source, target: item.link });
                }
            });
        });

        const reachable = new Set([entryPoint]);
        const queue = [entryPoint];
        while (queue.length > 0) {
            const source = queue.shift();
            (graph.get(source) || []).forEach(target => {
                if (graph.has(target) && !reachable.has(target)) {
                    reachable.add(target);
                    queue.push(target);
                }
            });
        }

        const publicPages = markdownFiles.filter(
            filePath => filePath.startsWith(publicRoot + '/') && !excluded.has(filePath)
        );
        const unreachablePages = publicPages.filter(filePath => !reachable.has(filePath));
        const deadEndPages = publicPages.filter(
            filePath =>
                filePath !== publicIndex &&
                !fs.readFileSync(path.join(rootDir, filePath), 'utf8').includes('\n## Continue\n')
        );
        const missingRequiredEntryPoints = (
            policy.requiredEntryPoints || navigationDefaults.requiredEntryPoints
        ).filter(filePath => !fs.existsSync(path.join(rootDir, filePath)) || !reachable.has(filePath));

        const catalogContent = fs.existsSync(path.join(rootDir, moduleCatalog))
            ? fs.readFileSync(path.join(rootDir, moduleCatalog), 'utf8')
            : '';
        const catalogTargets = new Set(
            (this.extractLocalMarkdownLinks || exportedService.extractLocalMarkdownLinks)
                .call(this, catalogContent)
                .map(link => this.resolveTarget(moduleCatalog, link))
        );
        const missingModuleReadmes = (this.collectPackageReadmes || exportedService.collectPackageReadmes)
            .call(this, rootDir)
            .filter(readmePath => !catalogTargets.has(readmePath));

        return {
            markdownFiles: markdownFiles.length,
            publicPages: publicPages.length,
            packageReadmes: (this.collectPackageReadmes || exportedService.collectPackageReadmes).call(this, rootDir)
                .length,
            brokenLinks,
            caseMismatches,
            unreachablePages,
            deadEndPages,
            missingRequiredEntryPoints,
            missingModuleReadmes,
        };
    },

    /**
     * Detect navigation issues requiring a failed gate.
     * @param {Object} report Accumulated audit results.
     * @returns {boolean}
     */
    hasFailures: function (report) {
        return [
            'brokenLinks',
            'caseMismatches',
            'unreachablePages',
            'deadEndPages',
            'missingRequiredEntryPoints',
            'missingModuleReadmes',
        ].some(key => report[key].length > 0);
    },

    /**
     * Print a labelled group of navigation findings.
     * @param {string} label Diagnostic category.
     * @param {*} items Entries to display.
     * @returns {void}
     */
    printItems: function (label, items) {
        if (items.length === 0) {
            return;
        }
        console.error(label + ':');
        items.forEach(item =>
            console.error('  - ' + (typeof item === 'string' ? item : item.source + ' -> ' + item.target))
        );
    },

    /**
     * Display the navigation checks and their outcomes.
     * @param {Object} report Accumulated audit results.
     * @returns {void}
     */
    printReport: function (report) {
        if (report.disabled === true) {
            console.log('\nSKIPPED: public documentation navigation');
            console.log('Reason: this project has disabled Markdown navigation validation.');
            return;
        }
        console.log('\nENFORCED: public documentation navigation');
        console.log('Markdown entry/public files : ' + report.markdownFiles);
        console.log('Governed public pages       : ' + report.publicPages);
        console.log(
            'Cataloged module READMEs    : ' +
                (report.packageReadmes - report.missingModuleReadmes.length) +
                '/' +
                report.packageReadmes
        );
        (this.printItems || exportedService.printItems).call(this, 'Broken local links', report.brokenLinks);
        (this.printItems || exportedService.printItems).call(this, 'Path-case mismatches', report.caseMismatches);
        (this.printItems || exportedService.printItems).call(this, 'Unreachable public pages', report.unreachablePages);
        (this.printItems || exportedService.printItems).call(
            this,
            'Pages without Continue navigation',
            report.deadEndPages
        );
        (this.printItems || exportedService.printItems).call(
            this,
            'Missing required entry points',
            report.missingRequiredEntryPoints
        );
        (this.printItems || exportedService.printItems).call(
            this,
            'Module READMEs missing from catalog',
            report.missingModuleReadmes
        );
    },
};
