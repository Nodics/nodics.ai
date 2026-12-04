/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const configurationBindings = require("../../../../nConfig/src/service/defaultConfigurationBindingService");

/**
 * @module nSystem/service/config/defaultRuntimeCredentialService
 * @description Reads a launch credential for the sole approved slot without placing it in effective CONFIG.
 * @owner system @layer service
 * @override Capability owners select the approved slot before resolving a value or use governed credentials for other scopes.
 */
module.exports = {
  /** Resolves the owner's typed environment input for an exact default-tenant slot. */
  resolveLaunchValue: function ({ reference, selectedReference, tenant, definition }) {
    if (typeof reference !== "string" || !reference || reference !== selectedReference ||
        !tenant || tenant !== CONFIG.get("defaultTenant") || definition?.type !== "string" ||
        definition.fallback != null) return undefined;
    const value = configurationBindings.resolve({ $config: "env", definition });
    return typeof value === "string" && value ? value : undefined;
  },
};
