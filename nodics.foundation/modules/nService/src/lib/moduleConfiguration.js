/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


/**
 * @module service/lib/ModuleConfiguration
 * @description Runtime topology descriptor for one module in a distributed
 * Nodics deployment. It stores module-level request options, server endpoint,
 * abstract server endpoint, node endpoints, and server-running state.
 * @layer module
 * @owner nService
 * @override Project modules may replace this class only if they preserve the
 * endpoint getters consumed by `DefaultRouterService` and `DefaultModuleService`.
 *
 * @property {string} moduleName Module represented by this topology object.
 * @property {Object} serverConfig Concrete server endpoint configuration.
 * @property {Object} abstractConfig Abstract/load-balanced server endpoint configuration.
 * @property {Object} nodeConfig Individual node endpoint configuration.
 */
module.exports = function (moduleName, discoveryLogger) {

    let _moduleName = moduleName;
    let _options = {};
    let _endpoint = {};
    let _abstractEndpoint = {};
    let _nodes = {};
    let _isServerRunning = false;
    this.LOG = discoveryLogger || SERVICE.DefaultLoggerService.createLogger('ExternalModule');

    this.getModuleName = function () {
        return _moduleName;
    };

    this.addOptions = function (options) {
        _options = options;
    };
    this.getOptions = function () {
        return _options;
    };

    this.addEndpoint = function (endpointConfig) {
        _endpoint = new CLASSES.NodeConfiguration('endpoint',
            endpointConfig.httpHost,
            endpointConfig.httpsHost,
            endpointConfig.httpPort,
            endpointConfig.httpsPort, discoveryLogger);
    };
    this.getEndpoint = function () {
        return _endpoint;
    };

    this.addAbstractEndpoint = function (abstractConfig) {
        _abstractEndpoint = new CLASSES.NodeConfiguration('abstractEndpoint',
            abstractConfig.httpHost,
            abstractConfig.httpsHost,
            abstractConfig.httpPort,
            abstractConfig.httpsPort, discoveryLogger);
    };
    this.getAbstractEndpoint = function () {
        return _abstractEndpoint;
    };

    this.addNode = function (nodeId, nodeConfig) {
        for (const node of Object.values(_nodes)) {
            const sameHttpPort = nodeConfig.httpPort != null && node.getHttpPort() === nodeConfig.httpPort;
            const sameHttpsPort = nodeConfig.httpsPort != null && node.getHttpsPort() === nodeConfig.httpsPort;
            if (sameHttpPort || sameHttpsPort) {
                throw new Error('Invalid node configuration for ' + nodeId + ' in module : ' + _moduleName);
            }
        }
        _nodes[nodeId] = new CLASSES.NodeConfiguration(nodeId,
            nodeConfig.httpHost, nodeConfig.httpsHost, nodeConfig.httpPort, nodeConfig.httpsPort, discoveryLogger);
    };
    this.getNodes = function () {
        return _nodes;
    };
    this.getNode = function (nodeId) {
        if (_nodes[nodeId]) {
            return _nodes[nodeId];
        } else {
            throw new Error('Invalid node id : ' + nodeId + ' , please validate');
        }
    };

    this.setIsServerRunning = function (isServerRunning) {
        _isServerRunning = isServerRunning;
    };

    this.isServerRunning = function () {
        return _isServerRunning;
    };
};
