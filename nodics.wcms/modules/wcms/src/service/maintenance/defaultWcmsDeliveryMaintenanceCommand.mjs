#!/usr/bin/env node
/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module wcms/maintenance/defaultWcmsDeliveryMaintenanceCommand
 * @description Runs the exact signed CMS and Media delivery approval during an exclusive Native Local receiver maintenance window.
 * @owner wcms
 * @layer service
 * @override Select an installed project and an exact reviewed release. The command exposes no HTTP operation or tenant selector.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { probeAcceptancePort } from '../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectAcceptanceService.mjs';

const require = createRequire(import.meta.url);
const frameworkRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../../..');
const foundation = path.join(frameworkRoot, 'nodics.foundation/modules');
const projection = require(path.join(foundation, 'nConfig/src/service/defaultDeploymentConfigurationProjectionService'));
const launcher = require(path.join(foundation, 'nTooling/src/service/project/defaultProjectRuntimeStartService'));
const owner = require('../../utils/deliveryApprovalMaintenance');

/** Parses exact deployment coordinates and the optional single-release selection. The bearer is accepted only on private stdin. */
export function parseOptions(args) {
    const options = {};
    const checks = {
        mode: /^(preflight|execute)$/, environment: /^[A-Za-z][A-Za-z0-9._-]*$/, server: /^[A-Za-z][A-Za-z0-9._-]*$/,
        enterprise: /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/, release: /^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/,
        version: /^\d+\.\d+\.\d+$/, checksum: /^[a-f0-9]{64}$/
    };
    for (const argument of args) {
        const match = /^--([a-z]+)=(.+)$/.exec(argument);
        if (!match || !Object.hasOwn(checks, match[1]) || Object.hasOwn(options, match[1]) || !checks[match[1]].test(match[2]))
            throw new Error('Invalid maintenance option');
        options[match[1]] = match[2];
    }
    const selected = ['enterprise', 'release', 'version', 'checksum'].filter(key => options[key] !== undefined).length;
    if (!options.environment || !options.server || !options.mode || (selected !== 0 && selected !== 4))
        throw new Error('Select the exact command mode and receiver');
    return options;
}

/** Reads bounded private operator input before starting the selected maintenance worker. */
export async function selections(options, stream) {
    if (stream.isTTY) throw new Error('Use private piped input');
    const chunks = [];
    let size = 0;
    for await (const chunk of stream) {
        size += Buffer.byteLength(chunk);
        if (size > 1024 * 1024) throw new Error('Private input exceeds the command limit');
        chunks.push(Buffer.from(chunk));
    }
    const bytes = Buffer.concat(chunks);
    let result;
    try {
        const value = bytes.toString('utf8').trim();
        result = options.enterprise ? [{ enterpriseCode: options.enterprise, releaseCode: options.release,
            version: options.version, checksum: options.checksum, token: value }] : JSON.parse(value);
    } finally {
        bytes.fill(0);
        for (const chunk of chunks) chunk.fill(0);
    }
    if (!Array.isArray(result) || result.length < 1 || result.length > 64) throw new Error('Invalid maintenance selection count');
    const seen = new Set();
    for (const item of result) {
        if (!item || Object.getPrototypeOf(item) !== Object.prototype ||
            Object.keys(item).sort().join(',') !== 'checksum,enterpriseCode,releaseCode,token,version' ||
            typeof item.token !== 'string' || !/^[A-Za-z0-9._~-]{1,65536}$/.test(item.token))
            throw new Error('Invalid private maintenance selection');
        for (const key of ['enterpriseCode', 'releaseCode', 'version', 'checksum'])
            if (typeof item[key] !== 'string') throw new Error('Invalid maintenance coordinates');
        parseOptions(['--environment=' + options.environment, '--server=' + options.server, '--mode=' + options.mode,
            '--enterprise=' + item.enterpriseCode, '--release=' + item.releaseCode, '--version=' + item.version, '--checksum=' + item.checksum]);
        const key = JSON.stringify([item.enterpriseCode, item.releaseCode]);
        if (seen.has(key)) throw new Error('Duplicate maintenance selection');
        seen.add(key);
    }
    return result;
}

const maintenanceStage = Symbol('maintenanceStage');

