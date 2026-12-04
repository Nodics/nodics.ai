/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module nodics.foundation/modules/nToken/src/service/pipelines/defaultGenerateTokenPipelineService
 * @description Implements nToken default generate token pipeline service business behavior and extension logic.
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
        if (!request.model.key || !request.model.ops) {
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
        const config = CONFIG.get('token', request.tenant);
        const type = request.model.type;
        const policy = config && Object.hasOwn(config, type) ? config[type] : undefined;
        const configured = policy?.attemptLimit === undefined ? config?.TOKEN?.attemptLimit : policy.attemptLimit;
        const limit = request.model.limit === undefined ? configured : request.model.limit;
        if (!Number.isSafeInteger(configured) || configured < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > configured) {
            return process.error(request, response, new CLASSES.NodicsError('ERR_TKN_00003', 'Invalid token attempt limit'));
        }
        request.model.limit = limit;
        process.nextSuccess(request, response);
    },
    /**
     * Validates existing token rules.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @param {*} process Method input.
     * @returns {*} Method result.
     */
    checkExistingToken: async function (request, response, process) {
        this.LOG.debug('Checking existing token');
        const { tenant, authData, model } = request;
        const { key, ops, type } = model;
        if (!tenant || (authData?.tenant !== undefined && authData.tenant !== tenant) ||
            typeof type !== 'string' || !type) {
            return process.error(request, response, new CLASSES.NodicsError('ERR_TKN_00003'));
        }
        const query = { ...request.query, key, ops, type, active: true };
        const searchOptions = { ...request.searchOptions, pageSize: 1, pageNumber: 1, sort: { expireAt: -1 } };
        let stopped;
        try {
            const result = await request.tokenService.get({ ...request, query, searchOptions,
                options: { ...request.options, recursive: false, skipItemCache: true } });
            const rows = result?.result;
            if (result?.code !== 'SUC_FIND_00000' || !UTILS.isAcknowledgedGeneratedFind(result) ||
                !Array.isArray(rows) || rows.length > 1 || result.count !== rows.length ||
                (result.total !== undefined && result.total !== result.count)) {
                throw new CLASSES.NodicsError('ERR_TKN_00002');
            }
            if (rows.length) {
                const row = rows[0];
                const expires = row?.expireAt instanceof Date ? row.expireAt.getTime() :
                    typeof row?.expireAt === 'string' ? Date.parse(row.expireAt) : NaN;
                if (!Number.isFinite(expires) || row.active !== true || row.type !== type || row.key !== key || row.ops !== ops ||
                    (row.tenant !== undefined && row.tenant !== tenant)) {
                    throw new CLASSES.NodicsError('ERR_TKN_00002');
                }
                if (expires > Date.now()) stopped = { code: result.code, cache: result.cache || 'item mis', result: row };
            }
        } catch (error) {
            return process.error(request, response, new CLASSES.NodicsError(error, null, 'ERR_TKN_00000'));
        }
        return stopped ? process.stop(request, response, stopped) : process.nextSuccess(request, response);
    },

    /**

     * Executes generate new token behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    generateNewToken: async function (request, response, process) {
        this.LOG.debug('Generating new Token');
        const { tenant, authData, model } = request;
        if (!tenant || (authData?.tenant !== undefined && authData.tenant !== tenant) ||
            !model?.key || !model.ops || !model.type) {
            return process.error(request, response, new CLASSES.NodicsError('ERR_TKN_00003'));
        }
        let receipt;
        try {
            receipt = await request.tokenService.save(_.merge({}, request));
            const row = receipt?.result;
            const expires = row?.expireAt instanceof Date ? row.expireAt.getTime() :
                typeof row?.expireAt === 'string' ? Date.parse(row.expireAt) : NaN;
            if (!['SUC_SAVE_00000', 'SUC_SYS_00000'].includes(receipt?.code) ||
                receipt.error || receipt.success === false || receipt.failed === true || receipt.acknowledged === false ||
                (receipt.errors !== undefined && (!Array.isArray(receipt.errors) || receipt.errors.length)) ||
                !row?._id || row.active !== true || row.type !== model.type || row.key !== model.key || row.ops !== model.ops ||
                (row.tenant !== undefined && row.tenant !== tenant) ||
                (request.query?.enterpriseCode !== undefined && row.enterpriseCode !== request.query.enterpriseCode) ||
                typeof row.value !== 'string' || !row.value || !Number.isFinite(expires) || expires <= Date.now() ||
                !Number.isSafeInteger(row.limit) || row.limit < 1 || (model.limit !== undefined && row.limit !== model.limit) ||
                (model.singleUseToken !== undefined && row.singleUseToken !== model.singleUseToken)) {
                throw new CLASSES.NodicsError('ERR_TKN_00002');
            }
        } catch (error) {
            return process.error(request, response, new CLASSES.NodicsError(error, null, 'ERR_TKN_00000'));
        }
        response.success = { code: receipt.code, cache: receipt.cache || 'item mis', result: receipt.result };
        return process.nextSuccess(request, response);
    }
};