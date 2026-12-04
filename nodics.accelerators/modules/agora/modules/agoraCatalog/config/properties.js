/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module agoraCatalog/config/properties
 * @description Defines generated configurable defaults for agoraCatalog.
 * @layer config
 * @owner agoraCatalog
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 */
module.exports = {
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      agoraCatalog: {
        serviceNames: {
          DefaultApparelFitProfileService: true,
          DefaultApparelSizeSystemService: true,
          DefaultApparelStyleService: true,
          DefaultApparelVariantProfileService: true,
        },
      },
    },
  },
  agoraCatalog: {
    compositionTotal: 100,
  },
  schemaPolicies: {
    agoraCatalog: {
      tenantOwned: {
        accessGroups: {
          adminGroup: 10,
          commerceOperatorUserGroup: 10,
          serviceAccountUserGroup: 10,
        },
      },
    },
  },
  product: {
    publication: {
      searchEnrichment: {
        domains: {
          contributors: {
            apparel: {
              serviceName: "DefaultApparelProductSearchEnrichmentService",
              required: true,
            },
          },
        },
      },
    },
    discovery: {
      catalogue: {
        dimensions: {
          colors: {
            paths: {
              $config: "replace",
              value: [
                "apparel.options.colourCode",
                "apparel.options.colorCode",
              ],
            },
          },
          sizes: {
            paths: {
              $config: "replace",
              value: ["apparel.options.sizeCode"],
            },
          },
        },
      },
    },
  },
};
