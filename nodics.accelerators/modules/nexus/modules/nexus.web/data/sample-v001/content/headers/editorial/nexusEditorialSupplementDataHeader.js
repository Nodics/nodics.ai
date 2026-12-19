/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module modules/nexus.web/data/sample-v001/content/headers/editorial/nexusEditorialSupplementDataHeader
 * @description Imports optional Series choices and Arabic News and Blog drafts into the existing Staged Editorial source.
 * @layer data
 * @owner nexus.web
 * @override Customer projects may extend or replace this artifact in their own project layer.
 */

/** @lifecycle PUBLISHABLE @destination WCMS_STAGED @owner nexus.web */

module.exports = {
    editorial: {
        nexusEditorialSeriesData: {
            options: { enabled: true, schemaName: 'editorialSeries', operation: 'saveAll',
                dataFilePrefix: 'nexusEditorialSeriesData', userGroups: ['adminGroup'] },
            query: { code: '$code' }
        },
        nexusArabicBlogData: {
            options: { enabled: true, schemaName: 'editorialArticleLocalization', operation: 'saveAll',
                dataFilePrefix: 'nexusArabicBlogData', userGroups: ['adminGroup'] },
            query: { code: '$code' }
        },
        nexusArabicNewsData: {
            options: { enabled: true, schemaName: 'editorialArticleLocalization', operation: 'saveAll',
                dataFilePrefix: 'nexusArabicNewsData', userGroups: ['adminGroup'] },
            query: { code: '$code' }
        }
    }
};
