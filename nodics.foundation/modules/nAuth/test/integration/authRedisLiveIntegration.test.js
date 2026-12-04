/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nAuth/test/integration/AuthRedisLiveIntegration
 * @description Runs the exactly-once refresh-token race against two real Redis
 * clients when an isolated live endpoint is explicitly supplied.
 * @layer test
 * @owner auth
 * @override Projects may point this test at an ephemeral CI Redis instance.
 */
const assert = require('assert');
const { randomUUID } = require('node:crypto');
const factory = require('../../../nCache/redisCache/test/support/liveRedisClientFactory');
const configuration = require('./authIntegrationTestConfiguration').load();

class CacheError extends Error {
    constructor(code, message) { super(message || code && code.message || String(code)); }
}
global.CLASSES = { CacheError };
global.SERVICE = {
    DefaultCacheConfigurationService: require('../../../nCache/cache/src/service/config/defaultCacheConfigurationService')
};

async function run() {
    if (!configuration.redisUrl) {
        console.log('nAuth distributed authentication live Redis NOT EXECUTED: set NODICS_AUTH_REDIS_LIVE_URL; use NODICS_AUTH_REDIS_REQUIRE_LIVE=true to require it');
        return;
    }
    const clients = Array.from({ length: 2 }, () => factory.create(configuration.redisUrl, {
        disableOfflineQueue: true, socket: { reconnectStrategy: false }
    }));
    // Command and connection rejections carry provider failures back to the test.
    for (const client of clients) client.on('error', () => {});
    const redisService = require('../../../nCache/redisCache/src/service/cache/defaultRedisCacheService');
    const key = 'live-refresh-' + randomUUID();
    const channels = clients.map(client => ({
        client, channelName: 'auth', channelOptions: { ttl: 60 },
        engineOptions: { options: { prefix: configuration.tenant } }
    }));
    const value = { tenant: configuration.tenant, loginId: 'live-user' };
    try {
        const connections = await Promise.allSettled(clients.map(client => client.connect()));
        const failed = connections.find(connection => connection.status === 'rejected');
        if (failed) throw failed.reason;
        await redisService.put({ channel: channels[0], key, value });
        const outcomes = await Promise.allSettled(Array.from({ length: 20 }, (unused, index) =>
            redisService.consume({ key, channel: channels[index % channels.length] })));
        assert.deepStrictEqual(outcomes.filter(item => item.status === 'fulfilled').map(item => item.value), [value]);
        assert.strictEqual(outcomes.filter(item => item.status === 'rejected').length, 19);
        console.log('nAuth distributed authentication live Redis exactly-once contract validated');
    } finally {
        try {
            if (clients[0].isReady) await redisService.flushByKeys({ channel: channels[0], keys: [key] });
        } finally {
            await Promise.all(clients.filter(client => client.isOpen).map(client => client.quit()));
        }
    }
}

run().catch(error => { console.error(error); process.exit(1); });
