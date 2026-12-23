/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module engagementCore/src/service/defaultEngagementOperationService
 * @description Provides secured read, preview, repair, and export operations over rebuildable Engagement projections.
 * @layer service
 * @owner engagementCore
 * @override Storage/search/export adapters may replace retrieval while domain mutations remain domain-owned.
 */
module.exports = {
    /**
     * Resolves the original authenticated operator for evidence.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {string}
     */
    operatorId: function (request) {
        const actor = request.authData;
        return actor?.principalId || actor?.code || actor?.loginId;
    },
    /**
     * Returns the unified-operations policy.
     * @param {string} tenant Resolved tenant code.
     * @returns {Object}
     */
    policy: function (tenant) {
        return (CONFIG.get('engagementCore', tenant) || {}).unifiedOperations || {};
    },
    /**
     * Removes transport controls before applying domain filters.
     * @param {*} query Scoped selection.
     * @returns {Object}
     */
    filters: function (query) {
        let value = Object.assign({}, query || {});
        ['limit', 'offset', 'page', 'pageSize', 'sort'].forEach(key => delete value[key]);
        return value;
    },
    /**
     * Lists the authenticated tenant's queue using the shared Engagement pagination policy.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {*} expectedCodes Record codes bound to the preview.
     * @returns {Promise<Array>}
     */
    listQueue: async function (request, expectedCodes) {
        if (!request.tenant || (request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant))
            throw new Error('Unified engagement operations require the routed tenant');
        const configuration = CONFIG.get('engagementCore', request.tenant) || {};
        if (
            configuration.unifiedOperations?.enabled !== undefined &&
            configuration.unifiedOperations.enabled !== true
        ) {
            throw new Error('Unified engagement operations are disabled');
        }
        const page = SERVICE.DefaultEngagementResilienceService.page(request.query, configuration.resilience || {});
        const response = await SERVICE.DefaultEngagementUnifiedQueueItemService.get({
            tenant: request.tenant,
            authData: request.authData,
            query: Object.assign(this.filters(request.query), { tenant: request.tenant }),
            searchOptions: { pageSize: page.limit, pageNumber: 1 },
        });
        const items = response?.result;
        if (
            !Array.isArray(items) ||
            items.length > page.limit ||
            items.some(item => item?.tenant !== request.tenant) ||
            response.error ||
            response.success === false ||
            response.acknowledged === false ||
            (response.code !== undefined && !/^SUC_/.test(response.code)) ||
            (response.errors !== undefined && (!Array.isArray(response.errors) || response.errors.length))
        ) {
            throw new Error('Unified engagement queue read was not confirmed');
        }
        if (expectedCodes) {
            const returned = new Map(items.map(item => [item?.code, item]));
            if (
                items.length !== expectedCodes.length ||
                returned.size !== items.length ||
                (response.count !== undefined && response.count !== items.length) ||
                expectedCodes.some(code => returned.get(code)?.tenant !== request.tenant)
            ) {
                throw new Error('Unified engagement batch selection is incomplete');
            }
            return expectedCodes.map(code => returned.get(code));
        }
        return items;
    },
    /**
     * Calculates a rebuildable dashboard from the authorized queue page.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise<Object>}
     */
    dashboard: async function (request) {
        let items = await this.listQueue(request);
        return SERVICE.DefaultEngagementUnifiedOperationsService.dashboard(
            request.tenant,
            request.dashboardCode || 'operations',
            items,
            {
                filters: request.query,
                policyVersion: this.policy(request.tenant).policyVersion,
                correlationId: request.correlationId || request.requestId,
            }
        );
    },
    /**
     * Resolves every requested queue item before previewing its revision-bound domain command.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise<Object>}
     */
    batchPreview: async function (request) {
        const tenant = request.tenant;
        const policy = this.policy(tenant);
        const unified = SERVICE.DefaultEngagementUnifiedOperationsService;
        const requested = request.payload?.itemCodes;
        if (
            !Array.isArray(requested) ||
            !requested.length ||
            requested.some(code => typeof code !== 'string' || !code.trim())
        ) {
            throw new Error('Unified engagement batch requires queue item codes');
        }
        const codes = [...new Set(requested)];
        if (codes.length > unified.batchLimit(policy)) throw new Error('batch selection is empty or exceeds policy');
        const resilience = CONFIG.get('engagementCore', tenant)?.resilience || {};
        const { limit } = SERVICE.DefaultEngagementResilienceService.page({ limit: codes.length }, resilience);
        const selected = [];
        for (let start = 0; start < codes.length; start += limit) {
            const part = codes.slice(start, start + limit);
            const query = { code: { $in: part }, limit: part.length };
            selected.push(...(await this.listQueue({ ...request, tenant, query }, part)));
        }
        if (request.tenant !== tenant) throw new Error('Unified engagement batch tenant changed');
        return { ...unified.batchPreview(selected, request.payload, policy), tenant };
    },
    /**
     * Previews a masked export and returns auditable evidence.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {*} selectedItems Approved selection.
     * @returns {Promise<Object>}
     */
    exportPreview: async function (
        request,
        selectedItems
    ) {
        const items = selectedItems ?? (await this.listQueue(request));
        return SERVICE.DefaultEngagementUnifiedOperationsService.exportPreview(
            request.tenant,
            items,
            Object.assign({}, request.payload, {
                actorId: this.operatorId(request),
                correlationId: request.correlationId || request.requestId,
            }),
            this.policy(request.tenant)
        );
    },
    /**
     * Creates a repair preview for the queue item named by the authorized route.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise<Object>}
     */
    repairPreview: async function (request) {
        const code = request.itemCode;
        if (typeof code !== 'string' || !code.trim()) throw new Error('unified queue item not found');
        const [item] = await this.listQueue({ ...request, query: { code, limit: 1 } });
        if (!item || item.code !== code) throw new Error('unified queue item not found');
        return SERVICE.DefaultEngagementUnifiedOperationsService.repair(item, {
            ...request.payload,
            actorId: this.operatorId(request),
            correlationId: request.correlationId || request.requestId,
        });
    },
    /**
     * Bind domain operations to the verified request context.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object}
     */
    executionPorts: function (request) {
        const domain = SERVICE.DefaultEngagementOperationsDomainCommandService;
        const evidence = SERVICE.DefaultEngagementOperationsEvidenceRepositoryService;
        return {
            dispatch: command => domain.dispatch(command, request),
            findReceipt: (tenant, key) => evidence.findBatch(tenant, key, request),
            saveReceipt: value => evidence.saveBatch(value, request),
            saveExport: value => evidence.saveExport(value, request),
            saveRepair: value => evidence.saveRepair(value, request),
        };
    },
    /** Binds the decision to the original authenticated operator before reading or dispatching work. */
    /**
     * Resolve the approved command and its authenticated operator.
     * @param {Object} request Caller context with authData, tenant, payload, idempotencyKey, correlationId.
     * @returns {Object} The scoped command and verified operator.
     * @throws {Error} Engagement execution requires the authenticated operator.
     */
    approvedCommand: function (request) {
        const auth = request.authData;
        const actorId = this.operatorId(request);
        if (typeof actorId !== 'string' || !actorId.trim() || auth.tenant !== request.tenant) {
            throw new Error('Engagement execution requires the authenticated operator');
        }
        return {
            ...request.payload,
            tenant: request.tenant,
            actorId,
            requestedBy: actorId,
            approvedBy: actorId,
            idempotencyKey: request.idempotencyKey,
            correlationId: request.correlationId || request.requestId,
        };
    },
    /** Executes a previously reviewed batch through domain-owned command services. */
    /**
     * Rebuild the preview and delegate the batch using the approved command.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Promise}
     */
    executeBatch: async function (request) {
        const command = this.approvedCommand(request);
        const preview = await this.batchPreview(request);
        return SERVICE.DefaultEngagementOperationsExecutionService.executeBatch(
            preview,
            command,
            this.executionPorts(request)
        );
    },
    /** Generates a bounded masked export with checksum evidence. */
    /**
     * Export only the items selected by the approved command.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Promise}
     */
    executeExport: async function (request) {
        const command = this.approvedCommand(request);
        const items = await this.listQueue(request);
        const preview = await this.exportPreview(request, items);
        return SERVICE.DefaultEngagementOperationsExecutionService.executeExport(
            preview,
            items,
            command,
            this.executionPorts(request)
        );
    },
    /** Executes one approved repair through its domain owner. */
    /**
     * Recheck the preview before executing the authorized repair.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Promise}
     */
    executeRepair: async function (request) {
        const command = this.approvedCommand(request);
        const preview = await this.repairPreview(request);
        return SERVICE.DefaultEngagementOperationsExecutionService.executeRepair(
            preview,
            command,
            this.executionPorts(request)
        );
    },
};
