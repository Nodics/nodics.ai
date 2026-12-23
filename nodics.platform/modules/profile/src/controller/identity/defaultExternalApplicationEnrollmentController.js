/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/controller/identity/defaultExternalApplicationEnrollmentController
 * @description Maps Enterprise status and private Platform commands to Profile enrollment.
 * @layer controller
 * @owner profile
 * @override A later active module can extend DefaultExternalApplicationEnrollmentController through the controller loader using the same artifact name.
 */
module.exports = {
  /** Maps an exact application and enterprise inspection. */
  inspect: function (request, callback) {
    return this.invoke("inspect", request, callback);
  },

  /** Maps an explicit application enrollment or activation state change. */
  configure: function (request, callback) {
    return this.invoke("configure", request, callback);
  },

  /** Keeps request identity server-owned and management responses out of caches. */
  invoke: function (operation, request, callback) {
    const result = Promise.resolve().then(() => {
      request.httpResponse?.setHeader?.("Cache-Control", "no-store");
      SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
      return SERVICE.DefaultExternalApplicationEnrollmentService[operation]({
        ...request, payload: request.httpRequest?.body || {},
      });
    });
    return callback ? result.then(data => callback(null, data), callback) : result;
  },
};
