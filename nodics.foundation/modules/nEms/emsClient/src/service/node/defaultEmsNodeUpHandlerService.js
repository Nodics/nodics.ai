/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


/**
 * @module nodics.foundation/modules/nEms/emsClient/src/service/node/defaultEmsNodeUpHandlerService
 * @description Implements nEms default ems node up handler service business behavior and extension logic.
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
        } else if (!request.remoteData) {
            process.error(request, response, new CLASSES.NodicsError('ERR_EMS_00000', 'Invalid data object'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Executes shutdown responsibilities behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    shutdownResponsibilities: function (request, response, process) {
        return this.releaseAssignments(request).then(() => process.nextSuccess(request, response),
            error => process.error(request, response, error));
    },

    /** Releases only the recovered peer’s temporary registrations and keeps NMS handoff evidence until both closes succeed. */
    releaseAssignments: async function (request) {
        const owner = SERVICE.DefaultEmsClientConfigurationService;
        const localNode = CONFIG.get('nodeId');
        const held = (names, registry) => (names || []).filter(name => {
            const active = registry[name]?.config;
            return active && active.runOnNode === request.remoteNode && active.tempNode === localNode;
        });
        const confirm = receipt => {
            if (receipt?.code !== 'SUC_SYS_00000' || receipt.success !== true ||
                (receipt.failed !== undefined && (!Array.isArray(receipt.failed) || receipt.failed.length > 0)))
                throw new CLASSES.NodicsError('ERR_EMS_00000', 'Messaging could not release all temporary registrations');
        };
        confirm(await owner.closeConsumers(held(request.remoteData.consumers, owner.emsConsumers)));
        confirm(await owner.closePublishers(held(request.remoteData.publishers, owner.emsPublishers)));
        return true;
    }
};