/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cronjob/config/properties
 * @description Cronjob runtime properties for node responsibility handlers, startup activation, retry timing, and default error codes.
 * @layer config
 * @owner cronjob
 * @override Project, environment, server, or node layers may override cronjob scheduling behavior without changing framework defaults.
 * @property {Object} apiExposure Defines route categories for cronjob. The router checks exposure separately from caller permissions.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} dataResetProvider Lists cronjob resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} nodePingableModules Identifies modules that participate in node health checks.
 * @property {Object} cronjob Configures scheduling, process trigger routing and draft handling.
 * @property {Object} defaultErrorCodes Maps failure categories to the default codes used when reporting errors.
 */
module.exports = {
    apiExposure: {
        categories: {
            processManagement: { inheritUnknown: true }
        }
    },
    tooling: {
        commands: {
            'acceptance:cronjob-execution': {
                acceptanceContract: true,
                projectHome: true,
                handler: '@nTooling/node-script',
                script: 'src/service/acceptance/defaultCronJobExecutionAcceptanceService.mjs'
            }
        }
    },

    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "cronjob": {
                "serviceNames": {
                    "DefaultCronJobLogService": true,
                    "DefaultCronJobService": true
                }
            }
        }
    },


    nodePingableModules: {
        cronjob: {
            enabled: false,
            nodeUpHandler: 'defaultCronJobNodeUpHandlerPipeline',
            nodeDownHandler: 'defaultCronJobNodeDownHandlerPipeline'
        }
    },

    cronjob: {
        processTriggerConnection: 'workflow',
        processRetrySleepTime: 2000,
        runOnStartup: false,
        scheduleDrafts: {
            enabled: {
              "$config": "env",
              "name": "NODICS_CRON_SCHEDULE_DRAFTS_ENABLED",
              "type": "boolean",
              "fallback": false
            },
            activationEnabled: {
              "$config": "env",
              "name": "NODICS_CRON_SCHEDULE_ACTIVATION_ENABLED",
              "type": "boolean",
              "fallback": false
            },
            lifecyclePresentation: require("../data/backoffice/schedulePresentation.json").lifecyclePresentation,
            presentation: require("../data/backoffice/schedulePresentation.json").presentation,
        },
    },

    defaultErrorCodes: {
        CronJobError: 'ERR_JOB_00000'
    },
};
