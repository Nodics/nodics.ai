/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module rulesApi/config/properties
 * @description Rules API exposure defaults and BackOffice presentation settings.
 * @layer config
 * @owner rulesApi
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The rulesApi defaults remain the base.
 * @property {Object} rulesEngine Contributes rule definition limits or approval requirements for publishing rules.
 * @property {Object} process Registers owner actions available to workflow definitions.
 * @property {Object} apiExposure Defines route categories for rulesApi. The router checks exposure separately from caller permissions.
 * @property {Object} backofficeFunctionalModuleActivationData Lists data prerequisites for activating a functional module through BackOffice.
 */
module.exports = {
    rulesEngine: {
        approval: {
            definitionCode: 'rulesPolicyApproval',
            processTarget: { targetAuthority: { publication: 'OPERATIONAL' } },
            actionAuthority: { targetAuthority: { publication: 'OPERATIONAL' } }
        }
    },
    process: {
        actionAdapters: {
            definitions: {
                'rulesApi.applyDecision': {
                    remote: {
                        target: 'rulesApi',
                        targetAuthority: { publication: 'OPERATIONAL' },
                        apiName: '/workflow/actions/applyDecision',
                        reviewedOwnerRecord: true,
                        requiresCompletedTask: true
                    }
                }
            }
        }
    },
    apiExposure: {
        categories: {
            rulesManagement: { enabled: true }
        }
    },
  backofficeFunctionalModuleActivationData: {
    "modules": {
      "nodics.rulesEngine": {
        "dataPackages": {
          "$config": "keyed",
          "key": "code",
          "entries": [
            {
              "code": "rulesApi:rulesPolicyApproval",
              "targetModule": "workflow"
            }
          ]
        }
      }
    }
  },
};
