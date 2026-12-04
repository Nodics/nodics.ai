/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cache/test/platformRateLimitContract.test
 * @description Checks distributed admission, unavailable capabilities and exhaustion of the platform rate limit.
 * @layer test
 * @owner cache
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');
const service = require('../src/service/rate/defaultRateLimitService');
const cacheConfiguration = require('../src/service/config/defaultCacheConfigurationService');
const cacheService = require('../src/service/cache/defaultCacheService');
let calls = [];
global.SERVICE = {
    DefaultCacheConfigurationService: cacheConfiguration,
    DefaultCacheEngineService: {
        getCacheEngine: () => ({ engineOptions: { distributed: true, atomicBoundedIncrement: true, capabilities: { distributed: true, atomicBoundedIncrement: true } } })
    },
    DefaultCacheService: {
        incrementBounded: options => {
            calls.push(options);
            return Promise.resolve({ allowed: calls.length < 2, value: 1, maximum: 1 });
        }
    }
};

(async () => {
    const input = { tenant: 'tenant-a', capability: 'kyc', operation: 'submit', identity: 'private-subject', limit: 1, windowSeconds: 60, requireDistributed: true };
    const accepted = await service.enforce(input);
    assert.strictEqual(accepted.distributed, true);
    assert.strictEqual(calls[0].key.includes('private-subject'), false, 'Raw identities must not be stored in counter keys');
    await assert.rejects(() => service.enforce(input), error => error.code === 'ERR_CACHE_00011');
    const increment = SERVICE.DefaultCacheService.incrementBounded;
    for (const receipt of [undefined, { allowed: true, value: 0, maximum: 1 },
        { allowed: false, value: 0, maximum: 1 }, { allowed: 'yes', value: 1, maximum: 1 },
        { allowed: true, value: 2, maximum: 1 }, { allowed: true, value: 1, maximum: 2 }]) {
        SERVICE.DefaultCacheService.incrementBounded = async () => receipt;
        await assert.rejects(service.enforce(input), { code: 'ERR_CACHE_00012' });
    }
    SERVICE.DefaultCacheService.incrementBounded = increment;
    const channel = { engineOptions: { distributed: true, atomicBoundedIncrement: true } };
    SERVICE.DefaultCacheEngineService.getCacheEngine = () => channel;
    calls = [];
    assert.equal((await service.enforce(input)).distributed, true, 'Legacy flags still qualify a bounded increment');
    assert.equal(cacheService.getChannelCapabilities(channel).atomicBoundedIncrement, true);

    channel.engineOptions.capabilities = { distributed: false, atomicBoundedIncrement: true };
    assert.equal(cacheService.getChannelCapabilities(channel).distributed, false);
    await assert.rejects(() => service.enforce(input), { code: 'ERR_CACHE_00012' });

    channel.engineOptions.capabilities = { distributed: true, atomicBoundedIncrement: false };
    assert.equal(cacheService.getChannelCapabilities(channel).atomicBoundedIncrement, false);
    await assert.rejects(() => service.enforce(input), { code: 'ERR_CACHE_00012' });
    assert.equal(calls.length, 1, 'An explicit capability refusal reaches no counter writes');
    console.log('Platform rate limit contract tests passed');
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
