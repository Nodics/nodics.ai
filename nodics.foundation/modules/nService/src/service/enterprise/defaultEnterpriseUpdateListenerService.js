/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module service/enterprise/DefaultEnterpriseUpdateListenerService
 * @description Event listener for enterprise activation and deactivation. It
 * turns enterprise update events into tenant bootstrap or tenant runtime cleanup
 * on the current node.
 * @layer service
 * @owner nService
 * @override Project modules may override this listener to add approval,
 * rollback, audit, or delayed tenant draining while preserving event callback
 * semantics.
 *
 * @property {Object} event.data.enterprise Enterprise payload from event bus.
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
     * Handles enterprise activation events.
     *
     * @param {Object} event Enterprise event.
     * @param {Function} callback Node-style event callback.
     * @param {Object} request Original event request.
     * @returns {Promise|undefined} The completion chain for asynchronous preparation or removal.
     */
    handleAddEnterprise: function (event, callback, request) {
        if (event.data.enterprise) {
            let enterprise = event.data.enterprise;
            if (enterprise.tenant && enterprise.tenant.code) {
                return SERVICE.DefaultEnterpriseHandlerService.fetchEnterprise().then(inventory => {
                    const matches = inventory.filter(item => item.code === enterprise.code && item.active === true &&
                        item.tenant?.code === enterprise.tenant.code && item.tenant.active === true);
                    if (matches.length !== 1) throw new CLASSES.NodicsError('ERR_PROFILE_TENANT_PROVISIONING_HELD');
                    return SERVICE.DefaultEnterpriseHandlerService.buildEnterprise(matches);
                }).then(() => {
                    this.LOG.debug('Enterprise: ' + enterprise.code + ' has been successfully activated');
                    return { success: true, code: 'SUC_SYS_00000', message: 'Successfully updated enterprise' };
                }).then(result => callback(null, result), error => {
                    this.LOG.error('Enterprise: ' + enterprise.code + ' can not be activated');
                    return callback({
                        success: false,
                        code: 'ERR_EVNT_00000',
                        message: 'Enterprise preparation could not be confirmed'
                    });
                });
            } else {
                this.LOG.error('Enterprise model dont have tenant associated or wrong tenant object');
                return callback({
                    success: false,
                    code: 'ERR_EVNT_00000',
                    message: 'Enterprise model dont have tenant associated or wrong tenant object'
                });
            }
        } else {
            this.LOG.error('Invalid enterprise model value');
            return callback({
                success: false,
                code: 'ERR_EVNT_00000',
                message: 'Invalid enterprise model value'
            });
        }
    },

    /**
     * Handles enterprise deactivation events.
     *
     * @param {Object} event Enterprise event.
     * @param {Function} callback Node-style event callback.
     * @param {Object} request Original event request.
     * @returns {Promise|undefined} The completion chain for asynchronous preparation or removal.
     */
    handleRemoveEnterprise: function (event, callback, request) {
        if (event.data.enterprise) {
            let enterprise = event.data.enterprise;
            if (enterprise.tenant && enterprise.tenant.code) {
                if (NODICS.getActiveTenants().includes(enterprise.tenant.code)) {
                    return SERVICE.DefaultTenantHandlerService.removeTenants([enterprise.tenant.code]).then(() => {
                        NODICS.removeInternalAuthToken(enterprise.tenant.code);
                        this.LOG.debug('Tenant: ' + enterprise.tenant.code + ' has been successfully deactivated');
                        return { success: true, code: 'SUC_SYS_00000', message: 'Successfully updated enterprise' };
                    }).then(result => callback(null, result), error => {
                        this.LOG.error('Tenant: ' + enterprise.tenant.code + ' can not be deactivated');
                        this.LOG.error(error);
                        return callback({
                            success: false,
                            code: 'ERR_EVNT_00000',
                            error: error.toString()
                        });
                    });
                } else {
                    this.LOG.debug('Enterprise: ' + enterprise.code + ' is already deactivated');
                    return callback(null, {
                        success: true,
                        code: 'SUC_SYS_00000',
                        message: 'Successfully updated enterprise'
                    });
                }
            } else {
                this.LOG.error('Enterprise model dont have tenant associated or wrong tenant object');
                return callback({
                    success: false,
                    code: 'ERR_EVNT_00000',
                    message: 'Enterprise model dont have tenant associated or wrong tenant object'
                });
            }
        } else {
            this.LOG.error('Invalid enterprise model value');
            return callback({
                success: false,
                code: 'ERR_EVNT_00000',
                message: 'Invalid enterprise model value'
            });
        }
    },
};
