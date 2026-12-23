/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module wasteReward/src/utils/utils
 * @description Utility extension surface for Waste reward assessments.
 * @layer module
 * @owner wasteReward
 * @override A later active module can contribute utility functions at the same registry path.
 */
const { serviceClient, servicePost } = require("../../../../../nodics.foundation/modules/nService/src/utils/utils");

module.exports = {
    /** Share named requests across material settlement and confirmed eWaste rewards. */
    rewardSettlementCommands: serviceClient(function () {
        const routes = require("../../../../../nodics.loyalty/modules/loyaltyApi/src/router/routers").loyaltyApi.internal;
        return {
            open: servicePost('loyaltyApi', routes.openWallet),
            earn: servicePost('loyaltyApi', routes.earnRewards),
        };
    }, {
        authority: 'wasteMaterialValue.loyalty',
        when: d => require('../service/defaultWasteMaterialValueAssessmentService').loyaltyAvailable(
            d.setting('wasteReward', 'wasteMaterialValue', 'loyalty'),
            d.setting('wasteReward', 'wasteMaterialValue', 'validation.timeoutMs')),
    }),
};
