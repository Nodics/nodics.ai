/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module checkoutCore/test/checkoutSalesChannelIngress.test
 * @description Checks sales-channel admission at Checkout, including attempts to substitute the source in an
 *   incoming request.
 * @layer test
 * @owner checkoutCore
 * @override Extend the checkoutCore test fixtures and expectations when this owner contract changes.
 */

"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const ingress = require("../src/service/defaultCheckoutSalesChannelIngressService");
const metadata = require("../../../../../../nodics.accelerators/modules/waste/modules/eWaste/package.json")
    .nodics.salesChannelSources.find(source => source.code === "telegram");
const marketplace = require("../../../../../../nodics.accelerators/modules/waste/modules/eWaste/src/service/defaultEWasteMarketplaceService");
const controller = require("../../../../../../nodics.accelerators/modules/waste/modules/eWaste/src/controller/defaultEWasteExperienceController");

const tenant = "testTenant";
const storeCode = "testStore";
const verification = { ...metadata.verification };
const sourceRef = { moduleName: "eWaste", code: "telegram", applicationCode: "CIRCA_EWASTE" };
const admitted = { ...sourceRef, tenant, storeCode };
const authData = { principalType: "customer", tenant, entCode: "shopperEnterprise", loginId: "buyer" };
const request = { tenant, enterpriseCode: "merchantEnterprise", authData, authorization: "Bearer fixture-token",
    httpRequest: { headers: {} }, payload: { channelCode: "forged", sourceRef } };
const safe = { code: "ERR_AUTH_00003" };
let sources, calls;

test.beforeEach(() => {
    sources = [{ ...sourceRef, verification }];
    calls = [];
    global.CLASSES = { NodicsError: class extends Error {
        constructor(code, message) { super(message); this.code = code; }
    } };
    global.SERVICE = {
        DefaultStoreSalesChannelService: { discoverSources: () => sources },
        DefaultModuleService: {
            isLocalModuleActive: () => false,
            isCurrentRuntimeAuthority: () => true,
            invokeModule: async options => { calls.push(options); return { result: { data: admitted } }; },
            invokeLocalModule: async options => { calls.push(options); return admitted; },
        },
        DefaultLoggerService: {
            runSensitiveOperation: async (_call, execute) => execute(),
            assertSensitiveRequest: () => undefined,
        },
    };
});
test.afterEach(() => { delete global.CLASSES; delete global.SERVICE; });

test("ordinary placement ignores caller-supplied channel and source fields", async () => {
    assert.equal(await ingress.resolve(request, storeCode), undefined);
    assert.deepEqual(calls, []);
});

test("remote channel evidence uses the buyer's bearer, exact tenant and verified HTTPS", async () => {
    const withProof = { ...request, httpRequest: { headers: { [verification.header]: "opaque-proof" } } };
    assert.deepEqual(await ingress.resolve(withProof, storeCode), sourceRef);
    const [call] = calls;
    assert.deepEqual(call.header, { Authorization: request.authorization, "X-Enterprise-Code": authData.entCode });
    assert.deepEqual(call.requestBody, { storeCode, proof: "opaque-proof" });
    assert.equal(call.tenant, tenant);
    assert.equal(call.apiName, verification.path);
    assert.deepEqual(call.targetAuthority, { publication: "OPERATIONAL" });
    assert.deepEqual(call.secureTransport, { required: true });
    assert.equal(call.followRedirects, false);
});

test("bound sessions require the owner and can revalidate locally without sending a launch proof", async () => {
    SERVICE.DefaultModuleService.isLocalModuleActive = () => true;
    const bound = { ...request, authData: { ...authData, externalIdentityLinkCode: "session-identity" } };
    assert.deepEqual(await ingress.resolve(bound, storeCode), sourceRef);
    assert.deepEqual(calls[0].request.payload, { storeCode });
    assert.equal(calls[0].serviceName, verification.serviceName);
    sources = [];
    await assert.rejects(ingress.resolve(bound, storeCode), safe);
});

