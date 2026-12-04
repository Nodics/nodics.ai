/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nCache/cache/service/event/DefaultCacheChangeListenerService
 * @description Adapts distributed cache configuration events into tenant-aware local service updates.
 * @layer service
 * @owner cache
 * @override Project modules may extend event handling while preserving target-module, tenant, and callback semantics.
 */
const cacheDefaults = require('../../../config/properties').cache;

module.exports = {

    /** Reuse the addressed receiver's current Cache route, original actor, exposure and action admission. */
    admitChange: async function (request, name, group, action, operation) {
        const { event, tenant, moduleName, authData } = request || {};
        // The event transport uses its own runtime bearer. It does not carry the initiating operator's grant.
        if (!authData?.entCode || authData.isSystem || authData.runtimeScope || !tenant || authData.tenant !== tenant ||
            !moduleName || event?.target !== moduleName || event.sourceName !== moduleName ||
            event.tenant !== tenant || event.event !== name) {
            throw new CLASSES.CacheError('ERR_CACHE_00010', 'Cache event authority is unavailable');
        }
        const routerName = [moduleName, group, action].join('_').toLowerCase();
        const router = NODICS.getRouter(routerName, moduleName);
        const admission = SERVICE.DefaultRequestHandlerPipelineService;
        if (router?.active !== true || router.moduleName !== moduleName || router.routerName !== routerName ||
            router.secured !== true || !router.accessGroups?.length ||
            !(router.permission || router.permissions?.length || router.permissionConfig) ||
            router.controller !== 'DefaultCacheController' || router.operation !== operation || router.handler ||
            router.method !== (operation === 'flushCache' ? 'delete' : 'post') || admission.isPublicRequest(router) ||
            (SERVICE.DefaultRouterOperationService.isPrivateRoute(router) &&
                !SERVICE.DefaultLoggerService.hasPrivateCaptureProtection(request.httpRequest))) {
            throw new CLASSES.CacheError('ERR_CACHE_00010', 'Cache operation is unavailable on this receiver');
        }
        const scoped = { tenant, moduleName, authData, router };
        await new Promise((resolve, reject) => {
            const denied = (_req, _res, error) => reject(error);
            admission.validateApiExposure(scoped, {}, { error: denied, nextSuccess: () =>
                SERVICE.DefaultSecuredRequestPipelineService.checkAccess(scoped, {}, { error: denied, nextSuccess: resolve }) });
        });
        return { tenant, moduleName, authData };
    },

    /** Complete the registered event once, retaining the original refusal. */
    finishChange: function (result, callback) {
        return result.then(message => callback(null, { success: true, code: 'SUC_EVNT_00000', message }),
            message => callback({ success: false, code: 'ERR_EVNT_00000', message }));
    },

    /** Apply API-cache policy within the same tenant as the admitted route. */
    handleRouterCacheChangeEvent: function (request, callback) {
        return this.finishChange(this.admitChange(request, 'apiCacheChange', 'updateRouterCacheConfig', 'apiConfig',
            'updateRouterCacheConfiguration').then(scope =>
                SERVICE.DefaultCacheService.handleRouterCacheChangeEvent({ ...scope, config: request.event.data })), callback);
    },

    /** Apply model-cache policy within the same tenant as the admitted route. */
    handleItemCacheChangeEvent: function (request, callback) {
        return this.finishChange(this.admitChange(request, 'itemCacheChange', 'updateSchemaCacheConfig', 'itemConfig',
            'updateSchemaCacheConfiguration').then(scope =>
                SERVICE.DefaultCacheService.handleItemCacheChangeEvent({ ...scope, config: request.event.data })), callback);
    },

    /** Reject an invalid selector before it can become a broader prefix or whole-channel flush. */
    applyInvalidation: async function (request) {
        const data = request?.event?.data;
        if (!data || typeof data.channelName !== 'string' || !data.channelName.trim() ||
            (data.keys !== undefined && (!Array.isArray(data.keys) || !data.keys.length ||
                data.keys.some(key => typeof key !== 'string' || !key.length))) ||
            (data.prefix !== undefined && (typeof data.prefix !== 'string' || !data.prefix.length || data.keys !== undefined))) {
            throw new CLASSES.CacheError('ERR_CACHE_00010', 'Invalid cache invalidation scope');
        }
        const action = data.keys ? 'flushKey' : data.prefix ? 'flushPrefix' : 'flushAPIAll';
        const eventName = CONFIG.get('cache')?.invalidation?.eventName ?? cacheDefaults.invalidation.eventName;
        const scope = await this.admitChange(request, eventName, 'flushCache', action, 'flushCache');
        return SERVICE.DefaultCacheService.flushCache({ ...scope, channelName: data.channelName,
            prefix: data.prefix, keys: data.keys, suppressPropagation: true });
    },

    /** The receiving node flushes once and retains the verified actor on the owner request. */
    handleCacheInvalidationEvent: function (request, callback) {
        return this.finishChange(this.applyInvalidation(request), callback);
    }
};
