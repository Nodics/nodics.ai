/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
/**
 * @module paymentCore/src/service/defaultPaymentExecutionService
 * @description Enforces provider-neutral idempotent payment operations and evidence.
 * @layer service
 * @owner paymentCore
 * @remarks Payment execution retains credential-free participant and auction identity alongside
 * original payment receipts. These projections are evidence, never provider admission or an executable
 * hold command.
 * Inputs and outputs are specified on each exported member below.
 * Effects and failures remain in the existing owner flow; missing evidence is never synthetic success.
 * Exported members: isSupportedOperation, inFlightKey, operationEnterprise, participantIdentity,
 * auctionIdentity, paymentIntent, assertReplayIntent, normalizeOutcome, transactionModel,
 * authorizationDecision, execute.
 * @override Customize through the existing loader-visible module members, preserving private
 * authority.
 */
// Only a positively read original Payment receipt can authorize the matching Order terminal transition.
const emptyCheckoutVoidProofs = new WeakSet();
const ALLOWED = new Set(['AUTHORIZE', 'CAPTURE', 'VOID', 'REFUND']);
const inFlight = new Map();
const { isDeepStrictEqual } = require('node:util');
module.exports = {
    /**
     * Reconciles one original Loyalty authorization key through its canonical owner. Internal callers
     * must derive Order/key from a freshly authorized retained checkpoint, never HTTP financial fields.
     * Cancellation creates only an immutable no-debit fence; inspection has no domain effects.
     */
    authorizationDecision: async function (request, operation) {
        const id = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:@|\-]{0,511}$/.test(value);
        if (!request || ![request.tenant, request.orderCode, request.commandCode].every(id) ||
            !['cancel', 'inspect', 'reconcile'].includes(operation)) throw new Error('Original authorization identity is required');
        return SERVICE.DefaultLoyaltyRewardPaymentProviderService.reservationDecision({
            tenant: request.tenant, orderCode: request.orderCode, idempotencyKey: request.commandCode + ':payment',
            ...(operation === 'reconcile' ? { originalAuthorization: request.originalAuthorization } : {})
        }, operation);
    },
    /** Returns true when a payment operation is supported by the provider-neutral execution contract. @param {string} operation Operation code. @returns {boolean} Supported flag. */
    isSupportedOperation: function (operation) { return ALLOWED.has(operation); },
    /** Returns a tenant/idempotency in-flight key. @param {Object} request Payment request. @returns {string} Key. */
    inFlightKey: function (request) { return JSON.stringify([request.tenant, request.idempotencyKey]); },
    /** Resolves supplied operation enterprise aliases without accepting conflicting or malformed scope. Missing legacy scope stays missing. */
    operationEnterprise: function (request) {
        const aliases = [request.enterpriseCode, request.entCode, request.authData?.enterpriseCode, request.authData?.entCode]
            .filter(value => value !== undefined);
        if (aliases.some(value => typeof value !== 'string' || !/^[A-Za-z0-9_.:@-]{1,128}$/.test(value) || value !== aliases[0]))
            throw new Error('Payment enterprise scope is invalid or conflicting');
        return aliases[0];
    },
    /**
     * Retains typed owner and separate actor without credentials; provider admission remains
     * authoritative.
     * @param {Object} request Original owner request with tenant, authData and operation selectors;
     * payload is not authority.
     * @returns {Object|undefined} Frozen typed owner, separate actor and participant Enterprise, or
     * undefined for legacy absence.
     * @remarks Effects: Copies only approved identity fields; no credentials or writes.
     * Failure behavior: Rejects incomplete or inconsistent supplied participant evidence.
     * @override Override through the effective module member; retain the original owner, scope and
     * evidence checks described above.
     */
    participantIdentity: function (request) {
        if (request.ownerRef === undefined && request.actorRef === undefined && request.participantEnterpriseCode === undefined) return undefined;
        const owner = request.ownerRef, actor = request.actorRef, enterprise = request.participantEnterpriseCode;
        const identifier = value => typeof value === 'string' && /^[A-Za-z0-9_.:@-]{1,128}$/.test(value);
        if (owner?.module !== 'profile' || !['customer', 'enterprise'].includes(owner.schema) || !identifier(owner.code) ||
            !['customer', 'human'].includes(actor?.principalType) || !identifier(actor.code) || !identifier(actor.loginId) ||
            !identifier(enterprise) || actor.enterpriseCode !== enterprise ||
            owner.schema === 'enterprise' && (owner.code !== enterprise || actor.principalType !== 'human' || request.ownerId !== enterprise) ||
            owner.schema === 'customer' && actor.principalType !== 'customer')
            throw new Error('Payment participant identity is invalid');
        return Object.freeze({ ownerRef: { module: owner.module, schema: owner.schema, code: owner.code },
            actorRef: { principalType: actor.principalType, code: actor.code, loginId: actor.loginId, enterpriseCode: enterprise },
            participantEnterpriseCode: enterprise });
    },
    /**
     * Keeps only the Checkout-owned commitment reference; no supplied hold or settlement evidence is
     * trusted.
     * @param {Object} request Original owner request with tenant, authData and operation selectors;
     * payload is not authority.
     * @returns {Object|undefined} Exact Checkout commitment reference or undefined when not
     * auction-backed.
     * @remarks Effects: Projects the retained commitment only; does not inspect/release/capture funds.
     * Failure behavior: Rejects malformed or additional auction-funds selectors.
     * @override Override through the effective module member; retain the original owner, scope and
     * evidence checks described above.
     */
    auctionIdentity: function (request) {
        if (request.auctionFunds === undefined) return undefined;
        if (request.methodCode !== 'LOYALTY_REWARD' || typeof request.auctionFunds?.commitmentCode !== 'string' ||
            !/^[A-Za-z0-9_.:@-]{1,200}$/.test(request.auctionFunds.commitmentCode)) throw new Error('Invalid auction payment binding');
        return { commitmentCode: request.auctionFunds.commitmentCode };
    },
    /** Projects the immutable payment identity without retaining provider tokens, credentials or caller payload. */
    paymentIntent: function (request, adapter) {
        const mode = request.paymentMode ?? request.sandboxMode;
        if (mode !== undefined && (typeof mode !== 'string' || !/^[A-Z][A-Z0-9_]{0,63}$/.test(mode) ||
            (request.sandboxMode !== undefined && request.sandboxMode !== mode)))
            throw new Error('Payment operation mode is invalid or conflicting');
        const identity = { providerCode: adapter.code, mode,
            amount: request.amount === undefined ? undefined : String(request.amount) };
        for (const name of ['tenant', 'enterpriseCode', 'ownerId', 'orderCode', 'cartCode', 'idempotencyKey',
            'operation', 'methodCode', 'currency', 'providerReference', 'walletCode', 'programCode',
            'rewardTypeCode', 'paymentTransactionCode', 'captureCode', 'reversalOfEntryCode', 'sourceCode',
            'targetType', 'targetCode']) {
            if (request[name] !== undefined && request[name] !== null && typeof request[name] !== 'string')
                throw new Error('Payment operation identity is invalid');
            identity[name] = request[name] ?? undefined;
        }
        return Object.fromEntries(Object.entries(identity).filter(([, value]) => value !== undefined));
    },
    /** Compares exact retained intent or known historical facts without assigning missing historical scope. */
    assertReplayIntent: function (record, intent) {
        const evidence = record?.evidence;
        if (evidence?.paymentIntent !== undefined && !isDeepStrictEqual(evidence.paymentIntent, intent))
            throw new Error('Payment replay intent changed');
        if (evidence?.paymentIntent === undefined && intent.mode !== undefined && evidence?.originalCaptureReceipt?.mode !== intent.mode)
            throw new Error('Payment replay has no matching retained mode');
        const available = [
            [record?.tenant, intent.tenant], [record?.idempotencyKey, intent.idempotencyKey],
            [record?.enterpriseCode, intent.enterpriseCode], [record?.ownerId, intent.ownerId],
            [record?.orderCode, intent.orderCode], [record?.cartCode, intent.cartCode],
            [evidence?.operation ?? record?.operation, intent.operation],
            [evidence?.methodCode ?? record?.methodCode, intent.methodCode],
            [evidence?.providerCode ?? record?.providerCode, intent.providerCode],
            [record?.totalAmount ?? record?.amount, intent.amount], [record?.currency, intent.currency]
        ];
        if (available.some(([actual, expected]) => actual !== undefined && actual !== null && expected !== undefined && actual !== expected))
            throw new Error('Payment replay disagrees with original evidence');
    },
    /** Normalizes provider outcome into stable Commerce payment statuses. @param {Object} request Payment request. @param {Object} response Provider response. @returns {Object} Normalized outcome. */
    normalizeOutcome: function (request, response) {
        const failed = response?.error || response?.failed === true || (response?.success !== undefined && response.success !== true) ||
            (response?.acknowledged !== undefined && response.acknowledged !== true) ||
            (response?.errors !== undefined && (!Array.isArray(response.errors) || response.errors.length > 0)) ||
            (response?.code !== undefined && (typeof response.code !== 'string' || !response.code.startsWith('SUC_'))) ||
            (response?.status !== undefined && (typeof response.status !== 'string' || !response.status.trim())) ||
            response?.result !== undefined || response?.data !== undefined;
        const status = failed ? 'RECONCILIATION_REQUIRED' : response?.status || 'SUBMITTED';
        const refundMap = { REFUNDED: 'REFUND_SUCCEEDED', REFUND_SUBMITTED: 'REFUND_SUBMITTED', REFUND_PENDING: 'REFUND_DELAYED', REFUND_FAILED: 'REFUND_FAILED', RECONCILIATION_REQUIRED: 'REFUND_RECONCILIATION_REQUIRED' };
        return Object.freeze({
            status: request.operation === 'REFUND' ? refundMap[status] || status : status,
            reconciliationRequired: status === 'RECONCILIATION_REQUIRED' ||
                (request.operation === 'REFUND' && ['REFUND_DELAYED', 'REFUND_FAILED', 'REFUND_RECONCILIATION_REQUIRED'].includes(refundMap[status] || status))
        });
    },
    /** Builds provider-neutral persisted transaction evidence. @param {Object} request Payment request. @param {Object} adapter Adapter. @param {Object} response Provider response. @returns {Object} Transaction model. */
    transactionModel: function (request, adapter, response) {
        const terminalStatus = { AUTHORIZE: 'AUTHORIZED', CAPTURE: 'CAPTURED', VOID: 'VOIDED', REFUND: 'REFUNDED' };
        const providerReference = typeof response?.reference === 'string' && response.reference.trim() ? response.reference : undefined;
        const completed = Object.values(terminalStatus).includes(response?.status) || response?.status === 'REFUND_SUCCEEDED';
        const matchingStatus = response?.status === terminalStatus[request.operation] ||
            (request.operation === 'REFUND' && response?.status === 'REFUND_SUCCEEDED');
        const unconfirmed = (completed && (!matchingStatus || !providerReference)) ||
            (response?.providerCode !== undefined && response.providerCode !== adapter.code);
        const outcome = this.normalizeOutcome(request, unconfirmed ? { status: 'RECONCILIATION_REQUIRED' } : response);
        const enterpriseCode = this.operationEnterprise(request);
        const paymentIntent = this.paymentIntent({ ...request, enterpriseCode }, adapter);
        return Object.freeze({
            tenant: request.tenant,
            ...(enterpriseCode ? { enterpriseCode } : {}),
            ownerId: request.ownerId,
            orderCode: request.orderCode,
            cartCode: request.cartCode,
            operation: request.operation,
            methodCode: request.methodCode,
            amount: String(request.amount),
            totalAmount: String(request.amount),
            currency: request.currency,
            providerCode: adapter.code,
            providerReference,
            status: outcome.status,
            idempotencyKey: request.idempotencyKey,
            correlationId: request.correlationId,
            reconciliationRequired: outcome.reconciliationRequired,
            evidence: {
                paymentIntent,
                ...(this.participantIdentity(request) ? { participant: this.participantIdentity(request) } : {}),
                ...(this.auctionIdentity(request) ? { auctionFunds: this.auctionIdentity(request) } : {}),
                operation: request.operation,
                methodCode: request.methodCode,
                providerCode: adapter.code,
                providerReference,
                providerStatus: typeof response?.status === 'string' ? response.status : undefined,
                sandbox: response && response.sandbox === true,
                ...(response?.auctionCapture ? { auctionCapture: structuredClone(response.auctionCapture) } : {}),
                ...(response?.reservationDecision ? { reservationDecision: structuredClone(response.reservationDecision) } : {}),
                ...(response && response.originalCaptureReceipt ? { originalCaptureReceipt: structuredClone(response.originalCaptureReceipt), maturity: response.maturity, sandboxMode: response.sandboxMode } : {}),
                ...(response && response.originalRefundReceipt ? { originalRefundReceipt: structuredClone(response.originalRefundReceipt), maturity: response.maturity, sandboxMode: response.sandboxMode } : {}),
                ...(response && response.originalRefundUnconfirmed === true ? { originalRefundUnconfirmed: true, maturity: response.maturity, sandboxMode: response.sandboxMode } : {}),
                walletCode: request.walletCode,
                programCode: request.programCode,
                rewardTypeCode: request.rewardTypeCode
            }
        });
    },
    /** Tests the request-scoped, Payment-owned terminal receipt before Order can cancel its original empty record. */
    confirmsEmptyCheckoutVoid: function (scope, proof) {
        return emptyCheckoutVoidProofs.has(proof) && ['tenant', 'enterpriseCode', 'ownerId', 'cartCode', 'orderCode', 'commandCode']
            .every(key => scope[key] === proof[key]);
    },
    /** Verifies all original-key operations and the exact offline authorization, and issues only a positively bound zero-value void. */
    emptyCheckoutVoid: async function (scope, orderProof, repository, phase) {
        const fail = () => { throw new Error('Original empty checkout authorization cannot be confirmed'); };
        if (!['inspect', 'settle', 'verify'].includes(phase) || !SERVICE.DefaultOrderOperationService.confirmsEmptyCheckout(scope, orderProof)) fail();
        const key = scope.commandCode + ':payment', authorizations = await repository.orderEntries(scope.orderCode);
        const original = await repository.find(scope.tenant, key);
        const capture = await repository.find(scope.tenant, key + ':capture'), refund = await repository.find(scope.tenant, key + ':refund');
        let retained = await repository.find(scope.tenant, key + ':void');
        if (!original || capture || refund || authorizations.length !== (retained ? 2 : 1) ||
            !authorizations.some(row => isDeepStrictEqual(row, original)) ||
            retained && !authorizations.some(row => isDeepStrictEqual(row, retained))) fail();
        const selector = SERVICE.DefaultPaymentProviderSelectionService;
        const adapter = selector.resolveOriginal(orderProof.methodCode, orderProof.providerCode, 'VOID');
        const base = { tenant: scope.tenant, enterpriseCode: scope.enterpriseCode, actorRef: scope.actorRef, ownerRef: scope.ownerRef,
            ownerId: scope.ownerId, participantEnterpriseCode: scope.participantEnterpriseCode, orderCode: scope.orderCode, cartCode: scope.cartCode,
            methodCode: orderProof.methodCode, providerCode: orderProof.providerCode, currency: orderProof.currency, amount: '0',
            paymentMode: 'LOCAL_SANDBOX_DEMO', correlationId: scope.correlationId };
        const expected = this.paymentIntent({ ...base, operation: 'AUTHORIZE', idempotencyKey: key }, adapter);
        const participant = this.participantIdentity({ ...scope, authData: scope.authData });
        if (typeof adapter.emptyAuthorizationVoidReceipt !== 'function' || adapter.paymentMode !== base.paymentMode ||
            !isDeepStrictEqual(original.evidence?.paymentIntent, expected) || !isDeepStrictEqual(original.evidence.participant, participant) ||
            original.evidence.auctionFunds !== undefined || original.code !== orderProof.authorizationCode ||
            original.reconciliationRequired !== false || original.status !== 'AUTHORIZED' || original.evidence.operation !== 'AUTHORIZE' ||
            original.providerReference !== orderProof.authorizationReference || original.evidence.providerReference !== orderProof.authorizationReference ||
            ['tenant','enterpriseCode','ownerId','orderCode','cartCode','currency','methodCode','providerCode'].some(k => original[k] !== base[k]) ||
            original.amount !== '0' || original.totalAmount !== '0' || original.operation !== 'AUTHORIZE' || original.idempotencyKey !== key) fail();
        const command = { ...base, operation: 'VOID', providerReference: original.providerReference, idempotencyKey: key + ':void',
            paymentTransactionCode: original.code };
        // The offline adapter alone can attest its own original authorization and produce the terminal original-key receipt.
        const outcome = adapter.emptyAuthorizationVoidReceipt(command, original);
        if (outcome?.status !== 'VOIDED' || outcome.sandbox !== true || outcome.maturity !== 'OFFLINE_CONFORMANCE' ||
            outcome.originalVoidReceipt?.originalAuthorization !== original.code || !outcome.reference) fail();
        // The simulator has no external effect. Its sole terminal write is the original-key, unique-code insert.
        if (!retained && phase === 'inspect') return { authorizationCode: original.code };
        if (!retained && phase === 'settle' && orderProof.order.status === 'PLACED') {
            const model = this.transactionModel(command, adapter, outcome);
            const stored = { ...model, code: scope.commandCode + ':void', revision: 0, evidence: { ...model.evidence,
                originalVoidReceipt: structuredClone(outcome.originalVoidReceipt), sandboxMode: outcome.sandboxMode, maturity: outcome.maturity } };
            try {
                await repository.insertVoid(stored);
            } catch (error) {
                // An interrupted or competing original-key insert may already have committed. Only the exact owner read below can confirm it.
                if (!await repository.find(scope.tenant, command.idempotencyKey)) throw error;
            }
            retained = await repository.find(scope.tenant, command.idempotencyKey);
        }
        if (!retained || retained.code !== scope.commandCode + ':void' || retained.status !== 'VOIDED' ||
            retained.reconciliationRequired !== false || retained.evidence?.providerStatus !== 'VOIDED' || retained.evidence.sandbox !== true ||
            retained.evidence.maturity !== outcome.maturity || retained.evidence.sandboxMode !== base.paymentMode ||
            retained.providerReference !== outcome.reference || retained.evidence.providerReference !== outcome.reference ||
            !isDeepStrictEqual(retained.evidence.originalVoidReceipt, outcome.originalVoidReceipt) ||
            !isDeepStrictEqual(retained.evidence.paymentIntent, this.paymentIntent(command, adapter)) ||
            !isDeepStrictEqual(retained.evidence.participant, participant) || retained.evidence.auctionFunds !== undefined ||
            ['tenant','enterpriseCode','ownerId','orderCode','cartCode','currency','methodCode','providerCode','operation','idempotencyKey']
                .some(k => retained[k] !== command[k]) || retained.amount !== '0' || retained.totalAmount !== '0') fail();
        const all = await repository.orderEntries(scope.orderCode);
        if (all.length !== 2 || !all.some(row => isDeepStrictEqual(row, original)) || !all.some(row => isDeepStrictEqual(row, retained))) fail();
        const proof = Object.freeze({ tenant: scope.tenant, enterpriseCode: scope.enterpriseCode, ownerId: scope.ownerId,
            cartCode: scope.cartCode, orderCode: scope.orderCode, commandCode: scope.commandCode,
            authorizationCode: original.code, voidCode: retained.code, providerReference: retained.providerReference });
        emptyCheckoutVoidProofs.add(proof);
        return proof;
    },

    /** Executes one idempotent provider-neutral payment operation. @param {Object} request Payment request. @param {Object} adapter Provider adapter. @param {Object} repository Persistence adapter. @returns {Promise<Object>} Stored transaction evidence. */
    execute: async function (request, adapter, repository) {
        if (!request || !request.tenant || !request.idempotencyKey || !this.isSupportedOperation(request.operation)) throw new Error('Valid tenant payment operation and idempotency key are required');
        if ([request.tenantCode, request.authData?.tenant, request.authData?.tenantCode].some(value =>
            value !== undefined && value !== request.tenant)) throw new Error('Payment tenant disagrees with the original signed scope');
        request = { ...request, enterpriseCode: this.operationEnterprise(request) };
        const participant = this.participantIdentity(request);
        if (!adapter || typeof adapter.code !== 'string' || !adapter.code || typeof adapter.execute !== 'function' ||
            (request.providerCode !== undefined && request.providerCode !== adapter.code))
            throw new Error('Payment operation does not match its provider adapter');
        const auctionFunds = this.auctionIdentity(request);
        const intent = this.paymentIntent(request, adapter);
        if (participant) request = { ...request, ...structuredClone(participant) };
        if (auctionFunds) request = { ...request, auctionFunds };
        const qualifiedCapture = request.operation === 'CAPTURE' && request.sandboxMode !== undefined;
        if (request.operation === 'CAPTURE' && !qualifiedCapture &&
            (request.paymentMode === 'LOCAL_SANDBOX_DEMO' || adapter.paymentMode === 'LOCAL_SANDBOX_DEMO'))
            throw new Error('Original offline capture requires its retained capture mode');
        let captureIntent;
        if (qualifiedCapture) {
            if (adapter.supportsOriginalCapture?.(adapter.code, request.sandboxMode) !== true ||
                typeof adapter.captureBinding !== 'function' || typeof adapter.validateCaptureRecord !== 'function')
                throw new Error('Original offline capture owner is unavailable');
            captureIntent = adapter.captureBinding(request);
        }
        const key = this.inFlightKey(request);
        const running = inFlight.get(key);
        if (running) {
            if (!isDeepStrictEqual(running.participant, participant) || !isDeepStrictEqual(running.auctionFunds, auctionFunds))
                throw new Error('Concurrent payment participant or auction binding changed');
            if (!isDeepStrictEqual(running.intent, intent) || !isDeepStrictEqual(running.captureIntent, captureIntent))
                throw new Error('Concurrent payment intent changed');
            return running.execution;
        }
        const execution = (async () => {
            const existing = await repository.find(request.tenant, request.idempotencyKey);
            if (existing) {
                if (!isDeepStrictEqual(existing.evidence?.participant, participant))
                    throw new Error('Payment replay participant changed');
                if (!isDeepStrictEqual(existing.evidence?.auctionFunds, auctionFunds))
                    throw new Error('Payment replay auction binding changed');
                if (existing.evidence?.originalCaptureReceipt && !qualifiedCapture)
                    throw new Error('Original capture replay cannot drop its bound offline intent');
                this.assertReplayIntent(existing, intent);
                if (qualifiedCapture) adapter.validateCaptureRecord(request, existing);
                return existing;
            }
            if (request.operation === 'AUTHORIZE' && (request.paymentMode !== undefined || adapter.paymentMode !== undefined) &&
                (request.paymentMode !== adapter.paymentMode ||
                    adapter.admitNew?.({ methodCode: request.methodCode, operation: request.operation, paymentMode: request.paymentMode }) !== true))
                throw new Error('New payment authorization is outside its admitted provider mode');
            const response = await adapter.execute(Object.freeze({
                tenant: request.tenant,
                enterpriseCode: request.enterpriseCode,
                authData: request.authData,
                authorization: request.methodCode === 'LOYALTY_REWARD' ? request.authorization : undefined,
                ownerId: request.ownerId,
                ...(participant ? structuredClone(participant) : {}),
                ...(auctionFunds ? { auctionFunds: structuredClone(auctionFunds) } : {}),
                orderCode: request.orderCode,
                cartCode: request.cartCode,
                paymentTransactionCode: request.paymentTransactionCode,
                operation: request.operation,
                sandboxMode: request.sandboxMode,
                sandboxRefundOutcome: request.sandboxRefundOutcome,
                captureCode: request.captureCode,
                refundIntent: request.refundIntent,
                methodCode: request.methodCode,
                amount: request.amount,
                currency: request.currency,
                providerToken: request.providerToken,
                providerReference: request.providerReference,
                walletCode: request.walletCode,
                programCode: request.programCode,
                rewardTypeCode: request.rewardTypeCode,
                reversalOfEntryCode: request.reversalOfEntryCode,
                sourceCode: request.sourceCode,
                targetType: request.targetType,
                targetCode: request.targetCode,
                payload: request.payload,
                idempotencyKey: request.idempotencyKey,
                correlationId: request.correlationId
            }));
            const model = this.transactionModel(request, adapter, response);
            const stored = await repository.record(model);
            if (!qualifiedCapture && request.paymentMode === undefined) return stored;
            const retained = await repository.find(request.tenant, request.idempotencyKey);
            if (!retained || !isDeepStrictEqual(retained.evidence?.paymentIntent, intent) ||
                retained.status !== model.status || retained.evidence.providerReference !== model.evidence.providerReference)
                throw new Error('Original payment receipt was not confirmed after persistence');
            this.assertReplayIntent(retained, intent);
            if (qualifiedCapture) adapter.validateCaptureRecord(request, retained);
            return retained;
        })();
        inFlight.set(key, { execution, intent, participant, auctionFunds, captureIntent });
        try { return await execution; } finally { inFlight.delete(key); }
    }
};