test("ambiguous declarations and foreign evidence refuse rather than choosing a channel", async () => {
    const withProof = { ...request, httpRequest: { headers: { [verification.header]: "opaque-proof" } } };
    sources.push({ ...sourceRef, moduleName: "anotherApp", verification });
    await assert.rejects(ingress.resolve(withProof, storeCode), safe);
    assert.deepEqual(calls, []);
    sources.pop();
    SERVICE.DefaultModuleService.invokeModule = async () => ({ ...admitted, storeCode: "foreignStore" });
    await assert.rejects(ingress.resolve(withProof, storeCode), safe);
});

test("a verifier refusal at any response layer cannot attribute the order to a channel", async () => {
    const withProof = { ...request, httpRequest: { headers: { [verification.header]: "opaque-proof" } } };
    for (const response of [{ code: "ERR_AUTH_00003", data: admitted }, { failed: true, result: admitted },
        { data: { success: false, result: admitted } }, { result: { ...admitted, acknowledged: false } }]) {
        SERVICE.DefaultModuleService.invokeModule = async () => response;
        await assert.rejects(ingress.resolve(withProof, storeCode), safe);
    }
});

test("one verifier can prove an exact application without selecting a sibling application", async () => {
    const withProof = { ...request, httpRequest: { headers: { [verification.header]: "opaque-proof" } } };
    sources.push({ ...sourceRef, applicationCode: "anotherApplication", verification });
    assert.deepEqual(await ingress.resolve(withProof, storeCode), sourceRef);
    assert.equal(calls.length, 1);
    SERVICE.DefaultModuleService.invokeModule = async () => ({ ...admitted, applicationCode: "inactiveApplication" });
    await assert.rejects(ingress.resolve(withProof, storeCode), safe);
});

test("eWaste verifies only the exact adopted Store and returns no raw identity or launch proof", async () => {
    const owner = {
        ...marketplace,
        experience: () => ({
            settings: () => ({ application: { code: sourceRef.applicationCode } }),
            store: () => ({ customer: req => assert.equal(req.authData.loginId, "buyer") }),
        }),
        readBinding: async () => ({ storeCode }),
        catalogueFailure: message => { throw new Error(message); },
    };
    SERVICE.DefaultEWasteMarketplaceService = owner;
    SERVICE.DefaultSecuredRequestPipelineService = {
        hasAcceptedTokenType: req => req.router.authTokenTypes.includes(req.authData.tokenType),
        hasAccessGroup: req => req.router.accessGroups.some(group => req.authData.userGroups.includes(group)),
        hasRoutePermission: req => req.authData.permissions.includes(req.router.permission),
    };
    SERVICE.DefaultEWasteChannelAuthenticationService = {
        origin: async (proof, req, channel) => {
            assert.deepEqual([proof, req.tenant, channel], ["opaque-proof", tenant, "TELEGRAM"]);
            return { channel, subject: "private-subject" };
        },
    };
    const ownerAuth = { ...authData, tokenType: "access", userGroups: ["customerUserGroup"],
        permissions: ["waste.asset.own.read"] };
    const ownerRequest = { ...request, authData: ownerAuth, httpRequest: { body: { storeCode, proof: "opaque-proof",
        tenant: "foreignTenant", channelCode: "forged" } } };
    assert.deepEqual(await controller.checkoutChannelSource(ownerRequest), { data: admitted });
    await assert.rejects(controller.checkoutChannelSource({ ...ownerRequest,
        httpRequest: { body: { storeCode: "foreignStore", proof: "opaque-proof" } },
    }), /Checkout channel verification is unavailable/);
    const ownerPayload = { storeCode, proof: "opaque-proof" };
    await assert.rejects(owner.checkoutChannelSource({ ...ownerRequest,
        authData: { ...ownerAuth, permissions: [] }, payload: ownerPayload,
    }), /Checkout channel verification is unavailable/);
    let reads = 0;
    owner.readBinding = async () => ({ storeCode: ++reads === 1 ? storeCode : "replacementStore" });
    await assert.rejects(owner.checkoutChannelSource({ ...ownerRequest, payload: ownerPayload }),
        /Checkout channel verification is unavailable/);
});
