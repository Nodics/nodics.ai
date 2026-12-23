/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module media/controller/defaultCustomerMediaController @description Maps customer media HTTP requests to owner-authorized Media operations. @layer controller @owner media @override Extend mapping without accepting caller storage addresses. */
module.exports = {
  /** Inspect the signed Enterprise's current upload decision. */
  inspectIntake: function (request, callback) {
    const result = SERVICE.DefaultCustomerMediaService.manageIntake(request, false).then(data => ({ data }));
    return callback ? result.then(value => callback(null, value), callback) : result;
  },
  /** Apply a revision-checked decision without forwarding a caller-selected Enterprise. */
  changeIntake: function (request, callback) {
    const result = SERVICE.DefaultCustomerMediaService.manageIntake(request, true).then(data => ({ data }));
    return callback ? result.then(value => callback(null, value), callback) : result;
  },
  /** Maps trusted transport context and invokes the selected media operation. */
  invoke: function (operation, request, callback) {
    const http = request.httpRequest || {};
    const submissionUpload = operation === "uploadSubmission";
    const encodedUpload = submissionUpload || operation === "uploadEncoded";
    const encodedPayload = http.body || request.body || request.payload;
    const promise = SERVICE.DefaultCustomerMediaService[
      operation === "readInternal" ? "read" : encodedUpload ? "uploadEncoded" : operation
    ]({
      authData: request.authData,
      authorization: (http.headers || {}).authorization,
      tenant: request.tenant,
      files: http.files || [],
      submissionUpload,
      payload: encodedUpload ? encodedPayload : undefined,
      internalEvidenceRead: operation === "readInternal",
      code: (http.params || {}).code,
    }).then((data) => ({ data: data }));
    if (!callback) return promise;
    return promise.then(value => callback(null, value), callback);
  },
  /** Uploads customer photo evidence. */
  upload: function (request, callback) {
    return this.invoke("upload", request, callback);
  },
  /** Ingests encoded customer bytes through the same Media upload authority. */
  uploadEncoded: function (request, callback) {
    return this.invoke("uploadEncoded", request, callback);
  },
  /** A submission still carries the customer's session. Only this route selects submission intake. */
  uploadSubmission: function (request, callback) {
    return this.invoke("uploadSubmission", request, callback);
  },
  /** Reads evidence only on the service-authorized internal route. */
  readInternal: function (request, callback) {
    return this.invoke("readInternal", request, callback);
  },
  /** Reads a customer-owned original photo. */
  read: function (request, callback) {
    return this.invoke("read", request, callback);
  },
};
