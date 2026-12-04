/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';

/**
 * @module localizationCore/data/core-v002/headers/localization/bootstrapLocalizationBundleHeader
 * @description Seeds editable defaults and immutable English and Arabic bundles before their Online pointers can be selected.
 * @layer data
 * @override Projects extend localization messages through reviewed owner releases.
 * @owner localizationCore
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
        }
    }
};
