/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module eWaste/utils/utils
 * @description Resolves the application identity used to scope durable Waste records.
 * @layer module
 * @owner eWaste
 * @override Project modules may add or replace eWaste utility helpers when shared content behavior is needed outside services.
 */
const journeyDefaults = require('../../config/properties').eWaste.journey;

module.exports = {
  /** Returns the effective customer message bound, including earlier deployments with no explicit selection. */
  conversationMessageLimit: function (journey) {
    const ceiling = journeyDefaults.conversationMaximumCharacters;
    const selected = journey?.conversationMaximumCharacters;
    if (selected === undefined) return ceiling;
    if (!Number.isSafeInteger(selected) || selected < 1 || selected > ceiling)
      throw Object.assign(new Error("Invalid customer guidance message limit"), { code: "ERR_EWASTE_JOURNEY_UNAVAILABLE" });
    return selected;
  },
  /** Preserves explicit application scopes on older deployments. */
  applicationCode: function (settings) {
    if (settings && Object.hasOwn(settings, "applicationCode")) return settings.applicationCode;
    return settings?.application?.code;
  },
};
