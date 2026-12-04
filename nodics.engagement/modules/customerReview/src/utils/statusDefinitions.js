/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module customerReview/src/utils/statusDefinitions
 * @description Supplies the public status for an unavailable Customer Review capability.
 * @layer config
 * @owner customerReview
 * @override Preserve the stable response for disabled or revoked review operations.
 */
module.exports = {
    ERR_REVIEW_00012: { code: '404', message: 'Customer reviews are unavailable' }
};
