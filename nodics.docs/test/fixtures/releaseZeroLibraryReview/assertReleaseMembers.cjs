/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.docs/test/releaseZeroLibraryReview/assertReleaseMembers
 * @description Verifies the current and historical release digests against the same owner’s source and recovers the exact previous bytes.
 * @layer test
 * @owner nodics.docs
 * @override Use the original owner’s manifest and the documented member receipts when reviewing a successor.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const owner = require('../../../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService');
const recover = require('../../../../nodics.foundation/modules/nTooling/test/helpers/readFrozenFixtureSource');
const receipts = require('./documented-release-zero-members.json');
const exactMember = require('./exactMember.cjs');
const framework = path.resolve(__dirname, '../../../..');

/**
 * Validates both manifests and every member of the current and previous selections.
 * @param {string} sourceRoot Current owner data directory, including a disposable projection.
 * @param {Object} current Current content-pack manifest section.
 * @param {Object} previous Historical content-pack manifest section.
 * @param {string} [registeredRoot] Source owner's data directory for locating evidence during disposable projection.
 */
module.exports = function assertReleaseMembers(sourceRoot, current, previous, registeredRoot = sourceRoot) {
    assert.equal(current.pack, previous.pack);
    assert.equal(current.owningDomain, previous.owningDomain);
    assert.equal(owner.releaseChecksum(current.generatedHashes), current.releaseChecksum);
    assert.equal(owner.releaseChecksum(previous.generatedHashes), previous.releaseChecksum);
    assert.deepEqual(Object.keys(current.generatedHashes).sort(), Object.keys(previous.generatedHashes).sort());
    for (const [file, expected] of Object.entries(previous.generatedHashes)) {
        const bytes = fs.readFileSync(path.join(sourceRoot, file));
        assert.equal(owner.sha256(bytes), current.generatedHashes[file], file);
        const key = path.relative(framework, path.join(registeredRoot, file)).split(path.sep).join('/');
        assert.ok(recover(bytes, expected, receipts[key]) || exactMember(path.join(registeredRoot, file), expected), file + ' cannot reproduce its historical owner checksum');
    }
};
