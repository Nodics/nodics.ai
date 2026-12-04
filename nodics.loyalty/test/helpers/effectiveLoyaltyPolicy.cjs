/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module loyalty/test/helpers/effectiveLoyaltyPolicy
 * @description Resolves the contributing module’s Loyalty policy through nConfig, including owner references for an isolated selection.
 * @layer test
 * @owner nodics.loyalty
 * @override Supply the active contributor name; production resolution stays in nConfig.
 */
const path = require("node:path");
const bindings = require("../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService");
const initializer = require("../../../nodics.foundation/modules/nConfig/src/service/DefaultFrameworkInitializerService");

/** Loads only this owner’s policy and resolves its existing Framework references without opening services. */
module.exports = function loadLoyaltyPolicy(moduleName) {
  const framework = path.resolve(__dirname, "../../..");
  const context = { roots: { framework, project: framework } };
  context.readModuleProperty = initializer.createModulePropertyReader(context);
  const { loyalty } = require(path.join(__dirname, "../../modules", moduleName, "config/properties"));
  return bindings.resolve({ loyalty }, {}, context).loyalty;
};
