/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/service/external/defaultExternalModelsImportEventHandlerService
 * @description Preserves the legacy entry point while refusing model writes without an admitted release.
 * @layer service
 * @owner import
 * @override Use the selected receiver's governed release API for cross-runtime imports.
 */
module.exports = {
    /** Returns the existing admission failure to a legacy event caller without consuming caller-supplied headers or rows. */
    handleModelsImportEvent: function (_request, callback) {
        const error = new CLASSES.DataImportError('ERR_IMP_00003', 'A raw event cannot authorize a model import');
        if (typeof callback === 'function') return callback(error);
        return Promise.reject(error);
    }
};
