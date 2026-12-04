/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/bin/generate-data-release-manifests
 * @description Generates manifests for discovered data owners and requires an exact separately authored source before planning a successor.
 * @layer module
 * @owner nTooling
 * @override Supply existing owner release data and request each version through the manifest command.
 */
/** Generates conventional source manifests. Historical changes require a distinct successor source and the owning release planner. */
const fs = require('node:fs');
const path = require('node:path');
const project = require('../src/service/project/defaultProjectDataManifestService');
const releases = project.sourceReleaseReader();
const root = fs.realpathSync(path.resolve(__dirname, '../../../..'));
const types = ['init', 'core', 'sample'];
const requests = new Map();
for (let index = 2; index < process.argv.length; index++) {
    const argument = process.argv[index];
    const match = argument === '--release' && /^([A-Za-z][A-Za-z0-9_.-]{0,127}):(init|core|sample)=(\d+\.\d+\.\d+)$/.exec(process.argv[++index] || '');
    if (!match || requests.has(match[1] + ':' + match[2]))
        throw new Error('Use one --release <module>:<init|core|sample>=<major.minor.patch> per requested owner and type');
    requests.set(match[1] + ':' + match[2], match[3]);
}

/** Compares declared members independent of insertion order. */
function sameFileMap(left, right) {
    return Object.keys(left || {}).length === Object.keys(right).length &&
        Object.entries(right).every(([name, checksum]) => left?.[name] === checksum);
}

/** Selects an unambiguous previous section and a separately authored successor; the owner validates both source trees. */
function planRequestedRelease(dataRoot, manifest, dataType, roots, version) {
    const sections = Object.entries(manifest.sections).filter(([, section]) =>
        section.kind === 'DATA_RELEASE' && section.dataType === dataType);
    if (sections.length !== 1) throw new Error('Select the exact section with planForwardRelease for this owner and data type');
    const [sectionCode, previous] = sections[0];
    if (version === previous.version) return manifest;
    const candidates = roots.filter(item => releases.releaseSequence(item) > releases.releaseSequence(previous) &&
        !manifest.retainedRoots?.[item.sourceRoot] && !Object.values(manifest.sections).some(section => section.sourceRoot === item.sourceRoot));
    if (candidates.length !== 1) throw new Error('Author one distinct successor source tree or select its exact path with planForwardRelease');
    return project.planForwardRelease({ dataRoot, manifest, sectionCode, sourceRoot: candidates[0].sourceRoot, version });
}

const changes = [];
for (const owner of project.shippingPackages(root)) {
    const moduleRoot = path.resolve(root, owner.moduleRoot);
    const dataRoot = path.join(moduleRoot, 'data');
    const dataStat = fs.lstatSync(dataRoot, { throwIfNoEntry: false });
    if (!dataStat) continue;
    if (!dataStat.isDirectory()) throw new Error('Data must be a physical directory of the selected owner');
    const manifestPath = path.join(dataRoot, 'manifest.json');
    const manifestStat = fs.lstatSync(manifestPath, { throwIfNoEntry: false });
    if (manifestStat && !manifestStat.isFile()) throw new Error('Data manifest must be a regular owner file');
    let manifest = releases.readAggregateManifest({ name: owner.name, path: moduleRoot }, manifestPath) ||
        { contractVersion: 2, module: owner.name, sections: {} };
    let changed = false;
    for (const dataType of types) {
        const roots = releases.releaseRootsForDataType(dataRoot, dataType);
        const key = owner.name + ':' + dataType;
        if (requests.has(key)) {
            const proposed = planRequestedRelease(dataRoot, manifest, dataType, roots, requests.get(key));
            changed ||= proposed !== manifest;
            manifest = proposed;
            requests.delete(key);
        }
        const retained = releases.validateRetainedRoots(dataRoot, manifest);
        for (const { sectionCode, sourceRoot } of roots) {
            if (retained.has(sourceRoot)) continue;
            const existing = manifest.sections[sectionCode];
            const others = Object.entries(manifest.sections).filter(([code]) => code !== sectionCode).map(([, section]) => section);
            if (!existing && others.some(section => section.kind === 'CONTENT_PACK' && section.contentPath?.split('/')[0] === sourceRoot)) continue;
            if (existing && (existing.kind !== 'DATA_RELEASE' || existing.dataType !== dataType ||
                (existing.sourceRoot !== undefined && existing.sourceRoot !== sourceRoot))) continue;
            const claimed = new Set(others.filter(section => section.kind === 'DATA_RELEASE' && section.dataType === dataType)
                .flatMap(section => Object.keys(section.files || {})));
            const files = Object.fromEntries(Object.entries(releases.sourceRootFiles(dataRoot, sourceRoot))
                .filter(([name]) => name !== sourceRoot + '/release.descriptor.json' && !claimed.has(name)));
            if (existing && sameFileMap(existing.files, files)) continue;
            if (existing && existing.version !== '0.0.0') throw new Error('Restore immutable release bytes before planning a successor: ' + key);
            if (!Object.keys(files).length) {
                if (existing) throw new Error('Declared release has no remaining source files: ' + key);
                continue;
            }
            manifest.sections[sectionCode] = existing ? { ...existing, files } : {
                kind: 'DATA_RELEASE', dataType, sourceRoot, version: '0.0.0',
                description: (owner.nodics.displayName || owner.name) + ' ' + dataType + ' data', files
            };
            changed = true;
        }
    }
    if (changed) {
        manifest.contractVersion = 2;
        changes.push({ manifestPath, manifest });
    }
}
if (requests.size) throw new Error('The requested release owner or source data is unavailable');
for (const { manifestPath, manifest } of changes) fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 4) + '\n');
console.log('Generated data release manifests: ' + changes.length);
