/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


/**
 * @module nodics.foundation/modules/nNms/src/service/node/defaultNodeUpHandlerService
 * @description Implements nNms default node up handler service business behavior and extension logic.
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
    handleNodeUp: function (request, callback) {
        const manager = SERVICE.DefaultNodeManagerService;
        const observed = manager.consumeHealthObservation(request, 'nodeUpEvent');
        const { moduleName, nodeId, localNode, monitor, state } = observed;
        const event = { event: 'nodeUpEvent', target: moduleName, moduleName, moduleConfig: monitor,
            localNode, remoteNode: nodeId };
        return SERVICE.DefaultNodeConfigurationService.runPeerTransition(moduleName, nodeId, async () => {
            manager.assertHealthScope(observed);
            if (!state.remoteData) return { success: true, code: 'SUC_EVNT_00000', message: 'Nothing to release' };
            event.remoteData = state.remoteData;
            await SERVICE.DefaultPipelineService.start(monitor.nodeUpHandler, event, {});
            manager.assertHealthScope(observed);
            if (state.remoteData !== event.remoteData) throw new Error('Peer responsibility changed during release');
            delete state.remoteData;
            delete state.granted;
            delete state.responsibleNode;
            return { success: true, code: 'SUC_EVNT_00000', message: 'Event processed successfully' };
        }).then(result => callback(null, result), callback);
    }
};