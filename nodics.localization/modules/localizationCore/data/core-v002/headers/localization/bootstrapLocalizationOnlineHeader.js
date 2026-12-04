/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';

/**
 * @module localizationCore/data/core-v002/headers/localization/bootstrapLocalizationOnlineHeader
 * @description Activates the two original Axis pointers only after their exact immutable release prerequisite is current.
 * @layer data
 * @override Projects extend localization messages through reviewed owner releases.
 * @owner localizationCore
 */
module.exports = {
    localizationCore: {
        bootstrapLocalizationOnlinePointerData: {
            options: { enabled: true, schemaName: 'localizationOnlinePointer', operation: 'ensureBootstrapAll', dataFilePrefix: 'bootstrapLocalizationOnlinePointerData' },
            query: { code: '$code' }
        }
    }
};
