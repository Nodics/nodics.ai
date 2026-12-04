/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const originFields = ["applicationCode", "channelCode", "salesChannelCode"];

/**
 * @module order/src/service/defaultOrderChannelEvidenceService
 * @description Protects the original placement channel on the Order's generated write paths.
 * @layer service
 * @owner order
 * @override A later active module can extend DefaultOrderChannelEvidenceService through the service loader using the same artifact name.
 */
module.exports = {
  /** Identifies an original channel field or any of its nested update paths. */
  isOriginPath: function (key) {
    return typeof key === "string" && originFields.some(field => key === field || key.startsWith(field + "."));
  },
  /** Validates the bounded channel identifiers accepted by Order placement. */
  isOriginIdentifier: function (value) {
    return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value);
  },
  /** Permits a verified code through the Checkout writer's insert-only path. */
  guardInsert: function (request) {
    const model = request.model;
    this.guardUpdate({ ...request, model: model && !Array.isArray(model) ?
      Object.fromEntries(Object.entries(model).filter(([key]) => !originFields.includes(key))) : model });
    if (model && originFields.some(key => Object.hasOwn(model, key)) &&
        (request.options?.insertOnly !== true || request.authData?.principalType !== "service" ||
         request.authData.principalId !== "commerceCheckoutPlacementService" ||
         !this.isOriginIdentifier(model.applicationCode) || !this.isOriginIdentifier(model.channelCode) ||
         Object.hasOwn(model, "salesChannelCode") && !this.isOriginIdentifier(model.salesChannelCode))) this.reject();
    return true;
  },
  /** Allows lifecycle patches while refusing removal, replacement or mutation of the original channel. */
  guardUpdate: function (request) {
    const model = request.model;
    if (Array.isArray(model) || request.options?.replaceAllMatchesByQuery === true ||
        Object.entries(model || {}).some(([key, values]) => this.isOriginPath(key) ||
          key.startsWith("$") && values && typeof values === "object" &&
          (Object.keys(values).some(path => this.isOriginPath(path)) || key === "$rename" && Object.values(values).some(path => this.isOriginPath(path)))))
      this.reject();
    return true;
  },
  /** Rejects unsafe changes with a stable Order-domain error. */
  reject: function () {
    const error = typeof CLASSES !== "undefined" && CLASSES.NodicsError ?
      new CLASSES.NodicsError("ERR_ORDER_CHANNEL_IMMUTABLE") : new Error("Original Order channel is immutable");
    error.code = "ERR_ORDER_CHANNEL_IMMUTABLE";
    throw error;
  },
};
