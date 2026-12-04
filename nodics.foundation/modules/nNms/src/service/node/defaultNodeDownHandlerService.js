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

     * Processes node down behavior.

     *

     * @param {*} event Method input.

     * @param {*} callback Method input.

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    handleNodeDown: function (event, callback, request) {
        event.moduleConfig = CONFIG.get('nodePingableModules')[event.target];
        event.moduleName = event.target;
        if (UTILS.isBlank(event.moduleConfig)) {
            throw new Error('Invalid target or module not enabled for NMS: ' + event.target);
        } else if (!event.localNode) {
            throw new Error('Invalid localNode value');
        } else if (!event.remoteNode) {
            throw new Error('Invalid remoteNode value');
        } else {
            return SERVICE.DefaultNodeConfigurationService.runPeerTransition(event.moduleName, event.remoteNode, async () => {
                const serverConfig = SERVICE.DefaultRouterService.getModuleServerConfig(event.moduleName);
                await this.requestResponsibility(event.moduleName, event.remoteNode, Object.keys(serverConfig.getNodes()));
                await SERVICE.DefaultPipelineService.start(event.moduleConfig.nodeDownHandler, event, {});
                return { success: true, code: 'SUC_EVNT_00000', message: 'Event processed successfuly' };
            }).then(result => callback(null, result), callback);
        }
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
        if (!peers.length) return true;
        const transport = SERVICE.DefaultModuleService;
        const header = transport.buildInternalAuthorizationHeader({ tenant: CONFIG.get('defaultTenant') });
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
