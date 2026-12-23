/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nDatabase/database/src/utils/utils
 * @description Provides shared nDatabase utility exports for utils.
 * @layer module
 * @owner database
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const { SUC_UPD_00000 } = require('./statusDefinitions');

module.exports = {
    /** Confirms that the generated update changed exactly the existing record selected by a revision-aware owner. */
    isConfirmedGeneratedRevisionUpdate: function (response) {
        return module.exports.generatedRevisionUpdateCount(response) === 1;
    },

    /** Returns one for the original revision update, zero for a confirmed compare miss, or undefined for uncertain writes. */
    generatedRevisionUpdateCount: function (response) {
        if (response?.code !== 'SUC_UPD_00000') return undefined;
        let current = response;
        for (let depth = 0; depth < 8; depth++) {
            if (!current || typeof current !== 'object' || Array.isArray(current) || current.error || current.failed === true ||
                current.success === false || current.acknowledged === false ||
                (current.errors !== undefined && (!Array.isArray(current.errors) || current.errors.length)) || current.code !== undefined && current.code !== 'SUC_UPD_00000' ||
                current.writeConcernError || ['writeErrors', 'writeConcernErrors'].some(key =>
                    current[key] !== undefined && (!Array.isArray(current[key]) || current[key].length))) return undefined;
            const result = Object.hasOwn(current, 'result'), data = Object.hasOwn(current, 'data');
            if (result && data) return undefined;
            if (!result && !data) {
                // The managed counter returns these counts after a successful compare-and-set.
                // Native driver compare misses additionally require explicit write acknowledgement.
                const managedChange = !Object.hasOwn(current, 'acknowledged') && current.matchedCount === 1 &&
                    Object.keys(current).every(key => ['matchedCount', 'modifiedCount', 'models', 'message'].includes(key)) &&
                    (!Object.hasOwn(current, 'message') || current.message === SUC_UPD_00000.resultMessage) &&
                    (current.models === undefined || Array.isArray(current.models) && current.models.length === 1);
                if ((current.acknowledged === true || managedChange) && [0, 1].includes(current.matchedCount) &&
                    current.modifiedCount === current.matchedCount && current.upsertedId == null &&
                    (current.upsertedCount === undefined || current.upsertedCount === 0)) return current.matchedCount;
                return undefined;
            }
            current = result ? current.result : current.data;
        }
        return undefined;
    },

    /** Returns the original affirmative row from a generated single insert. Each owner compares its original identity and scope. */
    confirmedGeneratedInsertRow: function (response) {
        const affirmative = value => value && typeof value === 'object' && !Array.isArray(value) &&
            !value.error && value.failed !== true && value.success !== false && value.acknowledged !== false &&
            !value.writeConcernError && ['errors', 'writeErrors', 'writeConcernErrors'].every(key =>
                value[key] === undefined || (Array.isArray(value[key]) && value[key].length === 0));
        if (response?.code === 'SUC_SAVE_00000' && affirmative(response) && !Object.hasOwn(response, 'data') &&
            Object.hasOwn(response, 'result') && affirmative(response.result)) return response.result;
        return undefined;
    },

    /** Checks generated find acknowledgement independently of pagination, row shapes and an owner's exact selection. */
    isAcknowledgedGeneratedFind: function (page) {
        return Boolean(page && typeof page === 'object' && !page.error && page.success !== false &&
            page.failed !== true && page.acknowledged !== false &&
            !(Object.hasOwn(page, 'data') && Object.hasOwn(page, 'result')) &&
            (page.code === undefined || page.code === 'SUC_FIND_00000') &&
            (page.errors === undefined || Array.isArray(page.errors) && page.errors.length === 0));
    },

    /** Reads one confirmed generated find page, retaining legacy array and data wrappers for in-process consumers. */
    confirmedGeneratedFindRows: function (response) {
        const page = response?.result === undefined && response?.data !== undefined ? response.data : response;
        const rows = Array.isArray(page) ? page : page?.result;
        if (!module.exports.isAcknowledgedGeneratedFind(response) || !module.exports.isAcknowledgedGeneratedFind(page) ||
            !Array.isArray(rows)) throw new Error('Generated find read was not confirmed');
        return rows;
    },

    /**
     * Checks that an uncached generated find acknowledged a complete, bounded set of uniquely coded records.
     * Use this for owners that must distinguish confirmed absence from an incomplete read in one page.
     * @param {Object} response Generated find receipt.
     * @param {number} maximum Largest admitted result set.
     * @returns {boolean} Whether the returned set can be checked against the owner's query.
     */
    isCompleteGeneratedFind: function (response, maximum) {
        if (!Number.isSafeInteger(maximum) || maximum < 0 || response?.code !== 'SUC_FIND_00000' ||
            !module.exports.isAcknowledgedGeneratedFind(response)) return false;
        const rows = response.result;
        if (!Array.isArray(rows) || rows.length > maximum ||
            (response.count !== undefined && response.count !== rows.length) ||
            (response.total !== undefined && response.total !== rows.length) ||
            (response.totalCount !== undefined && response.totalCount !== rows.length)) return false;
        const codes = new Set();
        for (const row of rows) {
            if (typeof row?.code !== 'string' || !row.code || codes.has(row.code)) return false;
            codes.add(row.code);
        }
        return true;
    },

    /**
     * Reads every row matching an owner's fixed scalar selector through a generated service.
     * @param {Object} service Generated service exposing get.
     * @param {Object} request Original tenant, caller and exact query.
     * @param {number} pageSize Positive per-read bound.
     * @param {number} [maximum] Optional maximum cardinality for an owner operation.
     * @returns {Promise<Object[]>} Complete scoped records in deterministic code order.
     * @throws {Error} On failed, ambiguous, duplicate, incomplete or foreign results.
     */
    readScopedGeneratedRows: async function (service, request, pageSize, maximum) {
        if (!request?.tenant || request.query?.tenant !== request.tenant) throw new Error('Invalid scoped record read');
        return module.exports.readPartitionedGeneratedRows(service, request, pageSize, maximum);
    },

    /**
     * Reads every row from an owner's routed tenant partition against one fixed scalar query.
     * Each row must match every queried field. A stored tenant, when present, must match the
     * routed tenant. Owners whose records require a stored tenant use readScopedGeneratedRows.
     * @returns {Promise<Object[]>} Complete, uniquely coded rows in stable code order.
     */
    readPartitionedGeneratedRows: async function (service, request, pageSize, maximum) {
        const selector = request?.query;
        if (typeof service?.get !== 'function' || typeof request?.tenant !== 'string' || !request.tenant.trim() ||
            !selector || typeof selector !== 'object' || Array.isArray(selector) ||
            (selector.tenant !== undefined && selector.tenant !== request.tenant) ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant) ||
            Object.values(request.query).some(value => !['string', 'number', 'boolean'].includes(typeof value)) ||
            !Number.isSafeInteger(pageSize) || pageSize < 1 ||
            (maximum !== undefined && (!Number.isSafeInteger(maximum) || maximum < 0)))
            throw new Error('Invalid scoped record read');
        const query = { ...request.query }, items = [], seen = new Set();
        let total;
        for (let pageNumber = 1; ; pageNumber++) {
            const response = await service.get({ ...request, query: { ...query },
                searchOptions: { pageNumber, pageSize, sort: { code: 1 } } });
            const rows = Array.isArray(response) ? response : response?.result;
            const count = response?.count ?? response?.total ?? response?.totalCount;
            if (!Array.isArray(rows) || rows.length > pageSize || !module.exports.isAcknowledgedGeneratedFind(response) ||
                (response?.count !== undefined && response.count !== count) ||
                (response?.total !== undefined && response.total !== count) ||
                (response?.totalCount !== undefined && response.totalCount !== count) ||
                (count !== undefined && (!Number.isSafeInteger(count) || count < 0)) ||
                (pageNumber > 1 && count !== total) || (count !== undefined && items.length + rows.length > count))
                throw new Error('Scoped record page is incomplete');
            total = count;
            if (maximum !== undefined && (total > maximum || items.length + rows.length > maximum))
                throw new Error('Scoped record limit exceeded');
            for (const row of rows) {
                if (!row || typeof row.code !== 'string' || !row.code || seen.has(row.code) ||
                    (row.tenant !== undefined && row.tenant !== request.tenant) ||
                    Object.entries(query).some(([key, value]) => row[key] !== value))
                    throw new Error('Scoped record does not match its selection');
                seen.add(row.code);
                items.push(row);
            }
            if (total === items.length || (total === undefined && rows.length < pageSize)) return items;
            if (rows.length < pageSize) throw new Error('Scoped record page is incomplete');
        }
    },


    /**

     * Validates object rules.

     *

     * @param {*} value Method input.

     * @returns {*} Method result.

     */

    isObject: function (value) {
        return Object.prototype.toString.call(value) == "[object Object]";
    },

    /**

     * Validates array rules.

     *

     * @param {*} value Method input.

     * @returns {*} Method result.

     */

    isArray: function (value) {
        return value instanceof Array;
    },

    /**

     * Validates blank array rules.

     *

     * @param {*} value Method input.

     * @returns {*} Method result.

     */

    isBlankArray: function (value) {
        return (value instanceof Array && !value[0]);
    },

    /**

     * Validates array of object rules.

     *

     * @param {*} value Method input.

     * @returns {*} Method result.

     */

    isArrayOfObject: function (value) {
        return this.isArray(value) && this.isObject(value[0]) && !this.isObjectId(value[0]);
    },

    /**

     * Validates object id rules.

     *

     * @param {*} value Method input.

     * @returns {*} Method result.

     */

    isObjectId: function (value) {
        return (this.isObject(value) && ['ObjectID', 'ObjectId'].includes(value._bsontype));
    },

    /**

     * Updates model name information.

     *

     * @param {*} modelName Method input.

     * @returns {*} Method result.

     */

    createModelName: function (modelName) {
        var name = modelName.toUpperCaseFirstChar() + 'Model';
        return name;
    },

    /**

     * Retrieves model name information.

     *

     * @param {*} modelName Method input.

     * @returns {*} Method result.

     */

    getModelName: function (modelName) {
        var name = modelName.toUpperCaseFirstChar().replace("Model", "");
        return name;
    },
};
