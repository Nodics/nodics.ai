/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module eWaste/data/core-v001/records/location/eWasteDropOffCapabilityData
 * @description Provides reusable locationCapability vocabulary.
 * @owner eWaste
 * @layer data
 * @override A separately reviewed owner release can supply replacement records for this selection and its original destination.
 */
module.exports = {
    record0: {
        code: 'E_WASTE_DROP_OFF',
        name: { en: 'E-Waste Drop-Off' },
        description: { en: 'Place supports electronic-waste drop-off workflows.' },
        status: 'ACTIVE',
        revision: 1,
        active: true
    }
};
