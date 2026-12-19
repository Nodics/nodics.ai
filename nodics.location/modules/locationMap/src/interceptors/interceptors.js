/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module locationMap/src/interceptors/interceptors
 * @description Interceptor definition registry for this boundary.
 * @layer interceptor
 * @owner locationMap
 * @override Later active modules may extend or replace this registry through Nodics layering.
 */
module.exports = {
    pinMapUsage: {
        type: 'schema', item: 'locationMapUsage', trigger: 'preSave', active: 'true', index: -40,
        handler: 'DefaultLocationMapConfigurationOperationService.pinUsage'
    }
};
