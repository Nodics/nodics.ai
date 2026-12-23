/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module commerceSearchCore/config/properties
 * @description Defines Commerce Search runtime policy and schema access.
 * @layer config
 * @owner commerceSearchCore
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The commerceSearchCore defaults remain the base.
 * @property {Object} search Configures search participation for the commerceSearchCore module.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} dataResetProvider Lists commerceSearchCore resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} commerceSearch Weights commerce results when ranking catalogue matches.
 * @property {Object} schemaPolicies Supplies named commerceSearchCore policy fragments that nDatabase merges before schema inheritance.
 */
module.exports = {
  // Search participation follows this capability, independently of runtime role labels.
  search: { commerceSearchCore: { options: { enabled: true } } },
  tooling: {
    commands: {
      "acceptance:commerce-search-ranking": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script: "src/service/acceptance/defaultCommerceSearchRankingAcceptanceService.mjs",
      },
    },
  },
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      commerceSearchCore: {
        serviceNames: {
          DefaultCommerceSearchRuleProjectionService: true,
          DefaultCommerceSearchRuleService: true,
          DefaultCommerceSearchRuleVersionService: true,
        },
      },
    },
  },

  commerceSearch: {
    ranking: {
      // Completeness bounds are positive safe integers; page/rule limits cannot
      // exceed maximumRuleScan. Missing values fail owner validation.
      enabled: true,
      searchIndexName: "commerceSearchRuleProjection",
      maximumRulesPerRequest: 50,
      maximumActionsPerRule: 200,
      maximumRuleScan: 5000,
      rulePageSize: 100,
      maximumCandidateProducts: 10000,
      // Safe integer used only when a governed rule omits priority; zero is explicit.
      defaultRulePriority: 0,
      actionWeights: { BOOST: 1000, BURY: -1000 },
      supportedActionTypes: ["PIN", "BOOST", "BURY"],
      supportedScopeTypes: ["GLOBAL", "CATEGORY", "SEARCH_TERM"],
    },
  },
  schemaPolicies: {
    commerceSearchCore: {
      operational: {
        accessGroups: {
          adminGroup: 10,
          commerceOperatorUserGroup: 10,
          serviceAccountUserGroup: 10,
        },
      },
      tenantOwned: {
        accessGroups: {
          adminGroup: 10,
          commerceOperatorUserGroup: 10,
          serviceAccountUserGroup: 10,
        },
      },
    },
  },
};
