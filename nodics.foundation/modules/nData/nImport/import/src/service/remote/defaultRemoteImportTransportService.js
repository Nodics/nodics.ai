/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require('crypto');
const fs = require('fs');
const fse = require('fs-extra');
const path = require('path');

/**
 * @module import/service/remote/DefaultRemoteImportTransportService
 * @description Resolves layered remote-import sources and adapters, stages non-executable data inside the active server module, and enforces tenant, module, timeout, retry, path, symlink, size, extension, and checksum policies before import processing.
 * @layer service
 * @owner import
 * @override Projects register source and transport entries through `data.remoteImport` and provide adapter services implementing `stage(context)` without changing framework code.
 */
const remoteDefaults = require('../../../config/properties').data.remoteImport;

const dataWorkspace = require('../../../../../dataCore/src/utils/utils');

const { importWorkTenant } = require('../../utils/utils');
const workspaces = new WeakMap();

module.exports = {
    /** Returns the effective layered remote-import configuration. */
    getConfig: function (tenant) {
        const data = CONFIG.get('data', tenant) || {};
        return data.remoteImport || {};
    },

    /** Resolves and validates the configured source, transport, adapter, tenant, and modules. */
    resolve: function (request) {
        const tenant = importWorkTenant(request);
        const config = this.getConfig(tenant);
        const sourceName = request.remoteImport && request.remoteImport.source;
        const source = config.sources && config.sources[sourceName];
        if (config.enabled !== true) throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import is disabled');
        if (!sourceName || !source || source.enabled === false) throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import source is not enabled: ' + (sourceName || 'undefined'));
        const allowedTenants = [].concat(source.tenants || []);
        if (allowedTenants.length > 0 && !allowedTenants.includes('*') && !allowedTenants.includes(tenant)) {
            throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import source is not allowed for tenant: ' + tenant);
        }
        const allowedModules = [].concat(source.modules || []);
        const invalidModules = [].concat(request.modules || []).filter(moduleName => allowedModules.length > 0 && !allowedModules.includes('*') && !allowedModules.includes(moduleName));
        if (invalidModules.length > 0) throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import source does not allow modules: ' + invalidModules.join(', '));
        const transportName = source.transport || config.defaultTransport;
        const transport = config.transports && config.transports[transportName] || {};
        const serviceName = source.service || transport.service;
        const adapter = serviceName && SERVICE[serviceName];
        if (!transportName || transport.enabled === false || !adapter || typeof adapter.stage !== 'function') {
            throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import transport adapter is not available: ' + (transportName || 'undefined'));
        }
        return { config, sourceName, source, transportName, transport, serviceName, adapter, tenant };
    },

    /** Allocates one private workspace per invocation while preserving the original run identity in history. */
    workspace: function (request) {
        if (!workspaces.has(request)) {
            const allocation = this.allocateWorkspace(request).catch(error => {
                workspaces.delete(request);
                throw error;
            });
            workspaces.set(request, allocation);
        }
        return workspaces.get(request);
    },

    /** Builds physical child directories under the selected server before generating a fresh run folder. */
    allocateWorkspace: async function (request) {
        const server = path.resolve(NODICS.getServerPath());
        const data = path.resolve(server, dataWorkspace.dataDirectoryName());
        const relative = path.relative(server, data);
        if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative))
            throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import staging must remain inside the active server module');
        let parent = server;
        for (const segment of [...relative.split(path.sep).filter(Boolean), 'import', 'remote'])
            parent = await dataWorkspace.ensureImportSubdirectory(parent, segment);
        const label = String(request.importRun?.runId || 'remote').replace(/[^A-Za-z0-9_.-]/g, '_').slice(0, 64);
        const rootPath = await fs.promises.mkdtemp(path.join(parent, 'run-' + label + '-'));
        const paths = { rootPath, dataPath: path.join(rootPath, 'data'), successPath: path.join(rootPath, 'success'),
            errorPath: path.join(rootPath, 'error') };
        return { paths: Object.freeze(paths), cleanup: new Set() };
    },

    /** Stages remote data through the configured adapter and validates the complete result. */
    stage: async function (request) {
        const resolved = this.resolve(request);
        const policy = this.buildPolicy(resolved);
        const workspace = await this.workspace(request);
        let targetPath;
        let result;
        let attempt = 0;
        let lastError;
        while (attempt <= policy.retries) {
            attempt++;
            targetPath = await fs.promises.mkdtemp(path.join(workspace.paths.rootPath, 'staging-'));
            try {
                const abortController = typeof AbortController !== 'undefined' ? new AbortController() : null;
                result = await this.withTimeout(resolved.adapter.stage({
                    tenant: resolved.tenant,
                    modules: [].concat(request.modules || []),
                    sourceName: resolved.sourceName,
                    source: resolved.source,
                    transport: resolved.transport,
                    targetPath: targetPath,
                    timeoutMs: policy.timeoutMs,
                    signal: abortController && abortController.signal,
                    correlationId: request.correlationId || request.importRun && request.importRun.runId
                }), policy.timeoutMs, abortController);
                break;
            } catch (error) {
                lastError = error;
                await fse.remove(targetPath);
            }
        }
        if (!result) {
            await fse.remove(targetPath);
            const timeout = lastError?.name === 'TimeoutError' ? ' (timed out)' : '';
            throw new CLASSES.DataImportError('ERR_IMP_00000', 'Remote import transport failed after ' + attempt + ' attempt(s)' + timeout);
        }
        let validation;
        try {
            validation = await this.validateStage(targetPath, result, policy);
        } catch (error) {
            await fse.remove(targetPath);
            throw error;
        }
        request.remoteStage = Object.assign({ rootPath: targetPath }, validation);
        request.remoteImportPolicy = {
            source: resolved.sourceName,
            transport: resolved.transportName,
            headerDataType: resolved.source.headerDataType || resolved.config.defaultHeaderDataType || remoteDefaults.defaultHeaderDataType,
            cleanupStaging: resolved.source.cleanupStaging !== false && resolved.config.cleanupStaging !== false
        };
        if (request.remoteImportPolicy.cleanupStaging) workspace.cleanup.add(targetPath);
        if (request.importRun) request.importRun.remote = {
            source: resolved.sourceName,
            transport: resolved.transportName,
            attempts: attempt,
            fileCount: validation.fileCount,
            totalBytes: validation.totalBytes
        };
        return request.remoteStage;
    },

    /** Builds bounded effective policy without exposing source credentials to diagnostics. */
    buildPolicy: function (resolved) {
        const merged = Object.assign({}, remoteDefaults.policy, resolved.config.policy || {}, resolved.transport.policy || {}, resolved.source.policy || {});
        const bound = (field, minimum = 1) => {
            const input = merged[field];
            const value = typeof input === 'string' && input.trim() ? Number(input) : input;
            if (!Number.isSafeInteger(value) || value < minimum)
                throw new CLASSES.DataImportError('ERR_IMP_00003', 'Invalid remote import policy ' + field);
            return value;
        };
        const timeoutMs = bound('timeoutMs');
        if (timeoutMs > 2147483647 || !Array.isArray(merged.allowedExtensions) ||
            merged.allowedExtensions.some(value => typeof value !== 'string' || !/^\.?[a-z0-9]+$/i.test(value)) ||
            typeof merged.requireChecksums !== 'boolean')
            throw new CLASSES.DataImportError('ERR_IMP_00003', 'Invalid remote import transport policy');
        return {
            timeoutMs,
            retries: Math.min(5, bound('retries', 0)),
            maxFiles: bound('maxFiles'),
            maxFileBytes: bound('maxFileBytes'),
            maxTotalBytes: bound('maxTotalBytes'),
            allowedExtensions: merged.allowedExtensions.map(value => value.replace(/^\./, '').toLowerCase()),
            requireChecksums: merged.requireChecksums
        };
    },

    /** Applies an adapter timeout without mutating adapter state. */
    withTimeout: function (promise, timeoutMs, abortController) {
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                if (abortController) abortController.abort();
                const error = new Error('Remote import transport timed out');
                error.name = 'TimeoutError';
                reject(error);
            }, timeoutMs);
            Promise.resolve(promise).then(result => {
                clearTimeout(timer);
                resolve(result);
            }).catch(error => {
                clearTimeout(timer);
                reject(error);
            });
        });
    },

    /** Validates every staged file and returns a sanitized inventory summary. */
    validateStage: async function (targetPath, result, policy) {
        const resultRoot = path.resolve(result && result.rootPath || targetPath);
        if (resultRoot !== targetPath) throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote adapter must stage inside its assigned target');
        const descriptors = new Map([].concat(result && result.files || []).map(file => [String(file.path || '').replace(/\\/g, '/'), file]));
        if (!(await fs.promises.lstat(targetPath)).isDirectory() ||
            await fs.promises.realpath(targetPath) !== path.join(await fs.promises.realpath(path.dirname(targetPath)), path.basename(targetPath)))
            throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import staging directory is unavailable');
        const files = this.walkFiles(targetPath, policy.maxFiles);
        if (files.length === 0) throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote adapter staged no data files');
        let totalBytes = 0;
        for (const filePath of files) {
            const relativePath = path.relative(targetPath, filePath).replace(/\\/g, '/');
            const extension = path.extname(filePath).slice(1).toLowerCase();
            const stat = fs.lstatSync(filePath);
            if (stat.isSymbolicLink()) throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import symbolic links are not allowed: ' + relativePath);
            if (!policy.allowedExtensions.includes(extension)) throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import file type is not allowed: ' + extension);
            if (stat.size > policy.maxFileBytes) throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import file exceeds size limit: ' + relativePath);
            totalBytes += stat.size;
            if (totalBytes > policy.maxTotalBytes) throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import exceeds total size limit');
            const descriptor = descriptors.get(relativePath);
            if (policy.requireChecksums && (!descriptor || !descriptor.sha256)) throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import checksum is required: ' + relativePath);
            if (descriptor && descriptor.sha256 && this.sha256(filePath) !== String(descriptor.sha256).toLowerCase()) {
                throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import checksum mismatch: ' + relativePath);
            }
        }
        return { fileCount: files.length, totalBytes: totalBytes, files: files };
    },

    /** Enumerates only regular files within the configured count, without following links. */
    walkFiles: function (rootPath, maximum) {
        const files = [], directories = [rootPath];
        while (directories.length) {
            const directory = directories.pop();
            for (const name of fs.readdirSync(directory).sort()) {
                const filePath = path.join(directory, name);
                const stat = fs.lstatSync(filePath);
                if (stat.isDirectory()) directories.push(filePath);
                else if (!stat.isFile()) throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import only accepts regular files');
                else {
                    files.push(filePath);
                    if (files.length > maximum) throw new CLASSES.DataImportError('ERR_IMP_00003', 'Remote import exceeds maximum file count');
                }
            }
        }
        return files.sort();
    },

    /** Returns the lowercase SHA-256 digest for one staged file. */
    sha256: function (filePath) {
        return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
    },

    /** Removes the isolated staging directory when effective policy requires cleanup. */
    cleanup: async function (request) {
        const allocation = workspaces.get(request);
        if (!allocation) return true;
        const workspace = await allocation;
        for (const owned of workspace.cleanup) {
            await fse.remove(owned);
            workspace.cleanup.delete(owned);
        }
        // Finalized data and explicitly retained staging remain available to their owner.
        try { await fs.promises.rmdir(workspace.paths.rootPath); }
        catch (error) { if (error.code !== 'ENOTEMPTY' && error.code !== 'ENOENT') throw error; }
        workspaces.delete(request);
        return true;
    }
};
