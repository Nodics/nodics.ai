/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/service/operations/DefaultBackofficeReadinessEvidenceService
 * @description Persists bounded readiness observations and risk acknowledgements through the owning generated services.
 * @layer service
 * @owner backoffice
 * @override Replace persistence only through generated owner services while preserving actor, tenant, deployment and build bindings.
 */
const crypto = require('node:crypto');
const { confirmedGeneratedInsertRow, isAcknowledgedGeneratedFind } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
module.exports = {
  _acknowledgements: new WeakMap(),
  /** Initializes the readiness evidence owner without provider effects. */
  init: function () { return Promise.resolve(true); },
  /** Completes readiness evidence initialization without creating observations. */
  postInit: function () { return Promise.resolve(true); },
  /** Reads complete Framework defaults; malformed overrides never become implicit defaults. */
  getConfiguration: function () {
    const policy = ((CONFIG.get('backofficeRegistry') || {}).operations || {}).evidence || {};
    const bounds = { snapshotRetentionMs: 31536000000, acknowledgementValidityMs: 2592000000, maximumAcknowledgements: 4096, snapshotBlockerLimit: 4096, timelineLimit: 100 };
    for (const key of Object.keys(bounds)) {
      if (!Number.isSafeInteger(policy[key]) || policy[key] < 1 || policy[key] > bounds[key]) throw new Error('READINESS_EVIDENCE_POLICY_INVALID');
    }
    return policy;
  },
  /** Returns only bounded owner copy for the explicitly opened workspace inspector. */
  presentation: function () {
    const source = this.getConfiguration().presentation;
    const keys = ['openLabel','title','description','refreshLabel','closeLabel','loadingMessage','errorMessage',
      'checkedAtLabel','receiptLabel','buildLabel','stateLabel','nextActionLabel','historicalMessage'];
    if (!source || keys.some(key => typeof source[key] !== 'string' || !source[key].trim() || source[key].length > 1024))
      throw new Error('READINESS_EVIDENCE_PRESENTATION_INVALID');
    return Object.fromEntries(keys.map(key => [key, source[key]]));
  },
  /** Hashes stable non-secret identity projections; no credential value is persisted. */
  hash: function (value) { return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex'); },
  /** Resolves the running build once validated by the existing generation owner. */
  buildIdentity: function () {
    const identity = SERVICE.DefaultInfraService && SERVICE.DefaultInfraService.getValidatedBuildIdentity();
    if (!identity || !/^[a-f0-9]{64}$/.test(identity.inputDigest || '')) throw new Error('READINESS_BUILD_IDENTITY_UNAVAILABLE');
    return { contractVersion: identity.contractVersion, inputDigest: identity.inputDigest,
      project: identity.project, environment: identity.environment, server: identity.server };
  },
  /** Binds retained evidence to authenticated authority and the selected deployment. */
  scope: function (request, actorBound) {
    const auth = request && request.authData || {};
    const principal = auth.principalId || auth.loginId || auth.userId || auth.code;
    const tenant = request && request.tenant;
    if (!principal || !tenant || (auth.tenant !== undefined && auth.tenant !== tenant) ||
        (auth.entCode && auth.enterpriseCode && auth.entCode !== auth.enterpriseCode) ||
        [auth.principalType, auth.tokenType].some(kind => String(kind).toLowerCase() === 'service') || auth.isSystem === true) throw new Error('READINESS_HUMAN_CONTEXT_REQUIRED');
    const identity = this.buildIdentity();
    const binding = [tenant, identity.project, identity.environment, identity.server];
    const runtime = CONFIG.get('runtimeIdentity') || {};
    for (const field of ['project', 'environment', 'server']) {
      if (!identity[field] || (runtime[field + 'Code'] !== undefined && runtime[field + 'Code'] !== identity[field]))
        throw new Error('READINESS_DEPLOYMENT_MISMATCH');
    }
    const node = global.NODICS?.getNodeName?.();
    if (runtime.nodeCode && node && runtime.nodeCode !== node) throw new Error('READINESS_DEPLOYMENT_MISMATCH');
    if (node || runtime.nodeCode || runtime.instanceCode) binding.push(node || runtime.nodeCode || '', runtime.instanceCode || '');
    if (actorBound) binding.push(principal, auth.userGroups || [], auth.permissions || [],
      auth.scope || auth.scopes || {}, auth.entCode || auth.enterpriseCode || auth.enterprise || '', auth.securityStamp || '');
    if (actorBound && auth.allUserGroupCodes?.length) binding.push(auth.allUserGroupCodes);
    return { tenant, principal: String(principal), key: this.hash(binding), buildIdentity: identity };
  },
  /** Constrains internal persistence to an already admitted, owner-created observation. */
  persistenceRequest: function (scope) {
    const identity = SERVICE.DefaultIdentityGovernanceService;
    if (!identity || typeof identity.getSystemAuthData !== 'function') throw new Error('READINESS_PERSISTENCE_AUTHORITY_UNAVAILABLE');
    return { tenant: scope.tenant, authData: identity.getSystemAuthData(), options: { recursive: false, skipItemCache: true } };
  },
  /** Resolves only the existing generated persistence service for this evidence kind. */
  store: function (name) {
    const owner = SERVICE[name];
    if (!owner || typeof owner.get !== 'function' || typeof owner.save !== 'function') throw new Error('READINESS_PERSISTENCE_UNAVAILABLE');
    return owner;
  },
  /** Reads generated-service rows without accepting malformed provider acknowledgements. */
  rows: function (response, scope, limit) {
    const rows = response?.result;
    if (!isAcknowledgedGeneratedFind(response) || response.code !== 'SUC_FIND_00000' || !Array.isArray(rows) ||
        [response.total, response.totalCount].some(value => value !== undefined && value !== response.count) ||
        !Number.isSafeInteger(response.count) || response.count < rows.length || rows.length !== Math.min(limit, response.count) ||
        rows.some(row => !row?.code || row.scopeKey !== scope.key || (row.tenant !== undefined && row.tenant !== scope.tenant) ||
          !(new Date(row.expiresAt).getTime() > Date.now())) || new Set(rows.map(row => row.code)).size !== rows.length)
      throw new Error('READINESS_PERSISTENCE_RESPONSE_INVALID');
    return rows;
  },
  /** Require the generated insert and a unique, uncached read of every owner field before certifying persistence. */
  confirm: async function (store, scope, model, error) {
    const request = this.persistenceRequest(scope);
    const inserted = confirmedGeneratedInsertRow(await store.save({ ...request, model: structuredClone(model) }));
    if (!inserted || inserted.code !== model.code || inserted.scopeKey !== scope.key ||
        (inserted.tenant !== undefined && inserted.tenant !== scope.tenant)) throw new Error(error);
    const response = await store.get({ ...this.persistenceRequest(scope), query: { code: model.code, scopeKey: scope.key },
      searchOptions: { pageSize: 2, pageNumber: 1 } });
    const [row] = this.rows(response, scope, 2);
    if (response.count !== 1 || Object.entries(model).some(([field, expected]) =>
      ['expiresAt', 'acknowledgedAt', 'observedAt'].includes(field)
        ? new Date(row[field]).getTime() !== new Date(expected).getTime()
        : typeof expected === 'object' ? !row[field] || this.hash(row[field]) !== this.hash(expected) : row[field] !== expected))
      throw new Error(error);
  },
  /** Generates a binding from the active warning contract, never from a secret value. */
  findingIdentity: function (scope, finding) {
    return this.hash([scope.key, scope.buildIdentity.inputDigest, finding.code, finding.propertyPath || '',
      finding.owner, finding.ownerType, finding.severity, finding.message, finding.action]);
  },
  /** Rehydrates bounded active acknowledgements into this request only. */
  loadAcknowledgements: async function (request) {
    this._acknowledgements.delete(request);
    const scope = this.scope(request, false), policy = this.getConfiguration();
    const response = await this.store('DefaultBackofficeStartupAcknowledgementService').get({
      ...this.persistenceRequest(scope), query: { scopeKey: scope.key, expiresAt: { $gt: new Date() } },
      searchOptions: { pageNumber: 1, pageSize: policy.maximumAcknowledgements, sort: { acknowledgedAt: -1 } }
    });
    const rows = this.rows(response, scope, policy.maximumAcknowledgements);
    this._acknowledgements.set(request, { scope, rows });
    return true;
  },
  /** Returns only current, same-rule acknowledgement evidence; it never suppresses a finding. */
  findAcknowledgement: function (request, finding) {
    const observation = request && this._acknowledgements.get(request);
    if (!observation) return undefined;
    const current = this.scope(request, false);
    if (current.key !== observation.scope.key || current.buildIdentity.inputDigest !== observation.scope.buildIdentity.inputDigest)
      return undefined;
    const identity = this.findingIdentity(observation.scope, finding);
    const row = observation.rows.find(item => item.findingIdentity === identity && item.findingCode === finding.code &&
      item.propertyPath === finding.propertyPath && item.buildIdentity?.inputDigest === observation.scope.buildIdentity.inputDigest &&
      item.acknowledgedBy && item.reasonCode && Number.isFinite(new Date(item.acknowledgedAt).getTime()) && new Date(item.expiresAt).getTime() > Date.now());
    return row ? { acknowledged: true, acknowledgedAt: new Date(row.acknowledgedAt).toISOString(),
      acknowledgedBy: row.acknowledgedBy, reasonCode: row.reasonCode, evidenceCode: row.code,
      expiresAt: new Date(row.expiresAt).toISOString() } : undefined;
  },
  /** Persists an immutable acknowledgement before reporting it, then verifies its readback. */
  acknowledge: async function (request, finding, record) {
    const scope = this.scope(request, false), policy = this.getConfiguration();
    const store = this.store('DefaultBackofficeStartupAcknowledgementService');
    const model = { code: 'startupAcknowledgement:' + crypto.randomUUID(), scopeKey: scope.key,
      findingCode: finding.code, findingIdentity: this.findingIdentity(scope, finding),
      propertyPath: finding.propertyPath, acknowledgedAt: record.acknowledgedAt, acknowledgedBy: scope.principal,
      reasonCode: record.reasonCode, reason: record.reason,
      expiresAt: new Date(Date.now() + policy.acknowledgementValidityMs).toISOString(), buildIdentity: scope.buildIdentity };
    await this.confirm(store, scope, model, 'READINESS_ACKNOWLEDGEMENT_UNCONFIRMED');
    await this.loadAcknowledgements(request);
    return { ...record, acknowledgedBy: scope.principal, evidenceCode: model.code, expiresAt: model.expiresAt, buildIdentity: scope.buildIdentity };
  },
  /** Stores the current compact observation and returns a same-authority predecessor. */
  recordSnapshot: async function (request, snapshot) {
    const scope = this.scope(request, true), policy = this.getConfiguration();
    const store = this.store('DefaultBackofficeReadinessSnapshotService'), persistence = this.persistenceRequest(scope);
    const history = this.rows(await store.get({ ...persistence,
      query: { scopeKey: scope.key, expiresAt: { $gt: new Date() } }, searchOptions: { pageNumber: 1, pageSize: policy.timelineLimit, sort: { observedAt: -1 } } }), scope, policy.timelineLimit);
    if (history.some(row => row.snapshot?.evidenceCode !== row.code ||
        new Date(row.observedAt).getTime() !== new Date(row.snapshot.checkedAt).getTime())) throw new Error('READINESS_PERSISTENCE_RESPONSE_INVALID');
    const previous = history[0];
    const code = 'readinessSnapshot:' + crypto.randomUUID();
    const stored = { ...snapshot, evidenceCode: code, buildIdentity: scope.buildIdentity };
    await this.confirm(store, scope, { code, scopeKey: scope.key, observedAt: snapshot.checkedAt,
      expiresAt: new Date(Date.now() + policy.snapshotRetentionMs).toISOString(), snapshot: stored }, 'READINESS_SNAPSHOT_UNCONFIRMED');
    return { ...stored, durable: true, history: history.map(row => ({ evidenceCode: row.code, checkedAt: row.snapshot.checkedAt, state: row.snapshot.state, blockerCount: row.snapshot.blockerCount, historical: true })), previousSnapshot: previous ? {
      evidenceCode: previous.code, checkedAt: previous.snapshot.checkedAt, state: previous.snapshot.state,
      blockerCount: previous.snapshot.blockerCount, buildIdentity: previous.snapshot.buildIdentity,
      historical: true
    } : undefined };
  }
};
