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
 * prepares a confirmed active assignment. A retirement notice conveys no
 * authority to remove runtime resources.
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

    /** Match a positive assignment from authenticated Profile inventory, including the tenant identity. */
    confirmedAssignment: async function (code, tenant) {
        const inventory = await SERVICE.DefaultEnterpriseHandlerService.fetchEnterprise();
        const matches = inventory.filter(row => row.code === code);
        if (matches.length !== 1 || matches[0].active !== true ||
            matches[0].tenant?.code !== tenant || matches[0].tenant.active !== true)
            throw new CLASSES.NodicsError('ERR_PROFILE_TENANT_PROVISIONING_HELD');
        return matches[0];
    },

    /** Resolve the placement again after asynchronous preparation before acknowledging the event. */
    handleAddEnterprise: async function (event, callback, request) {
        const enterprise = event?.data?.enterprise;
        const code = enterprise?.code, tenant = enterprise?.tenant?.code;
        try {
            if (typeof code !== 'string' || !code.trim() || typeof tenant !== 'string' || !tenant.trim() ||
                enterprise.active !== true || enterprise.tenant.active !== true)
                throw new CLASSES.NodicsError('ERR_PROFILE_TENANT_PROVISIONING_HELD');
            const assignment = await this.confirmedAssignment(code, tenant);
            await SERVICE.DefaultEnterpriseHandlerService.buildEnterprise([assignment], () => this.confirmedAssignment(code, tenant));
        } catch {
            return callback({ success: false, code: 'ERR_EVNT_00000', message: 'Enterprise preparation could not be confirmed' });
        }
        return callback(null, { success: true, code: 'SUC_SYS_00000', message: 'Successfully updated enterprise' });
    },

    /**
     * A generic event has no owner proof of retirement. Only acknowledge an
     * already absent local tenant. Even an empty inventory cannot prove removal.
     * @param {Object} event Identity-only enterprise notification.
     * @param {Function} callback Original event completion.
     * @param {Object} request Original event request.
     * @returns {*} The single callback result.
     */
    handleRemoveEnterprise: function (event, callback, request) {
        const enterprise = event?.data?.enterprise;
        const tenant = enterprise?.tenant?.code;
        const valid = typeof enterprise?.code === 'string' && enterprise.code.trim() &&
            typeof tenant === 'string' && tenant.trim() && tenant !== (CONFIG.get('defaultTenant') || 'default');
        if (!valid || NODICS.getActiveTenants().includes(tenant) ||
            NODICS.getTenantForEnterprise(enterprise.code) === tenant) {
            return callback({ success: false, code: 'ERR_EVNT_00000', message: 'Tenant retirement could not be confirmed' });
        }
        return callback(null, { success: true, code: 'SUC_SYS_00000', message: 'Tenant already inactive' });
    }
};
