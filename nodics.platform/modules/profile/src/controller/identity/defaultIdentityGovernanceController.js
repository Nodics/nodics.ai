/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/controller/identity/DefaultIdentityGovernanceController
 * @description Maps permissioned identity migration and credential rotation HTTP requests to the layered governance service.
 * @layer controller
 * @owner profile
 * @override Later project modules may replace request mapping while preserving operation names and credential redaction.
 */
module.exports = {
    /** Maps a private, uncached full-access adoption review through the existing migration owner. */
    previewPlatformAdministrator: function (request, callback) {
        SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
        request.httpResponse?.setHeader?.("Cache-Control", "no-store");
        return this.invoke("previewPlatformAdministrator", request, callback);
    },
    /** Maps only the reviewed exact-account adoption command; no client authority fields are accepted. */
    applyPlatformAdministrator: function (request, callback) {
        SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
        request.httpResponse?.setHeader?.("Cache-Control", "no-store");
        return this.invoke("applyPlatformAdministrator", request, callback);
    },
    /**
     * Maps the empty assessment command to the read-only migration owner.
     * @param {Object} request Authenticated Profile request.
     * @param {Function} [callback] Optional Nodics completion callback.
     * @returns {Promise<Object>|undefined} Redacted inventory assessment or callback delivery.
     */
    assessIdentities: function (request, callback) {
        request.httpResponse?.setHeader?.("Cache-Control", "no-store");
        return this.invoke("assessIdentities", request, callback);
    },
    /** Maps explicit read-only bootstrap review without migration apply or qualification authority. @param {Object} request Human review command. @param {Function} [callback] Completion callback. @returns {Promise<Object>|undefined} Redacted evidence. */
    reviewBootstrapIdentities: function (request, callback) {
        request.httpResponse?.setHeader?.("Cache-Control", "no-store");
        return this.invoke("reviewBootstrapIdentities", request, callback);
    },
    /** Invokes a governance operation with the normalized request body. */
    invoke: function (operation, request, callback) {
        request.identityMigration =
            (request.httpRequest && request.httpRequest.body) ||
            request.identityMigration ||
            {};
        let promise =
            SERVICE.DefaultIdentityGovernanceMigrationService[operation](
                request,
            );
        if (callback)
            return promise.then(result => callback(null, result), callback);
        else return promise;
    },
    /** Returns a non-mutating identity migration preview. */
    previewMigration: function (request, callback) {
        return this.invoke("previewMigration", request, callback);
    },
    /** Applies the previewed versioned identity migration. */
    applyMigration: function (request, callback) {
        return this.invoke("applyReviewedMigration", request, callback);
    },
    /** Rolls back only the audited migration change set. */
    rollbackMigration: function (request, callback) {
        return this.invoke("rollbackReviewedMigration", request, callback);
    },
    /** Delegates exact reviewed structural recovery without accepting a replacement plan. */
    recoverMigration: function (request, callback) {
        request.httpResponse?.setHeader?.("Cache-Control", "no-store");
        return this.invoke("recoverReviewedMigration", request, callback);
    },
    /** Maps a fixed read-only audit inspection; never resumes or clears an operation. @param {Object} request Reviewed human operator context. @param {Function} [callback] Nodics completion callback. @returns {Promise<Object>|undefined} Redacted evidence or callback delivery. */
    inspectMigration: function (request, callback) {
        request.httpResponse?.setHeader?.("Cache-Control", "no-store");
        return this.invoke("inspectReviewedMigration", request, callback);
    },
    /** Updates only reviewed service scopes, with private request logging and no credential rotation. */
    updateServiceScopes: function (request, callback) {
        SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
        request.httpResponse?.setHeader?.("Cache-Control", "no-store");
        return this.invoke("updateServiceScopes", request, callback);
    },
    /** Changes the original native administrator's own password and returns no credential material. */
    changeAdministratorPassword: function (request, callback) {
        request.httpResponse?.setHeader?.("Cache-Control", "no-store");
        const promise = SERVICE.DefaultAdministratorPasswordChangeService.changePassword(request).then(result => ({
            metadata: { rawResponse: true },
            data: { code: "SUC_SYS_00000", result },
        }));
        return callback ? promise.then(result => callback(null, result), callback) : promise;
    },
    /** Replaces a service credential with a client-generated secret. */
    rotateServiceKey: function (request, callback) {
        return this.invoke("rotateServiceKey", request, callback);
    },
};
