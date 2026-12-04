/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/controller/customer/defaultCustomerBrowserSignupAdmissionController
 * @description Maps private native administration to Profile signup admission.
 * @owner profile @layer controller
 * @override A later active module can extend DefaultCustomerBrowserSignupAdmissionController through the controller loader using the same artifact name.
 */
module.exports = {
  /**
   * Reads the current browser signup admission selected by the native administrator.
   * @param {Object} request Private route request with application and Enterprise codes in the body.
   * @param {Function} [callback] Optional Node-style completion callback.
   * @returns {Promise<Object>|undefined} Admission response when no callback is supplied.
   */
  inspect: function (request, callback) {
    return this.invoke("inspect", request, callback);
  },

  /**
   * Submits a revision-checked browser signup admission change to Profile.
   * @param {Object} request Private route request with exact selectors and the desired admission in the body.
   * @param {Function} [callback] Optional Node-style completion callback.
   * @returns {Promise<Object>|undefined} Managed admission response when no callback is supplied.
   * @sideEffects Delegates any authorized persistence to the owner service.
   */
  configure: function (request, callback) {
    return this.invoke("configure", request, callback);
  },

  /**
   * Dispatches a fixed controller operation to the Profile admission service.
   * @param {"inspect"|"configure"} operation Operation selected by the controller.
   * @param {Object} request Private Nodics route context and HTTP body.
   * @param {Function} [callback] Optional Node-style completion callback.
   * @returns {Promise<Object>|undefined} Owner result when no callback is supplied.
   * @sideEffects Applies a no-store response header and forwards the HTTP body to the owner.
   * @throws Refuses requests without private capture protection and propagates owner failures.
   */
  invoke: function (operation, request, callback) {
    SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    const result = SERVICE.DefaultCustomerBrowserSignupAdmissionService[operation]({
      ...request, payload: request.httpRequest?.body || {},
    });
    if (callback) return result.then(data => callback(null, data), callback);
    else return result;
  },
};
