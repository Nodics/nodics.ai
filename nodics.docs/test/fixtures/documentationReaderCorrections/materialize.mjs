/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.docs/test/fixtures/documentationReaderCorrections/materialize
 * @description Assembles the reviewed documentation successor from exact owner members into an empty, external review checkout.
 * @owner nodics.docs
 * @layer test
 * @override Propose further editorial changes through their owner manifests and retain every predecessor for replay.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { prepareReview } from '../releaseZeroLibraryReview/history.mjs';

const require = createRequire(import.meta.url);
const framework = fileURLToPath(new URL('../../../..', import.meta.url));
const review = require('./review.json');
const contract = require('../../../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService');

/** Writes only to a caller-provided empty review checkout, then validates the default and opt-in owner selections. */
export function materializeReaderCorrections(directory) {
    const root = fs.realpathSync(directory);
    const relative = path.relative(framework, root);
    assert.ok(relative.startsWith('..' + path.sep) || path.isAbsolute(relative), 'Review directory must be outside Framework');
    assert.deepEqual(fs.readdirSync(root), [], 'Use an empty directory');
    prepareReview(root, true);
    for (const selection of review.reviewedSources) {
        const fixture = path.dirname(path.join(framework, selection));
        const snapshot = require(path.join(fixture, 'selection.json'));
        const ownerPath = path.dirname(path.dirname(path.dirname(selection)));
        const targetData = path.join(root, path.dirname(ownerPath), 'data');
        const manifestPath = path.join(targetData, 'manifest.json');
        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        const predecessor = manifest.sections[snapshot.predecessorSection];
        assert.equal(predecessor.version, snapshot.predecessorVersion);
        assert.equal(predecessor.releaseChecksum, snapshot.predecessorLocalChecksum);
        assert.equal(manifest.sections[snapshot.sectionName], undefined);
        contract.validateGeneration(predecessor, snapshot.section);
        for (const member of snapshot.reviewedMembers) {
            assert.equal(contract.relativePath(member, 'reviewed member'), member);
            const content = fs.readFileSync(path.join(fixture, 'data', member));
            assert.equal(contract.sha256(content), snapshot.section.generatedHashes[member], member);
            const candidate = path.join(targetData, member);
            fs.mkdirSync(path.dirname(candidate), { recursive: true });
            fs.writeFileSync(candidate, content, { flag: 'wx' });
        }
        manifest.sections[snapshot.sectionName] = snapshot.section;
        fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
    }
    const docs = path.join(root, 'nodics.docs');
    const predecessor = contract.validateDataRelease(docs);
    const successor = contract.validateDataRelease(docs, review.section);
    assert.equal(predecessor.releaseComposition.checksum, review.previousComposition);
    assert.equal(successor.releaseComposition.checksum, review.successorComposition);
    for (const selection of review.reviewedSources) {
        const owner = path.dirname(path.dirname(path.dirname(path.dirname(selection))));
        contract.validateDataRelease(path.join(root, owner), review.section);
    }
    return { predecessor, successor, review };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    if (!process.argv[2]) throw new Error('Provide an existing empty destination for the owner review checkout');
    const { successor } = materializeReaderCorrections(process.argv[2]);
    process.stdout.write(JSON.stringify({ section: review.section, version: successor.version, checksum: successor.releaseComposition.checksum,
        documents: successor.documents.length, installed: false, published: false }) + '\n');
}
