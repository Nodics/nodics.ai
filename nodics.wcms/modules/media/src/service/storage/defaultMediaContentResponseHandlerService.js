/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const mediaPolicy = require('../../utils/utils');

/**
 * @module nodics.wcms/media/src/service/storage/defaultMediaContentResponseHandlerService
 * @description Sends media-authorized binary content inline or as a download
 * without exposing provider paths to callers.
 * @layer service
 * @owner media
 * @override Projects may customize headers or streaming behavior while
 * preserving media delivery authorization.
 */
module.exports = {

    /** Initializes the media content response handler. */
    init: function () {
        return Promise.resolve(true);
    },

    /** Finalizes the media content response handler. */
    postInit: function () {
        return Promise.resolve(true);
    },

    /**
     * Sends authorized media content.
     *
     * @param {Object} request Express request.
     * @param {Object} response Express response.
     * @param {Object} success Delivery descriptor.
     * @returns {void}
     */
    handleSuccess: function (request, response, success) {
        if (success.mimeType && response.type) response.type(success.mimeType);
        if (success.cacheControl && response.set) response.set('Cache-Control', success.cacheControl);
        this.applyResponseHeaders(response, success.responseHeaders);
        if (Buffer.isBuffer(success.buffer)) {
            if (response.set) response.set('Content-Disposition', mediaPolicy.mediaContentDisposition(success) +
                '; filename="' + this.safeHeaderFileName(success.fileName) + '"');
            return response.send(success.buffer);
        }
        if (this.isAttachment(success) && typeof response.download === 'function') {
            return response.download(
                success.filePath,
                this.safeHeaderFileName(success.fileName),
                this.handleTransferCallback(request, response)
            );
        }
        if (success.contentDisposition && response.set) {
            response.set('Content-Disposition', success.contentDisposition + '; filename="' + this.safeHeaderFileName(success.fileName) + '"');
        }
        response.sendFile(success.filePath, this.handleTransferCallback(request, response));
    },

    /**
     * Applies media-owned delivery headers after access validation.
     *
     * @param {Object} response Express response.
     * @param {Object} headers Header map.
     * @returns {void}
     */
    applyResponseHeaders: function (response, headers) {
        if (!headers || !response || typeof response.set !== 'function') return;
        Object.keys(headers).forEach(headerName => {
            let value = headers[headerName];
            if (value !== undefined && value !== null && value !== false) {
                response.set(headerName, String(value));
            }
        });
    },

    /**
     * Resolves whether the media response should be delivered as an attachment.
     *
     * @param {Object} success Delivery descriptor.
     * @returns {boolean} True when the response is a download.
     */
    isAttachment: function (success) {
        return String(success && success.contentDisposition || '').toLowerCase() === 'attachment';
    },

    /**
     * Builds an Express transfer callback that converts send/download failures
     * into a bounded JSON response instead of leaving the request open.
     *
     * @param {Object} request Express request.
     * @param {Object} response Express response.
     * @returns {Function} Express file-transfer callback.
     */
    handleTransferCallback: function (request, response) {
        return (error) => {
            if (!error) return;
            if (response.headersSent) {
                if (this.LOG && this.LOG.error) this.LOG.error(this.normalizeError(error));
                return;
            }
            this.handleError(request, response, error);
        };
    },

    /**
     * Sends media delivery errors as JSON.
     *
     * @param {Object} request Express request.
     * @param {Object} response Express response.
     * @param {Object} error Delivery error.
     * @returns {void}
     */
    handleError: function (request, response, error) {
        let normalizedError = this.normalizeError(error);
        const safe = this.publicError(normalizedError);
        if (this.LOG && this.LOG.error) this.LOG.error(safe);
        response.status(this.resolveHttpStatus(safe.responseCode));
        response.json(safe);
    },

    /**
     * Normalizes media delivery errors without preserving circular internals.
     *
     * @param {Object|Error|string} error Delivery error.
     * @returns {Object} Nodics-compatible error object.
     */
    normalizeError: function (error) {
        if (typeof CLASSES !== 'undefined' && CLASSES && CLASSES.NodicsError && typeof CLASSES.NodicsError.ensure === 'function') {
            return CLASSES.NodicsError.ensure(error);
        }
        if (typeof CLASSES !== 'undefined' && CLASSES && CLASSES.NodicsError && !(error instanceof CLASSES.NodicsError)) {
            return new CLASSES.NodicsError(error);
        }
        return error || {};
    },

    /**
     * Builds the public JSON error envelope for media binary routes.
     *
     * @param {Object} error Normalized error.
     * @returns {Object} Safe public error response.
     */
    publicError: function (error) {
        const receipt = mediaPolicy.mediaFailureEvidence(error, 'ERR_MED_00012', 'Media content request failed');
        const safe = {
            responseCode: String(this.resolveHttpStatus(error.responseCode)),
            code: receipt.failureCode,
            name: 'NodicsError',
            message: this.safeErrorMessage(error, receipt.failureMessage)
        };
        if (typeof SERVICE !== 'undefined' && typeof SERVICE.DefaultJsonResponseHandlerService?.publicError === 'function') {
            return SERVICE.DefaultJsonResponseHandlerService.publicError(safe);
        }
        return safe;
    },

    /**
     * Resolves a valid HTTP status code from a Nodics response code.
     *
     * @param {string|number} value Response code.
     * @returns {number} HTTP status code.
     */
    resolveHttpStatus: function (value) {
        let status = Number(value);
        if (!Number.isInteger(status) || status < 100 || status > 599) return 500;
        return status;
    },

    /**
     * Resolves a bounded fallback error message.
     *
     * @param {Object} error Error object.
     * @returns {string} Safe error message.
     */
    safeErrorMessage: function (error, projectedMessage) {
        if (error?.code === 'ERR_MED_00012' && Number(error.responseCode) === 401) {
            return 'Private media delivery requires an authenticated principal';
        }
        return projectedMessage || mediaPolicy.mediaFailureEvidence(error, 'ERR_MED_00012', 'Media content request failed').failureMessage;
    },

    /**
     * Sanitizes a filename for response header use.
     *
     * @param {string} value Filename.
     * @returns {string} Safe header filename.
     */
    safeHeaderFileName: function (value) {
        return String(value || 'media').replace(/["\r\n\\]/g, '-');
    }
};
