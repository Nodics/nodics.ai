/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.wcms/modules/cms/src/utils/statusDefinitions.js
 * @description Provides shared cms status and error definition exports.
 * @layer config
 * @owner cms
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    SUC_CMS_00000: { code: '200', message: 'CMS operation completed successfully' },
    ERR_CMS_00084: { code: '400', message: 'CMS delivery context is invalid' },
    ERR_CMS_00085: { code: '400', message: 'CMS delivery path is invalid' },
    ERR_CMS_00086: { code: '403', message: 'CMS component access is denied' },
    ERR_CMS_00087: { code: '404', message: 'CMS route was not found' },
    ERR_CMS_00088: { code: '404', message: 'CMS page was not found' },
    ERR_CMS_00089: { code: '404', message: 'CMS page template was not found' },
    ERR_CMS_00090: { code: '404', message: 'CMS publication pointer was not found' },
    ERR_CMS_00091: { code: '404', message: 'CMS publication manifest was not found' },
    ERR_CMS_00092: { code: '422', message: 'CMS component graph exceeds the configured depth' },
    ERR_CMS_00093: { code: '422', message: 'CMS component graph exceeds the configured size' },
    ERR_CMS_00080: { code: '401', message: 'CMS Site reference lookup requires service identity' },
    ERR_CMS_00081: { code: '400', message: 'CMS Site reference input is invalid' },
    ERR_CMS_00082: { code: '401', message: 'Active Storefront context is required' },
    ERR_CMS_00083: { code: '500', message: 'CMS delivery configuration is incomplete' },
    ERR_CMS_00094: { code: '400', message: 'CMS component media is invalid' },
    ERR_CMS_00095: { code: '400', message: 'CMS slot definition is invalid' },
    ERR_CMS_00096: { code: '400', message: 'CMS navigation node is invalid' },
    ERR_CMS_00097: { code: '400', message: 'CMS restriction type is invalid' },
    ERR_CMS_00098: { code: '400', message: 'CMS restriction is invalid' },
    ERR_CMS_00100: { code: '400', message: 'CMS designer composition input is invalid' },
    ERR_CMS_00101: { code: '404', message: 'CMS designer catalog was not found' },
    ERR_CMS_00102: { code: '404', message: 'CMS designer site was not found' },
    ERR_CMS_00103: { code: '404', message: 'CMS designer template was not found' },
    ERR_CMS_00104: { code: '422', message: 'CMS designer slot rule is invalid' },
    ERR_CMS_00105: {
        code: '409',
        message: 'This web address is already in use for this website, language and channel. Choose another web address.',
        messageKey: 'cms.designer.address-in-use',
        parameters: [],
        exposure: 'PUBLIC'
    },
    ERR_CMS_00106: { code: '422', message: 'CMS designer composition is not publish-ready' },
    ERR_CMS_00107: { code: '400', message: 'CMS locale is invalid or unsupported' },
    ERR_CMS_00108: { code: '422', message: 'CMS localized property declaration is invalid' },
    ERR_CMS_00109: { code: '422', message: 'CMS localized content is invalid' },
    ERR_CMS_00110: { code: '422', message: 'CMS localization is missing a mandatory property' },
    ERR_CMS_00111: {
        code: '409',
        message: 'Open the saved page and compare its current version with your changes before continuing.',
        messageKey: 'cms.designer.saved-version-changed',
        parameters: [],
        exposure: 'PUBLIC'
    },
    ERR_CMS_00112: { code: '400', message: 'CMS website path is invalid' },
    ERR_CMS_00113: { code: '400', message: 'CMS redirect path is invalid' },
    ERR_CMS_00114: { code: '422', message: 'The publication target does not match the saved page or site' },
    ERR_CMS_00115: { code: '503', message: 'Frozen CMS review evidence is temporarily unavailable' },
    ERR_CMS_00120: { code: '409', message: 'CMS migration evidence has changed or could not be confirmed. Review the owner records before continuing.' },
    ERR_CMS_00119: { code: '503', message: 'The CMS Site reference could not be verified' },
    ERR_CMS_00118: { code: '409', message: 'The publication decision does not match its original workflow evidence. Inspect the current publication and approval task before retrying.' },
    ERR_CMS_00117: { code: '409', message: 'Publication receipt is missing or does not match the original operation. Inspect owner evidence before retrying; no publication is confirmed.' },
    ERR_CMS_00116: { code: '409', message: 'The Online route changed or has a different scope. Refresh Publishing and inspect its current release before restoring a version.' }
};
