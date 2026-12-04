/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cronjob/service/interceptor/DefaultStartValueValidatorInterceptorService
 * @description Normalizes cronjob start and end values into Date instances before persistence.
 * @layer service
 * @owner cronjob
 * @override Project modules may override this interceptor to add stricter schedule date validation.
 */
const { scheduleTime } = require('../../utils/utils');

module.exports = {
    /**
     * Converts missing or string start/end schedule values into Date objects.
     *
     * @param {Object} request Interceptor request containing `model`.
     * @param {Object} response Interceptor response context.
     * @returns {Promise<boolean>} Resolves when date normalization succeeds.
     */
    convertToDate: async function (request) {
        const model = request.model;
        const start = scheduleTime(model.start, Date.now());
        const end = scheduleTime(model.end);
        if (!Number.isFinite(start) || (end !== undefined && !Number.isFinite(end)) ||
            (end !== undefined && end < start))
            throw new CLASSES.NodicsError('ERR_JOB_00003', 'Invalid job schedule dates');
        model.start = new Date(start);
        if (end !== undefined) model.end = new Date(end);
        return true;
    },
};
