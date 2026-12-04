/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module commercialAgreement/data/core-v001/records/workspace/commercialAgreementCmsTypeData
 * @description Owner-managed CMS presentation, never agreement or access authority.
 * @owner commercialAgreement
 * @layer data
 * @override Extend the Commercial agreement workspace presentation dataset through its owner’s Core release and keep its WCMS_STAGED destination.
 */
module.exports = {
    "record0": {
        "functionalModule": "nodics.commerce",
        "active": true,
        "code": "commercialAgreementCopyType",
        "kind": "COMPONENT",
        "contractVersion": 1,
        "propertySchema": {
            "title": {
                "type": "string",
                "localized": true
            },
            "message": {
                "type": "string",
                "localized": true
            },
            "enterpriseCode": {
                "type": "string",
                "localized": true
            },
            "code": {
                "type": "string",
                "localized": true
            },
            "search": {
                "type": "string",
                "localized": true
            },
            "refresh": {
                "type": "string",
                "localized": true
            },
            "create": {
                "type": "string",
                "localized": true
            },
            "amend": {
                "type": "string",
                "localized": true
            },
            "history": {
                "type": "string",
                "localized": true
            },
            "version": {
                "type": "string",
                "localized": true
            },
            "revision": {
                "type": "string",
                "localized": true
            },
            "actor": {
                "type": "string",
                "localized": true
            },
            "recordedAt": {
                "type": "string",
                "localized": true
            },
            "agreedPrice": {
                "type": "string",
                "localized": true
            },
            "empty": {
                "type": "string",
                "localized": true
            },
            "selectAgreement": {
                "type": "string",
                "localized": true
            },
            "working": {
                "type": "string",
                "localized": true
            },
            "unavailable": {
                "type": "string",
                "localized": true
            },
            "recorded": {
                "type": "string",
                "localized": true
            },
            "uncertain": {
                "type": "string",
                "localized": true
            },
            "review": {
                "type": "string",
                "localized": true
            },
            "confirm": {
                "type": "string",
                "localized": true
            },
            "cancel": {
                "type": "string",
                "localized": true
            },
            "discard": {
                "type": "string",
                "localized": true
            },
            "discardTitle": {
                "type": "string",
                "localized": true
            },
            "retry": {
                "type": "string",
                "localized": true
            },
            "inspect": {
                "type": "string",
                "localized": true
            },
            "commandId": {
                "type": "string",
                "localized": true
            },
            "invalid": {
                "type": "string",
                "localized": true
            },
            "model": {
                "type": "string",
                "localized": true
            },
            "paymentTerms": {
                "type": "string",
                "localized": true
            },
            "packageCode": {
                "type": "string",
                "localized": true
            },
            "packageVersion": {
                "type": "string",
                "localized": true
            },
            "packageCatalog": {
                "type": "string",
                "localized": true
            },
            "priceCode": {
                "type": "string",
                "localized": true
            },
            "priceVersion": {
                "type": "string",
                "localized": true
            },
            "priceCatalog": {
                "type": "string",
                "localized": true
            },
            "services": {
                "type": "string",
                "localized": true
            },
            "allowances": {
                "type": "string",
                "localized": true
            },
            "effectiveFrom": {
                "type": "string",
                "localized": true
            },
            "effectiveTo": {
                "type": "string",
                "localized": true
            },
            "serviceStart": {
                "type": "string",
                "localized": true
            },
            "paymentSchedule": {
                "type": "string",
                "localized": true
            },
            "billingPeriod": {
                "type": "string",
                "localized": true
            },
            "renewalMode": {
                "type": "string",
                "localized": true
            },
            "renewalPeriod": {
                "type": "string",
                "localized": true
            },
            "renewalNotice": {
                "type": "string",
                "localized": true
            },
            "renewalEvidence": {
                "type": "string",
                "localized": true
            },
            "terminationTerms": {
                "type": "string",
                "localized": true
            },
            "financialTreatment": {
                "type": "string",
                "localized": true
            },
            "evidenceRef": {
                "type": "string",
                "localized": true
            },
            "benefits": {
                "type": "string",
                "localized": true
            },
            "benefitCode": {
                "type": "string",
                "localized": true
            },
            "source": {
                "type": "string",
                "localized": true
            },
            "targetType": {
                "type": "string",
                "localized": true
            },
            "productCodes": {
                "type": "string",
                "localized": true
            },
            "storeCode": {
                "type": "string",
                "localized": true
            },
            "validFrom": {
                "type": "string",
                "localized": true
            },
            "validTo": {
                "type": "string",
                "localized": true
            },
            "additionalBenefitTerms": {
                "type": "string",
                "localized": true
            },
            "financialReferences": {
                "type": "string",
                "localized": true
            },
            "financialOwner": {
                "type": "string",
                "localized": true
            },
            "referenceCode": {
                "type": "string",
                "localized": true
            },
            "referenceVersion": {
                "type": "string",
                "localized": true
            },
            "referenceCatalog": {
                "type": "string",
                "localized": true
            },
            "addBenefit": {
                "type": "string",
                "localized": true
            },
            "addReference": {
                "type": "string",
                "localized": true
            },
            "remove": {
                "type": "string",
                "localized": true
            },
            "previous": {
                "type": "string",
                "localized": true
            },
            "next": {
                "type": "string",
                "localized": true
            },
            "none": {
                "type": "string",
                "localized": true
            },
            "FIXED_PRICE": {
                "type": "string",
                "localized": true
            },
            "SUBSCRIPTION": {
                "type": "string",
                "localized": true
            },
            "PREPAID": {
                "type": "string",
                "localized": true
            },
            "INVOICE": {
                "type": "string",
                "localized": true
            },
            "NONE": {
                "type": "string",
                "localized": true
            },
            "MANUAL": {
                "type": "string",
                "localized": true
            },
            "AUTOMATIC": {
                "type": "string",
                "localized": true
            },
            "PACKAGE_INCLUDED": {
                "type": "string",
                "localized": true
            },
            "ADD_ON": {
                "type": "string",
                "localized": true
            },
            "SELECTED_COUPONS": {
                "type": "string",
                "localized": true
            },
            "ALL_ENTERPRISE_COUPONS": {
                "type": "string",
                "localized": true
            },
            "order": {
                "type": "string",
                "localized": true
            },
            "paymentCore": {
                "type": "string",
                "localized": true
            }
        }
    }
};
