#!/usr/bin/env node
/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/service/project/defaultProjectEnvironmentConfigurationService
 * @description Resolves project environment operation inputs from existing module configuration.
 * @layer tooling
 * @owner nTooling
 * @override Define customer deployment differences in the selected environment and runtime layers.
 */

import fs from 'node:fs';
import tooling from '../defaultToolingCommandService.js';
import path from 'node:path';
import runtimeProperties from '../../../../nConfig/config/properties.js';
import routerProperties from '../../../../nRouter/config/properties.js';
import httpHardening from '../../../../nRouter/src/service/defaultHttpHardeningService.js';
import configurationBindings from '../../../../nConfig/src/service/defaultConfigurationBindingService.js';
import configuration from '../../../../nConfig/src/service/DefaultFrameworkInitializerService.js';
import configurationProbe from './defaultProjectConfigurationProbeService.js';
import { readProjectManifest, readProjectPackage, resolveProjectCode, resolveTemplate, selectEnvironmentConfiguration } from './defaultProjectContainerConfigurationService.mjs';

/** Projects startup/readiness coordinates from actual backend server configuration. @param {string} projectRoot Project root. @param {string} environmentCode Optional selected environment. @param {Object} environmentVariables Launch bindings for the selected deployment. @returns {Object} Derived tooling inputs, not another persisted configuration authority. */
export function readProjectEnvironmentConfiguration(projectRoot, environmentCode = '', environmentVariables = process.env) {
  readProjectManifest(projectRoot);
  const inheritedProperties = {
    httpHardening: { cors: configurationBindings.resolve(routerProperties.httpHardening.cors, {}) },
    tooling: { acceptance: tooling.loadFrameworkToolingDefaults('acceptance') },
  };
  const selected = selectEnvironmentConfiguration(projectRoot, environmentCode, false, inheritedProperties, environmentVariables);
  const environment = selected.code;
  const properties = selected.properties;
  const environmentRoot = path.join(projectRoot, 'envs', environment);
  const project = readProjectPackage(projectRoot).nodics;
  const canonicalProjection = project?.runtimeModule !== false && project?.loadableByNodicsModuleLoader !== false &&
    (project?.runtimeModule === true || project?.loadableByNodicsModuleLoader === true);
  const runtimeCors = {};
  const backends = fs.readdirSync(environmentRoot, { withFileTypes: true }).filter(entry => entry.isDirectory()).flatMap(entry => {
    const packageFile = path.join(environmentRoot, entry.name, 'package.json');
    if (!fs.existsSync(packageFile)) return [];
    const metadata = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
    if (metadata.nodics?.kind !== 'server' || metadata.nodics.runtimeModule !== true || metadata.nodics.loadableByNodicsModuleLoader === false || metadata.nodics.retired === true) return [];
    const projected = canonicalProjection
      ? configurationProbe.read({ projectRoot, environment, server: entry.name, variables: environmentVariables })
      : { properties: configuration.readDeploymentConfiguration({ projectRoot, environmentCode: environment, serverCode: entry.name, environmentVariables }) };
    const runtime = projected.properties;
    const launch = metadata.nodics?.runtimeTooling || {};
    if (launch.enabled === false) return [];
    const cors = runtime.httpHardening?.cors;
    if (cors) {
      runtimeCors[entry.name] = cors.enabled === true ? { ...cors, originEndpoints: Object.fromEntries(
        httpHardening.resolveCorsEndpointOrigins(cors, runtime.servers?.options?.tls ?? null),
      ) } : cors;
    }
    const endpoint = runtime.servers?.default?.endpoint;
    if (!endpoint || !Number.isSafeInteger(endpoint.httpPort) || endpoint.httpPort < 1 || endpoint.httpPort > 65535)
      throw new Error('Runtime requires a valid configured HTTP port: ' + entry.name);
    // Reuse the runtime diagnostic limits without exposing transport settings or changing the application sink.
    const limits = runtime.log?.transports?.file?.fileErrorLog?.options;
    const defaults = runtimeProperties.log.transports.file.fileErrorLog.options;
    const consoleLimits = { bytes: Number(limits?.maxsize ?? defaults.maxsize), files: Number(limits?.maxFiles ?? defaults.maxFiles) };
    return [{ code: entry.name, moduleIndex: metadata.index, label: metadata.nodics.displayName || metadata.name,
      ...(launch.script ? {} : { command: 'nodics', args: ['start', '--environment=' + environment, '--server=' + entry.name] }),
      ...launch, consoleLimits, port: endpoint.httpPort, host: endpoint.httpHost || 'localhost', server: entry.name,
      httpsHost: endpoint.httpsHost, httpsPort: endpoint.httpsPort,
      ...(projected.ownershipEvidence ? { functionalModules: projected.ownershipEvidence.registrations
        .filter(registration => registration.ownershipScope === 'functional' && registration.clientCallable === true)
        .map(registration => registration.moduleName) } : {}),
      browserEndpoint: runtime.servers?.default?.browserEndpoint,
      ...(runtime.runtimeRole?.publication ? { publication: runtime.runtimeRole.publication } : {}),
      role: typeof runtime.runtimeRole === 'string' ? runtime.runtimeRole : runtime.runtimeRole?.code,
      asyncServerStartup: runtime.backofficeRegistration?.asyncServerStartup !== false,
      initializationProfiles: projected.initializationProfiles ?? Object.entries(runtime.data?.dataReleases?.initializationProfiles || {})
        .filter(([, profile]) => profile && typeof profile === 'object' && !Array.isArray(profile) && profile.enabled !== false)
        .map(([code, profile]) => ({ code, template: profile.template })) }];
  });
  applyRuntimeTopologyDefaults(backends);
  const moduleOrder = configuration.sortModules(backends.map(runtime => runtime.moduleIndex));
  backends.sort((left, right) => (left.order ?? moduleOrder.indexOf(left.moduleIndex)) - (right.order ?? moduleOrder.indexOf(right.moduleIndex)));
  const topology = properties.tooling?.topology || {};
  const stateDirectory = topology.stateDirectory || tooling.environmentOutput(environment, 'local-topology');
  return {
    projectCode: resolveProjectCode(projectRoot),
    environment,
    cors: properties.httpHardening?.cors || inheritedProperties.httpHardening.cors,
    runtimeCors,
    composition: properties.activeModules?.compositions || {},
    topology: { ...topology, stateDirectory, groups: { backends } },
    stateDirectory: path.resolve(projectRoot, resolveTemplate(projectRoot, stateDirectory)),
    acceptance: properties.tooling?.acceptance || {},
    ...(properties.test?.runtimeTopology ? { runtimeTopology: properties.test.runtimeTopology } : {}),
  };
}

