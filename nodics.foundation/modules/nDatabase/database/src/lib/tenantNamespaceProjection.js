/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/** @module database/lib/tenantNamespaceProjection @description Resolves a complete namespace candidate using the selected peer loader in an isolated child, without starting providers. @owner database @layer module @override Database extensions may replace the registered namespace projection through the selected configuration owner. */
const { execFile } = require('node:child_process');
const projection = require('../../../../nConfig/src/service/defaultDeploymentConfigurationProjectionService');
const _ = require('lodash');

module.exports = {
    /** Sends only the trusted owner's bounded input over a private pipe. Child errors never expose configuration. */
    read: async function (input) {
        const encoded = JSON.stringify(input);
        if (Buffer.byteLength(encoded, 'utf8') > 1048576) throw new Error('Namespace projection input exceeds limit');
        const output = await new Promise((resolve, reject) => {
            const child = execFile(process.execPath, [__filename], { timeout: 30000, maxBuffer: 1048576, encoding: 'utf8' },
                (error, stdout) => error ? reject(new Error('Namespace projection failed')) : resolve(stdout));
            child.stdin.on('error', () => reject(new Error('Namespace projection input failed')));
            child.stdin.end(encoded);
        });
        return JSON.parse(output);
    },

    /** Executes the normal peer configuration and model ownership preparation with no lifecycle hooks or provider connections. */
    run: async function () {
        let size = 0;
        const buffers = [];
        for await (const chunk of process.stdin) {
            size += chunk.length;
            if (size > 1048576) throw new Error('Namespace projection input exceeds limit');
            buffers.push(chunk);
        }
        const { projectRoot, frameworkRoot, server, environment, tenantCode, database } = JSON.parse(Buffer.concat(buffers).toString('utf8'));
        await projection.resolve({ projectRoot, frameworkRoot, server, environment });
        NODICS.addActiveTenant(tenantCode);
        CONFIG.setProperties(_.merge({}, CONFIG.getProperties(), { database }), tenantCode);
        return SERVICE.DefaultDatabaseConfigurationService.buildTenantNamespaceBinding(tenantCode);
    },
};

if (require.main === module) {
    module.exports.run().then(candidate => process.stdout.write(JSON.stringify(candidate), () => process.exit(0)),
        () => process.exit(1));
}
