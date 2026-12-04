/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const crypto = require('node:crypto');
/**
 * @module paymentProviderCore/src/service/defaultPaymentCallbackSecurityService
 * @description Verifies signed callbacks, freshness, and replay evidence.
 * @layer service
 * @owner paymentProviderCore
 * @override A later active module can extend DefaultPaymentCallbackSecurityService through the service loader using the same artifact name.
 */
const pendingByStore = new WeakMap();
module.exports = {
    /**
     * Validates the original signed bytes and records this event once in the supplied replay scope.
     * @param {Object} request Adapter-selected event ID, raw body, timestamp and hex signature.
     * @param {*} secret Existing provider signing credential.
     * @param {Object} replayStore Owner-supplied durable event-ID store.
     * @param {number} [now] Clock value for the existing freshness window.
     * @returns {Promise<Object>} Verification evidence for the recorded event.
     */
    verify: async function (request, secret, replayStore, now) {
        if (!request || typeof request.eventId !== 'string' || !request.eventId.trim() ||
            typeof request.signature !== 'string' || request.signature.length !== 64 || !/^[0-9a-f]+$/iu.test(request.signature) ||
            !(typeof request.body === 'string' || request.body instanceof Uint8Array))
            throw new Error('Signed callback evidence is required');
        const { timestamp, eventId } = request;
        const receivedAt = Number(now ?? Date.now()), signedAt = Number(timestamp);
        if (!['number', 'string'].includes(typeof timestamp) || String(timestamp).trim() === '' ||
            !Number.isFinite(signedAt) || !Number.isFinite(receivedAt) || Math.abs(receivedAt - signedAt) > 300000)
            throw new Error('Callback expired');
        const expected = crypto.createHmac('sha256', secret).update(String(timestamp) + '.').update(request.body).digest();
        if (!crypto.timingSafeEqual(expected, Buffer.from(request.signature, 'hex'))) throw new Error('Invalid callback signature');
        if (typeof replayStore?.exists !== 'function' || typeof replayStore.record !== 'function') throw new Error('Callback replay store is unavailable');
        let pending = pendingByStore.get(replayStore);
        if (!pending) { pending = new Set(); pendingByStore.set(replayStore, pending); }
        if (pending.has(eventId)) throw new Error('Callback replay');
        pending.add(eventId);
        try {
            const prior = await replayStore.exists(eventId);
            if (prior === true) throw new Error('Callback replay');
            if (prior !== false) throw new Error('Callback replay state is unconfirmed');
            const acknowledgement = await replayStore.record(eventId);
            if (acknowledgement === false || acknowledgement === null || acknowledgement?.success === false)
                throw new Error('Callback receipt was refused');
            return Object.freeze({ verified: true, eventId });
        } finally {
            pending.delete(eventId);
        }
    }
};
