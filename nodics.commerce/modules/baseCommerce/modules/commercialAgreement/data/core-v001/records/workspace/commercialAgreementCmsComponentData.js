/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module commercialAgreement/data/core-v001/records/workspace/commercialAgreementCmsComponentData
 * @description Owner-managed CMS presentation, never agreement or access authority.
 * @owner commercialAgreement
 * @layer data
 * @override Extend the Commercial agreement workspace presentation dataset through its owner’s Core release and keep its WCMS_STAGED destination.
 */
module.exports = {
    "record0": {
        "functionalModule": "nodics.commerce",
        "active": true,
        "code": "commercialAgreementWorkspaceCopy",
        "typeCode": "commercialAgreementCopyType",
        "accessMode": "AUTHENTICATED",
        "authoringScope": {
            "enterpriseCode": "default",
            "catalogCode": "axisContentCatalog",
            "siteCode": "axisCmsSite"
        },
        "properties": {
            "title": "Commercial agreements",
            "message": "Agreed commercial terms",
            "enterpriseCode": "Enterprise",
            "code": "Agreement reference",
            "search": "Load agreements",
            "refresh": "Refresh",
            "create": "New agreement",
            "amend": "Amend agreed terms",
            "history": "Agreement history",
            "version": "Version",
            "revision": "Revision",
            "actor": "Recorded by",
            "recordedAt": "Recorded at",
            "agreedPrice": "Agreed price",
            "empty": "No agreements found.",
            "selectAgreement": "Select an agreement to inspect its history.",
            "working": "Working",
            "unavailable": "The workspace could not be loaded.",
            "recorded": "Agreed terms recorded.",
            "uncertain": "The command outcome is unconfirmed. Inspect retained history before deciding whether to retry the same command.",
            "review": "Review agreed terms",
            "confirm": "Record agreed terms",
            "cancel": "Cancel",
            "discard": "Discard draft",
            "discardTitle": "Discard these unsaved terms?",
            "retry": "Retry original command",
            "inspect": "Inspect retained history",
            "commandId": "Command reference",
            "invalid": "Check required fields and selected values.",
            "model": "Commercial model",
            "paymentTerms": "Payment terms",
            "packageCode": "Product package reference",
            "packageVersion": "Package version",
            "packageCatalog": "Package catalogue version",
            "priceCode": "Price row reference",
            "priceVersion": "Price version",
            "priceCatalog": "Price catalogue version",
            "services": "Agreed services",
            "allowances": "Descriptive allowances",
            "effectiveFrom": "Effective from (ISO date with timezone)",
            "effectiveTo": "Effective until (ISO date with timezone)",
            "serviceStart": "Service starts (ISO date with timezone)",
            "paymentSchedule": "Payment schedule",
            "billingPeriod": "Billing period",
            "renewalMode": "Renewal mode",
            "renewalPeriod": "Renewal period",
            "renewalNotice": "Renewal notice terms",
            "renewalEvidence": "Renewal agreement evidence",
            "terminationTerms": "Termination terms",
            "financialTreatment": "Agreed financial treatment",
            "evidenceRef": "Agreement evidence reference",
            "benefits": "Search benefits",
            "benefitCode": "Benefit reference",
            "source": "Benefit source",
            "targetType": "Coupon targeting",
            "productCodes": "Selected Product codes (one per line)",
            "storeCode": "Store reference",
            "validFrom": "Benefit starts (ISO date with timezone)",
            "validTo": "Benefit ends (ISO date with timezone)",
            "additionalBenefitTerms": "Additional benefit terms",
            "financialReferences": "Existing financial references",
            "financialOwner": "Financial record owner",
            "referenceCode": "Record reference",
            "referenceVersion": "Record version",
            "referenceCatalog": "Record catalogue version",
            "addBenefit": "Add benefit",
            "addReference": "Add financial reference",
            "remove": "Remove",
            "previous": "Previous page",
            "next": "Next page",
            "none": "None",
            "FIXED_PRICE": "Fixed price",
            "SUBSCRIPTION": "Subscription",
            "PREPAID": "Prepaid",
            "INVOICE": "Invoice terms",
            "NONE": "No renewal",
            "MANUAL": "Manual renewal",
            "AUTOMATIC": "Expressly agreed automatic renewal",
            "PACKAGE_INCLUDED": "Included in package",
            "ADD_ON": "Additional agreed benefit",
            "SELECTED_COUPONS": "Selected coupons",
            "ALL_ENTERPRISE_COUPONS": "All coupons issued by this Enterprise",
            "order": "Commerce order",
            "paymentCore": "Payment transaction"
        }
    }
};
