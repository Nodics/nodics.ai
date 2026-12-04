/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const providerDefaults = require("../../../config/properties").cache.default.engines.redis.options;

/**
 * @module nodics.foundation/modules/nCache/redisCache/src/service/engine/defaultRedisCacheEngineService
 * @description Implements nCache default redis cache engine service business behavior and extension logic.
 * @layer service
 * @owner redisCache
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /** Resolves primary TLS settings independently of the Sentinel discovery connection. */
    primaryTlsOptions: function (source) {
        const socket = source.socket || {};
        if (!source.tls && !socket.tls) return undefined;
        // Endpoint discovery owns addresses. Only connection security belongs in a TLS options object.
        const { host, port, path, tls, ...socketOptions } = socket;
        const options = Object.assign({}, socketOptions);
        for (const selection of [source.tls, tls]) {
            if (selection === undefined || selection === false || selection === true) continue;
            if (!selection || typeof selection !== 'object' || Array.isArray(selection) ||
                ['host', 'port', 'path'].some(key => Object.hasOwn(selection, key))) {
                throw new Error('Invalid Redis primary TLS options');
            }
            Object.assign(options, selection);
        }
        return options;
    },

    /** Reads a bounded retry count or a millisecond budget without replacing an explicit zero retry count. */
    sentinelInteger: function (value, minimum, maximum, field) {
        const number = typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value))
            ? Number(value) : NaN;
        if (!Number.isSafeInteger(number) || number < minimum || number > maximum) {
            throw new Error('Invalid Redis Sentinel ' + field);
        }
        return number;
    },

    /** Validates and converts layered Sentinel settings into ioredis connection options. */
    buildSentinelOptions: function (source) {
        if (source.sentinel?.enabled !== true) return null;
        const sentinel = { ...providerDefaults.sentinel, ...source.sentinel };
        if (typeof sentinel.name !== 'string' || !sentinel.name.trim() || !Array.isArray(sentinel.endpoints) || !sentinel.endpoints.length) {
            throw new Error('Redis Sentinel requires a master name and at least one endpoint');
        }
        const sentinels = sentinel.endpoints.map(endpoint => {
            if (typeof endpoint?.host !== 'string' || !endpoint.host.trim()) {
                throw new Error('Every Redis Sentinel endpoint requires a valid host and port');
            }
            return { host: endpoint.host, port: this.sentinelInteger(endpoint.port, 1, 65535, 'endpoint: expected valid host and port') };
        });
        for (const field of ['connectTimeout', 'commandTimeout', 'retryDelayMs', 'maximumRetryDelayMs']) {
            sentinel[field] = this.sentinelInteger(sentinel[field], 1, 2147483647, field);
        }
        if (typeof sentinel.enableReadyCheck !== 'boolean') throw new Error('Invalid Redis Sentinel enableReadyCheck');
        const options = {
            sentinels,
            name: sentinel.name,
            db: Number(source.database ?? source.db ?? 0),
            username: source.username,
            password: source.password,
            sentinelUsername: sentinel.username,
            sentinelPassword: sentinel.password,
            connectTimeout: sentinel.connectTimeout,
            commandTimeout: sentinel.commandTimeout,
            enableReadyCheck: sentinel.enableReadyCheck,
            maxRetriesPerRequest: this.sentinelInteger(sentinel.maxRetriesPerRequest, 0, Number.MAX_SAFE_INTEGER, 'maxRetriesPerRequest'),
            sentinelRetryStrategy: this.calculateSentinelRetryDelay.bind(this, sentinel),
            retryStrategy: this.calculateSentinelRetryDelay.bind(this, sentinel)
        };
        if (source.name) options.connectionName = source.name;
        const primaryTls = this.primaryTlsOptions(source);
        if (primaryTls) {
            options.tls = primaryTls;
            options.enableTLSForSentinelMode = true;
        }
        if (sentinel.tls) options.sentinelTLS = sentinel.tls === true ? {} : sentinel.tls;
        return options;
    },

    /** Calculates one bounded retry delay from the provider's effective Sentinel policy. */
    calculateSentinelRetryDelay: function (sentinel, times) {
        return Math.min(times * sentinel.retryDelayMs, sentinel.maximumRetryDelayMs);
    },

    /** Preserves socket-level deployment overrides and primary TLS material for the standalone client. */
    buildDirectOptions: function (source) {
        const options = { database: Number(source.database ?? source.db ?? 0) };
        if (source.url) options.url = source.url;
        if (source.host !== undefined || source.port !== undefined || source.socket || source.tls) {
            const socket = { ...source.socket };
            if (socket.host === undefined && source.host !== undefined) socket.host = source.host;
            if (socket.port === undefined && source.port !== undefined) socket.port = Number(source.port);
            const tlsOptions = this.primaryTlsOptions(source);
            if (tlsOptions) Object.assign(socket, tlsOptions, { tls: true });
            options.socket = socket;
        }
        for (const property of ['username', 'password', 'name']) {
            if (source[property] !== undefined) options[property] = source[property];
        }
        return options;
    },

    /**
     * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * This function is used to finalize entity loader process. If there is any functionalities, required to be executed after entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**

     * Initializes cache behavior for the module runtime.

     *

     * @param {*} redisCacheConfig Method input.

     * @param {*} moduleName Method input.

     * @returns {*} Method result.

     */

    initCache: function (redisCacheConfig, moduleName) {
        let _self = this;
        return new Promise((resolve, reject) => {
            _self.LOG.info('Initializing Redis cache instance for module: ' + moduleName);
            let source = Object.assign({}, redisCacheConfig.options || {});
            let sentinelOptions;
            try {
                sentinelOptions = _self.buildSentinelOptions(source);
            } catch (error) {
                reject(new CLASSES.CacheError(error, 'While validating Redis Sentinel configuration'));
                return;
            }
            let client = sentinelOptions
                ? SERVICE.DefaultSentinelRedisClientAdapterService.createSentinelClient(sentinelOptions)
                : require('redis').createClient(_self.buildDirectOptions(source));
            let settled = false;
            const rejectStartup = async (error, message) => {
                if (settled) return;
                settled = true;
                // A failed client has not entered the central engine registry yet.
                // Stop its reconnect loop here before returning the original error.
                try {
                    if (typeof client.destroy === 'function') await client.destroy();
                    else if (typeof client.disconnect === 'function') await client.disconnect();
                    else if (typeof client.quit === 'function') await client.quit();
                } catch (cleanupError) { /* Preserve the connection failure. */ }
                reject(new CLASSES.CacheError(error, message));
            };
            client.on('error', error => {
                _self.LOG.error('Redis cache client error for module: ' + moduleName, error);
                if (!settled) void rejectStartup(error, 'While creating Redis cache client');
            });
            client.connect().then(() => {
                if (!settled) {
                    settled = true;
                    _self.LOG.debug('Redis cache client is ready for module: ' + moduleName);
                    resolve({ code: 'SUC_CACHE_00000', result: client });
                }
            }).catch(error => rejectStartup(error, 'While connecting Redis cache client'));
        });
    },

    /**

     * Executes schema behavior.

     *

     * @param {*} localCacheConfig Method input.

     * @param {*} moduleName Method input.

     * @returns {*} Method result.

     */

    schema: function (localCacheConfig, moduleName) {
        let moduleObject = NODICS.getModule(moduleName);
        if (moduleObject && !UTILS.isBlank(moduleObject.rawSchema)) {
            return this.initCache(localCacheConfig, moduleName);
        } else {
            return Promise.resolve({
                code: 'SUC_CACHE_00001',
                message: 'None schema found for module: ' + moduleName
            });
        }
    },

    /**

     * Executes router behavior.

     *

     * @param {*} localCacheConfig Method input.

     * @param {*} moduleName Method input.

     * @returns {*} Method result.

     */

    router: function (localCacheConfig, moduleName) {
        if (UTILS.isRouterEnabled(moduleName)) {
            return this.initCache(localCacheConfig, moduleName);
        } else {
            return Promise.resolve({
                code: 'SUC_CACHE_00001',
                message: 'Router is not enabled for module: ' + moduleName
            });
        }
    },

    /**

     * Updates events information.

     *

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    registerEvents: async function (options) {
        const moduleObject = NODICS.getModule(options.moduleName);
        const database = Number(options.cacheOptions.database !== undefined ? options.cacheOptions.database : options.cacheOptions.db || 0);
        if (typeof options.storagePrefix !== 'string' || !options.storagePrefix)
            throw new CLASSES.CacheError('ERR_CACHE_00009', 'Redis events require the selected channel namespace');
        const setting = 'notify-keyspace-events';
        const current = (await options.publishClient.configGet(setting))[setting];
        if (typeof current !== 'string') throw new CLASSES.CacheError('ERR_CACHE_00009', 'Redis notification settings are unavailable');
        const required = ['E'];
        if (!current.includes('A')) {
            if (options.options.events.expired) required.push('x');
            if (options.options.events.del) required.push('g');
            if (options.options.events.evicted) required.push('e');
        }
        const missing = required.filter(flag => !current.includes(flag));
        if (missing.length) await options.publishClient.configSet(setting, current + missing.join(''));
        const subscriber = options.publishClient.duplicate();
        subscriber.on('error', error => this.LOG.error('Redis cache event subscriber failed for module: ' + options.moduleName, error));
        try {
            await subscriber.connect();
            await Promise.all(Object.keys(options.options.events || {}).map(event => {
                const trigger = options.options.events[event];
                const serviceName = trigger.substring(0, trigger.indexOf('.'));
                const functionName = trigger.substring(trigger.indexOf('.') + 1);
                return subscriber.subscribe('__keyevent@' + database + '__:' + event, key => {
                    if (typeof key !== 'string' || !key.startsWith(options.storagePrefix)) return;
                    if (key.startsWith('authToken_')) key = key.substring(10);
                    SERVICE[serviceName][functionName](key, null, {
                        moduleName: options.moduleName,
                        moduleObject: moduleObject
                    });
                });
            }));
            return subscriber;
        } catch (error) {
            try {
                if (typeof subscriber.destroy === 'function') await subscriber.destroy();
                else if (typeof subscriber.disconnect === 'function') await subscriber.disconnect();
            } catch (cleanupError) { /* Preserve the subscription failure. */ }
            throw error;
        }
    }
};
