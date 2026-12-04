/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module digitalCore/utils/utils
 * @description Supplies the Digital owner representation for whole-bundle component identities.
 * @layer module
 * @owner digitalCore
 * @override Later modules may contribute definitions through the standard module hierarchy.
 */
module.exports = {
    /** Produces the existing immutable manifest reference key independently of input object property order. */
    digitalBundleComponentKey: function ({ module, schema, code }) {
        return JSON.stringify({ module, schema, code });
    },
};
