/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/projectFrameworkLinkService.test
 * @description Checks whether the project resolves a valid linked framework root.
 * @layer test
 * @owner nTooling
 * @override Add project-specific cases in the contributing module’s test suite.
 */
'use strict';

const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const service = require('../src/service/project/defaultProjectFrameworkLinkService');

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-framework-link-'));
try {
    const projectRoot = path.join(tmpRoot, 'project');
    const frameworkRoot = path.join(tmpRoot, 'framework');
    const foundationRoot = path.join(frameworkRoot, 'nodics.foundation');
    fs.mkdirSync(projectRoot, { recursive: true });
    fs.mkdirSync(foundationRoot, { recursive: true });
    fs.writeFileSync(path.join(projectRoot, 'package.json'), JSON.stringify({ name: 'project', dependencies: {} }, null, 2));
    fs.writeFileSync(path.join(foundationRoot, 'package.json'), JSON.stringify({ name: 'nodics.foundation' }, null, 2));

    assert.throws(() => service.validate({ projectRoot, environment: { NODICS_FRAMEWORK_ROOT: '../framework' } }),
        /Unable to resolve Nodics framework root/, 'A Foundation-only directory is not a complete Framework installation');
    fs.writeFileSync(path.join(frameworkRoot, 'package.json'), JSON.stringify({ name:'nodics' }));
    service.validate({ projectRoot, environment: { NODICS_FRAMEWORK_ROOT: '../framework' } });
    service.validate({ projectRoot, environment: {} });

    assert.strictEqual(fs.existsSync(path.join(projectRoot, '.nodics', 'framework')), false,
        'Framework validation must not create project-local framework links');

    fs.writeFileSync(path.join(projectRoot, 'package.json'), JSON.stringify({
        name: 'project',
        dependencies: {
            'nodics.foundation': 'file:.nodics/framework/nodics.foundation'
        }
    }, null, 2));

    assert.throws(() => service.validate({ projectRoot, environment: { NODICS_FRAMEWORK_ROOT: '../framework' } }), /legacy \.nodics\/framework dependencies/u,
        'Legacy framework-link dependencies must be rejected instead of recreated');
    for (const packageName of ['foundation', 'partner.rewards']) {
        fs.writeFileSync(path.join(projectRoot, 'package.json'), JSON.stringify({
            name: 'project', dependencies: { [packageName]: 'file:.nodics/framework/legacy-source' }
        }));
        assert.throws(() => service.validate({ projectRoot, environment: { NODICS_FRAMEWORK_ROOT: '../framework' } }),
            /legacy \.nodics\/framework dependencies/u);
    }
    console.log('Project framework root validation contract validated');
} finally {
    fs.rmSync(tmpRoot, { force: true, recursive: true });
}
