/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const { isAcknowledgedGeneratedFind, isCompleteGeneratedFind } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

/**
 * @module nodics.process/modules/workflow/src/service/operation/defaultProcessOperationsInspectionService
 * @description Provides bounded read APIs for process runtime instances, human tasks, and audit events without creating a second runtime authority.
 * @layer service
 * @owner workflow
 * @override Customer process overlays may add domain filters, redaction, or tenancy policy while preserving safe default limits and backend ownership.
 */
module.exports = {
    /**
     * Resolves tenant from the authorized Nodics request context.
     *
     * @param {Object} request Nodics request context.
     * @returns {string} Tenant code.
     */
    getTenant: function (request) {
        const signedTenant = request?.authData?.tenant;
        if (signedTenant && request.tenant && signedTenant !== request.tenant) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00006', 'Process inspection tenant does not match the authorized request');
        }
        return request?.tenant || signedTenant || CONFIG.get('defaultTenant') || 'default';
    },

    /**
     * Builds a generated-service request preserving authorization context.
     *
     * @param {Object} request Nodics request context.
     * @param {Object} additions Service additions.
     * @returns {Object} Generated-service request.
     */
    serviceRequest: function (request, additions) {
        return Object.assign({
            tenant: this.getTenant(request),
            authData: request && request.authData,
            options: { recursive: false }
        }, additions || {});
    },

    /**
     * Returns the generated process instance service.
     *
     * @returns {Object} Generated process instance service.
     */
    instanceService: function () {
        return SERVICE.DefaultProcessInstanceService;
    },

    /**
     * Returns the generated process task service.
     *
     * @returns {Object} Generated process task service.
     */
    taskService: function () {
        return SERVICE.DefaultProcessTaskService;
    },

    /**
     * Returns the generated process audit event service.
     *
     * @returns {Object} Generated process audit event service.
     */
    auditService: function () {
        return SERVICE.DefaultProcessAuditEventService;
    },

    /** Returns the generated Process recovery-incident service. */
    incidentService: function () {
        return SERVICE.DefaultProcessIncidentService;
    },

    /**
     * Validates stable runtime entity codes.
     *
     * @param {*} value Candidate code.
     * @returns {boolean} Whether the code is valid.
     */
    isCode: function (value) {
        return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value);
    },

    /**
     * Throws when an operational entity code is unsafe.
     *
     * @param {*} code Candidate code.
     * @returns {string} Valid code.
     * @throws {CLASSES.NodicsError} When code is invalid.
     */
    assertCode: function (code) {
        if (!this.isCode(code)) throw new CLASSES.NodicsError('ERR_PROCESS_00006', 'Process runtime code is invalid');
        return code;
    },

    /**
     * Converts HTTP query values into a bounded generated-service query.
     *
     * @param {Object} request Nodics request context.
     * @param {string[]} allowedKeys Allowed query keys.
     * @returns {Object} Safe query object.
     */
    safeQuery: function (request, allowedKeys) {
        let source = request && request.query || {};
        return allowedKeys.reduce((query, key) => {
            if (typeof source[key] === 'string' && source[key].trim()) {
                query[key] = source[key].trim().slice(0, 128);
            }
            return query;
        }, {});
    },

    /**
     * Resolves a bounded list limit from query or defaults.
     *
     * @param {Object} request Nodics request context.
     * @returns {number} Safe limit.
     */
    listLimit: function (request) {
        let limit = Number(request && request.query && request.query.limit || 50);
        if (!Number.isFinite(limit) || limit < 1) return 50;
        return Math.min(Math.floor(limit), 100);
    },

    /** Reads one authorized generated page and verifies scope before projecting operational records. */
    readInspectionPage: async function (service, request, query, searchOptions, failureCode = 'ERR_PROCESS_00006', identityField = 'code') {
        const input = this.serviceRequest(request, { query, searchOptions });
        const response = await service.get(input);
        const rows = response?.result;
        const filters = query.$and ? query.$and[0] : query;
        const statuses = query.$and?.[1]?.status?.$in;
        const identities = Array.isArray(rows) ? rows.map(row => {
            const value = row?.[identityField];
            return typeof value === 'string' ? value : identityField === '_id' ? value?.toHexString?.() : undefined;
        }) : [];
        const counts = [response?.count, response?.total, response?.totalCount].filter(value => value !== undefined);
        if (response?.code !== 'SUC_FIND_00000' || !isAcknowledgedGeneratedFind(response) ||
            !Array.isArray(rows) || rows.length > searchOptions.pageSize ||
            counts.some(value => !Number.isSafeInteger(value) || value < rows.length || value !== counts[0]) ||
            identities.some(value => typeof value !== 'string' || !value) ||
            rows.some(row => (row.tenant !== undefined && row.tenant !== input.tenant) ||
                Object.entries(filters).some(([key, value]) => row[key] !== value) ||
                (statuses && !statuses.includes(row.status))) ||
            new Set(identities).size !== rows.length) {
            throw new CLASSES.NodicsError(failureCode, 'Process inspection page is unavailable');
        }
        return response;
    },

    /** Reads an exact operational code. Only a confirmed empty unique selection means absent. */
    readInspectionRecord: async function (service, request, code, notFoundCode, notFoundMessage) {
        const response = await this.readInspectionPage(service, request, { code: this.assertCode(code) },
            { pageSize: 2, pageNumber: 1 });
        if (!isCompleteGeneratedFind(response, 1)) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00006', 'Process inspection record is ambiguous');
        }
        if (!response.result.length) throw new CLASSES.NodicsError(notFoundCode, notFoundMessage);
        return response.result[0];
    },

    /** Keeps transient session-revocation coordinates inside the Process action handler. */
    inspectableInstance: function (instance) {
        if (!instance?.activeRemoteAction?.reviewerSession) return instance;
        const { reviewerSession, ...action } = instance.activeRemoteAction;
        return { ...instance, activeRemoteAction: action };
    },

    /**
     * Lists runtime instances using safe filters.
     *
     * @param {Object} request Nodics request context.
     * @returns {Promise<Object>} Runtime instance list.
     */
    listInstances: async function (request) {
        const response = await this.readInspectionPage(this.instanceService(), request,
            this.safeQuery(request, ['definitionCode', 'status']),
            { pageSize: this.listLimit(request), pageNumber: 1, sort: { startedAt: -1 } });
        return { code: 'SUC_PROCESS_00000', data: response.result.map(row => this.inspectableInstance(row)) };
    },

    /** Lists declared trigger relationships with paging controls separate from safe record filters and original human scope. */
    listTriggers: async function (request) {
        const service = SERVICE.DefaultProcessTriggerService;
        if (!service || typeof service.get !== 'function')
            throw new CLASSES.NodicsError('ERR_PROCESS_00014', 'Process trigger inspection is unavailable');
        const query = this.safeQuery(request, ['code', 'definitionCode', 'triggerType', 'cronJobCode', 'status']);
        const pageSize = this.listLimit(request);
        const response = await this.readInspectionPage(service, request, query,
            { pageSize, pageNumber: 1, sort: { code: 1 } }, 'ERR_PROCESS_00014');
        const rows = response.result;
        if (rows.some(row => !this.isCode(row.code)))
            throw new CLASSES.NodicsError('ERR_PROCESS_00014', 'Process trigger inspection is unavailable');
        return { code: 'SUC_PROCESS_00010', data: rows };
    },

    /**
     * Reads one runtime instance by code.
     *
     * @param {Object} request Nodics request context.
     * @returns {Promise<Object>} Runtime instance projection.
     */
    getInstance: async function (request) {
        const instance = await this.readInspectionRecord(this.instanceService(), request, request.instanceCode,
            'ERR_PROCESS_00007', 'Process instance was not found');
        return { code: 'SUC_PROCESS_00000', data: this.inspectableInstance(instance) };
    },

    /**
     * Resolves task pagination from Workflow-owned defaults and strict request bounds.
     *
     * @param {Object} request Nodics request context.
     * @returns {Object} Validated page and page size.
     */
    taskPagination: function (request) {
        const policy = CONFIG.get('process')?.taskQueue;
        if (!policy || !Number.isSafeInteger(policy.defaultPageSize) ||
            !Number.isSafeInteger(policy.maximumPageSize) || policy.defaultPageSize < 1 ||
            policy.defaultPageSize > policy.maximumPageSize || policy.maximumPageSize > 100) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00006', 'Process task pagination configuration is invalid');
        }
        const source = request.query || {};
        const integer = (value) => typeof value === 'number' ||
            (typeof value === 'string' && /^[1-9][0-9]*$/.test(value)) ? Number(value) : NaN;
        const page = source.page === undefined ? 1 : integer(source.page);
        const pageSize = source.limit === undefined ? policy.defaultPageSize : integer(source.limit);
        if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(pageSize) ||
            pageSize < 1 || pageSize > policy.maximumPageSize || !Number.isSafeInteger(page * pageSize)) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00006', 'Process task pagination is invalid');
        }
        return { page, pageSize };
    },

    /** Builds the owner task queue filter without accepting database operators or caller policy. */
    taskQuery: function (request) {
        const query = this.safeQuery(request, ['instanceCode', 'status', 'assignee']);
        const queue = request.query && request.query.queue;
        if (queue !== undefined && queue !== 'actionable') {
            throw new CLASSES.NodicsError('ERR_PROCESS_00006', 'Process task queue is invalid');
        }
        if (queue === 'actionable') {
            const actionable = { status: { $in: ['OPEN', 'CLAIMED', 'ESCALATED'] } };
            return { $and: [query, actionable] };
        }
        return query;
    },

    /** Lists one stable owner page; count and rows share the generated service authorization and filters. */
    listTasks: async function (request) {
        const { page, pageSize } = this.taskPagination(request);
        const response = await this.readInspectionPage(this.taskService(), request, this.taskQuery(request),
            { pageSize, pageNumber: page, sort: { dueAt: 1, code: 1 } });
        if (!Number.isSafeInteger(response.count)) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00006', 'Process task page is unavailable');
        }
        const tasks = await SERVICE.DefaultProcessRuntimeLifecycleService.projectTaskDecisions(
            request, response.result
        );
        return { code: 'SUC_PROCESS_00000', data: tasks, pagination: {
            page, pageSize, total: response.count,
            hasNext: response.count > page * pageSize,
            hasPrevious: page > 1,
        } };
    },

    /**
     * Reads one human task by code.
     *
     * @param {Object} request Nodics request context.
     * @returns {Promise<Object>} Human task projection.
     */
    getTask: async function (request) {
        const task = await this.readInspectionRecord(this.taskService(), request, request.taskCode,
            'ERR_PROCESS_00008', 'Process task was not found');
        const projected = await SERVICE.DefaultProcessRuntimeLifecycleService.projectTaskDecisions(request, [task]);
        return { code: 'SUC_PROCESS_00000', data: projected[0] };
    },

    /** Lists recovery incidents using bounded operational filters. */
    listIncidents: async function (request) {
        const response = await this.readInspectionPage(this.incidentService(), request,
            this.safeQuery(request, ['instanceCode', 'definitionCode', 'nodeCode', 'status', 'errorCode']),
            { pageSize: this.listLimit(request), pageNumber: 1, sort: { lastErrorAt: -1 } });
        return { code: 'SUC_PROCESS_00000', data: response.result };
    },

    /** Reads one Process-owned recovery incident. */
    getIncident: async function (request) {
        const incident = await this.readInspectionRecord(this.incidentService(), request, request.incidentCode,
            'ERR_PROCESS_00022', 'Process recovery incident was not found');
        return { code: 'SUC_PROCESS_00000', data: incident };
    },

    /**
     * Lists audit events using safe filters.
     *
     * @param {Object} request Nodics request context.
     * @returns {Promise<Object>} Audit event list.
     */
    listAuditEvents: async function (request) {
        const response = await this.readInspectionPage(this.auditService(), request,
            this.safeQuery(request, ['definitionCode', 'instanceCode', 'eventType', 'outcome']),
            { pageSize: this.listLimit(request), pageNumber: 1, sort: { createdAt: -1 } }, 'ERR_PROCESS_00006', '_id');
        return { code: 'SUC_PROCESS_00000', data: response.result };
    }
};
