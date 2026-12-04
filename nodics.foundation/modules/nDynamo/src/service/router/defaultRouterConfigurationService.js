/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const { readPartitionedGeneratedRows } = require('../../../../nDatabase/database/src/utils/utils');
const { cloneDeep } = require('lodash');

/**
 * @module nodics.foundation/modules/nDynamo/src/service/router/defaultRouterConfigurationService
 * @description Implements nDynamo default router configuration service business behavior and extension logic.
 * @layer service
 * @owner dynamo
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {

    /**
     * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * This function is used to finalize entity loader process. If there is any functionalities, required to be executed after entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**

     * Executes router update event handler behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    routerUpdateEventHandler: async function (request) {
        const event = request.event;
        const data = event?.data;
        if (!['routerConfigurationSave', 'routerConfigurationUpdated'].includes(event?.event) ||
            event.sourceName !== 'dynamo' || event.target !== 'dynamo' ||
            !event.tenant || (request.tenant !== undefined && request.tenant !== event.tenant) ||
            data?.schemaName !== 'routerConfiguration' || data.propertyName !== 'code' ||
            !Array.isArray(data.models) || !data.models.length ||
            data.models.some(code => typeof code !== 'string' || !code)) {
            throw new CLASSES.NodicsError('ERR_SYS_00001', 'Router update requires a confirmed change from its owner');
        }
        const result = await this.registerRoutersFromDatabase({
            tenant: event.tenant, authData: request.authData, autData: request.autData,
            correlationId: request.correlationId
        }, [...new Set(data.models)]);
        return result.message;
    },

    /**

     * Retrieves persisted routers information.

     *

     * @returns {*} Method result.

     */

    loadPersistedRouters: function () {
        return new Promise((resolve, reject) => {
            if (typeof this.get !== 'function') {
                this.LOG.warn('Persisted router loading skipped; no router configuration model service is available');
                resolve(true);
                return;
            }
            this.registerRoutersFromDatabase({
                tenant: CONFIG.get('defaultTenant') || 'default',
                runtimeActivationSource: 'startup'
            }).then(success => {
                resolve(success.message)
            }).catch(error => {
                reject(error);
            });
        });
    },

    /**

     * Updates routers from database information.

     *

     * @param {*} query Method input.

     * @returns {*} Method result.

     */

    registerRoutersFromDatabase: function (request, changedCodes) {
        const start = () => this.activatePersistedRouters(request, changedCodes);
        const pending = (this.pendingRouterActivation || Promise.resolve()).then(start, start);
        this.pendingRouterActivation = pending;
        return pending.finally(() => {
            if (this.pendingRouterActivation === pending) delete this.pendingRouterActivation;
        });
    },

    /** Validate all selected source rows and register one effective router contribution. */
    activatePersistedRouters: async function (request, changedCodes) {
        const pageSize = CONFIG.get('defaultPageSize', request.tenant);
        const selectors = changedCodes ? changedCodes.map(code => ({ code })) : [request.query || {}];
        const reader = {
            get: async page => {
                const response = await this.get(page);
                if (response?.code !== 'SUC_FIND_00000' || !Number.isSafeInteger(response.count)) {
                    throw new CLASSES.NodicsError('ERR_SYS_00001', 'Router configuration read was not confirmed');
                }
                return response;
            }
        };
        const definitions = [];
        for (const selector of selectors) {
            const rows = await readPartitionedGeneratedRows(reader, {
                ...request, query: selector, options: { ...request.options, skipItemCache: true }
            }, pageSize);
            if (selector.code && !rows.length) {
                throw new CLASSES.NodicsError('ERR_SYS_00001', 'Selected router configuration is missing');
            }
            definitions.push(...rows);
        }
        if (!definitions.length) return { code: 'ERR_SYS_00001', message: 'None routers found to update' };

        const runtimeRouters = this.prepareRuntimeRouterRegistry(definitions);
        const previousSnapshots = this.collectPreviousRouterSnapshots(definitions);
        const activation = { request, routerDefinitions: definitions, previousSnapshots };
        try {
            activation.policyDecisions = await this.evaluateRouterActivationPolicy(request, definitions);
            const loader = SERVICE.DefaultFilesLoaderService;
            const configuration = SERVICE.DefaultRouterConfigurationService;
            const effective = loader.mergeRuntimeRouterFiles(cloneDeep(configuration.getRawRouters()), runtimeRouters);
            const contribution = loader.mergeRuntimeRouterFiles({}, runtimeRouters);
            await SERVICE.DefaultRouterService.registerRouter(contribution);
            configuration.setRawRouters(effective);
        } catch (error) {
            await this.auditRouterActivations({ ...activation, status: 'FAILED', error });
            throw error;
        }
        await this.auditRouterActivations({ ...activation, status: 'SUCCESS' });
        return { message: 'Routers successfully activated', count: definitions.length };
    },

    /**
     * Evaluates activation policy for runtime router definitions.
     *
     * @param {Object} request Runtime activation request.
     * @param {Object[]} routerDefinitions Runtime router definitions.
     * @returns {Promise<Object>} Policy decisions keyed by route code.
     */
    evaluateRouterActivationPolicy: function (request, routerDefinitions) {
        if (!SERVICE.DefaultRuntimeConfigurationActivationPolicyService) {
            return Promise.resolve({});
        }
        let policyService = SERVICE.DefaultRuntimeConfigurationActivationPolicyService;
        let decisions = {};
        let tasks = (routerDefinitions || []).map(routerDefinition => {
            return policyService.evaluateActivation(request, {
                configurationType: 'routerConfiguration',
                configurationCode: routerDefinition.code,
                configuration: routerDefinition
            }).then(decision => {
                decisions[routerDefinition.code] = decision;
            });
        });
        return Promise.all(tasks).then(() => decisions);
    },

    /**
     * Converts persisted route rows into the standard module -> group -> route map.
     *
     * @param {Object[]} routerDefinitions Persisted router definitions.
     * @returns {Object} Runtime router registry.
     */
    prepareRuntimeRouterRegistry: function (routerDefinitions) {
        let routers = {};
        routerDefinitions.forEach(routerDefinition => {
            let moduleName = routerDefinition.moduleName;
            let groupName = routerDefinition.groupName || routerDefinition.routerGroup || routerDefinition.group || 'runtime';
            routers[moduleName] = routers[moduleName] || {};
            routers[moduleName][groupName] = routers[moduleName][groupName] || {};
            routers[moduleName][groupName][routerDefinition.code] = routerDefinition;
        });
        return routers;
    },

    /**
     * Collects existing effective route definitions before runtime activation.
     *
     * @param {Object[]} routerDefinitions Runtime router definitions.
     * @returns {Object} Previous route snapshots keyed by module/group/code.
     */
    collectPreviousRouterSnapshots: function (routerDefinitions) {
        let snapshots = {};
        let rawRouters = SERVICE.DefaultRouterConfigurationService.getRawRouters() || {};
        routerDefinitions.forEach(routerDefinition => {
            let moduleName = routerDefinition.moduleName;
            let groupName = routerDefinition.groupName || routerDefinition.routerGroup || routerDefinition.group || 'runtime';
            snapshots[moduleName] = snapshots[moduleName] || {};
            snapshots[moduleName][groupName] = snapshots[moduleName][groupName] || {};
            snapshots[moduleName][groupName][routerDefinition.code] =
                rawRouters[moduleName] && rawRouters[moduleName][groupName] ? rawRouters[moduleName][groupName][routerDefinition.code] : undefined;
        });
        return snapshots;
    },

    /**
     * Records router activation history without blocking activation.
     *
     * @param {Object} options Audit options.
     * @returns {Promise<boolean>} Resolves after audit attempts complete.
     */
    auditRouterActivations: function (options) {
        if (!SERVICE.DefaultRuntimeConfigurationAuditService) {
            return Promise.resolve(true);
        }
        let auditService = SERVICE.DefaultRuntimeConfigurationAuditService;
        let records = (options.routerDefinitions || []).map(routerDefinition => {
            let groupName = routerDefinition.groupName || routerDefinition.routerGroup || routerDefinition.group || 'runtime';
            return auditService.recordActivation({
                configurationType: 'routerConfiguration',
                configurationCode: routerDefinition.code,
                moduleName: routerDefinition.moduleName,
                action: 'activate',
                status: options.status,
                tenant: options.request.tenant || CONFIG.get('defaultTenant') || 'default',
                requestedBy: auditService.resolveRequestedBy(options.request),
                correlationId: auditService.resolveCorrelationId(options.request),
                approvalStatus: options.policyDecisions && options.policyDecisions[routerDefinition.code] ?
                    options.policyDecisions[routerDefinition.code].approvalStatus : options.error && options.error.approvalStatus,
                approvedBy: options.policyDecisions && options.policyDecisions[routerDefinition.code] ?
                    options.policyDecisions[routerDefinition.code].approvedBy : undefined,
                approvalReason: options.policyDecisions && options.policyDecisions[routerDefinition.code] ?
                    options.policyDecisions[routerDefinition.code].approvalReason : undefined,
                riskLevel: options.policyDecisions && options.policyDecisions[routerDefinition.code] ?
                    options.policyDecisions[routerDefinition.code].riskLevel : options.error && options.error.riskLevel,
                activationRequestCode: options.policyDecisions && options.policyDecisions[routerDefinition.code] ?
                    options.policyDecisions[routerDefinition.code].activationRequestCode : options.request.activationRequestCode,
                warnings: options.policyDecisions && options.policyDecisions[routerDefinition.code] &&
                    options.policyDecisions[routerDefinition.code].preview ?
                    options.policyDecisions[routerDefinition.code].preview.warnings : options.error && options.error.warnings,
                previousSnapshot: options.previousSnapshots[routerDefinition.moduleName] &&
                    options.previousSnapshots[routerDefinition.moduleName][groupName] ?
                    options.previousSnapshots[routerDefinition.moduleName][groupName][routerDefinition.code] : undefined,
                nextSnapshot: routerDefinition,
                error: options.error
            });
        });
        return Promise.all(records).then(() => true);
    },
    /**
     * Removes or clears  information.
     *
     * @param {*} request Method input.
     * @returns {*} Method result.
     */
    remove: function (request) {
        return new Promise((resolve, reject) => {
            reject(new CLASSES.NodicsError('ERR_SYS_00002', 'This operation is not supported currently'));
        });
    },
    /**
     * Removes or clears by id information.
     *
     * @param {*} ids Method input.
     * @param {*} tenant Method input.
     * @returns {*} Method result.
     */
    removeById: function (ids, tenant) {
        return new Promise((resolve, reject) => {
            reject(new CLASSES.NodicsError('ERR_SYS_00002', 'This operation is not supported currently'));
        });
    },
    /**
     * Removes or clears by code information.
     *
     * @param {*} codes Method input.
     * @param {*} tenant Method input.
     * @returns {*} Method result.
     */
    removeByCode: function (codes, tenant) {
        return new Promise((resolve, reject) => {
            reject(new CLASSES.NodicsError('ERR_SYS_00002', 'This operation is not supported currently'));
        });
    }
};
