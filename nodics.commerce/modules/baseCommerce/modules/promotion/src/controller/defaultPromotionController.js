/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module promotion/src/controller/defaultPromotionController
 * @description HTTP adapter for customer promotion eligibility APIs.
 * @layer controller
 * @owner promotion
 * @override A later active module can extend DefaultPromotionController through the controller loader using the same artifact name.
 */
module.exports = {
  /** Discovers native administrator review without granting issuer membership. */
  administrativeReviewCapabilities: function (request, callback) { return this.invoke(request, 'administrativeReviewCapabilities', callback); },
  /** Reviews one explicit same-tenant issuer root using original native administrator authority. */
  administrativeReview: function (request, callback) { return this.invoke(request, 'administrativeReview', callback); },
  /** Approves one reviewed current version; does not activate or publish it. */
  administrativeApprove: function (request, callback) { return this.invoke(request, 'administrativeApprove', callback); },
  /** Reads owner form copy and current authoring admission. */
  couponWorkspace: function (request, callback) { return this.invoke(request, 'couponWorkspace', callback); },
  /** Inspects one scoped immutable offer. */
  inspectCouponOffer: function (request, callback) { return this.invoke(request, 'inspectCouponOffer', callback); },
  /** Runs one bilateral participation command with the original staff bearer. */
  couponParticipation: function (request, callback) {
    return this.invoke(request, 'couponParticipation', callback);
  },
  /** Discovers acquisition channels visible for the selected report. */
  acquisitionReportChannels: function (request, callback) { return this.invoke(request, 'acquisitionReportChannels', callback); },
  /** Returns protected acquisition aggregates for both dashboard and export consumers. */
  acquisitionReport: function (request, callback) { return this.invoke(request, 'acquisitionReport', callback); },
  /** Returns an unsaved copy restricted to reusable offer content. */
  couponPrefill: function (request, callback) { return this.invoke(request, 'couponPrefill', callback); },
  /** Inspects issuer-managed consent without private actor or command evidence. @param {Object} r Signed request. @param {Function} c Callback. @returns {Promise<*>} Safe consent list. */
  inspectSellers: function (r, c) {
    const http = r.httpRequest || {};
    const result = Promise.resolve()
      .then(() =>
        SERVICE.DefaultCouponSellerAuthorizationService.inspect({
          tenant: r.tenant,
          authData: r.authData,
          enterpriseCode: r.authData?.enterpriseCode || r.authData?.entCode,
          promotionCode: http.params?.promotionCode,
          authorization: http.headers?.authorization,
          payload: http.body || {},
          query: http.query || {},
        }),
      )
      .then((data) => ({ data }));
    return c ? result.then((value) => c(null, value), c) : result;
  },
  /** Applies the fixed issuer-owned consent command; carries the original access token for fresh Profile scope checks. @param {Object} r Signed request. @param {Function} c Callback. @returns {Promise<*>} Safe consent result. */
  manageSeller: function (r, c) {
    const http = r.httpRequest || {};
    const result = Promise.resolve()
      .then(() =>
        SERVICE.DefaultCouponSellerAuthorizationService.manage({
          tenant: r.tenant,
          authData: r.authData,
          enterpriseCode: r.authData?.enterpriseCode || r.authData?.entCode,
          promotionCode: http.params?.promotionCode,
          authorization: http.headers?.authorization,
          payload: http.body || {},
          query: http.query || {},
        }),
      )
      .then((data) => ({ data }));
    return c ? result.then((value) => c(null, value), c) : result;
  },
  /**
   * Executes `applyHttp` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  applyHttp: function (request) {
    const httpRequest = request.httpRequest || {};
    const params = httpRequest.params || {};
    return Object.assign({}, request, {
      payload: httpRequest.body || {},
      query: httpRequest.query || {},
      redemptionCode: params.redemptionCode,
      promotionCode: params.promotionCode,
      batchCode: params.batchCode,
      authorization: httpRequest.headers?.authorization,
    });
  },
  /**
   * Executes `invoke` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @param {*} method Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  invoke: function (request, method, callback) {
    const operation = Promise.resolve().then(async () => {
      const data = await FACADE.DefaultPromotionFacade[method](
        this.applyHttp(request || {}),
      );
      return { status: 200, data: data };
    });
    if (typeof callback === "function") {
      return operation.then(success => callback(null, success), callback);
    }
    return operation;
  },
  /**
   * Executes `preview` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  preview: function (request, callback) {
    return this.invoke(request, "preview", callback);
  },
  /**
   * Executes `apply` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  apply: function (request, callback) {
    return this.invoke(request, "apply", callback);
  },
  /**
   * Executes `reverse` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  reverse: function (request, callback) {
    return this.invoke(request, "reverse", callback);
  },
  /**
   * Executes `restoreOperational` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  restoreOperational: function (request, callback) {
    return this.invoke(request, "restoreOperational", callback);
  },
  /**
   * Executes `saveDraft` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  saveDraft: function (request, callback) {
    return this.invoke(request, "saveDraft", callback);
  },
  /**
   * Executes `submitPromotion` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  submitPromotion: function (request, callback) {
    return this.invoke(request, "submitPromotion", callback);
  },
  /**
   * Executes `approvePromotion` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  approvePromotion: function (request, callback) {
    return this.invoke(request, "approvePromotion", callback);
  },
  /**
   * Executes `schedulePromotion` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  schedulePromotion: function (request, callback) {
    return this.invoke(request, "schedulePromotion", callback);
  },
  /**
   * Executes `suspendPromotion` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  suspendPromotion: function (request, callback) {
    return this.invoke(request, "suspendPromotion", callback);
  },
  /**
   * Executes `archivePromotion` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  archivePromotion: function (request, callback) {
    return this.invoke(request, "archivePromotion", callback);
  },
  /**
   * Executes `createCouponBatch` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  createCouponBatch: function (request, callback) {
    return this.invoke(request, "createCouponBatch", callback);
  },
  /**
   * Executes `reserveCouponBatch` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  reserveCouponBatch: function (request, callback) {
    return this.invoke(request, "reserveCouponBatch", callback);
  },
  /**
   * Executes `releaseCouponBatch` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  releaseCouponBatch: function (request, callback) {
    return this.invoke(request, "releaseCouponBatch", callback);
  },
  /**
   * Executes `budgetLedger` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  budgetLedger: function (request, callback) {
    return this.invoke(request, "budgetLedger", callback);
  },
  /**
   * Executes `analytics` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  analytics: function (request, callback) {
    return this.invoke(request, "analytics", callback);
  },
};
