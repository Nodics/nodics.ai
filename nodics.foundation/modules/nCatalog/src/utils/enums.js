/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nCatalog/src/utils/enums.js
 * @description Provides shared catalog enum definition exports.
 * @layer config
 * @owner catalog
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    CatalogType: {
        _options: {
            name: 'CatalogType',
            separator: '|',
            endianness: 'BE',
            ignoreCase: false,
            freez: false
        },
        definition: [
            'CONTENT',
            'PRODUCT',
            'GENERIC'
        ]
    }
};
