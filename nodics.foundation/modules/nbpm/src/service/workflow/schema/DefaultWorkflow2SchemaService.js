/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


/**
 * @module nodics.foundation/modules/nbpm/src/service/workflow/schema/DefaultWorkflow2SchemaService
 * @description Implements nbpm default workflow2 schema service business behavior and extension logic.
 * @layer service
 * @owner bpm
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

     * Removes or clears  information.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    remove: function (request) {
        if (SERVICE.DefaultLocalResetProviderService && SERVICE.DefaultLocalResetProviderService.authorizes(request)) {
            request.moduleName = 'system';
            request.schemaModel = NODICS.getModels('system', request.tenant).Workflow2SchemaModel;
            return SERVICE.DefaultPipelineService.start('modelsRemoveInitializerPipeline', request, {});
        }
        return Promise.reject(new CLASSES.WorkflowError('ERR_WF_00002', 'Please use save operation with value active: false'));
    },
    /**
     * Removes or clears by id information.
     *
     * @param {*} ids Method input.
     * @param {*} tenant Method input.
     * @returns {*} Method result.
     */
    removeById: function (ids, tenant) {
        return Promise.reject(new CLASSES.WorkflowError('ERR_WF_00002', 'Please use save operation with value active: false'));
    },
    /**
     * Removes or clears by code information.
     *
     * @param {*} codes Method input.
     * @param {*} tenant Method input.
     * @returns {*} Method result.
     */
    removeByCode: function (codes, tenant) {
        return Promise.reject(new CLASSES.WorkflowError('ERR_WF_00002', 'Please use save operation with value active: false'));
    },

    /**

     * Executes workflow2 schema update event handler behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    workflow2SchemaUpdateEventHandler: function (request) {
        const tenant = request.tenant;
        const owner = CONFIG.get('systemModuleName');
        if (!owner || !tenant || request.event?.tenant !== tenant || request.event.sourceName !== owner ||
            request.event.target !== owner || request.event.data?.schemaName !== 'workflow2Schema' ||
            (request.moduleName !== undefined && request.moduleName !== owner) ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== tenant)) {
            return Promise.reject(new CLASSES.WorkflowError('ERR_WF_00000', 'Workflow association tenant is inconsistent'));
        }
        return this.serializeSchemaAssociations(tenant, async () => {
            const data = request.event.data;
            if (!Array.isArray(data?.models) || !data.models.length || !['code', '_id'].includes(data.propertyName)) {
                throw new CLASSES.WorkflowError('ERR_WF_00000', 'Workflow association identifiers are required');
            }
            const byId = data.propertyName === '_id';
            const model = byId ? NODICS.getModels(owner, tenant).Workflow2SchemaModel : undefined;
            if (byId && (!model || (data.modelName !== undefined && data.modelName !== model.modelName))) {
                throw new CLASSES.WorkflowError('ERR_WF_00000', 'Workflow association model is inconsistent');
            }
            const database = SERVICE.DefaultDatabaseConfigurationService;
            const keyOf = value => {
                if (typeof value === 'string' && value.length) return value;
                if (byId && database.isSafePublicScalar(model, value)) return String(value);
                throw new CLASSES.WorkflowError('ERR_WF_00000', 'Workflow association identifier is invalid');
            };
            const ids = data.models.map(value => byId ? database.toObjectId(model, keyOf(value)) : keyOf(value));
            const expected = new Set(ids.map(keyOf));
            const rows = await this.readSchemaAssociations(tenant, request.authData, { [data.propertyName]: { $in: ids } });
            for (const row of rows) {
                if (!expected.delete(keyOf(row[data.propertyName]))) {
                    throw new CLASSES.WorkflowError('ERR_WF_00000', 'Workflow association results do not match the notification');
                }
            }
            if (expected.size) throw new CLASSES.WorkflowError('ERR_WF_00000', 'Workflow associations were not returned');
            for (const binding of rows) this.applySchemaAssociation(tenant, binding);
            return 'Workflow code updated on cluster: ' + CONFIG.get('clusterId');
        });
    },

    /**
     * Orders startup and change rereads for a single tenant. Failure does not drop a later notification.
     * @param {string} tenant Original tenant.
     * @param {Function} load Tenant-specific read and apply operation.
     * @returns {Promise<*>} Original completion or error.
     */
    serializeSchemaAssociations: function (tenant, load) {
        this.associationRefreshes ??= new Map();
        const previous = this.associationRefreshes.get(tenant) || Promise.resolve();
        const refresh = previous.catch(() => {}).then(load);
        this.associationRefreshes.set(tenant, refresh);
        return refresh.finally(() => {
            if (this.associationRefreshes.get(tenant) === refresh) this.associationRefreshes.delete(tenant);
        });
    },

    /**
     * Reads every owner-sorted page before applying its rows. Generated Database reads apply a
     * default first-page limit, including on a multi-item change notification.
     * @param {string} tenant Original storage partition.
     * @param {object} [authData] Original authorized caller where supplied.
     * @param {object} [query] Exact changed identifiers, omitted during startup.
     * @returns {Promise<object[]>} Complete selected associations.
     */
    readSchemaAssociations: async function (tenant, authData, query) {
        const pageSize = CONFIG.get('defaultPageSize');
        if (!Number.isSafeInteger(pageSize) || pageSize < 1) throw new CLASSES.WorkflowError('ERR_WF_00000', 'Invalid workflow association page size');
        const rows = new Map();
        let expectedCount;
        for (let pageNumber = 1; ; pageNumber++) {
            const page = await SERVICE.DefaultWorkflow2SchemaService.get({
                tenant, authData, query, options: { recursive: false, skipItemCache: true },
                searchOptions: { pageNumber, pageSize, sort: { workflowCode: 1, _id: 1 } }
            });
            const count = page?.count;
            if (page?.code !== 'SUC_FIND_00000' || !UTILS.isAcknowledgedGeneratedFind(page) ||
                !Number.isSafeInteger(count) || count < 0 ||
                (page.total !== undefined && page.total !== count) || (page.totalCount !== undefined && page.totalCount !== count) ||
                (expectedCount !== undefined && count !== expectedCount) || !Array.isArray(page.result) ||
                page.result.length !== Math.min(pageSize, count - rows.size)) {
                throw new CLASSES.WorkflowError('ERR_WF_00000', 'Incomplete workflow association read');
            }
            expectedCount = count;
            for (const row of page.result) {
                if (!row || typeof row.workflowCode !== 'string' || !row.workflowCode ||
                    (row.tenant !== undefined && row.tenant !== tenant) || rows.has(row.workflowCode)) {
                    throw new CLASSES.WorkflowError('ERR_WF_00000', 'Workflow association owner or identity is invalid');
                }
                rows.set(row.workflowCode, row);
            }
            if (rows.size === expectedCount) return [...rows.values()];
        }
    },

    /**
     * Applies a complete persisted association to the selected tenant's loaded model. The module
     * emitter shares only the dispatcher. An inactive or removed event cannot select a handler.
     * @param {string} tenant Owner partition used for the read.
     * @param {object} binding Complete association returned by the owner.
     * @returns {void}
     */
    applySchemaAssociation: function (tenant, binding) {
        if (binding.tenant !== undefined && binding.tenant !== tenant) {
            throw new CLASSES.WorkflowError('ERR_WF_00000', 'Workflow association belongs to another tenant');
        }
        if (!NODICS.isModuleActive(binding.moduleName)) return;
        const models = this.schemaAssociationModels(binding.moduleName, tenant);
        const model = models?.[UTILS.createModelName(binding.schemaName)];
        if (!model) return;
        if (model.tenant !== undefined && model.tenant !== tenant) {
            throw new CLASSES.WorkflowError('ERR_WF_00000', 'Workflow source model belongs to another tenant');
        }
        model.workflows ??= Object.create(null);
        const previous = Object.hasOwn(model.workflows, binding.workflowCode) ? model.workflows[binding.workflowCode] : undefined;
        if (binding.active === true) Object.defineProperty(model.workflows, binding.workflowCode, {
            value: binding, writable: true, configurable: true, enumerable: true
        });
        else delete model.workflows[binding.workflowCode];
        const events = new Set([...Object.values(previous?.events || {}), ...Object.values(binding.events || {})]
            .map(definition => definition.event));
        for (const name of events) this.refreshSchemaEvent(binding.moduleName, name);
    },

    /**
     * Selects the tenant's existing models. A locally active module can have models for a different
     * tenant only; it contributes no Workflow handlers to a tenant without its own storage.
     * @param {string} moduleName Local emitting module.
     * @param {string} tenant Selected tenant.
     * @returns {object} Source models registered in this partition.
     */
    schemaAssociationModels: function (moduleName, tenant) {
        const registered = NODICS.getModule(moduleName)?.models;
        if (registered && !Object.hasOwn(registered, tenant)) return {};
        return NODICS.getModels(moduleName, tenant) || {};
    },

    /**
     * Finds the current listener methods on one tenant's models for an exact event and local node.
     * @param {string} moduleName Emitting module.
     * @param {string} tenant Exact tenant partition.
     * @param {string} eventName Original event name.
     * @returns {Set<string>} Currently selected service methods.
     */
    schemaEventHandlers: function (moduleName, tenant, eventName) {
        const handlers = new Set();
        for (const model of Object.values(this.schemaAssociationModels(moduleName, tenant))) {
            if (model.tenant !== undefined && model.tenant !== tenant) continue;
            for (const binding of Object.values(model.workflows || {})) {
                if (binding.active !== true || binding.moduleName !== moduleName ||
                    (binding.tenant !== undefined && binding.tenant !== tenant)) continue;
                for (const definition of Object.values(binding.events || {})) {
                    if (definition.event === eventName && (definition.active === undefined || definition.active === true) &&
                        (definition.nodeId === undefined || definition.nodeId === CONFIG.get('nodeId'))) handlers.add(definition.listener);
                }
            }
        }
        return handlers;
    },

    /**
     * Registers one module-level dispatcher while any active tenant selects the event. The weak
     * set identifies callbacks actually installed here, so retiring the last selection leaves
     * independently registered listeners intact.
     * @param {string} moduleName Emitting module.
     * @param {string} name Exact event name.
     * @returns {void}
     */
    refreshSchemaEvent: function (moduleName, name) {
        const module = NODICS.getModule(moduleName);
        const installed = module.eventService?.getListenerHandler(name);
        const selected = NODICS.getActiveTenants().some(tenant => this.schemaEventHandlers(moduleName, tenant, name).size > 0);
        if (selected && !module.eventService?.listenerCount(name)) {
            SERVICE.DefaultEventService.registerModuleEvents(moduleName, {
                workflow: { event: name, active: true, listener: 'DefaultWorkflow2SchemaService.handleScopedWorkflowEvent' }
            });
            const callback = module.eventService?.getListenerHandler(name);
            if (callback) {
                this.workflowCallbacks ??= new WeakSet();
                this.workflowCallbacks.add(callback);
            }
        } else if (!selected && installed && this.workflowCallbacks?.has(installed)) {
            module.eventService.disableListner(name, error => { if (error) throw error; });
        }
    },

    /**
     * Dispatches the original envelope only to its selected tenant's stored handler. Existing node
     * and no-listener controls continue to apply. The binding supplies the handler name.
     * @param {object} request Event delivery context.
     * @param {Function} callback Original event completion.
     * @returns {*} Result of the selected service or the existing no-listener response.
     */
    handleScopedWorkflowEvent: function (request, callback) {
        const event = request.event;
        const tenant = request.tenant;
        const moduleName = request.moduleName || event?.target;
        if (!tenant || !NODICS.getActiveTenants().includes(tenant) || event?.tenant !== tenant ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== tenant)) {
            return callback(new CLASSES.WorkflowError('ERR_WF_00000', 'Workflow event tenant is inconsistent'));
        }
        const methods = this.schemaEventHandlers(moduleName, tenant, event.event);
        if (!methods.size && CONFIG.get('event', tenant)?.ignoreIfNoLister === true) {
            return callback(null, { code: 'SUC_EVNT_00000', message: 'There is no Listener register for event ' + event.event + ' in module ' + event.target });
        }
        if (methods.size !== 1) return callback(new CLASSES.WorkflowError('ERR_WF_00000', 'Workflow event has no unique active tenant binding'));
        const [method] = methods;
        if (typeof method !== 'string' || method === 'DefaultWorkflow2SchemaService.handleScopedWorkflowEvent') {
            return callback(new CLASSES.WorkflowError('ERR_WF_00000', 'Workflow event handler is invalid'));
        }
        const separator = method.lastIndexOf('.');
        const service = SERVICE[method.slice(0, separator)];
        const operation = method.slice(separator + 1);
        if (separator < 1 || typeof service?.[operation] !== 'function') {
            return callback(new CLASSES.WorkflowError('ERR_WF_00000', 'Workflow event handler is unavailable'));
        }
        return service[operation](request, callback);
    },

    /**

     * Builds workflow2 schema associations data.

     *

     * @returns {*} Method result.

     */

    buildWorkflow2SchemaAssociations: async function () {
        if (typeof SERVICE.DefaultWorkflow2SchemaService.get !== 'function') {
            this.LOG.warn('Persisted workflow-schema association loading skipped; no workflow-schema model service is available');
            return true;
        }
        const results = await Promise.allSettled(NODICS.getActiveTenants().map(tenant =>
            this.serializeSchemaAssociations(tenant, async () => {
                const rows = await this.readSchemaAssociations(tenant);
                for (const row of rows) this.applySchemaAssociation(tenant, row);
            })
        ));
        const failure = results.find(result => result.status === 'rejected');
        if (failure) throw failure.reason;
        return true;
    }
};
