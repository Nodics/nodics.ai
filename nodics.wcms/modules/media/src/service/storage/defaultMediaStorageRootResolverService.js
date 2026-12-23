/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const path = require('path');
const fs = require('node:fs');
const runtimeDefaults = require('../../../../../../nodics.foundation/modules/nConfig/config/properties').servers.default.storage;
const mediaDefaults = require('../../../config/properties').media.storage.providers.local;
const { isUnlinkedOwnedPath, resolveRuntimeDirectory } = require('../../../../../../nodics.foundation/modules/nConfig/src/utils/utils');

/**
 * @module nodics.wcms/media/src/service/storage/defaultMediaStorageRootResolverService
 * @description Resolves provider root paths without letting local runtime files
 * leak into the Nodics repository root.
 * @layer service
 * @owner media
 * @override Later layers may override root resolution for project storage
 * policy, but must preserve backend authority and path traversal safety.
 */
module.exports = {

    /** Initializes the media storage root resolver service. */
    init: function () {
        return Promise.resolve(true);
    },

    /** Finalizes the media storage root resolver service. */
    postInit: function () {
        return Promise.resolve(true);
    },

    /**
     * Resolves the configured or fallback local-provider root path.
     *
     * Absolute configured paths are used as deployment-owned paths. Relative
     * paths resolve under the shared runtime storage root. Only the original
     * default placement can resolve previously stored Media keys.
     *
     * @param {Object} request Root resolution request.
     * @param {Object} request.provider Provider configuration.
     * @param {string} [request.configuredPath] Optional explicit base path.
     * @param {string} [request.storageKey] Exact provider key for a stored object.
     * @param {boolean} [request.writing] Refuse shadowing a previously retained key.
     * @returns {string} Absolute local storage root.
     */
    resolveLocalRoot: function (request) {
        const provider = request?.provider || {};
        const local = global.CONFIG?.get?.('media')?.storage?.providers?.local;
        const configured = request?.configuredPath ?? provider.basePath ?? local?.basePath;
        const fallback = provider.fallbackRelativeBasePath ?? local?.fallbackRelativeBasePath;
        if (!configured && fallback !== undefined &&
            (typeof fallback !== 'string' || !fallback.trim() || path.isAbsolute(fallback))) {
            throw new Error('Invalid local Media fallback directory');
        }
        const server = this.resolveServerRoot();
        const root = resolveRuntimeDirectory(configured || fallback || mediaDefaults.basePath, server);
        if (!request?.storageKey || !server || root !== path.join(server, runtimeDefaults.root, mediaDefaults.basePath)) return root;
        return this.resolveStoredRoot(root, request.storageKey, request.writing);
    },

    /**
     * Keeps existing local objects addressable by their original key, including held
     * assets and retained exports. Never search another server or a custom mount.
     * @param {string} root Current default Media root.
     * @param {string} key Validated provider-relative key.
     * @param {boolean} writing Whether this is a new placement.
     * @returns {string} Unique root for the requested key.
     */
    resolveStoredRoot: function (root, key, writing) {
        const server = this.resolveServerRoot();
        const previous = path.join(server, 'temp', 'media');
        const currentFile = path.resolve(root, key);
        const previousFile = path.resolve(previous, key);
        if (!isUnlinkedOwnedPath(root, currentFile) || !isUnlinkedOwnedPath(server, previous) ||
            !isUnlinkedOwnedPath(previous, previousFile)) {
            throw new CLASSES.NodicsError('ERR_MED_00004', 'Unsafe local Media path');
        }
        const retained = fs.lstatSync(previousFile, { throwIfNoEntry: false });
        if (!retained) return root;
        if (!retained.isFile() || writing || fs.existsSync(currentFile)) {
            throw new CLASSES.NodicsError('ERR_MED_00004', 'Conflicting local Media placement');
        }
        return previous;
    },

    /** Resolves the active server for relative storage paths. */
    resolveServerRoot: function () {
        return global.NODICS?.getServerPath?.();
    }
};
