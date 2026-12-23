/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotEvaluation/config/properties
 * @description Owns evaluation thresholds and the independent release safety policy.
 * @layer config
 * @owner copilotEvaluation
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} copilot Sets the score required to pass evaluation and the release check.
 */
module.exports = {
    copilot: { evaluation: {
        passThreshold: 0.75,
        releaseGate: { minimumPassRate: 0.9, failOnSafetyScoreBelow: 1 }
    } }
};
