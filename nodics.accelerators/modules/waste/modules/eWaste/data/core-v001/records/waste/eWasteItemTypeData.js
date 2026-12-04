/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module eWaste/data/core-v001/records/waste/eWasteItemTypeData
 * @description Immutable forward reference records.
 * @owner eWaste
 * @layer data
 * @override A separately reviewed owner release can supply replacement records for this selection and its original destination.
 */
module.exports = {
    "record0": {
        "code": "MOBILE_PHONE",
        "categoryCode": "MOBILE_DEVICE",
        "name": {
            "en": "Mobile Phone"
        },
        "requiresBrand": true,
        "requiresModel": true,
        "requiresSerial": false,
        "requiresWeight": false,
        "requiresQuantity": true,
        "allowedConditionGrades": [
            "WORKING",
            "REUSABLE",
            "REPAIRABLE",
            "PARTS_ONLY",
            "RECYCLABLE",
            "DAMAGED",
            "HAZARDOUS",
            "UNKNOWN"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record1": {
        "code": "SMARTPHONE",
        "categoryCode": "MOBILE_DEVICE",
        "name": {
            "en": "Smartphone"
        },
        "requiresBrand": true,
        "requiresModel": true,
        "requiresSerial": false,
        "requiresWeight": false,
        "requiresQuantity": true,
        "allowedConditionGrades": [
            "WORKING",
            "REUSABLE",
            "REPAIRABLE",
            "PARTS_ONLY",
            "RECYCLABLE",
            "DAMAGED",
            "HAZARDOUS",
            "UNKNOWN"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record2": {
        "code": "FEATURE_PHONE",
        "categoryCode": "MOBILE_DEVICE",
        "name": {
            "en": "Feature Phone"
        },
        "requiresBrand": true,
        "requiresModel": false,
        "requiresSerial": false,
        "requiresWeight": false,
        "requiresQuantity": true,
        "allowedConditionGrades": [
            "WORKING",
            "REUSABLE",
            "REPAIRABLE",
            "PARTS_ONLY",
            "RECYCLABLE",
            "DAMAGED",
            "HAZARDOUS",
            "UNKNOWN"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record3": {
        "code": "LAPTOP",
        "categoryCode": "LAPTOP_COMPUTER",
        "name": {
            "en": "Laptop"
        },
        "requiresBrand": true,
        "requiresModel": true,
        "requiresSerial": false,
        "requiresWeight": true,
        "requiresQuantity": true,
        "allowedConditionGrades": [
            "WORKING",
            "REUSABLE",
            "REPAIRABLE",
            "PARTS_ONLY",
            "RECYCLABLE",
            "DAMAGED",
            "HAZARDOUS",
            "UNKNOWN"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record4": {
        "code": "TABLET_DEVICE",
        "categoryCode": "TABLET",
        "name": {
            "en": "Tablet Device"
        },
        "requiresBrand": true,
        "requiresModel": true,
        "requiresSerial": false,
        "requiresWeight": false,
        "requiresQuantity": true,
        "allowedConditionGrades": [
            "WORKING",
            "REUSABLE",
            "REPAIRABLE",
            "PARTS_ONLY",
            "RECYCLABLE",
            "DAMAGED",
            "HAZARDOUS",
            "UNKNOWN"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record5": {
        "code": "DESKTOP_TOWER",
        "categoryCode": "DESKTOP_COMPUTER",
        "name": {
            "en": "Desktop Tower"
        },
        "requiresBrand": true,
        "requiresModel": false,
        "requiresSerial": false,
        "requiresWeight": true,
        "requiresQuantity": true,
        "allowedConditionGrades": [
            "WORKING",
            "REUSABLE",
            "REPAIRABLE",
            "PARTS_ONLY",
            "RECYCLABLE",
            "DAMAGED",
            "HAZARDOUS",
            "UNKNOWN"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record6": {
        "code": "COMPUTER_MONITOR",
        "categoryCode": "MONITOR_DISPLAY",
        "name": {
            "en": "Computer Monitor"
        },
        "requiresBrand": true,
        "requiresModel": false,
        "requiresSerial": false,
        "requiresWeight": true,
        "requiresQuantity": true,
        "allowedConditionGrades": [
            "WORKING",
            "REUSABLE",
            "REPAIRABLE",
            "PARTS_ONLY",
            "RECYCLABLE",
            "DAMAGED",
            "HAZARDOUS",
            "UNKNOWN"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record7": {
        "code": "CHARGER",
        "categoryCode": "CABLE_CHARGER",
        "name": {
            "en": "Charger"
        },
        "requiresBrand": false,
        "requiresModel": false,
        "requiresSerial": false,
        "requiresWeight": false,
        "requiresQuantity": true,
        "allowedConditionGrades": [
            "WORKING",
            "REUSABLE",
            "REPAIRABLE",
            "PARTS_ONLY",
            "RECYCLABLE",
            "DAMAGED",
            "HAZARDOUS",
            "UNKNOWN"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record8": {
        "code": "CABLE",
        "categoryCode": "CABLE_CHARGER",
        "name": {
            "en": "Cable"
        },
        "requiresBrand": false,
        "requiresModel": false,
        "requiresSerial": false,
        "requiresWeight": false,
        "requiresQuantity": true,
        "allowedConditionGrades": [
            "WORKING",
            "REUSABLE",
            "REPAIRABLE",
            "PARTS_ONLY",
            "RECYCLABLE",
            "DAMAGED",
            "HAZARDOUS",
            "UNKNOWN"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record9": {
        "code": "EARPHONES",
        "categoryCode": "CABLE_CHARGER",
        "name": {
            "en": "Earphones"
        },
        "requiresBrand": false,
        "requiresModel": false,
        "requiresSerial": false,
        "requiresWeight": false,
        "requiresQuantity": true,
        "allowedConditionGrades": [
            "WORKING",
            "REUSABLE",
            "REPAIRABLE",
            "PARTS_ONLY",
            "RECYCLABLE",
            "DAMAGED",
            "HAZARDOUS",
            "UNKNOWN"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record10": {
        "code": "POWER_BANK_DEVICE",
        "categoryCode": "POWER_BANK",
        "name": {
            "en": "Power Bank Device"
        },
        "requiresBrand": false,
        "requiresModel": false,
        "requiresSerial": false,
        "requiresWeight": false,
        "requiresQuantity": true,
        "allowedConditionGrades": [
            "WORKING",
            "REUSABLE",
            "REPAIRABLE",
            "PARTS_ONLY",
            "RECYCLABLE",
            "DAMAGED",
            "HAZARDOUS",
            "UNKNOWN"
        ],
        "evidencePolicyCode": "EWASTE_BATTERY_PHOTO",
        "impactProfileCode": "EWASTE_BATTERY_COUNT",
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record11": {
        "code": "LOOSE_LITHIUM_BATTERY",
        "categoryCode": "LITHIUM_BATTERY",
        "name": {
            "en": "Loose Lithium Battery"
        },
        "requiresBrand": false,
        "requiresModel": false,
        "requiresSerial": false,
        "requiresWeight": false,
        "requiresQuantity": true,
        "allowedConditionGrades": [
            "DAMAGED",
            "HAZARDOUS",
            "UNKNOWN",
            "RECYCLABLE"
        ],
        "evidencePolicyCode": "EWASTE_BATTERY_PHOTO",
        "impactProfileCode": "EWASTE_BATTERY_COUNT",
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record12": {
        "code": "SMALL_HOME_APPLIANCE",
        "categoryCode": "SMALL_APPLIANCE",
        "name": {
            "en": "Small Home Appliance"
        },
        "requiresBrand": false,
        "requiresModel": false,
        "requiresSerial": false,
        "requiresWeight": true,
        "requiresQuantity": true,
        "allowedConditionGrades": [
            "WORKING",
            "REUSABLE",
            "REPAIRABLE",
            "PARTS_ONLY",
            "RECYCLABLE",
            "DAMAGED",
            "HAZARDOUS",
            "UNKNOWN"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record13": {
        "code": "UNKNOWN_ELECTRONIC_ITEM",
        "categoryCode": "MIXED_ELECTRONICS",
        "name": {
            "en": "Unknown Electronic Item"
        },
        "requiresBrand": false,
        "requiresModel": false,
        "requiresSerial": false,
        "requiresWeight": false,
        "requiresQuantity": true,
        "allowedConditionGrades": [
            "WORKING",
            "REUSABLE",
            "REPAIRABLE",
            "PARTS_ONLY",
            "RECYCLABLE",
            "DAMAGED",
            "HAZARDOUS",
            "UNKNOWN"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    }
};
