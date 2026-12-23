/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module wasteCarbon/config/properties @description Complete reusable defaults and validation bounds. Evidence selection remains governed data; no provider is qualified by default. @owner wasteCarbon @layer config @override Later layers supply intentional value overrides only.
 * @property {Object} tooling Registers module commands and checks available to the tooling runner.
 * @property {Object} wasteCarbon Specifies carbon provider qualification, evidence validation and calculation limits.
 * @property {Object} schemaPolicies Supplies named wasteCarbon policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} apiExposure Defines route categories for wasteCarbon. The router checks exposure separately from caller permissions.
 * @property {Object} backofficeApplicationInitialization Identifies wasteCarbon releases used by guided preparation before application activation.
 * @property {Object} data Describes the release sections that other modules can select for wasteCarbon.
 */
module.exports = {
    tooling: {
        commands: {
            'acceptance:waste-carbon': {
                acceptanceContract: true, projectHome: true, handler: '@nTooling/node-script',
                script: 'src/service/acceptance/defaultWasteCarbonHttpAcceptanceService.mjs'
            }
        },
        acceptance: {
            wasteCarbonHttp: {
                timeoutMs: 10000, maximumSelectionBytes: 65536, maximumResponseBytes: 262144,
                authorizationEnvironment: 'NODICS_WASTE_CARBON_ACCEPTANCE_AUTHORIZATION'
            }
        }
    },
    wasteCarbon: {
        mock: { enabled: false , evidenceDefaults: {
  "providerService": "DefaultWasteCarbonMockProviderService",
  "qualificationRef": {
    "module": "wasteCarbon",
    "schema": "wasteCarbonMockEvidence"
  }
} },
        profile: { connectionName: 'profile', targetAuthority: { publication: 'OPERATIONAL' }, timeoutMs: 10000 },
        evidence: { providerService: null, qualificationRef: null, allowSynthetic: false },
        validation: {
            quantityScale: { minimum: 0, maximum: 8 }, quantityDigits: { minimum: 1, maximum: 100 },
            operationalLimit: { minimum: 1, maximum: 100000 }, timeoutMs: { minimum: 1, maximum: 100000 }
        },
        limits: { quantityScale: 8, quantityDigits: 30, allocationsPerLot: 500, operationsPerLot: 2000, pageSize: 50, providerTimeoutMs: 10000 }
    },
    schemaPolicies: { wasteCarbon: { operational: { accessGroups: { serviceAccountUserGroup: 10, adminGroup: 10 } } } },
    apiExposure: { categories: { carbonInternal: { enabled: true }, carbonRead: { enabled: true } } },
    backofficeApplicationInitialization: {
      preparationReleases: {
        wasteCarbon: {
          "wasteCarbon:participantAccessGroups": {
            "kind": "Carbon customer participation access",
            "required": true,
            "trigger": "USER"
          }
        },
      },
    },
  data: {
    dataReleases: {
      contributionDefaults: {
        wasteCarbon: {
          accessDefinitions: {
            "$config": "replace",
            "value": [
              "participantAccessGroups",
              "permissionCatalogue"
            ]
          },
        },
      },
    },
  },
};
