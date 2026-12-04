/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module wasteReward/src/utils/statusDefinitions
 * @description Status and error definitions owned by wasteReward.
 * @layer config
 * @owner wasteReward
 * @override A later active module can add status definitions at src/utils/statusDefinitions.js. Preserve the meaning of existing status codes.
 */
module.exports = {
    "ERR_MATERIAL_VALUE_CONFIGURATION": {
        "code": "409",
        "message": "Material value configuration."
    },
    "ERR_MATERIAL_VALUE_FORBIDDEN": {
        "code": "403",
        "message": "Material value forbidden."
    },
    "ERR_MATERIAL_VALUE_EVIDENCE": {
        "code": "409",
        "message": "Material value evidence."
    },
    "ERR_MATERIAL_VALUE_AMOUNT": {
        "code": "409",
        "message": "Material value amount."
    },
    "ERR_MATERIAL_VALUE_POLICY": {
        "code": "409",
        "message": "Material value policy."
    },
    "ERR_MATERIAL_VALUE_UNAVAILABLE": {
        "code": "503",
        "message": "Material value unavailable."
    },
    "ERR_MATERIAL_VALUE_CONFLICT": {
        "code": "409",
        "message": "Material value conflict."
    },
    "ERR_MATERIAL_VALUE_NOT_FOUND": {
        "code": "404",
        "message": "Material value not_found."
    },
    "ERR_MATERIAL_VALUE_PAYMENT": {
        "code": "409",
        "message": "Material value payment."
    },
    "ERR_MATERIAL_VALUE_LOYALTY": {
        "code": "409",
        "message": "Material value loyalty."
    }
};
