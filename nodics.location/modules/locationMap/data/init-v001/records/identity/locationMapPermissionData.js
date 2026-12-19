/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module locationMap/data/permissionCatalogue @description Owns permission seed records administered through Profile and Axis. @layer data @owner locationMap @override Import explicitly; preserve existing governed records on replay. */
module.exports = {
  "record0": {
    "code": "location.map.effective.read",
    "name": "location.map.effective.read",
    "active": true,
    "ownerModule": "locationMap"
  },
  "record1": {
    "code": "location.map.configuration.read",
    "name": "location.map.configuration.read",
    "active": true,
    "ownerModule": "locationMap"
  },
  "record2": {
    "code": "location.map.configuration.update",
    "name": "location.map.configuration.update",
    "active": true,
    "ownerModule": "locationMap"
  },
  "record3": {
    "code": "location.map.reverseGeocode",
    "name": "location.map.reverseGeocode",
    "active": true,
    "ownerModule": "locationMap"
  },
  "record4": {
    "code": "location.map.surface.review",
    "name": "location.map.surface.review",
    "active": true,
    "ownerModule": "locationMap"
  }
};
