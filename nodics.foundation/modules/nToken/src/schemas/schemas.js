/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nToken/src/schemas/schemas
 * @description Defines nToken schema metadata, model contracts, and generated capability settings.
 * @layer schema
 * @owner token
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    token: {
        token: {
            super: 'super',
            model: true,
            service: {
                enabled: true
            },
            cache: {
                enabled: false,
                ttl: 1000
            },
            router: { groups: { schemaOperations: true },
                enabled: true,
            },
            definition: {
                key: {
                    type: 'string',
                    required: true,
                    description: 'Primey key for the generated Token'
                },
                ops: {
                    type: 'string',
                    required: true,
                    description: 'Operation name for that Token been generated'
                },
                value: {
                    type: 'string',
                    required: true,
                    description: 'Generated token value',
                    default: 'DefaultTokenHandlerService.generateToken',
                },
                limit: { type: 'int', required: false, description: 'Remaining verification attempts for the issued token' },
                singleUseToken: { type: 'boolean', required: false, description: 'Retire this token after its first verified use' },
                expireAt: {
                    type: 'date',
                    required: true,
                    default: 'DefaultTokenHandlerService.generateExpiry',
                    description: 'Token expiration timestamp',
                    searchOptions: {
                        enabled: true, // default is false
                    }
                },
                type: {
                    enum: [ENUMS.TokenType.OTP.key, ENUMS.TokenType.ORDER.key],
                    required: true,
                    description: 'Required value could be only in [OTP, ORDER]'
                },
            }
        },
    }
};