/**
 * Reads Framework policy and optional project testing inputs for an explicitly selected runtime.
 * @param {string} projectRoot Customer project root.
 * @param {Object} configuration Existing selected environment projection.
 * @param {string|Object} selection Exact server or unique semantic runtime role.
 * @param {Object} environmentVariables Explicit test input bindings, never command arguments containing secrets.
 * @param {string[]} [inputNames] Requested fixture groups for this receiver only.
 * @returns {Object} Detached acceptance inputs without activating providers or listeners.
 */
export function projectRuntimeAcceptance(projectRoot, configuration, selection, environmentVariables = process.env, inputNames) {
  return projectRuntimeAcceptanceContext(projectRoot, configuration, selection, environmentVariables, inputNames).acceptance;
}

/** Read a selected receiver once for offline commands that need both fixture inputs and layered owner policy. */
export function projectRuntimeAcceptanceContext(projectRoot, configuration, selection, environmentVariables = process.env, inputNames) {
  const runtime = projectRuntime(configuration, selection);
  const effective = configurationProbe.read({
    projectRoot, environment: configuration.environment, server: runtime.server,
    variables: environmentVariables,
  });
  const defaults = configurationBindings.merge(configuration.acceptance || {}, effective.properties.tooling?.acceptance || {});
  const acceptance = readProjectAcceptanceInputs(projectRoot, configuration, runtime, defaults, effective.properties, environmentVariables, inputNames);
  return { acceptance, properties: effective.properties };
}

/**
 * Reads acceptance-only data through the existing nConfig binding semantics.
 * @param {string} projectRoot Customer project root, never a Framework application identity.
 * @param {Object} environmentProfile Selected environment metadata.
 * @param {Object} runtime Explicitly selected receiver.
 * @param {Object} defaults Existing Framework/runtime acceptance policy.
 * @param {Object} properties Effective nConfig values available to ordinary references.
 * @param {Object} environmentVariables Explicit binding inputs; defaults to the launch environment.
 * @param {string[]} [inputNames] Limit resolution to named input groups for the selected receiver.
 * @returns {Object} Detached command inputs; no startup configuration, authority or execution is created.
 * @override Callers may still pass their existing acceptance/acceptanceConfiguration objects directly.
 */
