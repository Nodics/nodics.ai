/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

const { eventPublicationReceipt } = require('../../utils/utils');
const { isAcknowledgedGeneratedFind } = require('../../../../nDatabase/database/src/utils/utils');

/**
 * @module nodics.foundation/modules/nEvent/src/service/event/defaultEventService
 * @description Implements nEvent default event service business behavior and extension logic.
 * @layer service
 * @owner event
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    listeners: {},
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
            this.sourceListeners = SERVICE.DefaultFilesLoaderService.loadFiles('/src/event/listeners.js');
            this.listeners = _.cloneDeep(this.sourceListeners || {});
            resolve(true);
        });
    },

    /**

     * Retrieves listeners information.

     *

     * @returns {*} Method result.

     */

    getListeners: function () {
        return this.listeners;
    },

    /**

     * Retrieves persisted listeners information.

     *

     * @returns {*} Method result.

     */

    loadPersistedListeners: async function () {
        this.listeners = await this.readListenerRegistry(false);
        return true;
    },

    /** Reads a complete source and governed snapshot before altering the active registry. */
    readListenerRegistry: async function (required, authData) {
        const source = this.sourceListeners || SERVICE.DefaultFilesLoaderService.loadFiles('/src/event/listeners.js');
        if (!this.isPersistedListenerModelAvailable()) {
            if (required) throw new CLASSES.NodicsError('ERR_EVNT_00003', 'Event listener registry is unavailable');
            this.LOG.warn('Persisted event listener loading skipped; no event listener model service is available');
            return _.cloneDeep(source || {});
        }
        const tenant = CONFIG.get('defaultTenant');
        const pageSize = CONFIG.get('defaultPageSize');
        if (!tenant || !Number.isSafeInteger(pageSize) || pageSize <= 0) {
            throw new CLASSES.NodicsError('ERR_EVNT_00003', 'Event listener registry cannot be read');
        }
        const selected = _.cloneDeep(source || {});
        const seen = new Set();
        let total;
        for (let pageNumber = 1; ; pageNumber++) {
            const page = await SERVICE.DefaultEventListenerService.get({
                tenant, authData, options: { recursive: false, skipItemCache: true },
                searchOptions: { pageNumber, pageSize, sort: { moduleName: 1, code: 1, _id: 1 } }
            });
            const count = page?.count ?? page?.total ?? page?.totalCount;
            if (page?.code !== 'SUC_FIND_00000' || !isAcknowledgedGeneratedFind(page) ||
                !Array.isArray(page.result) || page.result.length > pageSize ||
                [page.count, page.total, page.totalCount].some(value => value !== undefined && value !== count) ||
                (pageNumber > 1 && count !== total) ||
                (count !== undefined && (!Number.isSafeInteger(count) || count < seen.size + page.result.length ||
                    (page.result.length < pageSize && count !== seen.size + page.result.length)))) {
                throw new CLASSES.NodicsError('ERR_EVNT_00003', 'Event listener registry read was incomplete');
            }
            total = count;
            for (const row of page.result) {
                if (!row || typeof row !== 'object') throw new CLASSES.NodicsError('ERR_EVNT_00003', 'Invalid event listener record');
                const key = JSON.stringify([row.moduleName, row.code]);
                if (typeof row.code !== 'string' || !row.code || typeof row.moduleName !== 'string' ||
                    !row.moduleName || (row.tenant !== undefined && row.tenant !== tenant) || seen.has(key)) {
                    throw new CLASSES.NodicsError('ERR_EVNT_00003', 'Event listener registry contains an ambiguous record');
                }
                seen.add(key);
                if ([row.moduleName, row.code].some(name => ['__proto__', 'prototype', 'constructor'].includes(name))) {
                    throw new CLASSES.NodicsError('ERR_EVNT_00003', 'Invalid listener identity');
                }
                const definition = { ...selected[row.moduleName]?.[row.code], ...row };
                if (typeof definition.event !== 'string' || !definition.event ||
                    (definition.active !== false && (typeof definition.listener !== 'string' || !/^.+[.][^.,\s]+$/.test(definition.listener)))) {
                    throw new CLASSES.NodicsError('ERR_EVNT_00003', 'Invalid event listener definition');
                }
                if (!Object.hasOwn(selected, row.moduleName)) selected[row.moduleName] = {};
                selected[row.moduleName][row.code] = definition;
            }
            if (page.result.length < pageSize) break;
        }
        return selected;
    },

    /**

     * Validates persisted listener model available rules.

     *

     * @returns {*} Method result.

     */

    isPersistedListenerModelAvailable: function () {
        if (!SERVICE.DefaultEventListenerService || typeof SERVICE.DefaultEventListenerService.get !== 'function') {
            return false;
        }
        try {
            const owner = CONFIG.get('systemModuleName');
            const tenant = CONFIG.get('defaultTenant');
            if (!owner || !tenant) return false;
            const models = NODICS.getModels(owner, tenant);
            return !!(models && models.EventListenerModel);
        } catch (error) {
            return false;
        }
    },

    /**

     * Processes listener update event behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    handleListenerUpdateEvent: function (request) {
        return this.refreshGovernedListeners(request);
    },

    /**

     * Processes listener removed event behavior.

     *

     * @param {*} listener Method input.

     * @returns {*} Method result.

     */

    handleListenerRemovedEvent: function (request) {
        return this.refreshGovernedListeners(request);
    },

    /** A notification schedules a reread of owner records. Never install or remove its supplied definitions. */
    refreshGovernedListeners: async function (request) {
        const event = request?.event;
        const tenant = CONFIG.get('defaultTenant');
        const owner = CONFIG.get('systemModuleName');
        if (!tenant || !owner || event?.tenant !== tenant || event.sourceName !== owner || event.target !== owner ||
            (request.tenant !== undefined && request.tenant !== tenant) ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== tenant) ||
            (request.moduleName !== undefined && request.moduleName !== owner) ||
            (event.moduleName !== undefined && event.moduleName !== owner) || event.data?.schemaName !== 'eventListener' ||
            !this.isPersistedListenerModelAvailable()) {
            throw new CLASSES.NodicsError('ERR_EVNT_00003', 'Event listener owner is unavailable for this notification');
        }
        const refresh = (this.listenerRefresh || Promise.resolve()).catch(() => {}).then(async () => {
            const previous = this.listeners;
            const current = await this.readListenerRegistry(true, request.authData);
            try {
                await this.applyListenerChanges(previous, current);
            } catch (error) {
                try { await this.applyListenerChanges(current, previous); }
                catch (cleanupError) { this.LOG.error('Failed restoring the previous listener registration', cleanupError); }
                throw error;
            }
            this.listeners = current;
            return true;
        });
        this.listenerRefresh = refresh;
        try { return await refresh; }
        finally { if (this.listenerRefresh === refresh) this.listenerRefresh = undefined; }
    },

    /** Removes only callbacks installed by this owner, then applies the admitted receiver definitions. */
    applyListenerChanges: async function (previous, current) {
        for (const [moduleName, module] of Object.entries(NODICS.getModules())) {
            const emitter = module.eventService;
            if (!emitter) continue;
            const earlier = this.effectiveListenerHandlers(previous, moduleName);
            const selected = this.effectiveListenerHandlers(current, moduleName);
            for (const [name, handler] of earlier) {
                if (selected.get(name) === handler || !emitter.getListenerHandler(name)) continue;
                await new Promise((resolve, reject) => emitter.disableListner(name, error => error ? reject(error) : resolve()));
            }
        }
        return this.registerEventListeners(current);
    },

    /** Applies the existing common and module order and receiver-node admission. */
    effectiveListenerHandlers: function (listeners, moduleName) {
        const handlers = new Map();
        for (const group of [listeners?.common, listeners?.[moduleName]]) {
            for (const definition of Object.values(group || {})) {
                if (definition.nodeId !== undefined && definition.nodeId !== CONFIG.get('nodeId')) continue;
                if (definition.active !== undefined && !definition.active) handlers.delete(definition.event);
                else if (!handlers.has(definition.event)) handlers.set(definition.event, definition.listener);
            }
        }
        return handlers;
    },

    /**

     * Updates event listeners information.

     *

     * @param {*} listeners Method input.

     * @returns {*} Method result.

     */

    registerEventListeners: function (listeners = this.getListeners()) {
        this.LOG.debug('Registering events');
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                _.each(NODICS.getModules(), (value, moduleName) => {
                    _self.registerCommonEvents(moduleName, listeners.common);
                    _self.registerModuleEvents(moduleName, listeners[moduleName]);
                });
                resolve(true);
            } catch (error) {
                reject(new CLASSES.NodicsError(error, null, 'ERR_EVNT_00000'));
            }
        });
    },

    /**

     * Updates common events information.

     *

     * @param {*} moduleName Method input.

     * @param {*} commonListeners Method input.

     * @returns {*} Method result.

     */

    registerCommonEvents: function (moduleName, commonListeners) {
        let _self = this;
        let moduleObject = NODICS.getModule(moduleName);
        if (!moduleObject.eventService) moduleObject.eventService = new CLASSES.EventService();
        if (commonListeners) {
            _.each(commonListeners, (listenerDefinition, listenerName) => {
                if (listenerDefinition.nodeId === undefined || listenerDefinition.nodeId === CONFIG.get('nodeId')) {
                    const effective = { ...listenerDefinition, active: listenerDefinition.active === undefined || listenerDefinition.active, moduleName };
                    if (effective.active && !moduleObject.eventService.listenerCount(listenerDefinition.event)) {
                        moduleObject.eventService.registerListener(effective);
                    } else if (!effective.active && moduleObject.eventService.getListenerHandler(listenerDefinition.event)) {
                        moduleObject.eventService.disableListner(listenerDefinition.event, (error, success) => {
                            if (error) {
                                _self.LOG.error('Failed removing listener : ' + listenerDefinition.event);
                                _self.LOG.error(error);
                            } else {
                                _self.LOG.debug('Listener has been removed : ' + listenerDefinition.event);
                            }
                        });
                    }
                }
            });
        }
    },

    /**

     * Updates module events information.

     *

     * @param {*} moduleName Method input.

     * @param {*} moduleListeners Method input.

     * @returns {*} Method result.

     */

    registerModuleEvents: function (moduleName, moduleListeners) {
        return this.registerCommonEvents(moduleName, moduleListeners);
    },

    /**

     * Executes enrich event error behavior.

     *

     * @param {*} error Method input.

     * @param {*} event Method input.

     * @param {*} phase Method input.

     * @returns {*} Method result.

     */

    enrichEventError: function (error, event, phase) {
        return CLASSES.NodicsError.enrich(error, {
            layer: 'event',
            phase: phase,
            eventName: event && event.event,
            tenant: event && event.tenant,
            sourceName: event && event.sourceName,
            sourceId: event && event.sourceId,
            target: event && event.target,
            targetType: event && event.targetType,
            moduleName: event && event.moduleName,
            state: event && event.state,
            type: event && event.type
        }, 'ERR_EVNT_00000');
    },

    /**

     * Processes event behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    handleEvent: function (request) {
        let _self = this;
        let event = request.event;
        const tenant = request.tenant ?? request.authData?.tenant;
        if ((request.authData?.tenant !== undefined && request.authData.tenant !== tenant) ||
            (event.tenant !== undefined && event.tenant !== tenant)) {
            return Promise.reject(this.enrichEventError(new CLASSES.NodicsError('ERR_EVNT_00003', 'Event tenant is inconsistent'), event, 'handle'));
        }
        const policy = CONFIG.get('event', tenant) || {};
        event.moduleName = request.moduleName || event.target;
        return new Promise((resolve, reject) => {
            if (!NODICS.getModule(event.moduleName)) {
                reject(_self.enrichEventError(new CLASSES.NodicsError('ERR_EVNT_00003', 'Could not find moduleName, whithin system: ' + event.moduleName), event, 'handle'));
            } else if (!NODICS.getModule(event.moduleName).eventService) {
                reject(_self.enrichEventError(new CLASSES.NodicsError('ERR_EVNT_00003', 'Event service has not been initialized for module: ' + event.moduleName), event, 'handle'));
            } else {
                let eventService = NODICS.getModule(event.moduleName).eventService;
                if (eventService && eventService.eventNames() &&
                    eventService.eventNames().length > 0 &&
                    eventService.eventNames().includes(event.event)) {
                    if (policy.processAsSyncHandler === true || event.processSync === true) {
                        try {
                            eventService.emit(event.event, request, (error, success) => {
                                if (error) {
                                    _self.LOG.error('Facing issue while handling event');
                                    _self.LOG.error(error);
                                    reject(_self.enrichEventError(error, event, 'handle'));
                                } else {
                                    _self.LOG.debug('Event has been processed successfully');
                                    resolve(success);
                                }
                            });
                        } catch (error) {
                            _self.LOG.error('Facing issue while handling event');
                            _self.LOG.error(error);
                            reject(_self.enrichEventError(error, event, 'handle'));
                        }
                    } else {
                        try {
                            eventService.emit(event.event, request, (error, success) => {
                                if (error) {
                                    _self.LOG.error('Facing issue while handling event');
                                    _self.LOG.error(error);
                                } else {
                                    _self.LOG.debug('Event has been processed successfully');
                                }
                            });
                            resolve({
                                code: 'SUC_EVNT_00000'
                            });
                        } catch (error) {
                            _self.LOG.error('Facing issue while handling event');
                            _self.LOG.error(error);
                            reject(_self.enrichEventError(error, event, 'handle'));
                        }
                    }

                } else {
                    if (policy.ignoreIfNoLister === true) {
                        resolve({
                            code: 'SUC_EVNT_00000',
                            message: 'There is no Listener register for event ' + event.event + ' in module ' + event.target
                        });
                    } else {
                        reject(_self.enrichEventError(new CLASSES.NodicsError('ERR_EVNT_00000', 'There is no Listener register for event ' + event.event + ' in module ' + event.target), event, 'handle'));
                    }
                }
            }
        });
    },
    /**
     * Runs pre-processing logic for pare url.
     *
     * @param {*} eventDef Method input.
     * @returns {*} Method result.
     */
    prepareURL: function (eventDef) {
        const moduleName = CONFIG.get('nemsModuleName');
        if (!moduleName || !SERVICE.DefaultModuleService.isModuleEndpointAvailable({ moduleName })) {
            throw new CLASSES.NodicsError('ERR_TNT_00002', 'Selected event receiver endpoint is unavailable');
        }
        return SERVICE.DefaultModuleService.buildRequest({
            secureTransport: { required: true },
            followRedirects: false,
            moduleName,
            methodName: 'put',
            apiName: '/event',
            requestBody: eventDef,
            responseType: true,
            header: SERVICE.DefaultModuleService.buildInternalAuthorizationHeader({ requireInternalAuth: true, tenant: eventDef.tenant })
        });
    },

    /** Projects the receiver's delivery outcome through the same contract as local publication observers. */
    remotePublicationReceipt: function (response) {
        return eventPublicationReceipt(response);
    },
    /**

     * Processes  behavior.

     *

     * @param {*} event Method input.

     * @returns {*} Method result.

     */

    publish: function (event) {
        return new Promise((resolve, reject) => {
            if (NODICS.getServerState() === 'started') {
                if (NODICS.getActiveChannel() !== 'test' && !NODICS.isNTestRunning()) {
                    const eventConfig = CONFIG.get('event') || {};
                    if (eventConfig.remotePublishEnabled !== true) {
                        resolve({
                            code: 'SUC_EVNT_00002',
                            result: {
                                skipped: true,
                                reason: 'remote_event_publish_disabled'
                            }
                        });
                    } else if (eventConfig.publishAllActive === true) {
                        this.LOG.debug('Publishing event to event server');
                        SERVICE.DefaultModuleService.fetch(this.prepareURL(event)).then(response => {
                            resolve(this.remotePublicationReceipt(response));
                        }).catch(error => {
                            reject(this.enrichEventError(error, event, 'publish'));
                        });
                    } else {
                        reject(this.enrichEventError(new CLASSES.NodicsError('ERR_EVNT_00002', 'Currently publishing event is not allowed, please check property [event.publishAllActive]'), event, 'publish'));
                    }
                } else {
                    reject(this.enrichEventError(new CLASSES.NodicsError('ERR_EVNT_00002', 'Currently test channel is running...'), event, 'publish'));
                }
            } else {
                reject(this.enrichEventError(new CLASSES.NodicsError('ERR_EVNT_00002', 'Nodics server has not been started yet, please wait..'), event, 'publish'));
            }
        });
    }
};
