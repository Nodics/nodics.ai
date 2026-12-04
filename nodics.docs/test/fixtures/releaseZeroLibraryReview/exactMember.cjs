/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const fs = require('node:fs');
const path = require('node:path');
const evidence = { ...require('./frozen-source-replay.json'), ...require('./module-frozen-source-replay.json') };
const recover = require('../../../../nodics.foundation/modules/nTooling/test/helpers/readFrozenFixtureSource');
const currentMembers = require('./documented-release-zero-members.json');
const ownerRoot = path.resolve(__dirname, '../../..');

/**
 * @module nodics.docs/test/fixtures/releaseZeroLibraryReview/exactMember
 * @description Reads a current fixture or reconstructs its immutable bytes using the historical owner's expected SHA-256.
 * @owner nodics.docs
 * @layer test
 * @override Supply an exact per-member receipt when documenting more historical source. Keep the original release digest.
 */

/**
 * @param {string} file Absolute path selected by the owner fixture.
 * @param {string} [checksum] Original expected digest from the release or historical evidence.
 * @returns {Buffer|undefined} Verified bytes, or undefined when the member cannot be recovered.
 */
module.exports = function exactMember(file, checksum) {
    if (!fs.existsSync(file)) return undefined;
    const source = fs.readFileSync(file);
    if (!checksum) return source;
    const key = path.relative(ownerRoot, file).split(path.sep).join('/');
    const current = path.relative(path.dirname(ownerRoot), file).split(path.sep).join('/');
    const documentationEdit = evidence[key] || currentMembers[current];
    const member = recover(source, checksum, documentationEdit);
    if (member) return member;
    const reference = require('./circaInventoryBeforeConsolidation/selection.json').members[current];
    if (!reference || !recover(source, reference.currentSha256)) return undefined;
    const prior = require('node:zlib').gunzipSync(fs.readFileSync(path.join(__dirname, 'circaInventoryBeforeConsolidation', reference.archive)));
    if (!recover(prior, reference.originalSha256)) return undefined;
    return recover(prior, checksum, documentationEdit);
};
