/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nDatabase/database/nodics
 * @description Registers the nDatabase module lifecycle hooks and module-level startup behavior.
 * @layer module
 * @owner database
 * @override Projects may override lifecycle behavior through later active modules instead of modifying this module directly.
 */
module.exports = {
    /**
     * This function is used to initiate module loading process. If there is any functionalities, required to be executed on module loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * This function is used to finalize module loading process. If there is any functionalities, required to be executed after module loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    postInit: async function () {
        this.LOG.info('Starting database configuration process');
        const tenant = CONFIG.get('defaultTenant');
        const enterprise = CONFIG.get('defaultEnterprise');
        if (typeof tenant !== 'string' || !tenant.trim() || typeof enterprise !== 'string' || !enterprise.trim()) {
            throw new Error('Database startup requires the configured default tenant and enterprise');
        }
        const connections = SERVICE.DefaultDatabaseConnectionHandlerService;
        const configuration = SERVICE.DefaultDatabaseConfigurationService;
        const loader = SERVICE.DefaultFilesLoaderService;
        await connections.createDatabaseConnection();
        configuration.setRawSchema(loader.loadSchemaFiles('/src/schemas/schemas.js', null));
        const runtimeSchemas = await connections.getRuntimeSchema();
        configuration.setRawSchema(loader.mergeRuntimeSchemaFiles(configuration.getRawSchema(), runtimeSchemas));
        await SERVICE.DefaultDatabaseSchemaHandlerService.buildDatabaseSchema(configuration.getRawSchema());
        NODICS.addActiveEnterprise(enterprise, tenant);
        NODICS.addActiveTenant(tenant);
        await SERVICE.DefaultDatabaseModelHandlerService.buildModelsForTenant(tenant);
        await SERVICE.DefaultDatabaseModelHandlerService.ensureGeneratedSchemaServices();
        await connections.isInitRequired();
        return true;
    },
};
