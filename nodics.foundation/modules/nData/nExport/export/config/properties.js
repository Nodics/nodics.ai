/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nData/nExport/export/config/properties
 * @description Defines default nExport configuration used during module startup and layering.
 * @layer config
 * @owner export
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} dataExport Defines supported export formats and the storage and execution limits for generated output.
 * @property {Object} apiExposure Defines route categories for export. The router checks exposure separately from caller permissions.
 */
module.exports = {
  dataExport: {
    enabled: true,
    allowedFormats: ["csv", "json"],
    defaultFormat: "csv",
    maximumRecords: 1000,
    pageSize: 50,
    media: {
      folderCode: "exportFiles",
      formatCode: "exportFile",
    },
  },
  apiExposure: {
    categories: {
      dataExport: {
        receiverSelectable: true,
      },
      dataExportStatus: {
        enabled: true,
      },
    },
  },
};
