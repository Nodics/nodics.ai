/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nTooling/service/project/defaultProjectRemoteModuleReviewService
 * @description Compares explicit remote requests with the selected deployment and inert Workflow actions.
 * @layer service
 * @owner nTooling
 * @override Keep discovery advisory. Only deployment metadata selects requests and Profile authorizes them.
 */
const path = require('node:path');
const { isDeepStrictEqual } = require('node:util');
const projection = require('./defaultProjectConfigurationProbeService');
const initializer = require('../../../../nConfig/src/service/DefaultFrameworkInitializerService');

module.exports = {
    /**
     * Reuse nConfig's bounded child and sanitized errors. Only the review projection leaves the child.
     * @param {Object} options Exact environment, server and optional node.
     * @returns {Object} Public names and placement evidence.
     */
    read: function (options) {
        const reader = {
            ...projection,
            /** Use the name-only review entry with nConfig's existing environment and process limits.
             * @param {Object} selection Exact server and optional node coordinates.
             * @returns {Object} Child command and private launch options.
             */
            childRequest: function (selection) {
                const child = projection.childRequest(selection);
                child.args[0] = __filename;
                return child;
            }
        };
        return reader.read(options);
    },

    /**
     * Project enabled servers and their selected nodes without starting a runtime or persisting a proposal.
     * @param {string} projectRoot Validated project root.
     * @param {string} environment Explicit environment directory name.
     * @returns {Object[]} Review rows in deployment order.
     */
    review: function (projectRoot, environment) {
        projection.validateSelector('environment', environment);
        const roots = { environment: path.join(projectRoot, 'envs', environment) };
        const servers = initializer.discoverDeploymentServers({ roots })
            .filter(server => server.metadata.nodics.runtimeTooling?.enabled !== false);
        if (!servers.length) throw new Error('Remote module review requires an enabled backend');
        return servers.flatMap(({ code: server }) => {
            const selection = { projectRoot, environment, server, inheritEnvironment: true };
            const { report, nodes } = this.read(selection);
            return [report, ...nodes.map(node => this.read({ ...selection, node }).report)];
        });
    },

    /**
     * Read only the current projection's owners. Workflow filters unavailable and governed-only actions.
     * @param {Object} selection Canonical nConfig child coordinates.
     * @returns {Promise<Object>} Review for one placement and its discovered node names.
     */
    resolve: async function (selection) {
        const { properties } = await projection.resolve(selection);
        const topology = SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology();
        const registry = SERVICE.DefaultProcessActionAdapterRegistryService;
        const actions = registry ? registry.availableDeployedActions() : [];
        const report = this.describe(selection, properties, topology, actions);
        const nodes = topology.filter(row => row.serverCode === selection.server && row.nodeCode)
            .map(row => row.nodeCode);
        return { report, nodes };
    },

    /**
     * Preserve report order and compare exact scope membership independently of declaration order.
     * @param {Object} selection Caller coordinates.
     * @param {Object} properties Private effective configuration.
     * @param {Object[]} topology Actual deployment graph, including remote-only exclusions.
     * @param {Object[]} actions Owner-selected Workflow actions, including local actions.
     * @returns {Object} Names only, with all matching owner placements and no inferred grants.
     */
    describe: function ({ server, node, environment }, properties, topology, actions) {
        const peers = topology.filter(row => row.environmentCode === environment &&
            row.projectCode === properties.runtimeIdentity.projectCode);
        const matches = peers.filter(row => row.serverCode === server && row.nodeCode === (node || null));
        const requested = properties.runtimeIdentity.remoteModules ?? [];
        const token = properties.authSecurity?.internalToken;
        const pattern = token?.moduleNamePattern && new RegExp(token.moduleNamePattern);
        if (matches.length !== 1 || !Array.isArray(requested) || new Set(requested).size !== requested.length ||
            !Array.isArray(matches[0].remoteModuleGrants) ||
            !isDeepStrictEqual(matches[0].remoteModuleGrants.slice().sort(), requested.slice().sort())) {
            throw new Error('Remote module request and deployment placement disagree');
        }
        const caller = matches[0];
        const owns = (row, name) => row.modules.includes(name) && !row.remoteModules.includes(name);
        const targets = new Map();
        const target = name => {
            if (typeof name !== 'string' || !name || (pattern && !pattern.test(name))) {
                throw new Error('Invalid remote module name');
            }
            if (!targets.has(name)) {
                const owners = peers.filter(row => row !== caller && owns(row, name)).map(row => ({
                    server: row.serverCode, ...(row.nodeCode && { node: row.nodeCode }),
                    publication: row.runtimeRole.publication
                }));
                targets.set(name, { moduleName: name, owners, sources: [], actions: [] });
            }
            return targets.get(name);
        };
        const declared = requested.map(target);
        const common = (name, source) => {
            if (name && !owns(caller, name)) target(name).sources.push(source);
        };
        common(properties.profileModuleName, 'profileModuleName');
        const registration = properties.backofficeRegistration;
        if (registration && registration.enabled !== false) common(registration.moduleName, 'backofficeRegistration');
        for (const action of actions) {
            const authority = (action.remote || action.callbackTarget)?.targetAuthority;
            if (!authority) continue;
            if (typeof action.operation !== 'string' || typeof authority.publication !== 'string') {
                throw new Error('Incomplete Workflow target');
            }
            const row = target(action.moduleName);
            if (!row.sources.includes('workflow')) row.sources.push('workflow');
            row.actions.push({ operation: action.operation, publication: authority.publication });
        }
        for (const row of declared) {
            if (!row.sources.length) row.sources.push('integration');
        }
        const unrequested = [...targets.values()].filter(row => !requested.includes(row.moduleName));
        return { server, ...(node && { node }), declared, unrequested };
    }
};

if (require.main === module) {
    const options = JSON.parse(process.argv[2]);
    process.argv = process.argv.slice(0, 2);
    projection.runCli.call(module.exports, options);
}
