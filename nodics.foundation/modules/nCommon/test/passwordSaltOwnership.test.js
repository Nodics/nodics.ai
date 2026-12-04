/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nCommon/test/passwordSaltOwnership @description Verifies inherited and explicit bcrypt costs on the shared password utility. @owner nCommon @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const utils = require("../src/utils/utils");
const defaults = require("../config/properties");

test("shared salt generation honors its owner, a later layer and an explicit cost", t => {
    const original = global.CONFIG;
    t.after(() => { if (original === undefined) delete global.CONFIG; else global.CONFIG = original; });
    delete global.CONFIG;
    assert.equal(bcrypt.getRounds(utils.generateSalt()), defaults.encryptSaltLength);
    global.CONFIG = { get: key => key === "encryptSaltLength" ? 7 : undefined };
    assert.equal(bcrypt.getRounds(utils.generateSalt()), 7);
    assert.equal(bcrypt.getRounds(utils.generateSalt(6)), 6);
    for (const invalid of [0, 3, 32, 6.5, "8", Number.NaN, null]) {
        global.CONFIG = { get: () => invalid };
        assert.throws(() => utils.generateSalt(), RangeError);
    }
});

test("shared hashing and verification settle for valid, nonmatching and invalid inputs", async t => {
    const previous = global.UTILS;
    t.after(() => { if (previous === undefined) delete global.UTILS; else global.UTILS = previous; });
    global.UTILS = { ...utils, generateSalt: () => utils.generateSalt(4) };
    const hash = await utils.encryptPassword("sample-input");
    assert.equal(await utils.compareHash("sample-input", hash), true);
    assert.equal(await utils.compareHash("different-input", hash), false);
    await assert.rejects(utils.generatePasswordHash("sample-input", "invalid-salt"));
    await assert.rejects(utils.compareHash(null, hash));
});
