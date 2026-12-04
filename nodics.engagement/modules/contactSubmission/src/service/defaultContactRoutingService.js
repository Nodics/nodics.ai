/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module contactSubmission/src/service/defaultContactRoutingService @description Applies configuration-first queue, team, priority, and SLA routing with safe fallback. @layer service @owner contactSubmission @override Tenant layers may add reason routing without hardcoded project queues. */
const ownerRouting = require('../../config/properties').contactSubmission.routing;
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');

module.exports = {
    /** Selects the matching reason rule and calculates its deadline from the original intake time. */
    route: function (contact, configuration, now) {
        const reasons = configuration.reasons || {};
        const matched = Object.hasOwn(reasons, contact.reasonCode);
        const rule = matched ? reasons[contact.reasonCode] : {};
        const minutes = policyValues.integer(rule.slaMinutes, configuration.defaultSlaMinutes === undefined ? ownerRouting.defaultSlaMinutes : configuration.defaultSlaMinutes, 'slaMinutes', 0);
        return {
            queueCode: rule.queueCode || configuration.fallbackQueue,
            teamCode: rule.teamCode || configuration.fallbackTeam,
            priorityCode: rule.priorityCode || 'NORMAL',
            dueAt: new Date(new Date(now).getTime() + minutes * 60000).toISOString(),
            fallback: !matched,
        };
    },
};
