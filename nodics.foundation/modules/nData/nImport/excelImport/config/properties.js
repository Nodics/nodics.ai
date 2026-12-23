/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nData/nImport/excelImport/config/properties
 * @description Defines default nData configuration used during module startup and layering.
 * @layer config
 * @owner excelImport
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} data Supplies spreadsheet parser options and maps supported files to their processor.
 */
module.exports = {
    data: {
        excelTypeParserOptions: {
            sheet: 1,
            omitEmptyFields: false
        },

        fileTypeProcess: {
            xlsm: 'excelFileDataInitializerPipeline',
            xlsx: 'excelFileDataInitializerPipeline'
        }
    }
};