export function readProjectAcceptanceInputs(projectRoot, environmentProfile, runtime, defaults = {}, properties = {}, environmentVariables = process.env, inputNames) {
  const root = fs.realpathSync(projectRoot);
  const environment = environmentProfile.environment;
  if (typeof environment !== 'string' || !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(environment) ||
      ['.', '..'].includes(environment)) throw new Error('Acceptance inputs require the selected environment metadata');
  const files = [
    path.join(root, 'test/fixtures/acceptance.json'),
    path.join(root, 'test/fixtures/acceptance', environment + '.json'),
  ];
  if (inputNames !== undefined && (!Array.isArray(inputNames) ||
    inputNames.some(name => typeof name !== 'string' || !name.trim())))
    throw new Error('Select named acceptance input groups');
  const select = values => inputNames === undefined ? values :
    Object.fromEntries(Object.entries(values).filter(([name]) => inputNames.includes(name)));
  let selected = configurationBindings.merge({}, select(defaults));
  let context;
  for (const file of files) {
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    if (!stat) continue;
    if (!stat.isFile() || fs.realpathSync(file) !== file)
      throw new Error('Acceptance input must be a regular project-owned testing file: ' + file);
    const input = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!input || typeof input !== 'object' || Array.isArray(input))
      throw new Error('Acceptance input must contain a named input object: ' + file);
    context ||= configuration.deploymentPropertyContext({ projectRoot: root, environmentCode: environment, serverCode: runtime.server, environmentVariables });
    const resolved = configurationBindings.resolve(select(input), properties, {
      ...context, roots: { ...context.roots, file: path.dirname(file) },
    });
    selected = configurationBindings.merge(selected, resolved);
  }
  return selected;
}

function runtimeCode(runtime) {
  return runtime?.code || runtime?.server || '';
}

function mergeDependency(runtime, dependency) {
  const existing = new Set([].concat(runtime.dependsOn || []).filter(Boolean));
  existing.add(dependency);
  runtime.dependsOn = [...existing];
}

function mergeReadinessCheck(runtime, check) {
  const checks = [].concat(runtime.readinessChecks || []);
  if (!checks.some(item => item && item.label === check.label && item.path === check.path)) checks.push(check);
  runtime.readinessChecks = checks;
}

function applyRuntimeTopologyDefaults(backends) {
  const matches = backends.filter(runtime => runtime.role === 'PLATFORM');
  if (matches.length > 1) throw new Error('Platform startup requires a unique configured PLATFORM role');
  const [platform] = matches;
  if (!platform) return;
  const platformCode = runtimeCode(platform);
  for (const runtime of backends) {
    if (runtime !== platform) mergeDependency(runtime, platformCode);
  }
  if (Array.isArray(platform.functionalModules) && !platform.functionalModules.includes('backoffice')) return;
  mergeReadinessCheck(platform, {
    label: 'BackOffice public bootstrap',
    path: '/nodics/backoffice/v0/bootstrap/public',
    headers: { 'x-nodics-client-contract-version': '1' }
  });
}

