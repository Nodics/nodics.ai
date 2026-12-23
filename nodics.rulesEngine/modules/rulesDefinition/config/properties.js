/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module rulesDefinition/config/properties
 * @description Configurable defaults for governed rule definitions.
 * @layer config
 * @owner rulesDefinition
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The rulesDefinition defaults remain the base.
 * @property {Object} rulesEngine Contributes rule definition limits or approval requirements for publishing rules.
 * @property {Object} dataResetProvider Lists rulesDefinition resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} schemaPolicies Supplies named rulesDefinition policy fragments that nDatabase merges before schema inheritance.
 */
module.exports = {
  rulesEngine: {
    limits: {
      maximumRuleGroupsPerSet: 250,
      maximumConditionsPerGroup: 50,
      maximumGroupDepth: 5,
    },
  },
  dataResetProvider: {
    contributions: {
      rulesDefinition: {
        serviceNames: {
          DefaultRuleSetService: true,
          DefaultRuleSetVersionService: true,
          DefaultScoreBandSetService: true,
          DefaultScoreBandSetVersionService: true,
          DefaultRuleAuditEventService: true,
        },
      },
    },
  },
  schemaPolicies: {
    rulesDefinition: {
      operational: {
        accessGroups: {
          adminGroup: 10,
          serviceAccountUserGroup: 10,
          employeeUserGroup: 10,
        },
      },
    },
  },
};
