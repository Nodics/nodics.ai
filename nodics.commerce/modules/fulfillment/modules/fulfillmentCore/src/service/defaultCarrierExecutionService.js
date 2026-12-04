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
 * @module fulfillmentCore/src/service/defaultCarrierExecutionService
 * @description Enforces a bounded idempotent carrier adapter contract.
 * @layer service
 * @owner fulfillmentCore
 * @override A later active module can extend DefaultCarrierExecutionService through the service loader using the same artifact name.
 */
const { createHash } = require('node:crypto');
const inFlight = new WeakMap();

module.exports = {
    /** Hashes the provider's JSON parcel and address selections without retaining either on the receipt. */
    selectionDigest: function (command) {
        const encoded = JSON.stringify({ parcels: command.parcels, addressReference: command.addressReference }, (_key, object) => {
            if (typeof object === 'number' && !Number.isFinite(object)) throw new Error('Invalid carrier selection');
            if (!object || typeof object !== 'object' || Array.isArray(object)) return object;
            return Object.fromEntries(Object.keys(object).sort().map(key => [key, object[key]]));
        });
        return createHash('sha256').update(encoded).digest('hex');
    },

    /** Only the same original command may reuse a stored result, including its provider and tenant. */
    verifyReceipt: function (record, command, carrierCode, digest) {
        if (!record || record.tenant !== command.tenant || record.idempotencyKey !== command.idempotencyKey ||
            record.operation !== command.operation || record.shipmentCode !== command.shipmentCode || record.carrierCode !== carrierCode ||
            (record.selectionDigest === undefined
                ? command.parcels !== undefined || command.addressReference !== undefined
                : record.selectionDigest !== digest))
            throw new Error('Carrier receipt does not identify the original operation');
        return record;
    },

    /**
     * Sends a supported command once per in-flight repository key and inspects retained evidence on replay.
     * @param {Object} request Tenant-scoped carrier command.
     * @param {Object} adapter Selected carrier implementation.
     * @param {Object} repository Existing receipt reader and writer.
     * @returns {Promise<Object>} Retained outcome for this tenant and original carrier command.
     */
    execute: async function (request, adapter, repository) {
        const service = this || module.exports;
        if (typeof request?.tenant !== 'string' || !request.tenant.trim() ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant) ||
            typeof request.idempotencyKey !== 'string' || !request.idempotencyKey.trim() ||
            !['QUOTE', 'CREATE_SHIPMENT', 'CANCEL_SHIPMENT', 'TRACK', 'CREATE_RETURN'].includes(request.operation))
            throw new Error('Valid tenant carrier operation is required');
        if (typeof adapter?.code !== 'string' || !adapter.code.trim() || typeof adapter.execute !== 'function')
            throw new Error('Conformant carrier adapter is required');
        if (typeof repository?.find !== 'function' || typeof repository.record !== 'function')
            throw new Error('Carrier receipt repository is required');
        const carrierCode = adapter.code;
        const command = Object.freeze(structuredClone({ tenant: request.tenant, operation: request.operation,
            shipmentCode: request.shipmentCode, parcels: request.parcels, addressReference: request.addressReference,
            idempotencyKey: request.idempotencyKey, correlationId: request.correlationId }));
        const digest = service.selectionDigest(command);
        const key = JSON.stringify([command.tenant, command.idempotencyKey]);
        let operations = inFlight.get(repository);
        if (!operations) { operations = new Map(); inFlight.set(repository, operations); }
        const previous = operations.get(key);
        if (previous) {
            service.verifyReceipt(previous.intent, command, carrierCode, digest);
            return previous.promise;
        }
        const intent = { tenant: command.tenant, carrierCode, operation: command.operation,
            shipmentCode: command.shipmentCode, idempotencyKey: command.idempotencyKey, selectionDigest: digest };
        const promise = Promise.resolve().then(async () => {
            const existing = await repository.find(command.tenant, command.idempotencyKey);
            if (existing) {
                if (!existing.externalReference || !existing.status) throw new Error('Carrier outcome is unconfirmed');
                return service.verifyReceipt(existing, command, carrierCode, digest);
            }
            const result = await adapter.execute(command);
            if (!result?.reference || !result.status) throw new Error('Carrier outcome is unconfirmed');
            const record = await repository.record(Object.freeze({ ...intent, externalReference: result.reference,
                status: result.status, correlationId: command.correlationId }));
            if (record?.externalReference !== result.reference || record.status !== result.status)
                throw new Error('Carrier outcome is unconfirmed');
            return service.verifyReceipt(record, command, carrierCode, digest);
        });
        operations.set(key, { intent, promise });
        try { return await promise; }
        finally { operations.delete(key); }
    }
};
