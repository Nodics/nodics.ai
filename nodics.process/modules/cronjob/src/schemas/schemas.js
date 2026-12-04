/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cronjob/schemas/schemas
 * @description Cronjob schema definitions for job records, triggers, logs, and node responsibility models.
 * @layer schema
 * @owner cronjob
 * @override Project modules may extend cronjob schemas through later schema fragments.
 */
module.exports = {
    cronjob: {
        cronJobLog: {
            super: 'super',
            model: true,
            service: {
                enabled: true
            },
            router: {
                enabled: true
            },
            search: {
                enabled: true,
                idPropertyName: '_id',
            },
            definition: {
                active: {
                    required: false
                ,
                    description: 'Indicates whether this record is active and available for normal use.'},
                startTime: { type: 'date', required: false, description: 'Execution start time.' },
                endTime: { type: 'date', required: false, description: 'Execution end time.' },
                result: { type: 'object', required: false, description: 'Bounded execution outcome; no target payloads or credentials.' },
                jobCode: {
                    type: 'string',
                    required: true
                ,
                    description: 'Stores the job code used to classify, link, or resolve this record.'}
            }
        },

        // Cron's private generated-service interceptors protect reads and writes.
        cronJobScheduleTargetRecord: {
            super: 'base',
            model: true,
            service: { enabled: true },
            router: { enabled: false },
            cache: { enabled: false },
            event: { enabled: false },
            search: { enabled: false },
            backoffice: { enabled: false },
            definition: {
                projectCode: { type: 'string', required: true, description: 'Project code selected by the framework.' },
                environmentCode: { type: 'string', required: true, description: 'Deployment environment selected by the framework.' },
                serverCode: { type: 'string', required: true, description: 'Process runtime hosting the approval.' },
                enterpriseCode: { type: 'string', required: true, description: 'Verified Enterprise whose operators can use the target.' },
                runOnNode: { type: 'string', required: true, description: 'Execution node where the approval was recorded.' },
                targetCode: { type: 'string', required: true, description: 'Original approved Cron target identifier.' },
                target: { type: 'object', required: true, description: 'Immutable approved target, timing, and bounded Process context.' },
                approvedBy: { type: 'string', required: true, description: 'Verified human who approved the target.' },
                revokedBy: { type: 'string', required: false, description: 'Verified human who revoked the approval.' },
            },
        },

        cronJob: {
            super: 'base',
            model: true,
            service: {
                enabled: true
            },
            cache: {
                enabled: false,
                ttl: 100
            },
            router: {
                enabled: true
            },
            virtualProperties: {
                fullname: 'DefaultCronJobVirtualService.getFullName',
            },
            definition: {
                runOnNode: {
                    type: 'string',
                    required: true,
                    description: 'Execution node or cluster id, where job will run. this to avoid running job in multiple nodes'
                },
                runOnInit: {
                    type: 'bool',
                    required: true,
                    default: false,
                    description: 'Required to flag if need to run imitiately job created'
                },
                jobDetail: {
                    type: 'object',
                    required: false,
                    description: 'Cron execution target. Supports processTrigger, startNode, internal, external, and optional errorNode handlers.'
                },
                trigger: {
                    type: 'object',
                    required: true,
                    description: 'Number of trigger expression'
                },
                start: {
                    type: 'date',
                    required: true,
                    description: 'Job start timestamp'
                },
                end: {
                    type: 'date',
                    required: false,
                    description: 'Job end timestamp'
                },
                priority: {
                    type: 'number',
                    required: true,
                    default: 0,
                    description: 'define priority to get preference when there are multiple job'
                },
                status: {
                    enum: [ENUMS.CronJobStatus.NEW.key, ENUMS.CronJobStatus.SUCCESS.key, ENUMS.CronJobStatus.ERROR.key],
                    required: true,
                    default: ENUMS.CronJobStatus.NEW.key,
                    description: 'Last execution result [NEW, SUCCESS ERROR]'
                },
                state: {
                    enum: [ENUMS.CronJobState.NEW.key, ENUMS.CronJobState.RUNNING.key, ENUMS.CronJobState.ACTIVE.key, ENUMS.CronJobState.PAUSED.key, ENUMS.CronJobState.STOPED.key, ENUMS.CronJobState.CREATED.key, ENUMS.CronJobState.REMOVED.key],
                    required: true,
                    default: 'NEW',
                    description: 'Current state of JOB [NEW, RUNNING, ACTIVE, PAUSED, STOPED, CREATED, REMOVED]'
                },
                startTime: { type: 'date', required: false, readOnly: true, description: 'Last admitted execution start, owned by Cron.' },
                endTime: { type: 'date', required: false, readOnly: true, description: 'Last terminal execution time, owned by Cron.' },
                lastEndTime: { type: 'date', required: false, readOnly: true, description: 'Previous execution end time, owned by Cron.' },
                activeTime: { type: 'date', required: false, readOnly: true, description: 'Last scheduler activation time.' },
                stopTime: { type: 'date', required: false, readOnly: true, description: 'Last scheduler stop time.' },
                lastSkippedAt: { type: 'date', required: false, readOnly: true, description: 'Last natural tick skipped because this job was already executing. Skipped ticks are never replayed.' },
                log: {
                    type: 'array',
                    required: false,
                    description: 'Last result of job execution'
                },
                emails: {
                    type: 'array',
                    required: false,
                    description: 'List of email ids to send execution report'
                }
            }
        }
    }
};

// Model-purpose presentation belongs to this schema owner; it grants no operations.
module.exports.cronjob.cronJobLog.backoffice = Object.assign({ description: "Recorded Cron execution outcomes. Inspect the original run before repeating uncertain work." }, module.exports.cronjob.cronJobLog.backoffice);
module.exports.cronjob.cronJob.backoffice = Object.assign({ description: "Scheduled job definitions and owner-approved targets. Saving a definition does not activate its schedule." }, module.exports.cronjob.cronJob.backoffice);
