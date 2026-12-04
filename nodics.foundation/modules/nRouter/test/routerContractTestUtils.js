/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');
const fs = require('node:fs');
const path = require('node:path');

/**
 * @module nRouter/test/routerContractTestUtils
 * @description Shared router test helpers for flattening nested route definitions and asserting route contract fields.
 * @layer test
 * @owner router
 * @override Tests may reuse these helpers when validating project or framework route contracts without duplicating route traversal logic.
 */

/** Resolves the explicit test target, or the owning Framework checkout when run from another working directory. */
function routeContractRoot() {
    return path.resolve(process.env.NODICS_HOME || path.join(__dirname, '../../../..'));
}

/** Collects the authored router sources under the requested root, omitting tooling outputs and test fixtures. */
function collectRouterFiles(root) {
    const files = [];
    const ignored = new Set(['.git', 'docs', 'generated', 'node_modules', 'test']);
    function visit(directory) {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            const location = path.join(directory, entry.name);
            if (entry.isDirectory()) {
                if (!ignored.has(entry.name)) visit(location);
            } else if (['router.js', 'routers.js'].includes(entry.name) &&
                path.basename(directory) === 'router' && path.basename(path.dirname(directory)) === 'src') {
                files.push(location);
            }
        }
    }
    visit(root);
    return files.sort();
}

/**
 * Flattens nested router configuration into route entries.
 *
 * @param {Object} routeConfig Nested router configuration.
 * @param {Array<string>} [path=[]] Current traversal path.
 * @param {Array<Object>} [routes=[]] Accumulated routes.
 * @returns {Array<Object>} Flat route entries with route name and path metadata.
 */
function flattenRoutes(routeConfig, path = [], routes = []) {
    Object.keys(routeConfig || {}).forEach((name) => {
        const value = routeConfig[name];
        if (!value || typeof value !== 'object') {
            return;
        }

        if (value.key && value.method) {
            routes.push(Object.assign({ name, path: path.concat(name) }, value));
            return;
        }

        flattenRoutes(value, path.concat(name), routes);
    });
    return routes;
}

/**
 * Asserts that a route list contains a route matching the expected contract.
 *
 * @param {Array<Object>} routes Flattened route entries.
 * @param {Object} expected Expected route fields.
 * @returns {Object} Matched route.
 * @throws Assertion error when the route or expected fields do not match.
 */
function assertRoute(routes, expected) {
    const route = routes.find((item) => {
        return item.key === expected.key
            && item.method === expected.method
            && (!expected.controller || item.controller === expected.controller)
            && (!expected.handler || item.handler === expected.handler);
    });

    const target = `${expected.method} ${expected.key}`;
    assert(route, `Expected route contract for ${target}`);

    ['controller', 'handler', 'operation', 'secured', 'permission', 'permissionConfig'].forEach((field) => {
        if (Object.prototype.hasOwnProperty.call(expected, field)) {
            assert.strictEqual(route[field], expected[field], `Expected ${target} ${field}`);
        }
    });

    return route;
}

/**
 * Flattens router configuration and asserts all expected route contracts.
 *
 * @param {Object} routerConfig Nested router configuration.
 * @param {Array<Object>} expectedRoutes Expected route contracts.
 * @returns {Array<Object>} Flattened route entries.
 */
function assertRouteContracts(routerConfig, expectedRoutes) {
    const routes = flattenRoutes(routerConfig);
    expectedRoutes.forEach((expected) => assertRoute(routes, expected));
    return routes;
}

/** Materializes a schema's public contract through nRouter's source-only OpenAPI compiler. */
function schemaRouteDefinitions(moduleName, schemaName, schema, routers = require('../src/router/routers')) {
    const compiler = require('../src/service/tooling/defaultOpenapiContractGeneratorService');
    const definitions = [];
    const collector = { ...compiler, addRoute: (paths, definition) => definitions.push(definition) };
    collector.addDefaultRoutes({}, {
        routers, schemaName, schemaOwner: moduleName, schemaObject: schema, alias: schema.router.alias || schemaName,
        moduleName: schema.router.target || moduleName, contextRoot: 'nodics', urlPrefix: schema.router.target || moduleName
    });
    return definitions;
}

module.exports = {
    routeContractRoot,
    collectRouterFiles,
    assertRoute,
    assertRouteContracts,
    flattenRoutes,
    schemaRouteDefinitions
};
