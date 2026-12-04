/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require('crypto');
const fs = require('fs');
const { isUnlinkedOwnedPath } = require('../../../../../../nConfig/src/utils/utils');
const fse = require('fs-extra');
const contentPackDefaults = require('../../../config/properties').data.contentPacks;
const path = require('path');
const { resolveImportTenant } = require('../../utils/utils');
const _ = require('lodash');

/**
 * @module import/service/contentPack/DefaultContentPackService
 * @description Validates configured immutable content-pack releases, reports
 * tenant-scoped installation state, and dispatches staged releases through the
 * existing local import authority.
 * @layer service
 * @owner import
 * @override Later project or environment modules may override source
 * resolution, release policy, staging, or distributed locking while preserving
 * manifest validation, tenant authorization, import history, and nImport
 * execution.
 */
const dataWorkspace = require('../../../../../dataCore/src/utils/utils');

const { readPartitionedGeneratedRows } = require('../../../../../../nDatabase/database/src/utils/utils');

module.exports = {
    activeImports: new Map(),
    recentCompletions: new Map(),

    /** Initializes content-pack state. */
    init: function () {
        return Promise.resolve(true);
    },

    /** Completes content-pack service initialization. */
    postInit: function () {
        return Promise.resolve(true);
    },

    /**
     * Returns a client-safe installation and update state for one configured
     * content pack.
     *
     * @param {Object} request Nodics request context.
     * @returns {Promise<Object>} Status response.
     */
    getStatus: async function (request) {
        const tenant = this.resolveTenant(request);
        let packCode = this.resolvePackCode(request);
        let context = this.resolvePackContext(packCode);
        let activeKey = this.createTenantPackKey(tenant, packCode);
        let activeRun = this.activeImports.get(activeKey);
        let availableRelease = this.inspectRelease(context);
        if (!context.enabled) return { code: 'SUC_IMP_00000', data: this.buildStatusData(context, availableRelease) };
        return this.findInstalledRelease(tenant, packCode, availableRelease).then(installedRelease => {
            installedRelease = installedRelease || this.recentCompletions.get(activeKey);
            return {
                code: 'SUC_IMP_00000',
                data: this.buildStatusData(context, availableRelease, installedRelease, activeRun)
            };
        });
    },

    /**
     * Imports or updates one configured content pack through DefaultImportService.
     *
     * @param {Object} request Nodics request context.
     * @returns {Promise<Object>} Completed import result and current status.
     */
    importPack: async function (request) {
        const tenant = this.resolveTenant(request);
        let packCode = this.resolvePackCode(request);
        let context = this.resolvePackContext(packCode);
        if (!context.enabled) {
            return Promise.reject(this.createError('ERR_IMP_00002', 'Content-pack import is disabled'));
        }
        let activeKey = this.createTenantPackKey(tenant, packCode);
        if (this.activeImports.has(activeKey)) {
            return Promise.reject(this.createError('ERR_IMP_00003', 'Content-pack import is already running'));
        }
        let release = this.inspectRelease(context);
        if (!release.available) {
            return Promise.reject(this.createError('ERR_IMP_00004', 'Configured content-pack release is unavailable'));
        }
        return this.findInstalledRelease(tenant, packCode, release).then(installedRelease => {
            // An earlier request may have started while the persisted history was being read.
            if (this.activeImports.has(activeKey)) throw this.createError('ERR_IMP_00003', 'Content-pack import is already running');
            this.validateUpdatePolicy(context, release, installedRelease);
            if (installedRelease &&
                installedRelease.contentPackVersion === release.version &&
                installedRelease.contentPackChecksum === release.checksum) {
                return {
                    code: 'SUC_IMP_00000',
                    data: this.buildStatusData(context, release, installedRelease)
                };
            }
            let runId = this.createRunId(packCode);
            let staging = this.prepareStaging(context, release, runId);
            let importRun = {
                runId: runId,
                code: runId,
                status: 'RUNNING',
                dataType: 'local',
                tenant: tenant,
                modules: [],
                startedAt: new Date().toISOString(),
                contentPackCode: packCode,
                contentPackVersion: release.version,
                contentPackContractVersion: release.contractVersion,
                contentPackChecksum: release.checksum,
                sourceName: context.source.type
            };
            this.activeImports.set(activeKey, {
                runId: runId,
                version: release.version,
                startedAt: importRun.startedAt
            });
            let importRequest = Object.assign({}, request, {
                tenant: tenant,
                dataType: 'local',
                importFinalizeData: true,
                inputPath: {
                    rootPath: staging.inputPath
                },
                outputPath: {
                    rootPath: staging.outputPath
                },
                importRun: importRun
            });
            return Promise.resolve().then(() => SERVICE.DefaultImportService.importLocalData(importRequest)).then(result => {
                const confirmed = result?.importRun;
                if (!confirmed || confirmed.runId !== runId || confirmed.tenant !== tenant ||
                    confirmed.contentPackCode !== packCode || confirmed.contentPackVersion !== release.version ||
                    confirmed.contentPackChecksum !== release.checksum || confirmed.status !== 'COMPLETED' ||
                    result.error || result.failed === true || result.success === false || result.acknowledged === false) {
                    throw this.createError('ERR_IMP_00003', 'The content-pack import did not confirm its original completed run');
                }
                let completion = {
                    runId: runId,
                    status: 'COMPLETED',
                    contentPackCode: packCode,
                    contentPackVersion: release.version,
                    contentPackContractVersion: release.contractVersion,
                    contentPackChecksum: release.checksum,
                    finishedAt: new Date().toISOString()
                };
                this.recentCompletions.set(activeKey, completion);
                return {
                    code: 'SUC_IMP_00000',
                    data: this.buildStatusData(context, release, completion),
                    import: result
                };
            }).catch(error => {
                importRun.status = 'FAILED';
                throw error;
            }).finally(() => {
                this.activeImports.delete(activeKey);
                if (context.configuration.cleanupStaging !== false) {
                    return fse.remove(staging.rootPath).catch(error => {
                        if (this.LOG && typeof this.LOG.error === 'function') {
                            this.LOG.error(
                                'Content-pack staging cleanup failed for run: ' + runId,
                                error
                            );
                        }
                    });
                }
            });
        });
    },

    /** Resolves effective configured source and policy for a pack. */
    resolvePackContext: function (packCode, metadataOnly = false) {
        let data = CONFIG.get('data') || {};
        let configuration = data.contentPacks || {};
        let pack = configuration.packs && configuration.packs[packCode];
        if (!pack) {
            throw this.createError('ERR_IMP_00004', 'Content pack is not configured');
        }
        const explicitSource = pack.source;
        const directSource = explicitSource && explicitSource.type && explicitSource.manifestPath &&
            (explicitSource.type !== 'LOCAL_SIBLING' || explicitSource.repositoryName);
        // Resolve capability defaults first; later per-pack choices override individual fields.
        // Never mutate nConfig's contribution or make an unselected pack discoverable.
        pack = _.merge({}, configuration.defaults || {}, pack);
        const enabled = configuration.enabled === true && pack.enabled !== false;
        if ((enabled || (metadataOnly && pack.enabled !== false)) && pack.sourceFromManifest != null && !directSource &&
            (explicitSource === undefined || (explicitSource && typeof explicitSource === 'object' && !Array.isArray(explicitSource)))) {
            pack.source = _.merge({}, this.resolveManifestChildSource(configuration, pack.manifestPack,
                pack.sourceFromManifest), explicitSource);
        }
        return {
            code: packCode,
            enabled: enabled,
            configuration: configuration,
            pack: pack,
            source: pack.source || {}
        };
    },
    /**
     * Resolves a CMS baseline's exact site from the selected release manifest.
     * @param {Object} baseline Effective CMS baseline.
     * @param {Object} manifest Selected content-pack manifest.
     * @param {string} releaseVersion Version observed by the manifest reader.
     * @returns {string|undefined} The matched site, without qualifying payload bytes.
     */
    contentPackBaselineSite: function (baseline, manifest, releaseVersion) {
        const sites = manifest?.sites;
        if (typeof releaseVersion !== 'string' || !releaseVersion ||
            (baseline.releaseVersion === undefined ? manifest?.versioningPolicy !== 'IMMUTABLE'
                : releaseVersion !== baseline.releaseVersion) ||
            manifest?.destinationRole !== 'WCMS_STAGED' || manifest.lifecycle !== 'PUBLISHABLE' ||
            manifest.initialPublicationPolicy !== 'ADMIN_INITIATED' ||
            !Array.isArray(sites) || sites.length !== 1 || typeof sites[0] !== 'string' || !sites[0] ||
            (baseline.rootType && baseline.rootType !== 'site') ||
            (baseline.rootCode && baseline.rootCode !== sites[0])) return undefined;
        return sites[0];
    },
    /**
     * Reads the declared site identity of one selected local documentation baseline.
     * @param {Object} baseline Effective CMS baseline selecting the content pack.
     * @returns {string|undefined} Site from the confined immutable manifest envelope.
     * @override This metadata read never enables imports, qualifies staged bytes or grants publication.
     */
    documentationBaselineSite: function (baseline) {
        return this.documentationBaselineSource(baseline)?.site;
    },

    /** Reads a confined manifest without granting content import or publication authority. */
    documentationBaselineSource: function (baseline, includeSibling = false) {
        const packCode = baseline?.contentPackCode;
        const packs = CONFIG.get('data')?.contentPacks?.packs || {};
        if (!packCode || !Object.hasOwn(packs, packCode)) return undefined;
        const context = this.resolvePackContext(packCode, includeSibling);
        if ((!includeSibling && context.source.type !== 'LOCAL_PROJECT') ||
            (includeSibling && context.pack.enabled === false) || !context.source.manifestSection) return undefined;
        const repository = this.resolveRepositoryPath(context.source);
        const pathToManifest = this.resolveContainedPath(repository, context.source.manifestPath, 'manifest');
        if (!fs.existsSync(pathToManifest)) return undefined;
        try {
            const manifest = this.resolveManifestSection(context, JSON.parse(fs.readFileSync(pathToManifest, 'utf8')));
            this.validateManifestIdentity(context, manifest, repository);
            const site = this.contentPackBaselineSite(baseline, manifest, manifest.version);
            if (!site || !/^[a-f0-9]{64}$/.test(manifest.releaseChecksum || '') ||
                manifest.releaseChecksum !== this.createReleaseChecksum(manifest.generatedHashes))
                throw this.createError('ERR_IMP_00003', 'Documentation baseline requires one exact manifest site');
            return { site, manifest, fileRoot: path.dirname(pathToManifest), packEnabled: context.pack.enabled !== false };
        } catch (error) {
            if (error && String(error.code || '').startsWith('ERR_IMP_')) throw error;
            throw this.createError('ERR_IMP_00003', 'Configured documentation manifest is invalid');
        }
    },

    /** Reads one checksum-bound generated record family as data without executing source JavaScript. */
    documentationRecords: function (source, suffix) {
        const invalid = () => this.createError('ERR_IMP_00003', 'Documentation reader records are invalid');
        const directory = path.posix.join(source.manifest.contentPath, 'records/documentation');
        const matching = Object.entries(source.manifest.generatedHashes).filter(([file]) =>
            path.posix.dirname(file) === directory && file.endsWith(suffix + 'Data.js'));
        if (matching.length !== 1) return [];
        const [name, expected] = matching[0];
        const recordsRoot = this.resolveContainedPath(source.fileRoot, directory, 'documentation records');
        const file = this.resolveContainedPath(recordsRoot, path.posix.basename(name), 'documentation record');
        if (!fs.existsSync(file)) throw invalid();
        const bytes = fs.readFileSync(file);
        if (crypto.createHash('sha256').update(bytes).digest('hex') !== expected) throw invalid();
        const text = bytes.toString('utf8').trimEnd();
        const envelope = /module\.exports\s*=\s*/.exec(text);
        if (!envelope || envelope.index > 8192 || !text.endsWith(';') ||
            !/^\s*(?:\/\*[^]*?\*\/\s*)?(?:['"]use strict['"];\s*)?(?:\/\*[^]*?\*\/\s*)?$/
                .test(text.slice(0, envelope.index))) throw invalid();
        try {
            const records = JSON.parse(text.slice(envelope.index + envelope[0].length, -1));
            if (!records || Object.getPrototypeOf(records) !== Object.prototype) throw invalid();
            return Object.values(records);
        } catch (_) {
            throw invalid();
        }
    },

    /** Projects the exact public project Site, landing page and its mounted navigation. */
    documentationBaselineReader: function (baseline, owner) {
        const source = this.documentationBaselineSource(baseline);
        if (!source?.packEnabled || source.manifest.pack !== owner || source.manifest.contentPath !== 'docs-v001' ||
            source.manifest.sourceMode !== 'cms-records' || source.manifest.accessMode !== 'PUBLIC') return undefined;
        const one = (suffix, matches) => {
            const rows = this.documentationRecords(source, suffix).filter(matches);
            if (rows.length !== 1) throw this.createError('ERR_IMP_00003', 'Documentation reader source is unavailable or ambiguous');
            return rows[0];
        };
        const site = one('Site', record => record?.code === source.site && record.active === true);
        const product = one('Product', record => record?.site === site.code && record.ownerFunctionalModule === owner &&
            record.active === true && record.accessMode === 'PUBLIC');
        const route = one('Route', record => record?.site === site.code && record.path === product.publicRootPath &&
            record.active === true && record.accessMode === 'PUBLIC' && record.routeType === 'PAGE');
        const page = one('Page', record => record?.code === route.page && record.active === true &&
            Array.isArray(record.cmsSite) && record.cmsSite.includes(site.code));
        const guide = one('Component', record => record?.active === true && record.accessMode === 'PUBLIC' &&
            record.renderer === 'documentation.component.navigation' && Array.isArray(page.cmsComponents) &&
            page.cmsComponents.some(item => item?.active === true && item.target === record.code)).properties?.readerGuide;
        const channelReferences = guide?.channelReferences ?? [];
        if (typeof site.name !== 'string' || !site.name || typeof route.path !== 'string' ||
            guide?.guide !== 'project' || typeof guide.projectId !== 'string' || typeof guide.label !== 'string' ||
            !Array.isArray(channelReferences) || channelReferences.length > 128 ||
            channelReferences.some(ref => !ref || ['site', 'id', 'channelId', 'channelLabel'].some(key =>
                typeof ref[key] !== 'string' || !ref[key]))) {
            throw this.createError('ERR_IMP_00003', 'Documentation navigation is invalid');
        }
        return { title: site.name,
            reader: { route: route.path, guide: guide.guide, projectId: guide.projectId, projectLabel: guide.label },
            channelReferences };
    },

    /** Joins one registered public reader route to its immutable CMS article identity. */
    documentationReaderArticle: function (baseline, reader) {
        const source = this.documentationBaselineSource(baseline, true);
        if (!source || source.site !== reader.site || source.manifest.contentPath !== 'docs-v001' ||
            source.manifest.sourceMode !== 'cms-records' || source.manifest.accessMode !== 'PUBLIC') return undefined;
        const routes = this.documentationRecords(source, 'Route').filter(record => record?.site === source.site &&
            record.path === reader.route && record.routeType === 'PAGE' && record.active === true && record.accessMode === 'PUBLIC');
        if (routes.length !== 1) return undefined;
        const [route] = routes;
        const articles = this.documentationRecords(source, 'PageMetadata').filter(record =>
            record?.targetRoute === route.code && record.targetPage === route.page);
        return articles.length === 1 ? articles[0].documentId : undefined;
    },

    /**
     * Resolves one explicit child source from its parent manifest without inspecting the parent payload or other children.
     * @param {Object} configuration Effective content-pack policy.
     * @param {string} manifestPack Exact configured child pack identity.
     * @param {Object} selection Existing parent locator with its explicit pack identity.
     * @returns {Object} Exact child source passed to ordinary release inspection.
     */
    resolveManifestChildSource: function (configuration, manifestPack, selection) {
        if (!selection || typeof selection !== 'object' || Array.isArray(selection) ||
            !/^[A-Za-z0-9._-]+$/.test(selection.manifestSection || '') ||
            !/^[A-Za-z0-9._-]+$/.test(selection.manifestPack || '') ||
            !/^[A-Za-z0-9._-]+$/.test(manifestPack || '')) {
            throw this.createError('ERR_IMP_00003', 'Content-pack manifest selection requires exact parent and child identities');
        }
        const { manifestPack: parentPack, ...source } = selection;
        const repository = this.resolveRepositoryPath(source);
        const manifestPath = this.resolveContainedPath(repository, source.manifestPath, 'manifest');
        if (!fs.existsSync(manifestPath) || !fs.statSync(manifestPath).isFile()) {
            throw this.createError('ERR_IMP_00004', 'Content-pack parent manifest is unavailable');
        }
        const parent = { configuration, pack: { manifestPack: parentPack }, source };
        let document;
        try {
            document = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        } catch (_) {
            throw this.createError('ERR_IMP_00003', 'Content-pack parent manifest is invalid');
        }
        if (!document?.sections) throw this.createError('ERR_IMP_00003', 'Content-pack parent requires a selected manifest section');
        const manifest = this.resolveManifestSection(parent, document);
        this.validateManifestIdentity(parent, manifest, repository);
        if (!Array.isArray(manifest.includes) || manifest.includes.length > 256) {
            throw this.createError('ERR_IMP_00003', 'Content-pack composition is invalid');
        }
        const matches = manifest.includes.filter(include => include?.manifestPack === manifestPack);
        if (matches.length !== 1 || !matches[0].source || !['LOCAL_PROJECT', 'LOCAL_SIBLING'].includes(matches[0].source.type)) {
            throw this.createError('ERR_IMP_00003', 'Content-pack child source is missing, ambiguous or invalid');
        }
        return { ...matches[0].source };
    },

    /** Inspects and validates the available immutable pack release. */
    inspectRelease: function (context, traversal) {
        if (!context.enabled) {
            return { available: false };
        }
        try {
            let repositoryPath = this.resolveRepositoryPath(context.source);
            let manifestPath = this.resolveContainedPath(repositoryPath, context.source.manifestPath, 'manifest');
            if (!fs.existsSync(manifestPath)) return { available: false };
            traversal = traversal || { active: new Set(), releases: new Map() };
            let identity = fs.realpathSync(manifestPath) + '#' + (context.source.manifestSection || '');
            if (traversal.active.has(identity)) throw this.createError('ERR_IMP_00003', 'Content-pack composition contains a cycle');
            if (traversal.releases.has(identity)) {
                let cached = traversal.releases.get(identity);
                if (cached.manifest.pack !== this.resolveExpectedManifestPack(context, repositoryPath)) throw this.createError('ERR_IMP_00003', 'Included content-pack identity is incompatible');
                return cached;
            }
            if (traversal.releases.size + traversal.active.size >= 256) throw this.createError('ERR_IMP_00003', 'Content-pack composition exceeds its limit');
            traversal.active.add(identity);
            let manifestDocument = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
            let manifest = this.resolveManifestSection(context, manifestDocument);
            let fileRoot = manifestDocument.sections ? path.dirname(manifestPath) : repositoryPath;
            // Aggregate manifest paths are relative to their data directory. Existing explicit
            // source paths remain repository-relative overrides for nonstandard layouts.
            let contentPath = context.source.contentPath !== undefined
                ? this.resolveContainedPath(repositoryPath, context.source.contentPath, 'content')
                : this.resolveContainedPath(fileRoot, manifest.contentPath, 'content');
            if (!fs.existsSync(contentPath)) return { available: false };
            this.validateManifest(context, manifest, fileRoot, repositoryPath);
            Object.keys(manifest.generatedHashes).forEach(relativeFile => {
                let filePath = this.resolveContainedPath(fileRoot, relativeFile, 'generated file');
                this.resolveContainedPath(contentPath, path.relative(contentPath, filePath), 'generated file');
            });
            let checksum = this.createReleaseChecksum(manifest.generatedHashes);
            if (manifest.releaseChecksum && manifest.releaseChecksum !== checksum) {
                throw this.createError('ERR_IMP_00003', 'Content-pack release checksum validation failed');
            }
            let includes = manifest.includes || [];
            if (!Array.isArray(includes) || includes.length > 256) throw this.createError('ERR_IMP_00003', 'Content-pack composition is invalid');
            let children = includes.map(include => {
                if (!include || !include.source || !include.manifestPack) throw this.createError('ERR_IMP_00003', 'Content-pack composition source is incomplete');
                let child = this.inspectRelease({ enabled: true, configuration: context.configuration,
                    pack: { manifestPack: include.manifestPack }, source: include.source }, traversal);
                if (!child.available) throw this.createError('ERR_IMP_00004', 'Included content-pack release is unavailable');
                return child;
            });
            let release = {
                available: true,
                version: manifest.version,
                contractVersion: manifest.contractVersion,
                checksum: checksum,
                contentPath: contentPath,
                fileRoot: fileRoot,
                manifest: manifest,
                identity: identity,
                children: children
            };
            if (children.length) release.checksum = crypto.createHash('sha256').update(JSON.stringify({
                local: checksum, includes: children.map(child => ({ pack: child.manifest.pack,
                    version: child.version, checksum: child.checksum }))
            })).digest('hex');
            traversal.active.delete(identity);
            traversal.releases.set(identity, release);
            return release;
        } catch (error) {
            if (error && error.code && String(error.code).startsWith('ERR_IMP_')) throw error;
            throw this.createError('ERR_IMP_00003', 'Configured content-pack release is invalid');
        }
    },

    /** Resolves one configured content-pack section from the module-owned aggregate data manifest. */
    resolveManifestSection: function (context, manifestDocument) {
        if (!manifestDocument || !manifestDocument.sections) return manifestDocument;
        if (![0, 2].includes(manifestDocument.contractVersion) || typeof manifestDocument.sections !== 'object') {
            throw this.createError('ERR_IMP_00003', 'Aggregate data manifest contract is unsupported');
        }
        let sectionName = context.source.manifestSection;
        let section = sectionName && manifestDocument.sections[sectionName];
        if (!section || section.kind !== 'CONTENT_PACK') {
            throw this.createError('ERR_IMP_00003', 'Configured content-pack manifest section is unavailable');
        }
        return Object.assign({ contractVersion: manifestDocument.contractVersion }, section);
    },

    /** Resolves a bounded configured sibling repository path. */
    resolveRepositoryPath: function (source) {
        if (source.type === 'LOCAL_PROJECT') {
            let configuredPath = (NODICS.getEnvironmentPath && NODICS.getEnvironmentPath()) ||
                (NODICS.getNodicsEnv && NODICS.getNodicsEnv());
            if (!configuredPath) {
                throw this.createError('ERR_IMP_00003', 'Content-pack project path is unavailable');
            }
            return path.resolve(configuredPath);
        }
        if (source.type !== 'LOCAL_SIBLING') {
            throw this.createError('ERR_IMP_00003', 'Content-pack source type is unsupported');
        }
        let repositoryName = source.repositoryName;
        if (!/^[A-Za-z0-9._-]+$/.test(repositoryName || '')) {
            throw this.createError('ERR_IMP_00003', 'Content-pack repository name is invalid');
        }
        let nodicsHome = path.resolve(NODICS.getNodicsHome());
        let parentPath = path.dirname(nodicsHome);
        let parentPackage = path.join(parentPath, 'package.json');
        if (fs.existsSync(parentPackage) && JSON.parse(fs.readFileSync(parentPackage, 'utf8')).name === repositoryName) return parentPath;
        let repositoryPath = path.resolve(parentPath, repositoryName);
        if (path.dirname(repositoryPath) !== parentPath) {
            throw this.createError('ERR_IMP_00003', 'Content-pack repository escapes the configured workspace');
        }
        if (fs.existsSync(repositoryPath)) return repositoryPath;
        let loadedModule = NODICS.getRawModule && NODICS.getRawModule(repositoryName);
        if (loadedModule && loadedModule.path && fs.existsSync(loadedModule.path)) return loadedModule.path;
        return repositoryPath;
    },

    /** Resolves a contained source path without traversal. */
    resolveContainedPath: function (rootPath, relativePath, label) {
        if (!relativePath || path.isAbsolute(relativePath)) {
            throw this.createError('ERR_IMP_00003', 'Content-pack ' + label + ' path is invalid');
        }
        let resolved = path.resolve(rootPath, relativePath);
        if (resolved !== rootPath && !resolved.startsWith(rootPath + path.sep)) {
            throw this.createError('ERR_IMP_00003', 'Content-pack ' + label + ' path escapes its repository');
        }
        if (!isUnlinkedOwnedPath(rootPath, resolved)) {
            throw this.createError('ERR_IMP_00003', 'Content-pack ' + label + ' path escapes through a symlink');
        }
        return resolved;
    },

    /** Resolves the expected manifest pack identity for the configured source. */
    resolveExpectedManifestPack: function (context, repositoryPath) {
        if (/^[A-Za-z0-9._-]+$/.test(context.pack.manifestPack || '')) {
            return context.pack.manifestPack;
        }
        if (context.pack.manifestPack) {
            throw this.createError('ERR_IMP_00003', 'Content-pack manifest identity is invalid');
        }
        if (context.source.type !== 'LOCAL_PROJECT') {
            throw this.createError('ERR_IMP_00003', 'Content-pack manifest identity is not configured');
        }
        let packagePath = path.join(repositoryPath, 'package.json');
        if (!fs.existsSync(packagePath)) {
            throw this.createError('ERR_IMP_00003', 'Project content-pack package metadata is unavailable');
        }
        let packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
        if (!/^[A-Za-z0-9._-]+$/.test(packageJson.name || '')) {
            throw this.createError('ERR_IMP_00003', 'Project content-pack package identity is invalid');
        }
        return packageJson.name;
    },

    /** Validates manifest identity, contract, files, and hashes. */
    validateManifest: function (context, manifest, fileRoot, repositoryPath) {
        this.validateManifestIdentity(context, manifest, repositoryPath);
        Object.keys(manifest.generatedHashes).forEach(relativeFile => {
            let filePath = this.resolveContainedPath(fileRoot, relativeFile, 'generated file');
            if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
                throw this.createError('ERR_IMP_00003', 'Content-pack generated file is missing');
            }
            let actual = crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
            if (actual !== manifest.generatedHashes[relativeFile]) {
                throw this.createError('ERR_IMP_00003', 'Content-pack checksum validation failed');
            }
        });
    },

    /** Checks the exact selected manifest identity, supported version and declared payload shape. */
    validateManifestIdentity: function (context, manifest, repositoryPath) {
        // Detached legacy content packs supported contracts 0 and 1 before composition was available.
        const allowedVersions = context.configuration.allowedContractVersions;
        const admitted = allowedVersions === undefined ? [0, 1].includes(manifest?.contractVersion) :
            Array.isArray(allowedVersions) && allowedVersions.every(Number.isSafeInteger) && allowedVersions.includes(manifest?.contractVersion);
        let expectedManifestPack = this.resolveExpectedManifestPack(context, repositoryPath);
        if (!manifest || manifest.pack !== expectedManifestPack ||
            typeof manifest.version !== 'string' ||
            !admitted ||
            !manifest.generatedHashes ||
            typeof manifest.generatedHashes !== 'object' ||
            Array.isArray(manifest.generatedHashes) ||
            (!Object.keys(manifest.generatedHashes).length && !(Array.isArray(manifest.includes) && manifest.includes.length))) {
            throw this.createError('ERR_IMP_00003', 'Content-pack manifest is incompatible');
        }
    },

    /** Creates the deterministic aggregate release checksum. */
    createReleaseChecksum: function (generatedHashes) {
        let value = Object.keys(generatedHashes).sort()
            .map(fileName => fileName + ':' + generatedHashes[fileName]).join('|');
        return crypto.createHash('sha256').update(value).digest('hex');
    },

    /** Allocates a fresh import run beneath the deployment's existing server data authority. */
    createStagingRoot: function (directory, runId) {
        const invalid = () => this.createError('ERR_IMP_00003', 'Content-pack staging directory or run identity is invalid');
        if (typeof directory !== 'string' || !directory.trim() || path.win32.isAbsolute(directory) ||
            directory.includes('\\') || !dataWorkspace.isImportRunDirectoryName(runId)) throw invalid();
        const segments = directory.split('/').filter(name => name && name !== '.');
        if (segments.some(name => name === '..' || /[\x00-\x1f]/.test(name))) throw invalid();
        let directoryName;
        try { directoryName = dataWorkspace.dataDirectoryName(); } catch { throw invalid(); }
        const dataRoot = path.resolve(NODICS.getServerPath(), directoryName);
        fse.ensureDirSync(dataRoot);
        let parent = fs.realpathSync(dataRoot);
        const root = parent;
        for (const segment of segments) {
            const next = path.join(parent, segment);
            try {
                fs.mkdirSync(next, { mode: 0o700 });
            } catch (error) {
                if (error.code !== 'EEXIST') throw error;
            }
            parent = fs.realpathSync(next);
            if ((parent !== root && !parent.startsWith(root + path.sep)) || !fs.statSync(parent).isDirectory()) throw invalid();
        }
        const run = path.join(parent, runId);
        // A caller can clean up only a run directory that this operation created.
        try {
            fs.mkdirSync(run, { mode: 0o700 });
        } catch (error) {
            if (error.code === 'EEXIST') throw invalid();
            throw error;
        }
        return run;
    },

    /** Copies a validated immutable release into server-owned staging. */
    prepareStaging: function (context, release, runId) {
        const directory = context.configuration.stagingDirectory === undefined
            ? contentPackDefaults.stagingDirectory : context.configuration.stagingDirectory;
        const rootPath = this.createStagingRoot(directory, runId);
        // Header finalization resolves Media assets from the enclosing data release.
        let inputPath = path.join(rootPath, 'input', 'data', 'content-pack');
        let outputPath = path.join(rootPath, 'output');
        // Stage only the selected pack's declared bytes, never adjacent business data.
        // Recheck after inspection so a changed source cannot enter the importer.
        try {
            let visited = new Set();
            let staged = new Map();
            let stage = selected => {
                if (visited.has(selected.identity || selected)) return;
                visited.add(selected.identity || selected);
                (selected.children || []).forEach(stage);
                for (let [relativeFile, expectedHash] of Object.entries(selected.manifest.generatedHashes)) {
                    let sourcePath = this.resolveContainedPath(selected.fileRoot, relativeFile, 'staged file');
                    let relative = path.relative(selected.contentPath, sourcePath);
                    if (relative.split(path.sep)[0] === 'headers' &&
                        (path.dirname(relative) !== 'headers' || !/Headers?\.[^.]+$/.test(path.basename(relative)))) {
                        throw this.createError('ERR_IMP_00003', 'Content-pack header is not discoverable by the local importer');
                    }
                    let contentSource = this.resolveContainedPath(selected.contentPath, relative, 'staged file');
                    if (!fs.statSync(contentSource).isFile()) {
                        throw this.createError('ERR_IMP_00003', 'Content-pack staged file is not a regular file');
                    }
                    let bytes = fs.readFileSync(contentSource);
                    if (crypto.createHash('sha256').update(bytes).digest('hex') !== expectedHash) {
                        throw this.createError('ERR_IMP_00003', 'Content-pack changed before staging');
                    }
                    let destination = this.resolveContainedPath(inputPath, relative, 'staging destination');
                    if (staged.has(relative)) {
                        if (staged.get(relative) !== expectedHash) throw this.createError('ERR_IMP_00003', 'Content-pack composition has conflicting files');
                        continue;
                    }
                    staged.set(relative, expectedHash);
                    fse.ensureDirSync(path.dirname(destination));
                    fs.writeFileSync(destination, bytes, { flag: 'wx' });
                }
            };
            stage(release);
            if (![...staged.keys()].some(file => path.dirname(file) === 'headers' && /Headers?\.[^.]+$/.test(path.basename(file)))) {
                throw this.createError('ERR_IMP_00003', 'Content-pack has no discoverable import header');
            }
        } catch (error) {
            fse.removeSync(rootPath);
            throw error;
        }
        return { rootPath: rootPath, inputPath: inputPath, outputPath: outputPath };
    },

    /** Finds the installed release from authoritative import history. */
    findInstalledRelease: async function (tenant, packCode, availableRelease) {
        const model = SERVICE.DefaultImportRunHistoryService?.getImportRunService?.();
        if (!model?.get) throw this.createError('ERR_IMP_00003', 'Content-pack history is unavailable');
        const pageSize = CONFIG.get('defaultPageSize', tenant);
        const reader = { get: async request => {
            const page = await model.get(request);
            if (page?.code !== 'SUC_FIND_00000' || !Number.isSafeInteger(page.count)) {
                throw this.createError('ERR_IMP_00003', 'Content-pack history could not be confirmed');
            }
            return page;
        } };
        const rows = await readPartitionedGeneratedRows(reader, {
            tenant, query: { contentPackCode: packCode, status: 'COMPLETED' }, options: { skipItemCache: true }
        }, pageSize);
        if (rows.some(row => row.tenant !== tenant || !row.contentPackVersion || !row.contentPackChecksum)) {
            throw this.createError('ERR_IMP_00003', 'Content-pack history does not identify the selected release');
        }
        const exact = availableRelease?.available && rows.filter(row => row.contentPackVersion === availableRelease.version &&
            row.contentPackChecksum === availableRelease.checksum);
        return this.selectLatestInstalledRelease(exact?.length ? exact : rows);
    },

    /**
     * Selects the most recently completed release without depending on a
     * database adapter honoring model-level sort options.
     *
     * @param {Array<Object>} releases Completed content-pack import runs.
     * @returns {Object|undefined} Most recently completed release.
     */
    selectLatestInstalledRelease: function (releases) {
        return (releases || []).reduce((latest, release) => {
            if (!latest) return release;
            let releaseTime = new Date(
                release.finishedAt || release.startedAt || release.updateTime ||
                release.updated || release.creationTime || release.created || 0
            ).getTime();
            let latestTime = new Date(
                latest.finishedAt || latest.startedAt || latest.updateTime ||
                latest.updated || latest.creationTime || latest.created || 0
            ).getTime();
            return releaseTime > latestTime ? release : latest;
        }, undefined);
    },

    /** Enforces content-pack downgrade and checksum policy. */
    validateUpdatePolicy: function (context, release, installedRelease) {
        if (!installedRelease) return;
        let policy = context.pack.updatePolicy || {};
        if (this.isDevelopmentRelease(release.version)) return;
        let versionComparison = this.compareVersions(release.version, installedRelease.contentPackVersion);
        if (versionComparison < 0 && policy.allowDowngrade !== true) {
            throw this.createError('ERR_IMP_00003', 'Content-pack downgrade is not allowed');
        }
        if (versionComparison === 0 &&
            installedRelease.contentPackChecksum &&
            installedRelease.contentPackChecksum !== release.checksum &&
            policy.sameVersionContentChange !== 'ALLOW') {
            throw this.createError('ERR_IMP_00003', 'Content-pack release changed without a version change');
        }
    },

    /** Returns whether a content-pack release is the mutable pre-release development baseline. */
    isDevelopmentRelease: function (version) {
        return String(version || '') === '0.0.0';
    },

    /** Compares dotted numeric release versions. */
    compareVersions: function (left, right) {
        let leftParts = String(left || '').split('.').map(value => Number(value) || 0);
        let rightParts = String(right || '').split('.').map(value => Number(value) || 0);
        let size = Math.max(leftParts.length, rightParts.length);
        for (let index = 0; index < size; index++) {
            if ((leftParts[index] || 0) > (rightParts[index] || 0)) return 1;
            if ((leftParts[index] || 0) < (rightParts[index] || 0)) return -1;
        }
        return 0;
    },

    /** Builds the client-safe installation and availability response. */
    buildStatusData: function (context, availableRelease, installedRelease, activeRun) {
        let state = 'NOT_INSTALLED';
        if (!context.enabled) state = 'DISABLED';
        else if (activeRun) state = 'IMPORTING';
        else if (!availableRelease.available) state = 'SOURCE_UNAVAILABLE';
        else if (installedRelease) {
            let versionComparison = this.compareVersions(availableRelease.version, installedRelease.contentPackVersion);
            state = installedRelease.contentPackVersion === availableRelease.version &&
                installedRelease.contentPackChecksum === availableRelease.checksum ?
                'CURRENT' : versionComparison === 0 &&
                    !this.isDevelopmentRelease(availableRelease.version) &&
                    installedRelease.contentPackChecksum &&
                    installedRelease.contentPackChecksum !== availableRelease.checksum ?
                    'INVALID_RELEASE' : 'UPDATE_AVAILABLE';
        }
        let allowedOperations = [];
        if (context.enabled && availableRelease.available && !activeRun) {
            if (!installedRelease) allowedOperations.push('IMPORT');
            else if (state === 'UPDATE_AVAILABLE') allowedOperations.push('UPDATE');
        }
        return {
            code: context.code,
            enabled: context.enabled,
            state: state,
            available: availableRelease.available === true,
            installedVersion: installedRelease && installedRelease.contentPackVersion || null,
            availableVersion: availableRelease.version || null,
            runId: activeRun && activeRun.runId || installedRelease && installedRelease.runId || null,
            allowedOperations: allowedOperations,
            presentation: Object.assign({}, context.pack.presentation || {})
        };
    },

    /** Resolves and validates the route pack code. */
    resolvePackCode: function (request) {
        return request && (request.packCode ||
            request.httpRequest && request.httpRequest.params && request.httpRequest.params.packCode);
    },

    /** Uses the tenant supplied by the secured route or trusted caller and checks any authenticated tenant claim. */
    resolveTenant: function (request) {
        return resolveImportTenant(request);
    },

    /** Creates a process-local tenant and pack execution key. */
    createTenantPackKey: function (tenant, packCode) {
        return tenant + ':' + packCode;
    },

    /** Creates a unique content-pack import run identifier. */
    createRunId: function (packCode) {
        return 'contentPack_' + packCode + '_' + Date.now() + '_' +
            crypto.randomBytes(6).toString('hex');
    },

    /** Creates a stable sanitized import error. */
    createError: function (code, message) {
        if (typeof CLASSES !== 'undefined' && CLASSES.DataImportError) {
            return new CLASSES.DataImportError(code, message);
        }
        let error = new Error(message);
        error.code = code;
        return error;
    }
};
