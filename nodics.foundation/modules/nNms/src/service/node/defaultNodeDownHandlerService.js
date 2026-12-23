/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


/**
 * @module nodics.foundation/modules/nNms/src/service/node/defaultNodeDownHandlerService
 * @description Implements nNms default node down handler service business behavior and extension logic.
 * @layer service
 * @owner nms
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
     * Accept one native nEvent request from this process's active health monitor.
     * @param {Object} request Original event envelope.
     * @param {Function} callback Native listener completion.
     * @returns {Promise} Result after serialized owner work.
     */
    handleNodeDown: function (request, callback) {
        const manager = SERVICE.DefaultNodeManagerService;
        const observed = manager.consumeHealthObservation(request, 'nodeDownEvent');
        const { moduleName, nodeId, localNode, monitor, state } = observed;
        const event = { event: 'nodeDownEvent', target: moduleName, moduleName, moduleConfig: monitor,
            localNode, remoteNode: nodeId };
        return SERVICE.DefaultNodeConfigurationService.runPeerTransition(moduleName, nodeId, async () => {
            manager.assertHealthScope(observed);
            if (state.requested || state.handled || state.granted || state.remoteData)
                throw new Error('Responsibility is already held or pending');
            const registered = { ...SERVICE.DefaultRouterService.getModuleServerConfig(moduleName).getNodes() };
            await this.requestResponsibility(moduleName, nodeId, Object.keys(registered));
            manager.assertHealthScope(observed);
            const current = SERVICE.DefaultRouterService.getModuleServerConfig(moduleName).getNodes();
            if (Object.keys(current).length !== Object.keys(registered).length ||
                Object.keys(registered).some(id => current[id] !== registered[id]))
                throw new Error('Peer registration changed during negotiation');
            if (state.requested || state.handled || state.granted || state.remoteData)
                throw new Error('Responsibility changed during negotiation');
            await SERVICE.DefaultPipelineService.start(monitor.nodeDownHandler, event, {});
            return { success: true, code: 'SUC_EVNT_00000', message: 'Event processed successfully' };
        }).then(result => callback(null, result), callback);
    },

    /**

     * Executes request responsibility behavior.

     *

     * @param {*} moduleName Method input.

     * @param {*} downNode Method input.

     * @param {*} nodes Method input.

     * @returns {*} Method result.

     */

    requestResponsibility: async function (moduleName, downNode, nodes) {
        const peers = nodes.filter(nodeId => nodeId !== CONFIG.get('nodeId') && nodeId !== downNode &&
            SERVICE.DefaultNodeConfigurationService.isNodeActive(moduleName, nodeId));
        if (!peers.length) throw new CLASSES.NodicsError('ERR_RES_00001');
        const transport = SERVICE.DefaultModuleService;
        const header = transport.buildInternalAuthorizationHeader({ requireInternalAuth: true, tenant: CONFIG.get('defaultTenant') });
        const grants = await Promise.all(peers.map(nodeId => transport.fetch(transport.buildRequest({
            nodeId, moduleName: 'system', connectionName: moduleName,
            methodName: 'POST', apiName: 'node/request/responsibility/' + encodeURIComponent(downNode),
            secureTransport: { required: true }, followRedirects: false,
            requestBody: { monitoredModule: moduleName }, responseType: true, header,
        }))));
        if (grants.some(grant => grant?.code !== 'SUC_RES_00001' || grant.error || grant.success === false ||
            (grant.responseCode !== undefined && ![200, '200'].includes(grant.responseCode)))) {
            throw new CLASSES.NodicsError('ERR_RES_00001');
        }
        return true;
    }
};
