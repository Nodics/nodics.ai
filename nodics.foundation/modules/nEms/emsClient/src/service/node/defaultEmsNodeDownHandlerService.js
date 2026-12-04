/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module nodics.foundation/modules/nEms/emsClient/src/service/node/defaultEmsNodeDownHandlerService
 * @description Implements nEms default ems node down handler service business behavior and extension logic.
 * @layer service
 * @owner emsClient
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

     * Validates request rules.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    validateRequest: function (request, response, process) {
        if (!request.moduleName) {
            process.error(request, response, new CLASSES.NodicsError('ERR_EMS_00000', 'Invalid moduleName'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Processes responsibilities behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    handleResponsibilities: function (request, response, process) {
        return this.startRemotePublishers(request.moduleName, request.remoteNode)
            .then(() => this.startRemoteConsumers(request.moduleName, request.remoteNode))
            .then(() => process.nextSuccess(request, response), error => process.error(request, response, error));
    },

    /**

     * Executes start remote publishers behavior.

     *

     * @param {*} moduleName Method input.

     * @param {*} remoteNode Method input.

     * @returns {*} Method result.

     */

    startRemotePublishers: function (moduleName, remoteNode) {
        const owner = SERVICE.DefaultEmsClientConfigurationService;
        return this.startAssignments(moduleName, remoteNode, 'publishers', owner.emsPublishers,
            (name, policy) => owner.configurePublisher([name], { [name]: policy }));
    },

    /**

     * Executes start remote consumers behavior.

     *

     * @param {*} moduleName Method input.

     * @param {*} remoteNode Method input.

     * @returns {*} Method result.

     */

    startRemoteConsumers: function (moduleName, remoteNode) {
        const owner = SERVICE.DefaultEmsClientConfigurationService;
        return this.startAssignments(moduleName, remoteNode, 'consumers', owner.emsConsumers,
            (name, policy) => owner.registerConsumer([name], { [name]: policy }));
    },

    /** Records each acquired queue before acquiring the next one so a partial handoff can be resumed or released. */
    startAssignments: async function (moduleName, remoteNode, kind, registry, start) {
        const node = NODICS.getModule(moduleName).nms.nodes[remoteNode];
        const localNode = CONFIG.get('nodeId');
        const configured = CONFIG.get('emsClient')?.[kind] || {};
        for (const [name, policy] of Object.entries(configured)) {
            if (policy?.enabled !== true || policy.runOnNode !== remoteNode) continue;
            if (!registry[name]) await start(name, { ..._.cloneDeep(policy), tempNode: localNode });
            const active = registry[name]?.config;
            if (active?.runOnNode !== remoteNode || active.tempNode !== localNode) continue;
            node.remoteData ??= {};
            const held = node.remoteData[kind] ??= [];
            if (!held.includes(name)) held.push(name);
        }
        return true;
    }
};