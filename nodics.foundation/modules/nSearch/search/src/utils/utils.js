/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSearch/search/src/utils/utils
 * @description Checks routed Search document changes before cache invalidation or event delivery.
 * @layer module
 * @owner search
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /** Pins shared post-operation effects to the original routed tenant and selected model. */
    searchModelOwnsRequestTenant: function (request) {
        const { tenant, searchModel } = request;
        return typeof tenant === 'string' && !!tenant.trim() && !!searchModel &&
            (searchModel.tntCode === undefined || searchModel.tntCode === tenant) &&
            (request.authData?.tenant === undefined || request.authData.tenant === tenant);
    },
    /** Accept optional HTTP status metadata only when it confirms a completed successful provider operation. */
    searchProviderStatusConfirmed: function (status) {
        return status === undefined || ((Number.isInteger(status) || typeof status === 'string') && /^2[0-9]{2}$/.test(status));
    },
    /** Reject failed or partial wrappers before delegating affirmative evidence to the selected adapter. */
    isSearchReceiptAcknowledged: function (value) {
        return Boolean(value && typeof value === 'object' && !value.error &&
            value.failed !== true && value.success !== false && value.acknowledged !== false &&
            !(typeof value.code === 'string' && value.code.startsWith('ERR_')) &&
            (value.errors === undefined || Array.isArray(value.errors) && value.errors.length === 0));
    },

    /** Returns the one saved document receipt from the Search save pipeline, including supported transport envelopes. */
    searchSingleSaveReceipt: function (response) {
        let value = response;
        for (let depth = 0; depth < 6 && module.exports.isSearchReceiptAcknowledged(value); depth++) {
            if (Array.isArray(value)) {
                const receipt = value.length === 1 && value[0];
                if (module.exports.isSearchReceiptAcknowledged(receipt) && !Array.isArray(receipt) && Object.keys(receipt).length &&
                    (receipt.body === undefined || module.exports.isSearchReceiptAcknowledged(receipt.body))) return receipt;
                break;
            }
            if (value.code !== undefined && value.code !== 'SUC_SRCH_00000') break;
            const keys = ['result', 'body', 'data'].filter(key => Object.hasOwn(value, key));
            if (keys.length !== 1) break;
            value = value[keys[0]];
        }
        return undefined;
    },
    /** Confirms one provider operation after the generated refresh or withdrawal pipeline resolves. */
    searchIndexOperationConfirmed: function (request, response, operation) {
        const model = request.searchModel;
        if (!module.exports.searchModelOwnsRequestTenant(request) || typeof model.indexOperationConfirmed !== 'function') return false;
        const confirmed = value => !Array.isArray(value) && module.exports.isSearchReceiptAcknowledged(value);
        const page = response?.data ?? response;
        const receipt = page?.result;
        return Boolean(confirmed(response) && !(Object.hasOwn(response, 'data') && Object.hasOwn(response, 'result')) &&
            confirmed(page) && page.code === 'SUC_SRCH_00000' &&
            confirmed(receipt) && (receipt.body === undefined || confirmed(receipt.body)) &&
            model.indexOperationConfirmed(operation, receipt) === true);
    },
    /** Checks tenant ownership and the selected model’s receipt. Existing generic save adapters can still invalidate on a successful result. */
    searchDocumentChangeConfirmed: function (request, response, operation, requireComplete = false, expectedId) {
        const { tenant, searchModel } = request;
        const success = response.success;
        const receipt = success?.result;
        if (typeof tenant !== 'string' || !tenant.trim() || !searchModel ||
            (searchModel.tntCode != null && searchModel.tntCode !== tenant) ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== tenant) ||
            (success?.code !== undefined && success.code !== 'SUC_SRCH_00000') ||
            !module.exports.isSearchReceiptAcknowledged(success) || !module.exports.isSearchReceiptAcknowledged(receipt) ||
            (receipt.body !== undefined && !module.exports.isSearchReceiptAcknowledged(receipt.body))) return false;
        if (typeof searchModel.documentChangeConfirmed === 'function') {
            return searchModel.documentChangeConfirmed(operation, receipt, requireComplete, expectedId) === true;
        }
        if (expectedId !== undefined) return false;
        return success.success === true || (operation === 'save' && !requireComplete && success.code === 'SUC_SRCH_00000');
    },

};
