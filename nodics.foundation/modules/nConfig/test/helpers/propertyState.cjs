/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module nConfig/test/helpers/propertyState @description Restores exact own descriptors after a loader test temporarily replaces runtime registries or owner methods. @layer test @owner config
 * @override Supply isolated caller, receiver and persistence doubles in a project-owned test.
 */
module.exports = {
    /** Capture descriptors without invoking getters and return the matching cleanup. */
    captureTestProperties: function (target, ...keys) {
        const previous = keys.map(key => [key, Object.getOwnPropertyDescriptor(target, key)]);
        return () => {
            for (const [key, descriptor] of previous) {
                if (descriptor) Object.defineProperty(target, key, descriptor);
                else delete target[key];
            }
        };
    },
};
