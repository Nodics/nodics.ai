/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

import writeEnvironment from './helpers/environmentFixture.cjs';
/**
 * @module nTooling/test/projectContainerProfileContract
 * @description Guards environment-owned container profile discovery and rejects misplaced root descriptor facts.
 * @layer test
 * @owner nTooling
 * @override Add project-specific cases in the contributing module’s test suite.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createRequire } from 'node:module';
import {
  readContainerEnvironmentConfiguration,
} from '../src/service/project/defaultProjectContainerConfigurationService.mjs';

function writeJson(filePath, value) {
  if (filePath.endsWith('/config/properties.js')) return writeEnvironment(path.dirname(path.dirname(filePath)), value);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2) + '\n');
}

test('container acceptance selects published server endpoints and preserves literal overrides', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'container-published-endpoints-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  writeJson(path.join(root, 'package.json'), { name: 'independent.endpoint.consumer' });
  const environment = path.join(root, 'envs/isolated');
  writeEnvironment(environment, { profileCode: 'containers',
    topology: { groups: { backends: [{ code: 'api', host: 'internal.test', port: 4123 }] } },
    acceptance: { urls: { selected: { server: 'api' }, overridden: 'https://explicit.test/base' } },
  });
  const file = path.join(environment, 'api/config/properties.js');
  const require = createRequire(import.meta.url);
  const update = browserEndpoint => {
    fs.writeFileSync(file, 'module.exports = ' + JSON.stringify({
      servers: { default: { endpoint: { httpHost: 'internal.test', httpPort: 4123 }, browserEndpoint } },
    }));
    delete require.cache[require.resolve(file)];
  };
  update({ httpHost: 'published.test', httpPort: 6123 });
  const first = readContainerEnvironmentConfiguration(root, 'containers');
  assert.equal(first.acceptance.urls.selected, 'http://published.test:6123');
  assert.equal(first.acceptance.urls.overridden, 'https://explicit.test/base');
  assert.equal(first.acceptance.platformCommand, 'acceptance:local');
  assert.equal(first.composePath, path.join(environment, 'docker/compose.yaml'));
  assert.equal(first.environmentPath, path.join(environment, 'generated/docker.env'));
  update({ httpHost: '::1', httpPort: 7123 });
  const changed = readContainerEnvironmentConfiguration(root, 'containers');
  assert.equal(changed.acceptance.urls.selected, 'http://[::1]:7123');
  assert.equal(changed.acceptance.urls.overridden, first.acceptance.urls.overridden);
  update(undefined);
  assert.throws(() => readContainerEnvironmentConfiguration(root, 'containers'), /Published endpoint/);
  update({ httpHost: '0.0.0.0', httpPort: 7123 });
  assert.throws(() => readContainerEnvironmentConfiguration(root, 'containers'), /Invalid configured endpoint/);
});

test('container profile resolves from environment-owned config/properties.js', () => {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-container-profile-'));
  writeJson(path.join(projectRoot, 'package.json'), {
    name: 'acme.startio',
  });
  writeJson(path.join(projectRoot, 'envs', 'startioDockerLocal', 'config/properties.js'), {
    contractVersion: 1,
    profileCode: 'dockerLocal',
    environment: 'startioDockerLocal',
    composeFile: 'deploy/acme.yaml',
    generatedDirectory: 'artifacts',
    environmentFile: 'acme.env',
    acceptance: { platformCommand: 'acceptance:acme', urls: { platform: 'http://127.0.0.1:5300' } },
  });

  const profile = readContainerEnvironmentConfiguration(projectRoot, 'dockerLocal');

  assert.equal(profile.code, 'dockerLocal');
  assert.equal(profile.environment, 'startioDockerLocal');
  assert.equal(profile.composePath, path.join(projectRoot, 'deploy/acme.yaml'));
  assert.equal(profile.environmentPath, path.join(projectRoot, 'artifacts/acme.env'));
  assert.equal(profile.acceptance.platformCommand, 'acceptance:acme');
  assert.equal(profile.acceptance.urls.platform, 'http://127.0.0.1:5300');
});

test('container profile rejects root project descriptors', () => {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-container-profile-'));
  writeJson(path.join(projectRoot, 'package.json'), {
    name: 'acme.startio',
  });
  writeJson(path.join(projectRoot, 'nodics.project.json'), {
    containerEnvironments: {
      dockerLocal: {
        environment: 'legacyDockerLocal',
        composeFile: 'envs/legacyDockerLocal/docker/compose.yaml',
        generatedDirectory: 'envs/legacyDockerLocal/generated',
        acceptance: { urls: { platform: 'http://127.0.0.1:5300' } },
      },
    },
  });

  assert.throws(
    () => readContainerEnvironmentConfiguration(projectRoot, 'dockerLocal'),
    /Unsupported nodics\.project\.json/
  );
});
