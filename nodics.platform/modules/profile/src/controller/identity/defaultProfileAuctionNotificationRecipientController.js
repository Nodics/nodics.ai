/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/**
 * @module profile/controller/identity/defaultProfileAuctionNotificationRecipientController
 * @description Private no-store auction recipient HTTP entry preserving the exact runtime context.
 * @layer controller
 * @owner profile
 * @override A later active module can extend DefaultProfileAuctionNotificationRecipientController through the controller loader using the same artifact name.
 */
module.exports = {
  /** Delegates without reconstructing the sensitive request or accepting caller identity. */
  resolve: function (request, callback) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    const work = Promise.resolve().then(() => FACADE.DefaultProfileAuctionNotificationRecipientFacade.resolve(request))
      .then(data => ({ code: "SUC_PRFL_00000", data }));
    return callback ? work.then(value => callback(null, value), error => callback(error)) : work;
  },
};
