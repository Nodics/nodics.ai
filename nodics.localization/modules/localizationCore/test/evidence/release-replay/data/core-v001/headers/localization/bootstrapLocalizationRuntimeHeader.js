/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';

/**
 * @module localizationCore/data/core-v001/headers/localization/bootstrapLocalizationRuntimeHeader
 * @description Imports the minimal published runtime bundle records needed by Axis after a clean bootstrap.
 * @layer data
 * @owner localizationCore
 * @override Select a separately reviewed localizationCore release to change the destination or import operation.
 */
module.exports = {
    localizationCore: {
        defaultLocalizationKeyData: {
            options: { enabled: true, schemaName: 'localizationKey', operation: 'ensureBootstrapAll', dataFilePrefix: 'defaultLocalizationKeyData' },
            query: { code: '$code' }
        },
        defaultLocalizationValueData: {
            options: { enabled: true, schemaName: 'localizationValue', operation: 'ensureBootstrapAll', dataFilePrefix: 'defaultLocalizationValueData' },
            query: { code: '$code' }
        },
        bootstrapLocalizationReleaseData: {
            options: { enabled: true, schemaName: 'localizationRelease', operation: 'ensureBootstrapAll', dataFilePrefix: 'bootstrapLocalizationReleaseData' },
            query: { code: '$code' }
        },
        bootstrapLocalizationOnlinePointerData: {
            options: { enabled: true, schemaName: 'localizationOnlinePointer', operation: 'ensureBootstrapAll', dataFilePrefix: 'bootstrapLocalizationOnlinePointerData' },
            query: { code: '$code' }
        }
    }
};
