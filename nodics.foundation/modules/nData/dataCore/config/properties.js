/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nData/dataCore/config/properties
 * @description Defines default nData configuration used during module startup and layering.
 * @layer config
 * @owner dataCore
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} defaultErrorCodes Maps failure categories to the default codes used when reporting errors.
 */
module.exports = {

    defaultErrorCodes: {
        DataError: 'ERR_DATA_00000'
    }
};
