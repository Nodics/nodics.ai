/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/service/delivery/DefaultCmsStorefrontContextProviderService
 * @description Validates an opaque Storefront handle and establishes the CMS-owned delivery request from its audience-bound projection.
 * @layer service
 * @owner cms
 * @override Projects may replace transport while preserving Storefront introspection, CMS audience binding, and CMS delivery authority.
 */
module.exports = {
    /** Initializes Storefront context validation. */
    init: function () { return Promise.resolve(true); },
    /** Completes Storefront context validation initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Returns the effective CMS Storefront transport policy. */
    policy: function () { return (CONFIG.get('cms') || {}).storefrontContext || {}; },
    /** Reads a configured HTTP field without transferring the handle into application state. */
    readHeader: function (request, name) {
        if (typeof name !== 'string' || !/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(name)) throw this.error();
        const key = name.toLowerCase();
        const http = request && request.httpRequest;
        const headers = http && http.headers || request && request.headers || {};
        return http && typeof http.get === 'function' ? http.get(key) : headers[key];
    },
    /** Reads the opaque handle. */
    handle: function (request) {
        return this.readHeader(request, this.policy().headerName);
    },
    /** Reads optional Storefront client-binding proof for forwarding only to Storefront. */
    binding: function (request) {
        return this.readHeader(request, this.policy().bindingHeaderName);
    },
    /** Introspects through a co-hosted Storefront service with a module identity. */
    resolveLocal: function (handle, binding) {
        return SERVICE.DefaultStorefrontContextAccessService.introspect({
            authData: { tokenType: 'service', principalId: 'cms-storefront-context' },
            body: Object.assign({ handle: handle, audience: 'cms' }, binding === undefined ? {} : { binding: binding })
        });
    },
    /** Introspects through separately deployed Storefront using existing Nodics module transport. */
    resolveRemote: async function (handle, binding) {
        const policy = this.policy();
        const tenant = policy.bootstrapTenant === undefined ? CONFIG.get('defaultTenant') : policy.bootstrapTenant;
        const destination = [tenant, policy.moduleName, policy.apiVersion, policy.apiName];
        const limits = [policy.requestTimeoutMs, policy.maximumAttempts, policy.maximumResponseBytes];
        if (destination.some(value => typeof value !== 'string' || !value.trim()) ||
            limits.some(value => !['number', 'string'].includes(typeof value) || !Number.isSafeInteger(Number(value)) || Number(value) <= 0)) throw this.error();
        let token = global.NODICS && NODICS.getInternalAuthToken && NODICS.getInternalAuthToken(tenant);
        if (!token) return { active: false };
        return SERVICE.DefaultModuleService.invokeModule({ local: false, moduleName: policy.moduleName,
            connectionName: policy.connectionName, targetAuthority: policy.targetAuthority,
            apiVersion: policy.apiVersion, apiName: policy.apiName, methodName: 'POST',
            tenant: tenant,
            requestBody: Object.assign({ handle: handle, audience: 'cms' }, binding === undefined ? {} : { binding: binding }), header: { Authorization: 'Bearer ' + token },
            timeoutMs: Number(policy.requestTimeoutMs), maxAttempts: Number(policy.maximumAttempts),
            maxResponseBytes: Number(policy.maximumResponseBytes), secureTransport: { required: true }, followRedirects: false,
            responseSelector: response => response && ((response.data && response.data.data) || response.data) || { active: false } });
    },
    /** Applies trusted CMS Site, locale, channel, tenant, and enterprise scope or fails closed. */
    apply: async function (request) {
        let handle = this.handle(request), binding = this.binding(request), policy = this.policy(), result;
        if (typeof handle !== 'string' || handle.length < 32) throw this.error();
        try {
            result = policy.preferLocal !== false && SERVICE.DefaultStorefrontContextAccessService
                ? await this.resolveLocal(handle, binding) : await this.resolveRemote(handle, binding);
        } catch (error) { result = { active: false }; }
        if (!result || result.active !== true || result.audience !== 'cms' || !result.context ||
            [result.tenantCode, result.enterpriseCode, result.storefrontCode, result.context.site,
                result.context.locale, result.context.channel].some(value => typeof value !== 'string' || !value.trim() || value !== value.trim())) throw this.error();
        const accessMode = result.context.accessMode ?? result.accessMode ?? 'PUBLIC';
        if (!['PUBLIC', 'CUSTOMER', 'AUTHENTICATED'].includes(accessMode) ||
            (result.context.accessMode !== undefined && result.accessMode !== undefined && result.context.accessMode !== result.accessMode)) throw this.error();
        request.tenant = result.tenantCode;
        request.authData = { tokenType: 'storefront_context', principalId: 'storefront:' + result.storefrontCode,
            tenant: result.tenantCode, entCode: result.enterpriseCode, enterpriseCode: result.enterpriseCode };
        request.delivery = Object.assign({}, request.delivery || {}, {
            site: result.context.site, locale: result.context.locale, channel: result.context.channel,
            accessMode
        });
        return request;
    },
    /** Creates the stable CMS fail-closed context error. */
    error: function () {
        let error = typeof CLASSES !== 'undefined' && CLASSES.NodicsError
            ? new CLASSES.NodicsError('ERR_CMS_00082', 'Active Storefront context is required')
            : new Error('Active Storefront context is required');
        error.code = error.code || 'ERR_CMS_00082';
        return error;
    }
};
