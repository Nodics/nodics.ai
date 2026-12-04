/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cronjob/service/handler/DefaultJobHandlerService
 * @description Default logging hooks for cronjob lifecycle events.
 * @layer service
 * @owner cronjob
 * @override Project modules may override this service to perform custom side effects on job lifecycle callbacks.
 */
module.exports = {

    /**
     * Logs cronjob start.
     *
     * @param {Object} request Cron callback envelope or a directly supplied job definition.
     * @returns {Object} Acknowledgement that this logging callback completed.
     */
    handleCronJobStart: function (request) {
        const definition = request.definition || request;
        this.LOG.info('Job ' + definition.name + ' started');
        return { code: 'SUC_JOB_00000' };
    },

    /**
     * Logs cronjob end.
     *
     * @param {Object} request Cron callback envelope or a directly supplied job definition.
     * @returns {Object} Acknowledgement that this logging callback completed.
     */
    handleCronJobEnd: function (request) {
        const definition = request.definition || request;
        this.LOG.info('Job ' + definition.name + ' ended');
        return { code: 'SUC_JOB_00000' };
    },

    /**
     * Logs cronjob pause.
     *
     * @param {Object} request Cron callback envelope or a directly supplied job definition.
     * @returns {Object} Acknowledgement that this logging callback completed.
     */
    handleCronJobPaused: function (request) {
        const definition = request.definition || request;
        this.LOG.info('Job ' + definition.name + ' paused');
        return { code: 'SUC_JOB_00000' };
    },

    /**
     * Logs cronjob resume.
     *
     * @param {Object} request Cron callback envelope or a directly supplied job definition.
     * @returns {Object} Acknowledgement that this logging callback completed.
     */
    handleCronJobResumed: function (request) {
        const definition = request.definition || request;
        this.LOG.info('Job ' + definition.name + ' resumed');
        return { code: 'SUC_JOB_00000' };
    },

    /**
     * Logs cronjob trigger.
     *
     * @param {Object} request Cron callback envelope or a directly supplied job definition.
     * @returns {Object} Acknowledgement that this logging callback completed.
     */
    handleJobTriggered: function (request) {
        const definition = request.definition || request;
        this.LOG.info('Job ' + definition.name + ' triggered');
        return { code: 'SUC_JOB_00000' };
    },

    /**
     * Logs cronjob completion.
     *
     * @param {Object} request Cron callback envelope or a directly supplied job definition.
     * @returns {Object} Acknowledgement that this logging callback completed.
     */
    handleJobCompleted: function (request) {
        const definition = request.definition || request;
        this.LOG.info('Job ' + definition.name + ' completed');
        return { code: 'SUC_JOB_00000' };
    },

    /**
     * Logs successful job execution.
     *
     * @param {Object} definition Cronjob definition.
     * @param {Object} job Runtime job wrapper.
     * @returns {void}
     */
    handleSuccess: function (request) {
        const definition = request.definition || request;
        this.LOG.info('Job ' + definition.code + ' finished successfully');
        return { code: 'SUC_JOB_00000' };
    },

    /**
     * Logs failed job execution.
     *
     * @param {Object} definition Cronjob definition.
     * @param {Object} job Runtime job wrapper.
     * @param {*} error Error payload.
     * @returns {void}
     */
    handleError: function (request) {
        const definition = request.definition || request;
        this.LOG.error('Job ' + definition.code + ' failed');
        return { code: 'SUC_JOB_00000' };
    }
};
