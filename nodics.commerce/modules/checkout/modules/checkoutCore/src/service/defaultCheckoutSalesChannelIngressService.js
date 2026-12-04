/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

/**
 * @module checkoutCore/service/defaultCheckoutSalesChannelIngressService
 * @description Revalidates an authenticated placement source through its active application owner.
 * @layer service
 * @owner checkoutCore
 * @override A later active module can extend DefaultCheckoutSalesChannelIngressService through the service loader using the same artifact name.
 */
module.exports = {
    /** Returns an exact active source reference, or uses ordinary Store admission when no external evidence is supplied. */
    resolve: async function (request, storeCode) {
        const { authData, httpRequest } = request;
        const headers = httpRequest?.headers || {};
        const sources = (await SERVICE.DefaultStoreSalesChannelService.discoverSources())
            .filter(candidate => candidate.verification);
        const withProof = sources.filter(candidate => Object.hasOwn(headers, candidate.verification.header));
        const signedExternalSession = typeof authData?.externalIdentityLinkCode === "string";
        const selected = withProof.length ? withProof : signedExternalSession ? sources : [];
        if (!selected.length && !signedExternalSession) return undefined;

        const authorization = request.authorization || headers.authorization;
        const [candidate] = selected;
        if (!candidate || selected.some(entry => entry.moduleName !== candidate.moduleName ||
            entry.code !== candidate.code || !isDeepStrictEqual(entry.verification, candidate.verification)) ||
            authData?.principalType !== "customer" || typeof request.tenant !== "string" || !request.tenant ||
            authData.tenant !== request.tenant || typeof authData.entCode !== "string" || !authData.entCode ||
            typeof authorization !== "string" || !/^Bearer [^\s]+$/i.test(authorization)) this.deny();

        const { moduleName, code, verification } = candidate;
        const proof = headers[verification.header];
        if (proof !== undefined && (typeof proof !== "string" || !proof.trim() || proof.length > 8192)) this.deny();
        const payload = { storeCode, ...(proof !== undefined && { proof }) };
        const modules = SERVICE.DefaultModuleService;
        const targetAuthority = { publication: "OPERATIONAL" };
        const owner = { moduleName, connectionName: moduleName, targetAuthority };
        const local = modules.isLocalModuleActive(moduleName) && modules.isCurrentRuntimeAuthority(targetAuthority);
        const call = local ? {
            ...owner,
            serviceName: verification.serviceName,
            operationName: verification.operationName,
            request: { tenant: request.tenant, authData, authorization, payload,
                httpRequest: { headers: { origin: headers.origin } } },
        } : {
            ...owner,
            local: false,
            apiName: verification.path,
            methodName: "POST",
            tenant: request.tenant,
            request: { tenant: request.tenant },
            requestBody: payload,
            header: { Authorization: authorization, "X-Enterprise-Code": authData.entCode,
                ...(typeof headers.origin === "string" && { Origin: headers.origin }) },
            secureTransport: { required: true },
            followRedirects: false,
            maxAttempts: 1,
        };
        let result;
        try {
            result = await SERVICE.DefaultLoggerService.runSensitiveOperation(call,
                () => local ? modules.invokeLocalModule(call) : modules.invokeModule(call));
        } catch {
            this.deny();
        }
        for (let level = 0; level <= 4; level++) {
            if (!result || typeof result !== "object" || Array.isArray(result) || result.error ||
                result.failed === true || result.success === false || result.acknowledged === false ||
                (result.errors !== undefined && (!Array.isArray(result.errors) || result.errors.length))) this.deny();
            if (result.moduleName !== undefined) break;
            if (level === 4 || result.code !== undefined && !/^SUC_/.test(result.code)) this.deny();
            result = result.data ?? result.result;
        }
        if (result?.tenant !== request.tenant || result.storeCode !== storeCode ||
            result.moduleName !== moduleName || result.code !== code ||
            !selected.some(entry => entry.applicationCode === result.applicationCode)) this.deny();
        return { moduleName, code, applicationCode: result.applicationCode };
    },

    /** Uses the existing access-denial envelope without disclosing proof or identity details. */
    deny: function () {
        throw new CLASSES.NodicsError("ERR_AUTH_00003", "Checkout channel verification is unavailable");
    },
};
