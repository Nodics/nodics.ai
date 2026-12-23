/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEms/emsClient/src/utils/utils
 * @description Defines EMS client route metadata helpers.
 * @layer module
 * @owner emsClient
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /** Describes the supported list and named-list forms for a batch close command. */
    emsCloseRequestBody: function (field, nameList) {
        return { required: true, content: { 'application/json': { schema: { oneOf: [
            nameList,
            { type: 'object', required: [field], properties: { [field]: nameList } },
        ] } } } };
    },
};
