/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module waste/test/fixtures/partnerOverlay/data/project-v001/records/waste/partnerWasteImpactProfileData
 * @description Supplies the partner impact profile used to qualify additive Waste calculation data in a project overlay.
 * @owner waste
 * @layer test
 * @override Use the owner fixture and its original scope when changing this scenario.
 */
/** @module partnerWasteOverlay/data/project-v001/records/partnerWasteImpactProfileData @description Fixture project impact profile extension for Waste. @layer test-fixture @owner waste */
module.exports = {
    record0: {
        code: 'PARTNER_VERIFIED_DEVICE_RECOVERY',
        name: { en: 'Partner Verified Device Recovery' },
        formulaType: 'WEIGHT_FACTOR',
        metricRules: [
            { metricCode: 'EWASTE_WEIGHT_KG', factor: 1, unitOfMeasure: 'KG' },
            { metricCode: 'RECOVERABLE_MATERIAL_ESTIMATE_KG', factor: 0.72, unitOfMeasure: 'KG' }
        ],
        status: 'ACTIVE',
        revision: 1,
        active: true
    }
};
