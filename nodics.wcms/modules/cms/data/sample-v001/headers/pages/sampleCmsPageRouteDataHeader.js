/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/data/sample-v001/headers/pages/sampleCmsPageRouteDataHeader
 * @description Imports the representative English and Arabic CMS routes.
 * @owner cms
 * @layer data
 * @override Extend the cms:sample-v001 dataset through its owner’s Sample release and keep its WCMS_STAGED destination.
 */
module.exports = {
    cms: {
        sampleCmsPageRouteData: {
            options: {
                enabled: true,
                schemaName: 'cmsPageRoute',
                operation: 'saveAll',
                dataFilePrefix: 'sampleCmsPageRouteData'
            },
            query: { code: '$code' }
        }
    }
};
