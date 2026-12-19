/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/test/mediaEncodedPhotoContract
 * @description Verifies bounded encoded customer intake, immutable replay and retained Media ownership.
 * @layer test
 * @owner media
 * @override Extend the media test fixtures and expectations when this owner contract changes.
 */
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict"), crypto = require("node:crypto");
const service = require("../src/service/storage/defaultCustomerMediaService");
class NodicsError extends Error { constructor(code, message) { super(message); this.code = code; } }
let saved, writes;
const ownerService = { ...service, owner: async request => request.authData.code };
const request = () => ({ authData: { tenant: "test", code: "owner" }, payload: {
  mimeType: "image/png", contentBase64: Buffer.from("photo").toString("base64"), idempotencyKey: "upload-command", originalFileName: "my-phone.png", ownerReference: "attacker", storageKey: "/untrusted" } });
beforeEach(() => {
  saved = null; writes = 0;
  global.CLASSES = { NodicsError };
  global.CONFIG = { get: () => ({ customerUploads: { enabled: true, maximumBytes: 1024, folderCode: "customerPhotos" } }) };
  global.SERVICE = {
    DefaultMediaReferenceLookupService: { loadReference: async () => { if (!saved) throw new NodicsError("ERR_MED_00008"); return saved; } },
    DefaultMediaUploadService: { upload: async input => {
      writes++; assert.equal(input.ownerReference, "owner"); assert.equal(input.storageKey, undefined);
      saved = { code: input.mediaCode, ownerType: "CUSTOMER", ownerReference: input.ownerReference, mimeType: "image/png",
        originalFileName: input.files[0].originalFileName, checksumAlgorithm: "sha512", checksum: crypto.createHash("sha512").update(input.files[0].buffer).digest("hex") };
      return saved;
    } },
  };
});
afterEach(() => { delete global.CLASSES; delete global.CONFIG; delete global.SERVICE; });
test("encoded intake retains original filename and reuses the same owner-bound photo", async () => {
  const first = await ownerService.uploadEncoded(request());
  assert.equal(first.originalFileName, "my-phone.png");
  assert.equal(first.checksumAlgorithm, "sha512");
  const changed = request();
  changed.payload.mimeType = "image/jpeg";
  await assert.rejects(ownerService.uploadEncoded(changed), { code: "ERR_MED_00007" });
  assert.equal((await ownerService.uploadEncoded(request())).code, first.code);
  assert.equal(writes, 1);
});
test("oversize, invalid formats, altered bytes and foreign replay cannot write media", async () => {
  for (const delta of [{ mimeType: "text/html" }, { contentBase64: "invalid" }, { contentBase64: Buffer.alloc(1025).toString("base64") }]) {
    const input = request(); Object.assign(input.payload, delta);
    await assert.rejects(ownerService.uploadEncoded(input), { code: "ERR_MED_00007" });
  }
  assert.equal(writes, 0);
  await ownerService.uploadEncoded(request());
  const changed = request(); changed.payload.contentBase64 = Buffer.from("other-photo").toString("base64");
  await assert.rejects(ownerService.uploadEncoded(changed), { code: "ERR_MED_00007" });
  saved.ownerReference = "other";
  await assert.rejects(ownerService.uploadEncoded(request()), { code: "ERR_MED_00007" });
  assert.equal(writes, 1);
});


test("customer lookup forwards the verified caller credential rather than runtime authority", async () => {
 const input = {tenant:'test',authData:{tenant:'test',entCode:'enterprise',principalType:'customer',tokenType:'access',loginId:'person'},
  authorization:'Bearer customer-test-token',payload:{authorization:'Bearer attacker'}};
 const identity = {contractVersion:1,tenant:'test',enterpriseCode:'enterprise',customer:{code:'CUSTOMER_CODE',loginId:'person'}};
 SERVICE.DefaultModuleService = {invokeModule:async call=>{
  assert.deepEqual(call.header,{Authorization:'Bearer customer-test-token','X-Enterprise-Code':'enterprise'});
  assert.equal(call.tenant,'test');assert.equal(call.apiName,'/customer/identity');assert.equal(call.methodName,'GET');
  assert.equal(call.requestBody,undefined);assert.deepEqual(call.secureTransport,{required:true});assert.equal(call.followRedirects,false);
  return {code:'SUC_PRFL_00000',data:identity};
 }};
 assert.equal(await service.owner(input),'CUSTOMER_CODE');
 for(const delta of [{authorization:undefined},{tenant:'other'},{authData:{...input.authData,principalType:'service'}},
  {authData:{...input.authData,enterpriseCode:'other'}},{authData:{...input.authData,tokenType:'refresh'}}])
  await assert.rejects(service.owner({...input,...delta}),{code:'ERR_MED_00007'});
 for(const response of [
  {result:[identity.customer]}, {code:'ERR_AUTH',data:identity},{code:'SUC_PRFL_00000',errors:[{}],data:identity},
  ...[{tenant:'other'},{enterpriseCode:'other'},{contractVersion:2},{customer:{code:'OTHER',loginId:'other'}}]
    .map(values=>({code:'SUC_PRFL_00000',data:{...identity,...values}}))]){
  SERVICE.DefaultModuleService.invokeModule=async()=>response;
  await assert.rejects(service.owner(input),{code:'ERR_MED_00007'});
 }
 SERVICE.DefaultModuleService.invokeModule=async()=>{input.tenant='changed'; return {code:'SUC_PRFL_00000',data:identity};};
 await assert.rejects(service.owner(input),{code:'ERR_MED_00007'});
});


