/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/applicationModuleMediaManifest
 * @description Verifies registry-owned accelerator assets, traversal rejection and project compatibility
 *   without uploads.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const service = require('../src/service/defaultBackofficeApplicationInitializationService');
global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-module-assets-'));
try {
  const owner = path.join(root, 'owner');
  fs.mkdirSync(path.join(owner, 'data/files'), { recursive: true });
  fs.writeFileSync(path.join(owner, 'data/manifest.js'), 'module.exports = [{mediaCode:"referenceAsset"}]');
  fs.writeFileSync(path.join(owner, 'data/files/pixel.svg'), '<svg/>');
  fs.writeFileSync(path.join(root, 'outside.js'), 'module.exports = []');
  global.NODICS = { getRawModule: name => name === 'reference.web' ? { path: owner } : undefined };
  const step = service.normalizePreparationStep({ type: 'MEDIA_ASSET_MANIFEST', code: 'reference.web:assets', manifestModule: 'reference.web', manifestPath: 'data/manifest.js', targetServer: 'staged', targetRuntimeRole: 'WCMS_STAGED' }, 0);
  assert.equal(step.manifestModule, 'reference.web');
  assert.equal(service.mediaManifestAssetCount(step), 1);
  assert.equal(service.safeManifestAssetPath(step, 'pixel.svg'), fs.realpathSync(path.join(owner, 'data/files/pixel.svg')));
  const source = service.describeMediaAssetSource(step, { mediaCode: 'referenceAsset', fileName: 'pixel.svg' });
  assert.equal(source.descriptor.mediaCode, 'referenceAsset');
  assert.equal(source.descriptor.sizeBytes, 6); assert.equal(source.descriptor.mimeType, 'image/svg+xml');
  assert.equal(source.headers, undefined);
  assert.throws(() => service.describeMediaAsset(step, { mediaCode: 'referenceAsset', fileName: 'pixel.svg' }, {}),
    error => error.code === 'ERR_BOF_00082', 'pure source review must not remove the human upload guard');
  assert.throws(() => service.normalizePreparationStep({ ...step, manifestModule: 'differentOwner' }, 0), /configuration is invalid/);
  assert.throws(() => service.safeManifestPath({ ...step, manifestModule: 'unknown' }), /declared module-relative/);
  assert.throws(() => service.safeManifestPath({ ...step, manifestPath: '../outside.js' }), /declared module-relative/);
  assert.throws(() => service.safeManifestAssetPath(step, '../../outside.js'), /path is invalid/);
  fs.symlinkSync(path.join(root, 'outside.js'), path.join(owner, 'data/link.js'));
  assert.throws(() => service.safeManifestPath({ ...step, manifestPath: 'data/link.js' }), /escapes/);
  fs.symlinkSync(path.join(root, 'outside.js'), path.join(owner, 'data/files/link.svg'));
  assert.throws(() => service.safeManifestAssetPath(step, 'link.svg'), /escapes/);
  fs.renameSync(path.join(owner, 'data/files'), path.join(owner, 'data/ownedFiles'));
  fs.mkdirSync(path.join(root, 'outsideFiles'));
  fs.writeFileSync(path.join(root, 'outsideFiles/pixel.svg'), '<svg/>');
  fs.symlinkSync(path.join(root, 'outsideFiles'), path.join(owner, 'data/files'));
  assert.throws(() => service.safeManifestAssetPath(step, 'pixel.svg'), /directory escapes/);
  const projectService = { ...service, projectRoot: () => owner };
  assert.equal(projectService.safeManifestPath({ manifestPath: 'data/manifest.js' }), path.join(owner, 'data/manifest.js'));
} finally { fs.rmSync(root, { recursive: true, force: true }); }
console.log('Module-owned media manifests and confinement validated');

require('node:test')('setup rejects failed Media acknowledgements even with matching data', async () => {
  const original = global.fetch;
  const subject = { ...service, moduleBaseUrl: async () => 'https://media.invalid',
    describeMediaAsset: () => ({ descriptor: { mediaCode: 'image' }, headers: {} }) };
  const data = { contractVersion: 1, mediaCode: 'image', versioned: true, exists: true, unchanged: true, versionId: 0 };
  try {
    for (const flags of [{ failed: true }, { code: 'ERR_MED_00014' }, { result: data }, { acknowledged: false }]) {
      global.fetch = async () => ({ ok: true, text: async () => JSON.stringify({ data, ...flags }) });
      await assert.rejects(subject.inspectMediaAsset({}, {}, {}), { code: 'ERR_BOF_00085' });
    }
    global.fetch = async () => ({ ok: true, text: async () => JSON.stringify({ code: 'SUC_MED_00004', data }) });
    assert.deepEqual((await subject.inspectMediaAsset({}, {}, {})).inspection, data);
  } finally { global.fetch = original; }
});
