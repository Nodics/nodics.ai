/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEvent/src/router/routers
 * @description Defines nEvent route registration and HTTP exposure metadata.
 * @layer router
 * @owner event
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    common: {
        moduleEventRouters: {
            eventTriggered: {
                secured: true,
                authTokenTypes: ['service'],
                accessGroups: ['serviceAccountUserGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission',
                key: '/event/handle',
                method: 'POST',
                controller: 'DefaultEventController',
                operation: 'handleEvent'
            }
        }
    }
};
