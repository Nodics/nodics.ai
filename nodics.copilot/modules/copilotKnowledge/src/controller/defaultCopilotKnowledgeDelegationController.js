/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module copilotKnowledge/controller/DefaultCopilotKnowledgeDelegationController
 * @description Submit an administrator decision only to the registered owner of this operation.
 * @owner copilotKnowledge
 * @layer controller
 * @override Retain the owner permission, exact receiver, reason and reviewed change.
 */
module.exports = {
    /** Preserve the normal owner callback and error contract. */
    review: function (request, callback) {
        const result = SERVICE.DefaultRuntimeDelegationService.review(request, 'copilotKnowledge').then(data => ({ data }));
        return callback ? result.then(value => callback(null, value), callback) : result;
    },
};
