/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @override Extend the owner’s test scenarios with project-specific cases and retain the existing assertions.
 * @module nodics.docs/test/fixtures/releaseZeroLibraryReview/history @description Reconstructs historical CMS manifest sections from owner fixtures and hash-qualified source members for release compatibility checks. @owner nodics.docs @layer test */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const framework = fileURLToPath(new URL('../../../..', import.meta.url));
const manifestPlan = require('./manifest-changes.json');
const shipping = require('./shipping-baseline.json');
const archive = 'test/fixtures/preproductionDocumentationReview';
const contract = require('../../../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService');

import exactMember from './exactMember.cjs';
export { exactMember };

export function readHistoricalManifest(owner) {
    return JSON.parse(fs.readFileSync(path.join(owner, archive, 'manifest.json'), 'utf8'));
}

export function copyMember(root, file, checksum) {
    const destination = path.join(root, file);
    const parts = file.split('/data/');
    const sources = [path.join(framework, file)];
    if (checksum && manifestPlan.payloadFiles[file] === checksum) sources.push(path.join(framework, 'nodics.docs/test/fixtures/releaseZeroLibraryReview/payload', file));
    if (parts.length === 2) sources.push(path.join(framework, parts[0], archive, parts[1]));
    if (fs.existsSync(destination)) {
        if (checksum) assert.equal(contract.sha256(fs.readFileSync(destination)), checksum, file);
        return;
    }
    for (const candidate of sources) {
        const member = exactMember(candidate, checksum);
        if (member) {
            fs.mkdirSync(path.dirname(destination), { recursive: true });
            fs.writeFileSync(destination, member);
            return;
        }
    }
    assert.fail('Missing exact reviewed member: ' + file);
}

