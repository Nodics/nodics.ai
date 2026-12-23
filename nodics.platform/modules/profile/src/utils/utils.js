/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.platform/modules/profile/src/utils/utils
 * @description Resolve Profile employee, review and reference requests from their owner routes.
 * @layer module
 * @owner profile
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const { serviceClient, servicePost } = require("../../../../../nodics.foundation/modules/nService/src/utils/utils");
const { NativeHumanAdministratorGroup } = require("../../../../../nodics.foundation/modules/nAuth/src/utils/enums");
const { hasDirectUserGroup, excludesHumanEligibilityByServiceGroup } = require("../../../../../nodics.foundation/modules/nAuth/src/utils/utils");
const administratorGroups = [...NativeHumanAdministratorGroup.definition, "runtimeConfigAdminUserGroup"];

module.exports = {
    /** Resolve the active Enterprise review once per client selection. */
    enterpriseReviewSettings: function (discovery) {
        return discovery.setting('profile', 'enterpriseManagement', 'applications.review');
    },
    /** Use the same enablement test as the application owner. */
    canReviewEnterprise: function (discovery) {
        return require('../service/enterprise/defaultEnterpriseApplicationReviewService')
            .reviewAvailable(module.exports.enterpriseReviewSettings(discovery));
    },
    /** Only direct assignments can establish administrator, Platform or service identity. */
    requiresGroupAncestry: function (groups, codes) {
        return codes.some(code => !hasDirectUserGroup({ userGroups: groups }, code) &&
            (administratorGroups.includes(code) || code === "platformAdministratorUserGroup" ||
                excludesHumanEligibilityByServiceGroup([code])));
    },
    /** A Platform appointment requires an active entry on the current employee or membership. */
    hasAdministratorAppointment: function (userGroups) {
        return administratorGroups.some(code => hasDirectUserGroup({ userGroups }, code));
    },
    /** Only an enabled review can start an instance. */
    startEnterpriseReview: serviceClient(() => require("../../../../../nodics.process/modules/workflow/src/utils/utils").workflowInstanceStart(), { when: d => module.exports.canReviewEnterprise(d) }),
    /** Consume a claim only through the active employee application handler. */
    claimEnterpriseReview: serviceClient(() => require("../../../../../nodics.process/modules/workflow/src/utils/utils").workflowActionClaim(), {
        when: d => {
            const route = require('../router/routers').profile.loadDefaults.applyEmployeeApplicationDecision;
            return module.exports.canReviewEnterprise(d) && d.callback('profile', route.operation, route);
        },
    }),
    /** Retirement has an independent qualification. */
    retireEnterpriseReview: serviceClient(() => require("../../../../../nodics.process/modules/workflow/src/utils/utils").workflowReviewRetirement(), {
        when: d => module.exports.canReviewEnterprise(d) && module.exports.enterpriseReviewSettings(d).retirementQualified === true,
    }),
    /** Employee invitation and recovery both use private intent delivery. */
    employeeCommunication: serviceClient(() => require("../../../../../nodics.communication/modules/commsApi/src/utils/utils").communicationRequest()),
    /** Verification is a separate command only for a selected remote challenge. */
    employeeVerification: serviceClient(() => require("../../../../../nodics.communication/modules/commsApi/src/utils/utils").verificationRequest(), {
        when: d => {
            const policy = d.setting('profile', 'enterpriseManagement', 'accessAssignments.registrationVerification');
            return policy?.mode === 'REMOTE' && (policy.enabled === true ||
                d.setting('profile', 'profileEmployeeRecovery', 'enabled') === true);
        },
    }),
    /** Resolve coupon recipients only after checking the original reminder with Digital. */
    couponReminderProof: serviceClient(() => servicePost("digitalCore",
        require("../../../../../nodics.commerce/modules/digitalCommerce/modules/digitalCore/src/router/routers").digitalCore.couponReminder.couponReminderSource), {
        when: d => d.accepts('profile', require('../router/routers').profile.couponNotificationRecipients.resolve),
    }),
    /** Select one public projection. nService matches its exact permission to the secured route. */
    profileReferenceOperation: function (type) {
        if (!['enterprise', 'address'].includes(type)) throw new Error('Unsupported Profile reference type');
        const route = require('../router/routers').profile.references.read;
        if (route.method !== 'POST' || route.operation !== 'read') throw new Error('Invalid Profile reference route');
        return { type, moduleName: 'profile', methodName: route.method, apiName: route.key,
            permissionPath: 'profileReferenceRead.types.' + type + '.permission' };
    },
};
