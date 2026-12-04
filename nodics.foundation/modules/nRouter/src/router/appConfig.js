/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const bodyParser = require('body-parser');

/**
 * @module router/router/AppConfig
 * @description Default Express application configuration hooks for nRouter. These hooks
 * are executed by `DefaultRouterConfigurationService` against the consolidated default
 * app or module-specific apps based on the selected runtime topology.
 * @layer router
 * @owner router
 * @override Project modules may provide later-layer app configuration hooks to add
 * sessions, logging, cache, headers, error routes, parser policies, or extra middleware.
 *
 * @property {Object} default Default app configuration hook set.
 * @property {Object} bodyParser Express body-parser dependency used by default body parsing hook.
 * @property {Object} SERVICE.DefaultHttpHardeningService Applies HTTP hardening middleware and parser policy.
 */
module.exports = {
    default: {
        /**
         * Applies early app properties or middleware before other router app hooks.
         *
         * @param {Object} app Express app instance.
         * @returns {void}
         * @sideEffects Applies proxy trust plus early HTTP hardening middleware.
         * @override Project modules may add app-level properties or early middleware here.
         */
        initProperties: function (app) {
            SERVICE.DefaultHttpHardeningService.applyAppProperties(app);
            SERVICE.DefaultHttpHardeningService.applyHttpMiddleware(app);
        },

        /**
         * Applies default body parser middleware.
         *
         * @param {Object} app Express app instance.
         * @returns {void}
         * @sideEffects Adds URL-encoded body parser middleware to the Express app.
         * @override Project modules may replace parser policy or payload limits here.
         */
        initBodyParser: function (app) {
            const options = SERVICE.DefaultHttpHardeningService.getUrlencodedParserOptions();
            app.use(bodyParser.urlencoded(options), SERVICE.DefaultRouterOperationService.privacyParserError);
        }
    }
};
