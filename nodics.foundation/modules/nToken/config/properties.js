/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nToken/config/properties
 * @description Defines default nToken configuration used during module startup and layering.
 * @layer config
 * @owner token
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} dataResetProvider Lists token resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} token Sets the numeric range and generation options for one-time passwords.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "token": {
                "serviceNames": {
                    "DefaultTokenService": true
                }
            }
        }
    },

    token: {
        TOKEN: {
            attemptLimit: 5,
        }
    }
};
