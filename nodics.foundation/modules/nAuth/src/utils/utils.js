/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nAuth/src/utils/utils
 * @description Provides shared nAuth utility exports for utils.
 * @layer module
 * @owner auth
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const principalDefaults = require("../../config/properties").identityGovernance.principalPolicy;

module.exports = {
    /**
     * Excludes current and retained service memberships from human and customer eligibility.
     * Input contains trusted group codes or hydrated groups. Signed or persisted grants remain independent.
     * @param {Array} groups Effective group references from the issuer or the owning record.
     * @returns {boolean} True when human/customer eligibility must be denied.
     */
    excludesHumanEligibilityByServiceGroup: function (groups) {
        const policy = typeof CONFIG === "undefined" ? undefined : CONFIG.get("identityGovernance")?.principalPolicy;
        const current = policy?.serviceGroup === undefined ? principalDefaults.serviceGroup : policy.serviceGroup;
        if (typeof current !== "string" || !current.trim() || !Array.isArray(groups)) return true;
        let codes = groups;
        if (groups.some(group => group && typeof group === "object")) {
            if (typeof UTILS === "undefined" || typeof UTILS.getUserGroupCodes !== "function") return true;
            codes = UTILS.getUserGroupCodes(groups);
        }
        // The original reserved service class remains in retained groups and sessions after a rename.
        return codes.includes("serviceAccountUserGroup") || codes.includes(current);
    },
};
