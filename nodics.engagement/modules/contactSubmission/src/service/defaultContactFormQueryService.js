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
            query: { ...query, tenant, status: 'ACTIVE' },
            options: { recursive: false, skipItemCache: true },
            searchOptions: { pageNumber: 1, pageSize: 2 },
        });
        const rows = response?.result;
        if (!Array.isArray(rows) || rows.length !== 1 || (response.count !== undefined && response.count !== 1)) return;
        const row = rows[0];
        if (row?.tenant !== tenant || row.status !== 'ACTIVE' ||
            !Object.entries(query).every(([key, value]) => row[key] === value)) return;
        return row;
    },

    /** Returns the immutable version selected by the current active form definition. */
    getActiveForm: async function (request) {
        const { tenant, definitionCode } = request;
        if (typeof tenant !== 'string' || !tenant.trim() || typeof definitionCode !== 'string' || !definitionCode.trim()) return;
        const definitions = SERVICE.DefaultEngagementFormDefinitionService;
        const identity = { code: definitionCode };
        const definition = await this.readActive(definitions, tenant, identity);
        const version = definition?.currentVersion;
        if (!Number.isSafeInteger(version) || version < 1) return;
        const form = await this.readActive(SERVICE.DefaultEngagementFormVersionService, tenant, { definitionCode, version });
        if (!form) return;
        const current = await this.readActive(definitions, tenant, identity);
        if (current?.currentVersion === version) return form;
    },
};
