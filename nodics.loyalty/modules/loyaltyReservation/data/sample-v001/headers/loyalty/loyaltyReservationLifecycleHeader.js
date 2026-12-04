/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module loyaltyReservation/data/sample-v001/headers/loyalty/loyaltyReservationLifecycleHeader
 * @description Imports local sample reward reservation evidence.
 * @owner loyaltyReservation
 * @layer data
 * @override Extend the Loyalty Reservation Lifecycle Sample dataset through its owner’s Sample release and keep its LOYALTY destination.
 */
const entry = (schemaName, dataFilePrefix) => ({
    options: { enabled: true, schemaName, operation: 'saveAll', dataFilePrefix },
    query: { code: '$code' }
});

module.exports = {
    loyaltyReservation: {
        loyaltyReservationLifecycleData: entry('rewardReservation', 'loyaltyReservationLifecycleData')
    }
};
