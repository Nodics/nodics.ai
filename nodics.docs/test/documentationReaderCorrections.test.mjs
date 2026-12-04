/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.docs/test/documentationReaderCorrections
 * @description Verifies the immutable predecessor, staged candidate, eight editorial differences, inline links and unique reader anchors.
 * @owner nodics.docs
 * @layer test
 * @override Extend the owning publication review fixture when an independently reviewed source correction is proposed.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createRequire } from 'node:module';
import { materializeReaderCorrections } from './fixtures/documentationReaderCorrections/materialize.mjs';

const require = createRequire(import.meta.url);
const contract = require('../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService');

test('the optional reader corrections retain released source and resolve internal article links and headings', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-reader-corrections-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const { predecessor, successor, review } = materializeReaderCorrections(root);
    assert.equal(successor.releaseComposition.children.length, review.includedOwnerPacks);
    assert.equal(successor.documents.length, review.sourceDocuments);
    assert.equal(contract.validateReferenceGraph([successor]).edges.length, review.referenceGraph);
    const prior = new Map(predecessor.documents.map(d => [d.id, d]));
    const changes = new Map(review.documents.map(row => [row.document, row]));
    const routes = new Map(successor.documents.map(d => [d.routePath, new Set(d.headings.map(h => h.anchor))]));
    for (const doc of successor.documents) {
        const original = prior.get(doc.id);
        assert.equal(original.routePath, doc.routePath);
        assert.equal(original.sourceOwner, doc.sourceOwner);
        const before = contract.sha256(JSON.stringify(original.blocks));
        const actual = contract.sha256(JSON.stringify(doc.blocks));
        const changed = changes.get(doc.id);
        if (changed) assert.equal(changed.beforeBlocksSha256, before);
        assert.equal(actual, changed?.proposedBlocksSha256 || before, doc.id);
        const headings = doc.blocks.filter(b => b.kind === 'heading' && b.anchor);
        assert.equal(new Set(headings.map(b => b.anchor)).size, headings.length, doc.id);
        for (const block of doc.blocks) {
            if (['code', 'diagram'].includes(block.kind)) continue;
            for (const link of JSON.stringify(block).matchAll(/\[[^\]]+\]\((\/docs\/framework[^)]*)\)/gu)) {
                const url = new URL(link[1], 'https://example.invalid');
                const target = routes.get(url.pathname);
                assert.ok(target, doc.id + ' links to absent route ' + url.pathname);
                if (url.hash) assert.ok(target.has(decodeURIComponent(url.hash.slice(1))), doc.id + ' links to absent anchor ' + url.hash);
            }
        }
    }
    assert.equal(changes.size, 8);
});
