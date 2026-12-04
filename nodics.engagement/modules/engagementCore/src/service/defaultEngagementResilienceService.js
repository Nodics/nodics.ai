/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
const crypto = require('crypto');
/** @module engagementCore/src/service/defaultEngagementResilienceService @description Defines bounded pagination, residency, signed delivery, backpressure, retry, recovery checkpoint, and compatibility evidence for enterprise Engagement workloads. @layer service @owner engagementCore @override Providers and projects may replace transport/storage adapters while preserving these safety invariants. */
const ownerDefaults = require('../../config/properties').engagementCore;
const policyValues = require('../utils/engagementPolicyValues');

module.exports = {
    /** Enforces bounded cursor pagination. */
    page: function (query, policy) {
        const maximum = policyValues.integer(policy.maximumPageSize, ownerDefaults.resilience.maximumPageSize, 'maximumPageSize');
        const requested = query?.limit;
        const size = requested === undefined || requested === null || requested === '' || requested === 0 ? 25 : requested;
        const limit = Math.min(Math.max(1, policyValues.integer(size, 25, 'limit', Number.MIN_SAFE_INTEGER)), maximum);
        return { limit, cursor: query?.cursor, sort: query?.sort || 'createdAt:asc,code:asc' };
    },
    /** Validates that a workload remains in an allowed residency region. */ assertRegion: function (region, policy) { region = region || policy.defaultRegion; if (!(policy.allowedRegions || []).includes(region)) throw new Error('engagement region is not allowed by residency policy'); return region; },
    /** Produces a provider-neutral HMAC signature without exposing the secret. */ sign: function (body, timestamp, secret, policy) { if (!secret) throw new Error('webhook signing secret is required'); let payload = String(timestamp) + '.' + JSON.stringify(body); return crypto.createHmac(policyValues.text((policy.webhook || {}).signatureAlgorithm, ownerDefaults.resilience.webhook.signatureAlgorithm, 'signatureAlgorithm'), secret).update(payload).digest('hex'); },
    /** Verifies signature and replay window for inbound or outbound webhook evidence. */
    verify: function (body, timestamp, signature, secret, now, policy) {
        const asMilliseconds = value => {
            if (value instanceof Date) return value.getTime();
            if (typeof value === 'string' && value.trim()) return Number(value);
            return value;
        };
        const sentAt = asMilliseconds(timestamp);
        const receivedAt = asMilliseconds(now ?? Date.now());
        if (!Number.isSafeInteger(sentAt) || !Number.isSafeInteger(receivedAt)) return false;
        const windowSeconds = policyValues.integer((policy.webhook || {}).replayWindowSeconds, ownerDefaults.resilience.webhook.replayWindowSeconds, 'replayWindowSeconds', 0);
        if (Math.abs(receivedAt - sentAt) > windowSeconds * 1000) return false;
        const expected = this.sign(body, timestamp, secret, policy);
        const supplied = Buffer.from(String(signature));
        const calculated = Buffer.from(expected);
        return supplied.length === calculated.length && crypto.timingSafeEqual(supplied, calculated);
    },
    /** Returns exponential retry evidence with bounded jitter-free scheduling for deterministic tests. */ retry: function (attempt, now, policy) { let maximum = policyValues.integer(policy.maximumDeliveryAttempts, ownerDefaults.resilience.maximumDeliveryAttempts, 'maximumDeliveryAttempts'); let nextAttempt = Number(attempt || 0) + 1; if (nextAttempt >= maximum) return { attempt: nextAttempt, maximumAttempts: maximum, status: 'DEAD_LETTER' }; let delay = Math.min(policyValues.integer(policy.maximumRetryMilliseconds, ownerDefaults.resilience.maximumRetryMilliseconds, 'maximumRetryMilliseconds', 0), policyValues.integer(policy.baseRetryMilliseconds, ownerDefaults.resilience.baseRetryMilliseconds, 'baseRetryMilliseconds', 0) * Math.pow(2, Math.max(0, nextAttempt - 1))); return { attempt: nextAttempt, maximumAttempts: maximum, status: 'RETRY_PENDING', nextAttemptAt: new Date(Number(now || Date.now()) + delay) }; },
    /** Applies a hard in-flight limit for provider backpressure. */ capacity: function (inFlight, policy) { let maximum = policyValues.integer(policy.maximumInFlightDeliveries, ownerDefaults.resilience.maximumInFlightDeliveries, 'maximumInFlightDeliveries', 0); return { accepted: Number(inFlight || 0) < maximum, inFlight: Number(inFlight || 0), maximumInFlight: maximum, status: Number(inFlight || 0) < maximum ? 'AVAILABLE' : 'BACKPRESSURE' }; },
    /** Creates restart-safe recovery evidence without copying domain payloads. */ checkpoint: function (command, policy) { let region = this.assertRegion(command.region, policy); return { tenant: command.tenant, workloadCode: command.workloadCode, partitionKey: command.partitionKey, region: region, cursor: command.cursor, sourceHash: command.sourceHash, processedCount: Number(command.processedCount || 0), failedCount: Number(command.failedCount || 0), status: command.status || 'CURRENT', startedAt: command.startedAt, checkpointedAt: command.now || new Date(), correlationId: command.correlationId }; },
    /** Evaluates a version against supported majors and minimum deprecation notice. */ compatibility: function (command, policy) { let major = Number(String(command.version).split('.')[0]); let supported = (policy.compatibility || {}).supportedMajorVersions || []; let compatibility = supported.includes(major) ? 'CURRENT' : 'BREAKING'; if (command.deprecatedAt && command.sunsetAt) { let days = (new Date(command.sunsetAt) - new Date(command.deprecatedAt)) / 86400000; if (days < policyValues.integer((policy.compatibility || {}).minimumDeprecationDays, ownerDefaults.resilience.compatibility.minimumDeprecationDays, 'minimumDeprecationDays', 0)) throw new Error('deprecation window is below compatibility policy'); compatibility = 'DEPRECATED'; } return Object.assign({}, command, { compatibility: compatibility, evaluatedAt: command.now || new Date() }); }
};
