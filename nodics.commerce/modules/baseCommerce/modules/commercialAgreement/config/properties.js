/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/**
 * @module commercialAgreement/config/properties
 * @description Complete agreement mechanics defaults, never business selections.
 * @layer config
 * @owner commercialAgreement
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The commercialAgreement defaults remain the base.
 * @property {Object} data Describes the release sections that other modules can select for commercialAgreement.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} commercialAgreement Bounds agreement versions, benefit selections and the records returned to authorized readers.
 * @property {Object} schemaPolicies Supplies named commercialAgreement policy fragments that nDatabase merges before schema inheritance.
 */
module.exports = {
    data: {
        dataReleases: {
            contributionDefaults: {
                commercialAgreement: {
                    accessDefinitions: { $config: 'replace', value: ['permissionCatalogue'] }
                }
            }
        }
    },
    tooling: {
        commands: {
            'acceptance:commercial-agreement': {
                acceptanceContract: true,
                projectHome: true,
                handler: '@nTooling/node-script',
                script: 'src/service/acceptance/defaultCommercialAgreementAcceptanceService.mjs'
            }
        }
    },
    commercialAgreement: {
        // Bounds are positive safe integers within validation.maximumConfiguredBound.
        // Workspace page size cannot exceed maximumPageSize; no service fallback.
        maximumVersions: 500,
        maximumBenefits: 100,
        maximumSelectedProducts: 1000,
        maximumRecordBytes: 1048576,
        maximumPageSize: 100,
        readPermission: 'commerce.agreement.read',
        writePermission: 'commerce.agreement.manage',
        enterpriseReference: {
            apiVersion: 'v0',
            targetAuthority: { publication: 'OPERATIONAL' },
            timeoutMs: 30000,
            validation: { timeoutMs: { minimum: 1, maximum: 60000 } }
        },
        // Catalogue sources may be detached from the operational Agreement runtime.
        // The installed catalogue ownership determines placement unless intentionally overridden.
        catalogueReferences: {
            mode: null,
            connectionName: null,
            apiVersion: 'v0',
            targetAuthority: { publication: 'STAGED' },
            timeoutMs: 30000,
            validation: { timeoutMs: { minimum: 1, maximum: 60000 } }
        },
        workspace: { pageSize: 25 },
        acceptance: { requestTimeoutMs: 30000, maximumAgreements: 50 },
        validation: {
            identifierPattern: '^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$',
            maximumTextLength: 8192,
            maximumConfiguredBound: 10000000
        }
    },
    schemaPolicies: { commercialAgreement: { operational: { accessGroups: { serviceAccountUserGroup: 10 } } } }
};
