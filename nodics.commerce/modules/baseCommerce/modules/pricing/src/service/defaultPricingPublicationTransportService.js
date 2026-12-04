/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module pricing/service/defaultPricingPublicationTransportService
 * @description Uses nModule connections and runtime internal authentication for cross-runtime policy operations; never uses caller tokens or source fallback.
 * @layer service
 * @owner pricing
 * @override A later active module can extend DefaultPricingPublicationTransportService through the service loader using the same artifact name.
 */
module.exports = {
    /** Resolves a declared Pricing peer or preserves an explicit deployment connection. */
    resolvePeer: function (binding) {
        if (binding.connectionName != null) {
            return { connectionName: binding.connectionName };
        }
        const peer = SERVICE.DefaultDeploymentModuleOwnershipService?.staticModuleReceiver?.(binding.moduleName, {
            publication: binding.publication, node: binding.nodeId,
        });
        if (!peer) return undefined;
        const { connectionName, projectCode, environment, server, node } = peer;
        return { connectionName, projectCode, environment, server, node };
    },
    /** Sends a pinned operation to an explicitly selected distinct Online module connection. */
    send: function (operation, payload, request) {
        const settings = (CONFIG.get('pricing', request.tenant) || {}).publication || {};
        const target = (operation === 'authorize' ? settings.sourceAuthority : settings.target) || {};
        const authorizing = operation === 'authorize';
        const runtime = CONFIG.get('runtimeRole') || {};
        if (SERVICE.DefaultModuleService?.isLocalModuleActive?.('pricing') !== true ||
            !(authorizing ? ['OPERATIONAL', 'ONLINE'] : ['STAGED']).includes(runtime.publication) ||
            settings.runtimeRole !== (authorizing ? 'ONLINE' : 'STAGED') || target.moduleName !== 'pricing' ||
            Object.hasOwn(target, 'runtimeRole') ||
            !(authorizing ? ['STAGED'] : ['OPERATIONAL', 'ONLINE']).includes(target.publication)) throw new Error('Distinct Online policy connection required');
        const peer = this.resolvePeer(target);
        const connectionName = peer?.connectionName;
        if (typeof connectionName !== 'string' || !connectionName.trim() || ['default', 'options'].includes(connectionName))
            throw new Error('Distinct Online policy connection required');
        const targetAuthority = { publication: target.publication,
            ...(peer.server ? { server: peer.server, environment: peer.environment } : {}) };
        const token = NODICS.getInternalAuthToken(request.tenant);
        if (!token) throw new Error('Runtime internal authentication unavailable');
        return SERVICE.DefaultModuleService.invokeModule({ moduleName: target.moduleName,
            local: false, tenant: request.tenant,
            connectionName,
            targetAuthority, secureTransport: { required: true }, followRedirects: false, nodeId: target.nodeId,
            methodName: 'POST', apiName: '/publication/policy/' + operation,
            requestBody: payload, timeoutMs: target.timeoutMs, maxAttempts: target.maxAttempts,
            idempotencyKey: payload.operationKey || payload.release && payload.release.code,
            header: { Authorization: 'Bearer ' + token, tenant: request.tenant },
            responseSelector: response => response && response.result });
    },
    /** Transfers immutable policy but does not activate it. */
    prepareTarget: function (release, request, publication) { return this.send('prepare', { release, publication }, request); },
    /** Verifies stored source intent using the independently selected Staged authority. */
    authorizeTarget: function (command, request) { return this.send('authorize', command, request); },
    /** Reads the authoritative target pointer and its revision. */
    getTargetStatus: function (publication, request) { return this.send('status', { publication }, request); },
    /** Applies a pinned operation through target pointer CAS. */
    switchTarget: function (command, request) { return this.send('activate', command, request); },
    /** Recovers the durable receipt for one pinned operation. */
    reconcileTarget: function (publication, operationKey, request) { return this.send('reconcile', { publication, operationKey }, request); }
};
