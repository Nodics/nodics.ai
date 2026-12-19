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
                    moduleName: 'rulesApi',
                    operation: 'applyDecision',
                    remote: {
                        target: 'rulesApi',
                        moduleName: 'rulesApi',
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
