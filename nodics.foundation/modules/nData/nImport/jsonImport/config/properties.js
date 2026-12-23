/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nData/nImport/jsonImport/config/properties
 * @description Defines default nData configuration used during module startup and layering.
 * @layer config
 * @owner jsonImport
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} data Registers the processor used for JSON import files.
 */
module.exports = {
    data: {
        fileTypeProcess: {
            json: 'jsonFileDataInitializerPipeline'
        }
    }
};
