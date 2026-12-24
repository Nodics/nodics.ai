/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module nTooling/src/service/project/defaultProjectDocumentationContentService
 * @description Validates a project's documentation release from its CMS source through the application documentation owner.
 * @layer tooling
 * @owner nTooling
 * @override Contribute documentation through the project’s CMS release, then invoke the existing validation bridge.
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const contract = require('../defaultApplicationDocumentationContractService');
const root = path.resolve(process.env.NODICS_PROJECT_ROOT || process.cwd());
// Existing project command remains portable; data records are the sole content authority.
const catalogue = contract.validateDataRelease(root);
const packageFile = path.join(root, 'package.json');
if (fs.existsSync(packageFile)) {
    const project = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'data/manifest.json'), 'utf8'));
    if (project.nodics?.kind === 'application' && (manifest.module !== project.name || catalogue.pack !== project.name))
        throw new Error('Project documentation must belong to the selected application');
}
console.log(`Validated ${catalogue.documents.length} project documentation pages from CMS data`);