test("controller forwards transport authorization and ignores body credentials", async () => {
  const controller = require("../src/controller/storage/defaultCustomerMediaController");
  SERVICE.DefaultCustomerMediaService = { uploadEncoded: async input => {
    assert.equal(input.authorization, "Bearer trusted-session");
    assert.equal(input.tenant, "test");
    return { code: "PHOTO" };
  } };
  assert.deepEqual(await controller.uploadEncoded({ tenant: "test", authData: { principalType: "customer" },
    httpRequest: { headers: { authorization: "Bearer trusted-session" }, body: { authorization: "Bearer attacker" } }
  }), { data: { code: "PHOTO" } });
});

test("controller forwards trusted internal encoded owner payload", async () => {
  const controller = require("../src/controller/storage/defaultCustomerMediaController");
  const body = { mimeType: "image/png", contentBase64: "cGhvdG8=", owner: { code: "CUSTOMER" } };
  SERVICE.DefaultCustomerMediaService = { uploadInternalEncoded: async input => {
    assert.equal(input.tenant, "test");
    assert.deepEqual(input.authData, { tokenType: "service", principalType: "service" });
    assert.equal(input.authorization, "Bearer service-token");
    assert.deepEqual(input.payload, body);
    return { code: "INTERNAL_PHOTO" };
  } };
  assert.deepEqual(await controller.uploadInternalEncoded({ tenant: "test",
    authData: { tokenType: "service", principalType: "service" },
    httpRequest: { headers: { authorization: "Bearer service-token" }, body }
  }), { data: { code: "INTERNAL_PHOTO" } });
  assert.deepEqual(await controller.uploadInternalEncoded({ tenant: "test",
    authData: { tokenType: "service", principalType: "service" },
    httpRequest: { headers: { authorization: "Bearer service-token" } },
    body
  }), { data: { code: "INTERNAL_PHOTO" } });
});

test("internal encoded owner accepts bounded framework service token shape", async () => {
  const trusted = { tenant: "test", payload: { owner: { tenant: "test", code: "CUSTOMER", loginId: "customer", principalType: "customer" } },
    authData: { tenant: "test", tokenType: "service", serviceId: "waste-runtime", runtimeScope: { instanceCode: "waste-1" } } };
  assert.equal(service.internalOwner(trusted), "CUSTOMER");
  await assert.rejects(async () => service.internalOwner({
    ...trusted,
    authData: { tenant: "test", tokenType: "access", serviceId: "waste-runtime" },
  }), { code: "ERR_MED_00007" });
});

test("internal evidence reads keep request tenant and return bounded media bytes", async () => {
  const bytes = Buffer.from("<svg/>");
  global.CONFIG = { get: key => key === "defaultTenant" ? "fallbackTenant" : ({
    evidenceRead: { maximumBytes: 1024, publicPreviewMimeTypes: ["image/svg+xml"] }
  }) };
  global.SERVICE = {
    DefaultMediaReferenceLookupService: { loadReference: async (context, type, code) => {
      assert.equal(context.tenant, "requestTenant");
      assert.equal(context.authData.tenant, "requestTenant");
      assert.equal(context.authData.tokenType, "service");
      assert.equal(type, "MEDIA");
      assert.equal(code, "sample-public-photo");
      return { code, ownerType: "APPLICATION", ownerReference: "CIRCA_EWASTE", access: "PUBLIC",
        mimeType: "image/svg+xml", providerCode: "local", storageKey: "samples/sample.svg" };
    } },
    DefaultMediaStorageProviderRegistryService: { read: async input => {
      assert.equal(input.maximumBytes, 1024);
      assert.equal(input.storageKey, "samples/sample.svg");
      return bytes;
    } },
  };
  const response = await service.read({ tenant: "requestTenant", internalEvidenceRead: true,
    authData: { tokenType: "service", principalType: "service" }, code: "sample-public-photo" });
  assert.equal(response.previewType, "PUBLIC_MEDIA");
  assert.equal(response.contentBase64, bytes.toString("base64"));
});
