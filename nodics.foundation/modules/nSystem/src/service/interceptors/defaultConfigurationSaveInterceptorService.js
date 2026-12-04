/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSystem/src/service/interceptors/defaultConfigurationSaveInterceptorService
 * @description Implements nSystem default configuration save interceptor service business behavior and extension logic.
 * @layer service
 * @owner system
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /**
     * Keeps the registered configuration pre-save extension point callable for ordinary records.
     * Runtime property changes are handled by the governed configuration request service.
     * @returns {Promise<boolean>} Resolves without modifying the caller's model or its runtime.
     */
    mergeExisting: function () {
        return Promise.resolve(true);
    }
};
