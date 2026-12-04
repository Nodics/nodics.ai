/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module localizationCore/service/DefaultLocalizationReleaseService
 * @description Adopts only missing Core localization references through the generated tenant-scoped service.
 * @layer service @owner localizationCore
 * @override A later active module can extend DefaultLocalizationReleaseService through the service loader using the same artifact name.
 */
module.exports = {
    /** Keeps authored records and delegates source adoption to the Localization repository. */
    ensureBootstrapAll: function (request) {
        return SERVICE.DefaultLocalizationRepositoryService.ensureBootstrapAll(this, 'localizationRelease', request);
    }
};
