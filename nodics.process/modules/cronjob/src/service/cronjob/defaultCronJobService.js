/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const ownerDefaults = require('../../../config/properties').cronjob;

/**
 * @module cronjob/service/cronjob/DefaultCronJobService
 * @description Coordinates persisted cronjob definitions with the in-memory scheduler container across tenants.
 * @layer service
 * @owner cronjob
 * @override Project modules may override this service to customize job eligibility, tenant traversal, or lifecycle orchestration.
 */
const { isAcknowledgedGeneratedFind } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");

module.exports = {

    acceptingWork: true,

    /** Registers cron scheduling with lifecycle and readiness coordination. */
    init: function () {
        if (SERVICE.DefaultRuntimeLifecycleService) {
            SERVICE.DefaultRuntimeLifecycleService.registerContributor('cronjobWorkload', {
                order: 200,
                ready: () => { this.startOnStartup(); },
                drain: () => this.drainWorkload(),
                shutdown: () => this.drainWorkload()
            });
            this.awaitingLifecycleReady = true;
        }
        if (SERVICE.DefaultHealthService) {
            SERVICE.DefaultHealthService.registerReadinessContributor('cronjobScheduler', {
                required: false,
                order: 300,
                description: 'Cron scheduler accepts work when the runtime is traffic-ready',
                check: () => this.acceptingWork
            });
        }
        return Promise.resolve(true);
    },

    /** Completes the standard service post-initialization contract. */
    postInit: function () { return Promise.resolve(true); },

    /** Rejects new scheduler acquisition while the runtime is draining. */
    assertAcceptingWork: function () {
        if (!this.acceptingWork) return Promise.reject(new CLASSES.NodicsError('ERR_JOB_00000', 'Cronjob runtime is draining'));
        return null;
    },

    /** Authorizes a new job execution through the existing runtime registration and authentication owners. */
    assertOperational: async function (tenant) {
        const rejection = this.assertAcceptingWork();
        if (rejection) await rejection;
        const owner = SERVICE.DefaultModuleRegistrationAgentService;
        if (!owner || typeof owner.assertModuleOperational !== 'function') throw new CLASSES.NodicsError('ERR_JOB_00000', 'Cronjob operational authority is unavailable');
        return owner.assertModuleOperational('cronjob', tenant);
    },

    /** Stops accepting cron work and stops every process-owned schedule. */
    drainWorkload: function () {
        this.acceptingWork = false;
        clearTimeout(this.startupRetry);
        this.startupRetry = undefined;
        return this.getCronJobRuntimeService().stopAllJobs();
    },

    /**
     * Returns the effective process-local scheduler runtime service.
     *
     * @returns {Object} Overrideable cronjob runtime service.
     */
    getCronJobRuntimeService: function () {
        return SERVICE.DefaultCronJobRuntimeService;
    },

    /**
     * Returns the process-local runtime service for legacy callers.
     *
     * @deprecated Use `getCronJobRuntimeService`.
     * @returns {Object} Effective cronjob runtime service.
     */
    getCronJobContainer: function () {
        return this.getCronJobRuntimeService();
    },

    /**
     * Loads jobs for each tenant recursively and annotates jobs with their tenant.
     *
     * @param {Object} options Search options and query used to load persisted jobs.
     * @param {string[]} tenants Tenant codes to scan.
     * @param {Object[]} jobs Accumulator for loaded jobs.
     * @returns {Promise<Object[]>} Jobs found across tenants.
     */
    getTenantsJobs: async function (options, tenants = NODICS.getActiveTenants(), jobs = []) {
        const { noLimit, ...searchOptions } = options.searchOptions || {};
        const pageSize = noLimit ? Number(searchOptions.pageSize || CONFIG.get('defaultPageSize')) : undefined;
        if (noLimit && (!Number.isSafeInteger(pageSize) || pageSize < 1)) {
            throw new CLASSES.NodicsError('ERR_JOB_00003', 'Invalid scheduler query page size');
        }
        for (const tenant of tenants) {
            const query = options.query || {};
            let after;
            while (true) {
                const selection = after === undefined ? query : { $and: [query, { code: { $gt: after } }] };
                const response = await SERVICE.DefaultCronJobService.get({ tenant, options: options.options || {}, query: selection,
                    searchOptions: noLimit ? { ...searchOptions, pageSize, pageNumber: 1, sort: { code: 1 } } : searchOptions });
                const totals = [response?.count, response?.total, response?.totalCount].filter(value => value !== undefined);
                if (response?.code !== 'SUC_FIND_00000' || !isAcknowledgedGeneratedFind(response) || !Array.isArray(response.result) ||
                    (noLimit && response.result.length > pageSize) ||
                    totals.some(total => !Number.isSafeInteger(total) || total < response.result.length || total !== totals[0] ||
                        (noLimit && response.result.length !== Math.min(total, pageSize)))) {
                    throw new CLASSES.NodicsError('ERR_JOB_00003', 'Scheduler job read was not acknowledged');
                }
                for (const job of response.result) {
                    if (typeof job?.code !== 'string' || !job.code || (job.tenant !== undefined && job.tenant !== tenant) ||
                        Object.entries(query).some(([key, value]) => !key.startsWith('$') && !key.includes('.') &&
                            (value === null || typeof value !== 'object') && job[key] !== value) ||
                        (noLimit && after !== undefined && job.code <= after)) {
                        throw new CLASSES.NodicsError('ERR_JOB_00003', 'Scheduler job tenant or page identity differs');
                    }
                    jobs.push({ ...job, tenant });
                    after = job.code;
                }
                if (!noLimit || response.result.length < pageSize) break;
            }
        }
        return jobs;
    },

    /**
     * Creates scheduler instances for all eligible jobs across active tenants.
     *
     * @param {string[]} tenants Tenant codes to scan.
     * @returns {Promise<Object>} Aggregate creation result.
     */
    createAllJobs: function (tenants = NODICS.getActiveTenants()) {
        let rejection = this.assertAcceptingWork();
        if (rejection) return rejection;
        return new Promise((resolve, reject) => {
            const activeTenants = tenants.slice();
            this.getTenantsJobs({
                searchOptions: {
                    noLimit: true,
                    projection: { _id: 0 }
                },
                query: SERVICE.DefaultCronJobConfigurationService.getDefaultQuery()
            }, activeTenants.slice()).then(jobs => {
                const rejection = this.assertAcceptingWork();
                if (rejection) return rejection;
                this.getCronJobRuntimeService().createJobs({
                    tenants: activeTenants,
                    definitions: jobs
                }).then(success => {
                    let code = 'SUC_JOB_00000';
                    if (success.result.length > 0 && success.failed.length > 0) {
                        code = 'SUC_JOB_00001';
                    } else if (success.result.length <= 0 && success.failed.length > 0) {
                        code = 'ERR_JOB_00000';
                    }
                    resolve(_.merge({ code: code }, success));
                }).catch(error => {
                    reject(error);
                });
            }).catch(error => {
                reject(error);
            });
        });
    },

    /**
     * Creates scheduler instances for persisted jobs matching the request query.
     *
     * @param {Object} request Cronjob lifecycle request containing tenant and query.
     * @returns {Promise<Object>} Aggregate creation result.
     */
    createJob: function (request) {
        let rejection = this.assertAcceptingWork();
        if (rejection) return rejection;
        return new Promise((resolve, reject) => {
            this.getTenantsJobs({
                searchOptions: _.merge({
                    noLimit: true,
                    projection: { _id: 0 }
                }, request.searchOptions),
                query: _.merge(SERVICE.DefaultCronJobConfigurationService.getDefaultQuery(), request.query)
            }, [request.tenant]).then(jobs => {
                this.getCronJobRuntimeService().createJobs({
                    tenant: request.tenant,
                    definitions: jobs
                }).then(success => {
                    let code = 'SUC_JOB_00000';
                    if (success.result.length > 0 && success.failed.length > 0) {
                        code = 'SUC_JOB_00001';
                    } else if (success.result.length <= 0 && success.failed.length > 0) {
                        code = 'ERR_JOB_00000';
                    }
                    resolve(_.merge({ code: code }, success));
                }).catch(error => {
                    reject(error);
                });
            }).catch(error => {
                reject(error);
            });
        });

    },

    /**
     * Refreshes scheduler instances from persisted jobs matching the request query.
     *
     * @param {Object} request Cronjob lifecycle request containing tenant and query.
     * @returns {Promise<Object>} Aggregate update result.
     */
    updateJob: function (request) {
        return new Promise((resolve, reject) => {
            this.getTenantsJobs({
                searchOptions: _.merge({
                    noLimit: true,
                    projection: { _id: 0 }
                }, request.searchOptions),
                query: _.merge(SERVICE.DefaultCronJobConfigurationService.getDefaultQuery(), request.query)
            }, [request.tenant]).then(jobs => {
                this.getCronJobRuntimeService().updateJobs({
                    tenant: request.tenant,
                    definitions: jobs
                }).then(success => {
                    let code = 'SUC_JOB_00000';
                    if (success.result.length > 0 && success.failed.length > 0) {
                        code = 'SUC_JOB_00001';
                    } else if (success.result.length <= 0 && success.failed.length > 0) {
                        code = 'ERR_JOB_00000';
                    }
                    resolve(_.merge({ code: code }, success));
                }).catch(error => {
                    reject(error);
                });
            }).catch(error => {
                reject(error);
            });
        });
    },

    /**
     * Runs persisted jobs matching the request query once immediately.
     *
     * @param {Object} request Cronjob lifecycle request containing tenant and query.
     * @returns {Promise<Object>} Aggregate run result.
     */
    runJob: function (request) {
        let rejection = this.assertAcceptingWork();
        if (rejection) return rejection;
        return new Promise((resolve, reject) => {
            this.getTenantsJobs({
                searchOptions: _.merge({
                    noLimit: true,
                    projection: { _id: 0 }
                }, request.searchOptions),
                query: _.merge(SERVICE.DefaultCronJobConfigurationService.getDefaultQuery(), request.query)
            }, [request.tenant]).then(jobs => {
                this.getCronJobRuntimeService().runJobs({
                    tenant: request.tenant,
                    definitions: jobs
                }).then(success => {
                    if (success.result.length === 0 && success.failed.length === 1 && success.failed[0]?.code === 'ERR_JOB_00006') { reject(success.failed[0]); return; }
                    let code = 'SUC_JOB_00000';
                    if (success.result.length > 0 && success.failed.length > 0) {
                        code = 'SUC_JOB_00001';
                    } else if (success.result.length <= 0 && success.failed.length > 0) {
                        code = 'ERR_JOB_00000';
                    }
                    resolve(_.merge({ code: code }, success));
                }).catch(error => {
                    reject(error);
                });
            }).catch(error => {
                reject(error);
            });
        });
    },

    /**
     * Starts jobs already present in the tenant scheduler pool.
     *
     * @param {Object} request Cronjob lifecycle request containing tenant and job codes.
     * @returns {Promise<Object>} Aggregate start result.
     */
    startJob: function (request) {
        let rejection = this.assertAcceptingWork();
        if (rejection) return rejection;
        return this.getCronJobRuntimeService().startJobs(request.tenant, request.jobCodes);
    },

    /**
     * Stops jobs already present in the tenant scheduler pool.
     *
     * @param {Object} request Cronjob lifecycle request containing tenant and job codes.
     * @returns {Promise<Object>} Aggregate stop result.
     */
    stopJob: function (request) {
        return this.getCronJobRuntimeService().stopJobs(request.tenant, request.jobCodes);
    },

    /**
     * Removes jobs from the tenant scheduler pool.
     *
     * @param {Object} request Cronjob lifecycle request containing tenant and job codes.
     * @returns {Promise<Object>} Aggregate removal result.
     */
    removeJob: function (request) {
        return this.getCronJobRuntimeService().removeJobs(request.tenant, request.jobCodes);
    },

    /**
     * Pauses jobs already present in the tenant scheduler pool.
     *
     * @param {Object} request Cronjob lifecycle request containing tenant and job codes.
     * @returns {Promise<Object>} Aggregate pause result.
     */
    pauseJob: function (request) {
        return this.getCronJobRuntimeService().pauseJobs(request.tenant, request.jobCodes);
    },

    /**
     * Resumes jobs already present in the tenant scheduler pool.
     *
     * @param {Object} request Cronjob lifecycle request containing tenant and job codes.
     * @returns {Promise<Object>} Aggregate resume result.
     */
    resumeJob: function (request) {
        return this.getCronJobRuntimeService().resumeJobs(request.tenant, request.jobCodes);
    },

    /**
     * Starts all eligible jobs once the server has reached the started state.
     *
     * @param {Object} [_self] Optional service instance for retry callbacks.
     * @returns {Promise<void>|undefined} Ongoing creation and activation when already started.
     * @sideEffects Uses lifecycle ready in Native and the owner retry delay for hosts without that hook.
     */
    startOnStartup: function (owner = this) {
        const options = CONFIG.get('cronjob');
        if (!owner.acceptingWork || options?.runOnStartup !== true) return;
        const state = NODICS.getServerState();
        if (state !== 'started') {
            if (!owner.awaitingLifecycleReady && !owner.startupRetry && ['starting', 'degraded'].includes(state)) {
                const value = options.processRetrySleepTime === undefined ? ownerDefaults.processRetrySleepTime : options.processRetrySleepTime;
                const delay = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
                if (!Number.isSafeInteger(delay) || delay < 1 || delay > 2147483647)
                    throw new RangeError('Invalid cronjob.processRetrySleepTime');
                owner.startupRetry = setTimeout(() => {
                    owner.startupRetry = undefined;
                    owner.startOnStartup();
                }, delay);
                owner.startupRetry?.unref?.();
            }
            return;
        }
        clearTimeout(owner.startupRetry);
        owner.startupRetry = undefined;
        if (!owner.startupActivation) {
            owner.startupActivation = Promise.resolve().then(async () => {
                if (!owner.acceptingWork || NODICS.getServerState() !== 'started') return;
                await owner.createAllJobs();
                if (!owner.acceptingWork || NODICS.getServerState() !== 'started' || CONFIG.get('cronjob')?.runOnStartup !== true) return;
                await owner.getCronJobRuntimeService().startAllJobs();
            }).catch(error => {
                if (!owner.acceptingWork) return;
                if (error.code === 'ERR_JOB_00001') owner.LOG.info('No jobs found to activate');
                else owner.LOG.error('Cron startup activation failed', { code: error.code });
            }).finally(() => { owner.startupActivation = undefined; });
        }
        return owner.startupActivation;
    }
};
