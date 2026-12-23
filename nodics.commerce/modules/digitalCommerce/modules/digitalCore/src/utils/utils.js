/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module digitalCore/utils/utils
 * @description Build Digital service requests and identify bundle components.
 * @layer module
 * @owner digitalCore
 * @override Later modules may contribute definitions through the standard module hierarchy.
 */
const { serviceClient, servicePost } = require("../../../../../../../nodics.foundation/modules/nService/src/utils/utils");

module.exports = {
    /** The ownership provider selects one namespace, with the phase resolved per command. */
    digitalOwnershipRequest: serviceClient((owner, phase = ':phase') => {
        if (!owner.apiPrefix?.startsWith('/internal/')) throw new Error('Missing digital ownership operation');
        return { moduleName: owner.moduleName, apiName: owner.apiPrefix + '/' + phase };
    }, {
        inputs: d => {
            const policy = d.setting('digitalCore', 'digitalCore', 'digitalOwnership');
            if (!require('../service/defaultDigitalCommerceOwnershipService').transportSelected(policy, d.contributions)) return;
            const owner = d.contribution('digitalCore.digitalOwnership.owner');
            if (owner) return [owner];
        },
    }),
    /** Bind only the plan command, whose owner declares the parameterized phase route. */
    digitalBindingRequest: serviceClient((owner, template = false) => {
        const request = require('./configuration').bindingRequest(owner);
        return template ? { ...request, apiName: request.apiName.replace(/\/plan$/, '/:phase') } : request;
    }, {
        inputs: d => {
            const owner = d.contribution('digitalCore.ownershipEvidence.bindingAdmission');
            if (owner && owner.enabled !== false) return [owner, true];
        },
    }),
    /** The component client dispatches exactly these methods and uses their own exposure categories. */
    carbonComponentRequests: serviceClient(() => {
        const routes = require("../../../../../../../nodics.waste/modules/wasteCarbon/src/router/routers").wasteCarbon.internal;
        const requests = {}, paths = new Set();
        for (const operation of ['holdings', 'reserve', 'transfer', 'finalize', 'release']) {
            const route = routes[operation];
            const request = servicePost('wasteCarbon', route);
            if (route.operation !== operation || paths.has(request.apiName)) throw new Error('Invalid Carbon operation');
            requests[operation] = { ...request, category: route.apiExposure };
            paths.add(request.apiName);
        }
        return requests;
    }, {
        authority: 'digitalCore.bundles.carbon.targetAuthority',
        when: d => require('../service/defaultDigitalCarbonComponentService')
            .transportSelected(d.setting('digitalCore', 'digitalCore', 'bundles.carbon')),
    }),

    /** Consume only the matching action claim, independently of Workflow start authority. */
    digitalCoreActionClaim: serviceClient(() => require("../../../../../../../nodics.process/modules/workflow/src/utils/utils").workflowActionClaim(), {
        authority: 'digitalCore.couponReminders.actionAuthority',
        when: d => d.callback('digitalCore'),
    }),
    /** Persist reminders, gifts and notifications through the same Communication command. */
    digitalNotification: serviceClient(() => require("../../../../../../../nodics.communication/modules/commsApi/src/utils/utils").communicationRequest()),
    /** Resolve reminder recipients independently from sending. */
    reminderRecipient: serviceClient(() => servicePost("profile",
        require("../../../../../../../nodics.platform/modules/profile/src/router/routers").profile.couponNotificationRecipients.resolve)),
    /** Only the Enterprise display projection is consumed by the merchant client. */
    digitalCoreEnterprise: serviceClient(() => require("../../../../../../../nodics.platform/modules/profile/src/utils/utils").profileReferenceOperation('enterprise')),
    /** Produces the existing immutable manifest reference key independently of input object property order. */
    digitalBundleComponentKey: function ({ module, schema, code }) {
        return JSON.stringify({ module, schema, code });
    },
};
