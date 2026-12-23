/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nNms/src/service/node/defaultNodeManagerService
 * @description Implements nNms default node manager service business behavior and extension logic.
 * @layer service
 * @owner nms
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const healthRequests = new WeakMap();
const observedOutages = new WeakMap();
const pendingProbes = new WeakSet();

module.exports = {

    /**
    * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading.
    * defined it that with Promise way
    * @param {*} options
    */
    init: function () {
        this.stopping = false;
        const lifecycle = SERVICE.DefaultRuntimeLifecycleService;
        if (lifecycle) lifecycle.registerContributor('nodeMonitoring', {
            ready: () => {
                if (CONFIG.get('activateNodePing') !== true || this.stopping) return;
                // Peer acknowledgements are asynchronous and do not delay the listening server.
                this.notifyNodeStarted().then(() => this.checkActiveNodes())
                    .catch(error => this.LOG.error('Failed to notify nodes about runtime startup', error));
            },
            drain: () => this.stopMonitoring()
        });
        return Promise.resolve(true);
    },

    /** Releases active monitoring timers, including modules removed from the current configuration. */
    stopMonitoring: function () {
        this.stopping = true;
        for (const moduleObject of Object.values(NODICS.getModules())) this.clearMonitoringTimer(moduleObject);
    },

    /** Releases only the timer owned by this module's node manager. */
    clearMonitoringTimer: function (moduleObject) {
        if (moduleObject.nms && moduleObject.nms.checker) {
            clearInterval(moduleObject.nms.checker);
            delete moduleObject.nms.checker;
        }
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

     * Executes stop health check behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    stopHealthCheck: function (request) {
        return new Promise((resolve, reject) => {
            try {
                const moduleObject = NODICS.getModule(request.moduleName);
                if (!moduleObject) throw new Error('A routed module is required to stop its health checks');
                this.clearMonitoringTimer(moduleObject);
                resolve({
                    code: 'SUC_SYS_00000',
                    message: 'Request processed successfuly'
                });
            } catch (error) {
                reject(new CLASSES.NodicsError(error, null, 'ERR_SYS_00000'));
            }
        });
    },

    /**

     * Executes request responsibility behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    requestResponsibility: function (request) {
        return new Promise((resolve, reject) => {
            const body = request.httpRequest?.body;
            let monitoredModule = request.moduleName;
            if (body && Object.keys(body).length) {
                monitoredModule = body.monitoredModule;
                const monitors = CONFIG.get('nodePingableModules') || {};
                if (request.moduleName !== 'system' || request.tenant !== CONFIG.get('defaultTenant') ||
                    request.nodeId === CONFIG.get('nodeId') || !Object.hasOwn(body, 'monitoredModule') || Object.keys(body).length !== 1 ||
                    typeof monitoredModule !== 'string' || !Object.hasOwn(monitors, monitoredModule) ||
                    monitors[monitoredModule]?.enabled !== true || !NODICS.isModuleActive(monitoredModule) ||
                    !UTILS.isRouterEnabled(monitoredModule)) throw new CLASSES.NodicsError('ERR_AUTH_00003');
                const { runtimeScope } = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, monitoredModule);
                const nodes = SERVICE.DefaultRouterService.getModuleServerConfig(monitoredModule).getNodes();
                if (runtimeScope.projectCode !== NODICS.getEnvironmentName() ||
                    runtimeScope.environmentCode !== NODICS.getSelectedEnvironmentName() ||
                    runtimeScope.serverCode !== NODICS.getServerName() || !Object.hasOwn(nodes, request.nodeId))
                    throw new CLASSES.NodicsError('ERR_AUTH_00003');
            }
            let moduleObject = NODICS.getModule(monitoredModule);
            if (request.nodeId === undefined) {
                reject(new CLASSES.NodicsError('ERR_SYS_00000', 'NodeId can not be null or empty'));
            } else if (!moduleObject.nms || !moduleObject.nms.nodes || !moduleObject.nms.nodes[request.nodeId] ||
                !moduleObject.nms.nodes[request.nodeId].requested || request.nodeId < CONFIG.get('nodeId')) {
                SERVICE.DefaultNodeConfigurationService.grantNodeResponsibility(monitoredModule, request.nodeId);
                resolve({
                    code: 'SUC_RES_00001',
                    message: 'Successfully granted request'
                });
            } else {
                reject(new CLASSES.NodicsError({
                    code: 'ERR_RES_00001',
                    message: 'Already handling responsibility',
                    metadata: {
                        nodeId: CONFIG.get('nodeId')
                    }
                }));
            }
        });
    },

    /**

     * Processes node activated behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    handleNodeActivated: function (request) {
        return new Promise((resolve, reject) => {
            if (request.nodeId === undefined) {
                reject(new CLASSES.NodicsError('ERR_SYS_00000', 'NodeId can not be null or empty'));
            } else {
                // The authenticated deployment instance does not identify a physical node.
                // A startup announcement can never release work or change peer health.
                resolve({ code: 'SUC_SYS_00000', message: 'Announcement received' });
            }
        });
    },

    /**

     * Executes notify node started behavior.

     *

     * @param {*} moduleList Method input.

     * @returns {*} Method result.

     */

    notifyNodeStarted: function (moduleList = Object.keys(CONFIG.get('nodePingableModules') || {})) {
        return new Promise((resolve, reject) => {
            if (moduleList && moduleList.length > 0) {
                let moduleName = moduleList.shift();
                let moduleConfig = CONFIG.get('nodePingableModules')[moduleName];
                if (moduleConfig?.enabled === true &&
                    NODICS.isModuleActive(moduleName) && UTILS.isRouterEnabled(moduleName)) {
                    let serverConfig = SERVICE.DefaultRouterService.getModuleServerConfig(moduleName);
                    SERVICE.DefaultNodeManagerService.notifyNode(moduleName, Object.keys(serverConfig.getNodes())).then(success => {
                        SERVICE.DefaultNodeManagerService.notifyNodeStarted(moduleList).then(success => {
                            resolve(true);
                        }).catch(error => {
                            reject(error);
                        });
                    }).catch(error => {
                        reject(error);
                    });
                } else {
                    SERVICE.DefaultNodeManagerService.notifyNodeStarted(moduleList).then(success => {
                        resolve(true);
                    }).catch(error => {
                        reject(error);
                    });
                }
            } else {
                resolve(true);
            }
        });
    },

    /**

     * Executes notify node behavior.

     *

     * @param {*} moduleName Method input.

     * @param {*} nodes Method input.

     * @returns {*} Method result.

     */

    notifyNode: function (moduleName, nodes) {
        return this.observePeers(moduleName, nodes, true);
    },

    /**

     * Validates active nodes rules.

     *

     * @returns {*} Method result.

     */

    checkActiveNodes: function () {
        let _self = this;
        let moduleList = Object.keys(CONFIG.get('nodePingableModules') || {});
        moduleList.forEach(moduleName => {
            let moduleConfig = CONFIG.get('nodePingableModules')[moduleName];
            let moduleObject = NODICS.getModule(moduleName);
            if (moduleConfig?.enabled === true &&
                NODICS.isModuleActive(moduleName) && UTILS.isRouterEnabled(moduleName)) {
                let serverConfig = SERVICE.DefaultRouterService.getModuleServerConfig(moduleName);
                moduleObject.nms = moduleObject.nms || {};
                if (moduleObject.nms.checker) return;
                const interval = CONFIG.get('nodePingTimeout');
                const delay = Number(interval);
                // Node timers accept positive, signed 32-bit millisecond intervals.
                if (!['string', 'number'].includes(typeof interval) || !Number.isInteger(delay) || delay <= 0 || delay > 2147483647) {
                    throw new Error('nodePingTimeout must be a supported positive monitoring interval');
                }
                moduleObject.nms.checker = setInterval(() => {
                    _self.checkActiveNode(moduleName, Object.keys(serverConfig.getNodes())).then(success => {
                        //_self.LOG.info('Done Module: ' + moduleName);
                    }).catch(error => {
                        _self.LOG.error('Error while pinging module for health check');
                        _self.LOG.error(error);
                    });
                }, delay);
            }
        });
    },

    /**

     * Validates active node rules.

     *

     * @param {*} moduleName Method input.

     * @param {*} nodes Method input.

     * @returns {*} Method result.

     */

    checkActiveNode: function (moduleName, nodes) {
        return this.observePeers(moduleName, nodes, false);
    },

    /**
     * Bind a probe to both registered node endpoints on this active monitor.
     * @param {string} moduleName Monitored owner.
     * @param {string} nodeId Physical peer in its router configuration.
     * @returns {Object} Current local registration and observation scope.
     */
    healthScope: function (moduleName, nodeId) {
        const localNode = CONFIG.get('nodeId');
        const monitors = CONFIG.get('nodePingableModules') || {};
        const tenant = CONFIG.get('defaultTenant');
        if (this.stopping || CONFIG.get('activateNodePing') !== true || !tenant ||
            !Object.hasOwn(monitors, moduleName) || monitors[moduleName]?.enabled !== true ||
            !NODICS.isModuleActive(moduleName) || !UTILS.isRouterEnabled(moduleName) ||
            !localNode || !nodeId || localNode === nodeId) throw new Error('Inactive node monitor');
        const nodes = SERVICE.DefaultRouterService.getModuleServerConfig(moduleName).getNodes();
        const owner = NODICS.getModule(moduleName);
        if (!owner || !Object.hasOwn(nodes, localNode) || !Object.hasOwn(nodes, nodeId) ||
            nodes[localNode]?.getNodeId() !== localNode || nodes[nodeId]?.getNodeId() !== nodeId)
            throw new Error('Unregistered monitor or peer');
        return { moduleName, nodeId, tenant, localNode, owner, local: nodes[localNode], peer: nodes[nodeId],
            checker: owner.nms?.checker, nodeUpHandler: monitors[moduleName].nodeUpHandler,
            nodeDownHandler: monitors[moduleName].nodeDownHandler };
    },

    /**
     * Reject a stale endpoint, replaced module or changed observation before a side effect.
     * @param {Object} observation Original local snapshot.
     * @returns {void}
     */
    assertHealthScope: function (observation) {
        const current = this.healthScope(observation.moduleName, observation.nodeId);
        if (Object.keys(current).some(key => observation[key] !== current[key]) ||
            (observation.state && (current.owner.nms?.nodes?.[current.nodeId] !== observation.state ||
                observation.state.active !== false))) throw new Error('Stale node observation');
    },

    /**
     * Consume only the exact synchronously dispatched local request. Return trusted
     * coordinates from the original probe, never other request or event fields.
     * @param {Object} request Native nEvent envelope.
     * @param {string} name Listener's fixed event name.
     * @returns {Object} Original observation, private to this process.
     */
    consumeHealthObservation: function (request, name) {
        const observed = healthRequests.get(request);
        healthRequests.delete(request);
        if (!observed || observed.event !== request.event || request.moduleName !== observed.moduleName ||
            request.tenant !== observed.tenant || request.event.moduleName !== observed.moduleName ||
            request.event.event !== name || name !== (observed.active ? 'nodeUpEvent' : 'nodeDownEvent') ||
            request.event.processSync !== true || request.event.target !== observed.moduleName ||
            request.event.remoteNode !== observed.nodeId || request.event.localNode !== observed.localNode)
            throw new Error('Unverified node observation');
        this.assertHealthScope(observed);
        return { ...observed, monitor: CONFIG.get('nodePingableModules')[observed.moduleName] };
    },

    /** Sends a startup announcement or health check to each independently eligible peer. */
    observePeers: async function (moduleName, nodes, announceStartup) {
        const transport = SERVICE.DefaultModuleService;
        const state = SERVICE.DefaultNodeConfigurationService;
        const localNode = CONFIG.get('nodeId');
        let firstFailure;
        while (nodes?.length) {
            const nodeId = nodes.shift();
            try {
                if (nodeId === localNode) continue;
                const enabled = !announceStartup && CONFIG.get('activateNodePing') === true;
                const scope = enabled ? this.healthScope(moduleName, nodeId) : undefined;
                const peerState = scope?.owner.nms?.nodes?.[nodeId];
                const recovering = scope && observedOutages.get(peerState) === scope.peer;
                if ((!recovering && !state.isNodeActive(moduleName, nodeId)) || (scope && pendingProbes.has(scope.peer))) continue;
                const route = announceStartup
                    ? { moduleName: 'system', connectionName: moduleName, methodName: 'POST', apiName: 'node/active/' + encodeURIComponent(localNode) }
                    : { moduleName, methodName: 'GET', apiName: 'ping' };
                const request = transport.buildRequest({
                    ...route, nodeId, secureTransport: { required: true }, followRedirects: false,
                    requestBody: {}, responseType: true,
                    header: transport.buildInternalAuthorizationHeader({ requireInternalAuth: true, tenant: CONFIG.get('defaultTenant') })
                });
                if (scope) pendingProbes.add(scope.peer);
                try {
                    let receipt, unavailable;
                    try {
                        receipt = await transport.fetch(request);
                    } catch (error) {
                        unavailable = transport.classifyTransportFailure(error);
                        if (!unavailable) throw error;
                    }
                    if (scope) this.assertHealthScope(scope);
                    if (unavailable) {
                        if (recovering) continue;
                        state.updateNodeInActive(moduleName, nodeId);
                        this.LOG.error('Peer ' + nodeId + ' unavailable for ' + moduleName + ': ' + unavailable.code);
                    } else if (announceStartup) {
                        state.updateNodeActive(moduleName, nodeId);
                        this.LOG.info('Node: ' + nodeId + ' notified for node startup');
                    }
                    if (!scope || (!unavailable && !recovering)) continue;
                    const active = !unavailable;
                    if (active) {
                        if (receipt?.success !== true || receipt.code !== 'SUC_SYS_00000' || receipt.error ||
                            (receipt.responseCode !== undefined && ![200, '200'].includes(receipt.responseCode)))
                            throw new Error('Peer recovery was not confirmed');
                    }
                    const current = scope.owner.nms?.nodes?.[nodeId];
                    if (!current || current.active !== false) throw new Error('Peer state was not confirmed');
                    if (!active) {
                        observedOutages.set(current, scope.peer);
                        if (current.handled || current.requested || current.granted || current.remoteData) continue;
                    }
                    const event = { event: active ? 'nodeUpEvent' : 'nodeDownEvent', processSync: true,
                        localNode, remoteNode: nodeId, target: moduleName };
                    const envelope = { moduleName, tenant: scope.tenant, event };
                    healthRequests.set(envelope, { ...scope, event, active, state: current });
                    try {
                        const handler = SERVICE.DefaultNodeStateChangeHandlerService;
                        const result = active ? await handler.handleNodeActive(envelope) : await handler.handleNodeInactive(envelope);
                        if (healthRequests.has(envelope) || result?.success !== true || result.code !== 'SUC_EVNT_00000')
                            throw new Error('Unconfirmed node observation');
                        if (active) {
                            this.assertHealthScope(scope);
                            state.updateNodeActive(moduleName, nodeId);
                            observedOutages.delete(current);
                        }
                    } finally {
                        healthRequests.delete(envelope);
                    }
                } finally {
                    if (scope) pendingProbes.delete(scope.peer);
                }
            } catch (error) {
                firstFailure ||= error;
            }
        }
        if (firstFailure) throw firstFailure;
        return true;
    },
};
