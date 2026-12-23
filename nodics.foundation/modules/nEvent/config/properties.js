/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEvent/config/properties
 * @description Defines default nEvent configuration used during module startup and layering.
 * @layer config
 * @owner event
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} event Supplies event delivery and handling settings to the messaging layer.
 * @property {Object} defaultErrorCodes Maps failure categories to the default codes used when reporting errors.
 */
module.exports = {
    event: {
        processAsSyncHandler: true,
        remotePublishEnabled: false,
        publishAllActive: true,
        ignoreIfNoLister: true
    },
    defaultErrorCodes: {
        EventError: 'ERR_EVNT_00000'
    }
};
