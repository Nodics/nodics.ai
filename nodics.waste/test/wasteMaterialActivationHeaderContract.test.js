/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nodics.waste/test/wasteMaterialActivationHeaderContract
 * @description Verifies Waste Material activation imports declare a governed writer group.
 * @layer test
 * @owner nodics.waste
 * @override Extend the nodics.waste test fixtures and expectations when this owner contract changes.
 */
const assert = require('node:assert/strict');

const header = require('../modules/wasteMaterial/data/core-v001/headers/material/wasteMaterialCoreHeader');

const { basename } = require('node:path');
const release = require('../modules/wasteMaterial/data/manifest.json').sections['core-v001'];
const recordCodes = Object.keys(release.files)
    .filter(file => file.startsWith('core-v001/records/material/'))
    .map(file => basename(file, '.js')).sort();
assert(recordCodes.length > 0, 'The owner core release must declare its taxonomy records');
assert.deepEqual(Object.keys(header.wasteMaterial).sort(), recordCodes);
Object.entries(header.wasteMaterial).forEach(([entryCode, entry]) => {
    assert.equal(entry.options.dataFilePrefix, entryCode);
    assert.equal(entry.options.schemaName + 'CoreData', entryCode);
    assert.deepEqual(
        entry.options.userGroups,
        ['adminGroup'],
        `${entryCode} must declare an import writer group for runtime-bound activation imports`
    );
});

console.log('Waste Material activation header contract validated');
