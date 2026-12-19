/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nCatalog/src/schemas/schemas
 * @description Defines nCatalog schema metadata, model contracts, and generated capability settings.
 * @layer schema
 * @owner catalog
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    catalog: {
        catalog: {
            dataReleaseOperations: { saveAll: { preview: 'DefaultDataReleaseService.previewKeyedSaves' } },
            super: 'base',
            model: true,
            service: {
                enabled: true
            },
            router: {
                enabled: true
            },
            // accessGroups: {
            //     userGroup: 3
            // },
            refSchema: {
                subCatalogs: {
                    enabled: true,
                    schemaName: "catalog",
                    type: 'many',
                    propertyName: 'code'
                }
            },
            definition: {
                name: {
                    type: 'string',
                    description: 'Display name of the catalog in administrative and content authoring views.'
                },
                catalogType: {
                    type: 'string',
                    required: true,
                    default: 'GENERIC',
                    enum: [
                        ENUMS.CatalogType.CONTENT.key,
                        ENUMS.CatalogType.PRODUCT.key,
                        ENUMS.CatalogType.GENERIC.key
                    ],
                    description: 'Business usage type for this catalog. Consumers use it to prevent content, product, documentation, or future catalog domains from being mixed accidentally.',
                    searchOptions: {
                        enabled: true
                    }
                },
                subCatalogs: {
                    type: 'array',
                    required: false,
                    description: 'List of sub catalogs if any'
                },
                accessGroups: {
                    default: ['contentUserGroup', 'employeeUserGroup']
                ,
                    description: 'Lists the access groups allowed to discover or administer this record.'},
            }
        }
    }
};

// Model-purpose presentation belongs to this schema owner; it grants no operations.
module.exports.catalog.catalog.backoffice = Object.assign({ description: "Catalog identities, business usage types and optional subcatalog relationships." }, module.exports.catalog.catalog.backoffice);
