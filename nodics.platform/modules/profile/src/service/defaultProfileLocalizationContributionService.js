/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module profile/service/DefaultProfileLocalizationContributionService
 * @description Contributes Profile-owned localization defaults for identity and employee access journeys.
 * @owner profile
 * @layer service
 * @override Later Profile layers may replace non-protected entries through standard service layering.
 */
const source = require('./localization/workflowMessages.json');

module.exports = {
    /** Returns detached Profile definitions. Reference translations require Localization review and publication. */
    getLocalizationContribution: function () {
        const entries = source.entries.map(({ translations, ...definition }) => structuredClone(definition));
        return { formatVersion: source.formatVersion, ownerModule: source.ownerModule, entries };
    }
};
