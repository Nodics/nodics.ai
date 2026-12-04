/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nCache/nodeCache/service/cache/DefaultLocalCacheService
 * @description Implements the cache adapter contract for process-local storage without mutating caller-owned values.
 * @layer service
 * @owner nodeCache
 * @override Project modules may replace local storage while preserving namespacing, TTL, miss, consume, clone, and invalidation contracts.
 */

const _ = require('lodash');

module.exports = {
    /** Serializes version comparison and write in one local event-loop operation. */
    putVersioned: function (options) {
        try {
            const key = SERVICE.DefaultCacheConfigurationService.createStorageKey(options);
            const field = options.versionProperty || 'revision';
            const incoming = options.value && options.value[field];
            if (!Number.isSafeInteger(incoming) || incoming < 0) throw new Error('Invalid cache version');
            const current = options.channel.client.get(key);
            const present = current !== undefined;
            const previous = current?.[field];
            if (present && (!Number.isSafeInteger(previous) || previous < 0)) throw new Error('Invalid stored cache version');
            const assigned = options.advance === true && present ? Math.max(incoming, previous + 1) : incoming;
            if (!Number.isSafeInteger(assigned)) throw new Error('Cache version overflow');
            if (present && assigned < previous) throw new Error('Stale versioned cache write');
            const stored = _.cloneDeep(options.value);
            stored[field] = assigned;
            options.channel.client.set(key, stored, SERVICE.DefaultCacheConfigurationService.resolveTtl(options));
            return Promise.resolve({ code: 'SUC_CACHE_00000', result: _.cloneDeep(stored) });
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

    /** Clone-stores a value with the effective TTL and returns the standard operation envelope. */
    put: function (options) {
        return new Promise((resolve, reject) => {
            try {
                let key = SERVICE.DefaultCacheConfigurationService.createStorageKey(options);
                let ttl = SERVICE.DefaultCacheConfigurationService.resolveTtl(options);

                let storedValue = _.cloneDeep(options.value);
                options.channel.client.set(key, storedValue, ttl);
                resolve({ code: 'SUC_CACHE_00000', result: _.cloneDeep(storedValue) });
            } catch (error) {
                reject(new CLASSES.CacheError(error));
            }
        });
    },

    /** Returns a detached copy of a cached value or the standard cache-miss error. */
    get: function (options) {
        return new Promise((resolve, reject) => {
            try {
                let key = SERVICE.DefaultCacheConfigurationService.createStorageKey(options);

                let value = options.channel.client.get(key);
                if (value !== undefined) {
                    resolve(_.cloneDeep(value));
                } else {
                    reject(new CLASSES.CacheError('ERR_CACHE_00001', 'Could not found any value for key: ' + key));
                }
            } catch (error) {
                reject(new CLASSES.CacheError(error));
            }

        });
    },

    /** Atomically reads and deletes one value within the local event loop. */
    consume: function (options) {
        return new Promise((resolve, reject) => {
            try {
                let key = SERVICE.DefaultCacheConfigurationService.createStorageKey(options);
                let value = options.channel.client.get(key);
                if (value === undefined) return reject(new CLASSES.CacheError('ERR_CACHE_00001', 'Could not found any value for key: ' + key));
                options.channel.client.del(key);
                resolve(_.cloneDeep(value));
            } catch (error) {
                reject(new CLASSES.CacheError(error));
            }
        });
    },

    /** Atomically increments a bounded process-local integer counter. */
    incrementBounded: function (options) {
        return new Promise((resolve, reject) => {
            try {
                let key = SERVICE.DefaultCacheConfigurationService.createStorageKey(options);
                let amount = options.amount === undefined ? 1 : options.amount;
                let maximum = options.maximum;
                if (!Number.isSafeInteger(amount) || amount < 1 ||
                    !Number.isSafeInteger(maximum) || maximum < 1) {
                    throw new Error('Bounded increment requires positive safe integer amount and maximum');
                }
                const stored = options.channel.client.get(key);
                const current = stored === undefined ? 0 : stored;
                if (!Number.isSafeInteger(current) || current < 0) throw new Error('Invalid stored bounded counter');
                let next = current + amount;
                if (next > maximum) return resolve({ allowed: false, value: current, maximum: maximum });
                let ttl = SERVICE.DefaultCacheConfigurationService.resolveTtl(options);
                options.channel.client.set(key, next, ttl);
                resolve({ allowed: true, value: next, maximum: maximum });
            } catch (error) {
                reject(new CLASSES.CacheError(error));
            }
        });
    },

    /** Invalidates keys within the configured channel and optional prefix scope. */
    flushByPrefix: function (options) {

        return new Promise((resolve, reject) => {
            try {
                let cacheKeys = options.channel.client.keys();
                if (!Array.isArray(cacheKeys)) throw new Error('Local cache client keys() must return an array');
                const prefix = SERVICE.DefaultCacheConfigurationService.createStoragePrefix(options) + (options.prefix || '');

                const keys = cacheKeys.filter(key => key.startsWith(prefix));
                for (const key of keys) options.channel.client.del(key);
                resolve({ code: 'SUC_CACHE_00000', result: keys });
            } catch (error) {
                reject(new CLASSES.CacheError(error));
            }
        });
    },
    /** Invalidates explicit keys within the configured channel namespace. */
    flushByKeys: function (options) {
        return new Promise((resolve, reject) => {
            try {
                let tmpKeys = [];
                if (options.keys && options.keys.length > 0) {
                    for (var i = 0; i < options.keys.length; i++) {
                        tmpKeys[i] = SERVICE.DefaultCacheConfigurationService.createStorageKey(options, options.keys[i]);
                    }
                }

                options.channel.client.del(tmpKeys);
                resolve({
                    code: 'SUC_CACHE_00000',
                    result: tmpKeys
                });
            } catch (error) {
                reject(new CLASSES.CacheError(error));
            }
        });
    }
};
