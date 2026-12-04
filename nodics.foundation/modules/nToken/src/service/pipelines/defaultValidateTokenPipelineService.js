/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nToken/src/service/pipelines/defaultValidateTokenPipelineService
 * @description Implements nToken default validate token pipeline service business behavior and extension logic.
 * @layer service
 * @owner token
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /**
     * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * This function is used to finalize entity loader process. If there is any functionalities, required to be executed after entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**

     * Validates request rules.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    validateRequest: function (request, response, process) {
        this.LOG.debug('Validating Token generation request');
        process.nextSuccess(request, response);
    },
    /**
     * Validates mandate values rules.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @param {*} process Method input.
     * @returns {*} Method result.
     */
    validateMandateValues: function (request, response, process) {
        this.LOG.debug('Validating Token generation mandate values');
        if (!request.model.key || !request.model.ops || !request.model.value) {
            process.error(request, response, new CLASSES.NodicsError('ERR_TKN_00003', 'Invalid request, please validate'));
        } else {
            process.nextSuccess(request, response);
        }
    },
    /**
     * Builds query data.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @param {*} process Method input.
     * @returns {*} Method result.
     */
    buildQuery: function (request, response, process) {
        this.LOG.debug('Building Token generation query');
        process.nextSuccess(request, response);
    },
    /**
     * Validates token rules.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @param {*} process Method input.
     * @returns {*} Method result.
     */
    validateToken: async function (request, response, process) {
        const { tenant, authData, tokenService } = request;
        const { key, ops, value } = request.model;
        const type = request.model.type ?? request.query?.type;
        if (!tenant || (authData?.tenant !== undefined && authData.tenant !== tenant) ||
            (type !== undefined && (typeof type !== 'string' || !type))) {
            return process.error(request, response, new CLASSES.NodicsError('ERR_TKN_00003'));
        }
        const lookup = { ...request, options: { ...request.options, recursive: false, skipItemCache: true }, query: { ...request.query, key, ops, active: true },
            searchOptions: { ...request.searchOptions, pageSize: 2, pageNumber: 1, sort: { expireAt: -1 } } };
        if (type !== undefined) lookup.query.type = type;
        let prior;
        try {
            for (;;) {
                const result = await tokenService.get(lookup);
                const row = result?.result?.[0];
                if (result?.code !== 'SUC_FIND_00000' || !UTILS.isAcknowledgedGeneratedFind(result) ||
                    (result.total !== undefined && result.total !== result.count) ||
                    result?.count !== 1 || !Array.isArray(result.result) || result.result.length !== 1 ||
                    !row?._id || row.active !== true || row.key !== key || row.ops !== ops ||
                    (type !== undefined && row.type !== type) ||
                    (row.tenant !== undefined && row.tenant !== tenant) ||
                    !Number.isSafeInteger(row.limit) || row.limit < 1 ||
                    typeof row.value !== 'string' || !row.value ||
                    (row.singleUseToken !== undefined && typeof row.singleUseToken !== 'boolean')) {
                    throw new CLASSES.NodicsError('ERR_TKN_00002');
                }
                if (prior && (String(row._id) !== prior.id || row.limit >= prior.limit)) {
                    throw new CLASSES.NodicsError('ERR_TKN_00002');
                }
                const expires = row.expireAt instanceof Date ? row.expireAt.getTime() :
                    typeof row.expireAt === 'string' ? Date.parse(row.expireAt) : NaN;
                if (!Number.isFinite(expires)) throw new CLASSES.NodicsError('ERR_TKN_00002');
                const expired = expires <= Date.now();
                const correct = row.value === String(value);
                if (expired || !correct || row.singleUseToken) {
                    const remaining = !expired && !correct ? row.limit - 1 : row.limit;
                    const query = { ...lookup.query, _id: row._id, limit: row.limit, expireAt: row.expireAt };
                    const receipt = await tokenService.update({ tenant, authData, query,
                        model: { active: !expired && !correct && remaining > 0, limit: remaining },
                        options: { upsert: false, recursive: false } });
                    const update = receipt?.result;
                    if (receipt?.code !== 'SUC_UPD_00000' || receipt.error || receipt.success === false || receipt.failed === true ||
                        receipt.acknowledged === false || (receipt.errors !== undefined && (!Array.isArray(receipt.errors) || receipt.errors.length)) || update?.acknowledged !== true ||
                        ![0, 1].includes(update.modifiedCount) || update.matchedCount !== update.modifiedCount) {
                        throw new CLASSES.NodicsError('ERR_TKN_00002');
                    }
                    if (update.modifiedCount === 0) {
                        prior = { id: String(row._id), limit: row.limit };
                        continue;
                    }
                }
                if (expired || expires <= Date.now()) throw new CLASSES.NodicsError('ERR_TKN_00001');
                if (!correct) throw new CLASSES.NodicsError('ERR_TKN_00003');
                response.success = { code: 'SUC_TKN_00001' };
                break;
            }
        } catch (error) {
            const failure = error instanceof CLASSES.NodicsError ? error : new CLASSES.NodicsError(error, null, 'ERR_TKN_00000');
            return process.error(request, response, failure);
        }
        return process.nextSuccess(request, response);
    },
    /**
     * Processes sucess end behavior.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @param {*} process Method input.
     * @returns {*} Method result.
     */
    handleSucessEnd: function (request, response, process) {
        this.LOG.debug('Request has been processed successfully');
        process.resolve(response.success);
    },
    /**
     * Processes error end behavior.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @param {*} process Method input.
     * @returns {*} Method result.
     */
    handleErrorEnd: function (request, response, process) {
        this.LOG.error('Request has been processed and got errors');
        process.reject(response.error);
    }
};