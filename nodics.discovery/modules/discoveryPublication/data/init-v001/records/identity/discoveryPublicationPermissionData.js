/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/**
 * @module discoveryPublication/data/init-v001/records/identity/discoveryPublicationPermissionData
 * @description Declares exact internal generation capabilities; authority remains with Profile.
 * @owner discoveryPublication
 * @layer data
 * @override Extend the Discovery Publication permission catalogue dataset through its owner’s Init release and keep its PLATFORM destination.
 */
module.exports = {
  "record0": {
    "code": "discovery.generation.read",
    "name": "discovery.generation.read",
    "active": true,
    "ownerModule": "discoveryPublication"
  },
  "record1": {
    "code": "discovery.generation.write",
    "name": "discovery.generation.write",
    "active": true,
    "ownerModule": "discoveryPublication"
  },
  "discoveryRetirementReceiptErase": {
    "code": "discovery.retirement-receipt.erase",
    "name": "discovery.retirement-receipt.erase",
    "active": true,
    "ownerModule": "discoveryPublication"
  },
  "discoveryRetirementReceiptExecute": {
    "code": "discovery.retirement-receipt.execute",
    "name": "discovery.retirement-receipt.execute",
    "active": true,
    "ownerModule": "discoveryPublication"
  },
  "discoveryRetirementReceiptRead": {
    "code": "discovery.retirement-receipt.read",
    "name": "discovery.retirement-receipt.read",
    "active": true,
    "ownerModule": "discoveryPublication"
  }
};
