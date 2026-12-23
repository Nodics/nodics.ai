/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const UTILS = require('../utils/utils');
const lifecycle = require('../../../engagementCore/src/utils/utils');
/**
 * @module contactSubmission/src/service/defaultContactLifecycleService
 * @description Enforces contact actions, visibility, and optimistic lifecycle transitions.
 * @layer service
 * @owner contactSubmission
 * @override Later modules may add configured transitions without bypassing revisions.
 */
module.exports = {
    /**
     * Apply an allowed contact state change to a copy of the current contact.
     * @param {Object} contact Current contact record.
     * @param {Object} command Requested state change.
     * @param {Object} configuration Effective tenant settings.
     * @returns {Object}
     */
    transition: function (contact, command, configuration) {
        const revision = lifecycle.nextRevision(contact.revision, command.expectedRevision, 'ERR_CONTACT_00003');
        const allowed = Object.hasOwn(configuration.transitions || {}, contact.status)
            ? configuration.transitions[contact.status]
            : undefined;
        if (!Array.isArray(allowed) || !allowed.includes(command.toStatus)) {
            let error = new Error('invalid transition');
            error.code = 'ERR_CONTACT_00002';
            throw error;
        }
        let now = UTILS.now(command);
        let changed = Object.assign({}, contact, { status: command.toStatus, revision, updatedAt: now });
        if (command.toStatus === 'RESOLVED') changed.resolvedAt = now;
        if (command.toStatus === 'CLOSED') changed.closedAt = now;
        return changed;
    },

    /**
     * Exclude internal correspondence from the customer view.
     * @param {Array} records Records in the authorized scope.
     * @param {boolean} customerView Whether to suppress private correspondence.
     * @returns {Array} Correspondence visible to the selected audience.
     */
    visibleCorrespondence: function (records, customerView) {
        return (records || []).filter(record => !customerView || record.visibility === 'CUSTOMER');
    },
};
