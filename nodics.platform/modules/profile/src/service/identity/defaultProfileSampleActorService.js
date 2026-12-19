/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const { createHash } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const bindings = require('../../../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService');
const { confirmedGeneratedInsertRow } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const alphabet = './ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const serviceNames = { employee: 'DefaultEmployeeService', customer: 'DefaultCustomerService' };

/**
 * @module profile/service/identity/DefaultProfileSampleActorService
 * @description Creates an explicitly imported human persona with its individually supplied bcrypt verifier. Existing principals retain their own credentials.
 * @layer service
 * @owner profile
 * @override Preserve signed release provenance, immutable business identity, receiver isolation and private insert-only credential handling.
 */
module.exports = {
  /** Refuses an unavailable credential or conflicting identity without logging secret values. */
  fail: function () { throw new CLASSES.NodicsError('ERR_PROFILE_CREDENTIAL_OWNERSHIP'); },

  /** Computes the private launch slot for one actor on one receiver, including the reviewed role selection. */
  credentialSlot: function (receiver, tenant, schema, actor) {
    const coordinates = [receiver.project, receiver.environment, receiver.server, tenant, schema, actor.code, actor.loginId];
    if (coordinates.some(value => typeof value !== 'string' || !value) || !Array.isArray(actor.userGroups) ||
        !actor.userGroups.length || actor.userGroups.some(group => typeof group !== 'string' || !group)) this.fail();
    const identity = JSON.stringify([...coordinates, [...actor.userGroups].sort()]);
    return 'NODICS_PROFILE_FIRST_USE_' + createHash('sha256').update(identity).digest('hex').toUpperCase();
  },

  /** Verifies the same complete bcrypt encodings Profile can authenticate, including historical costs. */
  verifierParts: function (value) {
    const match = typeof value === 'string' && /^\$2[aby]\$(\d{2})\$([./A-Za-z0-9]{22})([./A-Za-z0-9]{31})$/.exec(value);
    if (!match || Number(match[1]) < 4 || Number(match[1]) > 31 ||
        alphabet.indexOf(match[2].at(-1)) % 16 !== 0 || alphabet.indexOf(match[3].at(-1)) % 4 !== 0) this.fail();
    return match;
  },

  /** Accepts a single private, canonically encoded and individually salted verifier at the configured bcrypt cost. */
  verifier: function (slot) {
    const value = bindings.resolve({ $config: 'env', name: slot, type: 'string' });
    const match = this.verifierParts(value);
    const cost = CONFIG.get('encryptSaltLength');
    if (!Number.isInteger(cost) || Number(match[1]) !== cost ||
        Object.keys(process.env).some(key => key !== slot && key.startsWith('NODICS_PROFILE_FIRST_USE_') &&
          process.env[key]?.slice(0, 29) === value.slice(0, 29))) this.fail();
    return value;
  },

  /** Confirms the two partial unique constraints are actually installed before either kind can acquire a new credential. */
  requireActorIndexes: async function (tenant) {
    const module = SERVICE.DefaultProfileService.getProfileModuleName();
    const model = NODICS.getModels(module, tenant)?.PasswordModel;
    const evidence = model && await SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes(model);
    if (evidence?.versioned !== false || !Array.isArray(evidence.indexes) ||
        !['loginId', 'sampleActorCode'].every(field => evidence.indexes.some(index =>
          index.unique === true && index.sparse !== true && index.expireAfterSeconds === undefined &&
          (!index.collation || index.collation.locale === 'simple') && isDeepStrictEqual(index.key, { [field]: 1 }) &&
          isDeepStrictEqual(index.partialFilterExpression, { sampleFirstUse: true })))) this.fail();
  },

  /** Shares the identity namespace across both owner-declared schema operations within a single immutable Sample preflight. */
  preflightActors: async function (request, schema, namespace) {
    if (!SERVICE.DefaultDataReleaseService.isOwnerSampleOperation(request, 'profile', schema, 'ensurePrivateSampleActors', true)) this.fail();
    for (const actor of request.models) {
      const code = 'code:' + actor.code, login = 'login:' + actor.loginId;
      if (namespace.has(code) || namespace.has(login)) this.fail();
      namespace.set(code, true); namespace.set(login, true);
    }
    return this.ensureActors(request, schema, true);
  },

  /** Prepares all incoming actors before the first insert, preserving previously enrolled or revoked accounts. */
  ensureActors: async function (request, schema, validateOnly = false) {
    const check = () => {
      if (!Object.hasOwn(serviceNames, schema) ||
          SERVICE.DefaultDataReleaseService?.isOwnerSampleOperation?.(request, 'profile', schema, 'ensurePrivateSampleActors', validateOnly) !== true) this.fail();
    };
    check();
    const work = async () => {
      try {
        const owner = SERVICE.DefaultPasswordSaveInterceptorService;
        const receiver = { project: NODICS.getEnvironmentName(), environment: NODICS.getSelectedEnvironmentName(), server: NODICS.getServerName() };
        const tenant = request.tenant, name = serviceNames[schema], kind = schema === 'employee' ? 'Employee' : 'Customer';
        const other = schema === 'employee' ? serviceNames.customer : serviceNames.employee;
        const plans = [], identities = new Set(), codes = new Set();
        for (const actor of request.models) {
          const allowed = ['code', 'loginId', 'name', 'metadata', 'principalType', 'userGroups', 'active',
            ...(schema === 'customer' ? ['ownerId', 'ownerType'] : [])];
          if (Object.keys(actor).some(field => !allowed.includes(field)) || actor.active !== true ||
              actor.principalType !== (schema === 'employee' ? 'human' : 'customer') || identities.has(actor.loginId) || codes.has(actor.code) ||
              (schema === 'customer' && (actor.ownerId !== actor.loginId || actor.ownerType !== 'customer'))) this.fail();
          identities.add(actor.loginId);
          codes.add(actor.code);
          const slot = this.credentialSlot(receiver, tenant, schema, actor);
          const query = { $or: [{ code: actor.code }, { loginId: actor.loginId }] };
          const found = await owner.ownershipRows(name, tenant, query);
          if ((await owner.ownershipRows(other, tenant, query)).length || found.length > 1) this.fail();
          if (found.length) {
            const person = found[0];
            if (!person._id || person.code !== actor.code || person.loginId !== actor.loginId ||
                person.principalType !== actor.principalType || person.authenticationIdentity ||
                (schema === 'customer' && (person.ownerId !== actor.ownerId || person.ownerType !== actor.ownerType))) this.fail();
            const retained = await owner.readPrincipalCredential(tenant, person, kind);
            this.verifierParts(retained.password);
            if (retained.sampleFirstUse === true && (retained.sampleActorCode !== actor.code ||
                retained.sampleActorBinding !== slot.toLowerCase())) this.fail();
            check();
            // An existing principal, including a disabled one, is never reactivated, re-enrolled or assigned new roles on replay.
            continue;
          }
          if (validateOnly && request.current) this.fail();
          const verifier = this.verifier(slot);
          const credentialCode = slot.toLowerCase();
          const lookup = { $or: [{ sampleActorCode: actor.code }, { loginId: actor.loginId }] };
          const credentials = await owner.ownershipRows('DefaultPasswordService', tenant, lookup);
          if (credentials.length > 1) this.fail();
          const [credential] = credentials;
          if (credential && (!credential._id || credential.sampleFirstUse !== true || credential.sampleActorCode !== actor.code ||
              credential.sampleActorBinding !== credentialCode || credential.loginId !== actor.loginId ||
              credential.active !== true || credential.identityLinkRetirement || credential.password !== verifier ||
              (await owner.ownershipRows(name, tenant, { password: credential._id })).length ||
              (await owner.ownershipRows(other, tenant, { password: credential._id })).length)) this.fail();
          plans.push({ actor, verifier, credentialCode, credential });
        }
        if (plans.length) await this.requireActorIndexes(tenant);
        check();
        if (validateOnly) return { ready: true };
        const insert = async (serviceName, model) => {
          check();
          const receipt = await SERVICE[serviceName].save({ tenant, authData: request.authData, model,
            options: { recursive: false, insertOnly: true } });
          const row = confirmedGeneratedInsertRow(receipt);
          if (!row?._id || row.loginId !== model.loginId || (serviceName === 'DefaultPasswordService'
              ? row.sampleFirstUse !== true || row.sampleActorBinding !== model.sampleActorBinding || row.sampleActorCode !== model.sampleActorCode
              : row.code !== model.code)) this.fail();
          return row;
        };
        for (const plan of plans) {
          const credential = plan.credential ?? await insert('DefaultPasswordService', {
            loginId: plan.actor.loginId, active: true, password: plan.verifier,
            sampleFirstUse: true, sampleActorCode: plan.actor.code, sampleActorBinding: plan.credentialCode,
          });
          const person = await insert(name, { ...structuredClone(plan.actor), password: credential._id });
          const matches = await owner.ownershipRows(name, tenant, { _id: person._id });
          const [saved] = matches;
          if (matches.length !== 1 || saved.code !== plan.actor.code || saved.loginId !== plan.actor.loginId ||
              saved.active !== true || saved.principalType !== plan.actor.principalType || saved.authenticationIdentity ||
              !Array.isArray(saved.userGroups) || !isDeepStrictEqual([...saved.userGroups].sort(), [...plan.actor.userGroups].sort()) ||
              (schema === 'customer' && (saved.ownerId !== plan.actor.ownerId || saved.ownerType !== plan.actor.ownerType)) ||
              (await owner.ownershipRows(other, tenant, { $or: [{ code: saved.code }, { loginId: saved.loginId }] })).length) this.fail();
          const retained = await owner.readPrincipalCredential(tenant, saved, kind);
          check();
          if (String(retained._id) !== String(credential._id) || retained.password !== plan.verifier ||
              retained.sampleFirstUse !== true || retained.sampleActorCode !== plan.actor.code ||
              retained.sampleActorBinding !== plan.credentialCode) this.fail();
        }
        check();
        return { result: request.models.map(({ code }) => ({ code })) };
      } catch { this.fail(); }
    };
    return SERVICE.DefaultLoggerService.hasPrivateCaptureProtection?.(request)
      ? work() : SERVICE.DefaultLoggerService.runSensitiveOperation(request, work);
  },
};
