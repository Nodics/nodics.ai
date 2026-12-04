/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/service/DefaultEditorialPublicationModuleTransportService
 * @description Sends Editorial publication operations from Staged authoring to a distinct Online Editorial runtime.
 * @layer service
 * @owner editorial
 * @override A later active module can extend DefaultEditorialPublicationModuleTransportService through the service loader using the same artifact name.
 */
const { confirmedModuleResult } = require('../../../../../nodics.foundation/modules/nService/src/utils/utils');

module.exports = {
    /** Initializes Editorial target transport. */
    init: function () { return Promise.resolve(true); },
    /** Completes Editorial target transport initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Returns true only for stale internal-auth failures that can be safely retried with a freshly issued runtime token. */
    isStaleInternalAuth: function (error) {
        let message = String(error && (error.message || error.code) || '');
        return String(error && error.code || '') === 'ERR_AUTH_00001' ||
            /token security stamp is stale|authentication token .*stale/i.test(message);
    },
    /** Refreshes runtime-owned internal tokens without accepting caller credentials as publication authority. */
    refreshInternalAuth: function (tenant) {
        let provider = SERVICE.DefaultInternalAuthenticationProviderService;
        if (!provider || typeof provider.refreshInternalAuthTokens !== 'function') {
            throw new CLASSES.NodicsError('ERR_EDT_00001', 'Editorial publication internal authentication refresh is unavailable');
        }
        return provider.refreshInternalAuthTokens(tenant);
    },
    /** Invokes the configured Online Editorial module using the current internal token. */
    invoke: function (operation, payload, request, internalToken, target) {
        return SERVICE.DefaultModuleService.invokeModule({ tenant: request.tenant, moduleName: target.moduleName,
            connectionName: target.connectionName, connectionType: target.connectionType,
            targetAuthority: { publication: target.publication }, local: false, secureTransport: { required: true }, followRedirects: false,
            nodeId: target.nodeId, methodName: 'POST',
            apiName: '/publication/target/' + operation, requestBody: { ...payload, tenant: request.tenant,
                correlationId: request.correlationId || request.requestId || payload.correlationId },
            timeoutMs: target.timeoutMs, maxAttempts: target.maxAttempts,
            idempotencyKey: payload.operationKey || payload.publication && payload.publication.code || payload.articleCode,
            header: { Authorization: 'Bearer ' + internalToken },
            responseSelector: response => {
                const result = confirmedModuleResult(response, 'SUC_SYS_00000');
                if (result === undefined || result === null) throw new CLASSES.NodicsError('ERR_EDT_00001', 'Online Editorial response was not confirmed');
                return result;
            }
        });
    },
    /** Sends one authenticated operation to the configured Online Editorial module. */
    send: async function (operation, payload, request) {
        const tenant = request.tenant;
        if (typeof tenant !== 'string' || !tenant || (payload.tenant !== undefined && payload.tenant !== tenant))
            throw new CLASSES.NodicsError('ERR_EDT_00001', 'Publication tenant does not match the original request');
        const context = { ...request, tenant };
        let publication = (CONFIG.get('editorial') || {}).publication || {};
        let target = { ...publication.target };
        if (publication.runtimeRole !== 'STAGED' ||
            !SERVICE.DefaultModuleService?.isLocalModuleActive('editorial') ||
            !SERVICE.DefaultModuleService.isCurrentRuntimeAuthority({ publication: 'STAGED' })) {
            throw new CLASSES.NodicsError('ERR_EDT_00001', 'Editorial publication transport is available only on a Staged runtime');
        }
        if (target.moduleName === 'editorial' && target.publication === 'ONLINE' && target.connectionName == null) {
            target.connectionName = SERVICE.DefaultDeploymentModuleOwnershipService
                ?.staticModuleReceiver?.('editorial', { publication: 'ONLINE' })?.connectionName;
        }
        if (target.moduleName !== 'editorial' || target.publication !== 'ONLINE' ||
            typeof target.connectionName !== 'string' || !target.connectionName.trim() || ['default', 'options'].includes(target.connectionName)) {
            throw new CLASSES.NodicsError('ERR_EDT_00001', 'A distinct Online Editorial target module connection is required');
        }
        let internalToken = NODICS.getInternalAuthToken(tenant);
        if (!internalToken) {
            throw new CLASSES.NodicsError('ERR_EDT_00001', 'Editorial publication internal authentication is unavailable');
        }
        try {
            return await this.invoke(operation, payload, context, internalToken, target);
        } catch (error) {
            if (!this.isStaleInternalAuth(error)) throw error;
            await this.refreshInternalAuth(tenant);
            let refreshedToken = NODICS.getInternalAuthToken(tenant);
            if (!refreshedToken) {
                throw new CLASSES.NodicsError('ERR_EDT_00001', 'Editorial publication internal authentication is unavailable after refresh');
            }
            return this.invoke(operation, payload, context, refreshedToken, target);
        }
    },
    /** Deploys one immutable Editorial projection set. */
    deploy: function (payload, request) { return this.send('deploy', payload, request); },
    /** Reads the current immutable Editorial projection version from the Online target. */
    status: function (payload, request) { return this.send('status', payload, request); },
    /** Restores a previous immutable Editorial projection set. */
    rollback: function (payload, request) { return this.send('rollback', payload, request); },
    /** Withdraws current Editorial projections for one article. */
    withdraw: function (payload, request) { return this.send('withdraw', payload, request); }
};
