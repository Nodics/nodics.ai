/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cronjob/interceptors/interceptors
 * @description Reserved interceptor contribution point for cronjob lifecycle validation and mutation hooks.
 * @layer interceptor
 * @owner cronjob
 * @override Project modules may add cronjob interceptors through later fragments.
 */
module.exports = {
    preSaveConvertToDateValue: {
        type: 'schema',
        item: 'cronJob',
        trigger: 'preSave',
        active: 'true',
        index: 0,
        handler: 'DefaultStartValueValidatorInterceptorService.convertToDate'
    },
    postSaveStartJob: {
        type: 'schema',
        item: 'cronJob',
        trigger: 'postSave',
        active: 'true',
        index: 9999999,
        handler: 'DefaultJobActivatorInterceptorService.activateJob'
    }
};
for (const [trigger, handler] of [
    ['preGet', 'guardRead'],
    ['preSave', 'guardWrite'],
    ['preUpdate', 'guardWrite'],
    ['preRemove', 'guardWrite'],
]) {
    module.exports['cronJobScheduleTargetRecord_' + trigger] = {
        type: 'schema',
        item: 'cronJobScheduleTargetRecord',
        trigger,
        active: 'true',
        index: -40,
        handler: 'DefaultCronJobScheduleTargetService.' + handler,
    };
}

for (const trigger of ['preSave', 'preUpdate']) {
    module.exports['cronJobScheduledAction_' + trigger] = {
        type: 'schema', item: 'cronJob', trigger, active: 'true', index: -40,
        handler: 'DefaultCronJobScheduleLifecycleService.protectScheduledAction',
    };
}

module.exports.cronJobScheduledAction_preRemove = {
    type: 'schema', item: 'cronJob', trigger: 'preRemove', active: 'true', index: -40,
    handler: 'DefaultCronJobScheduleLifecycleService.protectScheduledRemoval',
};
