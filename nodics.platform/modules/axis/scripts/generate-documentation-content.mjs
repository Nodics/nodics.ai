/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module axis/scripts/generate-documentation-content
 * @description Validates the current Axis CMS release through the documentation owner and reports its page
 *   count.
 * @layer module
 * @owner axis
 * @override Change the canonical Axis content pack through its owning records and retain this validation
 *   when extending the command.
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const require = createRequire(import.meta.url);
const contract = require('../../../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Compatibility command: validate the canonical CMS records without replacing them.
const catalogue = contract.validateDataRelease(root);
console.log(`Validated ${catalogue.documents.length} Axis documentation pages from CMS data`);
