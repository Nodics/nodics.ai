/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module paymentCore/config/properties
 * @description Defines Commerce capability and schema access policies.
 * @layer config
 * @owner paymentCore
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The paymentCore defaults remain the base.
 * @property {Object} dataResetProvider Lists paymentCore resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} commerce Contributes payment methods and provider selection for checkout.
 * @property {Object} schemaPolicies Supplies named paymentCore policy fragments that nDatabase merges before schema inheritance.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "paymentCore": {
                "serviceNames": {
                    "DefaultPaymentInstrumentReferenceService": true,
                    "DefaultPaymentReconciliationService": true,
                    "DefaultPaymentTransactionEntryService": true,
                    "DefaultPaymentTransactionService": true
                }
            }
        }
    },

    commerce: {
        payment: {
            // Alternate methods are explicit deployment selections; their owners contribute adapter bindings.
            providerSelection: { LOYALTY_REWARD: 'loyalty-reward-points' },
            providerBindings: {}
        }
    },
    schemaPolicies: { paymentCore: {
        operational: { accessGroups: { adminGroup: 10, commerceOperatorUserGroup: 10, serviceAccountUserGroup: 10 } },
        tenantOwned: { accessGroups: { adminGroup: 10, commerceOperatorUserGroup: 10, serviceAccountUserGroup: 10 } },
        customerOwned: { accessGroups: { adminGroup: 10, commerceOperatorUserGroup: 10, serviceAccountUserGroup: 10, customerUserGroup: 10 }, ownership: { enabled: true, ownerProperty: 'ownerId', bypassGroups: { adminGroup: true, commerceOperatorUserGroup: true, serviceAccountUserGroup: true }, subjectGroups: { customerUserGroup: true }, principalTypes: { customer: true } } }
    } },
};
