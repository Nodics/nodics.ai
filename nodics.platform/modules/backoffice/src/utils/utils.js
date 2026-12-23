/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/src/utils/utils
 * @description Utility function registry for this boundary.
 * @layer module
 * @owner backoffice
 * @override Later active modules may extend or replace this registry through Nodics layering.
 */
const { serviceClient } = require("../../../../../nodics.foundation/modules/nService/src/utils/utils");

module.exports = {
    /** The setup dispatcher implements these commands. Never enroll the whole CMS router. */
    applicationBaselineRequests: serviceClient(() => {
        const routes = require("../../../../../nodics.wcms/modules/cms/src/router/routers").cms.cmsPublicationBaseline;
        const command = operation => {
            const route = Object.hasOwn(routes, operation) && routes[operation];
            if (!route || route.controller !== "DefaultCmsPublicationBaselineController" || route.operation !== operation ||
                route.method !== (operation === "status" ? "GET" : "POST") || !route.key.includes(":baselineCode"))
                throw new Error("Invalid CMS baseline operation");
            return { moduleName: 'cms', publication: 'STAGED', methodName: route.method, apiName: route.key };
        };
        return {
            status: command('status'), initiate: command('initiate'), reconcileApproval: command('reconcileApproval'),
            installContentPack: command('installContentPack'), rollback: command('rollback'), retire: command('retire'),
        };
    }, {
        authority: 'backofficeApplicationInitialization.target',
        when: d => d.available('cms', 'STAGED'),
    }),
    /** Checks the configured publisher's acknowledgement before deduplicating or confirming delivery. */
    acknowledgesBackofficeDelivery: function (receipt) {
        if (!receipt) return false;
        const pending = [receipt];
        const checked = new Set();
        while (pending.length) {
            const value = pending.pop();
            if (value === false || value === null) return false;
            if (typeof value !== 'object' || checked.has(value)) continue;
            if (value.error || value.failed === true ||
                value.success === false || value.acknowledged === false || value.delivered === false ||
                (typeof value.code === 'string' && value.code.startsWith('ERR_')) ||
                (value.errors !== undefined && (!Array.isArray(value.errors) || value.errors.length))) return false;
            checked.add(value);
            for (const key of ['data', 'result']) {
                if (Object.hasOwn(value, key)) pending.push(value[key]);
            }
        }
        return true;
    },
};
