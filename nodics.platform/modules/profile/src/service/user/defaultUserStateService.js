/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.platform/modules/profile/src/service/user/defaultUserStateService
 * @description Implements profile default user state service business behavior and extension logic.
 * @layer service
 * @owner profile
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /** Reads lockout state at the original principal's tenant. Only a complete empty inventory has first-use semantics. */
    findUserState: async function (request) {
        const { tenant, loginId, _id: personId } = request;
        if (typeof tenant !== 'string' || !tenant || typeof loginId !== 'string' || !loginId) {
            throw new CLASSES.NodicsError('ERR_AUTH_00000');
        }
        const identity = SERVICE.DefaultEnterpriseMembershipService;
        const originalId = identity.recordId(personId);
        const rows = await SERVICE.DefaultPrincipalSecurityStampGovernanceService.inventory(this, tenant, {
            $and: [{ loginId }, { personId }]
        });
        if (!rows.length) return { loginId, personId, attempts: 0, active: true };
        const [state] = rows;
        if (rows.length !== 1 || state.loginId !== loginId || identity.recordId(state.personId) !== originalId ||
            (state.active != null && state.active !== true) ||
            (state.locked != null && typeof state.locked !== 'boolean') ||
            (state.attempts != null && (!Number.isSafeInteger(state.attempts) || state.attempts < 0))) {
            throw new CLASSES.NodicsError('ERR_AUTH_00000');
        }
        return state;
    }
};
