/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const utils = require('../utils/utils');
/** @module contactSubmission/src/service/defaultContactEngagementRepositoryService @description Adapts generated Core submission persistence to tenant-scoped intake operations. @layer service @owner contactSubmission @override Storage implementations may replace this adapter while preserving idempotency scope. */
module.exports = {
    /** Handles internal access within the module-owned contract. */
    internalAccess: function () { return { userGroups: ['serviceAccountUserGroup'] }; },
    /** Handles persistence model within the module-owned contract. */
    persistenceModel: function (model) { let now = new Date(); let value = Object.assign({ active: true, created: now, updated: now, legalHold: false }, model); ['receivedAt', 'closedAt'].forEach(key => { if (value[key] && !(value[key] instanceof Date)) value[key] = new Date(value[key]); }); return value; },
    /** Handles find by idempotency key within the module-owned contract. */
    findByIdempotencyKey: async function (tenant, idempotencyKey) {
        return utils.readReceipt(SERVICE.DefaultEngagementSubmissionService, this.internalAccess(), { tenant, idempotencyKey });
    },
    /** Handles create within the module-owned contract. */
    create: function (model) {
        const code = utils.receiptCode('engagement', [model.tenant, model.idempotencyKey]);
        return utils.insertReceipt(SERVICE.DefaultEngagementSubmissionService, this.internalAccess(),
            this.persistenceModel({ ...model, code }));
    }
};
