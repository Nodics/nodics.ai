/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const utils = require('../utils/utils');
/**
 * @module contactSubmission/src/service/defaultContactEngagementRepositoryService
 * @description Adapts generated Core submission persistence to tenant-scoped intake operations.
 * @layer service
 * @owner contactSubmission
 * @override Storage implementations may replace this adapter while preserving idempotency scope.
 */
module.exports = {
    /**
     * Build the service account context used for internal persistence.
     * @returns {Object}
     */
    internalAccess: function () {
        return { userGroups: ['serviceAccountUserGroup'] };
    },

    /**
     * Prepare an Engagement submission for storage without mutating the source request.
     * @param {Object} model Fields supplied for persistence.
     * @returns {Object}
     */
    persistenceModel: function (model) {
        let now = new Date();
        let value = Object.assign({ active: true, created: now, updated: now, legalHold: false }, model);
        ['receivedAt', 'closedAt'].forEach(key => {
            if (value[key] && !(value[key] instanceof Date)) value[key] = new Date(value[key]);
        });
        return value;
    },

    /**
     * Look up a tenant submission by its idempotency key before accepting another write.
     * @param {string} tenant Resolved tenant code.
     * @param {string} idempotencyKey Original submission key.
     * @returns {Promise}
     */
    findByIdempotencyKey: async function (tenant, idempotencyKey) {
        return utils.readReceipt(SERVICE.DefaultEngagementSubmissionService, this.internalAccess(), {
            tenant,
            idempotencyKey,
        });
    },

    /**
     * Persist the normalized Engagement submission through the schema service.
     * @param {Object} model Fields supplied for persistence.
     * @returns {Promise}
     */
    create: function (model) {
        const code = utils.receiptCode('engagement', [model.tenant, model.idempotencyKey]);
        return utils.insertReceipt(
            SERVICE.DefaultEngagementSubmissionService,
            this.internalAccess(),
            this.persistenceModel({ ...model, code })
        );
    },
};
