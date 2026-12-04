/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module commsSchema/pipelines/pipelines
 * @description Selects authored template tenants after nImport validates each finalized file.
 * @layer pipeline
 * @owner commsSchema
 * @override Preserve the normal file handler for every other model and delegate eligible records to nImport.
 */
module.exports = {
    processFileDataImportPipeline: {
        nodes: {
            processModels: { handler: 'DefaultCommunicationTemplateImportScopeService.selectFinalized' },
        },
    },
};
