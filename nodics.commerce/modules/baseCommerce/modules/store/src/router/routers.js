/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/** @module store/router/routers @description Declares employee SalesChannel listing and management plus private service-only Store placement reads. @layer router @owner store @override Retain separate human read and manage permissions and private service authentication for placement. */
const management = {
    active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup', 'adminGroup'],
    apiExposure: 'commerceManagement', controller: 'DefaultStoreSalesChannelController', cache: { enabled: false },
};
module.exports = { store: { salesChannels: {
    list: { ...management, permission: 'commerce.store.read', key: '/sales-channels', method: 'GET', operation: 'list' },
    create: { ...management, permission: 'commerce.salesChannel.manage', key: '/sales-channels', method: 'POST', operation: 'create' },
    update: { ...management, permission: 'commerce.salesChannel.manage', key: '/sales-channels/:code', method: 'PATCH', operation: 'update' },
}, internal: {
    placement: { active: true, secured: true, authTokenTypes: ['service'], accessGroups: ['serviceAccountUserGroup'],
        permission: 'commerce.store.read', apiExposure: { category: 'storePlacementRead', requireAdmission: true },
        requestPrivacy: { sensitive: true },
        cache: { enabled: false }, key: '/internal/stores/placement', method: 'POST',
        controller: 'DefaultStorePlacementController', operation: 'placement' }
} } };
