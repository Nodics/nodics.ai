/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/**
 * @module discoveryProjection/data/init-v001/records/identity/discoveryProjectionPermissionData
 * @description Explicit permission vocabulary for existing internal operations; grants remain Profile-owned.
 * @owner discoveryProjection
 * @layer data
 * @override Extend the Discovery Projection permission catalogue dataset through its owner’s Init release and keep its PLATFORM destination.
 */
module.exports = {
  "record0": {
    "code": "discovery.projection.read",
    "name": "discovery.projection.read",
    "active": true,
    "ownerModule": "discoveryProjection"
  },
  "record1": {
    "code": "discovery.projection.write",
    "name": "discovery.projection.write",
    "active": true,
    "ownerModule": "discoveryProjection"
  },
  "record2": {
    "code": "discovery.projection.cleanup",
    "name": "discovery.projection.cleanup",
    "active": true,
    "ownerModule": "discoveryProjection"
  },
  "record3": {
    "code": "discovery.retirement.execute",
    "name": "discovery.retirement.execute",
    "active": true,
    "ownerModule": "discoveryProjection"
  },
  "record4": {
    "code": "discovery.retirement.read",
    "name": "discovery.retirement.read",
    "active": true,
    "ownerModule": "discoveryProjection"
  },
  "record5": {
    "code": "discovery.retirement.erase",
    "name": "discovery.retirement.erase",
    "active": true,
    "ownerModule": "discoveryProjection"
  }
};
