/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";

/**
 * @module store/controller/defaultStoreSalesChannelController
 * @description Serves scoped Sales Channel management through the owning Store API.
 * @layer controller
 * @owner store
 * @override A later active module can extend DefaultStoreSalesChannelController through the controller loader using the same artifact name.
 */
module.exports = {
  /** Lists admitted Stores, channels, and eligible application choices. */
  list: function (request, callback) {
    return this.invoke(request, callback, "list");
  },

  /** Creates one reviewed channel under the current signed Store scope. */
  create: function (request, callback) {
    return this.invoke(request, callback, "create");
  },

  /** Changes one reviewed channel while retaining its original Store and source. */
  update: function (request, callback) {
    return this.invoke(request, callback, "update");
  },

  /** Delegates only the fixed operation selectors and preserves HTTP and Promise dispatch. */
  invoke: function (request, callback, method) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    const promise = Promise.resolve().then(() => {
      const http = request.httpRequest || {};
      const owner = SERVICE.DefaultStoreSalesChannelService;
      if (Object.keys(http.query || {}).length) owner.fail("Invalid sales channel query", "ERR_SYS_00001");
      request.code = http.params?.code;
      request.payload = http.body;
      return owner[method](request);
    }).then(data => ({ data }));
    if (!callback) return promise;
    return promise.then(data => callback(null, data), callback);
  },
};
