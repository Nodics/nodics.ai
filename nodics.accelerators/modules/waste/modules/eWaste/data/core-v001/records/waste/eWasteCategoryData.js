/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module eWaste/data/core-v001/records/waste/eWasteCategoryData
 * @description Immutable forward reference records.
 * @owner eWaste
 * @layer data
 * @override A separately reviewed owner release can supply replacement records for this selection and its original destination.
 */
module.exports = {
    "record0": {
        "code": "MOBILE_DEVICE",
        "familyCode": "ELECTRONICS",
        "name": {
            "en": "Mobile Device"
        },
        "itemTypeCodes": [
            "MOBILE_PHONE",
            "SMARTPHONE",
            "FEATURE_PHONE"
        ],
        "materialTypeCodes": [
            "LITHIUM_BATTERY",
            "CIRCUIT_BOARD",
            "PLASTIC_CASING",
            "GLASS_SCREEN"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "hazardFlags": [],
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record1": {
        "code": "LAPTOP_COMPUTER",
        "familyCode": "ELECTRONICS",
        "name": {
            "en": "Laptop Computer"
        },
        "itemTypeCodes": [
            "LAPTOP"
        ],
        "materialTypeCodes": [
            "LITHIUM_BATTERY",
            "CIRCUIT_BOARD",
            "ALUMINUM",
            "PLASTIC_CASING"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "hazardFlags": [],
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record2": {
        "code": "TABLET",
        "familyCode": "ELECTRONICS",
        "name": {
            "en": "Tablet"
        },
        "itemTypeCodes": [
            "TABLET_DEVICE"
        ],
        "materialTypeCodes": [
            "LITHIUM_BATTERY",
            "CIRCUIT_BOARD",
            "GLASS_SCREEN",
            "PLASTIC_CASING"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "hazardFlags": [],
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record3": {
        "code": "DESKTOP_COMPUTER",
        "familyCode": "ELECTRONICS",
        "name": {
            "en": "Desktop Computer"
        },
        "itemTypeCodes": [
            "DESKTOP_TOWER"
        ],
        "materialTypeCodes": [
            "CIRCUIT_BOARD",
            "COPPER",
            "ALUMINUM",
            "PLASTIC_CASING"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "hazardFlags": [],
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record4": {
        "code": "MONITOR_DISPLAY",
        "familyCode": "ELECTRONICS",
        "name": {
            "en": "Monitor Or Display"
        },
        "itemTypeCodes": [
            "COMPUTER_MONITOR"
        ],
        "materialTypeCodes": [
            "GLASS_SCREEN",
            "CIRCUIT_BOARD",
            "PLASTIC_CASING"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "hazardFlags": [],
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record5": {
        "code": "CABLE_CHARGER",
        "familyCode": "ELECTRONICS",
        "name": {
            "en": "Cable Or Charger"
        },
        "itemTypeCodes": [
            "CHARGER",
            "CABLE",
            "EARPHONES"
        ],
        "materialTypeCodes": [
            "COPPER",
            "PLASTIC_CASING"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "hazardFlags": [],
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record6": {
        "code": "SMALL_APPLIANCE",
        "familyCode": "ELECTRONICS",
        "name": {
            "en": "Small Appliance"
        },
        "itemTypeCodes": [
            "SMALL_HOME_APPLIANCE"
        ],
        "materialTypeCodes": [
            "CIRCUIT_BOARD",
            "COPPER",
            "ALUMINUM",
            "PLASTIC_CASING"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "hazardFlags": [],
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record7": {
        "code": "LITHIUM_BATTERY",
        "familyCode": "BATTERY",
        "name": {
            "en": "Lithium Battery"
        },
        "itemTypeCodes": [
            "LOOSE_LITHIUM_BATTERY"
        ],
        "materialTypeCodes": [
            "LITHIUM_BATTERY"
        ],
        "evidencePolicyCode": "EWASTE_BATTERY_PHOTO",
        "impactProfileCode": "EWASTE_BATTERY_COUNT",
        "hazardFlags": [
            "BATTERY_HANDLING"
        ],
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record8": {
        "code": "POWER_BANK",
        "familyCode": "BATTERY",
        "name": {
            "en": "Power Bank"
        },
        "itemTypeCodes": [
            "POWER_BANK_DEVICE"
        ],
        "materialTypeCodes": [
            "LITHIUM_BATTERY",
            "CIRCUIT_BOARD",
            "PLASTIC_CASING"
        ],
        "evidencePolicyCode": "EWASTE_BATTERY_PHOTO",
        "impactProfileCode": "EWASTE_BATTERY_COUNT",
        "hazardFlags": [
            "BATTERY_HANDLING"
        ],
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    },
    "record9": {
        "code": "MIXED_ELECTRONICS",
        "familyCode": "ELECTRONICS",
        "name": {
            "en": "Mixed Electronics"
        },
        "itemTypeCodes": [
            "UNKNOWN_ELECTRONIC_ITEM"
        ],
        "materialTypeCodes": [
            "MIXED_ELECTRONIC_MATERIAL"
        ],
        "evidencePolicyCode": "EWASTE_STANDARD_PHOTO",
        "impactProfileCode": "EWASTE_ENVIRONMENTAL_ESTIMATE",
        "hazardFlags": [],
        "status": "ACTIVE",
        "revision": 1,
        "active": true
    }
};
