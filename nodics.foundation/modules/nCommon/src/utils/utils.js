/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const path = require('path');
const bcrypt = require("bcryptjs");
const uuid = require('uuid');

// const uuidv4 = require('uuid').v4();
// const uuidv5 = require('uuid').v5();


/**
 * @module nCommon/utils/utils
 * @description Shared utility contributions for identifiers, password hashing, recursive file discovery, trusted script evaluation, error normalization, and inherited user-group access resolution.
 * @layer module
 * @owner nCommon
 * @override Later modules may merge additional utilities or override named functions through the layered utility loader. Security-sensitive replacements must preserve password hashing, error traceability, and recursive group behavior.
 */
module.exports = {
    /** Reads the item list from a registered definition cleanup using its original owning module and tenant. */
    definitionChangeItems: function (request, expectedEvent, { interceptor } = {}) {
        const event = request?.event;
        const tenant = request?.tenant;
        const owner = interceptor ? CONFIG.get('systemModuleName') :
            SERVICE.DefaultValidatorService?.validatorChangeModel(request)?.moduleName;
        if (!tenant || !owner || (interceptor && tenant !== CONFIG.get('defaultTenant')) ||
            event?.tenant !== tenant || (request.authData?.tenant !== undefined && request.authData.tenant !== tenant) ||
            event.event !== expectedEvent || event.sourceName !== owner || event.target !== owner ||
            !Array.isArray(event.data) || !event.data.length ||
            event.data.some(item => typeof item !== 'string' || !item.trim())) {
            throw new CLASSES.NodicsError('ERR_EVNT_00000', 'Invalid definition cache notification');
        }
        return event.data;
    },

    /**
     * Places selected members of an ordered list at one-based positions. Distinct
     * in-range positions stay fixed. Ties and out-of-range positions preserve
     * the original stable, sequential insertion behavior.
     * @param {Array} items Ordered items.
     * @param {Array<{key: *, position: number}>} placements Requested positions.
     * @param {Function} keyOf Reads an item's identity.
     * @returns {Array} A reordered copy.
     */
    placeAtPositions: function (items, placements, keyOf) {
        const result = items.slice();
        const moves = placements.slice().sort((left, right) => left.position - right.position);
        const detached = new Map();
        const fixed = moves.every(({ position }) => Number.isSafeInteger(position) && position >= 1 && position <= items.length)
            && new Set(moves.map(move => move.key)).size === moves.length
            && new Set(moves.map(move => move.position)).size === moves.length;

        function take(key) {
            const index = result.findIndex(item => keyOf(item) === key);
            return index < 0 ? undefined : result.splice(index, 1)[0];
        }

        if (fixed) {
            // Detach all moving items before inserting any, so later moves cannot shift an earlier placement.
            for (const { key } of moves) detached.set(key, take(key));
        }
        for (const { key, position } of moves) {
            const item = fixed ? detached.get(key) : take(key);
            if (item !== undefined) result.splice(Math.max(0, position - 1), 0, item);
        }
        return result;
    },

    /**
     * Generates a random UUID v4 identifier.
     * @returns {string} Unique identifier.
     */
    generateUniqueCode: function () {
        return uuid.v4();
    },

    /**
     * Generates a bcrypt salt using the owner's configured cost or an explicit request.
     * @param {number} [rounds] Bcrypt work factor.
     * @returns {string} Random salt carrying that work factor.
     */
    generateSalt: function (rounds) {
        const selected = rounds ?? global.CONFIG?.get('encryptSaltLength');
        const cost = selected === undefined ? require('../../config/properties').encryptSaltLength : selected;
        if (!Number.isInteger(cost) || cost < 4 || cost > 31) {
            throw new RangeError('Bcrypt work factor must be an integer from 4 through 31');
        }
        return bcrypt.genSaltSync(cost);
    },

    /**
     * Generate Unique Hash
     */
    generateHash: function (key) {
        return uuid.v5(key, uuid.v5.URL);
    },

    /**
     * Hashes a password with bcrypt and its stored or freshly generated salt.
     * @function
     * @param {string} value - List of required fields.
     * @param {string} salt - Data to be validated.
     */
    generatePasswordHash: async function (value, salt) {
        return bcrypt.hash(value, salt || UTILS.generateSalt());
    },

    /**
     * Hashes a password using a generated bcrypt salt.
     * @param {string} password Plain-text password.
     * @returns {Promise<string>} Password hash.
     */
    encryptPassword: async function (password) {
        return UTILS.generatePasswordHash(password);
    },

    /**
     * Compares a plain value with a bcrypt hash.
     * @param {string} value Plain value.
     * @param {string} hash Existing bcrypt hash.
     * @returns {Promise<boolean>} Whether the value matches.
     */
    compareHash: async function (value, hash) {
        return bcrypt.compare(value, hash);
    },

    /**
     * Executes every function-valued property on an object.
     * @param {Object<string,Function>} object Function collection.
     * @param {*} [param] Optional argument supplied to each function.
     * @returns {void}
     * @sideEffects Invokes contributed functions synchronously.
     */
    executeFunctions: function (object, param) {
        if (object) {
            Object.keys(object).forEach(function (key) {
                let instance = object[key];
                if (instance && typeof instance === "function") {
                    if (param) {
                        instance(param);
                    } else {
                        instance();
                    }
                }
            });
        }
    },

    /** Visits regular source files in directory order without following a symbolic source or suffix. */
    visitSourceFiles: function (directory, visit, finished, recursive = true) {
        const root = fs.lstatSync(directory, { throwIfNoEntry: false });
        if (!root) return;
        if (!root.isDirectory()) throw new Error('Import source must be a regular directory');
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            if (finished?.()) return;
            const file = path.join(directory, entry.name);
            if (entry.isDirectory()) {
                if (recursive) this.visitSourceFiles(file, visit, finished);
            }
            else if (entry.isFile()) visit(entry.name, file);
            else throw new Error('Import sources must be regular files or directories');
        }
    },

    /**
     * Recursively discovers import header files and optionally moves them to processing.
     * @param {string} filePath Directory to scan.
     * @param {Object<string,string>} fileList Mutable header-name to path map.
     * @param {number} [limit] Optional maximum number of files.
     * @param {boolean} [moveProcessing] Move discovered files through the file handler.
     * @returns {void}
     */
    getHeaderFiles: function (filePath, fileList, limit, moveProcessing) {
        this.visitSourceFiles(filePath, (element, file) => {
            const name = element.substring(0, element.lastIndexOf('.')).replace(/\./g, '');
            if (name && (name.endsWith('Header') || name.endsWith('Headers'))) {
                if (moveProcessing && Object.hasOwn(fileList, name))
                    throw new Error('Duplicate header identity in the selected import sources');
                fileList[name] = moveProcessing ? SERVICE.DefaultFileHandlerService.moveSyncToProcessing(file) : file;
            }
        }, () => limit > 0 && Object.keys(fileList).length >= limit);
    },

    /**
     * Recursively discovers non-header data files.
     * @param {string} filePath Directory to scan.
     * @param {Object<string,string>} fileList Mutable basename/extension to path map.
     * @returns {void}
     */
    getDataFiles: function (filePath, fileList) {
        this.visitSourceFiles(filePath, (element, file) => {
            const name = element.split('.').shift();
            const extname = element.split('.').pop();
            if (!UTILS.isBlank(name) && !name.endsWith('Header') && !name.endsWith('Headers'))
                fileList[name + '_' + extname] = file;
        });
    },

    /**
     * Recursively indexes all named files beneath a directory.
     * @param {string} filePath Directory to scan.
     * @param {Object<string,string>} fileList Mutable normalized-name to path map.
     * @returns {void}
     */
    getAllFiles: function (filePath, fileList) {
        this.visitSourceFiles(filePath, (element, file) => {
            const name = element.substring(0, element.lastIndexOf('.')).replace(/\./g, '');
            if (!UTILS.isBlank(name)) fileList[name] = file;
        });
    },

    /**
     * Evaluates a trusted configured script with request and response in lexical scope.
     * @param {Object} request Nodics request context.
     * @param {Object} response Nodics response context.
     * @param {string} script Trusted script expression.
     * @returns {Promise<boolean>} Resolves for a truthy result and rejects otherwise.
     * @throws Rejects syntax and runtime errors. Never pass untrusted user input as `script`.
     */
    evaluateScript: function (request, response, script) {
        return new Promise((resolve, reject) => {
            try {
                let result = eval(script);
                if (result) {
                    resolve(true);
                } else {
                    reject(false);
                }
            } catch (error) {
                reject(error);
            }
        });
    },

    /**
     * Normalizes an Error into the legacy Nodics response shape.
     * @param {Error} error Source error.
     * @param {string} [message] Additional context.
     * @param {string} defaultCode Fallback status definition code.
     * @returns {Object} Serializable error response including stack.
     */
    extractFromError: function (error, message, defaultCode) {
        const status = SERVICE.DefaultStatusService.get(defaultCode);
        const sourceMessage = error.message || status.message;
        const combinedMessage = message && message !== sourceMessage ? sourceMessage + ' : ' + message : sourceMessage;
        return {
            code: defaultCode,
            name: error.name,
            responseCode: status.code,
            message: combinedMessage,
            stack: error.stack
        };
    },

    /**
     * Normalizes a message into the legacy Nodics response shape.
     * @param {string|Object} error Message or error payload.
     * @param {string} defaultCode Status definition code.
     * @returns {Object} Serializable error response.
     */
    extractFromMessage: function (error, defaultCode) {
        return {
            code: defaultCode,
            responseCode: SERVICE.DefaultStatusService.get(defaultCode).code,
            message: error
        };
    },

    /**
     * Flattens user-group codes across nested parent-group relationships.
     * @param {Array<Object|string>} userGroups Group objects or codes.
     * @param {string[]} [codes] Mutable result accumulator.
     * @returns {string[]} Effective group codes.
     */
    getUserGroupCodes: function (userGroups, codes = [], visited = []) {
        let _self = this;
        if (userGroups && userGroups.length > 0) {
            userGroups.forEach(userGroup => {
                if (UTILS.isObject(userGroup)) {
                    if (userGroup.active === false || visited.includes(userGroup.code)) return;
                    visited.push(userGroup.code);
                    if (!codes.includes(userGroup.code)) {
                        codes.push(userGroup.code);
                    }
                    if (userGroup.parentGroups) {
                        _self.getUserGroupCodes(userGroup.parentGroups, codes, visited);
                    }
                } else {
                    if (!codes.includes(userGroup)) codes.push(userGroup);
                }
            });
        }
        return codes;
    },

    /**
     * Flattens unique permissions across nested parent-group relationships.
     * @param {Object[]} userGroups Group objects containing permissions and optional parents.
     * @param {string[]} [permissions] Mutable result accumulator.
     * @returns {string[]} Effective inherited permissions.
     */
    getUserGroupPermissions: function (userGroups, permissions = [], visited = []) {
        let _self = this;
        if (userGroups && userGroups.length > 0) {
            userGroups.forEach(userGroup => {
                if (UTILS.isObject(userGroup)) {
                    if (userGroup.active === false || visited.includes(userGroup.code)) return;
                    visited.push(userGroup.code);
                    if (Array.isArray(userGroup.permissions)) {
                        userGroup.permissions.forEach(permission => {
                            if (!permissions.includes(permission)) {
                                permissions.push(permission);
                            }
                        });
                    }
                    if (userGroup.parentGroups) {
                        _self.getUserGroupPermissions(userGroup.parentGroups, permissions, visited);
                    }
                }
            });
        }
        return permissions;
    }
};
