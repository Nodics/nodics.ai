/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/data/sample-v001/headers/components/sampleCmsComponentLocalizationDataHeader
 * @description Imports representative component locale variants through the generated CMS service.
 * @owner cms
 * @layer data
 * @override Extend the cms:sample-v001 dataset through its owner’s Sample release and keep its WCMS_STAGED destination.
 */
module.exports = {
    cms: {
        sampleCmsComponentLocalizationData: {
            options: {
                enabled: true,
                schemaName: 'cmsComponentLocalization',
                operation: 'saveAll',
                dataFilePrefix: 'sampleCmsComponentLocalizationData'
            },
            query: { code: '$code' }
        }
    }
};
