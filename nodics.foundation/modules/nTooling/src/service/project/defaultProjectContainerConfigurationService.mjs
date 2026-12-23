#!/usr/bin/env node
/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/service/project/defaultProjectContainerConfigurationService
 * @description Resolves project container operation inputs from existing environment configuration.
 * @layer tooling
 * @owner nTooling
 * @override Supply container inputs through the selected customer environment and its declared topology.
 */

import fs from 'node:fs';
import path from 'node:path';
import configuration from '../../../../nConfig/src/service/DefaultFrameworkInitializerService.js';
import toolingProperties from '../../../config/properties.js';
import { readProjectEnvironmentConfiguration, projectEndpointUrl } from './defaultProjectEnvironmentConfigurationService.mjs';

/**
 * Resolves project-relative template values used by environment profiles.
 * @param {string} projectRoot Project root.
 * @param {string} value Template value.
 * @returns {string} Resolved value.
 */
export function resolveTemplate(projectRoot, value) {
  const workspaceRoot = path.resolve(projectRoot, '..');
  return String(value || '')
    .replaceAll('{projectRoot}', projectRoot)
    .replaceAll('{workspaceRoot}', workspaceRoot);
}

/**
 * Rejects retired project descriptors.
 * @param {string} projectRoot Project root.
 * @returns {Object} Empty descriptor for older internal callers.
 */
export function readProjectManifest(projectRoot) {
  const descriptorPath = path.join(projectRoot, 'nodics.project.json');
  if (fs.existsSync(descriptorPath)) {
    throw new Error('Unsupported nodics.project.json; project environment and container tooling are derived from package.json, envs/* configuration, and layered properties.');
  }
  return {};
}

/**
 * Rejects project descriptor facts that belong to package or environment owners.
 * @param {Object} manifest Parsed project descriptor.
 * @returns {void}
 */
export function validateProjectManifest() {
  throw new Error('Unsupported nodics.project.json; remove the root descriptor and use package, env/server metadata, and layered properties.');
}

/**
 * Reads the project package metadata.
 * @param {string} projectRoot Project root.
 * @returns {Object} Parsed package metadata.
 */
export function readProjectPackage(projectRoot) {
  const packagePath = path.join(projectRoot, 'package.json');
  if (!fs.existsSync(packagePath)) throw new Error(`Missing package.json in project root: ${projectRoot}`);
  return JSON.parse(fs.readFileSync(packagePath, 'utf8'));
}

/**
 * Resolves canonical project identity from package.json.name.
 * @param {string} projectRoot Project root.
 * @returns {string} Canonical project code.
 */
export function resolveProjectCode(projectRoot) {
  const projectCode = readProjectPackage(projectRoot).name;
  if (!projectCode || !/^[a-zA-Z][a-zA-Z0-9._-]*$/.test(projectCode)) {
    throw new Error('package.json requires a stable Nodics project name');
  }
  return projectCode;
}

/** Selects declared environment configuration by exact identity or explicit policy, never a filename convention. @param {string} projectRoot Project root. @param {string} code Environment or container code. @param {boolean} container Container selection. @returns {Object} Selected identity and resolved properties. */
export function selectEnvironmentConfiguration(projectRoot, code = '', container = false, inheritedProperties = {}, environmentVariables = process.env) {
  const environments = configuration.discoverDeploymentEnvironments(projectRoot);
  const explicit = environments.find(item => item.code === code);
  const read = item => ({ code: item.code, properties: configuration.readDeploymentConfiguration({ projectRoot, environmentCode: item.code, inheritedProperties, environmentVariables }) });
  if (explicit) return read(explicit);
  const candidates = environments.map(read).filter(item => container
    ? item.properties.tooling?.container?.code === code
    : !code && item.properties.environment?.class === 'LOCAL');
  if (candidates.length === 1) return candidates[0];
  if (!code && !container && environments.length === 1) return read(environments[0]);
  const error = new Error('Select an available environment: ' + environments.map(item => item.code).join(', '));
  error.code = 'ENVIRONMENT_SELECTION_REQUIRED';
  throw error;
}

/** Reads container inputs from the existing environment contribution; no environment descriptor is loaded. @param {string} projectRoot Project root. @param {string} profileCode Explicit container/environment selector. @returns {Object} Derived operation inputs. */
export function readContainerEnvironmentConfiguration(projectRoot, profileCode) {
  readProjectManifest(projectRoot);
  const selected = selectEnvironmentConfiguration(projectRoot, profileCode, true);
  const environment = selected.code;
  const configured = selected.properties.tooling?.container;
  if (!configured) throw new Error('Selected environment does not configure container tooling');
  const defaults = toolingProperties.tooling.container;
  const composeFile = configured.composeFile || defaults.composeFile.replaceAll('{environment}', environment);
  const generatedDirectory = configured.generatedDirectory || defaults.generatedDirectory.replaceAll('{environment}', environment);
  const environmentFile = configured.environmentFile || defaults.environmentFile;
  const generatedRoot = path.resolve(projectRoot, resolveTemplate(projectRoot, generatedDirectory));
  const acceptance = { ...selected.properties.tooling?.acceptance };
  acceptance.platformCommand ||= toolingProperties.tooling.acceptance.platformCommand;
  if (acceptance.urls) {
    let deployment;
    acceptance.urls = Object.fromEntries(Object.entries(acceptance.urls).map(([key, value]) => {
      if (typeof value === 'string') return [key, value];
      deployment ||= readProjectEnvironmentConfiguration(projectRoot, environment);
      return [key, projectEndpointUrl(deployment, value, 'backends', 'published')];
    }));
  }
  return {
    ...configured,
    composition: selected.properties.activeModules?.compositions || {},
    acceptance,
    qualificationClass: selected.properties.environment?.class,
    code: configured.code || profileCode,
    environment,
    composeFile,
    generatedDirectory,
    environmentFile,
    composePath: path.resolve(projectRoot, resolveTemplate(projectRoot, composeFile)),
    generatedRoot,
    environmentPath: path.join(generatedRoot, environmentFile),
  };
}
