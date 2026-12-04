/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/utils/utils
 * @description Defines CMS page resolution route metadata helpers.
 * @layer module
 * @owner cms
 * @override Project modules may add or replace CMS utility helpers when shared content behavior is needed outside services.
 */
module.exports = {
    /** Describes the public CMS page resolution query for the requested example path. */
    cmsPageResolutionParameters: function (pagePath) {
        return [
            { name: 'site', in: 'query', required: true, schema: { type: 'string' }, example: 'siteCode' },
            { name: 'path', in: 'query', required: true, schema: { type: 'string' }, example: pagePath },
            { name: 'locale', in: 'query', schema: { type: 'string' }, example: 'en' },
            { name: 'channel', in: 'query', schema: { type: 'string' }, example: 'web' }
        ];
    },
};
