/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nNms/src/service/config/defaultNodeConfigurationService
 * @description Implements nNms default node configuration service business behavior and extension logic.
 * @layer service
 * @owner nms
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const peerTransitions = new WeakMap();
module.exports = {
    /**
     * Run failover and release in observation order on one loaded module and peer.
     * Failed work releases the queue so the next observation can retry.
     * @param {string} moduleName Monitored module.
     * @param {string} nodeId Observed peer.
     * @param {Function} work The admitted owner operation.
     * @returns {Promise} This transition's result after earlier work on this peer settles.
     */
    runPeerTransition: function (moduleName, nodeId, work) {
        const owner = NODICS.getModule(moduleName);
        if (!owner) throw new Error('Invalid module name: ' + moduleName);
        let pending = peerTransitions.get(owner);
        if (!pending) {
            pending = new Map();
            peerTransitions.set(owner, pending);
        }
        const previous = pending.get(nodeId);
        const transition = previous ? previous.then(work, work) : Promise.resolve().then(work);
        pending.set(nodeId, transition);
        return transition.finally(() => {
            if (pending.get(nodeId) === transition) pending.delete(nodeId);
        });
    },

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

     * Validates node active rules.

     *

     * @param {*} moduleName Method input.

     * @param {*} nodeId Method input.

     * @returns {*} Method result.

     */

    isNodeActive: function (moduleName, nodeId) {
        let moduleObject = NODICS.getModule(moduleName);
        if (!moduleObject) {
            throw new Error('Invalid module name: ' + moduleName);
        } else if (!moduleObject.nms || !moduleObject.nms.nodes || !moduleObject.nms.nodes[nodeId] || moduleObject.nms.nodes[nodeId].active) {
            return true;
        } else {
            return false;
        }
    },

    /**

     * Updates node active information.

     *

     * @param {*} moduleName Method input.

     * @param {*} nodeId Method input.

     * @returns {*} Method result.

     */

    updateNodeActive: function (moduleName, nodeId) {
        let moduleObject = NODICS.getModule(moduleName);
        if (!moduleObject) {
            throw new Error('Module name: ' + moduleName + ' is invalid');
        } else {
            if (!moduleObject.nms) {
                moduleObject.nms = {};
            }
            if (!moduleObject.nms.nodes) {
                moduleObject.nms.nodes = {};
            }
            if (!moduleObject.nms.nodes[nodeId]) {
                moduleObject.nms.nodes[nodeId] = {
                    active: true
                };
            } else {
                moduleObject.nms.nodes[nodeId].active = true;
            }
        }
    },

    /**

     * Updates node in active information.

     *

     * @param {*} moduleName Method input.

     * @param {*} nodeId Method input.

     * @returns {*} Method result.

     */

    updateNodeInActive: function (moduleName, nodeId) {
        let moduleObject = NODICS.getModule(moduleName);
        if (!moduleObject) {
            throw new Error('Module name: ' + moduleName + ' is invalid');
        } else {
            if (!moduleObject.nms) {
                moduleObject.nms = {};
            }
            if (!moduleObject.nms.nodes) {
                moduleObject.nms.nodes = {};
            }
            if (!moduleObject.nms.nodes[nodeId]) {
                moduleObject.nms.nodes[nodeId] = {
                    active: false
                };
            } else {
                moduleObject.nms.nodes[nodeId].active = false;
            }
        }
    },

    /**

     * Executes grant node responsibility behavior.

     *

     * @param {*} moduleName Method input.

     * @param {*} nodeId Method input.

     * @returns {*} Method result.

     */

    grantNodeResponsibility: function (moduleName, nodeId) {
        let moduleObject = NODICS.getModule(moduleName);
        if (!moduleObject) {
            throw new Error('Module name: ' + moduleName + ' is invalid');
        } else {
            if (!moduleObject.nms) {
                moduleObject.nms = {};
            }
            if (!moduleObject.nms.nodes) {
                moduleObject.nms.nodes = {};
            }
            if (!moduleObject.nms.nodes[nodeId]) {
                moduleObject.nms.nodes[nodeId] = {
                    active: false
                };
            }
            let nodeConfig = moduleObject.nms.nodes[nodeId];
            nodeConfig.active = false;
            nodeConfig.granted = true;
            nodeConfig.responsibleNode = nodeId;
        }
    }
};