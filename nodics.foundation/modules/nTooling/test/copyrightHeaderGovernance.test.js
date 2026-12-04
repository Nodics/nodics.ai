/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/copyrightHeaderGovernance
 * @description Validates Nodics copyright header detection and normalization.
 * @layer test
 * @owner nTooling
 * @override Projects with different legal text should replace the copyright checker and update this contract.
 */

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const copyrightHeaders = require('../src/service/quality/defaultCopyrightHeaderQualityService');

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-copyright-'));
const plainFile = path.join(tempRoot, 'plain.js');
const shebangFile = path.join(tempRoot, 'tool.js');
const previousHeaderFile = path.join(tempRoot, 'previousHeader.js');
const shorterHeaderFile = path.join(tempRoot, 'shorterHeader.mjs');

fs.writeFileSync(plainFile, 'module.exports = {};\n', 'utf8');
fs.writeFileSync(shebangFile, '#!/usr/bin/env node\nconsole.log("ok");\n', 'utf8');
fs.writeFileSync(previousHeaderFile, copyrightHeaders.requiredHeader.replace('2026', '2017') + '\nmodule.exports = {};\n', 'utf8');
fs.writeFileSync(shorterHeaderFile, copyrightHeaders.compatibleImmutableReleaseHeader + '\nexport default {};\n', 'utf8');

let initial = copyrightHeaders.inspectFiles({
    rootDir: tempRoot,
    fix: false
});
assert.strictEqual(initial.filesChecked, 4);
assert.strictEqual(initial.filesMissingHeader.length, 3);

let fixed = copyrightHeaders.inspectFiles({
    rootDir: tempRoot,
    fix: true
});
assert.strictEqual(fixed.filesFixed.length, 3);

let finalReport = copyrightHeaders.inspectFiles({
    rootDir: tempRoot,
    fix: false
});
assert.strictEqual(finalReport.filesMissingHeader.length, 0);
assert(fs.readFileSync(plainFile, 'utf8').startsWith(copyrightHeaders.requiredHeader));
assert(fs.readFileSync(shebangFile, 'utf8').startsWith('#!/usr/bin/env node\n' + copyrightHeaders.requiredHeader));
assert(!fs.readFileSync(previousHeaderFile, 'utf8').includes('Copyright (c) 2017'));
assert.strictEqual((fs.readFileSync(shorterHeaderFile, 'utf8').match(/Copyright \(c\)/g) || []).length, 1,
    'a compatible immutable-release header must remain accepted without duplication');
assert(fs.readFileSync(shorterHeaderFile, 'utf8').startsWith(copyrightHeaders.compatibleImmutableReleaseHeader),
    'immutable release payloads must not be mechanically rewritten solely for header migration');
for (const notice of ['/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */',
    '/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */']) {
    const normalized = copyrightHeaders.normalizeContent(notice + '\nmodule.exports = {};');
    assert.equal(normalized, copyrightHeaders.requiredHeader + '\nmodule.exports = {};');
}
const otherOwner = '/* Copyright (c) 2026 Example. Governed by the root LICENSE. */';
assert(copyrightHeaders.normalizeContent(otherOwner + '\nmodule.exports = {};').includes(otherOwner));
assert(copyrightHeaders.requiredHeader.includes('Copyright (c) 2026 Nodics All rights reserved.'));

const dataDirectory = path.join(tempRoot, 'owner', 'data');
const releaseFile = path.join(dataDirectory, 'init-v001', 'records', 'permission.js');
fs.mkdirSync(path.dirname(releaseFile), { recursive: true });
const immutable = 'module.exports = { code: "permission" };\n';
fs.writeFileSync(releaseFile, immutable);
fs.writeFileSync(path.join(dataDirectory, 'manifest.json'), JSON.stringify({ sections: {
    permission: { files: { 'init-v001/records/permission.js': require('node:crypto').createHash('sha256').update(immutable).digest('hex') } }
} }));
const protectedResult = copyrightHeaders.inspectFiles({ rootDir: tempRoot, fix: true });
assert.deepEqual(protectedResult.protectedFiles, ['owner/data/init-v001/records/permission.js']);
assert.deepEqual(protectedResult.filesMissingHeader, protectedResult.protectedFiles);
assert.deepEqual(protectedResult.filesFixed, []);
assert.equal(fs.readFileSync(releaseFile, 'utf8'), immutable);

const retainedPayload = fs.readFileSync(path.resolve(__dirname, 'fixtures/compatibility/profileServiceEmployeeRetained.js'), 'utf8');
assert(copyrightHeaders.hasRequiredHeader(retainedPayload), 'the exact retained release preserves its existing license attribution');
assert(!copyrightHeaders.hasRequiredHeader(retainedPayload + '\n'), 'compatibility must reject changed retained bytes');
assert(!copyrightHeaders.hasRequiredHeader('/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */\nmodule.exports = {};\n'), 'new source must use the standard header');

const orderData = path.resolve(__dirname, '../../../../nodics.commerce/modules/checkout/modules/order/data');
const selectedOrder = require(path.join(orderData, 'manifest.json')).sections.refundExceptionApprovalPermission;
assert.equal(selectedOrder.version, '0.0.0');
const originalOrder = require('./fixtures/compatibility/orderRefundPermissionRetained.json');
assert.equal(originalOrder.releaseCode, 'order:refundExceptionApprovalPermission');
assert.equal(originalOrder.version, '0.0.1');
assert.deepEqual(originalOrder.members.map(member => member.file).sort(), Object.keys(selectedOrder.files).sort());
for (const member of originalOrder.members) {
    assert.equal(require('node:crypto').createHash('sha256').update(member.source).digest('hex'), member.sha256);
    assert(copyrightHeaders.hasRequiredHeader(member.source));
    assert(!copyrightHeaders.hasRequiredHeader(member.source + '\n'), 'Only the recorded historical bytes qualify');
    const current = fs.readFileSync(path.join(orderData, member.file), 'utf8');
    assert.equal(require('node:crypto').createHash('sha256').update(current).digest('hex'), selectedOrder.files[member.file]);
    assert(current.startsWith(copyrightHeaders.requiredHeader), 'Current sources use the canonical notice');
}

const profileRoot = path.resolve(__dirname, '../../../../nodics.platform/modules/profile');
const profileManifest = require(path.join(profileRoot, 'data/manifest.json'));
const sealedRoleFiles = Object.values(profileManifest.sections).flatMap(section => Object.keys(section.files || {}))
    .filter(file => /commerce(?:AxisRefundReviewer|CouponIssuer|PublicationStarter|RefundReviewer|SetupPublisher)(?:Header|GroupData)\.js$/.test(file));
assert.strictEqual(sealedRoleFiles.length, 0,
    'Retired Commerce-specific roles must not return to Profile releases');
assert(!copyrightHeaders.hasRequiredHeader('/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */\nmodule.exports = {};\n'),
    'Retired role compatibility must not admit new abbreviated headers');

console.log('Copyright header governance validated');
