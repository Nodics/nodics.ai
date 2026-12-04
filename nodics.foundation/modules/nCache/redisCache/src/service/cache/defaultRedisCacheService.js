/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nCache/redisCache/service/cache/DefaultRedisCacheService
 * @description Implements the distributed cache adapter contract using Redis namespacing, TTL, atomic consume, and incremental invalidation.
 * @layer service
 * @owner redisCache
 * @override Project modules may replace Redis integration while preserving namespacing, TTL, atomic consume, serialization, and invalidation contracts.
 */

module.exports = {
    /** Opens bounded exact-key offline cleanup through the provider-owned maintenance boundary. */
    openLocalResetMaintenance: function (options) {
        const owner = global.SERVICE?.DefaultRedisLocalResetMaintenanceService ||
            require('../maintenance/defaultRedisLocalResetMaintenanceService');
        return owner.open(options);
    },
    /** Reads an exact nonnegative Lua integer, including decimal bulk strings from the installed RESP driver. */
    scriptInteger: function (raw) {
        const value = typeof raw === 'string' && raw.length <= 16 && /^(0|[1-9][0-9]*)$/.test(raw) ? Number(raw) : raw;
        return Number.isSafeInteger(value) && value >= 0 ? value : undefined;
    },

    /** Atomically compares and stores a JSON version using one Redis script. */
    putVersioned: function (options) {
        try {
            const field = options.versionProperty || 'revision';
            const version = options.value && options.value[field];
            if (!Number.isSafeInteger(version) || version < 0) throw new Error('Invalid cache version');
            const unversioned = JSON.stringify({ ...options.value, [field]: undefined });
            const prefix = unversioned.slice(0, -1) + (unversioned.length > 2 ? ',' : '') + JSON.stringify(field) + ':';
            const script = [
                'local incoming = tonumber(ARGV[2])',
                'local raw = redis.call("GET", KEYS[1])',
                'if raw then',
                ' local current = cjson.decode(raw)',
                ' local version = current[ARGV[1]]',
                ' if type(version) ~= "number" or version < 0 or version % 1 ~= 0 then return -1 end',
                ' if ARGV[5] == "true" then incoming = math.max(incoming, version + 1) end',
                ' if incoming < version then return -1 end',
                'end',
                'if incoming > 9007199254740991 then return -1 end',
                'local value = ARGV[3]',
                'if ARGV[5] == "true" then',
                ' value = ARGV[6] .. string.format("%.0f", incoming) .. "}"',
                'end',
                'if tonumber(ARGV[4]) > 0 then redis.call("SET", KEYS[1], value, "EX", tonumber(ARGV[4]))',
                'else redis.call("SET", KEYS[1], value) end',
                'return string.format("%.0f", incoming)'
            ].join('\n');
            return Promise.resolve(options.channel.client.eval(script, {
                keys: [this.getKey(options)], arguments: [field, String(version), JSON.stringify(options.value), String(this.getTtl(options)), String(options.advance === true), prefix]
            })).then(reply => {
                if (reply === -1) throw new Error('Stale versioned cache write');
                const accepted = this.scriptInteger(reply);
                if (accepted === undefined || accepted < version || (options.advance !== true && accepted !== version))
                    throw new Error('Unconfirmed versioned cache write');
                return { code: 'SUC_CACHE_00000', result: { ...options.value, [field]: accepted } };
            }).catch(error => { throw new CLASSES.CacheError(error); });
        } catch (error) { return Promise.reject(new CLASSES.CacheError(error)); }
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

    /** Serializes and stores a value with the effective Redis TTL. */
    put: function (options) {
        try {
            let key = this.getKey(options);
            let ttl = this.getTtl(options);

            let write = ttl > 0 ? options.channel.client.set(key, JSON.stringify(options.value), { EX: ttl }) : options.channel.client.set(key, JSON.stringify(options.value));
            return Promise.resolve(write).then(() => ({ code: 'SUC_CACHE_00000', result: options.value })).catch(error => { throw new CLASSES.CacheError(error); });
        } catch (error) {
            return Promise.reject(new CLASSES.CacheError(error));
        }
    },

    /** Reads and deserializes one Redis value or returns the standard cache-miss error. */
    get: function (options) {
        try {
            let key = this.getKey(options);

            return Promise.resolve(options.channel.client.get(key)).then(value => {
                if (!value) throw new CLASSES.CacheError('ERR_CACHE_00001', 'Could not find any value for key: ' + key);
                return typeof value === 'string' ? JSON.parse(value) : value;
            }).catch(error => { throw error instanceof CLASSES.CacheError ? error : new CLASSES.CacheError(error); });
        } catch (error) {
            return Promise.reject(new CLASSES.CacheError(error));
        }
    },

    /** Atomically reads and deletes one value using Redis GETDEL. */
    consume: function (options) {
        return new Promise((resolve, reject) => {
            try {
                let key = this.getKey(options);
                if (typeof options.channel.client.getDel !== 'function') {
                    reject(new CLASSES.CacheError('ERR_CACHE_00006', 'Redis client does not support atomic GETDEL'));
                    return;
                }
                Promise.resolve(options.channel.client.getDel(key)).then(value => {
                    if (!value) throw new CLASSES.CacheError('ERR_CACHE_00001', 'Could not find any value for key: ' + key);
                    value = typeof value === 'string' ? JSON.parse(value) : value;
                    resolve(value);
                }).catch(error => reject(error instanceof CLASSES.CacheError ? error : new CLASSES.CacheError(error)));
            } catch (error) {
                reject(new CLASSES.CacheError(error));
            }
        });
    },

    /** Atomically increments a bounded Redis counter and renews TTL only after admission. */
    incrementBounded: function (options) {
        try {
            let key = this.getKey(options);
            let ttl = this.getTtl(options);
            let amount = options.amount === undefined ? 1 : options.amount;
            let maximum = options.maximum;
            if (!Number.isSafeInteger(amount) || amount < 1 ||
                !Number.isSafeInteger(maximum) || maximum < 1 || ttl < 1) {
                throw new Error('Bounded increment requires positive amount, maximum, and TTL');
            }
            let script = [
                'local current = tonumber(redis.call("GET", KEYS[1]) or "0")',
                'if not current or current < 0 or current % 1 ~= 0 or current > 9007199254740991 then return redis.error_reply("Invalid stored bounded counter") end',
                'local next = current + tonumber(ARGV[1])',
                'if next > tonumber(ARGV[2]) then return {0, string.format("%.0f", current)} end',
                'redis.call("SET", KEYS[1], string.format("%.0f", next), "EX", tonumber(ARGV[3]))',
                'return {1, string.format("%.0f", next)}'
            ].join('\n');
            return Promise.resolve(options.channel.client.eval(script, {
                keys: [key], arguments: [String(amount), String(maximum), String(ttl)]
            })).then(result => {
                if (!Array.isArray(result) || result.length !== 2) throw new Error('Unconfirmed bounded counter');
                const [decision, raw] = result;
                const value = this.scriptInteger(raw);
                if ((decision !== 0 && decision !== 1) || value === undefined ||
                    (decision === 1 ? (value < amount || value > maximum) : value <= maximum - amount))
                    throw new Error('Unconfirmed bounded counter');
                return { allowed: decision === 1, value, maximum };
            }).catch(error => { throw new CLASSES.CacheError(error); });
        } catch (error) {
            return Promise.reject(new CLASSES.CacheError(error));
        }
    },

    /** Invalidates matching namespaced Redis keys using incremental scanning. */
    flushByPrefix: function (options) {
        try {
            let prefix = SERVICE.DefaultCacheConfigurationService.createStoragePrefix(options) + (options.prefix || '');
            // The shared operation accepts a literal logical prefix; MATCH has its own glob syntax.
            let pattern = prefix.replace(/[\\*?[\]]/g, '\\$&') + '*';
            return this.collectKeys(options.channel.client, pattern).then(keys => {
                if (!Array.isArray(keys) || keys.some(key => typeof key !== 'string' || !key.startsWith(prefix)))
                    throw new Error('Redis prefix inventory is unconfirmed');
                let removal = keys.length > 0 ? options.channel.client.del(keys) : Promise.resolve(0);
                return Promise.resolve(removal).then(() => ({ code: 'SUC_CACHE_00000', result: keys }));
            }).catch(error => { throw new CLASSES.CacheError(error); });
        } catch (error) {
            return Promise.reject(new CLASSES.CacheError(error));
        }
    },

    /** Invalidates explicit namespaced Redis keys. */
    flushByKeys: function (options) {
        return new Promise((resolve, reject) => {
            try {

                let tmpKeys = [];
                if (options.keys && options.keys.length > 0) {
                    for (var i = 0; i < options.keys.length; i++) {
                    tmpKeys[i] = SERVICE.DefaultCacheConfigurationService.createStorageKey(options, options.keys[i]);
                    }
                }

                Promise.resolve(tmpKeys.length > 0 ? options.channel.client.del(tmpKeys) : 0).then(() => resolve({
                    code: 'SUC_CACHE_00000',
                    result: tmpKeys
                })).catch(error => reject(new CLASSES.CacheError(error)));
            } catch (error) {
                reject(new CLASSES.CacheError(error));
            }
        });
    },

    /** Builds the canonical cache key shared by all Redis operations. */
    getKey: function (options) {
        return SERVICE.DefaultCacheConfigurationService.createStorageKey(options);
    },

    /** Resolves the effective TTL while preserving explicit non-expiring values. */
    getTtl: function (options) {
        return SERVICE.DefaultCacheConfigurationService.resolveTtl(options);
    },

    /** Uses incremental SCAN so prefix cleanup does not block a shared Redis server. */
    collectKeys: async function (client, pattern) {
        let keys = [];
        for await (let key of client.scanIterator({ MATCH: pattern, COUNT: 100 })) keys.push(key);
        return keys;
    }
};
