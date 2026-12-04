/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module engagementCore/src/utils/utils
 * @description Provides bounded, side-effect-free Engagement Core value helpers shared by replaceable services.
 * @layer module
 * @owner engagementCore
 * @override Later modules may override business services; shared sanitization invariants must not be weakened.
 */
module.exports = {
    /** Returns a non-empty trimmed string or an empty value. */
    normalizeString: function (value) {
        return value === undefined || value === null ? '' : String(value).trim();
    },
    /** Returns a bounded numeric confidence between zero and one. */
    normalizeConfidence: function (value) {
        let number = Number(value);
        return Number.isFinite(number) ? Math.max(0, Math.min(1, number)) : 0;
    },
    /** Returns the signed identity admitted by the customer submission API. */
    customerOwnerId: function (request) {
        return this.resolvePrincipalId(request, false);
    },
    /** Produces a stable owner identity without storing an authentication payload. */
    resolvePrincipalId: function (request, includeLoginId = true) {
        const auth = request?.authData || {};
        return this.normalizeString(auth.principalId || auth.customerCode || auth.code || (includeLoginId ? auth.loginId : undefined));
    },
    /** Advances only the exact nonnegative persisted revision acknowledged by the command. */
    nextRevision: function (stored, expected, code) {
        const revision = Number(stored ?? 0);
        const validExpected = typeof expected === 'number' || (typeof expected === 'string' && expected.trim() !== '');
        if (!validExpected || !Number.isSafeInteger(revision) || revision < 0 ||
            revision >= Number.MAX_SAFE_INTEGER || Number(expected) !== revision)
            throw Object.assign(new Error('revision conflict'), { code });
        return revision + 1;
    },
    /** Accepts current generated receipts and unnumbered direct adapter responses. */
    acknowledged: function (response, code) {
        return Boolean(response && typeof response === 'object' && response.success !== false &&
            response.acknowledged !== false && !response.error &&
            (response.errors === undefined || (Array.isArray(response.errors) && !response.errors.length)) &&
            (code === undefined || response.code === undefined || response.code === code));
    },
    /** Confirms the requested page before exposing or using the rows in domain decisions. */
    readRecords: function (response, criteria, limit, errorCode, page = 1) {
        const rows = response?.result;
        const count = response?.count;
        if (!this.acknowledged(response, 'SUC_FIND_00000') || !Array.isArray(rows) ||
            rows.length > limit || (count !== undefined && (!Number.isSafeInteger(count) || count < 0 ||
                rows.length !== Math.min(limit, Math.max(0, count - (page - 1) * limit)) || (criteria.code !== undefined && count > 1))) ||
            new Set(rows.map(row => row?.code)).size !== rows.length ||
            rows.some(row => !row || typeof row.code !== 'string' || !row.code ||
                !Object.entries(criteria).every(([key, expected]) => {
                    if (expected === undefined || (expected !== null && typeof expected === 'object') || key.startsWith('$')) return true;
                    const actual = key.split('.').reduce((value, field) => value?.[field], row);
                    return expected === null ? actual == null : actual === expected;
                })))
            throw Object.assign(new Error('Engagement read evidence unavailable'), { code: errorCode });
        return rows;
    },
    /** Confirms the original model identity and owner coordinates after a generated save. */
    savedRecord: function (response, model, errorCode) {
        const wrapped = response && Object.hasOwn(response, 'result');
        const row = wrapped ? response.result : response;
        const fields = ['tenant', 'code', 'ownerId', 'reviewCode', 'status', 'revision', 'targetType', 'targetCode'];
        if (!this.acknowledged(response, wrapped ? 'SUC_SAVE_00000' : undefined) || !this.acknowledged(row) ||
            !fields.every(key => model[key] === undefined || row[key] === model[key]))
            throw Object.assign(new Error('Engagement save evidence unavailable'), { code: errorCode });
        return row;
    },
    /** Projects the saved owner snapshot only after its conditional update changed one existing row. */
    updatedRecord: function (response, conflictCode, expected = {}) {
        const wrapped = response && Object.hasOwn(response, 'result');
        const result = wrapped ? response.result : response;
        const [row] = Array.isArray(result?.models) ? result.models : [];
        const matched = result?.matchedCount ?? result?.n;
        if (!this.acknowledged(response, 'SUC_UPD_00000') || !this.acknowledged(result, 'SUC_UPD_00000') ||
            (matched !== undefined && matched !== 1) || (result.modifiedCount ?? result.nModified ?? result.n) !== 1 ||
            result.models?.length !== 1 || !row || !Object.entries(expected).every(([key, value]) => row[key] === value))
            throw Object.assign(new Error('revision conflict'), { code: conflictCode });
        return row;
    },
    /** Produces an ISO timestamp through an injectable clock. */
    now: function (request) {
        let clock = request && request.clock;
        return (clock && clock.now ? clock.now() : new Date()).toISOString();
    }
};