/** Keeps only the stage and a recognized Nodics error code when a private operation fails. */
async function atStage(stage, perform) {
    try {
        return await perform();
    } catch (cause) {
        const error = new Error('Private WCMS operation held');
        error[maintenanceStage] = stage;
        if (/^ERR_[A-Z0-9_]{1,60}$/.test(cause?.code || '')) error.code = cause.code;
        throw error;
    }
}

/** Ask the existing loader for the exact partner release before requiring an outage. */
export function projectMaintenance(selection, items) {
    const requested = new Map();
    for (const item of items) requested.set(item.releaseCode, owner.sourceSelection(item.releaseCode));
    const snapshot = projection.read({ ...selection, dataReleaseSources: [...requested.values()] });
    for (const item of items) {
        const matches = snapshot.dataReleaseSources?.filter(source =>
            source.moduleName + ':' + source.sectionCode === item.releaseCode);
        if (matches?.length !== 1 || matches[0].version !== item.version ||
            matches[0].checksum !== item.checksum || matches[0].selectionPolicy !== 'EXPLICIT')
            throw new Error('No matching explicit WCMS release on this receiver');
    }
    return snapshot;
}

/** Uses the existing installed receiver lifecycle for one maintenance window and closes every resource through its normal owner. */
export async function run(args, stream, report) {
    const options = parseOptions(args);
    const projectRoot = fs.realpathSync(process.cwd());
    if (fs.realpathSync(launcher.resolveFrameworkRoot(projectRoot, process.env)) !== fs.realpathSync(frameworkRoot))
        throw new Error('Select the Framework installed in this project');
    // Single-release coordinates are public. Never pass a bearer to the loader.
    const items = options.release ? undefined : await selections(options, stream);
    const snapshot = projectMaintenance({ projectRoot, frameworkRoot, environment: options.environment, server: options.server },
        items || [{ releaseCode: options.release, version: options.version, checksum: options.checksum }]);
    const receiver = snapshot.properties;
    if (receiver.environment?.class !== 'LOCAL' || receiver.runtimeRole?.publication !== 'ONLINE' ||
        receiver.apiExposure?.categories?.dataImport?.enabled !== false ||
        !['cms', 'media', 'import'].every(name => snapshot.modules.includes(name)))
        throw new Error('Requires an installed Native Local Online receiver with Online import closed');
    const { httpPort, httpsPort } = receiver.servers.default.endpoint;
    for (const port of [httpPort, httpsPort]) {
        if (!Number.isSafeInteger(port) || port < 1 || port > 65535 || await probeAcceptancePort(port, {strict:true}) !== false)
            throw new Error('Selected receiver must be stopped before maintenance');
    }
    const instructions = items || await selections(options, stream);
    const projectCode = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8')).name;
    const release = { mode: options.mode, projectCode, environmentCode: options.environment, serverCode: options.server };
    await atStage('startup', () => launcher.start({ projectRoot, serverCode: options.server,
        environment: { ...process.env, E: options.environment, ENV: options.environment } }));
    try {
        for (const item of instructions) {
            const result = await atStage('owner', () => owner.run({ ...release, ...item }));
            if (result.ready !== true || (options.mode === 'execute' && result.receipt?.status !== 'CURRENT'))
                throw new Error('The receiver has not confirmed the reviewed decision');
            await report(result);
        }
    } finally {
        for (const item of instructions) delete item.token;
        await atStage('shutdown', () => global.SERVICE.DefaultRuntimeLifecycleService.requestShutdown({ reason: 'completed-maintenance-window' }));
    }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        await run(process.argv.slice(2), process.stdin, value => new Promise((resolve, reject) =>
            process.stdout.write('WCMS_RECEIVER_APPROVAL ' + JSON.stringify(value) + '\n', error => error ? reject(error) : resolve())));
    } catch (error) {
        const code = /^ERR_[A-Z0-9_]{1,60}$/.test(error?.code || '') ? error.code : 'MAINTENANCE_HELD';
        process.stderr.write('WCMS delivery maintenance held during ' + (error?.[maintenanceStage] || 'qualification') + ' (' + code + ').\n');
        process.exitCode = 1;
    }
}
