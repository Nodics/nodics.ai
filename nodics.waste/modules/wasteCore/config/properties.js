/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module wasteCore/config/properties @description Provides shared Waste defaults. @layer config @owner wasteCore @override Partner modules may refine policy through configuration layering.
 * @property {Object} data Registers wasteCore installation handlers.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} dataResetProvider Lists wasteCore resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} schemaPolicies Supplies named wasteCore policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} waste Defines Waste operator views and the checks applied to operational requests.
 * @property {Object} backofficeApplicationInitialization Identifies wasteCore releases used by guided preparation before application activation.
 */
module.exports = {
  data: { dataReleases: { installers: { WASTE_OPENING_ASSETS: "DefaultWasteOpeningAssetContributionService" },
  } },
  tooling: {
        commands: {
            'acceptance:waste-backoffice': {
                acceptanceContract: true,
                projectHome: true,
                handler: '@nTooling/node-script',
                script: 'src/service/acceptance/defaultWasteBackofficeAcceptanceService.mjs'
            }
        },
  },
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "wasteCore": {
                "serviceNames": {
                    "DefaultWasteAssetCreationPolicyService": true,
                    "DefaultWasteAssetMarketplaceProjectionService": true,
                    "DefaultWasteAssetOwnershipEventService": true,
                    "DefaultWasteAssetService": true,
                    "DefaultWasteAssetTransferPolicyService": true,
                    "DefaultWasteAssetTypeService": true,
                    "DefaultWasteCarbonSettlementPolicyService": true,
                    "DefaultWasteCouponRedemptionSettlementPolicyService": true,
                    "DefaultWasteLifecyclePolicyService": true,
                    "DefaultWasteMarketplaceEligibilityPolicyService": true,
                    "DefaultWasteRewardSettlementPolicyService": true
                }
            }
        }
    },


  schemaPolicies: {
    wasteCore: {
      operational: {
        accessGroups: {
          adminGroup: 10,
          serviceAccountUserGroup: 10,
          employeeUserGroup: 0,
        },
      },
    },
  },
  waste: {
    certificateHoldings: { maximumPageSize: 100 },
    certificateCoupons: {
      maximumCertificates: 100,
      commerce: { targetAuthority: { publication: "OPERATIONAL" }, timeoutMs: 15000 },
    },
    installedDataInspection: {
      pageSize: 100,
      resources: {
        wasteFamily: 'REFERENCE',
        wasteCategory: 'REFERENCE',
        wasteItemType: 'REFERENCE',
        wasteMaterialType: 'REFERENCE',
        wasteConditionGrade: 'REFERENCE',
        wasteEvidencePolicy: 'REFERENCE',
        wasteCollectionPreset: 'REFERENCE',
        wasteCollectionPointType: 'REFERENCE',
        wasteCollectionAcceptanceRule: 'REFERENCE',
        wasteReceiptPolicy: 'REFERENCE',
        wasteVerificationPolicy: 'REFERENCE',
        wasteLifecyclePolicy: 'REFERENCE',
        wasteAssetCreationPolicy: 'REFERENCE',
        wasteAssetType: 'REFERENCE',
        wasteAssetTransferPolicy: 'REFERENCE',
        wasteMarketplaceEligibilityPolicy: 'REFERENCE',
        wasteRewardSettlementPolicy: 'REFERENCE',
        wasteCarbonSettlementPolicy: 'REFERENCE',
        wasteCouponRedemptionSettlementPolicy: 'REFERENCE',
        wasteImpactMetric: 'REFERENCE',
        wasteImpactProfile: 'REFERENCE',
        wasteSubmission: 'FINGERPRINT',
        wasteEvidence: 'FINGERPRINT',
        wasteAsset: 'FINGERPRINT',
        wasteAssetOwnershipEvent: 'FINGERPRINT',
        wasteReceipt: 'FINGERPRINT',
        wasteVerification: 'FINGERPRINT',
        wasteImpactResult: 'FINGERPRINT',
        wasteImpactSelection: 'FINGERPRINT'
      }
    },
    reviewWorkspace: { views: {
        'waste.overview': { ownerModule: 'wasteCore', label: 'Waste overview', mode: 'OVERVIEW' },
        'waste.submissions': { ownerModule: 'wasteCore', label: 'All submissions', mode: 'SUBMISSIONS' },
        'waste.reviewQueue': { ownerModule: 'wasteCore', label: 'Waste review queue', mode: 'REVIEW_QUEUE' }
    } },
    operations: {
      maximumScopePoints: 10000,
      defaultReviewQueue: "WASTE_REVIEW",
      presentation: {
        title: "Waste verification and approval",
        verifyAction: "Review verification",
        verifyTitle: "Confirm verified facts",
        verifyExplanation:
          "Save verified facts for the final decision. Verification does not create an asset or issue rewards.",
        verifySaved:
          "Verification saved. An authorized approver can now make the final decision.",
        verificationRequired:
          "Verification is required before a final decision.",
        differentApproverRequired:
          "Another employee must make the final decision.",
        readOnly:
          "Your assigned role can view this queue without changing decisions.",
        auditAction: "View review audit",
        auditTitle: "Waste review audit",
      },
      requireVerification: null,
      requireDifferentApprover: false,
      profileTarget: { targetAuthority: { publication: "OPERATIONAL" } },
    },
  },
  backofficeApplicationInitialization: {
    preparationReleases: {
      wasteCore: {
        "wasteCore:enterpriseRoles": {
          "kind": "Waste management access definitions",
          "required": true,
          "trigger": "USER"
        },
        "wasteCore:businessAccessRoles": {
          "kind": "Waste management access definitions",
          "required": true,
          "trigger": "USER"
        }
      },
    },
  },
};
