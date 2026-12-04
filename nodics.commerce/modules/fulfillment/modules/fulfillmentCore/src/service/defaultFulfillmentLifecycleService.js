/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
/**
 * @module fulfillmentCore/src/service/defaultFulfillmentLifecycleService
 * @description Validates Fulfillment-owned shipment and return transitions.
 * @layer service
 * @owner fulfillmentCore
 * @override A later active module can extend DefaultFulfillmentLifecycleService through the service loader using the same artifact name.
 */
const transitions = Object.freeze({ READY: ['PARTIALLY_SHIPPED', 'SHIPPED', 'CANCEL_REQUESTED'], PARTIALLY_SHIPPED: ['SHIPPED', 'CANCEL_REQUESTED'], SHIPPED: ['DELIVERED', 'RETURN_REQUESTED'], DELIVERED: ['RETURN_REQUESTED'], RETURN_REQUESTED: ['RETURN_RECEIVED'], RETURN_RECEIVED: ['INSPECTED'] });
module.exports = {
    /** Builds the next immutable transition evidence from a recognized state and exact prior revision. */
    transition: function (record, next, actor) {
        const revision = typeof record?.revision === 'string' && /^\d+$/u.test(record.revision) ? Number(record.revision) : record?.revision;
        if (!record?.tenant || !Object.hasOwn(transitions, record.status) || !transitions[record.status].includes(next) ||
            !Number.isSafeInteger(revision) || revision < 0 || !Number.isSafeInteger(revision + 1)) throw new Error('Invalid fulfillment transition');
        return Object.freeze({ tenant: record.tenant, orderCode: record.orderCode, fromStatus: record.status, toStatus: next,
            actorId: actor, revision: revision + 1, correlationId: record.correlationId });
    }
};
