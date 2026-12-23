/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module digitalCore/utils/configuration
 * @description Pure bound, deadline and optional peer selection validation for effective owner properties; performs no configuration reads, mutation, I/O or clock reads.
 * @owner digitalCore
 * @layer module
 * @override Change policy through Digital properties. Extensions must preserve safe-integer and Date representability checks; absent ranges never acquire fallback defaults.
 */
module.exports = {
  /** Accept only the plan operation of the selected binding client. Discovery matches the typed phase route. */
  bindingRequest: function (owner) {
    const match = /^\/internal\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\/plan$/.exec(owner?.apiName);
    if (!match) throw new Error("Missing digital binding operation");
    return { moduleName: owner.moduleName, apiName: match[0] };
  },
  /**
   * Allows an omitted typed receiver alias for nService discovery, and validates an explicit peer pin.
   * @param {Object} target Effective transport descriptor.
   * @param {string} [key] Descriptor field containing an explicit receiver alias.
   * @param {RegExp} [pattern] Optional existing owner restriction for named aliases.
   * @returns {boolean} True for omission or a valid, distinct peer alias.
   */
  optionalPeer: function (target, key = "connectionName", pattern) {
    if (!target || typeof target !== "object") return false;
    if (!Object.hasOwn(target, key)) return true;
    const name = target[key];
    return typeof name === "string" && !!name.trim() && !["default", "options"].includes(name) && (!pattern || pattern.test(name));
  },
  /**
   * Tests a value against the complete positive integer range supplied by its owner.
   * @param {*} value Effective numeric property value.
   * @param {{minimum:number,maximum:number}} range Effective owner validation contract.
   * @returns {boolean} False for missing, malformed, fractional or out-of-range values; no side effects.
   */
  integer: function (value, range) {
    return Boolean(range && Number.isSafeInteger(range.minimum) && range.minimum > 0 &&
      Number.isSafeInteger(range.maximum) && range.maximum >= range.minimum &&
      Number.isSafeInteger(value) && value >= range.minimum && value <= range.maximum);
  },
  /**
   * Computes an ISO deadline without admitting arithmetic or Date overflow, even under expanded policy ranges.
   * @param {number} now Owner-clock epoch milliseconds, supplied by the caller.
   * @param {number} seconds Effective configured duration in seconds.
   * @param {{minimum:number,maximum:number}} range Owner duration validation contract.
   * @returns {string} ISO deadline; no persistence, clock read or mutation.
   * @throws {Error} When policy, arithmetic or Date representation is invalid.
   */
  deadline: function (now, seconds, range) {
    const timestamp = now + seconds * 1000;
    if (!this.integer(seconds, range) || !Number.isSafeInteger(now) || !Number.isSafeInteger(timestamp) ||
        !Number.isFinite(new Date(timestamp).getTime())) throw new Error("Invalid Digital expiry configuration");
    return new Date(timestamp).toISOString();
  },
};
