/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nTooling/service/project/defaultProjectRuntimeStartService
 * @description Starts a project Nodics runtime server from discoverable server metadata while keeping startup mechanics in framework tooling.
 * @layer service
 * @owner nTooling
 * @override Projects customize runtime server folders and package metadata; framework tooling owns package resolution and start execution.
 */

const fs = require('node:fs');
const path = require('node:path');
const moduleUtils = require('../../../../nConfig/src/utils/utils');
const localRuntimeCredentials = require('./defaultProjectLocalRuntimeCredentialService');

module.exports = {
    /**
     * Builds an origin from the selected topology runtime, including IPv6 hosts.
     * @param {Object} runtime Resolved protocol, host and port.
     * @returns {string} Runtime origin; later layers may replace address selection.
     */
    runtimeOrigin: function (runtime) {
        const protocol = runtime.protocol || 'http';
        const host = runtime.host || 'localhost';
        const port = runtime.port;
        const hostname = String(host).includes(':') && !String(host).startsWith('[') ? '[' + host + ']' : host;
        return protocol + '://' + hostname + ':' + String(port);
    },

    /**
     * Performs a bounded readiness GET without following redirects.
     * @param {string} url Selected dependency URL.
     * @param {Object} options Request headers and timeoutMs.
     * @returns {Promise<Response>} Response; transport and deadline failures reject.
     */
    boundedFetch: async function (url, options) {
        const timeoutMs = Number(options.timeoutMs || 5000);
        return fetch(url, {
            method: 'GET', redirect: 'error', headers: options.headers || {},
            signal: AbortSignal.timeout(timeoutMs)
        });
    },

    /**
     * Rejects retired project descriptors.
     * @param {string} projectRoot Project root.
     * @returns {Object} Empty descriptor for older internal callers.
     */
    readManifest: function (projectRoot) {
        const descriptorPath = path.join(projectRoot, 'nodics.project.json');
        if (fs.existsSync(descriptorPath)) {
            throw new Error('Unsupported nodics.project.json; project runtime startup is derived from package.json and envs/* server package metadata.');
        }
        return {};
    },

    /**
     * Reads the project package metadata.
     * @param {string} projectRoot Project root.
     * @returns {Object} Parsed package metadata.
     */
    readProjectPackage: function (projectRoot) {
        const packagePath = path.join(projectRoot, 'package.json');
        if (!fs.existsSync(packagePath)) {
            throw new Error('Missing package.json in project root: ' + projectRoot);
        }
        return JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    },

    /**
     * Resolves canonical project identity from package.json.name.
     * @param {string} projectRoot Project root.
     * @returns {string} Canonical project code.
     */
    resolveProjectCode: function (projectRoot) {
        const projectCode = this.readProjectPackage(projectRoot).name;
        if (!projectCode || !/^[a-zA-Z][a-zA-Z0-9._-]*$/.test(projectCode)) {
            throw new Error('package.json requires a stable Nodics project name');
        }
        return projectCode;
    },

    /**
     * Selects the declared Local deployment. Unclassified starter trees retain the folder convention.
     * @param {string} projectRoot Project root.
     * @returns {string} Local environment name.
     */
    conventionalLocalEnvironmentName: function (projectRoot) {
        if (typeof projectRoot !== 'string') {
            projectRoot = process.cwd();
        }
        const initializer = require('../../../../nConfig/src/service/DefaultFrameworkInitializerService');
        const environments = initializer.discoverDeploymentEnvironments(projectRoot);
        if (environments.some(item => item.metadata.nodics.deploymentClass || item.metadata.nodics.environmentClass)) {
            const { selectEnvironmentConfiguration } = require('./defaultProjectContainerConfigurationService.mjs');
            const selected = selectEnvironmentConfiguration(projectRoot);
            if (selected.properties.environment?.class !== 'LOCAL')
                throw new Error('Select an explicit project environment for a non-Local deployment');
            return selected.code;
        }
        const projectSegment = String(this.resolveProjectCode(projectRoot)).split('.').filter(Boolean).pop() || 'project';
        return projectSegment + 'Local';
    },

    /**
     * Resolves the framework checkout used by a project runtime.
     * @param {string} projectRoot Project root.
     * @param {Object} environment Environment values.
     * @returns {{ path: string, available: boolean }} Selected root and package availability.
     */
    inspectFrameworkRoot: function (projectRoot, environment) {
        const configuredRoot = environment.NODICS_FRAMEWORK_ROOT;
        const frameworkRoot = configuredRoot
            ? path.resolve(projectRoot, configuredRoot)
            : path.resolve(__dirname, '../../../../../../');
        const available = fs.existsSync(path.join(frameworkRoot, 'package.json')) &&
            fs.existsSync(path.join(frameworkRoot, 'nodics.foundation', 'package.json'));
        return { path: frameworkRoot, available };
    },

    /** Returns the selected Framework checkout or refuses a missing installation. */
    resolveFrameworkRoot: function (projectRoot, environment) {
        const selected = this.inspectFrameworkRoot(projectRoot, environment);
        if (!selected.available) {
            throw new Error(
                'Unable to resolve Nodics framework root for project runtime. ' +
                'Set NODICS_FRAMEWORK_ROOT for this process or install the declared Nodics Framework dependency.'
            );
        }
        return selected.path;
    },

    /**
     * Resolves a framework package root directly from the framework checkout.
     * @param {string} frameworkRoot Framework root.
     * @param {string} packageName Package name.
     * @returns {string} Package root.
     */
    packageRoot: function (frameworkRoot, packageName) {
        const packageRoot = path.join(frameworkRoot, packageName);
        if (!fs.existsSync(path.join(packageRoot, 'package.json'))) {
            throw new Error('Unable to resolve framework package `' + packageName + '` from ' + frameworkRoot);
        }
        return packageRoot;
    },

    /**
     * Reads one server package metadata file.
     * @param {string} packagePath Server package path.
     * @returns {Object} Package metadata.
     */
    readPackage: function (packagePath) {
        return JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    },

    /**
     * Builds a useful retirement message from server package metadata.
     * @param {string} serverCode Runtime server code.
     * @param {Object} metadata Server package metadata.
     * @returns {string} Retirement message.
     */
    retiredMessage: function (serverCode, metadata) {
        const nodics = metadata.nodics || {};
        const replacements = [].concat(nodics.replacementServers || []);
        return [
            'Project runtime server is retired: ' + serverCode + '.',
            replacements.length ? 'Use ' + replacements.join(' or ') + ' instead.' : ''
        ].filter(Boolean).join(' ');
    },

    /**
     * Discovers one runtime server from the selected environment folder.
     * @param {string} projectRoot Project root.
     * @param {string} environmentName Environment name.
     * @param {string} serverCode Runtime server code.
     * @returns {Object} Server declaration.
     */
    discoverServer: function (projectRoot, environmentName, serverCode, environment = {}) {
        const environmentRoot = path.join(projectRoot, 'envs', environmentName);
        const candidates = [
            serverCode,
            serverCode.endsWith('Server') ? serverCode : serverCode + 'Server'
        ].filter((candidate, index, values) => values.indexOf(candidate) === index);
        for (const candidate of candidates) {
            const packagePath = path.join(environmentRoot, candidate, 'package.json');
            if (!fs.existsSync(packagePath)) continue;
            const metadata = this.readPackage(packagePath);
            const nodics = metadata.nodics || {};
            if (nodics.retired) throw new Error(this.retiredMessage(serverCode, metadata));
            if (nodics.kind !== 'server') {
                throw new Error('Discovered project runtime is not a server: ' + candidate);
            }
            if (!moduleUtils.isRuntimeModule(metadata))
                throw new Error('Project runtime server is disabled: ' + candidate);
            const frameworkRoot = nodics.runtimeModuleRoots === undefined && nodics.extends?.length
                ? this.resolveFrameworkRoot(projectRoot, environment) : undefined;
            const roots = moduleUtils.configurationModuleRoots(nodics, frameworkRoot, projectRoot);
            return {
                environment: environmentName,
                server: candidate,
                moduleRoots: [...new Set(['nodics.foundation', ...roots, '{project}'])]
            };
        }
        throw new Error('Unknown project runtime server `' + serverCode + '` in envs/' + environmentName);
    },

    /**
     * Resolves the selected environment before server metadata is loaded.
     * @param {string} projectRoot Project root.
     * @param {Object} environment Environment values.
     * @returns {string} Environment name.
     */
    resolveEnvironmentName: function (projectRoot, environment) {
        if (typeof projectRoot !== 'string') {
            environment = projectRoot || {};
            projectRoot = process.cwd();
        }
        return environment.E || environment.ENV || environment.NODICS_ENVIRONMENT ||
            this.conventionalLocalEnvironmentName(projectRoot);
    },

    /**
     * Resolves effective module roots for one project runtime server.
     * @param {string} projectRoot Project root.
     * @param {string} frameworkRoot Framework root.
     * @param {Object} server Project server declaration.
     * @returns {string[]} Runtime module roots.
     */
    resolveModuleRoots: function (projectRoot, frameworkRoot, server) {
        const declaredRoots = [].concat(server.moduleRoots || []);
        const normalizedRoots = declaredRoots.includes('nodics.foundation')
            ? declaredRoots
            : ['nodics.foundation'].concat(declaredRoots);
        const moduleRoots = normalizedRoots.map(moduleName => {
            if (moduleName === '{project}') return projectRoot;
            return this.packageRoot(frameworkRoot, moduleName);
        });
        if (!moduleRoots.includes(projectRoot)) moduleRoots.push(projectRoot);
        return moduleRoots;
    },

    /**
     * Resolves a server declaration and protects retired runtime aliases.
     * @param {string} projectRoot Project root.
     * @param {string} serverCode Runtime server code.
     * @param {Object} environment Environment values.
     * @returns {Object} Runtime server declaration.
     */
    resolveServer: function (projectRoot, serverCode, environment, legacyEnvironment) {
        if (serverCode && typeof serverCode === 'object' && typeof environment === 'string') {
            serverCode = environment;
            environment = legacyEnvironment;
        }
        return this.discoverServer(projectRoot, this.resolveEnvironmentName(projectRoot, environment), serverCode, environment);
    },

    /** Returns derived topology for startup admission without starting a runtime. */
    readStartupTopology: async function (projectRoot, environmentName) {
        const module = await import('./defaultProjectEnvironmentConfigurationService.mjs');
        return module.readProjectEnvironmentConfiguration(projectRoot, environmentName);
    },

    /** Selects the current runtime from derived environment topology. */
    selectStartupRuntime: function (profile, server) {
        const runtimes = [].concat(profile.topology && profile.topology.groups && profile.topology.groups.backends || []);
        return runtimes.find(runtime => runtime.code === server.server || runtime.server === server.server);
    },

    /**
     * Confirms an nSystem readiness response before start or qualification can proceed.
     * Older status-only envelopes retain their meaning; a supplied owner code must identify readiness.
     */
    assertSystemReadinessResponse: async function (response, label) {
        let body;
        try {
            body = await response.json();
        } catch (error) {
            if (response.ok) throw new Error(label + ' returned invalid JSON');
        }
        if (body?.data?.status === 'DOWN' && Array.isArray(body.data.checks) && body.data.checks.some(check =>
            check?.name === 'backofficeRegistration' && check.required === true && check.status === 'DOWN' &&
            check.reasonCode === 'BACKOFFICE_REGISTRATION_REPAIR_REQUIRED')) {
            const failure = new Error(label + ' registration requires metadata or deployment scope repair');
            failure.code = 'BACKOFFICE_REGISTRATION_REPAIR_REQUIRED';
            throw failure;
        }
        if (!response.ok) throw new Error(label + ' HTTP ' + response.status);
        if (body?.data?.status !== 'UP' || (body.code !== undefined && body.code !== 'SUC_SYS_HEALTH_READY')) {
            throw new Error(label + ' nSystem readiness is not UP');
        }
        return body;
    },

    /** Probes one dependent runtime readiness endpoint and its declared admission checks. */
    probeStartupDependency: async function (dependency) {
        const origin = this.runtimeOrigin(dependency);
        const systemCheck = { label: 'Runtime readiness', path: dependency.readyPath || '/nodics/system/v0/health/ready' };
        const checks = [systemCheck]
            .concat(dependency.readinessChecks || []);
        for (const check of checks) {
            const url = origin + check.path;
            let response;
            try {
                response = await this.boundedFetch(url, {
                    headers: check.headers || {},
                    timeoutMs: check.timeoutMs || dependency.dependencyTimeoutMs || 5000
                });
            } catch (error) {
                throw new Error((check.label || 'Readiness check') + ' is unreachable at ' + url);
            }
            if (check === systemCheck) {
                await this.assertSystemReadinessResponse(response, dependency.label || dependency.code || check.label);
                continue;
            }
            const admitted = check.expectedStatuses?.length ? check.expectedStatuses.includes(response.status) : response.ok;
            if (!admitted) {
                throw new Error((check.label || 'Readiness check') + ' returned HTTP ' + String(response.status) + ' at ' + url);
            }
        }
        return true;
    },

    /** Enforces strict dependency startup when the selected runtime disables async startup. */
    enforceStartupDependencies: async function (projectRoot, server) {
        const profile = await this.readStartupTopology(projectRoot, server.environment);
        const current = this.selectStartupRuntime(profile, server);
        if (!current || current.asyncServerStartup !== false) return true;
        const runtimes = [].concat(profile.topology && profile.topology.groups && profile.topology.groups.backends || []);
        const dependencies = [].concat(current.dependsOn || []);
        for (const dependencyCode of dependencies) {
            const dependency = runtimes.find(runtime => runtime.code === dependencyCode || runtime.server === dependencyCode);
            if (!dependency) {
                throw new Error(server.server + ' startup blocked because dependency `' + dependencyCode + '` is not declared in topology');
            }
            try {
                await this.probeStartupDependency(dependency);
            } catch (error) {
                throw new Error(server.server + ' startup blocked because required runtime `' + dependency.label + '` is unavailable: ' + error.message);
            }
        }
        return true;
    },

    /**
     * Starts a project runtime server.
     * @param {Object} options Start options.
     * @param {string} options.projectRoot Project root.
     * @param {string} options.serverCode Runtime server code.
     * @param {Object} options.environment Environment values.
     * @returns {void}
     */
    start: async function (options) {
        const projectRoot = path.resolve(options.projectRoot || process.cwd());
        let environment = options.environment || process.env;
        this.readManifest(projectRoot);
        const server = this.resolveServer(projectRoot, options.serverCode, environment);
        environment = localRuntimeCredentials.mergeEnvironment(projectRoot, server.environment || this.resolveEnvironmentName(projectRoot, environment), environment);
        const frameworkRoot = this.resolveFrameworkRoot(projectRoot, environment);
        const foundationRoot = this.packageRoot(frameworkRoot, 'nodics.foundation');
        const foundation = require(foundationRoot);
        const moduleRoots = this.resolveModuleRoots(projectRoot, frameworkRoot, server);
        await this.enforceStartupDependencies(projectRoot, server);

        const previous = Object.fromEntries(
            [...new Set(Object.keys(environment).concat(['S', 'E', 'NODICS_NODE']))]
                .map(key => [key, process.env[key]])
        );
        for (const [key, value] of Object.entries(environment)) {
            if (value !== undefined && value !== null) process.env[key] = String(value);
        }
        process.env.S = server.server;
        process.env.E = server.environment || this.resolveEnvironmentName(projectRoot, environment);
        if (environment.NODICS_NODE) process.env.NODICS_NODE = environment.NODICS_NODE;
        try {
            return await foundation.start(Object.freeze({
                NODICS_HOME: foundationRoot, CUSTOM_HOME: projectRoot,
                MODULE_ROOTS: Object.freeze(moduleRoots),
                defaultEnvironment: process.env.E, defaultServer: server.server
            }));
        } finally {
            for (const key of Object.keys(previous)) {
                if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key];
            }
        }
    },

    /**
     * Executes a selected project server clean/build through startup's topology authority.
     * @param {Object} options Project, server and lifecycle coordinates.
     * @returns {Promise<boolean>} Lifecycle result.
     */
    lifecycle: async function (options) {
        if (!['cleanAll', 'buildAll'].includes(options.method)) throw new Error('Unsupported project lifecycle method: ' + options.method);
        const projectRoot = path.resolve(options.projectRoot || process.cwd());
        const environment = options.environment || process.env;
        this.readManifest(projectRoot);
        const serverCode = options.serverCode || environment.S || environment.SERVER;
        if (!serverCode) throw new Error('Select a server with --server=<code> or SERVER before project clean/build');
        const server = this.resolveServer(projectRoot, serverCode, environment);
        const frameworkRoot = this.resolveFrameworkRoot(projectRoot, environment);
        const foundationRoot = this.packageRoot(frameworkRoot, 'nodics.foundation');
        // Lifecycle commands run in their own process. Match nConfig's environment
        // selection to the topology already resolved by this command, then restore it.
        const previous = { S: process.env.S, E: process.env.E, NODICS_NODE: process.env.NODICS_NODE };
        process.env.S = server.server;
        process.env.E = server.environment || environment.E || environment.ENV;
        if (environment.NODICS_NODE) process.env.NODICS_NODE = environment.NODICS_NODE;
        try {
            return await require(foundationRoot)[options.method]({
                NODICS_HOME: foundationRoot, CUSTOM_HOME: projectRoot,
                MODULE_ROOTS: this.resolveModuleRoots(projectRoot, frameworkRoot, server),
                defaultEnvironment: server.environment || environment.E || environment.ENV,
                defaultServer: server.server,
                ...(options.sourceOnly === true ? { sourceOnly: true } : {})
            });
        } finally {
            for (const key of Object.keys(previous)) {
                if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key];
            }
        }
    },

    /**
     * CLI bridge used by nTooling's node-script command handler.
     * @param {string[]} args Command arguments.
     * @param {Object} environment Environment values.
     * @returns {void}
     */
    runCli: function (args = process.argv.slice(2), environment = process.env) {
        const selected = args.find(value => value.startsWith('--server='));
        const environmentArg = args.find(value => value.startsWith('--environment='));
        const nodeArg = args.find(value => value.startsWith('--node='));
        const effectiveEnvironment = Object.assign({}, environment,
            environmentArg ? { E: environmentArg.slice('--environment='.length), ENV: environmentArg.slice('--environment='.length) } : {},
            nodeArg ? { NODICS_NODE: nodeArg.slice('--node='.length) } : {});
        const lifecycle = args.find(value => value.startsWith('--lifecycle='));
        const sourceOnly = args.includes('--source-only');
        if (sourceOnly && lifecycle !== '--lifecycle=buildAll') throw new Error('--source-only requires a selected-server build');
        const serverCode = selected ? selected.slice('--server='.length) : args.find(value => !value.startsWith('-')) || environment.S || environment.SERVER;
        if (lifecycle) return this.lifecycle({
            projectRoot: environment.NODICS_PROJECT_ROOT || process.cwd(),
            method: lifecycle.slice('--lifecycle='.length), serverCode, environment: effectiveEnvironment, sourceOnly
        });
        if (!serverCode) throw new Error('Select a server with --server=<code> or SERVER');
        return this.start({ projectRoot: environment.NODICS_PROJECT_ROOT || process.cwd(), serverCode, environment: effectiveEnvironment });
    }
};

if (require.main === module) {
    try {
        Promise.resolve(module.exports.runCli()).catch(error => { console.error(error); process.exitCode = 1; });
    } catch (error) {
        console.error(error && error.stack ? error.stack : error);
        process.exitCode = 1;
    }
}
