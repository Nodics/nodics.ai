/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nexus/config/properties @description Owns reusable Nexus configuration. @layer config @owner nexus @override Later project and deployment layers may override intentional differences.
 * @property {Object} httpHardening Supplies the Nexus origin to eligible public site receivers.
 */
module.exports = {
  httpHardening: {
    cors: {
      originEndpointDefaults: {
        nexus: { port: 3200 },
      },
    },
  },
};
