/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module axis/data/init-v001/records/axis/axisCmsSiteData
 * @description Binds the Axis CMS site to the Axis content catalog.
 * @layer data
 * @owner axis
 * @override Select a separately reviewed axis release to change the authored values while preserving previous installation receipts.
 */
const AXIS_FUNCTIONAL_MODULE = 'nodics.platform';
const withAxisOwnership = records => {
    Object.keys(records).forEach(key => {
        records[key].functionalModule = AXIS_FUNCTIONAL_MODULE;
        records[key].activationMode = 'PLATFORM_ACTIVE';
    });
    return records;
};

module.exports = withAxisOwnership({
    record0: {
        code: 'axisCmsSite',
        name: 'Nodics Axis',
        catalog: 'axisContentCatalog',
        accessGroups: ['employeeUserGroup'],
        active: true
    }
});


// Explicit fresh-source ownership; never infer ownership for installed records.
for (const record of Object.values(module.exports)) {
    record.enterpriseCode = 'default';
}
