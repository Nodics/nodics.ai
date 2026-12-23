/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module wasteMaterial/config/properties @description Provides Waste Material schema policy defaults. @layer config @owner wasteMaterial @override Partner modules may add taxonomy seed/configuration.
 * @property {Object} dataResetProvider Lists wasteMaterial resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} wasteMaterial Defines the material descriptor used to identify waste inputs.
 * @property {Object} schemaPolicies Supplies named wasteMaterial policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} backofficeApplicationInitialization Identifies wasteMaterial releases used by guided preparation before application activation.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "wasteMaterial": {
                "serviceNames": {
                    "DefaultWasteCategoryService": true,
                    "DefaultWasteConditionGradeService": true,
                    "DefaultWasteEvidencePolicyService": true,
                    "DefaultWasteFamilyService": true,
                    "DefaultWasteItemTypeService": true,
                    "DefaultWasteMaterialTypeService": true
                }
            }
        }
    },
 wasteMaterial: { descriptor: { minimumFieldConfidence: 0.6, imageEvidence: { minimumPhotoConfidence: 0.8, manualLabel: 'Manual approval required', customerMessage: 'This image needs a collection-team check. You can continue submitting; the team will verify the actual item before approval.', customerReviewedMessage: 'The collection team manually reviewed this item’s image evidence before approval.', customerRecordedMessage: 'The image-evidence assessment is retained with this item’s review record. See the review outcome and public feedback for the decision.', reviewedLabel: 'Approved after manual evidence review', reviewedMessage: 'The image-evidence flag remains on this item. Its approval was recorded by an authorized human reviewer.', manualMessage: 'This image does not establish the physical item. Inspect the evidence and verify the actual item before approving. Automatic approval is prohibited.', unassessedLabel: 'Image source not assessed', unassessedMessage: 'This evidence has not been assessed for image source. It must follow manual review.', acknowledgementLabel: 'I have inspected the flagged evidence and verified the physical item for this approval.', sourceLabels: { ITEM_PHOTOGRAPH: 'Item photograph', PROMOTIONAL_GRAPHIC: 'Promotional graphic', ILLUSTRATION_OR_PAINTING: 'Illustration or painting', SCREENSHOT_OR_REPHOTO: 'Screenshot or photograph of another image', SUSPECTED_GENERATED: 'Possible generated or rendered image', UNCERTAIN: 'Image source uncertain' } }, maximumCatalogueRecords: 5000, maximumMaterials: 24, maximumWeightKg: 10000, maximumDimensionCm: 10000 } }, schemaPolicies: { wasteMaterial: { operational: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10, employeeUserGroup: 10 } } } } , backofficeApplicationInitialization: {
  preparationReleases: {
    wasteMaterial: {
      "wasteMaterial:core-v001": {
        "kind": "Waste material foundation",
        "required": true,
        "trigger": "USER"
      }
    },
  },
} };
