/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyReservation/pipelines/pipelines
 * @description Registers the shared import stage when this owner loads independently.
 * @layer pipeline
 * @owner loyaltyReservation
 * @override Preserve owner source identity, exact replay and all receiver authorization gates.
 */
module.exports = require('../../../loyaltyCore/src/pipelines/pipelines');
