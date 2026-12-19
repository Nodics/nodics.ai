/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module store/utils/reviewedStoreSelection
 * @owner store
 * @layer module
 * @description Reuse signed Store placement and private conditional records for Store decisions. Each owner supplies authorization.
 * @override Preserve the explicit receiver, current state, original baseline and separate operation scope.
 */
const { isDeepStrictEqual } = require('node:util');
const { isCompleteGeneratedFind, confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } = require('../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
module.exports = {
  /** Use the established signed operational Store read. A missing approval or unverified reply always stops selection. */
  placement: async function (request, storeCode, contractVersion, verify) {
    verify();
    const source = structuredClone(CONFIG.get('product', request.tenant)?.marketplaceAuthoring?.storeSource);
    const originalAuth = request.authData, originalRouter = request.router;
    const identifier = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value);
    if (!source || Object.keys(source).sort().join(',') !== 'connectionName,connectionType,moduleName,targetAuthority,timeoutMs' ||
        source.moduleName !== 'store' ||
        source.connectionType !== 'abstract' || (source.targetAuthority?.publication !== "OPERATIONAL" || Object.entries(source.targetAuthority).some(([key, value]) => !["publication", "server", "environment"].includes(key) || typeof value !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value))) ||
        !Number.isInteger(source.timeoutMs) || source.timeoutMs < 1 || source.timeoutMs > 15000 ||
        !SERVICE.DefaultModuleService?.invokeModule)
      throw new Error('Product Store placement transport is not qualified');
    const resolveConnection = () => source.connectionName ?? SERVICE.DefaultDeploymentModuleOwnershipService
      ?.staticModuleReceiver?.('store', source.targetAuthority)?.connectionName;
    const connectionName = resolveConnection();
    if (!identifier(connectionName) || ['default', 'options'].includes(connectionName))
      throw new Error('Product Store placement transport is not qualified');
    const check = () => {
      verify();
      if (request.authData !== originalAuth || request.router !== originalRouter ||

          !isDeepStrictEqual(CONFIG.get('product', request.tenant)?.marketplaceAuthoring?.storeSource, source) || resolveConnection() !== connectionName)
        throw new Error('Product Store placement authority changed');
    };
    const token = NODICS.getInternalAuthToken?.(request.tenant);
    if (typeof token !== 'string' || !token) throw new Error('Product Store runtime authentication is unavailable');
    check();
    let response;
    try {
      response = await SERVICE.DefaultModuleService.invokeModule({ local: false, moduleName: 'store',
        connectionName, connectionType: source.connectionType,
        targetAuthority: structuredClone(source.targetAuthority), tenant: request.tenant, methodName: 'POST',
        apiName: '/internal/stores/placement', requestBody: { contractVersion, storeCode }, maxAttempts: 1, timeoutMs: source.timeoutMs,
        secureTransport: { required: true },
        followRedirects: false, rejectUnauthorized: true, header: { Authorization: 'Bearer ' + token, tenant: request.tenant } });
    } catch (_) {
      check();
      throw new Error('Product Store placement is unavailable');
    }
    check();
    for (let depth = 0; depth < 6; depth++) {
      if (!response || typeof response !== 'object' || Array.isArray(response) || response.error || response.success === false ||
          response.acknowledged === false || (response.code !== undefined &&
            (typeof response.code !== 'string' || !/^SUC_/.test(response.code))) ||
          (response.statusCode !== undefined && (!Number.isInteger(response.statusCode) || response.statusCode < 200 || response.statusCode >= 300)) ||
          (Object.hasOwn(response, 'result') && Object.hasOwn(response, 'data')) ||
          response.errors && (!Array.isArray(response.errors) || response.errors.length)) throw new Error('Product Store placement is unavailable');
      if (Object.hasOwn(response, 'result')) response = response.result;
      else if (Object.hasOwn(response, 'data')) response = response.data;
      else break;
    }
    const row = response?.store;
    if (!response || Object.keys(response).sort().join(',') !== 'contractVersion,store,tenant' || response.contractVersion !== contractVersion ||
        response.tenant !== request.tenant || !row || typeof row !== 'object' || Array.isArray(row) ||
        Object.keys(row).sort().join(',') !== (contractVersion === 2
          ? 'active,catalogVersion,code,enterpriseCode,revision,status' : 'active,code,enterpriseCode,revision,status') ||
        (contractVersion === 2 && row.catalogVersion !== null &&
          (typeof row.catalogVersion !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,191}$/.test(row.catalogVersion))) ||
        row.code !== storeCode || row.active !== true || row.status !== 'ACTIVE' || !Number.isSafeInteger(row.revision) || row.revision < 1 ||
        typeof row.enterpriseCode !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,191}$/.test(row.enterpriseCode))
      throw new Error('Exact active Product Store placement is unavailable');
    check();
    return { code: row.code, enterpriseCode: row.enterpriseCode, revision: row.revision,
      ...(contractVersion === 2 ? { catalogVersion: row.catalogVersion } : {}) };
  },

  /** Resolve an existing Store only after the owner has admitted this exact operator. */
  resolve: async function (request, storeCode, verify) {
    verify();
    if (CONFIG.get('runtimeRole').publication === 'STAGED') return this.placement(request, storeCode, 1, verify);
    const sales = SERVICE.DefaultStoreSalesChannelService;
    const store = await sales.store({ tenant: request.tenant, platform: true }, storeCode);
    verify();
    const { code, enterpriseCode, revision } = SERVICE.DefaultStoreContextService.activeMerchantStore(request.tenant, store);
    return { code, enterpriseCode, revision };
  },

  /** Keep the generated access tokens inside each owner's closure. Never expose a general write service. */
  repository: function (name) {
    const access = new WeakMap();
    const seen = new Set();
    const fail = () => SERVICE.DefaultRuntimeReceiverApprovalService.fail();
    const digest = value => SERVICE.DefaultRuntimeReceiverApprovalService.digest(value);
    const call = async (tenant, method, options) => {
      const input = { tenant, authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(), ...options };
      access.set(input, method);
      try { return await SERVICE[name][method](input); } finally { access.delete(input); }
    };
    const subjectFor = (tenant, operation) => ({
      tenant, operation, project: NODICS.getEnvironmentName(), environment: NODICS.getSelectedEnvironmentName(),
      server: NODICS.getServerName(), publication: CONFIG.get('runtimeRole').publication,
    });
    const load = async (tenant, operation, base) => {
      const subject = subjectFor(tenant, operation);
      if (!Object.values(subject).every(v => typeof v === 'string' && v.length > 0)) fail();
      const code = 'selection-' + digest(subject);
      const response = await call(tenant, 'get', { query: { code }, searchOptions: { pageNumber: 1, pageSize: 2 },
        options: { recursive: false, skipItemCache: true } });
      if (!isCompleteGeneratedFind(response, 1) || response.count !== response.result.length ||
          !isDeepStrictEqual(subject, subjectFor(tenant, operation))) fail();
      const [row] = response.result;
      const baseline = digest(base);
      if (!row) {
        if (seen.has(code)) fail();
        return { code, subject, baseline, revision: 0, entries: [] };
      }
      if (row.code !== code || row.active !== true || !isDeepStrictEqual(subject, row.subject) ||
          row.tenant !== undefined && row.tenant !== tenant || row.baseline !== baseline ||
          !Number.isSafeInteger(row.revision) || row.revision < 1 || !Array.isArray(row.entries) ||
          row.entries.length > 100 || !row.changedBy || !row.reason || row.enabled !== Boolean(row.entries.length) ||
          row.checksum !== digest(row.entries)) fail();
      seen.add(code);
      return { code, subject, baseline, revision: row.revision, entries: row.entries };
    };
    return {
      guard: (input, method) => access.get(input) === method && method ? true : fail(),
      load,
      save: async (current, base, entries, loginId, reason, verify) => {
        const { code, subject, baseline, revision } = current;
        const { tenant, operation } = subject;
        if (!isDeepStrictEqual(current, await load(tenant, operation, base)) || !loginId || !reason ||
            entries.length > 100 || !Number.isSafeInteger(revision + 1)) fail();
        verify();
        const values = { revision: revision + 1, entries, checksum: digest(entries), enabled: Boolean(entries.length),
          changedBy: loginId, reason };
        if (revision === 0) {
          const saved = await call(tenant, 'save', { options: { insertOnly: true },
            model: { code, subject, baseline, active: true, ...values } });
          if (confirmedGeneratedInsertRow(saved)?.code !== code) fail();
        } else {
          const saved = await call(tenant, 'update', { query: { code, active: true, revision, baseline },
            model: { $set: values } });
          if (!isConfirmedGeneratedRevisionUpdate(saved)) fail();
        }
        const result = await load(tenant, operation, base);
        if (result.revision !== revision + 1 || !isDeepStrictEqual(entries, result.entries)) fail();
        verify();
        return { saved: true };
      },
    };
  },
};
