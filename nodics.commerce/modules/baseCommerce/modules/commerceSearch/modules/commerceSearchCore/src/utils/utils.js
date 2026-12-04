/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module commerceSearchCore/utils
 * @description Checks Search transport receipts for ranking and publication.
 * @layer module
 * @owner commerceSearchCore
 * @override A later active module can contribute utility functions at the same registry path.
 */
const { isSearchReceiptAcknowledged } = require('../../../../../../../../../nodics.foundation/modules/nSearch/search/src/utils/utils');
module.exports = {
    /** Resolves one bounded nSearch/provider receipt; any partial failure or competing wrapper withholds evidence. */
    commerceSearchIndexResult: function (value, depth = 0) {
        for (; depth <= 6; depth++) {
            if (!isSearchReceiptAcknowledged(value) || value.timed_out === true || value._shards?.failed > 0 ||
                Number(value.statusCode) >= 400 || Number(value.status) >= 400 ||
                (value.code !== undefined && !String(value.code).startsWith('SUC_'))) return undefined;
            if (Array.isArray(value) || value._id || value.hits) return value;
            const keys = ['result', 'body', 'data', 'response', 'payload'].filter(key => Object.hasOwn(value, key));
            if (keys.length !== 1) return undefined;
            value = value[keys[0]];
        }
        return undefined;
    },
};
