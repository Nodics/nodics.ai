/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
const exact = require('../../../../../../../nodics.foundation/modules/nCommon/src/utils/exactAmount');
const balanceRoute = require('../router/routers').inventory.operator.balanceAction;

const crypto = require('node:crypto');

/**
 * @module inventory/src/service/defaultInventoryOperationService
 * @description Owns explicit BackOffice stock operations while keeping balance and movement schemas read-only through generic CRUD.
 * @layer service
 * @owner inventory
 * @override A later active module can extend DefaultInventoryOperationService through the service loader using the same artifact name.
 */
module.exports = {
    /** Rejects operational writes on the policy runtime without changing ordinary Online ownership. @returns {boolean} Runtime admission. @override Preserve stock/policy separation. */
    requireOperationalRuntime: function () {
        if (SERVICE.DefaultModuleService?.isLocalModuleActive?.('inventory') !== true ||
            CONFIG.get('runtimeRole')?.publication !== 'OPERATIONAL' ||
            CONFIG.get('inventory')?.publication?.runtimeRole !== 'ONLINE')
            throw new Error('Inventory operational mutation requires local ownership, OPERATIONAL runtime and ONLINE serving policy');
        return true;
    },
    /** Checks immutable release targets without granting stock authority. Live balances are derived through owner operations, not operational snapshot imports. @param {Object} request Trusted target metadata. @returns {boolean} Admission. @override Additional owner admission must retain stock provenance and runtime guards. */
    validateImportTarget: function (request) {
        if (['inventoryBalance', 'inventoryMovement', 'inventoryReservation'].includes(request.schemaName)) {
            this.requireOperationalRuntime();
            if (request.lifecycle === 'OPERATIONAL_VERSIONED')
                throw new Error('Operational stock snapshots require governed Inventory operations; direct release import is not approved');
        }
        return true;
    },
    /** Builds service credentials for Inventory-owned persistence. @param {Object} request Request. @returns {Object} Service auth data. */
    serviceAuthData: function (request) {
        return Object.assign({}, request.authData || {}, {
            tenant: request.tenant,
            enterpriseCode: request.enterpriseCode,
            principalId: 'inventoryOperationService',
            code: 'inventoryOperationService',
            loginId: 'inventoryOperationService',
            principalType: 'service',
            userGroups: ['serviceAccountUserGroup'],
            groups: ['serviceAccountUserGroup']
        });
    },
    /** Resolves a schema-compatible date value. @param {*} value Candidate timestamp. @returns {Date} Date. */
    schemaDate: function (value) { return value instanceof Date ? value : value ? new Date(value) : new Date(); },
    /** Reuses the registered action's token, access group and permission with the original operator and Enterprise. */
    operatorContext: function (request) {
        const auth = request.authData || {}, tenant = auth.tenant, enterpriseCode = auth.enterpriseCode || auth.entCode;
        const actorId = auth.principalId || auth.userId || auth.loginId || auth.code;
        const atRoute = { ...request, router: balanceRoute };
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        if (!['human', 'service'].includes(auth.principalType) || ![tenant, enterpriseCode, actorId].every(value => typeof value === 'string' && value.trim() === value && value.length > 0) ||
            [auth.tenantCode, request.tenant, request.tenantCode].some(value => value !== undefined && value !== tenant) ||
            [auth.enterpriseCode, auth.entCode, request.enterpriseCode, request.entCode].some(value => value !== undefined && value !== enterpriseCode) ||
            request.actorId !== undefined && request.actorId !== actorId ||
            !security?.hasAcceptedTokenType(atRoute) || !security.hasAccessGroup(atRoute) || !security.hasRoutePermission(atRoute))
            throw new Error('Authenticated tenant, Enterprise and operator are required for Inventory operations');
        return { ...request, tenant, enterpriseCode, actorId };
    },
    /** Reads the exact owner bean through Inventory's qualified persistence member. */
    getBalance: async function (request) {
        const row = await SERVICE.DefaultInventoryReservationOperationService.read('DefaultInventoryBalanceService', request, { code: request.balanceCode });
        if (!row) throw new Error('Inventory balance was not found');
        return row;
    },
    /** Compare-and-set the observed balance inside the same owner transaction as its movement. */
    saveBalance: async function (request, before, patch) {
        this.requireOperationalRuntime();
        if (!request.transactionContext) throw new Error('Inventory owner transaction is required');
        return SERVICE.DefaultInventoryReservationOperationService.update('DefaultInventoryBalanceService', request, before, patch);
    },
    /** Inserts one unique movement and confirms its persisted original evidence. */
    saveMovement: async function (request, movement) {
        this.requireOperationalRuntime();
        if (!request.transactionContext) throw new Error('Inventory owner transaction is required');
        return SERVICE.DefaultInventoryReservationOperationService.insert('DefaultInventoryMovementService', request, movement);
    },
    /** Resolves an idempotency key from route headers or operation payload. @param {Object} request Request. @returns {string} Key. */
    idempotencyKey: function (request) {
        const key = request.idempotencyKey || request.payload?.idempotencyKey;
        if (typeof key !== 'string' || !key.trim() || (request.idempotencyKey && request.payload?.idempotencyKey && request.idempotencyKey !== request.payload.idempotencyKey))
            throw new Error('Idempotency-Key is required');
        return key;
    },
    /** Rejects generic RETURN; only the qualified physical owner may apply original shipment/receipt disposition authority. */
    requireReturnAuthority: function (request) {
        if (String(request.actionCode || request.payload?.actionCode || '').toUpperCase() === 'RETURN')
            throw new CLASSES.NodicsError('ERR_INVENTORY_RETURN_UNQUALIFIED');
    },
    /** Computes stock deltas for one supported Inventory operation. @param {Object} request Request. @returns {Object} Operation delta. */
    operationDelta: function (request) {
        this.requireReturnAuthority(request);
        const payload = request.payload || {}, action = String(request.actionCode || payload.actionCode || '').toUpperCase();
        const raw = payload.quantity;
        if (typeof raw !== 'string' && (typeof raw !== 'number' || !Number.isFinite(raw) || Math.abs(raw) > Number.MAX_SAFE_INTEGER))
            throw new Error('Valid quantity is required for Inventory operation');
        const amount = exact.normalize(typeof raw === 'number'
            ? raw.toLocaleString('en-US', { useGrouping: false, maximumSignificantDigits: 21 }) : raw);
        if (exact.compare(amount, '0') <= 0 && action !== 'ADJUST') throw new Error('Positive quantity is required for this Inventory operation');
        if (action === 'RECEIVE') return { movementType: 'RECEIPT', onHandDelta: amount, availableDelta: amount };
        if (action === 'ADJUST') return { movementType: 'ADJUST', onHandDelta: amount, availableDelta: amount };
        throw new Error('Unsupported Inventory operation action');
    },
    /** Returns a stable response only when the retained manual movement proves the original command and stock changes. */
    retainedBalanceAction: async function (request, code, command) {
        const row = await SERVICE.DefaultInventoryReservationOperationService.read('DefaultInventoryMovementService', request, { code });
        if (!row) return undefined;
        const original = row.evidence?.balanceAction;
        const before = original?.before, after = original?.balance;
        if (!original || !before || !after || original.actorId !== request.actorId ||
            original.principalType !== request.authData.principalType || original.idempotencyKey !== command.idempotencyKey ||
            original.actionCode !== request.actionCode || row.quantity !== command.delta.onHandDelta ||
            row.referenceCode !== command.referenceCode || row.movementType !== command.delta.movementType ||
            [before, after].some(item => item.code !== request.balanceCode || item.tenant !== request.tenant ||
                item.enterpriseCode !== request.enterpriseCode || item.warehouseCode !== row.warehouseCode || item.sku !== row.sku) ||
            !Number.isSafeInteger(before.revision) || before.revision < 0 || before.revision + 1 !== after.revision ||
            after.revision !== row.balanceRevision || after.onHand !== exact.add(before.onHand, row.quantity) ||
            after.available !== exact.add(before.available, row.quantity))
            throw new Error('Original Inventory movement cannot confirm this stock operation');
        const { evidence, ...movement } = row;
        return { tenant: request.tenant, actionCode: request.actionCode, balance: after, movement, before, operator: original.actorId };
    },
    /** Applies one scoped RECEIVE or ADJUST using the original command key and atomic balance/receipt persistence. */
    balanceAction: async function (input) {
        this.requireReturnAuthority(input);
        const delta = this.operationDelta(input);
        const request = this.operatorContext(input);
        const actor = structuredClone(request.authData);
        this.requireOperationalRuntime();
        const idempotencyKey = this.idempotencyKey(input);
        if (typeof request.balanceCode !== 'string' || !request.balanceCode) throw new Error('Inventory balance code is required');
        if (input.payload?.referenceCode !== undefined && (typeof input.payload.referenceCode !== 'string' || !input.payload.referenceCode.trim()))
            throw new Error('Inventory reference code is invalid');
        const command = { delta, idempotencyKey, referenceCode: input.payload?.referenceCode || idempotencyKey };
        const code = 'inventoryMovement:' + crypto.createHash('sha1').update([request.tenant, request.balanceCode, request.actionCode, idempotencyKey].join('|')).digest('hex');
        const owner = SERVICE.DefaultInventoryReservationOperationService;
        await owner.persistence(request, false);
        const current = () => {
            const next = this.operatorContext(input);
            if (next.tenant !== request.tenant || next.enterpriseCode !== request.enterpriseCode || next.actorId !== request.actorId ||
                next.actionCode !== request.actionCode || next.balanceCode !== request.balanceCode || next.authData.principalType !== actor.principalType)
                throw new Error('Inventory operator or stock command scope changed');
            return next;
        };
        const original = () => this.retainedBalanceAction(current(), code, command);
        try {
            return await SERVICE.DefaultDatabaseTransactionService.execute({ moduleName: 'inventory', tenant: request.tenant }, async transactionContext => {
                const tx = { ...current(), transactionContext };
                const previous = await this.retainedBalanceAction(tx, code, command);
                if (previous) return previous;
                const before = await this.getBalance(tx), now = this.schemaDate(input.now);
                if (!Number.isSafeInteger(before.revision) || before.revision < 0 || !Number.isSafeInteger(before.revision + 1))
                    throw new Error('Inventory balance revision is invalid');
                const patch = { onHand: exact.add(before.onHand, delta.onHandDelta), available: exact.add(before.available, delta.availableDelta),
                    revision: before.revision + 1, updated: now };
                current();
                const balance = await this.saveBalance(tx, before, patch);
                const stockFields = ['code', 'tenant', 'enterpriseCode', 'warehouseCode', 'sku', 'inventoryStrategy', 'digitalDeliveryType',
                    'couponBatchCode', 'promotionCode', 'onHand', 'reserved', 'allocated', 'available', 'revision', 'active', 'created', 'updated'];
                const snapshot = row => Object.fromEntries(stockFields.filter(key => Object.hasOwn(row, key)).map(key => [key, row[key]]));
                const movement = { code, tenant: tx.tenant, enterpriseCode: tx.enterpriseCode, warehouseCode: before.warehouseCode, sku: before.sku,
                    quantity: delta.onHandDelta, movementType: delta.movementType, referenceCode: command.referenceCode,
                    balanceRevision: patch.revision, occurredAt: now, correlationId: input.correlationId || input.requestId || idempotencyKey,
                    active: true, created: now, updated: now, evidence: { balanceAction: { actorId: tx.actorId, principalType: tx.authData.principalType,
                        idempotencyKey, actionCode: tx.actionCode, before: snapshot(before), balance: snapshot(balance) } } };
                current();
                await this.saveMovement(tx, movement);
                const result = await this.retainedBalanceAction(tx, code, command);
                current();
                if (!result) throw new Error('Inventory movement was not confirmed');
                return result;
            });
        } catch (error) {
            const retained = await original();
            if (retained) return retained;
            throw error;
        }
    }
};
