/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

const { isCompleteGeneratedFind } = require('../../../../nDatabase/database/src/utils/utils');

/**
 * @module nodics.foundation/modules/nDynamo/src/service/schema/defaultSchemaConfigurationService
 * @description Implements nDynamo default schema configuration service business behavior and extension logic.
 * @layer service
 * @owner dynamo
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {

    /**
     * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * This function is used to finalize entity loader process. If there is any functionalities, required to be executed after entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**

     * Executes schema update event handler behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    schemaUpdateEventHandler: function (request) {
        return new Promise((resolve, reject) => {
            try {
                this.handleSchemaUpdate(request, request.event.data.models).then(success => {
                    resolve(success);
                }).catch(error => {
                    reject(error);
                });
            } catch (error) {
                reject(error);
            }
        });
    },

    /**

     * Processes schema update behavior.

     *

     * @param {*} request Method input.

     * @param {string[]} schemaList Ordered schema codes supplied by the event. Each listener retains the original list.

     * @returns {*} Method result.

     */

    handleSchemaUpdate: async function (request, schemaList) {
        if (schemaList && !Array.isArray(schemaList)) {
            throw new CLASSES.NodicsError('ERR_SYS_00001', 'Schema update models must be a list');
        }
        for (const schemaCode of (schemaList || [])) {
            let definition, previousSnapshot, decision;
            try {
                definition = await this.readActivationSource(request, schemaCode);
                previousSnapshot = this.getRawSchemaSnapshot(definition.moduleName, schemaCode);
                decision = await this.evaluateSchemaActivationPolicy(request, schemaCode, definition);
                request.runtimeActivationPolicyDecisions = request.runtimeActivationPolicyDecisions || {};
                request.runtimeActivationPolicyDecisions[schemaCode] = decision;
                await SERVICE.DefaultPipelineService.start('schemaUpdatedPipeline', {
                    tenant: request.tenant, authData: request.authData, autData: request.autData,
                    correlationId: request.correlationId, event: request.event, schemaCode, expectedRuntimeSchema: definition, expectedSchemaPreview: decision?.preview
                }, {});
            } catch (error) {
                await this.auditSchemaActivation({ request, schemaCode, definition, decision, previousSnapshot, status: 'FAILED', error });
                throw error;
            }
            await this.auditSchemaActivation({ request, schemaCode, definition, decision, previousSnapshot, status: 'SUCCESS' });
        }
        return 'Updated all schemas';
    },

    /**
     * Evaluates activation policy before a runtime schema update.
     *
     * @param {Object} request Runtime activation request.
     * @param {string} schemaCode Runtime schema code.
     * @returns {Promise<Object>} Policy decision.
     */
    evaluateSchemaActivationPolicy: function (request, schemaCode, configuration) {
        if (!SERVICE.DefaultRuntimeConfigurationActivationPolicyService) {
            return Promise.resolve({});
        }
        return SERVICE.DefaultRuntimeConfigurationActivationPolicyService.evaluateActivation(request, {
            configurationType: 'schemaConfiguration',
            configurationCode: schemaCode, configuration
        });
    },

    /**
     * Read exactly one selected source through generated access under the original request.
     * A separately admitted tenant must identify the very same shared control-plane record.
     */
    readActivationSource: async function (request, schemaCode) {
        const authority = CONFIG.get('defaultTenant') || 'default';
        const tenant = request.tenant || authority;
        const read = async selected => {
            const response = await this.get({ tenant: selected, authData: request.authData, autData: request.autData,
                query: { code: schemaCode }, options: { skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: 2 } });
            const row = response?.result?.[0];
            if (!isCompleteGeneratedFind(response, 1) || response.count !== 1 || row.code !== schemaCode ||
                !row.moduleName || (row.tenant !== undefined && row.tenant !== selected)) {
                throw new CLASSES.NodicsError('ERR_SYS_00000', 'Schema configuration was not found or is ambiguous: ' + schemaCode);
            }
            return _.cloneDeep(response.result[0]);
        };
        if (tenant !== authority) {
            const model = NODICS.getModule('dynamo')?.rawSchema?.schemaConfiguration;
            if (!model || (model.tenants != null && (!Array.isArray(model.tenants) || !model.tenants.includes(tenant)))) {
                throw new CLASSES.NodicsError('ERR_SYS_00002', 'Request tenant does not own the governed schema authority');
            }
            const databases = SERVICE.DefaultDatabaseConfigurationService;
            const shared = databases?.getTenantDatabase('default', authority)?.master;
            if (!shared || databases.getTenantDatabase('dynamo', tenant)?.master !== shared) {
                throw new CLASSES.NodicsError('ERR_SYS_00002', 'Request tenant does not own the governed schema authority');
            }
        }
        return read(tenant);
    },

    /** Record the captured pre-image and actual resulting state without a second mutable definition lookup. */
    auditSchemaActivation: async function ({ request, schemaCode, definition, decision, previousSnapshot, status, error }) {
        const audit = SERVICE.DefaultRuntimeConfigurationAuditService;
        if (!audit) return true;
        await audit.recordActivation({
            configurationType: 'schemaConfiguration', configurationCode: schemaCode, moduleName: definition?.moduleName,
            action: definition?.active === false ? 'deactivate' : 'activate', status,
            tenant: request.tenant || CONFIG.get('defaultTenant') || 'default',
            requestedBy: audit.resolveRequestedBy(request), correlationId: audit.resolveCorrelationId(request),
            approvalStatus: decision?.approvalStatus || error?.approvalStatus, approvedBy: decision?.approvedBy,
            approvalReason: decision?.approvalReason, riskLevel: decision?.riskLevel || error?.riskLevel,
            activationRequestCode: decision?.activationRequestCode || request.activationRequestCode,
            warnings: decision?.preview?.warnings || error?.warnings,
            previousSnapshot, nextSnapshot: definition && this.getRawSchemaSnapshot(definition.moduleName, schemaCode), error
        });
        return true;
    },

    /**
     * Safely resolves current effective schema snapshot.
     *
     * @param {string} moduleName Owning module.
     * @param {string} schemaCode Schema code.
     * @returns {Object|undefined} Current schema snapshot.
     */
    getRawSchemaSnapshot: function (moduleName, schemaCode) {
        const registry = moduleName === 'default' ? SERVICE.DefaultDatabaseConfigurationService.getRawSchema().default
            : NODICS.getModule(moduleName)?.rawSchema;
        return registry?.[schemaCode] && _.cloneDeep(_.omit(registry[schemaCode], 'schemaOptions'));
    },

    /**

     * Removes or clears  information.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    remove: function (request) {
        return new Promise((resolve, reject) => {
            reject(new CLASSES.NodicsError('ERR_SYS_00002', 'This operation is not supported currently'));
        });
    },
    /**
     * Removes or clears by id information.
     *
     * @param {*} ids Method input.
     * @param {*} tenant Method input.
     * @returns {*} Method result.
     */
    removeById: function (ids, tenant) {
        return new Promise((resolve, reject) => {
            reject(new CLASSES.NodicsError('ERR_SYS_00002', 'This operation is not supported currently'));
        });
    },
    /**
     * Removes or clears by code information.
     *
     * @param {*} codes Method input.
     * @param {*} tenant Method input.
     * @returns {*} Method result.
     */
    removeByCode: function (codes, tenant) {
        return new Promise((resolve, reject) => {
            reject(new CLASSES.NodicsError('ERR_SYS_00002', 'This operation is not supported currently'));
        });
    },
    /**
     * Updates  information.
     *
     * @param {*} request Method input.
     * @returns {*} Method result.
     */
    update: function (request) {
        return new Promise((resolve, reject) => {
            reject(new CLASSES.NodicsError('ERR_SYS_00002', 'This operation is not supported currently'));
        });
    },
};
