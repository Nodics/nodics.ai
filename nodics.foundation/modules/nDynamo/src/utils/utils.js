/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nDynamo/src/utils/utils
 * @description Checks generated persistence evidence for runtime governance operations.
 * @layer module
 * @owner dynamo
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const _ = require('lodash');
const { isAcknowledgedModuleResponse } = require('../../../nService/src/utils/utils');
const { isCompleteGeneratedFind, isAcknowledgedGeneratedFind, confirmedGeneratedInsertRow } = require('../../../nDatabase/database/src/utils/utils');

module.exports = {
    /** An approved activation or rollback selects exactly one router configuration. */
    confirmRuntimeRouterActivation: function (receipt) {
        if (!isAcknowledgedModuleResponse(receipt) || receipt.count !== 1) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Router activation was not confirmed');
        }
        return receipt;
    },

    /** A generated save must confirm each approved value, including the exact contents of ordered or scoped arrays. */
    confirmRuntimeGovernanceSave: function (response, model, tenant) {
        const row = confirmedGeneratedInsertRow(response);
        if (!row || (row.tenant !== undefined && row.tenant !== tenant) ||
            !Object.entries(model).every(([key, value]) => _.isEqual(row[key], value))) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime governance save was not confirmed');
        }
    },

    /** Reads one original governance row from its selected tenant partition. Historical rows may omit a stored tenant. */
    readRuntimeGovernanceRecord: async function (service, request, code) {
        if (typeof code !== 'string' || !code || !request.tenant ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant)) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Invalid runtime governance scope');
        }
        const response = await service.get({ ...request, query: { code },
            searchOptions: { pageSize: 2, pageNumber: 1 }, options: { recursive: false, skipItemCache: true } });
        if (!isCompleteGeneratedFind(response, 1) || response.result.some(row =>
            row.code !== code || (row.tenant !== undefined && row.tenant !== request.tenant))) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime governance record lookup was not confirmed');
        }
        return response.result[0];
    },

    /** Validates a single requested page while preserving caller-selected projections and later pages. */
    runtimeGovernancePage: function (response, tenant, query, pageSize) {
        const rows = response?.result;
        if (response?.code !== 'SUC_FIND_00000' || !isAcknowledgedGeneratedFind(response) || !Array.isArray(rows) ||
            (Number.isSafeInteger(pageSize) && rows.length > pageSize) || rows.some(row =>
                !row || typeof row !== 'object' || Array.isArray(row) ||
                (row.tenant !== undefined && row.tenant !== tenant) || Object.entries(query).some(([key, value]) =>
                    row[key] !== undefined && typeof value !== 'object' && row[key] !== value))) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime governance page was not confirmed');
        }
        const totals = [response.count, response.total, response.totalCount].filter(value => value !== undefined);
        if (totals.some(value => !Number.isSafeInteger(value) || value < rows.length || value !== totals[0])) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime governance page count was not confirmed');
        }
        return rows;
    }
};
