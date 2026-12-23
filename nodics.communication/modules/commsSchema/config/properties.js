/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module commsSchema/config/properties @description Defines internal Communication schema access policies. @layer config @owner commsSchema @override Projects may narrow groups through layered configuration.
 * @property {Object} dataResetProvider Lists commsSchema resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} schemaPolicies Supplies named commsSchema policy fragments that nDatabase merges before schema inheritance.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "commsSchema": {
                "serviceNames": {
                    "DefaultCommsDeliveryAttemptService": true,
                    "DefaultCommsInboxMessageService": true,
                    "DefaultCommsIntentService": true,
                    "DefaultCommsSuppressionService": true,
                    "DefaultCommsTemplateService": true,
                    "DefaultCommsTemplateVersionService": true,
                    "DefaultCommsVerificationChallengeService": true,
                    "DefaultCommsTelegramUpdateService": true
                }
            }
        }
    },
 schemaPolicies: { commsSchema: { telegramInbound: { accessGroups: { serviceAccountUserGroup: 10 } }, operational: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10, employeeUserGroup: 10 } }, customerOwned: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10, employeeUserGroup: 10, customerUserGroup: 10 }, ownership: { enabled: true, ownerProperty: 'recipientId', bypassGroups: { adminGroup: true, serviceAccountUserGroup: true, employeeUserGroup: true }, subjectGroups: { customerUserGroup: true }, principalTypes: { customer: true } } } } } };
