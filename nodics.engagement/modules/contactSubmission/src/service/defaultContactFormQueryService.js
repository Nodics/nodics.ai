/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module contactSubmission/src/service/defaultContactFormQueryService @description Reads only active contact form versions through Core-generated services. @layer service @owner contactSubmission @override Later modules may select site/locale variants while requiring ACTIVE state. */
module.exports = {
    /** Reads one exact active record from the tenant's generated Engagement owner. */
    readActive: async function (owner, tenant, query) {
        const response = await owner.get({
            tenant,
            authData: SERVICE.DefaultContactRequestRepositoryService.internalAccess(),
            query: { ...query, tenant, status: 'ACTIVE', active: true },
            options: { recursive: false, skipItemCache: true },
            searchOptions: { pageNumber: 1, pageSize: 2 },
        });
        const rows = response?.result;
        if (!Array.isArray(rows) || rows.length !== 1 || response.error || response.failed === true ||
            response.acknowledged === false || response.success === false || response.errors?.length ||
            (response.code !== undefined && response.code !== 'SUC_FIND_00000') ||
            [response.count, response.total, response.totalCount].some(total => total !== undefined && total !== 1)) return;
        const row = rows[0];
        if (row?.tenant !== tenant || row.status !== 'ACTIVE' || row.active !== true ||
            !Object.entries(query).every(([key, value]) => row[key] === value)) return;
        return row;
    },

    /** Returns the immutable version selected by the current active form definition. */
    getActiveForm: async function (request) {
        const { tenant, definitionCode } = request;
        if (typeof tenant !== 'string' || !tenant.trim() || typeof definitionCode !== 'string' || !definitionCode.trim()) return;
        const definitions = SERVICE.DefaultEngagementFormDefinitionService;
        const identity = { code: definitionCode, submissionType: 'CONTACT', targetCapability: 'contactSubmission' };
        const selection = () => [request.tenant, request.definitionCode, request.channel || 'WEB',
            request.site?.code || request.site, request.locale];
        const original = selection();
        const definition = await this.readActive(definitions, tenant, identity);
        const matches = item => [['channels', request.channel || 'WEB'], ['sites', request.site?.code || request.site],
            ['locales', request.locale]].every(([key, value]) => item?.[key] === undefined ||
                (Array.isArray(item[key]) && item[key].some(entry => typeof entry === 'string' &&
                    typeof value === 'string' && entry.toLowerCase() === value.toLowerCase())));
        if (!matches(definition)) return;
        const version = definition?.currentVersion;
        if (!Number.isSafeInteger(version) || version < 1) return;
        const form = await this.readActive(SERVICE.DefaultEngagementFormVersionService, tenant, { definitionCode, version });
        if (!form) return;
        const current = await this.readActive(definitions, tenant, identity);
        if (current?.currentVersion === version && matches(current) && matches(form) &&
            selection().every((value, index) => value === original[index])) return form;
    },
};
