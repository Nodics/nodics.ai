/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cronjob/service/interceptor/DefaultJobActivatorInterceptorService
 * @description Activates newly saved cronjob records by creating and starting them in the scheduler pool.
 * @layer service
 * @owner cronjob
 * @override Project modules may override this interceptor to change automatic job activation behavior.
 */
module.exports = {
    /**
     * Creates and starts a newly saved active job whose state is NEW.
     *
     * @param {Object} request Interceptor request containing tenant and model.
     * @returns {Promise<boolean>} Resolves immediately after scheduling best-effort activation.
     */
    activateJob: async function (request) {
        const { tenant, model } = request;
        if (model?.active !== true || model.state !== ENUMS.CronJobState.NEW.key) return true;
        const code = model.code;
        try {
            const runtime = SERVICE.DefaultCronJobService.getCronJobRuntimeService();
            const definition = { ...model, tenant };
            runtime.createJob(NODICS.getInternalAuthToken(tenant), definition)
                .then(() => runtime.startJobs(tenant, [code]))
                .then(outcome => {
                    if (outcome?.failed?.length) this.LOG.error(outcome);
                    else this.LOG.info(outcome);
                })
                .catch(error => this.LOG.error(error));
        } catch (error) {
            this.LOG.error(error);
        }
        return true;
    },
};
