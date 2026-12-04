/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cronjob/service/node/DefaultCronJobNodeDownHandlerService
 * @description Handles cronjob responsibility takeover when a remote node goes down.
 * @layer service
 * @owner cronjob
 * @override Project modules may override this handler to customize failover ownership and restart behavior.
 */
module.exports = {
    /**
     * Initializes the node-down handler during service loading.
     *
     * @param {Object} options Loader options supplied during startup.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Finalizes the node-down handler after service loading.
     *
     * @param {Object} options Loader options supplied during startup.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Validates node-down pipeline input before responsibility takeover.
     *
     * @param {Object} request Pipeline request containing module name and remote node.
     * @param {Object} response Pipeline response.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     */
    validateRequest: function (request, response, process) {
        if (!request.moduleName) {
            process.error(request, response, new CLASSES.NodicsError('ERR_JOB_00003', 'Invalid moduleName'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**
     * Starts jobs previously assigned to a down remote node on the current node.
     *
     * @param {Object} request Pipeline request containing module and remote node details.
     * @param {Object} response Pipeline response receiving success data.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     */
    handleResponsibilities: function (request, response, process) {
        this.startTenantSpecificJobs(request.moduleName, request.remoteNode, NODICS.getActiveTenants()).then(success => {
            response.success = success;
            process.nextSuccess(request, response);
        }).catch(error => {
            process.error(request, response, error);
        });
    },

    /**
     * Loads eligible jobs for a remote node and starts temporary local scheduler ownership.
     *
     * @param {string} moduleName Module whose node map owns the remote node.
     * @param {string} remoteNode Remote node identifier that went down.
     * @param {string[]} tenants Tenants to scan for jobs.
     * @returns {Promise<Object>} Creation and start results.
     */
    startTenantSpecificJobs: async function (moduleName, remoteNode, tenants) {
        const localNode = CONFIG.get('nodeId');
        const nodes = NODICS.getModule(moduleName)?.nms?.nodes;
        if (!localNode || !remoteNode || remoteNode === localNode || !nodes || !Object.hasOwn(nodes, remoteNode)) {
            throw new CLASSES.NodicsError('ERR_JOB_00003', 'Invalid failed node placement');
        }
        const node = nodes[remoteNode];
        const remoteData = node.remoteData ??= Object.create(null);
        const jobs = SERVICE.DefaultCronJobService;
        const runtime = jobs.getCronJobRuntimeService();
        const query = { ...SERVICE.DefaultCronJobConfigurationService.getDefaultQuery(), runOnNode: remoteNode };
        const result = [];
        for (const tenant of tenants) {
            const definitions = await jobs.getTenantsJobs({ query, searchOptions: { noLimit: true, projection: { _id: 0 } } }, [tenant]);
            if (definitions.some(job => !job.code || job.tenant !== tenant || job.runOnNode !== remoteNode)) {
                throw new CLASSES.NodicsError('ERR_JOB_00003', 'Job does not belong to the failed tenant and node');
            }
            for (const definition of definitions) {
                const admitted = jobs.assertAcceptingWork();
                if (admitted) await admitted;
                const created = await runtime.createJob(NODICS.getInternalAuthToken(tenant), { ...definition, tempNode: localNode });
                if (!runtime.isTemporaryJob(tenant, definition.code, remoteNode)) {
                    throw new CLASSES.NodicsError('ERR_JOB_00003', 'Temporary scheduler ownership differs');
                }
                if (!Object.hasOwn(remoteData, tenant)) {
                    Object.defineProperty(remoteData, tenant, { value: [], enumerable: true, configurable: true });
                }
                const codes = remoteData[tenant];
                if (!codes.includes(definition.code)) codes.push(definition.code);
                await runtime.startJob(tenant, definition.code);
                result.push(created);
            }
        }
        return { createJobs: { result, failed: [] }, startJobs: true };
    }
};
