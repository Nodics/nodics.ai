/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module contactSubmission/src/utils/utils @description Provides contact normalization and delegates immutable intake evidence to Engagement Core. @layer module @owner contactSubmission @override Keep bounds and durable caller scope. */
module.exports = {
    ...require('../../../engagementCore/src/utils/engagementReceipts'),
    /** Normalizes an optional contact field. */
    text: function (value) { return value === undefined || value === null ? '' : String(value).trim(); },
    /** Returns the contact operation timestamp through the injectable clock. */
    now: function (request) { return (request?.clock?.now ? request.clock.now() : new Date()).toISOString(); }
};