/** Constructs an HTTP origin from one explicitly selected, configured runtime. @param {Object} configuration Resolved deployment projection. @param {string|Object} code Declared backend code or semantic role selector. @param {string} group Topology group. @param {string} address Runtime listener, configured secure listener, or explicitly published browser endpoint. @returns {string} Validated origin; missing or ambiguous selections reject. */
export function projectEndpointUrl(configuration, code, group = 'backends', address = 'runtime') {
  if (group !== 'backends') throw new Error('Select a valid endpoint group');
  if (!['runtime', 'secure', 'published'].includes(address)) throw new Error('Select a valid endpoint address');
  const runtime = projectRuntime(configuration, code);
  if (address === 'published' && !runtime.browserEndpoint) throw new Error('Published endpoint is not configured');
  let endpoint = runtime;
  if (address === 'published') endpoint = { host: runtime.browserEndpoint.httpHost || '', port: runtime.browserEndpoint.httpPort };
  if (address === 'secure') {
    if (runtime.httpsPort !== undefined) endpoint = { protocol: 'https', host: runtime.httpsHost, port: runtime.httpsPort };
    else if (runtime.protocol !== 'https') throw new Error('The selected acceptance receiver requires a configured HTTPS endpoint');
  }
  const { host = 'localhost', protocol = 'http', port } = endpoint;
  if (!['http', 'https'].includes(protocol) || typeof host !== 'string' || !host || ['0.0.0.0', '::', '[::]'].includes(host) || /[\s\\/@?#]/.test(host) ||
      !Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error('Invalid configured endpoint: ' + code);
  const hostname = host.includes(':') && !host.startsWith('[') ? '[' + host + ']' : host;
  const url = new URL(protocol + '://' + hostname + ':' + port);
  return url.origin;
}

/** Resolves an explicitly selected application composition using nConfig. @param {Object} compositionConfig Declared application composition. @param {string} value Optional selection override. @returns {Object} Selected domains. */
export function resolveDomainComposition(compositionConfig = {}, value = '') {
  return configurationBindings.resolveDomainComposition(compositionConfig, value, process.env);
}

/** Reads application composition from the same project/environment properties used by runtime activation. @param {string} projectRoot Project root. @param {string} environmentCode Selected environment. @param {string} compositionCode Explicit composition. @returns {Object} Selected composition. */
export function readProjectEnvironmentComposition(projectRoot, environmentCode = '', compositionCode = '') {
  const { properties } = selectEnvironmentConfiguration(projectRoot, environmentCode);
  const compositions = properties.activeModules?.compositions || {};
  const selected = compositionCode || (Object.keys(compositions).length === 1 ? Object.keys(compositions)[0] : '');
  if (!selected || !Object.prototype.hasOwnProperty.call(compositions, selected)) throw new Error('Select an available application composition code');
  return resolveDomainComposition(compositions[selected]);
}

/** Selects an explicit backend CORS policy origin for API acceptance without contacting or starting a frontend. @param {Object} configuration Resolved environment projection. @param {string} code Security endpoint identity. @param {Object|string} receiver Optional runtime selector. @returns {string} Configured allowed origin. */
export function projectCorsOrigin(configuration, code, receiver) {
  const cors = (receiver ? configuration.runtimeCors?.[projectRuntime(configuration, receiver).server] : configuration.cors) || {};
  const unavailable = 'Select an enabled CORS policy origin: ' + code;
  if (cors.enabled !== true || cors.originEndpointOverrides?.[code] === false) throw new Error(unavailable);
  const receivers = Object.values(configuration.runtimeCors || {});
  if (!receiver && receivers.length) {
    const shared = new Set();
    for (const policy of receivers) {
      if (policy.enabled !== true) continue;
      const selected = httpHardening.resolveCorsEndpointOrigins(policy).get(code);
      if (selected && httpHardening.resolveAllowedOrigin(selected, policy)) shared.add(selected);
    }
    if (shared.size !== 1) throw new Error(unavailable);
    const [origin] = shared;
    if (cors.deniedOrigins?.includes(origin)) throw new Error('CORS policy denies origin: ' + code);
    return origin;
  }
  const origin = httpHardening.resolveCorsEndpointOrigins(cors).get(code);
  if (!origin) throw new Error(unavailable);
  if (!httpHardening.resolveAllowedOrigin(origin, cors)) throw new Error('CORS policy denies origin: ' + code);
  return origin;
}

/** Selects one declared backend by code, server, semantic role or active functional module. Missing/ambiguous matches fail; discovery never activates capabilities. @param {Object} configuration Resolved deployment. @param {string|Object} selection Explicit runtime selection. @returns {Object} Existing topology descriptor. */
export function projectRuntime(configuration, selection) {
  const selector = typeof selection === 'string' ? { server: selection } : selection;
  if (!selector || typeof selector !== 'object' || Array.isArray(selector) ||
      Object.keys(selector).length !== 1 || !['server', 'role', 'module'].some(key => typeof selector[key] === 'string' && selector[key]))
    throw new Error('Select one configured endpoint by server, role or functional module');
  const matches = (configuration.topology?.groups?.backends || []).filter(runtime => runtime.enabled !== false &&
    (selector.module ? runtime.functionalModules?.includes(selector.module) :
      selector.role ? runtime.role === selector.role : runtime.code === selector.server || runtime.server === selector.server));
  if (matches.length !== 1) throw new Error('Select one configured endpoint: ' + JSON.stringify(selector));
  return matches[0];
}

/** Selects a declared enabled initialization profile, using an explicit code or a unique template match. @param {Object} runtime Selected topology descriptor. @param {string} code Optional explicit profile code. @param {string} template Optional framework template. @returns {string} Declared profile identity. */
export function projectInitializationProfile(runtime, code = '', template = '') {
  const matches = (runtime.initializationProfiles || []).filter(profile => code ? profile.code === code : !template || profile.template === template);
  if (matches.length !== 1) throw new Error('Select one enabled initialization profile for ' + runtime.server);
  return matches[0].code;
}
