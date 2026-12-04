/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const defaults = require('../../../../config/properties').cms.publication;

/**
 * @module cms/service/handlers/parser/DefaultCmsPublicationBodyParserHandlerService
 * @description Applies the bounded CMS publication-package JSON limit only to internal target deployment routes.
 * @layer service
 * @owner cms
 * @override A later active module can extend DefaultCmsPublicationBodyParserHandlerService through the service loader using the same artifact name.
 */
module.exports = {
    /** Executes the documented bounded module operation. */
    init: function () { return Promise.resolve(true); },
    /** Executes the documented bounded module operation. */
    postInit: function () { return Promise.resolve(true); },
    /** Executes the documented bounded module operation. */
    getBodyParser: function () {
        const configured = CONFIG.get('cms')?.publication?.maximumDeploymentRequestBytes;
        const limit = configured === undefined ? defaults.maximumDeploymentRequestBytes : configured;
        return [SERVICE.DefaultJsonBodyParserHandlerService.getJsonParser({
            limit, strict: true, type: 'application/json'
        })];
    }
};
