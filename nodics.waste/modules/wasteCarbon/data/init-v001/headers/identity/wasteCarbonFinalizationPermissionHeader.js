/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module wasteCarbon/data/finalizationPermissionHeader @description Explicit forward Profile permission contribution for held transfer completion. @owner wasteCarbon @layer data
 * @override Select a separately reviewed wasteCarbon release to change the destination or import operation.
 */
module.exports = { profile: { wasteCarbonFinalizationPermission: {
    options: { enabled: true, schemaName: 'permission', operation: 'ensureReferenceAll', dataFilePrefix: 'wasteCarbonFinalizationPermissionData',
        userGroups: ['adminGroup'], ...(typeof CONFIG !== 'undefined' ? { tenants: [CONFIG.get('defaultTenant')] } : {}) },
    query: { code: '$code' }
} } };
