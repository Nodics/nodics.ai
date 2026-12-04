/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/helpers/readFrozenFixtureSource
 * @description Reconstructs exact immutable test input from a documented fixture and one recorded documentary edit.
 * @layer test
 * @owner nTooling
 * @override Supply a new fixture receipt for new bytes. The historical owner manifest retains the expected digest.
 */
const { createHash } = require('node:crypto');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

/**
 * Returns the input bytes when they already match the expected digest or after reversing the exact recorded insertion or replacement.
 * @param {Buffer} source Bytes read by the owning fixture.
 * @param {string} expected Digest from the original owner manifest.
 * @param {Object} [change] The exact documented and original digests and byte range of the inserted documentation and optional original text of a replaced header.
 * @returns {Buffer|undefined} Verified original source, or undefined for different input or invalid evidence.
 */
module.exports = function readFrozenFixtureSource(source, expected, change) {
    if (!Buffer.isBuffer(source) || typeof expected !== 'string' || !/^[a-f0-9]{64}$/.test(expected)) return undefined;
    const actual = digest(source);
    if (actual === expected) return source;
    if (change?.documentedSha256 !== actual || change.originalSha256 !== expected ||
        !Number.isSafeInteger(change.offset) || change.offset < 0 ||
        !Number.isSafeInteger(change.length) || change.length <= 0 ||
        (change.originalText !== undefined && typeof change.originalText !== 'string') ||
        change.offset + change.length > source.length) return undefined;
    const original = Buffer.concat([source.subarray(0, change.offset), Buffer.from(change.originalText || ''), source.subarray(change.offset + change.length)]);
    return digest(original) === expected ? original : undefined;
};
