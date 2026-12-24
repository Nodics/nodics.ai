/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/service/project/DefaultProjectDataManifestService
 * @description Validates project-owned release file checksums and refreshes declared development-baseline manifests without inventing application packs or release policy.
 * @layer service
 * @owner nTooling
 * @override A later active module can extend DefaultProjectDataManifestService through the service loader using the same artifact name.
 */
const crypto = require('node:crypto');
const { isUnlinkedOwnedPath } = require('../../../../nConfig/src/utils/utils');
const fs = require('node:fs');
const path = require('node:path');
const catalogue = require('../applicationBuilder/defaultApplicationBuilderCatalogueService');
const releasePolicy = require('../../../../nData/nImport/import/src/service/release/defaultDataReleaseService');

module.exports = {
    /** Identifies the editable source baseline used by data authors before the first production release. */
    isUnreleasedBaseline: function (version) {
        return version === '0.0.0';
    },

    /** Selects shipping package owners through the existing module catalogue. Historical fixtures are independent inputs. */
    shippingPackages: function (root) {
        return catalogue.collectPackages(root, root, []).filter(item =>
            !item.moduleRoot.split(/[\\/]/).some(part => ['test', 'tests', 'fixtures', '__fixtures__', 'docs'].includes(part)));
    },

    /** Reject authored release inputs that would disappear from the offline inventory. Empty owners need no manifest. */
    checkUnmanifestedSources: function (owner, releases) {
        const data = path.join(owner.path, 'data');
        if (!fs.existsSync(data)) return;
        if (!isUnlinkedOwnedPath(owner.path, data)) throw new Error('Uncontained data directory: ' + owner.name);
        for (const entry of fs.readdirSync(data, { withFileTypes: true })) {
            if (!/^(?:init|core|sample|docs)(?:-v\d+)?$/.test(entry.name)) continue;
            if (!entry.isDirectory() || releases.collectReleaseFiles(path.join(data, entry.name)).length)
                throw new Error('Missing data/manifest.json for ' + owner.name + '/' + entry.name);
        }
    },

    /** Use nImport's confined byte reader for preparation recipes and other inert inputs. Never evaluate their source. */
    checkContributionMembers: function (owner, releases, code, section) {
        const { sourceRoot, files } = section;
        const identity = owner.name + ':' + code;
        if (typeof sourceRoot !== 'string' || path.isAbsolute(sourceRoot) || sourceRoot.includes('\\') ||
            sourceRoot.split('/').some(part => !part || part === '.' || part === '..') ||
            !isUnlinkedOwnedPath(owner.path, path.join(owner.path, 'data', sourceRoot)) ||
            !files || typeof files !== 'object' || Array.isArray(files) || !Object.keys(files).length)
            throw new Error('Invalid source contribution: ' + identity);
        const snapshot = releases.contributionSourceSnapshot(owner, sourceRoot, Object.keys(files));
        for (const [member, bytes] of snapshot.files) {
            if (crypto.createHash('sha256').update(bytes).digest('hex') !== files[member])
                throw new Error('Source contribution checksum drift: ' + identity + '/' + member);
        }
    },

    /** Reuses the nImport owner in a detached source check without an installed CONFIG registry. */
    sourceReleaseReader: function () {
        const defaults = require('../../../../nData/nImport/import/config/properties').data.dataReleases;
        return Object.assign(Object.create(releasePolicy), { configuration: () => defaults });
    },

    /** Resolves the active recipe's exact source choice before comparing any projected or original payload bytes. */
    readPreparationPublicationPlan: function (moduleRoot, profileCode, releaseCode, location, preparationSelection) {
        const root = fs.realpathSync(moduleRoot);
        const metadata = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
        if (releaseCode.split(':')[0] !== metadata.name) throw new Error('Select the exact application release owner');
        const owner = { name: metadata.name, path: root, metaData: metadata };
        const releases = module.exports.sourceReleaseReader();
        const recipe = releases.readApplicationPreparationRecipe(owner, profileCode, { declarationOnly: true });
        if (!recipe) throw new Error('The active application recipe is unavailable');
        const references = recipe.referencePreparation || {};
        const declarations = location === 'prerequisites'
            ? (typeof preparationSelection === 'string' && Object.hasOwn(references, preparationSelection) && references[preparationSelection].prerequisites)
            : recipe.dataPackages;
        const sources = Array.isArray(declarations) ? declarations.filter(step => step.code === releaseCode) : [];
        if (sources.length !== 1) throw new Error('Select one exact publication source in the active owner recipe');
        const selection = sources[0].publicationSource;
        const manifest = releases.readAggregateManifest(owner, path.join(root, 'data/manifest.json'));
        return selection === true
            ? releases.readSealedSampleSection(owner, manifest, releaseCode.split(':')[1], ['DATA_RELEASE'])
            : releases.readSealedSampleSection(owner, manifest, selection, ['SOURCE_CONTRIBUTION']);
    },

    /** Enumerate eligible Sample sections for one receiver without deriving authorization or installing data. */
    sampleSections: function (moduleRoot, target) {
        const root = fs.realpathSync(moduleRoot);
        const metaData = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
        const manifest = this.sourceReleaseReader().readAggregateManifest(
            { path: root, name: metaData.name, metaData }, path.join(root, 'data/manifest.json'));
        return Object.entries(manifest.sections).filter(([, section]) =>
            section.kind === 'DATA_RELEASE' && this.matchesSample(section, target)).map(([code]) => code);
    },

    /** Check the same scope on discovery and again on the checksum-verified release before reading records. */
    matchesSample: function (release, { destinationRole, owningDomain, environmentClass, installer }) {
        return release.dataType === 'sample' && release.selectionPolicy === 'EXPLICIT' &&
            release.destinationRole === destinationRole && release.owningDomain === owningDomain &&
            release.installer === installer && Array.isArray(release.environmentScope) &&
            release.environmentScope.some(code => code === 'ALL' || code === environmentClass);
    },

    /** Read verified release inputs. With a schema selection, inspect only records bound by enabled headers. */
    readReleasePayloads: function (moduleRoot, sectionCode, schemas, sampleTarget) {
        const root = fs.realpathSync(moduleRoot), metadata = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
        const releases = module.exports.sourceReleaseReader();
        const raw = { name: metadata.name, path: root, metaData: metadata }, manifestPath = path.join(root, 'data/manifest.json');
        const manifest = releases.readAggregateManifest(raw, manifestPath), section = manifest?.sections[sectionCode];
        if (section?.kind !== 'DATA_RELEASE') throw new Error('Select an existing owner data release');
        const release = releases.inspectSourceManifest(raw, manifestPath, section, sectionCode);
        if (sampleTarget && !module.exports.matchesSample(release, sampleTarget))
            throw new Error('Sample release no longer matches the selected receiver');
        const reader = require('../quality/defaultDesignPrincipleAuditService');
        const records = {}, headers = [];
        const read = file => reader.readPropertySource(path.join(root, 'data', file), root);
        if (schemas) {
            for (const file of release.declaredFiles) {
                if (!file.includes('/headers/') || !/\.(?:js|json)$/.test(file)) continue;
                for (const group of Object.values(read(file))) {
                    for (const { options } of Object.values(group)) {
                        if (options?.enabled === true && schemas.includes(options.schemaName)) headers.push(options);
                    }
                }
            }
        }
        for (const file of release.declaredFiles) {
            if (!file.includes('/records/') || !/\.(?:js|json)$/.test(file)) continue;
            if (schemas && !headers.some(item => item.dataFilePrefix === path.parse(file).name)) continue;
            records[file] = read(file);
        }
        const after = releases.inspectSourceManifest(raw, manifestPath, section, sectionCode);
        if (after.checksum !== release.checksum) throw new Error('Release source changed during inspection');
        return schemas ? { release, records, headers } : { release, records };
    },

    /** Checks an explicitly selected unreleased source tree without changing manifests or runtime authority.
     * @param {Object} options projectRoot selects the baseline; dependencyRoots resolve exact external prerequisites.
     * @returns {Object} Checked owner/section inventory. Throws on stale pins, hashes, non-v001 paths or retained roots.
     * @override Preserve canonical validation, test isolation and read-only execution; generic release versions are unaffected.
     */
    validateUnreleasedBaseline: function ({ projectRoot, dependencyRoots = [] }) {
        if (typeof projectRoot !== 'string' || !Array.isArray(dependencyRoots))
            throw new Error('Explicit baseline projectRoot and dependencyRoots required');
        const selectedRoot = fs.realpathSync(projectRoot);
        const roots = [...new Set([selectedRoot, ...dependencyRoots.map(root => fs.realpathSync(root))])];
        const releases = module.exports.sourceReleaseReader();
        const documentation = require('../defaultApplicationDocumentationContractService');
        const owners = new Map(), checked = [], descriptors = new Map(), candidates = new Map();
        const inspect = ({ owner, manifestPath, section, code }) => {
            return releases.inspectSourceManifest(owner, manifestPath, section, code);
        };
        for (const root of roots) {
            for (const item of this.shippingPackages(root)) {
                const owner = { name: item.name, index: item.index, path: path.resolve(root, item.moduleRoot) };
                const manifestPath = path.join(owner.path, 'data/manifest.json');
                const selected = root === selectedRoot;
                if (!fs.existsSync(manifestPath)) {
                    if (selected) this.checkUnmanifestedSources(owner, releases);
                    continue;
                }
                if (owners.has(owner.name) && owners.get(owner.name).path !== owner.path)
                    throw new Error('Ambiguous baseline owner: ' + owner.name);
                owners.set(owner.name, owner);
                const manifest = releases.readAggregateManifest(owner, manifestPath);
                if (selected && Object.hasOwn(manifest, 'retainedRoots'))
                    throw new Error('Unreleased baseline must not retain superseded roots: ' + owner.name);
                if (selected) {
                    const declared = new Set(Object.values(manifest.sections).flatMap(section =>
                        [...Object.keys(section.files || {}), ...Object.keys(section.generatedHashes || {})]));
                    for (const entry of fs.readdirSync(path.dirname(manifestPath), { withFileTypes: true })) {
                        if (entry.isDirectory() && /-v\d+$/.test(entry.name) && !/-v001$/.test(entry.name))
                            throw new Error('Unreleased baseline requires owner-specific v001: ' + owner.name + '/' + entry.name);
                        if (entry.isDirectory() && /-v001$/.test(entry.name)) {
                            for (const file of releases.collectReleaseFiles(path.join(path.dirname(manifestPath), entry.name))) {
                                if (file !== 'release.descriptor.json' && !declared.has(entry.name + '/' + file))
                                    throw new Error('Unselected baseline payload: ' + owner.name + '/' + entry.name + '/' + file);
                            }
                        }
                    }
                }
                for (const [code, section] of Object.entries(manifest.sections)) {
                    if (selected && ['DATA_RELEASE', 'CONTENT_PACK'].includes(section.kind)) {
                        const paths = [section.sourceRoot, section.contentPath, ...Object.keys(section.files || {}), ...Object.keys(section.generatedHashes || {})].filter(Boolean);
                        if (paths.some(value => !/^[A-Za-z][A-Za-z0-9_-]*-v001(?:\/|$)/.test(value)))
                            throw new Error('Unreleased baseline section selects non-v001 source: ' + owner.name + ':' + code);
                    }
                    if (section.kind === 'DATA_RELEASE') {
                        const candidate = { owner, manifestPath, section, code };
                        candidates.set(owner.name + ':' + code, candidate);
                        if (selected) {
                            const descriptor = inspect(candidate);
                            descriptors.set(descriptor.releaseCode, descriptor);
                        }
                    } else if (selected && section.kind === 'CONTENT_PACK') {
                        documentation.validateDataRelease(owner.path, code);
                    } else if (selected && section.kind === 'SOURCE_CONTRIBUTION') {
                        this.checkContributionMembers(owner, releases, code, section);
                    } else if (selected) {
                        throw new Error('Unsupported baseline section: ' + owner.name + ':' + code);
                    }
                    if (selected) checked.push({ module: owner.name, section: code, kind: section.kind, version: section.version });
                }
            }
        }
        if (!checked.length) throw new Error('No shipping baseline manifests found');
        for (const descriptor of descriptors.values()) {
            for (const reference of descriptor.prerequisites) {
                const key = reference.moduleName + ':' + reference.sectionCode;
                if (!descriptors.has(key) && candidates.has(key)) descriptors.set(key, inspect(candidates.get(key)));
                const target = descriptors.get(key);
                if (!target || target.version !== reference.version || target.checksum !== reference.checksum)
                    throw new Error('Baseline prerequisite drift: ' + descriptor.releaseCode + ' -> ' + reference.moduleName + ':' + reference.sectionCode);
            }
        }
        return { projectRoot: selectedRoot, effects: false, sections: checked };
    },
    /** Checks a supplied counted owner snapshot and reviewed reference-only changes without writes or invented allocations. This is not runtime authority or import qualification. @param {Object} options Inert inventory and changes. @returns {Object} Redacted preflight with mandatory live-revalidation gate. */
    preflightReferenceChanges: function ({ inventory, changes }) {
        const fail = () => {
            throw new Error(
                'Reference changes require a complete consistent owner snapshot and reviewed revisions',
            );
        };
        const code = (value) =>
            typeof value === 'string' && /^[A-Za-z0-9_.:-]{1,192}$/.test(value);
        if (
            !inventory ||
            !code(inventory.moduleName) ||
            !code(inventory.schemaName) ||
            !code(inventory.tenantCode) ||
            !Array.isArray(inventory.items) ||
            inventory.items.length > 10000 ||
            !Number.isSafeInteger(inventory.count) ||
            inventory.count !== inventory.items.length ||
            !Array.isArray(changes) ||
            changes.length > 10000
        )
            fail();
        const seen = new Map();
        for (const item of inventory.items) {
            if (
                !item ||
                !code(item.code) ||
                seen.has(item.code) ||
                !Number.isSafeInteger(item.revision) ||
                item.revision < 0
            )
                fail();
            seen.set(item.code, item);
        }
        const selected = new Set();
        const plan = changes.map((change) => {
            if (
                !change ||
                Object.keys(change).sort().join(',') !==
                    'code,enterpriseRef,revision' ||
                selected.has(change.code)
            )
                fail();
            const item = seen.get(change.code),
                ref = change.enterpriseRef;
            if (
                !item ||
                change.revision !== item.revision ||
                !ref ||
                Object.keys(ref).sort().join(',') !==
                    'code,moduleName,schemaName' ||
                ref.moduleName !== 'profile' ||
                ref.schemaName !== 'enterprise' ||
                !code(ref.code)
            )
                fail();
            selected.add(change.code);
            return {
                sourceRef: {
                    moduleName: inventory.moduleName,
                    schemaName: inventory.schemaName,
                    code: item.code,
                },
                revision: item.revision,
                enterpriseRef: {
                    moduleName: 'profile',
                    schemaName: 'enterprise',
                    code: ref.code,
                },
            };
        });
        return {
            effects: false,
            requiresLiveRevalidation: true,
            requiresBusinessApproval: true,
            inventoryCount: seen.size,
            changes: plan,
        };
    },
    /** Plans a successor from an authored new root while preserving the old tree and exact section identity. Does not write files. */
    planForwardRelease: function ({
        dataRoot,
        manifest,
        sectionCode,
        sourceRoot,
        version,
        retentionScope,
    }) {
        const proposed = JSON.parse(JSON.stringify(manifest));
        if (retentionScope !== undefined && retentionScope !== 'SECTIONS')
            throw new Error('Unsupported forward release retention scope');
        if (
            proposed.contractVersion !== 2 ||
            !proposed.module ||
            !proposed.sections
        )
            throw new Error(
                'Forward release requires a contractVersion 2 manifest',
            );
        releasePolicy.validateRetainedRoots(dataRoot, proposed);
        const previous = proposed.sections[sectionCode];
        if (
            !previous ||
            previous.kind !== 'DATA_RELEASE' ||
            !previous.sourceRoot ||
            !previous.files ||
            !/^\d+\.\d+\.\d+$/.test(previous.version || '') ||
            !/^\d+\.\d+\.\d+$/.test(version || '') ||
            releasePolicy.compareVersions(version, previous.version) <= 0 ||
            sourceRoot === previous.sourceRoot ||
            !new RegExp('^' + previous.dataType + '-v\\d{3}$').test(
                sourceRoot,
            ) ||
            releasePolicy.releaseSequence({ sourceRoot }) <=
                releasePolicy.releaseSequence(previous)
        ) {
            throw new Error(
                'Forward release requires a newer version and source sequence for an existing DATA_RELEASE',
            );
        }
        if (
            Object.entries(proposed.sections).some(
                ([code, section]) =>
                    code !== sectionCode &&
                    section &&
                    section.sourceRoot === sourceRoot,
            )
        ) {
            throw new Error(
                'Forward release source conflicts with another active section',
            );
        }
        const retainedFiles = releasePolicy.sourceRootFiles(
            dataRoot,
            previous.sourceRoot,
        );
        if (
            !Object.keys(previous.files).length ||
            Object.entries(previous.files).some(
                ([file, hash]) => retainedFiles[file] !== hash,
            )
        ) {
            throw new Error(
                'Immutable release content changed; restore original bytes before a forward release',
            );
        }
        if (proposed.retainedRoots && proposed.retainedRoots[sourceRoot])
            throw new Error('Forward release source is already retained');
        const files = Object.fromEntries(
            Object.entries(
                releasePolicy.sourceRootFiles(dataRoot, sourceRoot),
            ).filter(
                ([file]) => file !== sourceRoot + '/release.descriptor.json',
            ),
        );
        if (!Object.keys(files).length)
            throw new Error('Forward release payload is empty');
        const retained =
            proposed.retainedRoots &&
            proposed.retainedRoots[previous.sourceRoot];
        if (retained && retained.scope !== retentionScope)
            throw new Error(
                'Forward release cannot change an existing retention scope',
            );
        proposed.retainedRoots = {
            ...proposed.retainedRoots,
            [previous.sourceRoot]: {
                ...(retentionScope ? { scope: retentionScope } : {}),
                files:
                    retentionScope === 'SECTIONS'
                        ? { ...(retained && retained.files), ...previous.files }
                        : retainedFiles,
                sections: {
                    ...(retained && retained.sections),
                    [sectionCode]: previous,
                },
            },
        };
        proposed.sections[sectionCode] = {
            ...previous,
            sourceRoot,
            version,
            files,
        };
        releasePolicy.validateRetainedRoots(dataRoot, proposed);
        return proposed;
    },

    /** Plans checksum changes using declared manifests and the existing package inventory. @param {Object} options Project/module coordinates. @returns {Object[]} Planned updates. */
    plan: function (options = {}) {
        const projectRoot = fs.realpathSync(
            path.resolve(options.projectRoot || process.cwd()),
        );
        const project = JSON.parse(
            fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'),
        );
        const generatedProject = project.nodics?.kind === 'project' &&
            typeof project.groupName === 'string' && project.groupName.trim().length > 0;
        if (!generatedProject && project.nodics?.kind !== 'application')
            throw new Error(
                'Select a customer application project for manifest generation',
            );
        const packages = this.shippingPackages(projectRoot)
            .filter(
                (item) =>
                    !options.module ||
                    item.name === options.module ||
                    item.moduleRoot === options.module,
            );
        if (options.module && !packages.length)
            throw new Error(
                'Selected project module is unavailable: ' + options.module,
            );
        const updates = [], credentialFindings = [];
        for (const owner of packages) {
            const moduleRoot = path.resolve(projectRoot, owner.moduleRoot);
            const dataRoot = path.join(moduleRoot, 'data');
            const manifestPath = path.join(dataRoot, 'manifest.json');
            if (!fs.existsSync(manifestPath)) continue;
            const canonicalModuleRoot = fs.realpathSync(moduleRoot);
            const canonicalDataRoot = fs.realpathSync(dataRoot);
            const canonicalManifestPath = fs.realpathSync(manifestPath);
            if (
                !(
                    canonicalModuleRoot === projectRoot ||
                    canonicalModuleRoot.startsWith(projectRoot + path.sep)
                ) ||
                !isUnlinkedOwnedPath(canonicalModuleRoot, manifestPath) ||
                !canonicalDataRoot.startsWith(canonicalModuleRoot + path.sep) ||
                canonicalManifestPath !==
                    path.join(canonicalDataRoot, 'manifest.json') ||
                !fs.statSync(canonicalManifestPath).isFile()
            ) {
                throw new Error(
                    'Project data manifest is outside its owning project module',
                );
            }
            const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
            if (
                manifest.contractVersion !== 2 ||
                manifest.module !== owner.name ||
                !manifest.sections ||
                typeof manifest.sections !== 'object' ||
                Array.isArray(manifest.sections)
            ) {
                throw new Error(
                    'Project data manifest must declare its module and contractVersion 2: ' +
                        owner.name,
                );
            }
            require('../quality/defaultDesignPrincipleAuditService').auditPortableCredentialSources(credentialFindings, projectRoot, canonicalDataRoot, manifest);
            const changes = [];
            releasePolicy.validateRetainedRoots(dataRoot, manifest);
            for (const [sectionCode, section] of Object.entries(
                manifest.sections,
            )) {
                if (
                    !section ||
                    typeof section !== 'object' ||
                    Array.isArray(section)
                )
                    throw new Error(
                        'Manifest section must be an object: ' + sectionCode,
                    );
                if (section.kind !== 'DATA_RELEASE') continue;
                if (
                    !section.files ||
                    typeof section.files !== 'object' ||
                    Array.isArray(section.files)
                )
                    throw new Error(
                        'Release files must be a declared checksum map: ' +
                            sectionCode,
                    );
                for (const [relative, expected] of Object.entries(
                    section.files,
                )) {
                    if (
                        path.isAbsolute(relative) ||
                        relative.split(/[\\/]/).some((part) => part === '..')
                    )
                        throw new Error(
                            'Release file path leaves the owning data module',
                        );
                    const file = fs.realpathSync(
                        path.resolve(dataRoot, relative),
                    );
                    if (
                        !isUnlinkedOwnedPath(canonicalDataRoot, path.resolve(dataRoot, relative)) ||
                        !file.startsWith(canonicalDataRoot + path.sep) ||
                        !fs.statSync(file).isFile()
                    )
                        throw new Error(
                            'Release file is outside its owning data module',
                        );
                    const actual = crypto
                        .createHash('sha256')
                        .update(fs.readFileSync(file))
                        .digest('hex');
                    if (actual === expected) continue;
                    if (!module.exports.isUnreleasedBaseline(section.version))
                        throw new Error(
                            'Immutable release content changed: ' +
                                owner.name +
                                ':' +
                                sectionCode +
                                '. Create a new release instead of rewriting its checksum.',
                        );
                    section.files[relative] = actual;
                    changes.push({ section: sectionCode, file: relative });
                }
            }
            updates.push({
                module: owner.name,
                manifestPath,
                manifest,
                changes,
            });
        }
        if (credentialFindings.length) throw new Error(credentialFindings.join('\n'));
        if (!updates.length)
            throw new Error(
                'No declared project data manifests found in the selected scope',
            );
        return updates;
    },

    /** Validates the full plan before writing any draft checksum changes. @param {Object} options Project/module/check choices. @returns {Object[]} Safe summary. */
    run: function (options = {}) {
        const updates = this.plan(options);
        if (options.check && updates.some((update) => update.changes.length))
            throw new Error('Development manifest checksums require refresh');
        if (!options.check)
            for (const update of updates) {
                if (!update.changes.length) continue;
                fs.writeFileSync(
                    update.manifestPath,
                    JSON.stringify(update.manifest, null, 2) + '\n',
                );
            }
        return updates.map((update) => ({
            module: update.module,
            changedFiles: update.changes.length,
        }));
    },

    /**
     * Bind the single original CMS documentation pack during creation of a named project.
     * Verify all original members before editing owner fields. Leave author attribution and assets intact.
     * @param {string} projectRoot Selected project checkout.
     * @param {string} previous Explicit source package name.
     * @returns {Object[]} Summary of the generated project changes.
     */
    bindProjectDocumentation: function (projectRoot, previous) {
        const root = fs.realpathSync(projectRoot);
        const project = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
        const docs = require('../defaultApplicationDocumentationContractService');
        const content = require('../../../../nData/nImport/import/src/service/contentPack/defaultContentPackService');
        const member = relative => {
            const file = docs.containedPath(root, 'data/' + relative, 'Project documentation');
            const stat = fs.statSync(file);
            if (!isUnlinkedOwnedPath(root, file) || !stat.isFile() || stat.nlink !== 1)
                throw new Error('Expected a project-owned documentation source');
            return file;
        };
        const file = member('manifest.json');
        const original = fs.readFileSync(file, 'utf8');
        const manifest = JSON.parse(original);
        const section = manifest.sections?.documentation;
        if (project.nodics?.kind !== 'application' || manifest.contractVersion !== 2 ||
            ![previous, project.name].every(name => typeof name === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(name)) ||
            previous === project.name || manifest.module !== previous || section?.pack !== previous ||
            Object.keys(manifest.sections).length !== 1 || section.kind !== 'CONTENT_PACK' ||
            section.sourceMode !== 'cms-records' || section.contentPath !== 'docs-v001' ||
            !this.isUnreleasedBaseline(section.version))
            throw new Error('Expected one original starter documentation release');
        docs.validateDataRelease(root);
        const source = { manifest: section, fileRoot: path.dirname(file) };
        const changes = [];
        for (const [suffix, key] of [['Product', 'ownerFunctionalModule'], ['PageMetadata', 'ownerFunctionalModule'],
            ['Media', 'ownerReference']]) {
            const rows = content.documentationRecords(source, suffix);
            if (!rows.length || (suffix === 'Product' && rows.length !== 1) ||
                rows.some(row => row[key] !== previous || (suffix === 'Media' && row.ownerType !== 'DOCUMENTATION')))
                throw new Error('Expected exact documentation ownership for ' + suffix);
            const relative = Object.keys(section.generatedHashes).find(name =>
                path.posix.dirname(name) === 'docs-v001/records/documentation' && name.endsWith(suffix + 'Data.js'));
            const target = member(relative);
            const before = fs.readFileSync(target, 'utf8');
            if (docs.sha256(before) !== section.generatedHashes[relative]) throw new Error('Changed documentation record');
            const start = before.indexOf('{', before.indexOf('module.exports'));
            const records = JSON.parse(before.slice(start, before.lastIndexOf(';')));
            for (const row of Object.values(records)) row[key] = project.name;
            const after = before.slice(0, start) + JSON.stringify(records, null, 2) + before.slice(before.lastIndexOf(';'));
            changes.push({ target, before, after });
            section.generatedHashes[relative] = docs.sha256(after);
        }
        section.pack = manifest.module = project.name;
        section.releaseChecksum = docs.releaseChecksum(section.generatedHashes);
        changes.push({ target: file, before: original, after: JSON.stringify(manifest, null, 2) + '\n' });
        const written = [];
        try {
            for (const change of changes) {
                if (fs.readFileSync(change.target, 'utf8') !== change.before) throw new Error('Documentation changed during binding');
                written.push(change);
                fs.writeFileSync(change.target, change.after);
            }
            docs.validateDataRelease(root);
        } catch (error) {
            for (const change of written.reverse()) fs.writeFileSync(change.target, change.before);
            throw error;
        }
        return [{ module: project.name, changedFiles: changes.length }];
    },

    /** Runs the generic project manifest command. @param {string[]} args CLI arguments. @returns {Object[]} Summary. */
    runCli: function (args = process.argv.slice(2)) {
        const value = (name) =>
            (
                args.find((argument) =>
                    argument.startsWith('--' + name + '='),
                ) || ''
            ).slice(name.length + 3);
        const projectRoot = value('project') || process.env.NODICS_PROJECT_ROOT || process.cwd();
        if (args.some(argument => argument.startsWith('--bind-documentation-from'))) {
            if (args.length !== 1 || !value('bind-documentation-from'))
                throw new Error('Documentation binding requires one explicit source and a separate generation command');
            return this.bindProjectDocumentation(projectRoot, value('bind-documentation-from'));
        }
        return this.run({
            projectRoot,
            module: value('module'),
            check: args.includes('--check'),
        });
    },
};

if (require.main === module) {
    try {
        console.log(JSON.stringify(module.exports.runCli(), null, 2));
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
