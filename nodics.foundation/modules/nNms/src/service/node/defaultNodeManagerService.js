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
                SERVICE.DefaultNodeConfigurationService.updateNodeActive(request.moduleName, request.nodeId);
                SERVICE.DefaultNodeStateChangeHandlerService.handleNodeActive(request.moduleName, request.nodeId).then(success => {
                    resolve({
                        code: 'SUC_SYS_00000',
                        message: 'Request processed successfuly'
                    });
                }).catch(error => {
                    reject(error);
                });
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

    /** Sends a startup announcement or health check to each independently eligible peer. */
    observePeers: async function (moduleName, nodes, announceStartup) {
        const transport = SERVICE.DefaultModuleService;
        const state = SERVICE.DefaultNodeConfigurationService;
        const localNode = CONFIG.get('nodeId');
        let firstFailure;
        while (nodes?.length) {
            const nodeId = nodes.shift();
            try {
                if (nodeId === localNode || !state.isNodeActive(moduleName, nodeId)) continue;
                const route = announceStartup
                    ? { moduleName: 'system', connectionName: moduleName, methodName: 'POST', apiName: 'node/active/' + encodeURIComponent(localNode) }
                    : { moduleName, methodName: 'GET', apiName: 'ping' };
                const request = transport.buildRequest({
                    ...route, nodeId, secureTransport: { required: true }, followRedirects: false,
                    requestBody: {}, responseType: true,
                    header: transport.buildInternalAuthorizationHeader({ tenant: CONFIG.get('defaultTenant') })
                });
                try {
                    await transport.fetch(request);
                } catch (error) {
                    const unavailable = transport.classifyTransportFailure(error);
                    if (!unavailable) throw error;
                    state.updateNodeInActive(moduleName, nodeId);
                    if (!announceStartup) await SERVICE.DefaultNodeStateChangeHandlerService.handleNodeInactive(moduleName, nodeId);
                    this.LOG.error('Peer ' + nodeId + ' unavailable for ' + moduleName + ': ' + unavailable.code);
                    continue;
                }
                if (announceStartup) {
                    state.updateNodeActive(moduleName, nodeId);
                    this.LOG.info('Node: ' + nodeId + ' notified for node startup');
                }
            } catch (error) {
                firstFailure ||= error;
            }
        }
        if (firstFailure) throw firstFailure;
        return true;
    },
};
