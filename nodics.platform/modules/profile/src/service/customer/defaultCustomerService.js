/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.platform/modules/profile/src/service/customer/defaultCustomerService
 * @description Implements profile default customer service business behavior and extension logic.
 * @layer service
 * @owner profile
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const { isDeepStrictEqual } = require("node:util");
const { confirmedGeneratedInsertRow, isCompleteGeneratedFind, isConfirmedGeneratedRevisionUpdate } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const accountInput = Symbol("validated account name");
module.exports = {
  /** Imports reviewed Customer personas through Profile's private first-use owner. */
  ensurePrivateSampleActors: function (request) {
    return SERVICE.DefaultProfileSampleActorService.ensureActors(request, "customer");
  },
  /** Preserves installed bootstrap identities; only private nImport Init may create missing records. */
  ensureBootstrapAll: function (request) {
    return SERVICE.DefaultMandatoryIdentityBootstrapService.ensureBootstrapAll(this, "customer", request);
  },
  /** Use the existing membership and sensitive-request checks for self-service, with optimistic name updates. */
  account: async function (request, update) {
    const fail = () => { throw new CLASSES.NodicsError("ERR_AUTH_00003"); };
    SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
    if (update === "recovery") {
      const identity=await this.currentIdentity(request,accountInput);
      return SERVICE.DefaultCustomerRecoveryService.enrollment(request,identity);
    }
    if (update === "onboardingReview") {
      const identity = await this.currentIdentity(request,accountInput);
      return SERVICE.DefaultCustomerEligibilityDecisionGovernanceService.reviewConsent(request,identity);
    }
    if (update === "addresses" || update === "changeAddress") return this.addressBook(request, update === "changeAddress");
    const input = structuredClone(request.httpRequest?.body ?? request.body ?? {});
    if (!input || Object.getPrototypeOf(input) !== Object.prototype ||
        Object.keys(input).sort().join(",") !== (update ? "expectedVersion,firstName,lastName" : "") ||
        [request.body, request.payload].some(body => body && Object.keys(body).length && !isDeepStrictEqual(input, body))) fail();
    const { tenant, authData } = request;
    const actor = structuredClone(authData);
    const read = async () => {
      const identity = await this.currentIdentity(request, accountInput);
      const row = await this.findByLoginId({ tenant, loginId: actor.loginId, options: { recursive: false, skipItemCache: true } });
      if (tenant !== request.tenant || !isDeepStrictEqual(request.authData, actor) ||
          !isDeepStrictEqual(input, request.httpRequest?.body ?? request.body ?? {}) ||
          row?.code !== identity.customer.code || row.active !== true || row.loginId !== actor.loginId ||
          (row.tenant !== undefined && row.tenant !== tenant) || typeof row.name?.firstName !== "string" ||
          (row.name.lastName != null && typeof row.name.lastName !== "string") ||
          (row.authVersion !== undefined && row.authVersion !== actor.authVersion)) fail();
      const profile = { firstName: row.name.firstName, lastName: row.name.lastName ?? "" };
      const version = require("node:crypto").createHash("sha256")
        .update(JSON.stringify([tenant, actor.entCode, row.code, profile])).digest("hex");
      return { row, result: { ...profile, version } };
    };
    const { row, result } = await read();
    if (!update) return result;
    const { firstName, lastName } = input;
    if (input.expectedVersion !== result.version || !firstName ||
        ![firstName, lastName].every(name => typeof name === "string" && name.trim() === name &&
          name.length <= 100 && !/[\x00-\x1f\x7f<>]/.test(name))) fail();
    if (firstName === result.firstName && lastName === result.lastName) return result;
    const changed = await this.update({ tenant, authData, options: { recursive: false, upsert: false },
      query: { code: row.code, active: true, loginId: actor.loginId, "name.firstName": row.name.firstName,
        "name.lastName": row.name.lastName === undefined ? { $exists: false } : row.name.lastName,
        authVersion: row.authVersion === undefined ? { $exists: false } : row.authVersion },
      model: { $set: { "name.firstName": firstName, "name.lastName": lastName } } });
    if (changed?.code !== "SUC_UPD_00000" || changed.error || changed.failed || changed.result?.acknowledged !== true ||
        changed.result.matchedCount !== 1 || changed.result.modifiedCount !== 1) fail();
    const after = (await read()).result;
    if (after.firstName !== firstName || after.lastName !== lastName) fail();
    return after;
  },
  /**
   * Resolve linked addresses for this signed customer. Replace a link atomically instead of rewriting past order destinations.
   * @param {Object} request Original private Profile request.
   * @param {boolean} change Whether the caller submitted one expected book revision.
   * @returns {Promise<Object>} Fresh normalized addresses and their scoped revision.
   */
  addressBook: async function (request, change) {
    const fail = () => { throw new CLASSES.NodicsError("ERR_AUTH_00003"); };
    SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
    const payload = () => request.httpRequest?.body ?? request.body ?? {};
    const input = structuredClone(payload()), actor = structuredClone(request.authData), tenant = request.tenant;
    const shape = (row, names) => row && Object.getPrototypeOf(row) === Object.prototype &&
      isDeepStrictEqual(Object.keys(row).sort(), [...names].sort());
    const verify = () => {
      if (request.tenant !== tenant || !isDeepStrictEqual(actor, request.authData) ||
          !isDeepStrictEqual(input, payload()) || [request.body, request.payload].some(body =>
            body && Object.keys(body).length && !isDeepStrictEqual(input, body))) fail();
    };
    const fields = ["addressLine1", "city", "state", "postalCode", "countryCode"];
    const valid = value => typeof value === "string" && value.length <= 160 && value.length &&
      value.trim() === value && !/[\x00-\x1f\x7f<>]/.test(value);
    if (!shape(input, change ? ["expectedVersion", "action", ...(input?.action === "ADD" ? [] : ["code"]),
        ...(input?.action === "REMOVE" ? [] : ["address"])] : []) || change &&
        (!["ADD", "REPLACE", "REMOVE"].includes(input.action) ||
        input.action !== "REMOVE" && (!shape(input.address, fields) || !fields.every(key => valid(input.address[key])) ||
          !/^[A-Z]{2}$/.test(input.address.countryCode)))) fail();
    const store = SERVICE.DefaultAddressService;
    const base = { tenant, authData:actor, options:{ recursive:false, skipItemCache:true, upsert:false } };
    const read = async () => {
      const identity = await this.currentIdentity(request, accountInput);
      const person = await this.findByLoginId({ ...base, loginId:actor.loginId });
      verify();
      const codes = person?.addresses === undefined ? [] : person.addresses;
      if (person?.active !== true || person.code !== identity.customer.code || person.loginId !== actor.loginId ||
          (person.authVersion !== undefined && person.authVersion !== actor.authVersion) ||
          (person.tenant !== undefined && person.tenant !== tenant) || !Array.isArray(codes) ||
          new Set(codes).size !== codes.length || !codes.every(valid)) fail();
      const owner = { ownerId:actor.loginId, ownerType:"customer", active:true };
      const records = [];
      for (const code of codes) {
        const page = await store.get({ ...base, skipcache:true, query:{ code, ...owner }, searchOptions:{ pageNumber:1, pageSize:2 } });
        const address = page?.result?.[0];
        if (!isCompleteGeneratedFind(page, 1) || address?.code !== code ||
            (address.tenant !== undefined && address.tenant !== tenant) ||
            Object.keys(owner).some(key => address[key] !== owner[key]) ||
            !fields.every(key => typeof address[key] === "string")) fail();
        records.push({ code, ...Object.fromEntries(fields.map(key => [key, address[key]])) });
      }
      verify();
      const version = require("node:crypto").createHash("sha256")
        .update(JSON.stringify([tenant, actor.entCode, person.code, records])).digest("hex");
      return { person, owner, result:{ version, addresses:records } };
    };
    const { person, owner, result } = await read();
    if (!change) return result;
    const previous = result.addresses.findIndex(address => address.code === input.code);
    if (result.version !== input.expectedVersion || input.action !== "ADD" && previous < 0) fail();
    const next = [...result.addresses];
    const replacement = input.address && { code:"address-" + require("node:crypto").randomUUID(), ...input.address };
    if (input.action === "ADD") next.push(replacement);
    else next.splice(previous, 1, ...(replacement ? [replacement] : []));
    const binding = { tenant, moduleName:"profile" };
    const transaction = SERVICE.DefaultDatabaseTransactionService;
    const support = transaction?.capabilities?.(binding);
    if (!support?.multiRecordAtomic || !support.contextPropagation) fail();
    await transaction.execute(binding, async transactionContext => {
      verify();
      if (!transactionContext) fail();
      if (replacement) {
        const model = { ...replacement, ...owner, type:"home", isPrimery:false };
        const inserted = confirmedGeneratedInsertRow(await store.save({ ...base, transactionContext, model }));
        if (!inserted || Object.keys(model).some(key => inserted[key] !== model[key])) fail();
      }
      verify();
      const query = { code:person.code, active:true, loginId:actor.loginId,
        addresses:person.addresses === undefined ? { $exists:false } : { $eq:result.addresses.map(row => row.code) },
        authVersion:person.authVersion === undefined ? { $exists:false } : person.authVersion };
      if (!isConfirmedGeneratedRevisionUpdate(await this.update({ ...base, transactionContext, query,
          model:{ $set:{ addresses:next.map(row => row.code) } } }))) fail();
      verify();
    });
    const after = (await read()).result;
    if (!isDeepStrictEqual(after.addresses, next)) fail();
    return after;
  },
  /** Projects only the signed customer's current business identity; callers cannot select another account. */
  currentIdentity: async function (request, admission) {
    const fail = () => {
      throw new CLASSES.NodicsError("ERR_AUTH_00003");
    };
    const empty = (value) =>
      value === undefined ||
      (value &&
        Object.getPrototypeOf(value) === Object.prototype &&
        Reflect.ownKeys(value).length === 0);
    const auth = request.authData,
      tenant = request.tenant;
    if (
      !auth ||
      auth.principalType !== "customer" ||
      auth.tokenType !== "access" ||
      auth.isSystem ||
      auth.tenant !== tenant ||
      !auth.loginId ||
      !auth.entCode ||
      [
        request.query,
        request.httpRequest?.query,
        ...(admission === accountInput ? [] : [request.body, request.payload, request.httpRequest?.body]),
      ].some((value) => !empty(value))
    )
      fail();
    SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
    const pin = structuredClone(auth);
    const bound = () => {
      if (
        !isDeepStrictEqual(request.authData, pin) ||
        request.tenant !== tenant ||
        [request.tenantCode, pin.tenantCode].some(
          (value) => value !== undefined && value !== tenant,
        ) ||
        [
          pin.enterpriseCode,
          request.enterpriseCode,
          request.entCode,
          request.httpRequest?.headers?.["x-enterprise-code"],
        ].some((value) => value !== undefined && value !== pin.entCode)
      )
        fail();
    };
    bound();
    await SERVICE.DefaultEnterpriseMembershipService.verifyAuthenticatedActor(
      request,
    );
    bound();
    const customer = await this.findByLoginId({
      tenant,
      loginId: pin.loginId,
      options: { recursive: false, skipItemCache: true },
    });
    bound();
    if (
      customer?.active !== true ||
      customer.loginId !== pin.loginId ||
      typeof customer.code !== "string" ||
      !customer.code.trim() ||
      customer.code.length > 191 ||
      (customer.tenant !== undefined && customer.tenant !== tenant)
    )
      fail();
    return {
      contractVersion: 1,
      tenant,
      enterpriseCode: pin.entCode,
      customer: { code: customer.code, loginId: customer.loginId },
    };
  },
  /**
   * Retrieves by login id information.
   *
   * @param {*} request Method input.
   * @returns {*} Method result.
   */
  findByLoginId: function (request) {
    return new Promise((resolve, reject) => {
      this.get({
        tenant: request.tenant,
        authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
        options: {
          recursive: request.options?.recursive !== false,
          skipItemCache: request.options?.skipItemCache === true,
        },
        searchOptions: { pageSize: 2, pageNumber: 1 },
        query: {
          loginId: request.loginId,
        },
      })
        .then(async (customers) => {
          const fresh =
            request.options?.skipItemCache === true &&
            request.options?.recursive === false;
          if (
            fresh &&
            (!isCompleteGeneratedFind(customers, 1) ||
              customers.count !== 1 ||
              customers.result[0]?.loginId !== request.loginId ||
              !customers.result[0]?._id)
          )
            throw new CLASSES.NodicsError("ERR_AUTH_00001");
          if (customers.result.length !== 1) {
            reject(
              new CLASSES.NodicsError("ERR_PRFL_00003", "Invalid login id"),
            );
          } else {
            let customer = customers.result[0];
            if (fresh && !customer.authenticationIdentity) {
              const owner = SERVICE.DefaultEnterpriseMembershipService;
              if (typeof owner?.groups !== "function")
                throw new CLASSES.NodicsError("ERR_AUTH_00001");
              const groups = await owner.groups(
                request.tenant,
                customer.userGroups,
              );
              customer = {
                ...customer,
                userGroups: groups,
                userGroupCodes: UTILS.getUserGroupCodes(groups),
                userGroupPermissions: UTILS.getUserGroupPermissions(groups),
              };
            }
            resolve(customer);
          }
        })
        .catch((error) => {
          reject(error);
        });
    });
  },
  /**
   * Validates customer exist rules.
   *
   * @param {*} request Method input.
   * @returns {*} Method result.
   */
  isCustomerExist: async function (request) {
    const customers = await this.get({
      tenant: request.tenant,
      authData: request.authData || SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
      query: { loginId: request.loginId },
      options: { recursive: false, skipItemCache: true },
      searchOptions: { pageNumber: 1, pageSize: 2 },
    });
    if (!isCompleteGeneratedFind(customers, 1) ||
        customers.result.some(customer => customer.loginId !== request.loginId))
      throw new CLASSES.NodicsError("ERR_PRFL_00003", "Customer lookup could not be confirmed");
    if (!customers.result.length)
      throw new CLASSES.NodicsError("ERR_PRFL_00005", "Customer not found");
    return { code: "SUC_PRFL_00002" };
  },
  /** Adds reviewed reference groups to existing native customers without replaying credentials. */
  addReferenceGroupsAll: async function (request) {
    const fail = () => {
      throw new CLASSES.NodicsError("ERR_PROFILE_CREDENTIAL_OWNERSHIP");
    };
    const plain = (value) => value && Object.getPrototypeOf(value) === Object.prototype;
    const key = (value, maximum = 192) => typeof value === "string" &&
      value.length > 0 && value.length <= maximum && value.trim() === value;
    const codes = (value) => Array.isArray(value) && value.length > 0 &&
      value.length <= 100 && value.every((item) => key(item)) &&
      new Set(value).size === value.length;
    const rows = (response, maximum) => {
      if (!isCompleteGeneratedFind(response, maximum) || response.count !== response.result.length) fail();
      return response.result;
    };
    const reference = (value) => typeof value === "string" ? value :
      typeof value?.toHexString === "function" ? value.toHexString() : undefined;
    const models = request?.models;
    if (!key(request?.tenant) || !Array.isArray(models) || models.length < 1 || models.length > 100 ||
        !plain(request.authData) || !Array.isArray(request.authData.userGroups) ||
        !request.authData.userGroups.length) fail();
    const identities = new Set(), logins = new Set(), requiredGroups = new Set();
    const instructions = models.map((model) => {
      if (!plain(model) || Object.keys(model).sort().join("|") !==
          "code|expectedGroupCodes|groupCodes|loginId" || !key(model.code) ||
          !key(model.loginId, 320) || !codes(model.expectedGroupCodes) || !codes(model.groupCodes) ||
          identities.has(model.code) || logins.has(model.loginId) ||
          model.groupCodes.some((group) => model.expectedGroupCodes.includes(group))) fail();
      identities.add(model.code);
      logins.add(model.loginId);
      model.expectedGroupCodes.forEach((group) => requiredGroups.add(group));
      model.groupCodes.forEach((group) => requiredGroups.add(group));
      return { ...model, expectedGroupCodes: [...model.expectedGroupCodes], groupCodes: [...model.groupCodes] };
    });
    const read = async (service, query, maximum) => rows(await service.get({
      tenant: request.tenant, authData: request.authData, query,
      options: { recursive: false, skipItemCache: true },
      searchOptions: { pageSize: maximum + 1, pageNumber: 1 },
    }), maximum);
    if (typeof SERVICE.DefaultUserGroupService?.get !== "function") fail();
    const groups = await read(SERVICE.DefaultUserGroupService,
      { code: { $in: [...requiredGroups] }, active: true }, requiredGroups.size);
    if (groups.length !== requiredGroups.size ||
        new Set(groups.map((group) => group.code)).size !== groups.length ||
        groups.some((group) => group.active !== true || !requiredGroups.has(group.code))) fail();
    const customerRead = async (instruction) => {
      const records = await read(this,
        { $or: [{ code: instruction.code }, { loginId: instruction.loginId }] }, 1);
      if (records.length !== 1) fail();
      const record = records[0];
      if (!record?._id || record.code !== instruction.code || record.loginId !== instruction.loginId ||
          record.active !== true || record.disabled || record.registrationSuspended ||
          record.authenticationIdentity || record.principalType !== "customer" ||
          record.apiKey || record.apiKeyHash || !codes(record.userGroups) || !reference(record.password) ||
          (record.authVersion !== undefined && (!Number.isInteger(record.authVersion) ||
            record.authVersion < 0 || record.authVersion >= 2147483647))) fail();
      return { ...record, userGroups: [...record.userGroups] };
    };
    const prepared = [];
    for (const instruction of instructions) {
      const original = await customerRead(instruction);
      const desired = [...instruction.expectedGroupCodes, ...instruction.groupCodes];
      const current = JSON.stringify(original.userGroups);
      if (current !== JSON.stringify(instruction.expectedGroupCodes) && current !== JSON.stringify(desired)) fail();
      prepared.push({ instruction, original, desired });
    }
    const result = [];
    for (const { instruction, original, desired } of prepared) {
      if (JSON.stringify(original.userGroups) !== JSON.stringify(desired)) {
        const retained = (value) => value === undefined ? { $exists: false } : value;
        const updated = await this.update({
          tenant: request.tenant, authData: request.authData,
          query: {
            _id: original._id, code: original.code, loginId: original.loginId,
            active: true, principalType: "customer", userGroups: original.userGroups,
            password: original.password, authVersion: retained(original.authVersion),
            authenticationIdentity: retained(original.authenticationIdentity),
            disabled: retained(original.disabled), registrationSuspended: retained(original.registrationSuspended),
          },
          model: { userGroups: desired }, options: { returnModified: true },
        });
        if (!isConfirmedGeneratedRevisionUpdate(updated)) fail();
        const current = await customerRead(instruction);
        if (String(current._id) !== String(original._id) ||
            reference(current.password) !== reference(original.password) ||
            JSON.stringify(current.userGroups) !== JSON.stringify(desired) ||
            current.principalType !== original.principalType ||
            current.authVersion === undefined || current.authVersion <= (original.authVersion || 0)) fail();
      }
      result.push({ code: instruction.code });
    }
    return { result };
  },
  /**
   * Registers a bounded batch with fresh explicit placement and private per-record import admission; existing matching identities are preserved.
   * @param {Object} request Original admitted batch or existing trusted registration context.
   * @returns {Promise<Object>} Registered or existing Customer code results.
   */
  signUpAll: async function (request) {
    const models = request.models || [];
    if (!Array.isArray(models) || models.length > 100)
      throw new CLASSES.NodicsError(
        "ERR_PRFL_00003",
        "A bounded customer batch is required",
      );
    const registration = SERVICE.DefaultCustomerRegistrationService;
    if (
      typeof registration?.resolveRegistrationPlacement !== "function" ||
      typeof registration.withRegistrationPlacement !== "function" ||
      typeof registration.withRegistrationBatchPlacement !== "function"
    )
      throw new CLASSES.NodicsError("ERR_PROFILE_MEMBERSHIP_UNAVAILABLE");
    return registration.withRegistrationBatchPlacement(request, async () => {
      const result = [];
      for (const model of models) {
        await registration.resolveRegistrationPlacement(request);
        const response = await this.get({
          tenant: request.tenant,
          authData: request.authData,
          query: { loginId: model.loginId },
          options: { recursive: false, skipItemCache: true },
          searchOptions: { pageNumber: 1, pageSize: 2 },
        });
        if (!isCompleteGeneratedFind(response, 1))
          throw new CLASSES.NodicsError("ERR_PRFL_00003", "Customer lookup could not be confirmed");
        const [existing] = response.result;
        if (existing) {
          if (existing.loginId !== model.loginId || (model.code && existing.code !== model.code))
            throw new CLASSES.NodicsError(
              "ERR_PRFL_00003",
              "Customer login is already registered under a different identity",
            );
          result.push({ code: existing.code });
        } else {
          const child = Object.assign({}, request, {
            model: Object.assign({}, model),
          });
          const saved = await registration.withRegistrationPlacement(
            request,
            child,
            (current) => this.signUp(current),
          );
          const created = confirmedGeneratedInsertRow(saved);
          if (!created?._id || created.loginId !== model.loginId || (model.code && created.code !== model.code))
            throw new CLASSES.NodicsError("ERR_PRFL_00003", "Customer registration could not be confirmed");
          result.push({ code: created.code });
        }
      }
      return { result: result };
    });
  },

  /** Runs the customer registration pipeline with this composed service available to its existing extension steps. */
  signUp: function (request) {
    let _self = this;
    request.defaultCustomerService = _self;
    return new Promise((resolve, reject) => {
      SERVICE.DefaultPipelineService.start(
        "customerRegistrationHandlerPipeline",
        request,
        {},
      )
        .then((success) => {
          resolve(success);
        })
        .catch((error) => {
          reject(error?.code === "ERR_PRFL_00007"
            ? error : new CLASSES.NodicsError(error, null, "ERR_PRFL_00006"));
        });
    });
  },
};
