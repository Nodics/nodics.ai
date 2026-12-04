/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nToken/src/service/handler/defaultTokenHandlerService
 * @description Implements nToken default token handler service business behavior and extension logic.
 * @layer service
 * @owner token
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

     * Executes generate token behavior.

     *

     * @param {*} request Model or direct service request.
     * @param {Object} [context] Trusted save context when invoked as a model default.

     * @returns {*} Method result.

     */

    generateToken: function (request, context) {
        let _self = this;
        try {
            let tokenConfig = CONFIG.get('token', context ? context.tenant : request.tenant)?.[request.type];
            let generatedToken = SERVICE[tokenConfig.tokenHandler]['generateToken'](request, context);
            _self.LOG.debug('Generated token for type: ', request.type);
            return String(generatedToken);
        } catch (error) {
            throw new CLASSES.NodicsError(error, 'While generating Token', 'ERR_TKN_00000');
        }
    },
    /**
     * Executes generate expiry behavior.
     *
     * @param {*} request Model or direct service request.
     * @param {Object} [context] Trusted save context when invoked as a model default.
     * @returns {*} Method result.
     */
    generateExpiry: function (request, context) {
        let _self = this;
        try {
            let tokenConfig = CONFIG.get('token', context ? context.tenant : request.tenant)?.[request.type];
            let life = SERVICE[tokenConfig.tokenHandler]['generateExpiry'](request, context);
            _self.LOG.debug('Token Expire at: ', life);
            return life;
        } catch (error) {
            throw new CLASSES.NodicsError(error, 'While generating Token', 'ERR_TKN_00000');
        }
    }
};
