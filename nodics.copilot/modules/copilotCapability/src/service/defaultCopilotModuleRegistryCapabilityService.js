/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';

const { isDeepStrictEqual } = require('node:util');
const ownerDefaults = require('../../config/properties').copilot.capability;

/** @module copilotCapability/service/DefaultCopilotModuleRegistryCapabilityService @description Provides bounded read-only Copilot projections over the authorized BackOffice Module Registry. @layer service @owner copilotCapability @override Projects may tighten limits and fields without bypassing BackOffice authority. */
module.exports = {
    /** Resolves the caller-authorized module registry projection. */
    snapshot: async function (request, configuration) {
        const auth = request?.authData, permissions = auth?.permissions;
        if (request?.tenant !== undefined && auth?.tenant !== undefined && request.tenant !== auth.tenant ||
            !Array.isArray(permissions) || !permissions.includes('*') && !permissions.includes('backoffice.registry.view'))
            throw new Error('COPILOT_CAPABILITY_FORBIDDEN');
        const maximum = Number(configuration?.maximumModuleRows ?? ownerDefaults.maximumModuleRows);
        if (!Number.isSafeInteger(maximum) || maximum < 1) throw new Error('COPILOT_MODULE_LIMIT_INVALID');
        const principal = structuredClone(auth), tenant = request.tenant;
        const response = await SERVICE.DefaultBackofficeRegistryService.list(request);
        if (request.authData !== auth || request.tenant !== tenant || !isDeepStrictEqual(principal, auth))
            throw new Error('COPILOT_CAPABILITY_FORBIDDEN');
        const modules = response?.data?.modules;
        const denied = value => !value || value.error || value.acknowledged === false || value.success === false ||
            value.failed === true || (value.errors !== undefined && (!Array.isArray(value.errors) || value.errors.length));
        if (response?.code !== 'SUC_BOF_00002' || denied(response) || denied(response.data) ||
            !modules || Object.getPrototypeOf(modules) !== Object.prototype ||
            Object.values(modules).some(instances => !Array.isArray(instances) || instances.some(item => !item || typeof item !== 'object' ||
                (item.state != null && typeof item.state !== 'string'))))
            throw new Error('COPILOT_CAPABILITY_UNAVAILABLE');
        const names = Object.keys(modules).sort();
        const items = names.slice(0, maximum).map(moduleName => ({
            moduleName: moduleName,
            activeInstances: modules[moduleName].length,
            states: Array.from(new Set(modules[moduleName].map(instance => instance.state || 'UNKNOWN'))).sort()
        }));
        return { count: names.length, truncated: names.length > maximum, modules: items, observedAt: new Date().toISOString() };
    },
    /** Returns a bounded list or exact current count without provider inference. */
    invoke: async function (operation, request, configuration) {
        const snapshot = await this.snapshot(request, configuration);
        if (operation === 'framework.modules.count') return { count: snapshot.count, truncated: snapshot.truncated, observedAt: snapshot.observedAt };
        if (operation === 'framework.modules.list') return snapshot;
        const requested = String(request.moduleName || '').trim();
        if (operation === 'framework.modules.describe' && requested) {
            const item = snapshot.modules.find(module => module.moduleName.toLowerCase() === requested.toLowerCase());
            if (!item) throw new Error('COPILOT_MODULE_NOT_FOUND');
            return item;
        }
        throw new Error('COPILOT_CAPABILITY_UNAVAILABLE');
    }
};
