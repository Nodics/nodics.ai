/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('node:assert');
/**
 * @module service/status/DefaultStatusService
 * @description Loads and serves Nodics status/error definitions from active
 * module hierarchy. It validates each status definition and provides runtime
 * lookup for consistent error and success response messages.
 * @layer service
 * @owner nService
 * @override Project modules may override status definitions through layered
 * `statusDefinitions.js` files or override this service for alternate response
 * catalog governance.
 *
 * @property {Object} statusMap Effective status definition registry.
 */
module.exports = {

    statusMap: {},

    /**
     * Checks a selected or runtime-registered definition before it can enter the response catalogue.
     * @param {string} errorCode Status identifier emitted by a Nodics owner.
     * @param {Object} status HTTP response metadata and optional localization contract.
     * @throws {AssertionError} When a required status field is malformed.
     */
    validateStatus: function (errorCode, status) {
        assert.ok(typeof errorCode === 'string' && errorCode.trim(), 'Invalid status definition key');
        const code = status?.code;
        assert.ok((typeof code === 'number' || typeof code === 'string' && /^\d{3}$/.test(code)) &&
            Number.isInteger(Number(code)) && Number(code) >= 100 && Number(code) <= 599,
            'Invalid response code for: ' + errorCode);
        assert.ok(typeof status.message === 'string' && status.message.trim(), 'Invalid error message for: ' + errorCode);
        if (errorCode.startsWith('RSN_')) assert.strictEqual(status.type, 'reason', 'Invalid reason type for: ' + errorCode);
        if (status.messageKey !== undefined) {
            assert.ok(/^[a-z][a-z0-9._-]*$/.test(status.messageKey), 'Invalid localization message key for: ' + errorCode);
            assert.ok(Array.isArray(status.parameters), 'Localization parameters must be an array for: ' + errorCode);
            assert.ok(['PUBLIC', 'AUTHENTICATED', 'OPERATOR', 'INTERNAL'].includes(status.exposure), 'Invalid localization exposure for: ' + errorCode);
        }
    },

    /**
     * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            try {
                this.loadStatusDefinitions();
                resolve(true);
            } catch (error) {
                reject(error);
            }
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
     * Loads layered status definitions into the runtime status map.
     *
     * @returns {undefined}
     * @sideEffects Replaces the selected statuses after all source definitions pass validation.
     * @throws {AssertionError} When a status code or message is missing.
     */
    loadStatusDefinitions: function () {
        const selected = SERVICE.DefaultFilesLoaderService.loadFiles('/src/utils/statusDefinitions.js');
        for (const [code, status] of Object.entries(selected)) this.validateStatus(code, status);
        const next = Object.assign(Object.create(null), this.statusMap);
        for (const code of this.loadedStatusCodes || []) delete next[code];
        Object.assign(next, selected);
        this.statusMap = next;
        this.loadedStatusCodes = new Set(Object.keys(selected));
    },

    /**
     * Updates one runtime status definition.
     *
     * @param {string} errorCode Status/error code.
     * @param {Object} status Status definition.
     * @returns {undefined}
     */
    updateStatus: function (errorCode, status) {
        this.validateStatus(errorCode, status);
        Object.defineProperty(this.statusMap, errorCode, {
            value: status, enumerable: true, writable: true, configurable: true
        });
        this.loadedStatusCodes?.delete(errorCode);
    },

    /**
     * Retrieves one runtime status definition.
     *
     * @param {string} errorCode Status/error code.
     * @returns {Object} Status definition.
     * @throws {CLASSES.NodicsError} When the code is unknown.
     */
    get: function (errorCode) {
        if (Object.hasOwn(this.statusMap, errorCode)) {
            return this.statusMap[errorCode];
        } else {
            throw new CLASSES.NodicsError('ERR_SYS_00000', 'Invalid error code: ' + errorCode);
        }
    },
};
