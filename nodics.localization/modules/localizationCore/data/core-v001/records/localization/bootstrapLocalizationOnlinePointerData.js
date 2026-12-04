/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';

/**
 * @module localizationCore/data/core-v002/records/localization/bootstrapLocalizationOnlinePointerData
 * @description Activates the default Axis localization releases for the public web channel.
 * @layer data
 * @owner localizationCore
 * @override Change the published localization baseline through a reviewed successor release owned by Localization.
 */
module.exports = {
    record0: {
        active: true,
        code: 'axisCmsSite.web.en',
        locale: 'en',
        scopeCode: 'axisCmsSite',
        channel: 'web',
        releaseVersion: '0a3f590a4a907627',
        revision: 0
    },
    record1: {
        active: true,
        code: 'axisCmsSite.web.ar',
        locale: 'ar',
        scopeCode: 'axisCmsSite',
        channel: 'web',
        releaseVersion: 'b6effe65a8ebf79c',
        revision: 0
    }
};
