/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module axis/service/DefaultAxisInitializationService
 * @description Provides the single Platform-owned Axis initialization projection and delegates exact baseline operations to WCMS Staged.
 * @layer service
 * @owner axis
 * @override A later active module can extend DefaultAxisInitializationService through the service loader using the same artifact name.
 */
const initializationDefaults = require('../../config/properties').axis.initialization;

module.exports = {
    /** Returns the immutable backend routing configuration. */
    configuration: function () {
        const configured = CONFIG.get('axis')?.initialization || {};
        const connectionName = CONFIG.get('backofficeApplicationInitialization')?.target?.connectionName;
        return { ...configured, target: { connectionName, ...configured.target } };
    },
    /**
     * Selects project baseline authority for readiness reads without retargeting commands.
     * @param {string} operation Fixed owner operation, status or initiate.
     * @param {Object} request Original authenticated employee request.
     * @returns {string} Internal credential tenant; no browser-provided authority selector.
     * @override Preserve project-owned readiness and the caller-scoped initiation boundary.
     */
    authenticationTenant: function (operation, request) {
        const tenant = operation === 'status' ? CONFIG.get('defaultTenant') : request.tenant;
        if (typeof tenant !== 'string' || !tenant.trim())
            throw new CLASSES.NodicsError('ERR_BOF_00083', 'Axis initialization authentication is unavailable');
        return tenant;
    },
    /** Requires an authenticated human employee and returns its stable identity. */
    human: function (request) {
        let auth = request && request.authData || {};
        const principal = auth.principalId || auth.loginId || auth.code;
        if (typeof principal !== 'string' || !principal.trim() || auth.tokenType !== 'access' ||
            auth.isSystem === true || (auth.principalType !== undefined && auth.principalType !== 'human') ||
            (auth.tenant !== undefined && auth.tenant !== request.tenant)) {
            throw new CLASSES.NodicsError('ERR_BOF_00082', 'An authenticated human administrator is required');
        }
        return principal;
    },
    /** Preserves sanitized target-side diagnostics without exposing internal credentials. */
    targetDiagnostic: function (error, baselineCode) {
        const transport = SERVICE.DefaultModuleService.classifyTransportFailure(error);
        if (transport) return new CLASSES.NodicsError({
            code: 'ERR_BOF_00083',
            message: 'Axis initialization target is temporarily unavailable.',
            metadata: {
                targetCode: transport.code,
                targetResponseCode: transport.httpStatus === undefined ? undefined : String(transport.httpStatus),
                baselineCode: baselineCode,
                targetModuleName: 'cms'
            }
        });
        let source = error && (error.data || error.result || error.response || error);
        let remoteResponse = source && source.remoteResponse || error && error.remoteResponse;
        let targetCode = String(source && (source.code || source.errorCode) || error && error.code || 'UNKNOWN_TARGET_ERROR');
        let targetMessage = String(source && (source.remoteMessage || source.message) ||
            remoteResponse && (remoteResponse.message || remoteResponse.error || remoteResponse.reason) ||
            error && (error.remoteMessage || error.message) || 'Unknown target error');
        let targetResponseCode = source && source.responseCode ? String(source.responseCode) :
            error && error.status ? String(error.status) : undefined;
        return new CLASSES.NodicsError({
            code: 'ERR_BOF_00085',
            message: 'Axis initialization target failed for baseline ' + baselineCode + ': ' +
                targetCode + ' - ' + targetMessage,
            metadata: {
                targetCode: targetCode,
                targetMessage: targetMessage,
                targetResponseCode: targetResponseCode,
                baselineCode: baselineCode,
                targetModuleName: 'cms'
            },
            causes: remoteResponse ? [remoteResponse] : undefined
        });
    },
    /** Calls the fixed CMS Staged baseline API with internal authentication. */
    invoke: function (operation, request) {
        let principal = this.human(request);
        let configuration = this.configuration();
        let target = configuration.target || {};
        let baselineCode = String(configuration.baselineCode || initializationDefaults.baselineCode);
        if (target.moduleName !== initializationDefaults.target.moduleName ||
            (target.connectionName !== undefined && (typeof target.connectionName !== 'string' ||
                !target.connectionName.trim() || target.connectionName !== target.connectionName.trim() ||
                ['default', 'options'].includes(target.connectionName))) ||
            target.runtimeRole !== undefined || target.targetAuthority?.runtimeRole !== undefined ||
            target.targetAuthority?.publication !== 'STAGED') {
            throw new CLASSES.NodicsError('ERR_BOF_00083', 'Axis WCMS Staged initialization target is unavailable');
        }
        const tenant = this.authenticationTenant(operation, request);
        if (SERVICE.DefaultInternalAuthenticationProviderService &&
            typeof SERVICE.DefaultInternalAuthenticationProviderService.refreshInternalAuthTokens === 'function') {
            return SERVICE.DefaultInternalAuthenticationProviderService.refreshInternalAuthTokens(tenant).then(() =>
                this.invokeWithInternalToken(operation, request, principal, configuration, target, baselineCode, tenant));
        }
        return this.invokeWithInternalToken(operation, request, principal, configuration, target, baselineCode, tenant);
    },
    /** Calls the configured target using the current internal token after any available refresh. */
    invokeWithInternalToken: function (operation, request, principal, configuration, target, baselineCode, tenant = this.authenticationTenant(operation, request)) {
        if (this.human(request) !== principal || this.authenticationTenant(operation, request) !== tenant)
            throw new CLASSES.NodicsError('ERR_BOF_00082', 'Axis initialization authority changed');
        let token = NODICS.getInternalAuthToken(tenant);
        if (!token) throw new CLASSES.NodicsError('ERR_BOF_00083', 'Axis initialization authentication is unavailable');
        const operator = operation === 'initiate'
            ? SERVICE.DefaultBackofficeApplicationInitializationService.cmsBaselineOperator(request) : undefined;
        let body = operator ? { authToken: operator.authorization.slice(7), requestedBy: operator.loginId, reason: request.initialization && request.initialization.reason,
            correlationId: request.correlationId || request.requestId } : undefined;
        return SERVICE.DefaultModuleService.invokeModule({ local: false, tenant, secureTransport: { required: true }, followRedirects: false, moduleName: target.moduleName,
            connectionName: target.connectionName, connectionType: target.connectionType,
            targetAuthority: { ...target.targetAuthority },
            methodName: operation === 'initiate' ? 'POST' : 'GET',
            apiName: '/publication/baselines/' + encodeURIComponent(baselineCode) + (operation === 'initiate' ? '/initiate' : ''),
            requestBody: body, timeoutMs: target.timeoutMs, maxAttempts: target.maxAttempts,
            idempotencyKey: operation === 'initiate' ? baselineCode + ':' + String(request.correlationId || request.requestId || principal) : undefined,
            header: { Authorization: 'Bearer ' + token },
            responseSelector: response => {
                const result = response?.data ?? response?.result;
                if (response?.code !== 'SUC_CMS_00000' || response.error || response.success === false ||
                    response.acknowledged === false || (response.errors !== undefined &&
                        (!Array.isArray(response.errors) || response.errors.length)) ||
                    result?.baselineCode !== baselineCode || typeof result.readiness !== 'string' ||
                    !result.readiness.trim())
                    throw new Error('CMS did not confirm the selected Axis baseline');
                return result;
            }
        }).catch(error => {
            throw this.targetDiagnostic(error, baselineCode);
        });
    },
    /** Returns the backend-derived Axis initialization readiness projection. */
    status: function (request) { return this.invoke('status', request); },
    /** Initiates exact install plus normal workflow submission without approval authority. */
    initiate: function (request) { return this.invoke('initiate', request); }
};
