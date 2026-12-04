/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');
const path = require('path');
const { routeContractRoot, collectRouterFiles, flattenRoutes } = require('./routerContractTestUtils');

/**
 * @module nRouter/test/apiMethodStandardRouteContract.test
 * @description Verifies repository router definitions keep GET routes read-only and keep help metadata aligned with runtime route methods.
 * @layer test
 * @owner router
 * @override Project modules may add read-only GET routes, but command or mutation behavior must use POST, PATCH, PUT, or DELETE.
 */

const rootPath = routeContractRoot();
const commandOperationPattern = /^(create|save|update|patch|delete|remove|run|start|stop|pause|resume|reset|process|publish|register|close|flush|change|activate|approve|reject|rollback|import|export|index|indexing|refresh|rebuild|validate|execute|apply|rotate|generate|logout)/i;
const commandPathPattern = /\/(create|save|update|patch|delete|remove|run|start|stop|pause|resume|reset|process|publish|register|close|flush|change|activate|approve|reject|rollback|import|export|index|indexing|refresh|rebuild|validate|execute|apply|rotate|generate|logout)(\/|$)/i;
const readOperationAllowList = new Set([
    'doExists',
    'doGet',
    'doGetSchema',
    'doSearch',
    'get',
    'getClass',
    'getEnterprise',
    'getImportRun',
    'getImportRunHistory',
    'getInternalAuthToken',
    'getOpenApiContract',
    'getRuntimeConfigurationActivationRequests',
    'getRuntimeConfigurationGovernanceSummary',
    'getRuntimeConfigurationHistory',
    'getSnapshot',
    'getTenants',
    'isCustomerExist',
    'loadCartByCode',
    'loadCartByRefCode',
    'loadCartByToken',
    'ping',
    // Read-only projections: saved drafts and current search-index health.
    'resumeJourney',
    'indexStatus',
    // CMS read-only exact Online snapshot; cmsPublishedKnowledge.test.js proves no publication command.
    'publishedKnowledge'
]);

function isCommandLikeGet(route) {
    if (String(route.method).toUpperCase() !== 'GET') {
        return false;
    }

    if (readOperationAllowList.has(route.operation)) {
        return false;
    }

    return commandOperationPattern.test(route.operation || '') || commandPathPattern.test(route.key || '');
}

const violations = [];
let inspectedRoutes = 0;
const routerFiles = collectRouterFiles(rootPath);
routerFiles.forEach((filePath) => {
    delete require.cache[require.resolve(filePath)];
    const routes = flattenRoutes(require(filePath));
    routes.forEach((route) => {
        inspectedRoutes += 1;
        const relativePath = path.relative(rootPath, filePath);
        if (isCommandLikeGet(route)) {
            violations.push(`${relativePath}: ${route.method} ${route.key} -> ${route.operation}`);
        }

        if (route.help && route.help.method && String(route.help.method).toUpperCase() !== String(route.method).toUpperCase()) {
            violations.push(`${relativePath}: help.method ${route.help.method} does not match ${route.method} for ${route.key} -> ${route.operation}`);
        }
    });
});

assert(inspectedRoutes > 0, 'No declared API routes found under ' + rootPath);
assert.deepStrictEqual(violations, [], `API method standard violations:\n${violations.join('\n')}`);
console.log(`API method standard validated across ${routerFiles.length} router files`);
