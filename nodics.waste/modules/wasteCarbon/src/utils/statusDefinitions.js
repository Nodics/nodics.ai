/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module wasteCarbon/statusDefinitions
 * @description Carbon owner error vocabulary.
 * @owner wasteCarbon
 * @layer config
 * @override A later active module can add status definitions at src/utils/statusDefinitions.js. Preserve the meaning of existing status codes.
 */
module.exports = {
    "ERR_CARBON_CONFIGURATION": {
        "code": "409",
        "message": "Carbon configuration."
    },
    "ERR_CARBON_FORBIDDEN": {
        "code": "403",
        "message": "Carbon forbidden."
    },
    "ERR_CARBON_INPUT": {
        "code": "409",
        "message": "Carbon input."
    },
    "ERR_CARBON_QUANTITY": {
        "code": "409",
        "message": "Carbon quantity."
    },
    "ERR_CARBON_UNAVAILABLE": {
        "code": "503",
        "message": "Carbon unavailable."
    },
    "ERR_CARBON_EVIDENCE": {
        "code": "409",
        "message": "Carbon evidence."
    },
    "ERR_CARBON_CONFLICT": {
        "code": "409",
        "message": "Carbon conflict."
    },
    "ERR_CARBON_INELIGIBLE": {
        "code": "409",
        "message": "Carbon ineligible."
    },
    "ERR_CARBON_NOT_FOUND": {
        "code": "404",
        "message": "Carbon not_found."
    },
    "ERR_CARBON_FINAL": {
        "code": "409",
        "message": "Carbon final."
    },
    "ERR_CARBON_CAPACITY": {
        "code": "409",
        "message": "Carbon capacity."
    },
    "ERR_CARBON_INSUFFICIENT": {
        "code": "409",
        "message": "Carbon insufficient."
    }
};