export function prepareReview(root, shippingOnly, { beforeInlineDocumentation = false, consolidated = false, currentSources = false, beforeImageReview = false, beforeRuntimeStorage = false, beforeProfileAccess = false, beforeProjectCommands = false, beforeSenderReview = false, beforeSourceDepth = false } = {}) {
    assert.ok(!currentSources || (shippingOnly && !consolidated && !beforeInlineDocumentation));
    assert.ok(!consolidated || (shippingOnly && !beforeInlineDocumentation));
    assert.ok(!beforeInlineDocumentation || shippingOnly);
    const previousMembers = require('./documented-release-zero-members.json');
    copyMember(root, 'package.json');
    const owners = [...manifestPlan.owners, ...shipping.separateOwners.map(manifest => ({ manifest, reviewSections: [] }))];
    for (const { manifest, reviewSections } of owners) {
        const containing = path.dirname(manifest);
        const owner = path.join(framework, path.dirname(containing));
        const current = JSON.parse(fs.readFileSync(path.join(framework, manifest)));
        const envelope = shippingOnly ? current : readHistoricalManifest(owner);
        const sections = Object.fromEntries(Object.entries(envelope.sections)
            .filter(([, section]) => section.kind === 'CONTENT_PACK'));
        const inventory = require('./circaInventoryBeforeConsolidation/selection.json');
        if (shippingOnly && !currentSources && manifest === inventory.manifest) {
            const prior = path.join(owner, 'test/fixtures/preOwnerSettingsInventory/manifest.json');
            const selected = JSON.parse(fs.readFileSync(prior)).sections[inventory.section];
            sections[inventory.section] = selected;
            assert.equal(selected.releaseChecksum, inventory.currentSectionChecksum);
            if (!consolidated) {
                for (const [file, receipt] of Object.entries(inventory.members)) {
                    const relative = path.relative(containing, file);
                    assert.equal(selected.generatedHashes[relative], receipt.currentSha256);
                    selected.generatedHashes[relative] = receipt.originalSha256;
                }
                selected.releaseChecksum = contract.releaseChecksum(selected.generatedHashes);
                assert.equal(selected.releaseChecksum, inventory.previousSectionChecksum);
            }
        }
        // Select only the reviewed changes that follow the requested historical snapshot.
        if (shippingOnly && (!currentSources || beforeImageReview || beforeRuntimeStorage || beforeProfileAccess || beforeProjectCommands || beforeSenderReview || beforeSourceDepth)) {
            const receipts = require('./module-frozen-source-replay.json');
            for (const section of Object.values(sections)) {
                for (const relative of Object.keys(section.generatedHashes)) {
                    const key = path.posix.relative('nodics.docs', path.posix.join(containing, relative));
                    const receipt = receipts[key];
                    if (beforeSourceDepth && !receipt?.beforeSourceDepth) continue;
                    if (receipt && (!beforeSenderReview || receipt.beforeSenderReview)) {
                        assert.equal(section.generatedHashes[relative], receipt.documentedSha256, relative);
                        section.generatedHashes[relative] = beforeSenderReview ? receipt.beforeSenderReview : receipt.originalSha256;
                    }
                }
                section.releaseChecksum = contract.releaseChecksum(section.generatedHashes);
            }
        }
        // Reconstruct the original guide and search index only for reviews predating Profile access.
        if (shippingOnly && (!currentSources || beforeImageReview || beforeRuntimeStorage || beforeProfileAccess)) {
            if (envelope.module === 'nService') {
                const prior = readHistoricalManifest(owner).sections.documentation;
                for (const [file, digest] of Object.entries(prior.generatedHashes)) {
                    if (fs.existsSync(path.join(owner, archive, file))) sections.documentation.generatedHashes[file] = digest;
                }
                sections.documentation.releaseChecksum = contract.releaseChecksum(sections.documentation.generatedHashes);
            }
            if (envelope.module === 'nodics.docs') {
                for (const section of [sections.documentation, sections.foundation]) {
                    for (const file of Object.keys(section.generatedHashes)) {
                        const record = previousMembers[path.posix.join(containing, file)];
                        if (record && fs.existsSync(path.join(owner, archive, file + '.gz')))
                            section.generatedHashes[file] = record.documentedSha256;
                    }
                    section.releaseChecksum = contract.releaseChecksum(section.generatedHashes);
                }
            }
        }
        // Earlier reviews included nine diagram files with no published Media record.
        // Reconstruct those selections from the archived owner, never from live data.
        if (shippingOnly && (!currentSources || beforeImageReview) && envelope.module === 'nodics.docs') {
            const prior = readHistoricalManifest(owner).sections.foundation.generatedHashes;
            const directory = 'docs-v001/assets/documentation/files/images';
            const images = fs.readdirSync(path.join(owner, archive, directory));
            assert.equal(images.length, 9);
            for (const section of [sections.documentation, sections.foundation]) {
                for (const image of images) {
                    const file = path.posix.join(directory, image);
                    assert.equal(section.generatedHashes[file], undefined);
                    section.generatedHashes[file] = prior[file];
                }
                section.releaseChecksum = contract.releaseChecksum(section.generatedHashes);
                assert.equal(section.releaseChecksum, '083f65eda0148d5e653b4173200c8e8477c5cdf769cc81675908bb020d14c86a');
            }
        }
        if (shippingOnly && (!currentSources || beforeImageReview || beforeRuntimeStorage)) {
            // Select exact owner bytes for the earlier storage and image reviews.
            for (const section of Object.values(sections)) {
                for (const relative of Object.keys(section.generatedHashes)) {
                    const entry = previousMembers[path.posix.join(containing, relative)];
                    const retained = path.join(owner, archive, relative + '.gz');
                    if (entry && fs.existsSync(retained) && envelope.module !== 'nTooling') {
                        section.generatedHashes[relative] = entry.documentedSha256;
                    }
                }
                section.releaseChecksum = contract.releaseChecksum(section.generatedHashes);
            }
        }
        if (shippingOnly && !currentSources && envelope.module === 'nTooling') {
            const section = sections.documentation;
            for (const relative of Object.keys(section.generatedHashes)) {
                const previous = previousMembers[path.posix.join(containing, relative)];
                if (previous) section.generatedHashes[relative] = previous.documentedSha256;
            }
            section.releaseChecksum = contract.releaseChecksum(section.generatedHashes);
            assert.equal(section.releaseChecksum, '368fa033f8877962afd6ba39c469aac17ea051e020da7226e2fc8798a7307c07');
        }
        if (!shippingOnly) {
            if (current.sections.referenceDocumentation) sections.referenceDocumentation = current.sections.referenceDocumentation;
            for (const entry of reviewSections) {
                assert.ok(sections[entry.from], entry.from);
                assert.equal(sections[entry.section], undefined, entry.section);
                sections[entry.section] = { ...sections[entry.from], ...entry.set };
            }
        }
        copyMember(root, path.join(path.dirname(containing), 'package.json'));
        if (beforeInlineDocumentation) {
            for (const section of Object.values(sections)) {
                for (const [relative, checksum] of Object.entries(section.generatedHashes)) {
                    const entry = previousMembers[path.join(containing, relative).split(path.sep).join('/')];
                    if (entry) {
                        assert.equal(checksum, entry.documentedSha256);
                        section.generatedHashes[relative] = entry.originalSha256;
                    }
                }
                section.releaseChecksum = contract.releaseChecksum(section.generatedHashes);
            }
        }
        const target = path.join(root, manifest);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, JSON.stringify({ contractVersion: envelope.contractVersion, module: envelope.module, sections }));
        for (const section of Object.values(sections)) {
            for (const [file, checksum] of Object.entries(section.generatedHashes)) {
                copyMember(root, path.join(containing, file), checksum);
            }
        }
    }
}
