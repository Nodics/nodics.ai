/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module localizationCore/src/utils/enums
 * @description Enum definition registry for this boundary.
 * @layer config
 * @owner localizationCore
 * @override Later active modules may extend or replace this registry through Nodics layering.
 */
module.exports = {
    LOCALIZATION_EXPOSURES: { definition: ['PUBLIC', 'AUTHENTICATED', 'OPERATOR', 'INTERNAL'] },
    LOCALIZATION_VALUE_STATES: { definition: ['DRAFT', 'REVIEW', 'APPROVED'] },
    LOCALIZATION_RELEASE_EVENT: { definition: ['LOCALIZATION_RELEASE_PUBLISHED', 'LOCALIZATION_RELEASE_ROLLED_BACK'] }
};
